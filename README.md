# Thomas Prud’homme

[Portfolio](https://thomastp.ch) · [Calyroc](https://calyroc.com/fr)

Portfolio bilingue français et anglais. Les fiches présentent Kategora, Swiss3Design, TomBoard et mon parcours en informatique.

## Développement

Avec Bun, depuis la racine du dépôt.

```sh
bun install --frozen-lockfile
bun run dev
```

Le site utilise TypeScript, Vite, Motion et Three.js. Le CV se charge à l’ouverture de la fiche. Le rendu 3D utilise une image de remplacement quand WebGL est indisponible.

## Pages et référencement

Le français est servi à la racine et l’anglais sous `/en/`. Les cartes sont des liens. Le navigateur ouvre les fiches en dialogue et accepte les anciens liens comme `/#parcours`. Sans JavaScript, une page de lecture donne accès au contenu, au CV et au contact par e-mail.

Les chemins et descriptions se trouvent dans `src/pages.ts`. Les textes des projets et du parcours sont partagés dans `src/stories.ts`. La compilation génère le HTML des deux langues, les données structurées, les liens entre traductions, `robots.txt` et `sitemap.xml`. Les deux variantes du mini-jeu restent hors index.

Pour mettre à jour le CV, garder ensemble les versions HTML de `src/resume/` et les PDF `public/cv-fr.pdf` et `public/cv-en.pdf`. Ces PDF sont également ceux du site de liens. À la fin du stage, revoir les textes de présentation et les CV dans les deux langues.

## Image de partage

Après `bun install`, ouvrir [design/social.html](design/social.html) dans un navigateur. Attendre le chargement des polices et capturer l’élément `main` à l’échelle 1 en PNG (1 200 × 630 px). Enregistrer le résultat dans [public/og-portfolio.png](public/og-portfolio.png). Les balises Open Graph et X se trouvent dans `index.html`.

## Vérifications

```sh
bun run check
bun test
bun run build
```

Le plug-in Cloudflare pour Vite produit le site et le Worker dans `.cloudflare/output`. La commande `bun run cf deploy --prebuilt` publie la dernière compilation et requiert l’accès au compte Cloudflare du projet.

La silhouette du Léman a été simplifiée et stylisée à partir de [GEO_LAC_LEMAN](https://sitg.ge.ch/jeudonnees/geo-lac-leman). Source : Portail des données SITG (État de Genève), extrait le 13.12.2026.

## Intégrations

- Le Worker transmet les mots du mini-jeu au dictionnaire de [Kategora](https://kategor.app/fr/).
- Le formulaire de production utilise Cloudflare Turnstile et un service de contact indépendant. La clé de site est publique. La vérification du jeton et l’envoi des courriels sont effectués côté serveur.
- En local, la fiche de contact renvoie vers le formulaire hébergé sur le domaine autorisé.

Les photos, CV et visuels de projets sont propres à ce portfolio. Les crédits des dépendances graphiques figurent dans [credits.txt](public/credits.txt).
