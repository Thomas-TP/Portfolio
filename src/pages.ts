import { clientCareer, snapshot } from "./career.ts";
export const languages = ["fr", "en"] as const;
export type Language = (typeof languages)[number];
export type Translator = (fr: string, en: string) => string;
export const translate =
  (lang: Language): Translator =>
  (fr, en) =>
    lang === "fr" ? fr : en;
export const origin = "https://thomastp.ch";
export const owner = "Thomas Prud’homme";
export const github = "https://github.com/Thomas-TP";
export const linkedin = "https://www.linkedin.com/in/thomas-tp";
export const email = "thomas@prudhomme.li";

const slugs = {
  home: ["", ""],
  profil: ["profil/", "about/"],
  parcours: ["parcours/", "experience/"],
  kategora: ["kategora/", "kategora/"],
  swiss3design: ["swiss3design/", "swiss3design/"],
  tomboard: ["tomboard/", "tomboard/"],
  cv: ["cv/", "resume/"],
  contact: ["contact/", "contact/"],
  defi: ["kategora/defi/", "kategora/challenge/"],
} as const;
export type Page = keyof typeof slugs;
export type Section = Exclude<Page, "home">;
export const pages = Object.keys(slugs) as Page[];
export function urlFor(page: Page, lang: Language) {
  return lang === "en" ? "/en/" + slugs[page][1] : "/" + slugs[page][0];
}
export function pageAt(path: string, lang: Language) {
  return pages.find((page) => urlFor(page, lang) === path);
}

export function copyFor(page: Page, lang: Language, c = clientCareer()) {
  const info = snapshot(lang, c);
  const t = translate(lang);
  const [title, description] = {
    home: [
      t(
        "Thomas Prud’homme — Étudiant en infrastructure IT à Genève",
        "Thomas Prud’homme — IT infrastructure student in Geneva",
      ),
      t(
        "Je prépare un CFC d’informaticien à Genève et je fais mon alternance chez CMS Suisse à Lancy. Découvre mes projets Kategora, Swiss3Design et TomBoard.",
        "I study IT operations and infrastructure in Geneva and work at CMS Switzerland in Lancy. Explore my projects Kategora, Swiss3Design and TomBoard.",
      ),
    ],
    profil: [
      t("À propos de Thomas Prud’homme", "About Thomas Prud’homme"),
      t(
        "Du premier jeu vidéo à mon installation Home Assistant sur Raspberry Pi, voici comment je me suis lancé dans l’informatique et l’automatisation.",
        "From my first video game to running Home Assistant on a Raspberry Pi, here’s how I got into IT and home automation in the Lake Geneva region.",
      ),
    ],
    parcours: [
      t(
        "CFC en informatique et stage chez CMS Suisse | Thomas Prud’homme",
        "IT training and placement at CMS Switzerland | Thomas Prud’homme",
      ),
      t(
        "Mon CFC en exploitation et infrastructure à Geneva Institute of Technology et mon stage IT chez CMS Suisse à Lancy, de novembre 2026 à juillet 2027.",
        "My IT operations and infrastructure training at Geneva Institute of Technology and my placement at CMS Switzerland in Lancy from November 2026 to July 2027.",
      ),
    ],
    kategora: [
      t(
        "Kategora, le petit bac sur Android et le Web | Thomas Prud’homme",
        "Kategora, a multiplayer word game | Thomas Prud’homme",
      ),
      t(
        "J’ai créé Kategora pour jouer au petit bac en famille sans papier ni crayon. Découvre le jeu sur Android et le Web et essaie une manche de 60 secondes.",
        "I built Kategora to play Categories with my family without pen and paper. Explore the Android and web game and try a 60-second round.",
      ),
    ],
    swiss3design: [
      t(
        "Swiss3Design, impression 3D à Gland | Thomas Prud’homme",
        "Swiss3Design, 3D printing in Gland | Thomas Prud’homme",
      ),
      t(
        "À Gland, je conçois et imprime des objets en 3D pour Swiss3Design. Découvre une pièce, mon atelier et la boutique que j’ai développée.",
        "I design and 3D print objects in Gland, Switzerland. Explore a piece, my workshop and the online store I built for Swiss3Design.",
      ),
    ],
    tomboard: [
      t(
        "TomBoard, ma soundboard pour Windows | Thomas Prud’homme",
        "TomBoard, a Windows soundboard | Thomas Prud’homme",
      ),
      t(
        "J’ai développé TomBoard pour jouer des sons au clavier et modifier ma voix sur Windows. Essaie la démo et découvre le projet sur GitHub.",
        "I built TomBoard to trigger audio clips and change my voice on Windows. Try the soundboard demo and explore the source code on GitHub.",
      ),
    ],
    cv: [
      t(
        "CV de Thomas Prud’homme — Exploitation et infrastructure",
        "Thomas Prud’homme’s CV — IT operations and infrastructure",
      ),
      t(
        "Mon CV, ma formation à Genève, mes stages et mes compétences en systèmes et réseaux. Je suis ouvert à de nouvelles opportunités dès août 2027.",
        "My CV, training in Geneva, placements and experience with systems and networks. I’m open to new opportunities in the Lake Geneva region from August 2027.",
      ),
    ],
    contact: [
      t("Contacter Thomas Prud’homme", "Contact Thomas Prud’homme"),
      t(
        "Une question sur Kategora, Swiss3Design ou TomBoard, ou une opportunité dans l’Arc lémanique ? Écris-moi par e-mail ou avec le formulaire.",
        "Have a question about Kategora, Swiss3Design or TomBoard, or an opportunity in the Lake Geneva region? Send me an email or a message.",
      ),
    ],
    defi: [
      t("Mini-jeu Kategora | Thomas Prud’homme", "Kategora challenge | Thomas Prud’homme"),
      t("Trouve trois mots en une minute.", "Find three words in one minute."),
    ],
  }[page];
  if (page === "home" || page === "parcours" || page === "cv") {
    const label =
      page === "home"
        ? t("Thomas Prud’homme — Informatique à Genève", "Thomas Prud’homme — IT in Geneva")
        : page === "parcours"
          ? t(
              "Formation et expérience IT | Thomas Prud’homme",
              "IT training and experience | Thomas Prud’homme",
            )
          : title;
    return {
      title: label,
      description:
        (page === "home"
          ? ""
          : page === "cv"
            ? t("Mon CV. ", "My CV. ")
            : t("Mon parcours. ", "My journey. ")) + info.summary,
    };
  }
  return { title, description };
}
