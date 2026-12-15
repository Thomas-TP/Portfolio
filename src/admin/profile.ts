import { cleanCareer, escapeText, limits, snapshot, type Career } from "../career";
import "./profile.css";
type Version = { career: Career; version: string };
type Field = [keyof Career, string, string?];
const sections: [string, Field[]][] = [
  [
    "Disponibilité et liens",
    [
      ["available", "Disponible dès · vide pour masquer", "month"],
      ["sportUrl", "Profil Strava · vide pour masquer", "url"],
    ],
  ],
  [
    "Formation",
    [
      ["school", "École"],
      ["start", "Année de début", "number"],
      ["end", "Année de fin", "number"],
      ["courseFr", "Orientation · FR"],
      ["courseEn", "Orientation · EN"],
    ],
  ],
  [
    "Expérience mise en avant",
    [
      ["employer", "Entreprise"],
      ["place", "Lieu"],
      ["from", "Du", "date"],
      ["to", "Au", "date"],
      ["roleFr", "Intitulé · FR"],
      ["roleEn", "Intitulé · EN"],
      ["workFr", "Expérience · FR", "textarea"],
      ["workEn", "Expérience · EN", "textarea"],
      ["tools", "Outils séparés par des virgules"],
    ],
  ],
];
export function mountProfile(
  host: HTMLElement,
  api: <T>(action: string, body?: FormData) => Promise<T>,
) {
  const toggle = host.querySelector("summary")!;
  const editor = host.querySelector("form")!;
  const feedback = host.querySelector<HTMLElement>("[role=status]")!;
  let saved: Version,
    loading = false;
  function error(e: unknown) {
    feedback.textContent = e instanceof Error ? e.message : "Profil indisponible.";
  }
  async function open() {
    if (!host.hasAttribute("open") || loading || saved) return;
    loading = true;
    feedback.textContent = "Chargement…";
    try {
      saved = await api<Version>("profile");
      editor.innerHTML = `<div class="summary-card"><strong></strong><p></p><span></span></div>
    ${sections
      .map(
        ([section, fields]) =>
          `<fieldset><legend>${section}</legend>${fields
            .map(
              ([key, title, type]) => `<label>${title}
      ${type === "textarea" ? `<textarea rows="6" name="${key}" required maxlength="${limits[key]}"></textarea>` : `<input type="${type || "text"}" name="${key}" ${key === "sportUrl" || key === "available" ? "" : "required"} maxlength="${limits[key] ?? 12}" ${type === "number" ? 'min="2000" max="2099"' : ""}>`}</label>`,
            )
            .join("")}</fieldset>`,
      )
      .join("")}
    <p>Les modifications s’appliquent au portfolio en français et en anglais. Les CV et la page de liens restent indépendants.</p>
    <footer><button type="button" class="secondary">Annuler</button><button type="submit" class="primary">Publier le profil</button></footer>`;
      const reset = editor.querySelector("button")!;
      const publish = editor.querySelector<HTMLButtonElement>('[type="submit"]')!;
      const read = () => cleanCareer(Object.fromEntries(new FormData(editor)));
      const refresh = () => {
        try {
          const c = read(),
            s = snapshot("fr", c);
          editor.querySelector(".summary-card")!.innerHTML =
            `<strong>${escapeText(s.title)}</strong><p>${escapeText(s.course)} · ${escapeText(s.status)}</p><span>${s.availability || "Disponibilité masquée"}</span>`;
          feedback.textContent = "";
          publish.disabled = JSON.stringify(c) === JSON.stringify(saved.career);
        } catch (e) {
          error(e);
          publish.disabled = true;
        }
      };
      const restore = () => {
        for (const [name, value] of Object.entries(saved.career))
          (editor.elements.namedItem(name) as HTMLInputElement).value = value;
        refresh();
      };
      restore();
      reset.onclick = restore;
      editor.oninput = refresh;
      editor.onsubmit = async (e) => {
        e.preventDefault();
        if (publish.disabled) return;
        const body = new FormData();
        body.set("career", JSON.stringify(read()));
        body.set("version", saved.version);
        editor.inert = true;
        feedback.textContent = "Publication…";
        try {
          saved = await api<Version>("profile", body);
          restore();
          feedback.textContent = "Profil publié en français et en anglais.";
        } catch (e) {
          error(e);
        } finally {
          editor.inert = false;
        }
      };
      window.addEventListener("beforeunload", (e) => {
        if (
          editor.inert ||
          Array.from(new FormData(editor)).some(([k, v]) => v !== saved.career[k as keyof Career])
        ) {
          e.preventDefault();
          e.returnValue = true;
        }
      });
    } catch (e) {
      error(e);
    } finally {
      loading = false;
    }
  }
  host.addEventListener("toggle", open);
  toggle.setAttribute("title", "Formation, expérience et disponibilité");
}
