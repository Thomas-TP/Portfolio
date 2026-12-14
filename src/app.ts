import { profileAt } from "./profile";
import "./style.css";
import "./cards.css";
import "./cursors.css";
import { animate, stagger } from "motion";
import { Volume2, VolumeX, X } from "lucide";
import { sound, signature, note, tap, remember } from "./sound";
import { panel, initPanel } from "./panels";
import { home } from "./home";
import { icon } from "./icons";
import { metadata } from "./metadata";
import { origin, pageAt, pages, translate, urlFor, type Section, type Page } from "./pages";
import "./resume/resume.css";

const site = document.querySelector("main")!,
  dialog = document.querySelector("dialog")!;
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)"),
  system = matchMedia("(prefers-color-scheme: dark)");
const lang = root.lang === "en" ? "en" : "fr";
const t = translate(lang);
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

let previous: Page = "home";
function route() {
  activePanel?.abort();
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
  previous = view;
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
  if (data.theme) {
    root.dataset.theme = data.theme;
    remember("theme", data.theme);
    applyTheme();
  }
  if ("close" in data) close();
  const target = pages.find((page) => page === data.view);
  if (target && target !== "home") {
    e.preventDefault();
    openPanel(target);
  }
});
function openPanel(view: Section) {
  const url = urlFor(view, lang);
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
window.addEventListener("popstate", route);
system.onchange = applyTheme;
reduced.onchange = render;
render();
route();
setInterval(refreshTime, 30000);
if (!reduced.matches && !dialog.open) {
  animate(
    ".wordmark, .tools, .grid > *",
    { opacity: [0.86, 1], y: [12, 0], scale: [0.985, 1] },
    { duration: 0.52, delay: stagger(0.047), ease: [0.22, 0.85, 0.23, 1] },
  );
}
