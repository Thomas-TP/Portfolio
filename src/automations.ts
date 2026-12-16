import { Box, Sprout, Play, RotateCcw, Camera, SkipForward } from "lucide";
import { icon } from "./icons";
import type { Translator } from "./pages";
import "./automations.css";

// The vase, print head and bed all share the same 180 × 144 drawing space.
const vase = "M69 119 Q50 93 67 75 Q82 59 70 44 H110 Q98 59 113 75 Q130 93 111 119Z";
const printer = `<svg class="ha-scene" viewBox="0 0 180 144" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <ellipse cx="90" cy="133" rx="77" ry="5" fill="currentColor" stroke="none" opacity=".1"/>
  <path d="M30 125V20Q30 12 38 12H142Q150 12 150 20V125" stroke-width="9"/>
  <path d="M30 116V22M150 116V22" stroke="var(--paper)" opacity=".45"/>
  <rect x="18" y="119" width="144" height="12" rx="5" fill="currentColor"/>
  <path d="M30 125h10" stroke="var(--yellow)" stroke-width="4"/>
  <path d="M125 125h21" stroke="var(--paper)" opacity=".6"/>
  <path d="${vase}" stroke-dasharray="2 4" opacity=".32"/>
  <g class="ha-vase">
    <path d="${vase}" fill="var(--yellow)" stroke="#1e1b13"/>
    <g stroke="#a26a00" opacity=".48">
      ${[-2, -1, 0, 1, 2].map((i) => `<path d="M${90 + i * 6} 45 C${80 + i * 3} 68 ${115 + i * 9} 84 ${90 + i * 6} 118"/>`).join("")}
    </g>
    <path d="M70 44h40" stroke="#1e1b13" stroke-width="3"/>
  </g>
  <g class="ha-axis">
    <rect x="23" y="-26" width="134" height="8" rx="3" fill="var(--paper)"/>
    <g class="ha-nozzle">
      <path d="M83 -11L89 0H91L97 -11" fill="var(--yellow)" stroke="#201b13"/>
      <rect x="74" y="-37" width="32" height="28" rx="6" fill="currentColor"/>
      <circle cx="90" cy="-23" r="9" fill="var(--paper)"/>
      <circle cx="90" cy="-23" r="4" fill="var(--yellow)" stroke="#1e1b13"/>
    </g>
  </g>
</svg>`;

const garden = `<svg class="ha-scene" viewBox="0 0 180 144" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
  <g class="ha-sun" stroke-width="3">
    <circle cx="124" cy="37" r="16" fill="var(--yellow)" stroke="#211d12"/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M124 9v5" transform="rotate(${i * 45} 124 37)"/>`).join("")}
  </g>
  <g class="ha-cloud">
    <path d="M61 51a13 13 0 0 1 2-26 22 22 0 0 1 42 5 11 11 0 1 1 2 21Z" fill="var(--paper)"/>
    <path class="ha-rain" d="M66 60l-4 8m16-8-4 8m16-8-4 8m16-8-4 8" stroke-width="3"/>
  </g>
  <path d="M13 126H167" stroke-width="3"/>
  ${[0, 1]
    .map(
      (i) => `<g transform="${i ? "translate(180 0) scale(-1 1)" : ""}">
    <path d="M30 126Q7 112 12 92Q32 96 30 126M31 117Q35 99 51 101Q48 120 31 121" fill="var(--paper)"/>
    <path d="M30 126Q30 104 26 81"/>
    <path d="M26 91Q7 76 24 60Q41 75 26 91Z" fill="var(--yellow)" stroke="#211d12"/>
    <path class="ha-water" d="M90 102Q70 55 36 93M90 102Q67 81 54 110" stroke-width="3" stroke-dasharray="2 7"/>
  </g>`,
    )
    .join("")}
  <path d="M84 126V104H96V126" fill="var(--paper)"/>
  <rect x="78" y="101" width="24" height="8" rx="3" fill="currentColor"/>
  <path d="M64 126l-5-9m5 9 4-12m46 12-3-8m3 8 6-12"/>
