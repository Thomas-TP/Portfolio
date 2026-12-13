import { note } from "./sound";
import type { Translator } from "./panels";

const letters = "BCDFGLMPRST";
const pick = () => letters[Math.floor(Math.random() * letters.length)];
type Verdict = { letter: boolean; long: boolean; known: boolean | null };
export function roundMarkup(t: Translator) {
  return `<form class="round">
  <div class="round-top"><strong class="draw" aria-live="polite">?</strong>
  <div class="countdown"><div><b>${t("Petit bac", "Word game")}</b><output role="timer">1:00</output></div>
  <svg viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg></div></div>
  <div class="fields"></div><p role="status"></p>
  <button type="submit" class="btn">${t("Tirer une lettre", "Draw a letter")}</button>
  <small>${t("Kategora vérifie l’initiale et cherche chaque mot dans son dictionnaire. Dans le jeu complet, l’arbitre IA vérifie aussi la catégorie.", "Kategora checks the first letter and looks up each word in its dictionary. In the full game, the AI referee also checks the category.")}</small></form>`;
}
export function initRound(form: HTMLFormElement, t: Translator, lang: string, signal: AbortSignal) {
  const categories = t(
    "Animal|Pays|Prénom|Ville|Fruit ou légume|Métier|Objet",
    "Animal|Country|First name|City|Fruit or vegetable|Job|Object",
  ).split("|");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tile = form.querySelector<HTMLElement>(".draw")!;
  const clock = form.querySelector("output")!;
  const wave = form.querySelector("path")!;
  const fields = form.querySelector<HTMLElement>(".fields")!;
  const action = form.querySelector<HTMLButtonElement>("[type=submit]")!;
  const score = form.querySelector<HTMLElement>("[role=status]")!;
  const count = 3;
  let letter = "",
    timer = 0,
    deadline = 0,
    playing = false;
  function drawClock(left: number) {
    const secs = Math.ceil(left);
    clock.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    clock.parentElement!.parentElement!.classList.toggle("hurry", secs <= 10);
    const phase = reduced ? 0 : performance.now() / 160;
    let d = "M0 8";
    for (let x = 0; x <= left * 5; x += 3)
      d += `L${x} ${(8 + Math.sin(x / 5 + phase) * 3).toFixed(1)}`;
    wave.setAttribute("d", d);
  }
  function tick() {
    const left = Math.max(0, (deadline - performance.now()) / 1000);
    drawClock(left);
    if (!left) void stop();
    else timer = window.setTimeout(tick, reduced ? 250 : 50);
  }
  signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  drawClock(60);
  fields.innerHTML = `<p>${t("Une lettre, trois catégories, 60 secondes. Trouve un mot par catégorie qui commence par la lettre tirée.", "One letter, three categories, 60 seconds. Find a word starting with that letter for each category.")}</p>`;
  function start() {
    const pool = [...categories];
    const labels = Array.from(
      { length: count },
      () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
    );
    fields.innerHTML = labels
      .map(
        (label, i) =>
          `<label><span><span class="text-run">${label}</span><small></small></span><input autocomplete="off" spellcheck="false" autocorrect="off" maxlength="40" enterkeyhint="${i < count - 1 ? "next" : "done"}" disabled></label>`,
      )
      .join("");
    form.closest("dialog")!.scrollTop = 0;
    score.textContent = "";
    action.disabled = true;
    action.textContent = "…";
    drawClock(60);
    let rolls = reduced ? 0 : 9;
    function roll() {
      letter = pick();
      tile.textContent = letter;
      if (rolls > 0) {
        rolls--;
        note(425 + 20 * rolls, 0.06, 0.018);
        timer = window.setTimeout(roll, 45 + (8 - rolls) ** 2);
        return;
      }
      if (!reduced)
        tile.animate(
          [{ transform: "rotate(-14deg) scale(1.22)" }, { transform: "rotate(-5deg)" }],
          { duration: 380, easing: "ease-out" },
        );
      note(660, 0.26);
      const inputs = fields.querySelectorAll("input");
      inputs.forEach((input, i) => {
        input.disabled = false;
        input.placeholder = t("En ", "Starts with ") + letter + "…";
        input.onkeydown = (e) => {
          if (e.key !== "Enter" || e.isComposing) return;
          e.preventDefault();
          if (i < count - 1) inputs[i + 1].focus();
          else void stop();
        };
      });
      inputs[0].focus({ preventScroll: true });
      playing = true;
      action.disabled = false;
      action.textContent = t("Stop !", "Stop!");
      deadline = performance.now() + 60000;
      tick();
    }
    roll();
  }
  async function stop() {
    if (!playing) return;
    playing = false;
    clearTimeout(timer);
    const params = new URLSearchParams({ lang, letter });
    const inputs = [...fields.querySelectorAll("input")];
    inputs.forEach((input) => {
      input.disabled = true;
      params.append("w", input.value.trim());
    });
    action.disabled = true;
    action.textContent = t("Vérification…", "Checking…");
    let results: Verdict[] | undefined;
    try {
      const reply = await fetch("/api/check?" + params, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(8500)]),
      });
      if (reply.ok) results = (await reply.json()).results;
    } catch {
      /* A missing verdict must never count as a wrong answer. */
    }
    if (signal.aborted) return;
    let known = 0,
      unavailable = !results;
    for (const [i, input] of inputs.entries()) {
      const r = results?.[i];
      const label = input.closest("label")!;
      let kind = "no",
        verdict = "";
      if (!input.value.trim()) verdict = t("Vide", "Empty");
      else if (r && !r.letter) verdict = t("Mauvaise initiale", "Wrong letter");
      else if (r && !r.long) verdict = t("Trop court", "Too short");
      else if (r?.known) {
        kind = "yes";
        known++;
        verdict = t("Dans le dictionnaire", "In dictionary");
      } else {
        kind = "maybe";
        verdict = t("Non vérifié", "Unverified");
        if (r?.known == null) unavailable = true;
      }
      label.dataset.verdict = kind;
      label.querySelector("small")!.textContent = verdict;
      note(kind === "yes" ? 587 : kind === "maybe" ? 330 : 196, 0.22, 0.033);
      if (!reduced) {
        await new Promise((resolve) => setTimeout(resolve, 220));
        if (signal.aborted) return;
      }
    }
    score.textContent = unavailable
      ? t(
          "Dictionnaire indisponible. Aucun score attribué.",
          "Dictionary unavailable. No score recorded.",
        )
      : known +
        " / " +
        count +
        " · " +
        (known === count
          ? t("Sans faute !", "Perfect!")
          : t(
              known === 1 ? "Mot reconnu" : "Mots reconnus",
              known === 1 ? "Word recognised" : "Words recognised",
            ));
    action.disabled = false;
    action.textContent = t("Rejouer", "Play again");
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!action.disabled) {
      if (playing) void stop();
      else start();
    }
  };
}
