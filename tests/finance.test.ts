import { expect, test } from "bun:test";
import { financeAdmin, market, refreshMarket } from "../worker/finance";
import { memoryBucket } from "./bucket";
const origin = "https://thomastp.ch";
function action(action: string, isin?: string) {
  const body = new FormData();
  body.set("action", action);
  if (isin) body.set("isin", isin);
  return new Request(origin + "/admin/api/parqet", {
    method: "POST",
    headers: { "Content-Length": "400", Origin: origin, "X-CV-Action": "1" },
    body,
  });
}
test("Parqet lie le retour au navigateur, garde les jetons privés et attend la validation des titres", async () => {
  const bucket = memoryBucket(),
    real = globalThis.fetch;
  const start = await financeAdmin(action("start"), bucket);
  const auth = new URL((await start.json()).authorize);
  expect(auth.searchParams.get("scope")).toBe("portfolio:read");
  const callback =
    auth.searchParams.get("redirect_uri") + "?code=local&state=" + auth.searchParams.get("state");
  const cookie = start.headers.get("set-cookie")!.split(";")[0];
  expect((await financeAdmin(new Request(callback), bucket)).headers.get("location")).toEndWith(
    "parqet=expired",
  );
  const calls: string[] = [];
  globalThis.fetch = (async (path: string, init: RequestInit) => {
    calls.push(path);
    expect(init.redirect).toBe("manual");
    if (path.endsWith("/oauth2/token")) {
      expect((init.body as URLSearchParams).get("code_verifier")).toHaveLength(43);
      return Response.json({
        access_token: "privateToken",
        refresh_token: "privateRefresh",
        expires_in: 3600,
      });
    }
    if (path.endsWith("/portfolios")) return Response.json({ items: [{ id: "p1", name: "Test" }] });
    if (path.endsWith("/performance")) {
      expect(JSON.parse(String(init.body)).interval.value).toBe("1d");
      return Response.json({
        holdings: [
          {
            asset: { name: "Example", isin: "test", type: "security" },
            position: { shares: 1000, isSold: false },
            startQuote: { price: 50, datetime: "2026-11-14T15:30Z", currency: "CHF" },
            quote: { price: 51, datetime: "2026-11-15T15:30Z", currency: "CHF" },
          },
        ],
      });
    }
    throw Error("unexpected request");
  }) as unknown as typeof fetch;
  try {
    const request = new Request(callback, { headers: { cookie } });
    expect((await financeAdmin(request, bucket)).headers.get("location")).toEndWith(
      "parqet=connected",
    );
    expect((await financeAdmin(request, bucket)).headers.get("location")).toEndWith(
      "parqet=expired",
    );
    expect(calls).toHaveLength(1);
    const publicReq = new Request(origin + "/api/activity/markets");
    expect(await (await market(publicReq, bucket)).json()).toBeNull();
    const preview = await financeAdmin(action("load"), bucket);
    expect(await preview.text()).not.toContain("privateToken");
    expect(await (await market(publicReq, bucket)).json()).toBeNull();
    expect((await financeAdmin(action("publish", "test"), bucket)).ok).toBe(true);
    const v = await (await market(publicReq, bucket)).json();
    expect(v.up).toEqual({ name: "Example", pct: 2, at: "2026-11-15T15:30Z" });
    expect(v.down).toBeNull();
    await financeAdmin(action("pause"), bucket);
    expect(await (await market(publicReq, bucket)).json()).toBeNull();
  } finally {
    globalThis.fetch = real;
  }
});

const key = "private/parqet-v1";
const oldResult = {
  up: { name: "Demo", pct: 1, at: "2026-11-15T15:30Z" },
  down: null,
  updated: Date.now() - 3 * 3600000,
};
const scenario = {
  published: true,
  portfolio: "private",
  stocks: ["demo"],
  auth: { client: "example", access: "expired", refresh: "first", expires: 1 },
  result: oldResult,
  next: Date.now() + 1800000,
};
const rotated = () =>
  Response.json({ access_token: "new", refresh_token: "second", expires_in: 3600 });
const quotes = () =>
  Response.json({
    holdings: [
      {
        asset: { name: "Demo", isin: "demo", type: "security" },
        position: { shares: 1000, isSold: false },
        startQuote: { price: 50, datetime: "2026-11-14T15:30Z", currency: "CHF" },
        quote: { price: 51, datetime: "2026-11-15T15:30Z", currency: "CHF" },
      },
    ],
  });
