import { initContact } from "./contact";
import { createElement, ArrowUpRight, Download, Copy, Play, Rotate3d } from "lucide";
import { profileAt } from "./profile";
import { roundMarkup, initRound } from "./round";
import { board, initBoard } from "./board";
export type Translator = (fr: string, en: string) => string;
export const sections = {
  profil: 1,
  parcours: 1,
  kategora: 1,
  swiss3design: 1,
  tomboard: 1,
  contact: 1,
  cv: 1,
  defi: 1,
};
export type Section = keyof typeof sections;
const external = createElement(ArrowUpRight).outerHTML;
const link = (url: string, label: string) =>
  `<a class="btn" href="${url}" rel="noopener noreferrer" target="_blank">${label} ${external}</a>`;
const chips = (labels: string[]) =>
  `<div class="chips">${labels.map((l) => `<span>${l}</span>`).join("")}</div>`;
const email = "thomas@prudhomme.li";
const github = "https://github.com/Thomas-TP";
const logo = (id: string, title: string) =>
  `<img class="brand" src="/brands/${id}.png" alt="">${title}`;
export function panel(view: Section, t: Translator, lang: string): [string, string] {
  switch (view) {
    case "profil":
      return [
        t("À propos", "About me"),
        `
<div class="identity"><img src="/memoji.webp" alt=""><div><strong>Thomas Prud’homme</strong>
<span>${profileAt(new Date()).age} ${t("ans · Arc lémanique", "years old · Lake Geneva")}</span></div></div>
<div class="story">
<h3>${t("J’ai commencé par les jeux vidéo.", "It started with video games.")}</h3>
<p>${t("Petit, je touchais à tout ce qui avait un écran. J’ai vraiment appris l’informatique en commençant mon CFC à Genève. Aujourd’hui, je passe une bonne partie de mon temps libre à développer Kategora.", "As a kid, I tinkered with anything that had a screen. My IT training really started with my apprenticeship in Geneva. These days, much of my spare time goes into building Kategora.")}</p>
<div class="lab"><h3>${t("À la maison", "At home")} <small>Raspberry Pi 4</small></h3>
<p>${t("Avec Home Assistant, je suis ma production solaire, j’adapte l’arrosage aux prévisions de pluie et je reçois une alerte quand mon imprimante 3D a fini sa pièce.", "I use Home Assistant to track solar power, adjust watering to the rain forecast and let me know when my 3D printer finishes a print.")}</p></div>
<h3>${t("En dehors de l’informatique", "Beyond IT")}</h3>
${chips(t("Course à pied|Escalade|Ski|Sim racing|Jeux vidéo|Finance", "Running|Climbing|Skiing|Sim racing|Gaming|Finance").split("|"))}
<div class="line"><button class="btn" data-view="parcours">${t("Mon parcours", "My journey")} ↗</button>${link(github, "GitHub")}<span id="stats" aria-live="polite"></span></div></div>`,
      ];
    case "parcours":
      return [
        t("Parcours", "Journey"),
        `
<div class="experience">
<div class="cms"><small>09.11.2026 — 31.07.2027</small>
<h3>${t("Stage IT chez CMS Suisse", "IT internship at CMS Switzerland")}</h3>
<p>${t("À Lancy-Pont-Rouge, je travaille dans l’équipe IT de l’étude d’avocats CMS. J’y découvre comment s’articulent les serveurs virtualisés sous VMware vSphere, les services cloud d’Azure et les outils métier comme Abacus. J’accompagne aussi les avocats et les équipes administratives au quotidien.", "I work with the IT team at the CMS law firm in Lancy-Pont-Rouge. I’m learning how VMware vSphere virtualisation, Azure cloud services and business software such as Abacus fit together. I also help lawyers and administrative staff with their day-to-day IT needs.")}</p>
${chips(["Zammad", "Teams", "Abacus", "vSphere", "Azure"])}
<a href="https://cms.law/${lang}/che/office/${t("geneve", "geneva")}" target="_blank" rel="noopener noreferrer">${t("L’étude de Genève", "Geneva office")} ${external}</a></div>
<div class="story"><small>2024 — 2028 · ${t("Genève", "Geneva")}</small><h3>Geneva Institute of Technology</h3>
<p>${t("Je prépare un CFC d’informaticien en exploitation et infrastructure. Je passe 60 % de mon temps en entreprise et 40 % en cours.", "I’m studying IT operations and infrastructure for a Swiss Federal VET Diploma. I spend 60% of my time at work and 40% in class.")}</p>
<details><summary>${t("Mes premiers stages", "Earlier placements")}</summary><p>${t("J’ai découvert le réseau à la Ville de Lausanne, travaillé sur des installations chez Haleon, exploré Power Apps chez LRG et assemblé des ordinateurs à l’EPFL.", "I explored networking at the City of Lausanne, software installation at Haleon, Power Apps at LRG and PC assembly at EPFL.")}</p></details>
<h3>${t("Après le CFC", "After graduation")}</h3><p>${t("Je veux poursuivre mes études et combiner le cloud, l’IA et l’automatisation.", "I plan to continue studying and bring cloud computing, AI and automation together.")}</p>
<div class="line"><button class="btn" data-view="cv">${t("Mon CV", "My CV")} ↗</button>${link("https://www.credly.com/users/thomas-prudhomme/badges/credly", t("Mes badges", "My badges"))}</div></div></div>`,
      ];
    case "kategora":
      return [
        logo(view, "Kategora"),
        `
<div class="project">
<div class="screens">
<div class="phones">
<button class="phone" popovertarget="review" aria-label="${t("Agrandir le vote sur les réponses", "Enlarge answer voting")}"><img src="/gallery/review-${lang}.webp" alt=""></button>
<button class="phone" popovertarget="round" aria-label="${t("Agrandir le classement de la manche", "Enlarge round scores")}"><img src="/gallery/round-${lang}.webp" alt=""></button>
${["review", "round"].map((id) => `<div class="enlarged" popover id="${id}"><button popovertarget="${id}" popovertargetaction="hide" aria-label="${t("Fermer la capture", "Close screenshot")}"><img src="/gallery/${id}-${lang}.webp" alt="${id === "review" ? t("Vote", "Voting") : t("Classement", "Rankings")}"><span>${t("Fermer", "Close")} ×</span></button></div>`).join("")}
</div>
<button class="btn" data-view="defi">${createElement(Play).outerHTML} ${t("Essayer le mini-jeu", "Try the mini-game")}</button></div>
<div class="story"><small>Android + Web · ${t("Jeu multijoueur", "Multiplayer")}</small>
<h3>${t("Du papier à l’écran.", "My family’s word game, on a phone.")}</h3>
<p>${t("Avec mes parents, on jouait souvent au petit bac. Il manquait toujours un stylo ou du papier. On a même essayé Excel sur téléphone… Après quelques parties, j’ai décidé de créer Kategora.", "My parents and I often played Petit Bac. We were always short of paper or a pen. We even tried Excel on a phone… After a few rounds, I decided to build Kategora.")}</p>
<p>${t("J’ai développé le jeu en solo avec l’aide de Claude. Chacun rejoint la partie sur son appareil. En cas de doute sur une réponse, l’arbitre IA donne son avis et les joueurs ont le dernier mot.", "I built the game solo with help from Claude. Everyone joins on their own device. If an answer is disputed, an AI referee weighs in and the players have the final say.")}</p>
${chips(["Kotlin Multiplatform", "Cloudflare"])}
<div class="line">${link("https://play.kategor.app/", t("Jouer", "Play"))}${link("https://play.google.com/store/apps/details?id=app.kategora", "Google Play")}${link("https://kategor.app/" + lang + "/", t("Site", "Website"))}</div></div></div>`,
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
<div class="story"><small>Gland · ${t("Vaud, Suisse", "Vaud, Switzerland")}</small>
<h3>${t("De l’imprimante à la boutique.", "From printer to shop.")}</h3>
<p>${t("J’ai lancé Swiss3Design pour vendre les objets que j’imprime en 3D à Gland. J’ai créé la boutique et intégré le paiement en ligne. Un ami m’a rejoint pour le marketing et la vente sur d’autres plateformes.", "I started Swiss3Design to sell objects I 3D print in Gland. I built the store and integrated online payments. A friend later joined me for marketing and sales on other platforms.")}</p>
<p>${t("Pour les pièces sur mesure, je pars d’un fichier 3D ou d’une idée. L’imprimante peut alterner jusqu’à quatre filaments au cours d’une impression. La couleur vient directement de la matière.", "For custom pieces, I start with a 3D file or an idea. The printer can switch between up to four filaments during a print, so the colour comes from the material itself.")}</p>
${chips(["Next.js", "TypeScript", "Stripe", "Cloudflare"])}
<div class="line">${link("https://swiss3design.ch/" + lang, t("Boutique", "Store"))}${link("https://swiss3design.ch/" + lang + "/custom", t("Sur mesure", "Custom orders"))}</div></div></div>`,
      ];
    case "tomboard":
      return [
        logo(view, "TomBoard"),
        `
<div class="project">${board(t)}
<div class="story"><small>Windows · Soundboard</small>
<h3>${t("Une touche et tout le salon l’entend.", "One shortcut. The whole call hears it.")}</h3>
<p>${t("J’ai créé TomBoard pour déclencher des extraits en pleine partie, sans quitter le jeu. J’importe un son ou je l’extrais d’une vidéo, puis je lui attribue un raccourci.", "I built TomBoard to trigger clips mid-game without switching windows. I can import audio, extract a clip from a video and assign a hotkey.")}</p>
<p>${t("Sur Windows, le son passe dans mon casque et dans un micro virtuel pour Discord ou Teams. Je peux aussi transformer ma voix en direct, avec un effet radio ou robot.", "On Windows, clips play through my headphones and a virtual microphone for Discord or Teams. I can also change my voice live with radio or robot effects.")}</p>
<small class="aside">${t("Ici, la démo joue uniquement sur ton appareil. Ton fichier reste local.", "This demo plays on your device only. Your file stays local.")}</small>
${chips(["Tauri", "Rust", "React", "TypeScript"])}
<div class="line">${link(github + "/TomBoard/releases", t("Télécharger", "Download"))}${link(github + "/TomBoard", "GitHub")}</div></div></div>`,
      ];
    case "cv":
      return [
        t("Mon CV", "My CV"),
        `<div class="line"><a class="btn" download="Thomas-Prudhomme-${lang}.pdf" href="/cv-${lang}.pdf">${createElement(Download).outerHTML} PDF</a>${link("/cv-" + lang + ".pdf", t("Ouvrir en plein écran", "Open full screen"))}</div>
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
        `${roundMarkup(t)}<div class="line"><button class="btn" data-view="kategora">${t("Le projet", "The project")}</button>${link("https://play.kategor.app/", t("Partie complète", "Full game"))}</div>`,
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
  lang: string,
  signal: AbortSignal,
) {
  const form = dialog.querySelector("form");
  const status = dialog.querySelector<HTMLElement>("[role=status]")!;
  if (view === "profil") {
    const stats = dialog.querySelector("#stats")!;
    fetch("https://api.github.com/users/Thomas-TP", {
      signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (typeof data?.public_repos === "number")
          stats.textContent = data.public_repos + t(" dépôts publics", " public repositories");
      })
      .catch(() => {});
  }
  if (view === "contact" && form) {
    dialog.querySelector(".copy")!.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(email);
        status.textContent = t("Copié", "Copied");
      } catch {
        status.textContent = t("Copie indisponible", "Copy unavailable");
      }
    });
    initContact(form, t, lang, signal);
  }
  if (view === "cv") {
    const resume = dialog.querySelector<HTMLElement>(".resume")!;
    const html = lang === "fr" ? import("./resume/fr.html?raw") : import("./resume/en.html?raw");
    void Promise.all([html, import("./resume/resume.css")])
      .then(([content]) => {
        if (signal.aborted) return;
        resume.innerHTML = content.default;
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
