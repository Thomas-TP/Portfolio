import { github, urlFor, type Section, type Language, type Translator } from "./pages";
import { ArrowUpRight } from "lucide";
import { icon } from "./icons";
const external = icon(ArrowUpRight);
export const link = (url: string, label: string) =>
  `<a class="btn" href="${url}" rel="noopener noreferrer" target="_blank">${label} ${external}</a>`;
const chips = (labels: string[]) =>
  `<div class="chips">${labels.map((l) => `<span>${l}</span>`).join("")}</div>`;
export function story(view: Section, t: Translator, lang: Language) {
  switch (view) {
    case "profil":
      return `<div class="story">
<h3>${t("J’ai commencé par les jeux vidéo.", "It started with video games.")}</h3>
<p>${t("Petit, je touchais à tout ce qui avait un écran. Je prépare un CFC d’informaticien en exploitation et infrastructure à Geneva Institute of Technology. Je fais mon alternance chez CMS Suisse, à Lancy. Aujourd’hui, je passe une bonne partie de mon temps libre à développer Kategora.", "As a kid, I tinkered with anything that had a screen. I study IT operations and infrastructure at Geneva Institute of Technology and work at CMS Switzerland in Lancy. These days, much of my spare time goes into building Kategora.")}</p>
<div class="lab"><h3>${t("À la maison", "At home")} <small>Raspberry Pi 4</small></h3>
<p>${t("Avec Home Assistant, je suis ma production solaire, j’adapte l’arrosage aux prévisions de pluie et je reçois une alerte quand mon imprimante 3D a fini sa pièce.", "I use Home Assistant to track solar power, adjust watering to the rain forecast and let me know when my 3D printer finishes a print.")}</p></div>
<h3>${t("En dehors de l’informatique", "Beyond IT")}</h3>
${chips(t("Course à pied|Escalade|Ski|Sim racing|Jeux vidéo|Finance", "Running|Climbing|Skiing|Sim racing|Gaming|Finance").split("|"))}
<div class="line"><a class="btn" data-view="parcours" href="${urlFor("parcours", lang)}">${t("Mon parcours", "My journey")} ↗</a>${link(github, "GitHub")}<span id="stats" aria-live="polite"></span></div></div>`;
    case "parcours":
      return `<div class="experience">
<div class="cms"><small>09.11.2026 — 31.07.2027</small>
<h3>${t("Stage IT chez CMS Suisse", "IT internship at CMS Switzerland")}</h3>
<p>${t("À Lancy-Pont-Rouge, je travaille dans l’équipe IT de l’étude d’avocats CMS. J’y découvre comment s’articulent les serveurs virtualisés sous VMware vSphere, les services cloud d’Azure et les outils métier comme Abacus. J’accompagne aussi les avocats et les équipes administratives au quotidien.", "I work with the IT team at the CMS law firm in Lancy-Pont-Rouge. I’m learning how VMware vSphere virtualisation, Azure cloud services and business software such as Abacus fit together. I also help lawyers and administrative staff with their day-to-day IT needs.")}</p>
${chips(["Zammad", "Teams", "Abacus", "vSphere", "Azure"])}
<a href="https://cms.law/${lang}/che/office/${t("geneve", "geneva")}" target="_blank" rel="noopener noreferrer">${t("L’étude de Genève", "Geneva office")} ${external}</a></div>
<div class="story"><small>2024 — 2028 · ${t("Genève", "Geneva")}</small><h3>Geneva Institute of Technology</h3>
<p>${t("Je prépare un CFC d’informaticien en exploitation et infrastructure. Je passe 60 % de mon temps en entreprise et 40 % en cours.", "I’m studying IT operations and infrastructure for a Swiss Federal VET Diploma. I spend 60% of my time at work and 40% in class.")}</p>
<details><summary>${t("Mes premiers stages", "Earlier placements")}</summary><p>${t("J’ai découvert le réseau à la Ville de Lausanne, travaillé sur des installations chez Haleon, exploré Power Apps chez LRG et assemblé des ordinateurs à l’EPFL.", "I explored networking at the City of Lausanne, software installation at Haleon, Power Apps at LRG and PC assembly at EPFL.")}</p></details>
<h3>${t("Après le CFC", "After graduation")}</h3><p>${t("Je veux poursuivre mes études et combiner le cloud, l’IA et l’automatisation.", "I plan to continue studying and bring cloud computing, AI and automation together.")}</p>
<div class="line"><a class="btn" data-view="cv" href="${urlFor("cv", lang)}">${t("Mon CV", "My CV")} ↗</a>${link("https://www.credly.com/users/thomas-prudhomme/badges/credly", t("Mes badges", "My badges"))}</div></div></div>`;
    case "kategora":
      return `<div class="story"><small>Android + Web · ${t("Jeu multijoueur", "Multiplayer")}</small>
<h3>${t("Du papier à l’écran.", "My family’s word game, on a phone.")}</h3>
<p>${t("Avec mes parents, on jouait souvent au petit bac. Il manquait toujours un stylo ou du papier. On a même essayé Excel sur téléphone… Après quelques parties, j’ai décidé de créer Kategora.", "My parents and I often played Petit Bac. We were always short of paper or a pen. We even tried Excel on a phone… After a few rounds, I decided to build Kategora.")}</p>
<p>${t("J’ai développé Kategora en solo avec l’aide de Claude. Chacun rejoint la partie sur son appareil. En cas de doute sur une réponse, l’arbitre IA donne son avis et les joueurs ont le dernier mot.", "I built Kategora solo with help from Claude. Everyone joins on their own device. If an answer is disputed, an AI referee weighs in and the players have the final say.")}</p>
${chips(["Kotlin Multiplatform", "Cloudflare"])}
<div class="line">${link("https://play.kategor.app/", t("Jouer", "Play"))}${link("https://play.google.com/store/apps/details?id=app.kategora", "Google Play")}${link("https://kategor.app/" + lang + "/", t("Site", "Website"))}</div></div>`;
    case "swiss3design":
      return `<div class="story"><small>Gland · ${t("Vaud, Suisse", "Vaud, Switzerland")}</small>
<h3>${t("De l’imprimante à la boutique.", "From printer to shop.")}</h3>
<p>${t("J’ai lancé Swiss3Design pour vendre les objets que j’imprime en 3D à Gland. J’ai créé la boutique et intégré le paiement en ligne. Un ami m’a rejoint pour le marketing et la vente sur d’autres plateformes.", "I started Swiss3Design to sell objects I 3D print in Gland. I built the store and integrated online payments. A friend later joined me for marketing and sales on other platforms.")}</p>
<p>${t("Pour les pièces sur mesure, je pars d’un fichier 3D ou d’une idée. L’imprimante peut alterner jusqu’à quatre filaments au cours d’une impression. La couleur vient directement de la matière.", "For custom pieces, I start with a 3D file or an idea. The printer can switch between up to four filaments during a print, so the colour comes from the material itself.")}</p>
${chips(["Next.js", "TypeScript", "Stripe", "Cloudflare"])}
<div class="line">${link("https://swiss3design.ch/" + lang, t("Boutique", "Store"))}${link("https://swiss3design.ch/" + lang + "/custom", t("Sur mesure", "Custom orders"))}</div></div>`;
    case "tomboard":
      return `<div class="story"><small>Windows · Soundboard</small>
<h3>${t("Une touche et tout le salon l’entend.", "One shortcut. The whole call hears it.")}</h3>
<p>${t("J’ai créé TomBoard pour déclencher des extraits en pleine partie, sans quitter le jeu. J’importe un son ou je l’extrais d’une vidéo, puis je lui attribue un raccourci.", "I built TomBoard to trigger clips mid-game without switching windows. I can import audio, extract a clip from a video and assign a hotkey.")}</p>
<p>${t("Sur Windows, le son passe dans mon casque et dans un micro virtuel pour Discord ou Teams. Je peux aussi transformer ma voix en direct, avec un effet radio ou robot.", "On Windows, clips play through my headphones and a virtual microphone for Discord or Teams. I can also change my voice live with radio or robot effects.")}</p>
<small class="aside">${t("Ici, la démo joue uniquement sur ton appareil. Ton fichier reste local.", "This demo plays on your device only. Your file stays local.")}</small>
${chips(["Tauri", "Rust", "React", "TypeScript"])}
<div class="line">${link(github + "/TomBoard/releases", t("Télécharger", "Download"))}${link(github + "/TomBoard", "GitHub")}</div></div>`;
    default:
      return "";
  }
}
