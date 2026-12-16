import { expect, test } from "bun:test";
import { overview } from "../worker/index";
import { memoryBucket } from "./bucket";

const marketKey = "private/parqet-v1",
  runKey = "private/running-v1";
const finance = {
  published: true,
  portfolio: "example",
  stocks: ["demo"],
  auth: { access: "mock", expires: Date.now() + 3600000 },
};
const running = { published: true, refresh: "mock", client_id: "demo", client_secret: "local" };
test("L’arrivée d’un visiteur actualise les cartes publiées selon leur échéance sans doublon", async () => {
  const CV = memoryBucket(),
    old = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (url: string) => {
    if (url.endsWith("/token")) return Response.json({ access_token: "mock" });
    if (url.endsWith("/performance")) {
      calls.push("market");
      return Response.json({ holdings: [] });
    }
    if (url.includes("exercise/dataPoints:reconcile")) {
      calls.push("running");
      return Response.json({ dataPoints: [] });
    }
    throw Error();
  }) as unknown as typeof fetch;
  try {
    await CV.put(marketKey, JSON.stringify({ ...finance, published: false }));
    await CV.put(runKey, JSON.stringify({ ...running, published: false }));
    await overview(CV);
    expect(calls).toHaveLength(0);
    await CV.put(marketKey, JSON.stringify(finance));
    await CV.put(runKey, JSON.stringify(running));
    const before = Date.now();
    await Promise.all([overview(CV), overview(CV)]);
    expect(calls.sort()).toEqual(["market", "running"]);
    await overview(CV);
    expect(calls).toHaveLength(2);
    const m = await (await CV.get(marketKey))!.json<{ next: number }>();
    const r = await (await CV.get(runKey))!.json<{ next: number }>();
    expect(m.next).toBeGreaterThanOrEqual(before + 3600000);
    expect(m.next).toBeLessThanOrEqual(Date.now() + 3600000);
    expect(r.next).toBeGreaterThanOrEqual(before + 21600000);
    expect(r.next).toBeLessThanOrEqual(Date.now() + 21600000);
    await CV.put(marketKey, JSON.stringify(finance));
    await overview(CV);
    expect(calls).toEqual(["market", "running", "market"]);
  } finally {
    globalThis.fetch = old;
  }
});
test("Une erreur Parqet ne bloque pas Google Health", async () => {
  const CV = memoryBucket(),
    old = globalThis.fetch;
  await CV.put(marketKey, JSON.stringify(finance));
  await CV.put(runKey, JSON.stringify(running));
  globalThis.fetch = (async (url: string) =>
    url.endsWith("/performance")
      ? new Response(null, { status: 503 })
      : Response.json({ access_token: "mock" })) as unknown as typeof fetch;
  try {
    expect((await overview(CV)).markets).toBeNull();
    expect((await (await CV.get(runKey))!.json<{ synced: number }>()).synced).toBeGreaterThan(0);
  } finally {
    globalThis.fetch = old;
  }
});
