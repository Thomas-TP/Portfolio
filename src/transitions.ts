import { note } from "./sound";
import type { Translator } from "./pages";
import "./transitions.css";

export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const ease = "cubic-bezier(.2,.85,.19,1)";
let moving: ViewTransition | undefined;
let pendingChange: (() => void) | undefined;

export function stopTransition() {
  moving?.skipTransition();
  // A new click may arrive before the browser took the first snapshot.
  // Commit the preceding action exactly once before reading the controls.
  pendingChange?.();
  moving = undefined;
  delete root.dataset.motion;
}

// Keep native links usable when a snapshot transition is unavailable.
function switchView(kind: "theme" | "language", change: () => void) {
  stopTransition();
  if (reduced.matches || !document.startViewTransition) {
    change();
    if (!reduced.matches) {
      const elements = document.querySelectorAll(
        kind === "theme" ? ".grid" : ".job,.bio,.subtitle,.journey .title",
      );
      elements.forEach((el, i) =>
        el.animate(
          [
            { opacity: 0.4, translate: kind === "theme" ? "0" : "0 8px" },
            { opacity: 1, translate: "0" },
          ],
          { duration: 250, delay: i * 22, easing: ease, fill: "backwards" },
        ),
      );
    }
    return;
  }
  root.dataset.motion = kind;
  const commit = () => {
    if (pendingChange !== commit) return;
    pendingChange = undefined;
    change();
  };
  pendingChange = commit;
  const transition = document.startViewTransition(commit);
  moving = transition;
  void transition.ready.catch(() => {});
  const clear = () => {
    if (moving === transition) {
      moving = undefined;
      delete root.dataset.motion;
    }
  };
  void transition.finished.then(clear, clear);
}

export function changeTheme(button: HTMLElement, dark: boolean, change: () => void) {
  if (dark === root.classList.contains("night")) {
    stopTransition();
    change();
    if (!reduced.matches)
      button
        .querySelector("svg")
        ?.animate(
          [
            { transform: "scale(.68) rotate(-20deg)" },
            { transform: "scale(1.12)" },
            { transform: "none" },
          ],
          { duration: 320, easing: ease },
        );
    return;
  }
  const rect = button.getBoundingClientRect();
  const x = rect.left + rect.width / 2,
    y = rect.top + rect.height / 2;
  root.style.setProperty("--reveal-origin", `${x}px ${y}px`);
  root.style.setProperty(
    "--reveal-radius",
    Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))) + "px",
  );
  switchView("theme", change);
}

export function changeLanguage(direction: number, change: () => void) {
  root.style.setProperty("--direction", String(direction));
  switchView("language", change);
}

function tileShape(dialog: HTMLDialogElement, source?: Element | null) {
  const rect = dialog.getBoundingClientRect();
  const from = source?.getBoundingClientRect();
  if (!source || !from || !from.width || !from.height) {
    return { transform: "translateY(16px) scale(.96)", clipPath: "inset(0 round 26px)" };
  }
  const x = from.left + from.width / 2 - rect.left - rect.width / 2;
  const y = from.top + from.height / 2 - rect.top - rect.height / 2;
  // Crop a uniform scale so the starting silhouette matches even a narrow action button.
  const k = Math.max(0.24, from.width / rect.width, from.height / rect.height);
  const cutX = Math.max(0, (rect.width - from.width / k) / 2);
  const cutY = Math.max(0, (rect.height - from.height / k) / 2);
  const r = parseFloat(getComputedStyle(source).borderRadius) || 18;
  return {
    transform: `translate(${x}px,${y}px) scale(${k})`,
    clipPath: `inset(${cutY}px ${cutX}px round ${r / k}px)`,
  };
}
const full = { transform: "translate(0,0) scale(1)", clipPath: "inset(0px 0px round 26px)" };
export function openCard(dialog: HTMLDialogElement, source: Element | null, signal: AbortSignal) {
  if (reduced.matches) return;
  const duration = source ? 475 : 310;
  const shape = tileShape(dialog, source);
  const animations = [
    dialog.animate(
      [
        { ...shape, opacity: source?.matches(".card") ? 0.84 : 0 },
        { ...full, opacity: 1 },
      ],
      { duration, easing: ease },
    ),
    ...Array.from(dialog.querySelectorAll(".bar, .details > *"), (child, i) =>
      child.animate(
        [
          { opacity: 0, translate: "0 16px" },
          { opacity: 1, translate: "0 0" },
        ],
        {
          duration: 300,
          delay: duration * 0.21 + Math.min(i, 4) * 29,
          easing: ease,
          fill: "backwards",
        },
      ),
    ),
  ];
  signal.addEventListener("abort", () => animations.forEach((a) => a.cancel()), { once: true });
}
export async function foldCard(dialog: HTMLDialogElement, source: Element | null) {
  if (reduced.matches) return;
  const shape = tileShape(dialog, source);
  dialog.classList.add("folding");
  const exit = dialog.animate(
    [
      { ...full, opacity: 1 },
      { ...shape, opacity: 0 },
    ],
    { duration: 285, easing: "cubic-bezier(.46,0,.3,1)", fill: "forwards" },
  );
  await exit.finished.catch(() => {});
}

// The success layer stays inside the modal so focus, Escape and browser Back keep working.
export function sentCard(
  form: HTMLFormElement,
  t: Translator,
  signal: AbortSignal,
  onDone: () => void,
) {
  const dialog = form.closest("dialog")!;
  const bounds = dialog.getBoundingClientRect();
  const button = form.querySelector("[type=submit]")!.getBoundingClientRect();
  const x = button.left - bounds.left;
  const y = button.top - bounds.top;
  const fill = document.createElement("div");
  fill.className = "sent-card";
  fill.innerHTML = `<button data-close class="sent-close" aria-label="${t("Fermer", "Close")}">×</button>
 <div role="status"><svg aria-hidden="true" viewBox="0 0 96 96"><circle cx="48" cy="48" r="43"/><path pathLength="1" d="m29 49 13 13 26-29"/></svg>
 <h2 id="sent-heading" tabindex="-1">${t("Message envoyé", "Message sent")}.</h2>
 <p>${t("Merci de m’avoir écrit !", "Thanks for getting in touch!")}</p></div>`;
  dialog.scrollTop = 0;
  dialog.classList.add("sent");
  dialog.querySelector("section")!.inert = true;
  dialog.append(fill);
  dialog.setAttribute("aria-labelledby", "sent-heading");
  fill.querySelector<HTMLElement>("#sent-heading")!.focus({ preventScroll: true });
  if (!reduced.matches) {
    const offsets = [y, bounds.width - x - button.width, bounds.height - y - button.height, x]
      .map((v) => Math.max(0, v) + "px")
      .join(" ");
    fill.animate(
      [{ clipPath: `inset(${offsets} round 16px)` }, { clipPath: "inset(0 0 0 0 round 25px)" }],
      { duration: 490, easing: ease },
    );
  }
  note(523, 0.28, 0.032, 0.17);
  note(784, 0.5, 0.029, 0.28);
  const timeout = window.setTimeout(onDone, reduced.matches ? 1650 : 2100);
  signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });
}
