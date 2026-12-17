import { escapeText as esc } from "../career";
import { extremes, type securities } from "../../worker/finance";
type Linked = {
  connected: true;
  portfolios: { id: string; name: string }[];
  portfolio: string;
  items: ReturnType<typeof securities>;
  stocks?: string[];
  published: boolean;
};
type Data = Linked | { connected: false; reconnect?: boolean };
const button = (action: string, label: string, primary = false) =>
  `<button type="button" class="${primary ? "primary" : "secondary"}" data-task="${action}">${label}</button>`;
export function mountFinance(
  root: HTMLDetailsElement,
  api: <T>(action: string, body?: FormData) => Promise<T>,
) {
  const area = root.querySelector<HTMLElement>(".finance-controls")!;
  const status = root.querySelector<HTMLElement>("[role=status]")!;
  let inFlight = false;
  const result = new URLSearchParams(location.search).get("parqet");
  const messages = new Map([
    ["expired", "La demande a expiré ou a déjà servi. Relance la connexion dans ce navigateur."],
    ["denied", "Parqet n’a pas accordé l’accès. Vérifie l’autorisation de lecture."],
    ["exchange", "Le site n’a pas pu échanger le code Parqet. Relance la connexion."],
    ["save", "La connexion n’a pas pu être enregistrée. Réessaie dans un instant."],
    ["error", "Connexion interrompue. Relance l’autorisation."],
  ]);
  const intro = `<p>Connexion privée en lecture seule. Seuls les noms et les variations sur un jour des deux extrêmes seront publics après validation. Les soldes et quantités restent privés.</p>`;
  function render(data: Data) {
    if (!data.connected) {
      area.innerHTML = data.reconnect
        ? `<p>Parqet a refusé le renouvellement de l’accès. Autorise de nouveau la lecture puis vérifie les titres avant de les republier.</p><footer>${button("disconnect", "Déconnecter")}${button("start", "Reconnecter ↗", true)}</footer>`
        : intro + `<footer>${button("start", "Connecter Parqet ↗", true)}</footer>`;
      return;
    }
    area.innerHTML = `<label>Portefeuille<select name="portfolio">${data.portfolios.map((p) => `<option value="${esc(p.id)}" ${p.id === data.portfolio ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
  <p>${data.published ? "En ligne" : "Aperçu privé"} · Choisis les actions à suivre. Vérifie les fonds et les ETF avant de publier. Les nouveaux titres nécessitent une validation.</p>
  <div class="equities">${data.items.map(({ isin, name, change }) => `<label><input type="checkbox" value="${esc(isin)}" ${(data.stocks ? data.stocks.includes(isin) : !/\b(ETF|ETC|UCITS|ETN|TRACKER|FUND|SICAV)\b/i.test(name)) ? "checked" : ""}><span>${esc(name)}<small>${esc(isin)}</small></span><b>${change ? change.pct + " %" : "—"}</b></label>`).join("")}</div>
  <div class="summary-card" role="status"></div>
  <small>Parqet · Variation des cours en CHF sur un jour. Après publication, actualisation à la première visite après une heure. Les cotations peuvent être différées.</small>
  <footer>${button("disconnect", "Déconnecter")}${data.published ? button("pause", "Masquer") : ""}${button("publish", data.published ? "Mettre à jour" : "Publier les variations", true)}</footer>`;
    const preview = () => {
      const selected = Array.from(
        area.querySelectorAll<HTMLInputElement>("input:checked"),
        (i) => i.value,
      );
      const { up, down } = extremes(data.items, selected);
      const label = (v: typeof up) =>
        v
          ? esc(v.name) + " · " + (v.pct > 0 ? "+" : "") + v.pct.toLocaleString("fr-CH") + " %"
          : "—";
      area.querySelector(".summary-card")!.innerHTML =
        `<b>Aperçu public · ${selected.length} titres retenus</b><p>↗ ${label(up)}</p><p>↘ ${label(down)}</p>`;
      area.querySelector<HTMLButtonElement>('[data-task="publish"]')!.disabled = !selected.length;
    };
    area.querySelectorAll("input").forEach((i) => (i.onchange = preview));
    area.querySelector("select")!.onchange = () => void send("select");
    preview();
  }
  async function send(action: string) {
    if (inFlight) return;
    if (
      action === "disconnect" &&
      !confirm("Masquer les variations et supprimer la connexion locale à Parqet ?")
    )
      return;
    const f = new FormData();
    f.set("action", action);
    const selector = area.querySelector("select");
    if (selector) f.set("portfolio", selector.value);
    if (action === "publish")
      area
        .querySelectorAll<HTMLInputElement>("input:checked")
        .forEach((i) => f.append("isin", i.value));
    inFlight = true;
    area.inert = true;
    status.textContent = "Connexion à Parqet…";
    try {
      const data = await api<Data | { authorize: string }>("parqet", f);
      if ("authorize" in data) {
        location.assign(data.authorize);
        return;
      }
      render(data);
      status.textContent =
        action === "publish"
          ? "Variations publiées."
          : action === "pause"
            ? "Affichage désactivé."
            : action === "load" && result
              ? (messages.get(result) ?? "")
              : "";
    } catch (e) {
      area.innerHTML =
        intro +
        "<footer>" +
        button("load", "Réessayer") +
        button("disconnect", "Déconnecter") +
        "</footer>";
      status.textContent = e instanceof Error ? e.message : "Erreur de connexion.";
    } finally {
      area.inert = false;
      inFlight = false;
    }
  }
  area.onclick = (e) => {
    const task = (e.target as HTMLElement).closest("button")?.dataset.task;
    if (task) void send(task);
  };
  root.ontoggle = () => {
    if (root.open && !area.childElementCount) void send("load");
  };
  if (result || location.hash === "#finance") {
    root.open = true;
    history.replaceState(null, "", "/admin/#finance");
    root.scrollIntoView();
  }
}
