import {
  ArrowUpRight,
  Check,
  CloudUpload,
  CodeXml,
  Eye,
  FileText,
  History,
  LogOut,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide";
import { icon } from "../icons";
import { isPDF, isSlot, slots, sizeLimit, type Slot, type Catalog, type Revision } from "../cv";
import "../resume/resume.css";
import "./studio.css";
import { mountProfile } from "./profile";
import { mountRunning } from "./running";
import { mountFinance } from "./finance";

const main = document.querySelector("main")!;
const dialog = document.querySelector("dialog")!;
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = new Intl.DateTimeFormat("fr-CH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Zurich",
});
const when = (v: Revision) => (v.date ? fmt.format(new Date(v.date)) : "Version initiale");
const label = (slot: Slot) => slot.split("-").reverse().join(" · ").toUpperCase();
const size = (n: number) =>
  n >= 1048576
    ? (n / 1048576).toLocaleString("fr-CH", { maximumFractionDigits: 1 }) + " Mo"
    : Math.max(1, Math.round(n / 1024)) + " Ko";
const pending = new Map<Slot, File>();
let catalog: Catalog;
let busy = false;
let objectURL = "";
let previewId = 0;
let previewRequest: AbortController | undefined;

async function api<T>(action: string, body?: FormData): Promise<T> {
  const response = await fetch("/admin/api/" + action, {
    method: body ? "POST" : "GET",
    body,
    cache: "no-store",
    redirect: "manual",
    headers: { "X-CV-Action": "1" },
  });
  if (!response.status || response.status === 403)
    throw new Error("Session expirée. Reconnecte-toi en rechargeant cette page.");
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new Error("Service indisponible. Réessaie dans un instant.");
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Impossible de terminer l’opération.");
  return result;
}
function message(e: unknown) {
  return e instanceof Error ? e.message : "La connexion a été interrompue.";
}
function notify(text: string, error = false) {
  const target = document.querySelector<HTMLElement>("#notice")!;
  target.classList.toggle("error", error);
  target.textContent = text;
}
function fileRow(slot: Slot) {
  const pdf = isPDF(slot);
  const type = pdf ? "PDF" : "HTML";
  return `<div class="row" data-slot="${slot}">
 <input hidden type="file" id="${slot}" accept=".${type.toLowerCase()}" aria-label="Ajouter ${label(slot)}">
 <button class="choose" data-pick="${slot}">
 <span class="sr">Remplacer le fichier ${slot.startsWith("fr") ? "français" : "anglais"}</span><span class="file-icon">${icon(pdf ? FileText : CodeXml)}</span>
 <span class="info"><strong>${type}</strong> <small></small></span>${icon(Plus)}</button>
 <button class="square" data-view="${slot}" title="Aperçu" aria-label="Aperçu ${label(slot)}">${icon(Eye)}</button>
 <button class="square discard" data-remove="${slot}" title="Annuler" aria-label="Retirer la sélection ${label(slot)}" hidden>${icon(X)}</button>
 </div>`;
}
function panel(lang: "fr" | "en") {
  return `<section class="language"><div class="heading"><span class="tag">${lang.toUpperCase()}</span><h2>${lang === "fr" ? "Français" : "Anglais"}</h2></div>
 ${fileRow(`${lang}-pdf`)}${fileRow(`${lang}-html`)}</section>`;
}
function init() {
  main.innerHTML = `<nav aria-label="Administration"><a href="/" class="brand"><img width="39" height="39" alt="TP" src="/tp.svg">Thomas Prud’homme ${icon(ArrowUpRight)}</a>
 <div class="tools"><span class="access">${icon(ShieldCheck)} Cloudflare Access</span><a class="square" href="/cdn-cgi/access/logout" aria-label="Se déconnecter" title="Se déconnecter">${icon(LogOut)}</a></div></nav>
 <header class="intro"><div><h1>Mes CV<span>.</span></h1>
 <p>Gère les documents de <a target="_blank" rel="noopener" href="/">thomastp.ch</a> et <a target="_blank" rel="noopener" href="https://links.thomastp.ch/">links.thomastp.ch</a>.</p></div>
 <button class="secondary" id="history">${icon(History)} Historique</button></header>
 <div class="grid">${panel("fr")}${panel("en")}</div>
 <p class="help">Dépose un fichier sur sa ligne ou clique sur <strong>+</strong> pour le choisir. PDF jusqu’à 8 Mo · HTML jusqu’à 2 Mo.</p>
 <section class="publish"><div class="signal">${icon(Check)}</div><div class="summary"><h2></h2><p></p></div><button class="primary" id="publish" disabled>${icon(CloudUpload)} Publier</button></section>
 <p id="notice" role="status" aria-live="polite"></p>
 <details class="profile-editor"><summary>Mon profil</summary><form></form><p role="status"></p></details>
 <details class="profile-editor" id="running"><summary>Course à pied</summary><div class="run-controls"></div><p role="status"></p></details>
 <details class="profile-editor" id="finance"><summary>Marchés · Parqet</summary><div class="finance-controls"></div><p role="status"></p></details>`;
  mountProfile(main.querySelector(".profile-editor")!, api);
  mountRunning(main.querySelector("#running")!, api);
  mountFinance(main.querySelector("#finance")!, api);
  for (const slot of slots) {
    const input = document.getElementById(slot) as HTMLInputElement;
    const row = input.closest<HTMLElement>(".row")!;
    input.onchange = () => {
      select(slot, input.files);
      input.value = "";
    };
    row.ondragover = (e) => {
      e.preventDefault();
      row.classList.add("over");
    };
    row.ondragleave = (e) => {
      if (!row.contains(e.relatedTarget as Node)) row.classList.remove("over");
    };
    row.ondrop = (e) => {
      e.preventDefault();
      row.classList.remove("over");
      select(slot, e.dataTransfer?.files);
    };
  }
  document.addEventListener("dragover", (e) => e.preventDefault());
  document.addEventListener("drop", (e) => e.preventDefault());
  update();
}
function select(slot: Slot, files?: FileList | null) {
  if (!files?.length || busy) return;
  const file = files[0];
  const ext = slot.split("-")[1];
  if (
    files.length !== 1 ||
    !file.name.toLowerCase().endsWith("." + ext) ||
    file.size > sizeLimit(slot) ||
    !file.size
  ) {
    notify(`Choisis un seul fichier .${ext} non vide, jusqu’à ${size(sizeLimit(slot))}.`, true);
    return;
  }
  pending.set(slot, file);
  update();
  notify(`${label(slot)} sélectionné. Vérifie l’aperçu avant de publier.`);
}
function update() {
  const current = catalog.versions[0];
  for (const slot of slots) {
    const row = main.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
    const staged = pending.get(slot);
    const file = staged ?? current.files[slot];
    const info = row.querySelector("small")!;
    info.textContent = file
      ? file.name + " · " + size(file.size)
      : isPDF(slot)
        ? "Document à télécharger"
        : "Lecture sur le site";
    info.title = info.textContent;
    row.classList.toggle("selected", !!staged);
    row.querySelector<HTMLButtonElement>(".discard")!.hidden = !staged;
  }
  const n = pending.size;
  main.querySelector(".summary h2")!.textContent = n
    ? `${n} fichier${n > 1 ? "s" : ""} à publier`
    : "En ligne";
  main.querySelector(".summary p")!.textContent = n
    ? n === slots.length
      ? "Les quatre documents seront remplacés."
      : "Les autres fichiers restent en ligne."
    : current.date
      ? "Dernière publication le " + when(current)
      : "Les quatre documents sont disponibles.";
  main.querySelector(".signal")!.innerHTML = icon(n ? CloudUpload : Check);
  main.querySelector(".publish")!.classList.toggle("ready", !!n);
  main.querySelector<HTMLButtonElement>("#publish")!.disabled = !n || busy;
}
function modal(title: string, content: string, large = false) {
  dialog.classList.toggle("large", large);
  dialog.innerHTML = `<div class="modal-bar"><h2 id="modal-title">${escape(title)}</h2><button class="square" aria-label="Fermer" data-close>${icon(X)}</button></div>${content}`;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector("button")?.focus();
}
dialog.onclose = () => {
  if (dialog.open) return;
  previewId++;
  previewRequest?.abort();
  previewRequest = undefined;
  if (objectURL) URL.revokeObjectURL(objectURL);
  objectURL = "";
  dialog.replaceChildren();
};
dialog.oncancel = (e) => {
  if (busy) e.preventDefault();
};
async function preview(slot: Slot) {
  const file = pending.get(slot);
  const lang = slot.slice(0, 2);
  const id = ++previewId;
  modal(
    label(slot) + (file ? " · Avant publication" : " · En ligne"),
    '<div class="preview" aria-busy="true">Chargement…</div>',
    true,
  );
  const area = dialog.querySelector<HTMLElement>(".preview")!;
  const request = new AbortController();
  previewRequest = request;
  try {
    if (isPDF(slot)) {
      const path = "/cv-" + lang + ".pdf";
      // Public PDFs forbid direct framing. Use the same temporary local preview as uploads.
      let pdf: Blob;
      if (file) {
        pdf = file.slice(0, file.size, "application/pdf");
      } else {
        const res = await fetch(path, { cache: "no-store", signal: request.signal });
        if (!res.ok || res.headers.get("content-type")?.split(";")[0] !== "application/pdf")
          throw new Error("Impossible de charger le PDF en ligne.");
        pdf = await res.blob();
      }
      if ((await pdf.slice(0, 5).text()) !== "%PDF-") throw new Error("Fichier PDF illisible.");
      if (id !== previewId || !dialog.open) return;
      objectURL = URL.createObjectURL(pdf);
      area.innerHTML = `<a class="external" href="${file ? objectURL : path}" target="_blank" rel="noopener">Ouvrir le PDF ${icon(ArrowUpRight)}</a>`;
      if (navigator.pdfViewerEnabled === false) {
        area.insertAdjacentHTML(
          "beforeend",
          '<p class="pdf-message">Utilise le lien ci-dessus pour lire ce PDF sur ton appareil.</p>',
        );
        return;
      }
      const frame = document.createElement("iframe");
      frame.title = "Aperçu PDF";
      frame.src = objectURL;
      area.append(frame);
      return;
    }
    let html: string;
    if (file) {
      const data = new FormData();
      data.append("file", file);
      html = (await api<{ html: string }>("preview", data)).html;
    } else {
      const res = await fetch("/api/cv/" + lang, { cache: "no-store", signal: request.signal });
      if (!res.ok) throw new Error("Aperçu indisponible.");
      html =
        res.status === 204
          ? (lang === "fr"
              ? await import("../resume/fr.html?raw")
              : await import("../resume/en.html?raw")
            ).default
          : (await res.json()).html;
    }
    if (id !== previewId) return;
    area.innerHTML = `<div class="resume" lang="${lang}">${html}</div>`;
  } catch (e) {
    if (request.signal.aborted) return;
    area.textContent = message(e);
    area.setAttribute("role", "alert");
    if (isPDF(slot) && !file)
      area.insertAdjacentHTML(
        "beforeend",
        `<a class="external" href="/cv-${lang}.pdf" target="_blank" rel="noopener">Ouvrir le PDF ${icon(ArrowUpRight)}</a>`,
      );
  } finally {
    area.removeAttribute("aria-busy");
  }
}
function history() {
  modal(
    "Historique",
    `<p>Chaque restauration crée une nouvelle version des quatre documents.</p>
 <ol class="admin-list">${catalog.versions.map((v, i) => `<li><div><strong>${when(v)}</strong><small>${v.restored ? "Restauration" : v.changed.map(label).join(" / ") || "CV du portfolio"}</small></div>${i ? `<button class="secondary" data-restore="${v.id}">${icon(RotateCcw)} Restaurer</button>` : "En ligne"}</li>`).join("")}</ol>`,
  );
}
function confirmChange(target?: string) {
  const v = catalog.versions.find((item) => item.id === target);
  const names = Array.from(
    pending,
    ([slot, file]) => `<li><strong>${label(slot)}</strong> ${escape(file.name)}</li>`,
  ).join("");
  modal(
    v ? "Restaurer cette version ?" : "Publier les CV ?",
    `<p>${v ? `Les quatre documents seront remplacés par ceux de cette version. <strong>${when(v)}</strong>` : "Ces fichiers seront publics. Vérifie tes coordonnées et retire tout numéro privé."}</p>
 ${v ? "" : `<ul class="admin-list">${names}</ul>`}<p id="error" role="alert"></p>
 <div class="actions"><button class="secondary" data-close>Annuler</button><button class="primary" data-confirm="${v?.id ?? ""}">${v ? "Restaurer" : "Publier maintenant"}</button></div>`,
  );
}
async function submit(target: string, button: HTMLButtonElement) {
  const body = new FormData();
  body.append("base", catalog.versions[0].id);
  if (target) body.append("target", target);
  else pending.forEach((file, slot) => body.append(slot, file));
  busy = true;
  const text = button.textContent;
  button.textContent = "Publication…";
  dialog.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    catalog = await api<Catalog>(target ? "restore" : "publish", body);
    pending.clear();
    dialog.close();
    notify(target ? "Version restaurée." : "Publication terminée.");
  } catch (e) {
    dialog.querySelector("#error")!.textContent = message(e);
  } finally {
    busy = false;
    button.textContent = text;
    dialog.querySelectorAll("button").forEach((b) => (b.disabled = false));
    update();
  }
}
document.addEventListener("click", (e) => {
  const button = (e.target as Element).closest("button");
  if (!button || busy) return;
  const { pick, view, remove, close, restore, confirm } = button.dataset;
  if (pick && isSlot(pick)) document.getElementById(pick)?.click();
  if (view && isSlot(view)) void preview(view);
  if (remove && isSlot(remove)) {
    pending.delete(remove);
    update();
    notify("Sélection annulée.");
    main.querySelector<HTMLButtonElement>(`[data-pick="${remove}"]`)?.focus();
  }
  if (close !== undefined) dialog.close();
  if (button.id === "history") history();
  if (button.id === "publish") confirmChange();
  if (restore) {
    if (pending.size) {
      dialog.close();
      notify("Retire les fichiers en attente avant de restaurer une version.", true);
    } else confirmChange(restore);
  }
  if (confirm !== undefined) void submit(confirm, button);
});
window.addEventListener("beforeunload", (e) => {
  if (pending.size || busy) {
    e.preventDefault();
    e.returnValue = true;
  }
});
api<Catalog>("catalog")
  .then((data) => {
    catalog = data;
    init();
  })
  .catch((e) => {
    main.innerHTML = `<p role="alert">${escape(message(e))} <a href="/admin">Réessayer</a></p>`;
  });
