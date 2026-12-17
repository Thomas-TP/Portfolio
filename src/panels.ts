import { initContact } from "./contact";
import { reasons } from "./reasons";
import { createElement, Download, Copy, Play, Rotate3d } from "lucide";
import { profileAt } from "./profile";
import { roundMarkup, initRound } from "./round";
import { board, initBoard } from "./board";
import { email, github, urlFor, type Section, type Language, type Translator } from "./pages";
import { story, link } from "./stories";
const logo = (id: string, title: string) =>
  `<img class="brand" src="/brands/${id}.png" alt="">${title}`;
export function panel(view: Section, t: Translator, lang: Language): [string, string] {
  switch (view) {
    case "profil":
      return [
        t("À propos", "About me"),
        `
<div class="identity"><img src="/memoji.webp" alt=""><div><strong>Thomas Prud’homme</strong>
<span>${profileAt(new Date()).age} ${t("ans · Arc lémanique", "years old · Lake Geneva")}</span></div></div>
${story(view, t, lang)}`,
      ];
    case "parcours":
      return [
        t("Parcours", "Journey"),
        `
${story(view, t, lang)}`,
      ];
    case "kategora":
      return [
        logo(view, "Kategora"),
        `
<div class="project">
<div class="screens">
<div class="phones">
<button class="phone" popovertarget="review" aria-label="${t("Agrandir le vote sur les réponses", "Enlarge answer voting")}"><img src="/gallery/review-${lang}.webp" alt="${t("Kategora · Vote sur les réponses des joueurs", "Kategora · Players voting on answers")}"></button>
<button class="phone" popovertarget="round" aria-label="${t("Agrandir le classement de la manche", "Enlarge round scores")}"><img src="/gallery/round-${lang}.webp" alt="${t("Kategora · Classement de fin de manche", "Kategora · End-of-round leaderboard")}"></button>
${["review", "round"].map((id) => `<div class="enlarged" popover id="${id}"><button popovertarget="${id}" popovertargetaction="hide" aria-label="${t("Fermer la capture", "Close screenshot")}"><img src="/gallery/${id}-${lang}.webp" alt="${id === "review" ? t("Vote", "Voting") : t("Classement", "Rankings")}"><span>${t("Fermer", "Close")} ×</span></button></div>`).join("")}
</div>
<a class="btn" data-view="defi" href="${urlFor("defi", lang)}">${createElement(Play).outerHTML} ${t("Essayer le mini-jeu", "Try the mini-game")}</a></div>
${story(view, t, lang)}</div>`,
      ];
    case "swiss3design":
      return [
        logo(view, "Swiss3Design"),
        `
<div class="project">
<div class="gallery">
<figure class="piece"><div class="turntable" aria-label="${t("Vase en 3D. Fais glisser ou utilise les flèches pour le tourner.", "3D vase. Drag or use the arrow keys to rotate.")}" role="group"></div>
<figcaption hidden>${createElement(Rotate3d).outerHTML} ${t("Glisse pour tourner", "Drag to rotate")}</figcaption></figure>
<figure class="workshop" hidden><img src="/gallery/printer.jpg" alt="Bambu Lab P1S"><figcaption>Bambu Lab P1S · AMS 2 Pro</figcaption></figure>
<div class="seg"><button aria-pressed="true">${t("La pièce", "The piece")}</button><button aria-pressed="false">${t("L’atelier", "The workshop")}</button></div></div>
${story(view, t, lang)}</div>`,
      ];
    case "tomboard":
      return [
        logo(view, "TomBoard"),
        `
<div class="project">${board(t)}
${story(view, t, lang)}</div>`,
      ];
    case "cv":
      return [
        t("Mon CV", "My CV"),
        `<div class="line"><a class="btn" aria-label="${t("Télécharger mon CV en PDF", "Download my CV as PDF")}" download="Thomas-Prudhomme-${lang}.pdf" href="/cv-${lang}.pdf">${createElement(Download).outerHTML} PDF</a>${link("/cv-" + lang + ".pdf", t("Ouvrir en plein écran", "Open full screen"))}</div>
 <div class="resume" aria-busy="true">${t("Chargement du CV…", "Loading CV…")}</div>`,
      ];
    case "contact":
      return [
        "Contact",
        `
 <p>${t("Une question, un projet ou une opportunité ?", "Have a question, a project or an opportunity?")}</p>
 <div class="line"><a href="mailto:${email}">${email}</a><button class="copy" title="${t("Copier", "Copy")}" aria-label="${t("Copier", "Copy")}">${createElement(Copy).outerHTML}</button><span role="status"></span></div>
 <form class="contact-form" method="post"><div class="contact-field"><label for="sender">${t("Ton nom", "Your name")}</label><input id="sender" name="sender" autocomplete="name" required maxlength="100"></div>
 <div class="contact-field"><label for="email">${t("Ton e-mail", "Your email")}</label><input id="email" name="email" type="email" autocomplete="email" required maxlength="200"></div>
 <div class="reasons" role="group" aria-label="${t("Motif facultatif", "Optional topic")}">
 ${Object.entries(reasons)
   .map(
     ([id, labels]) =>
       `<button type="button" data-reason="${id}" aria-pressed="false">${t(labels[0], labels[1])}</button>`,
   )
   .join("")}
 </div>
 <div class="contact-field"><label for="message">Message</label><textarea id="message" name="message" rows="4" required maxlength="1500"></textarea></div>
 <div class="verification" data-state="checking">
  <div class="verification-info">
   <svg class="auth-shield" viewBox="0 0 36 40" aria-hidden="true">
    <path fill="currentColor" d="M18 1C21 3.6 27 6 32 7Q34 7.4 34 10V18Q34 32 18 39Q2 32 2 18V10Q2 7.4 4 7C9 6 15 3.6 18 1Z"/>
    <g fill="none" stroke="#141412" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7">
     <circle class="shield-progress" cx="18" cy="19" r="7" stroke-dasharray="30 14"/>
     <path class="shield-check" pathLength="1" d="m10.5 19 5 5L26 13.5"/>
     <path class="shield-alert" d="M18 12v8m0 5v.2"/>
    </g>
   </svg>
   <div><strong role="status" data-verification-label></strong>
   <a href="https://www.cloudflare.com/products/turnstile/" target="_blank" rel="noopener noreferrer">${t("Protégé par Cloudflare Turnstile", "Protected by Cloudflare Turnstile")}</a></div>
   <button type="button" data-retry hidden>${t("Réessayer", "Retry")}</button>
  </div>
  <div class="turnstile-slot"></div>
 </div>
 <button type="submit" class="btn" disabled>${t("Envoyer le message", "Send message")}</button>
 <small role="status" data-feedback></small></form><div class="line">${link("https://www.linkedin.com/in/thomas-tp", "LinkedIn")}${link(github, "GitHub")}${link("https://wa-redirect.thomastp.workers.dev/", "WhatsApp")}</div>`,
      ];
    case "defi":
      return [
        logo("kategora", "Kategora"),
        `${roundMarkup(t)}<div class="line"><a class="btn" data-view="kategora" href="${urlFor("kategora", lang)}">${t("Le projet", "The project")}</a>${link("https://play.kategor.app/", t("Partie complète", "Full game"))}</div>`,
      ];
  }
}
// Inline spans follow each rendered line, including when the text wraps after a resize.
function markTextRuns(root: Element) {
  for (const block of root.querySelectorAll("p, h1, h2, h3, small, .resume *")) {
    if (block.closest("a, button, summary, svg")) continue;
    for (const node of Array.from(block.childNodes)) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
      const run = document.createElement("span");
      run.className = "text-run";
      node.replaceWith(run);
      run.append(node);
    }
  }
}

