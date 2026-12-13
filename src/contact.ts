import type { Translator } from "./panels";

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
) {
  const start = performance.now();
  const submit = form.querySelector<HTMLButtonElement>("[type=submit]")!;
  const status = form.querySelector<HTMLElement>("[data-feedback]")!;
  const container = form.querySelector<HTMLElement>(".verification")!;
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
    container.toggleAttribute("data-verified", Boolean(token));
    submit.disabled = !token || pending;
    submit.textContent = pending ? t("Envoi en cours…", "Sending…") : send;
  };
  const theme = () => (document.documentElement.classList.contains("night") ? "dark" : "light");
  function render() {
    if (!api || signal.aborted) return;
    if (id !== undefined) api.remove(id);
    token = "";
    update();
    id = api.render(container, {
      sitekey: "0x4AAAAAAClx2gXi6bWmEyc7",
      theme: theme(),
      size: container.clientWidth < 300 ? "compact" : "flexible",
      language: lang,
      "response-field": false,
      callback: (value: string) => {
        token = value;
        update();
        if (status.textContent === captchaError) status.textContent = "";
      },
      "expired-callback": () => {
        token = "";
        update();
      },
      "error-callback": () => {
        token = "";
        status.textContent = captchaError;
        update();
      },
    });
  }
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
    if (performance.now() - start < 3000) {
      status.textContent = t(
        "Patiente un instant puis confirme l’envoi.",
        "Please wait a moment and confirm again.",
      );
      return;
    }
    pending = true;
    update();
    status.textContent = "";
    const fields = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea");
    fields.forEach((f) => (f.readOnly = true));
    try {
      const response = await fetch("https://portfolio-contact.thomastp.workers.dev/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          lang,
          theme: theme(),
          turnstileToken: token,
          duration: Math.floor(performance.now() - start),
        }),
        signal: AbortSignal.timeout(18000),
      });
      if (response.ok && (await response.json()).success === true) {
        form.reset();
        status.textContent = t(
          "Merci, ton message a bien été envoyé.",
          "Thanks, your message has been sent.",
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
      pending = false;
      token = "";
      if (!signal.aborted && id !== undefined) api?.reset(id);
      update();
    }
  };
  if (!live) {
    container.hidden = true;
    submit.hidden = true;
    status.innerHTML = `<a href="https://thomastp.ch/#contact">${t("Envoyer depuis thomastp.ch", "Send from thomastp.ch")} ↗</a>`;
    return;
  }
  update();
  const observer = new MutationObserver(() => render());
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      if (id !== undefined) api?.remove(id);
    },
    { once: true },
  );
  void loadWidget()
    .then((widget) => {
      api = widget;
      render();
    })
    .catch(() => {
      status.textContent = captchaError;
    });
}
