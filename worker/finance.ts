import type { R2Bucket } from "@cloudflare/workers-types";
import { base64url } from "jose";

const origin = "https://thomastp.ch",
  redirect = origin + "/admin/parqet/callback";
const provider = "https://connect.parqet.com";
const storage = "private/parqet-v1",
  pending = "private/parqet-pending";
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex",
};
const json = (body: unknown, status = 200) => Response.json(body, { status, headers });
type Quote = { price: number; currency: string; datetime: string };
export type Holding = {
  asset: { type: string; isin: string; name: string };
  position: { shares: number; isSold: boolean };
  quote?: Quote;
  startQuote?: Quote;
};
type Picked = { name: string; pct: number; at: string };
type Movers = { up: Picked | null; down: Picked | null; updated: number };
type Token = { client: string; access: string; refresh: string; expires: number };
type Settings = {
  auth: Token;
  portfolio?: string;
  stocks?: string[];
  published?: boolean;
  result?: Movers;
  next?: number;
};
type Pending = { client: string; verifier: string; state: string; nonce: string; until: number };
type Source = { name: string; isin: string; change: Picked | null };

export function securities(rows: Holding[]) {
  const entries = new Map<string, Source>();
  for (const { asset, position, quote, startQuote } of rows) {
    if (asset.type !== "security" || position.isSold || !(position.shares > 0) || !asset.isin)
      continue;
    const name = asset.name.trim().slice(0, 90);
    let change: Picked | null = null;
    if (
      quote &&
      startQuote &&
      quote.price > 0 &&
      startQuote.price > 0 &&
      quote.currency === startQuote.currency &&
      Number.isFinite(Date.parse(quote.datetime)) &&
      Date.parse(quote.datetime) >= Date.parse(startQuote.datetime)
    ) {
      const pct = Number(((quote.price / startQuote.price - 1) * 100).toFixed(2));
      if (Number.isFinite(pct)) change = { name, pct, at: quote.datetime };
    }
    if (change || !entries.has(asset.isin))
      entries.set(asset.isin, { name, isin: asset.isin, change });
  }
  return [...entries.values()];
}
export function extremes(items: Source[], stocks: string[], now = Date.now()): Movers {
  let up: Picked | null = null,
    down: Picked | null = null;
  for (const { isin, change } of items) {
    if (!change || !stocks.includes(isin)) continue;
    if (change.pct > (up?.pct ?? 0)) up = change;
    if (change.pct < (down?.pct ?? 0)) down = change;
  }
  return { up, down, updated: now };
}
async function request<T>(path: string, init: RequestInit): Promise<T> {
  const r = await fetch(provider + path, {
    ...init,
    // Workers rejects "error" at our compatibility date. Never follow redirects
    // with an authorization code or bearer token. The status check rejects 3xx.
    redirect: "manual",
    signal: AbortSignal.timeout(9000),
  });
  if (!r.ok) throw Error("Parqet unavailable");
  return r.json();
}
async function exchange(client: string, data: Record<string, string>): Promise<Token> {
  const res = await request<{
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  }>("/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({ ...data, client_id: client }),
  });
  const refresh = res.refresh_token || data.refresh_token;
  if (!res.access_token || !refresh || res.scope?.includes("portfolio:write"))
    throw Error("Invalid grant");
  return {
    client,
    access: res.access_token,
    refresh,
    expires: Date.now() + 1000 * (res.expires_in || 600),
  };
}
function random() {
  return base64url.encode(crypto.getRandomValues(new Uint8Array(32)));
}
const binding = "__Host-parqet";
async function start(bucket: R2Bucket, client: string) {
  if (!/^[a-zA-Z0-9_-]{8,100}$/.test(client)) return json({ error: "Client ID invalide." }, 400);
  const verifier = random(),
    state = random(),
    nonce = random();
  const challenge = base64url.encode(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))),
  );
  const query = new URLSearchParams({
    client_id: client,
    redirect_uri: redirect,
    response_type: "code",
    scope: "portfolio:read",
    code_challenge_method: "S256",
    code_challenge: challenge,
    state,
  });
  await bucket.put(
    pending,
    JSON.stringify({ client, verifier, state, nonce, until: Date.now() + 600000 }),
  );
  return Response.json(
    { authorize: provider + "/oauth2/authorize?" + query },
    {
      headers: {
        ...headers,
        "Set-Cookie":
          binding + "=" + nonce + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600",
      },
    },
  );
}
async function callback(req: Request, bucket: R2Bucket) {
  const params = new URL(req.url).searchParams;
  const record = await bucket.get(pending),
    flow = await record?.json<Pending>();
  const code = params.get("code");
  let result = params.has("error") ? "denied" : "expired";
  if (
    flow &&
    record &&
    flow.until > Date.now() &&
    flow.state === params.get("state") &&
    code &&
    req.headers
      .get("cookie")
      ?.split(/;\s*/)
      .includes(binding + "=" + flow.nonce)
  ) {
    const once = await bucket.put(pending, "null", { onlyIf: { etagMatches: record.etag } });
    if (once) {
      result = "exchange";
      try {
        const auth = await exchange(flow.client, {
          grant_type: "authorization_code",
          code,
          redirect_uri: redirect,
          code_verifier: flow.verifier,
        });
        result = "save";
        await bucket.put(storage, JSON.stringify({ auth }));
        result = "connected";
      } catch {
        // Keep only the failed stage. No code, token, or user data in logs.
        console.warn("Parqet connection failed", result);
      }
    }
  }
  return new Response(null, {
    status: 303,
    headers: {
      ...headers,
      Location: origin + "/admin/?parqet=" + result,
      "Set-Cookie": binding + "=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    },
  });
}

async function connection(bucket: R2Bucket) {
  const record = await bucket.get(storage);
  if (!record) return;
  const data = await record.json<Settings>();
  if (!data?.auth) return;
  let etag = record.etag;
  async function save() {
    const next = await bucket.put(storage, JSON.stringify(data), { onlyIf: { etagMatches: etag } });
    if (!next) throw Error("Concurrent update");
    etag = next.etag;
  }
  async function access() {
    if (data.auth.expires < Date.now() + 60000) {
      data.auth = await exchange(data.auth.client, {
        grant_type: "refresh_token",
        refresh_token: data.auth.refresh,
      });
      await save();
    }
    return { Authorization: "Bearer " + data.auth.access, "Content-Type": "application/json" };
  }
  async function list() {
    const { items } = await request<{ items: { id: string; name: string }[] }>("/portfolios", {
      headers: await access(),
    });
    return items.map(({ id, name }) => ({ id, name }));
  }
  async function selections(portfolio: string) {
    const { holdings } = await request<{ holdings: Holding[] }>("/performance", {
      method: "POST",
      headers: await access(),
      body: JSON.stringify({
        portfolioIds: [portfolio],
        currency: "CHF",
        interval: { type: "relative", value: "1d" },
      }),
    });
    return securities(holdings);
  }
  return { data, save, list, selections };
}
export async function market(req: Request, bucket: R2Bucket) {
  if (req.method !== "GET") return new Response(null, { status: 405 });
  return json(await refreshMarket(bucket).catch(() => null));
}
export async function refreshMarket(bucket: R2Bucket) {
  const conn = await connection(bucket);
  if (!conn?.data.published || !conn.data.stocks || !conn.data.portfolio) return null;
  const { data, save, selections } = conn;
  const stocks = conn.data.stocks,
    portfolio = conn.data.portfolio;
  if ((data.next || 0) <= Date.now()) {
    // Align to cron boundaries so small variations in delivery don't skip a tick.
    data.next = (Math.floor(Date.now() / 300000) + 1) * 300000;
    await save();
    data.result = extremes(await selections(portfolio), stocks);
    await save();
  }
  const result = data.result;
  if (!result || Date.now() - result.updated > 600000 || !(result.up || result.down)) return null;
  return result;
}
export async function financeAdmin(req: Request, bucket: R2Bucket) {
  const path = new URL(req.url).pathname;
  if (path === "/admin/parqet/callback" && req.method === "GET") return callback(req, bucket);
  if (
    path !== "/admin/api/parqet" ||
    req.method !== "POST" ||
    req.headers.get("origin") !== origin ||
    req.headers.get("X-CV-Action") !== "1" ||
    Number(req.headers.get("Content-Length") || Infinity) > 32000
  )
    return json({ error: "Accès refusé." }, 403);
  try {
    const form = await req.formData(),
      action = form.get("action");
    if (action === "start") return await start(bucket, "01a27b9d-1528-723d-8889-57edba480c70");
    if (action === "disconnect") {
      await bucket.delete(storage);
      return json({ connected: false });
    }
    const conn = await connection(bucket);
    if (!conn) return json({ connected: false });
    const { data, save, list, selections } = conn;
    if (action === "pause") {
      data.published = false;
      delete data.result;
      await save();
    }
    const portfolios = await list();
    const portfolio = String(form.get("portfolio") || data.portfolio || portfolios[0]?.id || "");
    if (!portfolios.some((p) => p.id === portfolio))
      return json({ error: "Aucun portefeuille accessible." }, 422);
    const items = await selections(portfolio);
    const stocks =
      action === "publish"
        ? items.filter((i) => form.getAll("isin").includes(i.isin)).map((i) => i.isin)
        : data.portfolio === portfolio
          ? data.stocks
          : undefined;
    if (action === "publish") {
      if (!stocks?.length) return json({ error: "Sélectionne au moins une action." }, 400);
      data.portfolio = portfolio;
      data.stocks = stocks;
      data.result = extremes(items, stocks);
      data.published = true;
      data.next = Date.now() + 300000;
      await save();
    }
    return json({
      connected: true,
      portfolios,
      portfolio,
      items,
      stocks,
      published: data.published && data.portfolio === portfolio,
    });
  } catch {
    return json({ error: "Parqet indisponible. Réessaie ou reconnecte ton compte." }, 502);
  }
}