export function initPanel(
  dialog: HTMLDialogElement,
  view: Section,
  t: Translator,
  lang: Language,
  signal: AbortSignal,
  onSent: () => void,
) {
  const form = dialog.querySelector("form");
  const status = dialog.querySelector<HTMLElement>("[role=status]")!;
  if (view === "profil" || view === "kategora")
    void import("./activity")
      .then(({ activate }) => {
        if (!signal.aborted) activate(dialog, view, t, lang, signal);
      })
      .catch(() => {});
  if (view === "contact" && form) {
    dialog.querySelector(".copy")!.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
        status.textContent = t("Copié", "Copied");
      } catch {
        status.textContent = t("Copie indisponible", "Copy unavailable");
      }
    });
    initContact(form, t, lang, signal, onSent);
  }
  if (view === "cv") {
    const resume = dialog.querySelector<HTMLElement>(".resume")!;
    const html = fetch("/api/cv/" + lang, { signal, cache: "no-store" }).then(async (response) => {
      if (response.status === 204)
        return lang === "fr" ? import("./resume/fr.html?raw") : import("./resume/en.html?raw");
      if (!response.ok) throw new Error("CV unavailable");
      return { default: ((await response.json()) as { html: string }).html };
    });
    void html
      .then((content) => {
        if (signal.aborted) return;
        resume.innerHTML = content.default.replace(
          /<h1 class="cv-name">(.*?)<\/h1>/,
          '<div class="cv-name">$1</div>',
        );
        markTextRuns(resume);
      })
      .catch(() => {
        resume.textContent = t(
          "Aperçu indisponible. Le PDF reste accessible ci-dessus.",
          "Preview unavailable. You can still open the PDF above.",
        );
      })
      .finally(() => resume.removeAttribute("aria-busy"));
  }
  if (view === "tomboard") initBoard(dialog.querySelector(".board")!, t, signal);
  if (view === "defi" && form) initRound(form, t, lang, signal);
  markTextRuns(dialog);
  if (view === "swiss3design") {
    const holder = dialog.querySelector<HTMLElement>(".turntable")!;
    void import("./objects")
      .then(({ mountVase }) => {
        if (!signal.aborted) mountVase(holder, signal);
      })
      .catch(() => {
        /* The static vase remains available without WebGL. */
      });
    const controls = dialog.querySelectorAll<HTMLButtonElement>(".gallery button");
    const photos = dialog.querySelectorAll("figure");
    controls.forEach(
      (button, i) =>
        (button.onclick = () => {
          controls.forEach((b, j) => {
            b.setAttribute("aria-pressed", String(i === j));
            photos[j].hidden = i !== j;
          });
        }),
    );
  }
}
