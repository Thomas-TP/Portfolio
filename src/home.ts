import { clientCareer, escapeText as esc, snapshot } from "./career";
import {
  MapPin,
  Sun,
  Moon,
  Monitor,
  Cake,
  Layers,
  Volume2,
  VolumeX,
  ArrowUpRight,
  FileText,
  Mail,
  Share2,
} from "lucide";
import { faWhatsapp, faGithub, faLinkedinIn } from "@fortawesome/free-brands-svg-icons";
import { icon } from "./icons";
import { languages, translate, urlFor, type Language, github, linkedin } from "./pages";
const arrow = `<span class="arrow">${icon(ArrowUpRight)}</span>`;
const brands = [
  ["LinkedIn", linkedin, faLinkedinIn],
  ["GitHub", github, faGithub],
  ["WhatsApp", "https://wa-redirect.thomastp.workers.dev/", faWhatsapp],
] as const;
const bars = [
  7, 11, 8, 16, 20, 14, 9, 25, 40, 33, 48, 37, 22, 12, 31, 54, 72, 56, 33, 63, 95, 76, 48, 34, 47,
  68, 44, 28, 15, 24, 41, 48, 28, 15, 7, 18, 12, 9, 6,
];
export function home(lang: Language, mode = "auto", soundOn = true, c = clientCareer()) {
  const info = snapshot(lang, c);
  const t = translate(lang);
  const share = t("Partager le portfolio", "Share portfolio");
  const themeLabels = {
    auto: t("Système", "System"),
    light: t("Clair", "Light"),
    dark: t("Sombre", "Dark"),
  };
  const mute = t("Couper le son", "Mute"),
    unmute = t("Activer le son", "Enable sound");
  return `<header>
 <div class="wordmark"><button type="button" disabled class="monogram" aria-label="${t("TP · Mini-jeu Kategora, triple clic ou touche Entrée", "TP · Kategora challenge, triple click or Enter")}"><svg viewBox="0 0 82 53" aria-label="TP" role="img"><path fill="currentColor" fill-rule="evenodd" d="M1 2H40V14H27V51H13V14H1ZM43 2H63C87 2 87 38 63 38H56V51H43ZM56 13V27H62C71 27 71 13 62 13Z"/></svg>
 <span class="flag" aria-hidden="true"></span></button><time></time></div>
 <a class="credit" href="https://calyroc.com/${lang}" target="_blank" rel="noopener noreferrer">${t("Créé par", "Created by")} <img src="/brands/calyroc.webp" alt=""><strong>Calyroc</strong></a>
 <div class="tools">
 <div class="seg">${languages.map((l) => `<a href="${urlFor("home", l)}" data-lang="${l}" ${lang === l ? 'aria-current="page"' : ""} lang="${l}" aria-label="${l === "fr" ? "FR · Français" : "EN · English"}">${l.toUpperCase()}</a>`).join("")}</div>
 <button class="audio" data-js data-sound aria-label="${soundOn ? mute : unmute}" title="${soundOn ? mute : unmute}">${icon(soundOn ? Volume2 : VolumeX)}</button>
 <div class="seg" data-js>${(
   [
     ["light", Sun],
     ["auto", Monitor],
     ["dark", Moon],
   ] as const
 )
   .map(
     ([key, node]) =>
       `<button data-theme="${key}" aria-pressed="${key === mode}" title="${themeLabels[key]}" aria-label="${themeLabels[key]}">${icon(node)}</button>`,
   )
   .join("")}</div>
 <button class="share" type="button" data-js data-share aria-label="${share}" title="${share}">${icon(Share2)}</button>
 <span class="share-feedback" role="status" aria-live="polite"></span>
 </div></header>
 <div class="grid">
 <div class="card profile"><a class="profile-link" data-view="profil" href="${urlFor("profil", lang)}" aria-label="${t("À propos de Thomas Prud’homme", "About Thomas Prud’homme")}"></a>
 <span class="portrait"><img src="/thomas.jpg" fetchpriority="high" alt=""><img class="avatar" src="/memoji.webp" alt=""></span>
 <div class="who"><h1 class="name">Thomas <br>Prud'homme</h1>
 <span class="job">${esc(info.title)}</span></div>
 <span class="bio"><span>${icon(MapPin)}${t("Arc lémanique", "Lake Geneva")}</span><span>${icon(Cake)}<span class="age">CFC</span></span><span>${icon(Layers)}${esc(info.course)}</span></span>
 <a class="availability" href="${urlFor("contact", lang)}" data-view="contact" ${info.availability ? "" : "hidden"}><i></i><span>${info.availability}</span>${icon(ArrowUpRight)}</a></div>
 <a class="card kategora" data-view="kategora" href="${urlFor("kategora", lang)}">${arrow}
 <span class="title">Kategora</span><span class="subtitle">${t("Le petit bac en famille", "Family word game")}</span>
 <span aria-hidden="true" class="objects"><i>P</i><i>A</i><i>M</i><i>R</i><span class="key model"></span></span>
 </a>
 <a class="card swiss" data-view="swiss3design" href="${urlFor("swiss3design", lang)}">${arrow}<span class="title">Swiss3Design</span><span class="subtitle">${t("Objets imprimés en 3D", "3D-printed objects")}</span>
 <span class="vase model" aria-hidden="true"></span></a>
 <a class="card tom" data-view="tomboard" href="${urlFor("tomboard", lang)}">${arrow}<span class="title">TomBoard</span><span class="subtitle">${t("Soundboard pour Windows", "Soundboard for Windows")}</span>
 <span class="wave" aria-hidden="true">${bars.map((v, i) => `<i style="--h:${v}%;--i:${i}"></i>`).join("")}</span></a>
 <a class="card journey" data-view="parcours" href="${urlFor("parcours", lang)}">${arrow}<span class="title">${t("Parcours", "Journey")}</span><span class="subtitle"><b></b><span class="status">${esc(info.status)}</span></span></a>
 <div class="actions"><a data-view="cv" href="${urlFor("cv", lang)}">${icon(FileText)}<span>${t("Mon CV", "My CV")}</span></a><a data-view="contact" href="${urlFor("contact", lang)}">${icon(Mail)}Contact</a></div>
 <nav aria-label="${t("Réseaux", "Social links")}">${brands.map(([name, url, brand]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" title="${name}" aria-label="${name}"><svg viewBox="0 0 ${brand.icon[0]} ${brand.icon[1]}" fill="currentColor"><path d="${brand.icon[4]}"/></svg></a>`).join("")}</nav>
 </div>`;
}
