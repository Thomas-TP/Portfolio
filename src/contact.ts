import { sentCard } from "./transitions";
import type { Translator } from "./pages";

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

let scriptReady: Promise<Turnstile> | undefined;
function loadWidget() {
  if (scriptReady) return scriptReady;
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.async = true;
  scriptReady = new Promise<Turnstile>((resolve, reject) => {
    script.onload = () => {
      const api = (window as Window & { turnstile?: Turnstile }).turnstile;
      if (api) resolve(api);
      else reject();
    };
    script.onerror = () => reject();
    document.head.append(script);
  });
  scriptReady.catch(() => {
    script.remove();
    scriptReady = undefined;
  });
  return scriptReady;
}

export function initContact(
  form: HTMLFormElement,
  t: Translator,
  lang: string,
  signal: AbortSignal,
  onSent: () => void,
) {
  const submit = form.querySelector<HTMLButtonElement>("[type=submit]")!;
  const status = form.querySelector<HTMLElement>("[data-feedback]")!;
  const container = form.querySelector<HTMLElement>(".verification")!;
  const slot = container.querySelector<HTMLElement>(".turnstile-slot")!;
  const label = container.querySelector<HTMLElement>("[data-verification-label]")!;
  const retry = container.querySelector<HTMLButtonElement>("[data-retry]")!;
  const labels = {
    checking: t("Vérification en cours…", "Checking…"),
    interactive: t("Vérification requise", "Verification required"),
    verified: t("Vérification réussie", "Verification complete"),
    error: t("Vérification indisponible", "Verification unavailable"),
    timeout: t("Vérification expirée", "Verification expired"),
  };
  const live = ["thomastp.ch", "www.thomastp.ch"].includes(location.hostname);
  const send = t("Envoyer le message", "Send message");
  const captchaError = t(
    "La vérification a échoué. Réessaie ou utilise mon adresse e-mail.",
    "Verification failed. Try again or contact me by email.",
  );
  let token = "",
    pending = false,
    id: string | undefined,
    api: Turnstile | undefined;
  const update = () => {
    submit.disabled = !token || pending;
    submit.textContent = pending ? t("Envoi en cours…", "Sending…") : send;
  };
  const theme = () => (document.documentElement.classList.contains("night") ? "dark" : "light");
  const size = () => (slot.clientWidth < 304 ? "compact" : "normal");
  let layout = "";
  function show(state: keyof typeof labels, value = "") {
    if (signal.aborted) return;
    token = value;
    container.dataset.state = state;
    label.textContent = labels[state];
    retry.hidden = state !== "error" && state !== "timeout";
    update();
  }
  function render() {
    if (!api || signal.aborted) return;
    const currentLayout = theme() + size();
    if (id !== undefined) api.remove(id);
    id = undefined;
    layout = currentLayout;
    show("checking");
    try {
      id = api.render(slot, {
        sitekey: "0x4AAAAAAGvwyue38RZv_Rsd",
        action: "portfolio_contact",
        appearance: "interaction-only",
        theme: theme(),
        size: size(),
        language: lang,
        retry: "never",
        "response-field": false,
        "before-interactive-callback": () => show("interactive"),
        "after-interactive-callback": () => {
          if (container.dataset.state === "interactive") show("checking");
        },
        callback: (value: string) => {
          if (!value) return show("error");
          show("verified", value);
          if (status.textContent === captchaError) status.textContent = "";
        },
        "expired-callback": () => show("checking"),
        "timeout-callback": () => show("timeout"),
        "unsupported-callback": () => show("error"),
        "error-callback": () => {
          show("error");
          return true;
        },
      });
    } catch {
      show("error");
    }
  }
  const topics = form.querySelectorAll<HTMLButtonElement>("[data-reason]");
  topics.forEach((button) => {
    button.onclick = () => {
      if (pending) return;
      const active = button.getAttribute("aria-pressed") === "true";
      topics.forEach((option) =>
        option.setAttribute("aria-pressed", String(!active && option === button)),
      );
    };
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (pending || !live || !token) return;
    const data = new FormData(form);
    const name = String(data.get("sender") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!name || !message || !email) {
      status.textContent = t("Remplis tous les champs.", "Complete every field.");
      return;
    }
    let sent = false;
    pending = true;
    update();
    status.textContent = "";
    const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea");
    fields.forEach((f) => (f.readOnly = true));
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          reason: form.querySelector<HTMLElement>('[data-reason][aria-pressed="true"]')?.dataset
            .reason,
          lang,
          token,
        }),
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      });
      if (response.ok && (await response.json()).success === true) {
        sent = true;
      } else if (response.status === 400) {
        status.textContent = t(
          "Vérifie ton nom, ton adresse e-mail et ton message.",
          "Check your name, email address and message.",
        );
      } else if (response.status === 429) {
        status.textContent = t(
          "Trop de tentatives. Réessaie dans quelques minutes.",
          "Too many attempts. Try again in a few minutes.",
        );
      } else if (response.status === 403) {
        status.textContent = captchaError;
      } else throw Error("contact");
    } catch {
      status.textContent = t(
        "Envoi non confirmé. Réessaie ou écris-moi directement par e-mail.",
        "Delivery not confirmed. Please retry or email me directly.",
      );
    } finally {
      fields.forEach((f) => (f.readOnly = false));
      if (sent && !signal.aborted) {
        form.reset();
        if (id !== undefined) api?.remove(id);
        id = undefined;
        sentCard(form, t, signal, onSent);
      } else if (!signal.aborted && id !== undefined) {
        pending = false;
        show("checking");
        api?.reset(id);
      }
    }
  };
  if (!live) {
    container.hidden = true;
    submit.hidden = true;
    status.innerHTML = `<a href="https://thomastp.ch/${lang === "fr" ? "" : "en/"}contact/">${t("Envoyer depuis thomastp.ch", "Send from thomastp.ch")} ↗</a>`;
    return;
  }
  const syncLayout = () => {
    if (api && theme() + size() !== layout) render();
  };
  const observer = new MutationObserver(syncLayout);
  const resize = new ResizeObserver(syncLayout);
  resize.observe(slot);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      resize.disconnect();
      if (id !== undefined) api?.remove(id);
    },
    { once: true },
  );
  const startCheck = async () => {
    show("checking");
    try {
      api = await loadWidget();
      render();
    } catch {
      show("error");
    }
  };
  retry.onclick = startCheck;
  void startCheck();
}
