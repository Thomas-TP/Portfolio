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

## Vérifications

```sh
bun run check
bun test
bun run build
```

Le plug-in Cloudflare pour Vite produit le site et le Worker dans `.cloudflare/output`. La commande `bun run cf deploy --prebuilt` publie la dernière compilation et requiert l’accès au compte Cloudflare du projet.

## Intégrations

- Le Worker transmet les mots du mini-jeu au dictionnaire de [Kategora](https://kategor.app/fr/).
- Le formulaire de production utilise Cloudflare Turnstile et un service de contact indépendant. La clé de site est publique. La vérification du jeton et l’envoi des courriels sont effectués côté serveur.
- En local, la fiche de contact renvoie vers le formulaire hébergé sur le domaine autorisé.

Les photos, CV et visuels de projets sont propres à ce portfolio. Les crédits des dépendances graphiques figurent dans [credits.txt](public/credits.txt).
