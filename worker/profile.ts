import type { R2Bucket } from "@cloudflare/workers-types";
import { initialCareer, cleanCareer, escapeText, type Career } from "../src/career";
import { home } from "../src/home";
import { story } from "../src/stories";
import { metadata } from "../src/metadata";
import { copyFor, translate, pageAt } from "../src/pages";
import type { Env } from "./documents";
const key = "portfolio/profile.v1.json";
export async function readProfile(bucket: R2Bucket) {
  const record = await bucket.get(key);
  return record
    ? { career: cleanCareer(await record.json()), version: record.etag }
    : { career: initialCareer, version: "initial" };
}
export async function writeProfile(bucket: R2Bucket, form: FormData) {
  const career = cleanCareer(JSON.parse(String(form.get("career"))));
  const version = String(form.get("version"));
  if (!version || version.length > 120) throw Error("Invalid version");
  const saved = await bucket.put(key, JSON.stringify(career), {
    onlyIf: version === "initial" ? { etagDoesNotMatch: "*" } : { etagMatches: version },
  });
  return saved ? { career, version: saved.etag } : null;
}
export function personalize(html: string, path: string, c: Career) {
  const lang = path.startsWith("/en/") ? "en" : "fr",
    page = pageAt(path, lang);
  if (!page) return html;
  const encoded = encodeURIComponent(JSON.stringify(c));
  let doc = html
    .replace(/<main\b/, () => `<main data-career="${encoded}"`)
    .replace(/<title>[\s\S]*?<\/script>(?=\s*(?:<|$))/, (m) =>
      m.includes("application/ld+json") ? metadata(page, lang, c) : m,
    );
  if (page === "home")
    doc = doc.replace(
      /(<main\b[^>]*>)[\s\S]*?<\/main>/,
      (_, start) => start + home(lang, "auto", true, c) + "</main>",
    );
  if (page === "parcours" || page === "profil") {
    const rendered = story(page, translate(lang), lang, c)
      .replaceAll("<h3>", "<h2>")
      .replaceAll("</h3>", "</h2>");
    doc = doc.replace(
      /(<article class="details"><h1>[^<]*<\/h1>)[\s\S]*?<\/article>/,
      (_, start) =>
        start +
        "<p>" +
        escapeText(copyFor(page, lang, c).description) +
        "</p>" +
        rendered +
        "</article>",
    );
  }
  return doc;
}
export async function renderProfile(req: Request, env: Env, custom?: Promise<Response>) {
  if (!["GET", "HEAD"].includes(req.method)) return new Response(null, { status: 405 });
  const [page, profile] = await Promise.all([
    custom ?? env.ASSETS.fetch(new Request(req.url)),
    readProfile(env.CV).catch(() => null),
  ]);
  if (!page.ok || !page.headers.get("Content-Type")?.includes("text/html")) return page;
  const headers = new Headers(page.headers);
  for (const k of ["Content-Length", "ETag", "Last-Modified", "Content-Encoding"])
    headers.delete(k);
  headers.set("Cache-Control", "private, no-cache");
  return new Response(
    req.method === "HEAD"
      ? null
      : personalize(await page.text(), new URL(req.url).pathname, profile?.career ?? initialCareer),
    { headers },
  );
}
