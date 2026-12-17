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

## Publication des CV

Depuis [l’administration](https://thomastp.ch/admin), choisir ou déposer un PDF et un fichier HTML par langue. Les modifications partielles sont possibles. Contrôler les aperçus et les coordonnées avant de publier. La publication remplace les documents sélectionnés ensemble, sans nouveau déploiement. L’historique permet de rétablir une version complète.

- Les PDF de 8 Mo maximum sont servis sur `/cv-fr.pdf` et `/cv-en.pdf`. Les pages `/cv/` et `/en/resume/` utilisent les mêmes contenus que le lecteur interactif.
- Les HTML UTF-8 de 2 Mo maximum sont adaptés au style du portfolio. Les scripts, styles incorporés et images distantes sont écartés. Les images PNG, JPEG et WebP intégrées sont acceptées. Vérifier la mise en page si le modèle change.
- Les fichiers sélectionnés restent dans le navigateur jusqu’à la publication, sauf l’aperçu HTML qui envoie temporairement le fichier au Worker pour traitement.
- R2 conserve les versions dans un espace privé. Seul le catalogue détermine les documents actifs. La version initiale correspond aux fichiers de `src/resume/` et `public/cv-*.pdf` du déploiement.
- Cloudflare Access couvre `/admin` et ses sous-chemins. Le Worker vérifie aussi le jeton signé, son audience et l’identité autorisée. Tout changement de compte doit être reporté dans la règle Access et dans `worker/documents.ts`.

## Profil et activités

Dans `/admin/`, **Mon profil** publie la formation, l’expérience mise en avant et la disponibilité dans les deux langues. L’année de formation change en août, à l’heure suisse. Vider le mois de disponibilité masque l’indicateur. Les CV et le site de liens restent indépendants. R2 conserve le profil courant et refuse les mises à jour concurrentes d’une ancienne version.

- Le Worker interroge les contributions visibles sur GitHub et les dépôts publics, avec un cache de 15 minutes. Les langages sont comptés par dépôt hors forks. Le seuil de téléchargements est celui de la fiche Google Play suisse, avec un cache de 24 heures.
- La carte de course affiche uniquement les totaux sportifs. Dans `/admin/#running`, importer le JSON du client OAuth web Google Health avec l’URI de retour `https://thomastp.ch/admin/running/callback`. Garder ce fichier hors du dépôt. Seule la lecture des activités est demandée. Vérifier le bilan privé sur 28 jours, puis activer le partage des totaux si souhaité. Le Worker les actualise à la première visite après six heures et masque les résultats de plus de 24 h.
- Dans « À propos », l’ouverture de Home Assistant charge deux simulations locales (fin d’impression 3D et arrosage selon la pluie prévue). Elles ne contactent ni la maison, ni Discord, ni un service météo.
- **Marchés · Parqet** utilise une intégration privée avec OAuth et PKCE, le droit `portfolio:read` et le retour `https://thomastp.ch/admin/parqet/callback`. Choisir le portefeuille, vérifier les actions retenues et publier après contrôle de l’aperçu. Les nouveaux titres doivent être cochés. **Masquer** suspend le partage. **Déconnecter** supprime la connexion enregistrée dans le compartiment R2 privé. La révocation complète se fait dans Parqet.
- La variation représente le rapport entre les deux cours fournis par Parqet sur son intervalle `1d`, en CHF. Seuls les extrêmes positifs et négatifs disponibles sont affichés, avec les dates des cotations. À l’arrivée sur le site, une requête unique charge les deux bilans. Le Worker réutilise les cours pendant une heure et le bilan de course pendant six heures. Aucune tâche planifiée. Masquer une carte suspend sa synchronisation. Aucune somme investie ni quantité ne figure dans la réponse publique.
- Le renouvellement Parqet est automatique. Les visites et l’admin partagent un verrou temporaire pour éviter de réutiliser le même jeton. En cas d’erreur transitoire, le prochain visiteur peut relancer la synchronisation après 5, puis 15, puis 60 minutes. Le dernier relevé daté reste visible au maximum 72 heures. Si Parqet renvoie `invalid_grant`, le site suspend les appels et l’affichage jusqu’à une nouvelle autorisation et validation des titres dans `/admin/#finance`.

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
- Le formulaire envoie les messages à `POST /api/contact` sur le même domaine. Le Worker limite les tentatives, valide le formulaire et vérifie le jeton Turnstile, le domaine et l’action `portfolio_contact` avant tout envoi.
- La liaison `CONTACT_MAIL` utilise Cloudflare Email Sending sur `portfolio.thomastp.ch`. L’expéditeur et le destinataire sont fixes. L’adresse du visiteur sert de `Reply-To`. Après acceptation, le Worker envoie au visiteur un accusé de réception en français ou en anglais via `RECEIPTS`. Le contenu est fixe, sans reprise des champs libres. `RECEIPT_LIMIT` limite les confirmations à une par minute par adresse. Les modèles HTML et texte sont dans `worker/mail.ts`.
- La clé publique du widget est dans `src/contact.ts`. Le secret `CONTACT_TURNSTILE_SECRET` reste dans Cloudflare. Les tests utilisent des services simulés et n’envoient aucun message.
- En local, la fiche de contact renvoie vers le formulaire hébergé sur le domaine autorisé.

Les photos, CV et visuels de projets sont propres à ce portfolio. Les crédits des dépendances graphiques figurent dans [credits.txt](public/credits.txt).
