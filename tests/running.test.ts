import { expect, test } from "bun:test";
import { interval, running, sumRuns } from "../worker/running";
import { memoryBucket } from "./bucket";

const origin = "https://thomastp.ch",
  redirect = origin + "/admin/running/callback";
const run = {
  exerciseType: "RUNNING",
  activeDuration: "1875.123s",
  metricsSummary: { distanceMillimeters: "5112000", elevationGainMillimeters: "57000" },
};
test("28 jours civils suisses, uniquement les courses et les indicateurs complets", () => {
  expect(interval(new Date("2026-12-31T23:01:00Z"))).toBe(
    'exercise.interval.civil_start_time >= "2026-12-05T00:00:00" AND exercise.interval.civil_start_time < "2027-01-02T00:00:00"',
  );
  expect(sumRuns([run, { ...run, exerciseType: "WALKING" }])).toEqual({
    count: 1,
    km: 5.1,
    minutes: 31,
    gain: 57,
  });
  expect(sumRuns([run, { exerciseType: "TRAIL_RUN" }])).toEqual({
    count: 2,
    km: null,
    minutes: null,
    gain: null,
  });
});
test("Google Health en lecture seule, session liée au navigateur, aperçu privé puis publication et révocation", async () => {
  const bucket = memoryBucket(),
    real = globalThis.fetch;
  const send = (action: string) => {
    const body = new FormData();
    body.set("action", action);
    if (action === "connect")
      body.set(
        "config",
        JSON.stringify({
          web: {
            client_id: "local.apps.googleusercontent.com",
            client_secret: "example-only",
            redirect_uris: [redirect],
          },
        }),
      );
    return running(
      new Request(origin + "/admin/api/running", {
        method: "POST",
        headers: { Origin: origin, "X-CV-Action": "1", "Content-Length": "500" },
        body,
      }),
      bucket,
    );
  };
  const read = async () =>
    (await running(new Request(origin + "/api/activity/running"), bucket)).json();
  const auth = await send("connect");
  const params = new URL((await auth.json()).authorize).searchParams;
  expect(params.get("scope")).toBe(
    "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
  );
  expect(params.get("code_challenge_method")).toBe("S256");
  const back = (cookie = "") =>
    running(
      new Request(redirect + "?code=test&state=" + params.get("state"), { headers: { cookie } }),
      bucket,
    );
  const cookie = auth.headers.get("set-cookie")!.split(";")[0];
  expect((await back()).headers.get("location")).toEndWith("running=expired");
  let revoked = false;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    expect(init.redirect).toBe("manual");
    if (url.endsWith("/token"))
      return Response.json({
        access_token: "access-placeholder",
        refresh_token: "private-placeholder",
      });
    if (url.endsWith("/revoke")) {
      revoked = true;
      return Response.json({});
    }
    if (url.includes("identity?")) return Response.json({ healthUserId: "test" });
    const q = new URL(url).searchParams;
    expect(q.get("fields")).not.toMatch(/heart|route|location/i);
    return Response.json({
      dataPoints: [{ exercise: run }],
      nextPageToken: q.has("pageToken") ? undefined : "p2",
    });
  }) as unknown as typeof fetch;
  try {
    expect((await back(cookie)).headers.get("location")).toEndWith("running=connected");
    expect((await back(cookie)).headers.get("location")).toEndWith("running=expired");
    expect(await read()).toBeNull();
    expect(await (await send("load")).text()).not.toMatch(/private-placeholder|example-only/);
    await send("publish");
    expect(await read()).toEqual({ count: 2, minutes: 63, km: 10.2, gain: 114 });
    await send("pause");
    expect(await read()).toBeNull();
    await send("disconnect");
    expect(revoked).toBe(true);
    expect((await send("publish")).status).toBe(403);
  } finally {
    globalThis.fetch = real;
  }
});
