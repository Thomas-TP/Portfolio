import { contact, type ContactEnv } from "./contact";
import { documents, type Env } from "./documents";
import { activity } from "./activity";
import { running, refreshRunning } from "./running";
import { market, refreshMarket } from "./finance";
import { renderProfile } from "./profile";
const headers = { "Cache-Control": "no-store" };
const fail = (status: number) => Response.json({ error: status }, { status, headers });

export async function check(request: Request, send = fetch) {
  const { pathname, searchParams } = new URL(request.url);
  if (pathname !== "/api/check") return fail(404);
  if (request.method !== "GET") return fail(405);
  const lang = searchParams.get("lang");
  const letter = searchParams.get("letter");
  const words = searchParams.getAll("w").map((w) => w.trim());
  if (
    (lang !== "fr" && lang !== "en") ||
    !letter ||
    !/^[A-Z]$/.test(letter) ||
    ![3, 5].includes(words.length) ||
    words.some((w) => w.length > 40)
  )
    return fail(400);
  const params = new URLSearchParams({ lang, letter });
  for (const word of words) params.append("w", word);
  try {
    const response = await send("https://kategor.app/check?" + params, {
      headers: { Accept: "application/json" },
      redirect: "manual",
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) return fail(response.status === 429 ? 429 : 502);
    const { results } = (await response.json()) as {
      results: { letter: boolean; long: boolean; known: boolean | null }[];
    };
    if (
      !Array.isArray(results) ||
      results.length !== words.length ||
      !results.every(
        (r) =>
          typeof r?.letter === "boolean" &&
          typeof r.long === "boolean" &&
          (r.known === null || typeof r.known === "boolean"),
      )
    )
      return fail(502);
    return Response.json(
      { results: results.map(({ letter, long, known }) => ({ letter, long, known })) },
      { headers },
    );
  } catch {
    return fail(503);
  }
}
export async function overview(bucket: Env["CV"]) {
  const [markets, running] = await Promise.all([
    refreshMarket(bucket).catch(() => null),
    refreshRunning(bucket).catch(() => null),
  ]);
  return { markets, running };
}
export default {
  async fetch(
    request: Request,
    env: Env & ContactEnv,
    ctx: import("@cloudflare/workers-types").ExecutionContext,
  ) {
    const { pathname } = new URL(request.url);
    // Finish rotating the authorization even when a visitor closes the page.
    function persist<T>(operation: Promise<T>) {
      ctx.waitUntil(
        operation.then(
          () => {},
          () => {},
        ),
      );
      return operation;
    }
    if (pathname === "/api/contact") return contact(request, env, fetch, ctx);
    if (pathname === "/api/check") return check(request);
    try {
      if (pathname === "/api/activity/overview") {
        if (request.method !== "GET") return fail(405);
        return Response.json(await persist(overview(env.CV)), { headers });
      }
      if (pathname === "/api/activity/running") return await running(request, env.CV);
      if (pathname === "/api/activity/markets") return await persist(market(request, env.CV));
      if (pathname.startsWith("/api/activity/")) return await activity(request, ctx);
      if (pathname === "/cv/" || pathname === "/en/resume/")
        return await renderProfile(request, env, documents(request, env));
      if (pathname.endsWith("/") && !pathname.startsWith("/admin") && !pathname.startsWith("/api/"))
        return await renderProfile(request, env);
      const response = documents(request, env);
      if (pathname === "/admin/api/parqet" || pathname === "/admin/parqet/callback")
        return await persist(response);
      return await response;
    } catch {
      return new Response("Service indisponible", { status: 503, headers });
    }
  },
};