test("Après une nuit ou un ancien échec, les visites partagent un seul renouvellement", async () => {
  const bucket = memoryBucket(),
    real = globalThis.fetch;
  await bucket.put(key, JSON.stringify(scenario));
  const calls: string[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push(url);
    if (url.endsWith("/token")) {
      const form = init.body as URLSearchParams;
      expect(form.get("grant_type")).toBe("refresh_token");
      expect(form.get("refresh_token")).toBe("first");
      return rotated();
    }
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer new");
    return quotes();
  }) as unknown as typeof fetch;
  try {
    const results = await Promise.all([refreshMarket(bucket), refreshMarket(bucket)]);
    expect(results.every((r) => r?.up)).toBe(true);
    expect((await refreshMarket(bucket))?.up?.pct).toBe(2);
    expect(calls).toHaveLength(2);
    const saved = await (await bucket.get(key))!.json<typeof scenario>();
    expect(saved.auth.refresh).toBe("second");
    expect(saved.next).toBeGreaterThanOrEqual(saved.result.updated + 3600000);
  } finally {
    globalThis.fetch = real;
  }
});
test("Une panne des cours après rotation conserve le jeton et le dernier relevé daté, puis récupère à la visite suivante", async () => {
  const bucket = memoryBucket(),
    real = globalThis.fetch;
  await bucket.put(key, JSON.stringify(scenario));
  let calls = 0;
  globalThis.fetch = (async (url: string) => {
    calls++;
    if (url.endsWith("/token")) return rotated();
    return calls === 2 ? new Response(null, { status: 503 }) : quotes();
  }) as unknown as typeof fetch;
  try {
    const before = Date.now();
    expect(await refreshMarket(bucket)).toEqual({ ...oldResult, stale: true });
    expect(await refreshMarket(bucket)).toEqual({ ...oldResult, stale: true });
    expect(calls).toBe(2);
    const saved = await (await bucket.get(key))!.json<typeof scenario>();
    expect(saved.auth.refresh).toBe("second");
    expect(saved.next).toBeGreaterThanOrEqual(before + 300000);
    expect(saved.next).toBeLessThanOrEqual(Date.now() + 300000);
    await bucket.put(key, JSON.stringify({ ...saved, next: 0 }));
    expect((await refreshMarket(bucket))?.up?.pct).toBe(2);
    expect(calls).toBe(3);
  } finally {
    globalThis.fetch = real;
  }
});
test("Un refus 401 anticipé renouvelle une fois, puis une révocation explicite arrête les appels", async () => {
  const bucket = memoryBucket(),
    real = globalThis.fetch;
  await bucket.put(
    key,
    JSON.stringify({ ...scenario, auth: { ...scenario.auth, expires: Date.now() + 600000 } }),
  );
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    if (calls === 1) return new Response(null, { status: 401 });
    if (calls === 2) return rotated();
    if (calls === 3) return quotes();
    return Response.json({ error: "invalid_grant" }, { status: 400 });
  }) as unknown as typeof fetch;
  try {
    expect((await refreshMarket(bucket))?.up?.pct).toBe(2);
    expect(calls).toBe(3);
    await bucket.put(key, JSON.stringify(scenario));
    expect(await refreshMarket(bucket)).toBeNull();
    expect(await refreshMarket(bucket)).toBeNull();
    expect(await (await financeAdmin(action("load"), bucket)).json()).toEqual({
      connected: false,
      reconnect: true,
    });
    expect(calls).toBe(4);
  } finally {
    globalThis.fetch = real;
  }
});
test("Une cotation sans mouvement garde la carte et un aperçu trop ancien est écarté", async () => {
  const bucket = memoryBucket(),
    real = globalThis.fetch;
  globalThis.fetch = (async () => Response.json({ holdings: [] })) as unknown as typeof fetch;
  try {
    await bucket.put(
      key,
      JSON.stringify({ ...scenario, auth: { ...scenario.auth, expires: Date.now() + 600000 } }),
    );
    expect(await refreshMarket(bucket)).toMatchObject({ up: null, down: null });
    await bucket.put(
      key,
      JSON.stringify({
        ...scenario,
        failures: 1,
        result: { ...oldResult, updated: Date.now() - 73 * 3600000 },
      }),
    );
    expect(await refreshMarket(bucket)).toBeNull();
  } finally {
    globalThis.fetch = real;
  }
});
