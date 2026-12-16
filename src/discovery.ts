import { escapeText as esc, snapshot, type Career } from "./career";
import { urlFor, type Language, type Translator } from "./pages";
import { icon } from "./icons";
import {
  ArrowUpRight,
  Cloud,
  BrainCircuit,
  House,
  Server,
  GitBranch,
  CloudRain,
  Sun,
} from "lucide";

const badges = [
  [
    "45ae9351-d535-4845-9c94-93d95bd61749",
    "OpenShift Administration I",
    "Red Hat",
    "1b3b9e1e-23d7-4b78-8f03-c56693ff50e4/blob",
  ],
  [
    "bfb78e8d-f59b-4280-9003-dbfd299278e8",
    "GitHub Foundations",
    "GitHub",
    "024d0122-724d-4c5a-bd83-cfe3c4b7a073/image.png",
  ],
  [
    "e3ab655a-eb47-4a96-bd17-41bc4480cbf0",
    "Introduction to Modern AI",
    "Cisco",
    "e2d12302-10f9-40d4-8ff1-066a7008b61d/blob",
  ],
  [
    "839e41a9-59b8-466e-9f77-5df6076e77f2",
    "Linux Essentials",
    "Cisco",
    "e8fe3d67-2967-43d0-bc4a-7a268a37f47b/image.png",
  ],
  [
    "10375a8d-1a58-4cce-8a04-de13acd50b66",
    "Introduction to Cybersecurity",
    "Cisco",
    "af8c6b4e-fc31-47c4-8dcb-eb7a2065dc5b/I2CS__1_.png",
  ],
  [
    "f7b02ebc-4509-4312-bf09-d1b79e308a90",
    "Introduction to IoT",
    "Cisco",
    "fce226c2-0f13-4e17-b60c-24fa6ffd88cb/Intro2IoT.png",
  ],
  [
    "3e525d90-ccf3-4b85-b1fb-f8033980fc3c",
    "English for IT 1",
    "Cisco",
    "77b1ea15-6287-4d97-8ecd-c5afa2d137ea/image.png",
  ],
  [
    "766c1499-8607-4358-81f2-74b4c124d22b",
    "English for IT 2",
    "Cisco",
    "ca317486-3494-488b-b2a7-b49270d98f21/image.png",
  ],
];
export function experience(c: Career, t: Translator, lang: Language) {
  const info = snapshot(lang, c);
  const skill = [
    [
      Cloud,
      "Cloud",
      "AWS · Azure · OpenStack",
      t(
        "En cours, je travaille sur le déploiement de services cloud et les réseaux virtuels.",
        "In class I work on cloud service deployment and virtual networking.",
      ),
    ],
    [
      BrainCircuit,
      t("IA", "AI"),
      "Claude · LM Studio",
      t(
        "J’utilise Claude pour développer Kategora. Dans le jeu, un arbitre IA aide les joueurs à départager les réponses contestées.",
        "I build Kategora with Claude. An AI referee helps players settle disputed answers.",
      ),
    ],
    [
      House,
      t("Domotique", "Home automation"),
      "Home Assistant · Raspberry Pi",
      t(
        "Je relie les prévisions de pluie à l’arrosage et je suis la production de mes panneaux solaires.",
        "I link rain forecasts to irrigation and monitor solar production.",
      ),
    ],
    [
      Server,
      t("Infrastructure", "Infrastructure"),
      "Windows · Linux · vSphere",
      t(
        "J’étudie les réseaux et l’administration de systèmes, de la machine virtuelle aux services qu’elle héberge.",
        "I study networks and systems administration, from virtual machines to the services they host.",
      ),
    ],
    [
      GitBranch,
      "DevOps",
      "GitHub · Cloudflare · OpenShift",
      t(
        "Le portfolio passe par des tests automatiques avant son déploiement sur Cloudflare Workers.",
        "Automated tests run before the portfolio deploys to Cloudflare Workers.",
      ),
    ],
  ] as const;
  const date = (s: string) => s.split("-").reverse().join(".");
  return `<div class="experience"><div class="cms"><small>${date(c.from)} — ${date(c.to)}</small><h3>${esc(info.role)} · ${esc(info.employer)}</h3><strong>${esc(c.place)}</strong><p>${esc(t(c.workFr, c.workEn))}</p><div class="chips">${c.tools
    .split(",")
    .map((k) => `<span>${esc(k.trim())}</span>`)
    .join("")}</div>
 ${c.employer === "CMS Suisse" ? `<a href="https://cms.law/${lang}/che/office/${t("geneve", "geneva")}" target="_blank" rel="noopener">${t("L’étude de Genève", "Geneva office")}${icon(ArrowUpRight)}</a>` : ""}</div>
 <div class="story"><small>${c.start} — ${c.end} · ${esc(info.title)}</small><h3>${esc(c.school)}</h3>
 <p>${esc(info.course)} · ${t("Mon alternance se partage entre l’entreprise à 60 % et les cours à 40 %. Après le CFC, je veux poursuivre mes études et combiner le cloud, l’IA et l’automatisation.", "I spend 60% of my time at work and 40% in class. After my Swiss Federal VET Diploma, I plan to continue studying cloud computing, AI and automation.")}</p>
 <details><summary>${t("Mes premiers stages", "Earlier placements")}</summary><p>${t("J’ai découvert le réseau à la Ville de Lausanne, travaillé sur des installations chez Haleon, exploré Power Apps chez LRG et assemblé des ordinateurs à l’EPFL.", "I explored networking at the City of Lausanne, software installation at Haleon, Power Apps at LRG and PC assembly at EPFL.")}</p></details>
 ${info.availability ? `<a class="opportunity" data-view="contact" href="${urlFor("contact", lang)}"><strong>${info.availability} ↗</strong>${t("Stage ou autre opportunité dans l’Arc lémanique", "Internship or other opportunities around Lake Geneva")}</a>` : ""}
 <a class="btn" data-view="cv" href="${urlFor("cv", lang)}">${t("Mon CV", "My CV")} ↗</a></div></div>
 <div class="discover"><details><summary>${t("Compétences", "Skills")}<small>05</small></summary>
 <div class="abilities">${skill.map(([pic, label, tools, copy]) => `<details name="skill"><summary>${icon(pic)}${label}</summary><strong>${tools}</strong><p>${copy}</p></details>`).join("")}</div><p>${t("Français maternel · Anglais B2 · Allemand scolaire", "Native French · English B2 · Basic German")}</p></details>
 <details><summary>${t("Badges et certifications", "Badges and certifications")}<small>Credly · 08</small></summary>
 <div class="credentials">${badges.map(([id, label, issuer, path]) => `<a href="https://www.credly.com/badges/${id}/public_url" rel="noopener noreferrer" target="_blank"><img alt="" width="52" height="52" loading="lazy" referrerpolicy="no-referrer" src="https://images.credly.com/size/110x110/images/${path}"><span><small>${issuer}</small>${label}</span>${icon(ArrowUpRight)}</a>`).join("")}</div></details></div>`;
}

