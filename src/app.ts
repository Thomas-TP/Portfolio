import { clientCareer, snapshot } from "./career";
import "./overview";
import { profileAt } from "./profile";
import "./style.css";
import "./cards.css";
import "./cursors.css";
import { Volume2, VolumeX, X } from "lucide";
import { sound, signature, note, tap, remember } from "./sound";
import { panel, initPanel } from "./panels";
import { home } from "./home";
import { shareLink } from "./share";
import { icon } from "./icons";
import { metadata } from "./metadata";
import { origin, pageAt, pages, translate, urlFor, type Section, type Page } from "./pages";
import "./resume/resume.css";
import "./discovery.css";
import {
  changeLanguage,
  changeTheme,
  foldCard,
  openCard,
  reduced,
  stopTransition,
} from "./transitions";

const site = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!;
const root = document.documentElement;
const system = matchMedia("(prefers-color-scheme: dark)");
let lang: "fr" | "en" = root.lang === "en" ? "en" : "fr";
let t = translate(lang);
const clock = new Intl.DateTimeFormat("fr-CH", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Zurich",
});
function refreshTime() {
  const today = new Date();
  const { age } = profileAt(today);
  site.querySelector("time")!.textContent = clock.format(today);
  site.querySelector(".age")!.textContent = age + t(" ans", " yrs");
  const info = snapshot(lang, clientCareer(), today);
  for (const [selector, text] of [
    [".status", info.status],
    [".job", info.title],
    [".availability span", info.availability],
  ]) {
    const target = site.querySelector(selector)!;
    if (target.textContent !== text) target.textContent = text;
    if (selector === ".status") target.setAttribute("title", text);
  }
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
  if (site.classList.contains("reading") || !site.querySelector(".grid")) {
    site.classList.remove("reading");
    site.innerHTML = home(lang, mode, sound.on);
  }
  const audio = site.querySelector<HTMLButtonElement>(".audio")!;
  audio.title = t(
    sound.on ? "Couper le son" : "Activer le son",
    sound.on ? "Mute" : "Enable sound",
  );
  audio.setAttribute("aria-label", audio.title);
  audio.innerHTML = icon(sound.on ? Volume2 : VolumeX);
  site.querySelector<HTMLButtonElement>(".monogram")!.disabled = false;
  root.classList.add("ready");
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
function updateHead(view: Page) {
  const next = document.createElement("template");
  next.innerHTML = metadata(view, lang);
  document.head
    .querySelectorAll(
      'title,link[rel=canonical],link[hreflang],meta[name=description],meta[name=robots],meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]',
    )
    .forEach((node) => node.remove());
  document.head.append(next.content);
}

function localize(next: "fr" | "en") {
  if (lang === next) return;
  lang = next;
  root.lang = lang;
  t = translate(lang);
  // Update the translated pieces without replacing the controls or either WebGL canvas.
  const template = document.createElement("template");
  template.innerHTML = home(lang, root.dataset.theme, sound.on);
  const localized = template.content;
  for (const selector of [
    ".credit",
    ".job",
    ".bio",
    ".journey .title",
    ".actions a:first-child span",
    ".subtitle",
  ]) {
    const targets = site.querySelectorAll(selector);
    localized.querySelectorAll(selector).forEach((replacement, i) => {
      targets[i].replaceChildren(...replacement.childNodes);
    });
  }
  const controls =
    "[data-view], [data-theme], [data-sound], [data-share], [data-lang], .monogram, .credit, nav";
  site.querySelector(".share-feedback")?.replaceChildren();
  const targets = site.querySelectorAll(controls);
  localized.querySelectorAll(controls).forEach((replacement, i) => {
    for (const attr of ["href", "title", "aria-label", "aria-current"]) {
      const value = replacement.getAttribute(attr);
      if (value === null) targets[i].removeAttribute(attr);
      else targets[i].setAttribute(attr, value);
    }
  });
  refreshTime();
}
let previous: Page = "home";
let closing = false;
function route() {
  activePanel?.abort();
  closing = false;
  dialog.getAnimations().forEach((a) => a.cancel());
  dialog.classList.remove("folding", "sent");
  dialog.setAttribute("aria-labelledby", "heading");
  localize(location.pathname.startsWith("/en/") ? "en" : "fr");
  const hash = location.hash.slice(1);
  const legacy =
    pages.find((page) => page === hash) ??
    (hash === "about" ? "profil" : hash === "projects" ? "home" : undefined);
  if (legacy) history.replaceState(null, "", urlFor(legacy, lang) + location.search);
  const view = pageAt(location.pathname, lang) ?? "home";
  if (
    legacy ||
    document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href !==
      origin + urlFor(view, lang)
  )
    updateHead(view);
  if (view === "home") {
    if (dialog.open) {
      dialog.close();
      if (document.activeElement === document.body) {
        site
          .querySelector<HTMLElement>(
            `[data-view="${previous === "defi" ? "kategora" : previous}"]`,
          )
          ?.focus();
      }
    }
    return;
  }
  const source = dialog.open
    ? null
    : site.querySelector(':not(.availability)[data-view="' + view + '"]');
  previous = view;
  const [title, content] = panel(view, t, lang);
  dialog.className = "panel-" + view;
  dialog.innerHTML = `<section><div class="bar"><h2 id="heading">${title}</h2><button data-close autofocus aria-label="${t("Fermer", "Close")}">${icon(X)}</button></div><div class="details">${content}</div></section>`;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector<HTMLElement>("[data-close]")?.focus();
  dialog.scrollTop = 0;
  activePanel = new AbortController();
  openCard(dialog, source, activePanel.signal);
  initPanel(dialog, view, t, lang, activePanel.signal, close);
}
async function close() {
  if (!dialog.open || closing) return;
  closing = true;
  const current = activePanel;
  const source = site.querySelector(
    ':not(.availability)[data-view="' + (previous === "defi" ? "kategora" : previous) + '"]',
  );
  dialog.getAnimations().forEach((a) => a.cancel());
  await foldCard(dialog, source);
  if (!closing || current !== activePanel || !dialog.open) return;
  if (history.state?.panel) history.back();
  else {
    history.replaceState(null, "", urlFor("home", lang));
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
async function sharePortfolio() {
  const url = origin + urlFor("home", lang);
  const feedback = site.querySelector<HTMLElement>(".share-feedback")!;
  const result = await shareLink(url, navigator);
  if (result === "copied") {
    feedback.textContent = t("Lien copié", "Link copied");
    clearTimeout(shareTimer);
    shareTimer = window.setTimeout(() => feedback.replaceChildren(), 2300);
  } else if (result === "manual") {
    window.prompt(t("Copier le lien du portfolio", "Copy portfolio link"), url);
  }
}
let shareTimer: number;
let first = true;
document.addEventListener("click", (e) => {
  const el = (e.target as Element).closest<HTMLElement>("button,a");
  if (!el) return;
  if (e.defaultPrevented || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.button !== 0)
    return;
  const data = el.dataset;
  if (el.matches(".monogram") && e.detail === 0) {
    signature();
    openPanel("defi");
    return;
  }
  if ("sound" in data) {
    sound.on = !sound.on;
    remember("sound", sound.on ? "on" : "off");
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
  if ("share" in data) {
    void sharePortfolio();
    return;
  }
  if (data.theme) {
    stopTransition();
    const mode = data.theme;
    if (mode === (root.dataset.theme ?? "auto")) return;
    changeTheme(el, mode === "dark" || (mode === "auto" && system.matches), () => {
      root.dataset.theme = mode;
      remember("theme", mode);
      applyTheme();
    });
  }
  if (data.lang === "fr" || data.lang === "en") {
    e.preventDefault();
    stopTransition();
    const next = data.lang;
    if (next === lang) return;
    history.pushState(null, "", urlFor("home", next) + location.search);
    changeLanguage(next === "en" ? 1 : -1, () => route());
    return;
  }
  if ("close" in data) close();
  const target = pages.find((page) => page === data.view);
  if (target && target !== "home") {
    e.preventDefault();
    openPanel(target);
    if (el.matches(".availability, .opportunity")) {
      dialog.querySelector('[data-reason="job"]')?.setAttribute("aria-pressed", "true");
      const copy = dialog.querySelector(".details > p");
      if (copy)
        copy.textContent = t(
          "Tu proposes un stage ou une opportunité dans l’Arc lémanique ? Parlons-en.",
          "Offering an internship or an opportunity in the Lake Geneva region? Let’s talk.",
        );
    }
  }
});
function openPanel(view: Section) {
  stopTransition();
  const url = urlFor(view, location.pathname.startsWith("/en/") ? "en" : "fr");
  if (dialog.open) history.replaceState(history.state, "", url);
  else history.pushState({ panel: true }, "", url);
  route();
}
let combo = "",
  presses = 0,
  lastPress = 0;
document.addEventListener("keydown", (e) => {
  if (
    dialog.open ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    (document.activeElement !== document.body && !document.activeElement?.matches(".monogram"))
  )
    return;
  combo = (combo + e.key.toLowerCase()).slice(-8);
  if (combo === "kategora") {
    signature();
    openPanel("defi");
    combo = "";
  }
});
site.addEventListener("pointerdown", (e) => {
  if (!(e.target as Element).closest(".monogram")) return;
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
window.addEventListener("popstate", () => {
  stopTransition();
  route();
});
system.onchange = applyTheme;
reduced.onchange = render;
render();
route();
setInterval(refreshTime, 30000);
if (root.hasAttribute("data-intro")) {
  const finish = () => {
    delete root.dataset.intro;
    document.removeEventListener("pointerdown", finish);
    document.removeEventListener("keydown", finish);
  };
  document.addEventListener("pointerdown", finish);
  document.addEventListener("keydown", finish);
  window.setTimeout(finish, 1150);
}