</svg>`;

export function watering(mm: number) {
  if (mm >= 4) return "off";
  return mm > 0 ? "reduced" : "on";
}

export function mountLab(lab: HTMLDetailsElement, t: Translator, signal: AbortSignal) {
  const root = lab.querySelector<HTMLElement>("[data-lab]")!;
  const tag = '<span class="ha-tag">Simulation</span>';
  root.innerHTML = `<div class="ha-select" role="group" aria-label="${t("Automatisations", "Automations")}">
    <button type="button" aria-pressed="true">${icon(Box)}${t("Impression 3D", "3D printing")}</button>
    <button type="button" aria-pressed="false">${icon(Sprout)}${t("Jardin", "Garden")}</button>
  </div>
  <div class="ha-stage">
    ${printer}
    <div class="ha-control">${tag}
      <strong class="ha-display"></strong>
      <button type="button" class="ha-action"></button>
      <span class="ha-announce" role="status"></span>
    </div>
  </div>
  <div class="ha-stage" hidden>
    ${garden}
    <div class="ha-control">${tag}
      <strong role="status"></strong>
      <label><span>${t("Pluie sur 24 h", "Rain in 24 h")} <b></b></span>
        <input type="range" min="0" max="8" step="1" value="0" aria-label="${t("Pluie prévue sur 24 heures", "Rain forecast over 24 hours")}">
      </label>
    </div>
  </div>`;
  const stages = root.querySelectorAll<HTMLElement>(".ha-stage");
  const buttons = root.querySelectorAll<HTMLButtonElement>(".ha-select button");
  const notes = lab.querySelectorAll("p");
  const action = root.querySelector<HTMLButtonElement>(".ha-action")!;
  const display = root.querySelector<HTMLElement>(".ha-display")!;
  const announce = root.querySelector<HTMLElement>(".ha-announce")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let complete = false;

  function draw(fraction: number) {
    const height = fraction * 75;
    stages[0].style.setProperty("--cut", 119 - height + "px");
    display.textContent =
      t("Impression", "Printing") + " · " + Math.floor(100 * fraction) + t(" %", "%");
  }
  function finish() {
    cancelAnimationFrame(frame);
    frame = 0;
    complete = true;
    draw(1);
    stages[0].dataset.print = "done";
    display.innerHTML = icon(Camera) + t("Photo sur Discord", "Photo on Discord");
    announce.textContent = t(
      "Pièce terminée, photo sur Discord.",
      "Print complete, photo on Discord.",
    );
    action.innerHTML = icon(RotateCcw) + t("Rejouer", "Replay");
  }
  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    complete = false;
    stages[0].dataset.print = "idle";
    draw(0.5);
    announce.textContent = "";
    action.innerHTML = icon(Play) + t("Simuler la fin", "Simulate finish");
  }
  reset();
  action.onclick = () => {
    if (frame || (reduced.matches && !complete)) return finish();
    if (reduced.matches) return reset();
    const start = performance.now();
    const from = complete ? 0 : 0.5;
    stages[0].dataset.print = "printing";
    announce.textContent = "";
    action.innerHTML = icon(SkipForward) + t("Terminer", "Finish");
    function tick(now: number) {
      const progress = Math.max(0, now - start) / 3000;
      if (progress >= 1 || reduced.matches) return finish();
      draw(from + (1 - from) * progress);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  };
  const slider = root.querySelector<HTMLInputElement>("input")!;
  function forecast() {
    const state = watering(slider.valueAsNumber);
    stages[1].dataset.water = state;
    slider.setAttribute("aria-valuetext", slider.value + " mm");
    stages[1].querySelector("b")!.textContent = slider.value + " mm";
    stages[1].querySelector("strong")!.textContent = {
      on: t("Arrosage prévu", "Watering scheduled"),
      reduced: t("Arrosage réduit", "Less watering"),
      off: t("Vanne fermée", "Valve closed"),
    }[state];
  }
  slider.oninput = forecast;
  forecast();
  function select(index: number) {
    if (index && frame) reset();
    buttons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      stages[i].hidden = notes[i].hidden = i !== index;
    });
  }
  buttons.forEach((button, i) => (button.onclick = () => select(i)));
  select(0);
  function onToggle() {
    if (!lab.open) {
      if (frame) reset();
      return;
    }
    lab.scrollIntoView({
      block: lab.offsetHeight > window.innerHeight * 0.75 ? "start" : "nearest",
      behavior: reduced.matches ? "instant" : "smooth",
    });
  }
  lab.addEventListener("toggle", onToggle, { signal });
  onToggle();
  signal.addEventListener("abort", () => cancelAnimationFrame(frame), { once: true });
}
