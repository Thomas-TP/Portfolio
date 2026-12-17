import { snapshot } from "./overview";
import type { Language, Translator } from "./pages";
import type { gitData } from "../worker/activity";
import { escapeText as esc } from "./career";

async function load<T>(source: string, signal: AbortSignal): Promise<T> {
  const res = await fetch("/api/activity/" + source, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8700)]),
  });
  if (!res.ok) throw Error("Activity unavailable");
  return res.json();
}
function chart(root: HTMLElement, data: ReturnType<typeof gitData>, lang: Language, t: Translator) {
  const { days, stars, languages } = data;
  const fmt = new Intl.DateTimeFormat(lang === "fr" ? "fr-CH" : "en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  });
  const label = (i: number) =>
    fmt.format(new Date(days[i].date)) +
    " · " +
    days[i].count +
    " contribution" +
    (days[i].count === 1 ? "" : "s");
  const last = days.findLastIndex((d) => d.count);
  const total = days.reduce((n, d) => n + d.count!, 0);
  const offset = (new Date(days[0].date).getUTCDay() + 6) % 7;
  const weeks = Math.ceil((offset + days.length) / 7);
  root.innerHTML = `<div class="git-nums"><b>${total.toLocaleString(lang)} contributions</b><span>12 ${t("mois", "months")} · ★ ${stars}</span></div>
 <div class="heat" role="slider" tabindex="0" aria-label="${t("Contributions par jour", "Contributions by day")}" aria-valuemin="0" aria-valuemax="${days.length - 1}" style="--weeks:${weeks}">
 ${"<i></i>".repeat(offset)}${days.map(({ count }, i) => `<i data-index="${i}" data-level="${count! > 10 ? 4 : count! > 5 ? 3 : count! > 2 ? 2 : count! > 0 ? 1 : 0}" style="--delay:${Math.floor(i / 7) * 6}ms"></i>`).join("")}</div>
 <div class="git-detail"></div><div class="git-languages">${languages.map(([name, n]) => `<span>${esc(name)} <b>×${n}</b></span>`).join("")} <small>${t("par dépôt, hors forks", "by repo, excluding forks")}</small></div>`;
  const heat = root.querySelector<HTMLElement>(".heat")!;
  const detail = root.querySelector<HTMLElement>(".git-detail")!;
  const initial = last < 0 ? days.length - 1 : last;
  let selected = initial;
  function show(i: number, rest = false) {
    selected = Math.min(days.length - 1, Math.max(i, 0));
    heat.querySelector(".current")?.classList.remove("current");
    heat.children[selected + offset].classList.add("current");
    heat.setAttribute("aria-valuenow", String(selected));
    heat.setAttribute("aria-valuetext", label(selected));
    detail.textContent =
      (rest && last >= 0 ? t("Dernière activité · ", "Latest activity · ") : "") + label(selected);
  }
  show(initial, true);
  heat.onpointermove = heat.onpointerdown = (e) => {
    const cell = (e.target as HTMLElement).dataset.index;
    if (cell !== undefined) show(+cell);
  };
  heat.onpointerleave = (e) => {
    if (e.pointerType === "mouse" && !heat.matches(":focus-visible")) show(initial, true);
  };
  heat.onkeydown = (e) => {
    const delta: Record<string, number> = {
      ArrowRight: 7,
      ArrowLeft: -7,
      ArrowUp: -1,
      ArrowDown: 1,
      Home: -365,
      End: 365,
    };
    if (Object.hasOwn(delta, e.key)) {
      e.preventDefault();
      show(selected + delta[e.key]);
    }
  };
}
export function activate(
  dialog: HTMLElement,
  view: string,
  t: Translator,
  lang: Language,
  signal: AbortSignal,
) {
  if (view === "kategora") {
    const host = dialog.querySelector<HTMLElement>("[data-play]")!;
    void load<{ downloads: string }>("play", signal)
      .then(({ downloads }) => {
        host.textContent =
          downloads + t(" téléchargements sur Google Play", " downloads on Google Play");
      })
      .catch(() => {});
    return;
  }
  const root = dialog.querySelector<HTMLElement>(".contributions")!;
  const stats = dialog.querySelector<HTMLElement>("#stats")!;
  stats.textContent = t("Chargement…", "Loading…");
  void load<ReturnType<typeof gitData>>("github", signal)
    .then((data) => {
      chart(root, data, lang, t);
      stats.textContent = data.repos + t(" dépôts publics", " public repos");
    })
    .catch(() => {
      if (!signal.aborted) {
        stats.textContent = "";
        root.innerHTML = `<a href="https://github.com/Thomas-TP" rel="noopener" target="_blank">${t("Voir mes contributions sur GitHub", "View my contributions on GitHub")} ↗</a>`;
      }
    });
  const lab = dialog.querySelector<HTMLDetailsElement>(".ha-lab")!;
  function openLab() {
    if (!lab.open) return;
    lab.removeEventListener("toggle", openLab);
    void import("./automations")
      .then(({ mountLab }) => {
        if (!signal.aborted) mountLab(lab, t, signal);
      })
      .catch(() => {
        // Both examples stay readable if the interactive module is unavailable.
        if (!signal.aborted) lab.addEventListener("toggle", openLab, { signal });
      });
  }
  lab.addEventListener("toggle", openLab, { signal });
  openLab();
  const running = dialog.querySelector<HTMLElement>("[data-running]");
  async function showRuns() {
    if (!running || signal.aborted) return;
    try {
      const totals = (await snapshot).running;
      if (signal.aborted) return;
      running.replaceChildren();
      if (!totals?.count) return;
      const { count, km, minutes, gain } = totals;
      const details = [
        count + " " + (count === 1 ? t("sortie", "run") : t("sorties", "runs")),
        minutes == null
          ? ""
          : Math.floor(minutes / 60) + " h " + String(minutes % 60).padStart(2, "0"),
        gain == null ? "" : gain + t(" m D+", " m ascent"),
      ].filter(Boolean);
      const title =
        km == null
          ? details.shift()
          : km.toLocaleString(lang, { maximumFractionDigits: 1 }) + " km";
      const info = document.createElement("small");
      info.textContent = [t("28 derniers jours", "Last 28 days"), ...details].join(" · ");
      running.append(title!, info);
      running.closest<HTMLElement>(".sport")!.hidden = false;
    } catch {
      running.replaceChildren();
    }
  }
  const markets = dialog.querySelector<HTMLElement>("[data-markets]")!;
  async function refresh() {
    if (signal.aborted) return;
    try {
      const result = (await snapshot).markets;
      markets.replaceChildren();
      if (!result || signal.aborted) return;
      const fmt = new Intl.NumberFormat(lang === "fr" ? "fr-CH" : "en-GB", {
        style: "percent",
        signDisplay: "always",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-CH" : "en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Europe/Zurich",
      });
      const heading = result.stale
        ? t("Mes actions · Dernier relevé", "My stocks · Last update")
        : t("Mes actions · 1 jour", "My stocks · 1 day");
      const notice = result.stale
        ? `<small>${t("Variations sur un jour relevées le ", "One-day changes recorded on ")}${date.format(new Date(result.updated))}</small>`
        : "";
      const empty =
        !result.up && !result.down
          ? `<small>${t("Aucune variation disponible pour cette séance.", "No price changes available for this session.")}</small>`
          : "";
      markets.innerHTML = `<strong>${heading}</strong>${notice}${empty}${[result.up, result.down].map((v, i) => (v ? `<div class="move"><span><small>${i ? t("Plus forte baisse", "Biggest decline") : t("Plus forte hausse", "Biggest gain")}</small>${esc(v.name)}</span><b>${fmt.format(v.pct / 100)}</b><small>${date.format(new Date(v.at))}</small></div>` : "")).join("")}<small>${t("Cours en CHF · Heure suisse · Données différées possibles", "Prices in CHF · Swiss time · Quotes may be delayed")} · <a href="https://www.parqet.com/" target="_blank" rel="noopener">Parqet ↗</a></small>`;
    } catch {
      markets.replaceChildren();
    }
  }
  void showRuns();
  void refresh();
}
