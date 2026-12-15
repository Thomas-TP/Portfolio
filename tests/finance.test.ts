import { expect, test } from "bun:test";
import { financeAdmin, market } from "../worker/finance";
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
