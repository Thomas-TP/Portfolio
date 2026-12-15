type Repo = { language: string | null; fork: boolean; stargazers_count: number };
export function gitData(html: string, repos: Repo[]) {
  const count = new Map<string, number>();
  for (const [, id, value] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  ))
    count.set(id, Number(value.replaceAll(",", "")) || 0);
  const days = Array.from(
    html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d\d-\d\d)"[^>]*id="([^"]+)"/g),
    ([, date, id]) => ({ date, count: count.get(id) }),
  )
    .filter((d) => d.count !== undefined)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-365);
  if (days.length < 360 || !Array.isArray(repos) || repos.length < 1)
    throw Error("Incomplete data");
  const langs = new Map<string, number>();
  let stars = 0;
  for (const r of repos) {
    if (r.fork) continue;
    stars += r.stargazers_count;
    if (r.language) langs.set(r.language, (langs.get(r.language) ?? 0) + 1);
  }
  return {
    days,
    stars,
    repos: repos.length,
    languages: Array.from(langs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3),
  };
}
export function playData(html: string) {
  const downloads = html.match(/>([0-9,.]+[KMB]?\+)<\/div>\s*<div[^>]*>Downloads<\/div>/)?.[1];
  if (!downloads || !html.includes("Kategora")) throw Error("Missing listing");
  return { downloads };
}
export async function readActivity(source: string, send = fetch) {
  const get = async (url: string) => {
    const r = await send(url, {
      headers: {
        "User-Agent": "ThomasTP-Portfolio/1.0 (+https://thomastp.ch)",
        "Accept-Language": "en-US",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) throw Error("Upstream unavailable");
    return r;
  };
  if (source === "github") {
    const [html, repos] = await Promise.all([
      get("https://github.com/users/Thomas-TP/contributions").then((r) => r.text()),
      get("https://api.github.com/users/Thomas-TP/repos?per_page=100&type=owner").then(
        (r) => r.json() as Promise<Repo[]>,
      ),
    ]);
    return gitData(html, repos);
  }
  if (source === "play")
    return playData(
      await (
        await get("https://play.google.com/store/apps/details?id=app.kategora&hl=en&gl=ch")
      ).text(),
    );
  throw Error("Invalid source");
}
declare const caches: { default: Cache };
export async function activity(
  req: Request,
  ctx: import("@cloudflare/workers-types").ExecutionContext,
) {
  const source = new URL(req.url).pathname.split("/").at(-1)!;
  if (req.method !== "GET" || !["github", "play"].includes(source))
    return new Response(null, { status: 404 });
  const cache = caches.default,
    key = new Request("https://thomastp.ch/api/activity/" + source);
  const cached = await cache.match(key);
  const ttl = source === "play" ? 86400 : 900;
  const stamp = Number(cached?.headers.get("x-updated"));

  const serve = (r: Response) =>
    new Response(r.body, {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=120",
        "X-Updated": r.headers.get("x-updated")!,
      },
    });
  if (cached && Date.now() - stamp < ttl * 1000) return serve(cached);
  try {
    const data = await readActivity(source);
    const result = Response.json(data, {
      headers: { "cache-control": "public, max-age=172800", "x-updated": String(Date.now()) },
    });
    ctx.waitUntil(cache.put(key, result.clone()));
    return serve(result);
  } catch {
    return cached
      ? serve(cached)
      : new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
