# Contexte Urbyn — socle commun des six Skills UX/UI

Ce fichier est lu par **toutes** les Skills (`ux-auditor`, `ui-design-expert`, `responsive-auditor`, `accessibility-auditor`, `frontend-quality`, `design-system-manager`). Il évite de répéter les mêmes règles dans chacune. Le mettre à jour ici, une seule fois, quand l'application évolue.

Chemin de ce fichier : `.claude/skills/ux-auditor/references/contexte-urbyn.md`. Les trois autres référentiels sont dans le même dossier : `.claude/skills/ux-auditor/references/format-anomalie.md`, `.claude/skills/ux-auditor/references/bareme-priorisation.md`, `.claude/skills/ux-auditor/references/perimetre-lots.md`.

## 0. Phase du projet : plateforme en développement

**Urbyn est une plateforme en cours de développement. Elle n'est pas en phase de recette de production.** Les Skills adoptent une logique d'**amélioration continue** :

- repérer les anomalies existantes **et** les bonnes pratiques à intégrer dès maintenant ;
- **distinguer les défauts réels des fonctionnalités non encore développées** ;
- anticiper les problèmes dans les nouveaux développements ;
- éviter la création de dette technique ;
- privilégier des recommandations concrètes, applicables immédiatement ;
- **ne pas imposer prématurément** des exigences de finition propres à une application en production.

### 0.1 Règle fondamentale : une fonctionnalité non développée n'est pas une anomalie

Sont **non encore développés**, donc **jamais présentés comme des défauts** : une fonction annoncée « bientôt disponible » ; un écran qui simule (paiement simulé, réponse fixe du chat) ; un formulaire signalé « à implémenter » ; une page non routée ou non reliée ; un visuel provisoire ; une entrée que le produit ne propose pas encore.

Ils sont consignés dans la section **« Périmètre non encore développé »** du rapport, **sans gravité, sans priorité, hors note**. Si l'un d'eux est présenté à l'utilisateur comme disponible (risque de méprise), l'écrire en **Question ouverte**, pas en défaut.

Reste un **défaut réel** : une fonction **construite et présentée comme disponible** qui ne fonctionne pas comme prévu, ou qui induit l'utilisateur en erreur.

### 0.2 Vérifier avant de qualifier

Avant de classer un constat « Défaut réel » :
1. La fonction est-elle **terminée** ? (lire le code, la cartographie, les décisions du §4.)
2. Le **comportement attendu** est-il connu ? Sinon : Question ouverte « vérifier le comportement attendu », pas un défaut.
3. Le constat est-il **reproduit** (🌐 ou 🖱️) ? Un constat 📄 seul ou ⛔ reste Question ouverte ou Anticipation.

**Aucun constat ne devient « Défaut réel » automatiquement**, même s'il figure dans la cartographie §7. Tant qu'une réserve n'est pas levée, il garde le type **Question ouverte**.

### 0.3 Cinq statuts de maturité

`Défaut réel` · `Non encore développé` · `Anticipation` · `Bonne pratique à intégrer` · `À prévoir avant production`. Définitions, effets sur la priorité et sur la note : `.claude/skills/ux-auditor/references/format-anomalie.md` §1 bis et `.claude/skills/ux-auditor/references/bareme-priorisation.md`.

### 0.4 Modes de fonctionnement

1. **Revue de changement : mode principal.** À chaque développement (diff, branche, liste de fichiers), évaluer ce qui change, **anticiper** les problèmes et **empêcher la dette** avant qu'elle n'entre dans le code.
2. **Audit de lot ou de route : ponctuel**, sur demande, pour faire le point sur un périmètre construit.
3. **Audit de production : uniquement sur demande explicite du propriétaire du produit**, formulée dans son message en cours (« audit de production »). Aucune Skill ne le lance d'elle-même ni ne le déduit d'une formule vague (« vérifie tout », « audit complet »). Sans demande explicite : décliner et proposer une revue de changement ou un audit de lot. Une fois demandé, le barème de production s'applique (`.claude/skills/ux-auditor/references/bareme-priorisation.md` §9).