export function extras(c: Career, t: Translator) {
  return `<div class="discover">
<details class="git-box" open><summary>${t("Activité GitHub", "GitHub activity")}<small id="stats"></small></summary><div class="contributions"></div></details>
<details><summary>Home Assistant<small>Raspberry Pi 4</small></summary>
<p>${t("Je suis ma production solaire et je reçois une alerte quand mon imprimante 3D termine une pièce. En décembre 2026, mon installation comptait 44 automatisations.", "I track solar production and get notified when my 3D printer finishes a print. In December 2026, my setup had 44 automations.")}</p>
<div class="garden" data-js><small>${t("Démo · Arrosage automatique", "Demo · Automatic watering")}</small>
<div><button type="button" aria-pressed="true">${icon(Sun)}${t("Temps sec", "Dry weather")}</button><button type="button" aria-pressed="false">${icon(CloudRain)}${t("Pluie prévue", "Rain forecast")}</button></div>
<output>${t("Arrosage programmé", "Watering scheduled")}</output></div></details>
<details><summary>${t("En dehors de l’informatique", "Beyond IT")}</summary>
<p>${t("Course à pied, escalade, ski et simulation automobile. Je m’intéresse aussi aux marchés financiers.", "Running, climbing, skiing and sim racing. I also follow financial markets.")}</p>
${
  c.sportUrl
    ? `<a class="sport" href="${esc(c.sportUrl)}" target="_blank" rel="noopener noreferrer">
<svg class="track" aria-hidden="true" viewBox="0 0 200 146" fill="none">
<g transform="rotate(-26 100 73)" stroke="currentColor" stroke-width="1.5">
${[0, 7, 14, 21, 28, 35].map((d) => `<rect x="${9 + d}" y="${19 + d}" width="${182 - d * 2}" height="${108 - d * 2}" rx="${54 - d}" />`).join("")}
<path d="M94 19v35m0 38v35" stroke-width="2" />
<rect class="lap" x="23" y="33" width="154" height="80" rx="40" stroke-width="6" pathLength="100" stroke-linecap="round" stroke-dasharray="32 68" />
</g></svg>
<span class="run-copy"><small>${t("Course à pied", "Running")}</small><strong data-running></strong><span>${t("Mon profil Strava", "My Strava profile")} ${icon(ArrowUpRight)}</span></span></a>`
    : ""
}
<div data-markets></div></details></div>`;
}
