import { clientCareer, snapshot, type Career } from "./career";
import {
  copyFor,
  email,
  github,
  linkedin,
  origin,
  owner,
  translate,
  urlFor,
  type Language,
  type Page,
} from "./pages";

function structuredData(page: Page, lang: Language, c: Career) {
  const { title, description } = copyFor(page, lang, c);
  const url = origin + urlFor(page, lang);
  const t = translate(lang);
  const site = {
    "@type": "WebSite",
    "@id": origin + "/#website",
    url: origin + "/",
    name: "Thomas Prud’homme",
    inLanguage: ["fr", "en"],
  };
  const info = snapshot(lang, c);
  const person = {
    "@type": "Person",
    "@id": origin + "/#thomas",
    name: owner,
    url: origin + "/",
    image: origin + "/thomas.jpg",
    sameAs: [github, linkedin],
    jobTitle: info.title + " · " + info.course,
    knowsAbout: [
      "Cloud computing",
      "Azure",
      "AWS",
      "Linux",
      "Home Assistant",
      "DevOps",
      t("Intelligence artificielle", "Artificial intelligence"),
      t("Automatisation", "Automation"),
    ],
    ...(page === "contact" ? { email } : {}),
    ...(info.active
      ? { worksFor: { "@type": "Organization", name: info.employer, location: c.place } }
      : {}),
    ...(info.studying
      ? { affiliation: { "@type": "EducationalOrganization", name: c.school } }
      : {}),
  };
  const author = { "@id": person["@id"] };
  const project = page === "kategora" || page === "tomboard" || page === "swiss3design";
  const entity = project
    ? {
        "@type": page === "swiss3design" ? "WebSite" : "SoftwareApplication",
        name: page === "kategora" ? "Kategora" : page === "tomboard" ? "TomBoard" : "Swiss3Design",
        url:
          page === "kategora"
            ? "https://kategor.app/" + lang + "/"
            : page === "tomboard"
              ? github + "/TomBoard"
              : "https://swiss3design.ch/" + lang,
        ...(page === "swiss3design"
          ? {}
          : page === "kategora"
            ? { operatingSystem: ["Android", "Web"], applicationCategory: "GameApplication" }
            : { operatingSystem: "Windows", applicationCategory: "MultimediaApplication" }),
        creator: author,
        description,
      }
    : author;
  const article = {
    "@type":
      page === "profil" || page === "home"
        ? "ProfilePage"
        : page === "contact"
          ? "ContactPage"
          : "WebPage",
    "@id": url + "#page",
    url,
    name: title,
    description,
    inLanguage: lang,
    isPartOf: { "@id": site["@id"] },
    author,
    mainEntity: entity,
  };
  return { "@context": "https://schema.org", "@graph": [site, person, article] };
}

export function metadata(page: Page, lang: Language, c = clientCareer()) {
  const { title, description } = copyFor(page, lang, c);
  const url = origin + urlFor(page, lang);
  const image = origin + "/og-portfolio.png?v=2";
  const alt = translate(lang)(
    "Thomas Prud’homme, étudiant en informatique. Le Léman et mon Memoji entouré des symboles de Kategora, Swiss3Design et TomBoard.",
    "Thomas Prud’homme, IT student. Lake Geneva and my Memoji surrounded by the symbols of Kategora, Swiss3Design and TomBoard.",
  );
  const fr = origin + urlFor(page, "fr");
  const en = origin + urlFor(page, "en");
  const tags: Record<string, string> = {
    description,
    robots: page === "defi" ? "noindex,follow" : "max-image-preview:large",
    "og:type": "website",
    "og:locale": lang === "fr" ? "fr_CH" : "en_GB",
    "og:site_name": owner,
    "og:url": url,
    "og:title": title,
    "og:description": description,
    "og:image": image,
    "og:image:type": "image/png",
    "og:image:width": "1200",
    "og:image:height": "630",
    "og:image:alt": alt,
    "twitter:card": "summary_large_image",
    "twitter:title": title,
    "twitter:description": description,
    "twitter:image": image,
    "twitter:image:alt": alt,
  };
  const escape = (s: string) =>
    s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
  return `<title>${escape(title)}</title>
 <link rel="canonical" href="${url}">
 <link rel="alternate" hreflang="fr" href="${fr}">
 <link rel="alternate" hreflang="en" href="${en}">
 <link rel="alternate" hreflang="x-default" href="${fr}">
 ${Object.entries(tags)
   .map(
     ([key, value]) =>
       `<meta ${key.startsWith("og:") ? "property" : "name"}="${key}" content="${escape(value)}">`,
   )
   .join("\n")}
 <script type="application/ld+json">${JSON.stringify(structuredData(page, lang, c)).replaceAll("<", "\\u003c")}</script>`;
}