### 0.5 Déclenchement et code source

- **Aucune Skill ne se lance spontanément**, ni à la seule évocation d'un sujet (accessibilité, responsive, design system…). `ux-auditor` ne démarre que sur appel explicite de l'utilisateur. Les cinq spécialistes ne démarrent que sur **appel explicite de l'utilisateur** ou sur **brief de `ux-auditor`**.
- **Les Skills sont en lecture seule sur le code de l'application.** Une correction n'est envisagée qu'**après** le rapport et seulement sur **validation explicite** du propriétaire du produit (point par point ou par lot).

## 1. Référence obligatoire

**Lire en premier : `audit-ux/00-cartographie-urbyn.md`.** C'est la référence fonctionnelle et technique : architecture, inventaire des pages, parcours, composants partagés, zones authentifiées, points de vigilance (§7, numérotés 1 à 22) et lots d'audit (§8).

- Les constats déjà listés au §7 sont **connus** : les citer par leur numéro (`cartographie §7 n°4`), ne pas les redécouvrir comme nouveaux. Leur **statut initial provisoire** est donné au §8 ci-dessous.
- Si la cartographie et le code divergent (l'application a évolué), le **code fait foi** : signaler « cartographie à mettre à jour », ne pas deviner.
- Ne jamais décrire une page, une route ou une fonction qui n'apparaît ni dans la cartographie ni dans le code. Pas de fonctionnalité inventée.

## 2. Le produit, en quelques lignes

- Urbyn (Atelier Urbanize) : site de configuration et de **demande de devis** pour l'habillage urbain (échafaudage, façade, palissade, totem, massif béton, bureau d'études vent) et les solutions d'ombrage (patio). Application monopage React, en français, unités métriques, prix en HT.
- Deux modèles de parcours coexistent : **catalogue** (configurateur → calcul → panier → livraison → chiffrage final) et **demande de devis guidée** (échafaudage, façade, patio : présentation → services → description → … → coordonnées). Voir cartographie §2 et §4.
- Les étapes dépendent d'un état en `sessionStorage` : ouvertes à froid, elles redirigent vers le début du parcours. C'est un comportement voulu, pas une anomalie en soi.
- Les personas et les statistiques d'usage **ne sont pas documentés** : ne pas en inventer. Raisonner sur les **tâches** (« décrire un échafaudage », « placer des pieds », « comparer des formats », « envoyer une demande »). En cas de doute sur le public visé, poser la question au propriétaire du produit.

## 3. Spécificités métier à toujours prendre en compte

1. **Visualisations métier = interface.** Le plan d'échafaudage vu de dessus, le modèle en volume, le placement des pieds et le glisser-déposer d'habillage, l'élévation de façade, le plan et le calibrage de patio sont des écrans à part entière : échelle, cotes, légendes, saisie numérique de secours et comportement tactile font partie de l'audit.
2. **Saisies numériques exigeantes** : mètres, hauteurs, profondeurs, distances ; champs qui valident à la perte de focus (`src/app/components/echafaudage/ChampNombre.tsx`) ; bornes métier (par exemple profondeur 0,5 à 2 m). Les évaluer sur la clarté des bornes et des messages, pas sur leur valeur métier.
3. **Prix et chiffrages** : on évalue leur **présentation** (lisibilité, HT/TTC, mention « non compris », « à définir avec vous »), jamais leur exactitude. Aucune valeur de prix, de coefficient ou de marge ne doit être supposée.
4. **Parcours sans prix** (façade) : ne pas recommander d'afficher des montants.
5. **Contenu juridique** : relecture de forme uniquement, pas de conseil de fond.
6. **Visuels clients réels** : ne pas recommander de publier des images issues de propositions clients sans accord confirmé.
7. **Espaces connectés** (client, fournisseur, administration) : non vus lors de la cartographie. Les auditer **seulement** avec des comptes de test fournis par le propriétaire du produit (voir §5).

