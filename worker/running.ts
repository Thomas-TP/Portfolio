import type { R2Bucket } from "@cloudflare/workers-types";
import { base64url } from "jose";

const origin = "https://thomastp.ch";
const redirect = origin + "/admin/running/callback";
const scope = "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly";
const health = "https://health.googleapis.com/v4/users/me/";
const key = "private/running-v1";
const cookie = "__Host-running";
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};
const json = (data: unknown, status = 200) => Response.json(data, { headers, status });
const random = () => base64url.encode(crypto.getRandomValues(new Uint8Array(32)));
const hour = 3600000;

type Session = {
  exerciseType: string;
  activeDuration?: string;
  metricsSummary?: {
    distanceMillimeters?: number | string;
    elevationGainMillimeters?: number | string;
  };
};
export type Totals = {
  count: number;
  km: number | null;
  minutes: number | null;
  gain: number | null;
};
type Config = {
  client_id: string;
  client_secret: string;
  pending?: { state: string; nonce: string; verifier: string; until: number };
  refresh?: string;
  published?: boolean;
  totals?: Totals;
  synced?: number;
  next?: number;
};
const runTypes = new Set([
  "RUNNING",
  "TRACK_RUN",
  "TRAIL_RUN",
  "INCLINE_RUN",
  "ULTRA_RUNNING",
  "SKYRUNNING",
  "STROLLER_RUN",
  "TREADMILL",
]);
export function sumRuns(sessions: Session[]): Totals {
  const runs = sessions.filter((s) => runTypes.has(s.exerciseType));
  function sum(values: number[], unit: number) {
    if (!values.length || !values.every((v) => Number.isFinite(v) && v >= 0)) return null;
    return Math.round(values.reduce((a, b) => a + b, 0) / unit);
  }
  const tenths = sum(
    runs.map((s) => Number(s.metricsSummary?.distanceMillimeters ?? NaN)),
    100000,
  );
  return {
    count: runs.length,
    km: tenths === null ? null : tenths / 10,
    minutes: sum(
      runs.map((s) => Number(s.activeDuration?.match(/^(\d+(?:\.\d+)?)s$/)?.[1])),
      60,
    ),
    gain: sum(
      runs.map((s) => Number(s.metricsSummary?.elevationGainMillimeters ?? NaN)),
      1000,
    ),
  };
}
export function interval(now: Date) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich" }).format(now);
  const day = Date.parse(today + "T00:00:00Z");
  const at = (offset: number) => new Date(day + offset * 24 * hour).toISOString().slice(0, 19);
  return `exercise.interval.civil_start_time >= "${at(-27)}" AND exercise.interval.civil_start_time < "${at(1)}"`;
}
async function google<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, redirect: "manual", signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw Error("Google Health");
  return res.json();
}
async function sync(data: Config, code?: string) {
  const body = new URLSearchParams({
    client_id: data.client_id,
    client_secret: data.client_secret,
  });
  if (code && data.pending) {
    body.set("grant_type", "authorization_code");
    body.set("code", code);
    body.set("code_verifier", data.pending.verifier);
    body.set("redirect_uri", redirect);
  } else if (data.refresh) {
    body.set("grant_type", "refresh_token");
    body.set("refresh_token", data.refresh);
  } else throw Error("Authorization required");
  const token = await google<{ access_token: string; refresh_token?: string; scope?: string }>(
    "https://oauth2.googleapis.com/token",
    { method: "POST", body },
  );
  if (
    !token.access_token ||
    (token.scope && token.scope !== scope) ||
    (code && !token.refresh_token)
  )
    throw Error("Invalid grant");
  const auth = { headers: { Authorization: "Bearer " + token.access_token } };
  if (code) {
    const id = await google<{ healthUserId?: string }>(
      health + "identity?fields=healthUserId",
      auth,
    );
    if (!id.healthUserId) throw Error("Account not linked");
  }
  const query = new URLSearchParams({
    filter: interval(new Date()),
    pageSize: "25",
    fields:
      "nextPageToken,dataPoints(exercise(exerciseType,activeDuration,metricsSummary(distanceMillimeters,elevationGainMillimeters)))",
  });
  const sessions: Session[] = [];
  for (let i = 0; i < 20; i++) {
    const page = await google<{ dataPoints?: { exercise: Session }[]; nextPageToken?: string }>(
      health + "dataTypes/exercise/dataPoints:reconcile?" + query,
      auth,
    );
    for (const point of page.dataPoints ?? []) if (point.exercise) sessions.push(point.exercise);
    if (!page.nextPageToken) {
      if (token.refresh_token) data.refresh = token.refresh_token;
      if (code) data.published = false;
      data.totals = sumRuns(sessions);
      data.synced = Date.now();
      data.next = (Math.floor(data.synced / hour) + 1) * hour;
      return;
    }
    query.set("pageToken", page.nextPageToken);
  }
  throw Error("Incomplete response");
}
export async function refreshRunning(bucket: R2Bucket, scheduled = true) {
  const record = await bucket.get(key);
  const data = await record?.json<Config | null>();
  if (!record || !data?.published || !data.refresh) return null;
  if ((data.next || 0) <= Date.now()) {
    data.next = Date.now() + hour / 4;
    const lock = await bucket.put(key, JSON.stringify(data), {
      onlyIf: { etagMatches: record.etag },
    });
    if (!lock) return null;
    try {
      await sync(data);
      if (!(await bucket.put(key, JSON.stringify(data), { onlyIf: { etagMatches: lock.etag } })))
        return null;
    } catch {
      if (scheduled) throw Error("Google Health");
    }
  }
  return data.synced && Date.now() - data.synced < 24 * hour && data.totals?.count
    ? data.totals
    : null;
}
export async function running(req: Request, bucket: R2Bucket) {
  const url = new URL(req.url);
  const isPublic = url.pathname === "/api/activity/running";
  const callback = url.pathname === "/admin/running/callback";
  const forbidden = () => json({ error: "Accès refusé." }, 403);
  if (isPublic || callback) {
    if (req.method !== "GET") return json(null, 405);
  } else if (
    url.pathname !== "/admin/api/running" ||
    req.method !== "POST" ||
    req.headers.get("Origin") !== origin ||
    req.headers.get("X-CV-Action") !== "1" ||
    Number(req.headers.get("Content-Length") || Infinity) > 16000
  )
    return forbidden();

  if (isPublic) return json(await refreshRunning(bucket, false));
  const record = await bucket.get(key);
  let data = await record?.json<Config | null>();
  let etag = record?.etag;
  async function save() {
    const saved = await bucket.put(key, JSON.stringify(data), {
      onlyIf: etag ? { etagMatches: etag } : { etagDoesNotMatch: "*" },
    });
    if (!saved) return false;
    etag = saved.etag;
    return true;
  }
  if (callback) {
    const back = (result: string) =>
      new Response(null, {
        status: 303,
        headers: {
          ...headers,
          Location: origin + "/admin/?running=" + result,
          "Set-Cookie": cookie + "=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax",
        },
      });
    const pending = data?.pending;
    if (
      !data ||
      !pending ||
      pending.until < Date.now() ||
      url.searchParams.get("state") !== pending.state ||
      !req.headers
        .get("cookie")
        ?.split(/;\s*/)
        .includes(cookie + "=" + pending.nonce)
    )
      return back("expired");
    delete data.pending;
    if (!(await save())) return back("expired");
    const code = url.searchParams.get("code");
    if (!code) return back("denied");
    try {
      data.pending = pending;
      await sync(data, code);
      delete data.pending;
      return back((await save()) ? "connected" : "expired");
    } catch {
      return back("error");
    }
  }
  const form = await req.formData(),
    action = form.get("action");
  const conflict = () => json({ error: "Actualise le suivi puis réessaie." }, 409);
  if (action === "disconnect") {
    const refresh = data?.refresh;
    data = null;
    if (!(await save())) return conflict();
    if (refresh) {
      try {
        const revoked = await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          body: new URLSearchParams({ token: refresh }),
          redirect: "manual",
          signal: AbortSignal.timeout(5000),
        });
        if (!revoked.ok) throw Error();
      } catch {
        return json({ configured: false, revoke: true });
      }
    }
  } else if (action === "connect") {
    if (form.has("config")) {
      try {
        const { web } = JSON.parse(String(form.get("config")));
        if (
          !/^[\w-]{5,180}\.apps\.googleusercontent\.com$/.test(web.client_id) ||
          !/^[\w-]{10,200}$/.test(web.client_secret) ||
          !Array.isArray(web.redirect_uris) ||
          !web.redirect_uris.includes(redirect)
        )
          throw Error();
        if (data?.refresh) return conflict();
        data = { client_id: web.client_id, client_secret: web.client_secret };
      } catch {
        return json(
          { error: "Vérifie le fichier JSON du client web et son URI de redirection." },
          400,
        );
      }
    }
    if (!data) return json({ error: "Sélectionne le JSON du client OAuth web." }, 400);
    const pending = {
      nonce: random(),
      state: random(),
      verifier: random(),
      until: Date.now() + 600000,
    };
    data.pending = pending;
    if (!(await save())) return conflict();
    const challenge = base64url.encode(
      new Uint8Array(
        await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pending.verifier)),
      ),
    );
    const query = new URLSearchParams({
      client_id: data.client_id,
      redirect_uri: redirect,
      scope,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      state: pending.state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    });
    return Response.json(
      { authorize: "https://accounts.google.com/o/oauth2/v2/auth?" + query },
      {
        headers: {
          ...headers,
          "Set-Cookie":
            cookie + "=" + pending.nonce + "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600",
        },
      },
    );
  } else if (action !== "load") {
    if (!data?.refresh) return forbidden();
    if (action === "sync") {
      try {
        await sync(data);
      } catch {
        return json(
          { error: "Synchronisation impossible. Vérifie la connexion Google Health." },
          502,
        );
      }
    } else if (
      action === "publish" &&
      data.totals?.count &&
      data.synced &&
      Date.now() - data.synced < 24 * hour
    )
      data.published = true;
    else if (action === "pause") data.published = false;
    else return conflict();
    if (!(await save())) return conflict();
  }
  return json({
    configured: !!data,
    connected: !!data?.refresh,
    published: !!data?.published,
    synced: data?.synced,
    totals: data?.totals,
  });
}
