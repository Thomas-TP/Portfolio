import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { entries, renderPage, robots, sitemap } from "../src/static";
import { languages, origin, urlFor } from "../src/pages";

const template = readFileSync("index.html", "utf8");

test("les pages publiques sont lisibles et reliées dans les deux langues sans JavaScript", () => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const { page, lang, path } of entries) {
    const html = renderPage(template, page, lang);
    const body = html.split("<body>")[1];
    const url = origin + path;
    expect(body.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(`<html lang="${lang}"`);
    expect(html).toContain(`rel="canonical" href="${url}"`);
    expect(html).toContain(`property="og:url" content="${url}"`);
    for (const l of languages) {
      expect(html).toContain(`hreflang="${l}" href="${origin}${urlFor(page, l)}"`);
    }
    const graph = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1],
    )["@graph"];
    expect(graph.find((node: { url: string }) => node.url === url)).toBeDefined();
    const title = html.match(/<title>([^<]*)<\/title>/)![1];
    const description = html.match(/name="description" content="([^"]+)"/)![1];
    expect(titles.has(title)).toBe(false);
    expect(descriptions.has(description)).toBe(false);
    titles.add(title);
    descriptions.add(description);
    expect(sitemap.includes(`<loc>${url}</loc>`)).toBe(page !== "defi");
    expect(html.includes("noindex")).toBe(page === "defi");
    if (page === "home") {
      for (const target of entries.filter(
        (e) => e.lang === lang && e.page !== "defi" && e.page !== "home",
      )) {
        expect(body).toContain(`href="${target.path}"`);
      }
    }
    if (page === "profil" || page === "parcours" || page === "cv") {
      expect(body).toContain("Geneva Institute of Technology");
      expect(body).toContain("CMS");
    }
    if (page === "cv") expect(body).toContain(`href="/cv-${lang}.pdf"`);
  }
  expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
});
