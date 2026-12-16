import type { Totals } from "../../worker/running";
type Status = {
  configured: boolean;
  connected?: boolean;
  published?: boolean;
  synced?: number;
  totals?: Totals;
  revoke?: boolean;
};
const button = (task: string, text: string, primary = false) =>
  `<button type="button" class="${primary ? "primary" : "secondary"}" data-run="${task}">${text}</button>`;
export function mountRunning(
  root: HTMLDetailsElement,
  api: <T>(action: string, body?: FormData) => Promise<T>,
) {
  const area = root.querySelector<HTMLElement>(".run-controls")!;
  const status = root.querySelector<HTMLElement>("[role=status]")!;
  const result = new URLSearchParams(location.search).get("running");
  let busy = false;
  const messages = new Map([
    ["expired", "Demande expirée. Relance la connexion dans ce navigateur."],
    ["denied", "Google n’a pas accordé la lecture des activités."],
    [
      "error",
      "Google Health n’a pas pu synchroniser les séances. Vérifie le compte lié, le client OAuth et l’activation de l’API.",
    ],
  ]);
  function render(s: Status) {
    const r = s.totals;
    const metrics = r
      ? [
          r.count + (r.count === 1 ? " course" : " courses"),
          r.km == null ? "" : r.km.toLocaleString("fr-CH") + " km",
          r.minutes == null ? "" : r.minutes + " min",
          r.gain == null ? "" : r.gain + " m D+",
        ]
          .filter(Boolean)
          .join(" · ")
      : "";
    area.innerHTML = `<p>Mon bilan de course sur 28 jours, synchronisé depuis Google Health. Sur le Pixel, autorise Samsung Health à écrire et Google Health à lire les exercices et distances dans Santé Connect.</p>
 ${
   !s.configured
     ? `<label>Client OAuth web de <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noopener noreferrer">Google Cloud ↗</a>
 <small>Active Google Health API et utilise cette URI de redirection exacte<br>https://thomastp.ch/admin/running/callback</small>
 <input type="file" accept=".json,application/json" aria-label="Fichier JSON du client web"></label>`
     : ""
 }
 ${
   s.connected && r && s.synced
     ? `<div class="summary-card"><strong>${metrics}</strong><br><span>${s.published ? "Partage activé" : "Aperçu privé"}</span></div>
 <small>Google Health connecté · Dernière synchronisation le ${new Date(s.synced).toLocaleString("fr-CH")}</small>
 ${!r.count ? "<p>Aucune course reçue sur cette période. Vérifie les sources de données de Google Health, puis actualise.</p>" : ""}`
     : ""
 }
 <small>Lecture seule des activités. Pour calculer les totaux, le site demande le type, la durée active, la distance et le dénivelé des exercices. Aucun trajet ni rythme cardiaque. Cloudflare R2 conserve la configuration, les autorisations et le dernier bilan, sans les séances individuelles. Déconnecter efface ces données du site et demande la révocation à Google.</small>
 <p>Si tu publies, tous les visiteurs pourront voir ces totaux dans « À propos » avec le lien Strava du profil. Mise à jour automatique toutes les heures. <a href="/course/confidentialite/" target="_blank" rel="noopener">Confidentialité du suivi sportif ↗</a></p>
 ${s.revoke ? '<p>Connexion locale supprimée. <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener">Termine la révocation chez Google ↗</a></p>' : ""}
 <footer>${s.configured ? button("disconnect", "Déconnecter") : ""}${s.connected ? button("sync", "Actualiser") : ""}${button("connect", s.connected ? "Reconnecter" : "Suivre mes courses avec Google Health ↗", !s.connected)}
 ${s.published ? button("pause", "Masquer") : r?.count ? button("publish", "Publier mes totaux", true) : ""}</footer>`;
  }
  async function send(action: string) {
    if (busy) return;
    if (
      action === "disconnect" &&
      !confirm("Effacer le bilan et la connexion Google Health du site ?")
    )
      return;
    const f = new FormData();
    f.set("action", action);
    busy = true;
    area.inert = true;
    status.textContent = "Chargement…";
    try {
      const input = area.querySelector("input");
      if (action === "connect" && input) {
        const file = input.files?.[0];
        if (!file || file.size > 12000)
          throw Error("Sélectionne le petit fichier JSON téléchargé depuis Google Cloud.");
        f.set("config", await file.text());
      }
      const data = await api<Status | { authorize: string }>("running", f);
      if ("authorize" in data) {
        location.assign(data.authorize);
        return;
      }
      render(data);
      status.textContent = action === "load" && result ? (messages.get(result) ?? "") : "";
    } catch (e) {
      if (!area.childElementCount) area.innerHTML = button("load", "Réessayer");
      status.textContent = e instanceof Error ? e.message : "Connexion interrompue.";
    } finally {
      busy = false;
      area.inert = false;
    }
  }
  area.onclick = (e) => {
    const task = (e.target as HTMLElement).closest("button")?.dataset.run;
    if (task) void send(task);
  };
  root.ontoggle = () => {
    if (root.open && !area.childElementCount) void send("load");
  };
  if (result || location.hash === "#running") {
    root.open = true;
    history.replaceState(null, "", "/admin/#running");
    root.scrollIntoView();
  }
}
