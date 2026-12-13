import { profileAt } from "./profile";
import "./style.css";
import "./cards.css";
import "./cursors.css";
import { animate, stagger } from "motion";
import {
  createElement,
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
  X,
  type IconNode,
} from "lucide";
import { faWhatsapp, faGithub, faLinkedinIn } from "@fortawesome/free-brands-svg-icons";
import { sound, signature, note, tap } from "./sound";
import { panel, initPanel, sections, type Section } from "./panels";

const site = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!;
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
  system = matchMedia("(prefers-color-scheme: dark)");
const preferred = localStorage.getItem("lang");
let lang =
  preferred === "en" || preferred === "fr"
    ? preferred
    : navigator.language.startsWith("en")
      ? "en"
      : "fr";
const t = (fr: string, en: string) => (lang === "fr" ? fr : en);
const icon = (node: IconNode) =>
  createElement(node, { "aria-hidden": "true", "stroke-width": 1.85 }).outerHTML;
const arrow = `<span class="arrow">${icon(ArrowUpRight)}</span>`;
const brands = [
  ["LinkedIn", "https://www.linkedin.com/in/thomas-tp", faLinkedinIn],
  ["GitHub", "https://github.com/Thomas-TP", faGithub],
  ["WhatsApp", "https://wa-redirect.thomastp.workers.dev/", faWhatsapp],
] as const;
const bars = [
  7, 11, 8, 16, 20, 14, 9, 25, 40, 33, 48, 37, 22, 12, 31, 54, 72, 56, 33, 63, 95, 76, 48, 34, 47,
  68, 44, 28, 15, 24, 41, 48, 28, 15, 7, 18, 12, 9, 6,
];
const clock = new Intl.DateTimeFormat("fr-CH", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Zurich",
});
function refreshTime() {
  const today = new Date();
  const { age, intern } = profileAt(today);
  site.querySelector("time")!.textContent = clock.format(today);
  site.querySelector(".age")!.textContent = age + t(" ans", " yrs");
  site.querySelector(".status")!.textContent = intern
    ? t("Stage IT · CMS Suisse", "IT intern · CMS")
    : t("Ouvert aux opportunités", "Open to opportunities");
}
let webgl: boolean | undefined;
function canRender3D() {
  if (reduced.matches || !matchMedia("(pointer:fine)").matches) return false;
  if (webgl !== undefined) return webgl;
  const context = document.createElement("canvas").getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  webgl = Boolean(context);
  return webgl;
}
let clean: (() => void) | undefined;
let revision = 0;
function applyTheme() {
  const mode = root.dataset.theme ?? "auto";
  const dark = mode === "auto" ? system.matches : mode === "dark";
  root.classList.toggle("night", dark);
  document
    .querySelector("meta[name=theme-color]")!
    .setAttribute("content", dark ? "#0b0b0c" : "#ececef");
  for (const button of site.querySelectorAll<HTMLButtonElement>("button[data-theme]")) {
    button.setAttribute("aria-pressed", String(button.dataset.theme === mode));
  }
  return mode;
}
function render() {
  const rev = ++revision;
  clean?.();
  const mode = applyTheme();
  root.lang = lang;
  document.title = "Thomas Prud'homme — " + t("Étudiant en informatique", "IT student");
  const themeLabels = {
    auto: t("Système", "System"),
    light: t("Clair", "Light"),
    dark: t("Sombre", "Dark"),
  };
  const mute = t("Couper le son", "Mute"),
    unmute = t("Activer le son", "Enable sound");
  site.innerHTML = `<header>
 <div class="wordmark"><svg viewBox="0 0 82 53" aria-label="TP" role="img"><path fill="currentColor" fill-rule="evenodd" d="M1 2H40V14H27V51H13V14H1ZM43 2H63C87 2 87 38 63 38H56V51H43ZM56 13V27H62C71 27 71 13 62 13Z"/></svg>
 <span class="flag" aria-hidden="true"></span><time></time></div>
 <a class="credit" href="https://calyroc.com/${lang}" target="_blank" rel="noopener noreferrer">${t("Créé par", "Created by")} <img src="/brands/calyroc.webp" alt=""><strong>Calyroc</strong></a>
 <div class="tools">
 <div class="seg">${["fr", "en"].map((l) => `<button data-lang="${l}" aria-pressed="${lang === l}" lang="${l}" aria-label="${l === "fr" ? "Français" : "English"}">${l.toUpperCase()}</button>`).join("")}</div>
 <button class="audio" data-sound aria-label="${sound.on ? mute : unmute}" title="${sound.on ? mute : unmute}">${icon(sound.on ? Volume2 : VolumeX)}</button>
 <div class="seg">${(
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
 </div></header>
 <div class="grid">
 <button class="card profile" data-view="profil">
 <span class="portrait"><img src="/thomas.jpg" alt=""><img class="avatar" src="/memoji.webp" alt=""></span>
 <span class="who"><span class="name" role="heading" aria-level="1">Thomas<br>Prud'homme</span>
 <span class="job">${t("Étudiant en informatique", "IT student")}</span></span>
 <span class="bio"><span>${icon(MapPin)}${t("Arc lémanique", "Lake Geneva")}</span><span>${icon(Cake)}<span class="age"></span></span><span>${icon(Layers)}${t("Exploitation et<br> infrastructure", "Operations and<br> infrastructure")}</span></span>
 </button>
 <button class="card kategora" data-view="kategora">${arrow}
 <span class="title">Kategora</span><span class="subtitle">${t("Le petit bac en famille", "Family word game")}</span>
 <span aria-hidden="true" class="objects"><i>P</i><i>A</i><i>M</i><i>R</i><span class="key model"></span></span>
 </button>
 <button class="card swiss" data-view="swiss3design">${arrow}<span class="title">Swiss3Design</span><span class="subtitle">${t("Objets imprimés en 3D", "3D-printed objects")}</span>
 <span class="vase model" aria-hidden="true"></span></button>
 <button class="card tom" data-view="tomboard">${arrow}<span class="title">TomBoard</span><span class="subtitle">${t("Soundboard pour Windows", "Soundboard for Windows")}</span>
 <span class="wave" aria-hidden="true">${bars.map((v, i) => `<i style="--h:${v}%;--i:${i}"></i>`).join("")}</span></button>
 <button class="card journey" data-view="parcours">${arrow}<span class="title">${t("Parcours", "Journey")}</span><span class="subtitle"><b></b><span class="status"></span></span></button>
 <div class="actions"><button data-view="cv">${icon(FileText)}${t("Mon CV", "My CV")}</button><button data-view="contact">${icon(Mail)}Contact</button></div>
 <nav aria-label="${t("Réseaux", "Social links")}">${brands.map(([name, url, brand]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" title="${name}" aria-label="${name}"><svg viewBox="0 0 ${brand.icon[0]} ${brand.icon[1]}" fill="currentColor"><path d="${brand.icon[4]}"/></svg></a>`).join("")}</nav>
 </div>`;
  refreshTime();
  if (canRender3D()) {
    void import("./objects")
      .then(({ mountObjects }) => {
        if (rev === revision) clean = mountObjects();
      })
      .catch(() => {});
  }
}
let activePanel: AbortController | undefined;
function route() {
  activePanel?.abort();
  const view = location.hash.slice(1) as Section;
  if (!Object.hasOwn(sections, view)) {
    if (dialog.open) dialog.close();
    return;
  }
  const [title, content] = panel(view, t, lang);
  dialog.className = "panel-" + view;
  dialog.innerHTML = `<section><div class="bar"><h2 id="heading">${title}</h2><button data-close autofocus aria-label="${t("Fermer", "Close")}">${icon(X)}</button></div><div class="details">${content}</div></section>`;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector<HTMLElement>("[data-close]")?.focus();
  dialog.scrollTop = 0;
  if (!reduced.matches) {
    const from = site.querySelector('[data-view="' + view + '"]')?.getBoundingClientRect();
    const dx = from ? (from.left + from.width / 2 - innerWidth / 2) * 0.24 : 0;
    const dy = from ? (from.top + from.height / 2 - innerHeight / 2) * 0.24 : 16;
    animate(
      dialog,
      { opacity: [0, 1], scale: [0.89, 1], x: [dx, 0], y: [dy, 0] },
      { duration: 0.38, ease: [0.19, 0.91, 0.28, 1] },
    );
    animate(
      ".details > *",
      { opacity: [0, 1], y: [9, 0] },
      { delay: stagger(0.028, { startDelay: 0.07 }), duration: 0.28 },
    );
  }
  activePanel = new AbortController();
  initPanel(dialog, view, t, lang, activePanel.signal);
}
function close() {
  if (history.state?.panel) history.back();
  else {
    history.replaceState(null, "", location.pathname + location.search);
    route();
  }
}
dialog.addEventListener("close", () => {
  if (!dialog.open) {
    activePanel?.abort();
    dialog.replaceChildren();
  }
});
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
dialog.onclick = (e) => {
  if (e.target === dialog) close();
};
let first = true;
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest<HTMLElement>("button,a");
  if (!el) return;
  const data = el.dataset;
  if ("sound" in data) {
    sound.on = !sound.on;
    localStorage.setItem("sound", sound.on ? "on" : "off");
    const label = sound.on ? t("Couper le son", "Mute") : t("Activer le son", "Enable sound");
    for (const control of document.querySelectorAll<HTMLElement>("[data-sound]")) {
      control.title = label;
      control.setAttribute("aria-label", label);
      control.innerHTML = icon(sound.on ? Volume2 : VolumeX);
      control.dispatchEvent(new Event("soundchange"));
    }
    signature();
  } else if (!("pad" in data) && !("stop" in data)) {
    if (first) signature();
    else if ("close" in data) note(196);
    else tap();
  }
  first = false;
  if (data.theme) {
    root.dataset.theme = data.theme;
    localStorage.setItem("theme", data.theme);
    applyTheme();
  }
  if (data.lang) {
    lang = data.lang;
    localStorage.setItem("lang", lang);
    render();
    if (e.detail === 0) site.querySelector<HTMLElement>('[data-lang="' + lang + '"]')?.focus();
  }
  if ("close" in data) close();
  if (data.view) openPanel(data.view);
});
function openPanel(view: string) {
  if (dialog.open) history.replaceState({ panel: history.state?.panel }, "", "#" + view);
  else history.pushState({ panel: true }, "", "#" + view);
  route();
}
let combo = "",
  presses = 0,
  lastPress = 0;
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
  combo = (combo + e.key.toLowerCase()).slice(-8);
  if (combo === "kategora") {
    signature();
    openPanel("defi");
    combo = "";
  }
});
site.addEventListener("pointerdown", (e) => {
  if (!(e.target as Element).closest(".wordmark")) return;
  presses = Date.now() - lastPress < 650 ? presses + 1 : 1;
  lastPress = Date.now();
  if (presses === 3) {
    signature();
    openPanel("defi");
    presses = 0;
  }
});
site.addEventListener("pointermove", (e) => {
  if (reduced.matches || e.pointerType !== "mouse") return;
  root.style.setProperty("--mx", e.clientX + "px");
  root.style.setProperty("--my", e.clientY + "px");
});
window.addEventListener("hashchange", route);
system.onchange = applyTheme;
reduced.onchange = render;
render();
route();
setInterval(refreshTime, 30000);
if (!reduced.matches && !dialog.open) {
  animate(
    ".wordmark, .tools, .grid > *",
    { opacity: [0, 1], y: [16, 0], scale: [0.985, 1] },
    { duration: 0.52, delay: stagger(0.047), ease: [0.22, 0.85, 0.23, 1] },
  );
}
