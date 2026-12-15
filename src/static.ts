import { readFileSync } from "node:fs";
import { home } from "./home";
import { metadata } from "./metadata";
import { story } from "./stories";
import {
  copyFor,
  email,
  github,
  languages,
  linkedin,
  origin,
  owner,
  pages,
  translate,
  urlFor,
  type Language,
  type Page,
  type Section,
} from "./pages";

export const entries = languages.flatMap((lang) =>
  pages.map((page) => ({ lang, page, path: urlFor(page, lang) })),
);
export const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .filter((e) => e.page !== "defi")
  .map((e) => `  <url><loc>${origin}${e.path}</loc></url>`)
  .join("\n")}
</urlset>`;
export const robots = `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml
`;

function reading(page: Section, lang: Language) {
  const t = translate(lang);
  const other = lang === "fr" ? "en" : "fr";
  const back = `<a href="${urlFor("home", lang)}">← ${owner}</a>`;
  const labels = {
    profil: t("À propos de Thomas Prud’homme", "About Thomas Prud’homme"),
    parcours: t("Mon parcours en informatique", "My IT journey"),
    kategora: "Kategora",
    swiss3design: "Swiss3Design",
    tomboard: "TomBoard",
    contact: t("Contacter Thomas Prud’homme", "Contact Thomas Prud’homme"),
    cv: t("CV de Thomas Prud’homme", "Thomas Prud’homme’s CV"),
    defi: t("Mini-jeu Kategora", "Kategora challenge"),
  };
  let content = story(page, t, lang);
  if (page === "cv") {
    const resume = readFileSync(`src/resume/${lang}.html`, "utf8").replace(
      /<h1 class="cv-name">.*?<\/h1>/,
      "",
    );
    content = `<p><a class="btn" href="/cv-${lang}.pdf">${t("Télécharger mon CV", "Download my CV")} (PDF)</a></p><div class="resume">${resume}</div>`;
  } else if (page === "contact") {
    content = `<div class="line"><a href="mailto:${email}">${email}</a><a class="btn" href="${linkedin}">LinkedIn</a><a class="btn" href="${github}">GitHub</a></div>`;
  } else if (page === "defi") {
    content = `<a href="${urlFor("kategora", lang)}">${t("Découvrir Kategora", "Explore Kategora")}</a>`;
  }
  return `<header>${back}<a href="${urlFor(page, other)}" lang="${other}">${other === "fr" ? "Français" : "English"}</a></header>
 <article class="details"><h1>${labels[page]}</h1>
 ${page === "cv" ? "" : `<p>${copyFor(page, lang).description}</p>`}
 ${page === "cv" ? content : content.replaceAll("<h3>", "<h2>").replaceAll("</h3>", "</h2>")}
 </article>`;
}

export function renderPage(template: string, page: Page, lang: Language) {
  return template
    .replace(/<noscript[\s\S]*?<\/noscript\s*>/, "")
    .replace('<html lang="fr"', `<html lang="${lang}"`)
    .replace(/<meta name="portfolio-head"\s*\/?>/, () => metadata(page, lang))
    .replace('<main id="site"></main>', () =>
      page === "home"
        ? `<main id="site">${home(lang)}</main>`
        : `<main id="site" class="reading">${reading(page, lang)}</main>`,
    );
}