## 4. Décisions déjà arbitrées par le propriétaire du produit

Ne pas les contester sans élément nouveau. Si un constat les touche, le classer en **Question ouverte** au lieu de le présenter comme un défaut.

- **Échafaudage** : mode expert unique (pas d'interrupteur, cotes et points toujours affichés) ; pas de façades arrondies ; pas de « Fermer le linéaire » ni d'« Inverser le côté du bâtiment » ; la toile ne descend jamais sous le pied ; plan et volume côte à côte à partir de 1024 px ; informations du modèle 3D réduites (« 13,5 ml » et « 81 m² » seulement) ; pas de détail de surface par travée ; la profondeur se saisit sur sa cote, à la périphérie du plan ; les pieds se placent librement, par étapes obligatoires (profondeur, pieds, habillage) ; textes redondants retirés de la page de description (ne pas recommander de réintroduire des explications qui répètent un libellé).
- **Récapitulatif des coordonnées** : sans élément financier. **Demande d'enseigne temporaire** : ne pas afficher les conditions liées à l'application ou non de la prestation.
- **Façade** : pas de chiffrage tant que le tableur de référence manque ; deux types (rue en châssis bois, mur en profilé aluminium).
- **Totems** : mensualités affichées HT ; page « mode de règlement » avec les deux offres côte à côte (acquisition, mise à disposition 36 mois).
- **Habillage des pieds** : « toile imprimée gainée » et « châssis bois » ; non chiffré, annoncé « à définir avec vous ».

## 5. Interdictions communes (toutes les Skills)

| Règle | Détail |
|---|---|
| **Aucune modification du code source sans validation explicite** | Pas d'`Edit` ni de `Write` dans `src/`, `public/`, `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json`, `vercel.json`, `.env*`, ni dans le dépôt `CRM_URBYN`. Même après un rapport, une correction exige l'accord explicite du propriétaire du produit. |
| **Écriture de rapports sous confirmation** | Aucune Skill n'a d'autorisation préalable d'écriture : la création ou la modification d'un rapport demande une **confirmation à chaque fois**. N'écrire que sous `audit-ux/rapports/`. **Ne jamais contourner** cette confirmation par le shell (`echo >`, `tee`, `cp`, `sed -i`, script). Un rapport existant n'est pas écrasé : proposer un nouveau fichier (`-v2`). |
| **Aucune donnée envoyée** | La base est **partagée** : ne jamais soumettre un formulaire d'envoi (demandes, contact, inscription, import, paiement), ne jamais créer de compte ni de commande réels. Naviguer, lire, mesurer. |
| **Aucun mot de passe saisi** | Pour auditer un espace connecté, demander au propriétaire du produit de se connecter lui-même dans la session de test. |
| **Pas de nouvelle dépendance** | Aucun `npm install`, aucun paquet (axe-core, Storybook, ESLint, Vitest, etc.) sans validation explicite. Proposer, ne pas installer. |
| **Serveurs** | Ne pas démarrer, arrêter ni relancer un serveur sans accord. Le site tourne sur `5180` (ou `5181`) ; l'API du projet sur `8001`. Ne jamais toucher à l'API du port `8000` (autre session). |
| **Git** | Pas de commit, de push ni de modification de la configuration Git, sauf demande explicite du propriétaire du produit. |
| **Pas d'invention** | Aucune fonctionnalité, valeur, donnée d'entreprise, URL client ou règle légale inventée. Un fait non vérifié est marqué ⛔ ou « à confirmer ». |
| **Pas de refonte injustifiée** | Toute recommandation structurante doit nommer le problème qu'elle résout, la preuve, et l'option la plus simple qui suffit. |
| **Simplicité d'abord** | Entre deux recommandations équivalentes, choisir celle qui raccourcit le parcours ou retire un élément plutôt que d'en ajouter. |
| **Pas de lancement spontané** | Voir §0.5. Pas d'audit de production sans demande explicite (§0.4). |

## 6. Outillage réel du projet (état au 9 décembre 2026)

| Outil | État |
|---|---|
| Playwright `@playwright/test` 1.65.2 + Chromium | **Installé.** Configuration `playwright.audit.config.ts` (profils `desktop` 1440×900, `tablette` 820×1180, `mobile` 390×844 ; locale `fr-FR`) ; script `npm run audit:ux` ; sorties dans `audit-ux/sorties/` (ignoré par Git) ; URL ciblée via `URBYN_URL` (défaut `http://localhost:5180`) |
| MCP Playwright (navigateur piloté) | Disponible (outils `mcp__plugin_playwright_playwright__*`). **Il n'écrit que dans le dossier du projet**, et crée `.playwright-mcp/` (ignoré par Git) |
| Navigateur intégré à l'application Claude | Disponible (outils `mcp__Claude_Browser__*`), utile pour un coup d'œil rapide |
| TypeScript | `npx tsc --noEmit -p .` ; référence au 9 décembre 2026 : **0 erreur** |
| Build | `npm run build` (Vite + prérendu) ; écrit dans `dist/` (ignoré par Git) |
| **Absents** | Storybook, ESLint, Prettier, Vitest/Jest, Testing Library, axe-core. Toute introduction est une **nouvelle dépendance à faire valider** |
| Lecteurs d'écran, appareils réels, Safari iOS | **Non pilotables** : tout constat qui en dépend est marqué ⛔ |

## 7. Emplacement des livrables

```
audit-ux/rapports/
  lot-01-socle/                       # audit de lot (lot-01 à lot-08 : voir .claude/skills/ux-auditor/references/perimetre-lots.md)
  lot-03-devis-guides/
  revues/<AAAA-MM-JJ>-<sujet>/        # revue de changement (mode principal)
  hors-lot/<AAAA-MM-JJ>-<sujet>/      # route isolée, ou Skill spécialiste lancée seule
  synthese-<AAAA-MM-JJ>.md            # synthèse globale (audit de plusieurs lots)
audit-ux/sorties/                     # captures, traces, rapports Playwright (ignoré par Git)
```

Dans chaque dossier de rapport, un fichier **par Skill mobilisée** : `ux-auditor.md` (synthèse ou avis), `ui-design-expert.md`, `responsive-auditor.md`, `accessibility-auditor.md`, `frontend-quality.md`, `design-system-manager.md`. Les Skills désignent ce dossier par `<dossier>` : `lot-NN-<nom>`, `revues/<AAAA-MM-JJ>-<sujet>` ou `hors-lot/<AAAA-MM-JJ>-<sujet>`.

- Une Skill spécialiste lancée **seule** écrit dans `audit-ux/rapports/hors-lot/<AAAA-MM-JJ>-<sujet>/` et ne produit ni note de lot ni backlog global.
- Les captures et sorties volumineuses vont dans `audit-ux/sorties/` ; les rapports Markdown dans `audit-ux/rapports/`.
- Les scripts d'essai jetables vont dans le dossier temporaire de la session (jamais dans `src/`). Un test Playwright durable peut être ajouté dans `audit-ux/` **après annonce** au propriétaire du produit.
- Créer ou modifier un rapport est la **seule** écriture autorisée pendant un audit, et chaque écriture demande une confirmation (§5).

## 8. Statut initial des constats de la cartographie §7 (provisoire)

Classement de départ des 22 constats. **Il n'est pas une conclusion** : chaque ligne doit être **vérifiée** lors de la première revue qui la concerne (§0.2). Tant qu'une réserve n'est pas levée, le constat reste une **Question ouverte**.

| n° | Statut initial proposé | Réserve à lever avant de conclure |
|---|---|---|
| 1 | Défaut réel (provisoire) | **Vérifier le comportement attendu** des produits Gabion et LIZ : si leur parcours n'est pas encore défini, c'est un « Non encore développé » |
| 2 | Défaut réel (provisoire) | **Vérifier le comportement attendu** du panneau de chantier (même question) |
| 3 | Défaut réel (provisoire) | Reproduire ; le calculateur de totems non branché peut relever du « Non encore développé » |
| 4 | Défaut réel | Cause code établie (priorité d'opérateurs) ; reproduire avant de classer |
| 5 | Non encore développé | Paiement simulé volontairement |
| 6 | Non encore développé | Si l'interface laisse croire que le message est transmis : Question ouverte |
| 7 | Non encore développé | Produits annoncés « bientôt disponibles » |
| 8 | Non encore développé | Entrée orpheline de la branche « bientôt disponible » |
| 9 | À prévoir avant production | Page 404 |
| 10 | **Question ouverte : incohérence de données à arbitrer** | Deux numéros et deux adresses : le propriétaire du produit décide des coordonnées de référence. Ni défaut, ni exigence de production avant sa décision |
| 11 | À prévoir avant production | Consentement : relecture de forme seulement, pas de conseil juridique |
| 12 | Défaut réel (provisoire) | Reproduire ; vérifier si l'erreur brute n'apparaît qu'en contexte de développement. Page dans le lot L4 ; la cartographie la cite au lot L7 |
| 13 | À prévoir avant production | Page `/sitemap` technique |
| 14 | À prévoir avant production | Pied de page |
| 15 | **À distinguer, image par image** | **Images provisoires** (visuels de substitution) : Non encore développé. **Images destinées à la commercialisation** : À prévoir avant production, avec droits d'usage à confirmer. Chaque image est classée après confirmation du propriétaire |
| 16 | Défaut réel (provisoire) | Page par page : une page sans titre peut être inachevée (Non encore développé) |
| 17 | À prévoir avant production | Titres d'onglet |
| 18 | À prévoir avant production | Contrôler le HTML prérendu de production |
| 19 | À prévoir avant production | `robots.txt` |
| 20 | À prévoir avant production | Plan du site et `sitemap.xml` |
| 21 | **À vérifier : impact réel** | Ne devient un défaut que si un impact réel est démontré sur l'affichage, le comportement ou les technologies d'assistance. Sinon : Bonne pratique à intégrer, ou sans suite |
| 22 | Non encore développé | Bandeau présent **uniquement en développement** (`import.meta.env.DEV`) |

## 9. Index des chemins cités

Les composants sont dans des sous-dossiers : toujours citer le **chemin complet**.

| Élément | Chemin |
|---|---|
| Tokens et styles | `src/styles/theme.css`, `src/styles/fonts.css`, `src/styles/tailwind.css`, `src/styles/index.css` (point d'entrée), `src/styles/globals.css` (vide) |
| Composants shadcn/ui | `src/app/components/ui/` (48 fichiers) |
| En-tête, pied, panier latéral, chat | `src/app/components/Header.tsx`, `Footer.tsx`, `CartSidebar.tsx`, `ChatWidget.tsx` (même dossier) |
| Bandeaux de progression | `src/app/components/ProgressSteps.tsx`, `src/app/components/ProgressBar.tsx` |
| SEO, paiement simulé | `src/app/components/SEOMeta.tsx`, `src/app/components/StripeCheckout.tsx` |
| Coordonnées | `src/app/components/ChampsCoordonnees.tsx` |
| Authentification | `src/app/components/auth/AuthModal.tsx`, `OtpInput.tsx`, `ApiBootstrap.tsx` |
| Échafaudage | `src/app/components/echafaudage/CarteRadio.tsx`, `ChampNombre.tsx`, `EncartOptions.tsx`, `OptionCase.tsx` |
| Ombrage | `src/app/components/ombrage/CarteChoix.tsx`, `SectionDepliable.tsx` |
| Façade | `src/app/components/facade/ChampMesure.tsx` |
| Image de secours | `src/app/components/figma/ImageWithFallback.tsx` |
| Racine applicative | `src/app/App.tsx`, `src/app/routes.tsx` |
| État partagé | `src/app/context/AuthContext.tsx`, `src/app/context/CartContext.tsx` |
