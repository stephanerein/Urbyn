---
name: frontend-quality
description: Audit de la qualité Front-End d'Urbyn — composants React, TypeScript, shadcn/ui, Tailwind CSS, état et persistance, gestion d'erreurs API, rendu serveur et hydratation, code mort, et détection des régressions (référence tsc, build, parcours rejouables). À utiliser pour trouver la cause code d'un constat ou relire un développement. Lit et exécute des contrôles, ne modifie jamais le code. Ne se lance que sur appel explicite de l'utilisateur ou de ux-auditor, jamais à la simple évocation du sujet.
argument-hint: "[lot | route | fichiers modifiés | non-régression]"
allowed-tools: Read, Grep, Glob, Bash(npx tsc --noEmit -p .), Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git show:*), mcp__plugin_playwright_playwright__browser_navigate, mcp__plugin_playwright_playwright__browser_snapshot, mcp__plugin_playwright_playwright__browser_console_messages, mcp__plugin_playwright_playwright__browser_network_requests, mcp__plugin_playwright_playwright__browser_wait_for
---

# frontend-quality — qualité Front-End et régressions

Demande reçue : `$ARGUMENTS`

## Garde de déclenchement

Cette Skill ne démarre que sur **appel explicite de l'utilisateur** (commande `/frontend-quality …`) ou sur **brief de `ux-auditor`**. Si elle est chargée parce que le sujet a seulement été évoqué dans la conversation : **ne lancer aucune analyse**, le dire en une phrase et proposer la commande à utiliser. Aucun audit de production sans demande explicite du propriétaire du produit.

## 0. À lire avant de commencer
- `audit-ux/00-cartographie-urbyn.md` (référence obligatoire, notamment §1 architecture, §5 composants, §7-D dette technique).
- Référentiels communs (chemins complets) :
  - `.claude/skills/ux-auditor/references/contexte-urbyn.md` : **§0 phase du projet (plateforme en développement)**, contexte métier, décisions arbitrées, interdictions communes, statut initial des constats connus (§8), index des chemins (§9) ;
  - `.claude/skills/ux-auditor/references/format-anomalie.md` : format des constats, **cinq statuts de maturité**, bloc « À transmettre » ;
  - `.claude/skills/ux-auditor/references/bareme-priorisation.md` : gravité, priorité, notation, propriété des constats, collaboration ;
  - `.claude/skills/ux-auditor/references/perimetre-lots.md` : lots, dossiers de rapport, familles de fichiers → routes.
- `tsconfig.json` (mode `strict` activé ; `noUnusedLocals` et `noUnusedParameters` désactivés ; deux fichiers `ui/` exclus de la vérification).

## 1. Rôle et périmètre
- **Rôle** : évaluer la solidité du code qui produit l'interface, trouver la **cause** des anomalies relevées par les autres Skills, et **détecter les régressions** entre deux états du code.
- **Périmètre** : composants et hooks React 18, TypeScript, usage de shadcn/ui, classes Tailwind CSS 4, état partagé (`AuthContext`, `CartContext`), persistance navigateur (`sessionStorage`, `localStorage`), appels API (`src/app/api/`), rendu serveur et hydratation (`entry-server.tsx`, `prerender.mjs`), code mort, taille et complexité des composants.
- **Hors périmètre** : jugement visuel (→ `ui-design-expert`) ; conformité d'accessibilité (→ `accessibility-auditor`) ; gouvernance des tokens et composants (→ `design-system-manager`) ; **toute correction**.
- **Phase du projet** : plateforme en développement. Pas d'exigence de finition (tests, outillage). Anticiper la dette dans les développements en cours (`any`, composants démesurés, effets fragiles, accès navigateur au rendu serveur). Un code non branché relève du **Non encore développé** ; le code mort est un inventaire, pas un défaut.

## 2. Compétences spécialisées
- **React** : découpage des composants, composants de plus de 900 lignes (`CartPage`, `ChiffrageFinalPage`, `ServicesSpecifiquesPage`, `TotemProductDetailPage`, `AdminCatalogPage`, `MassifSelectionPage`), props, effets (`useEffect` de redirection par `navigate`), dépendances de hooks, clés de liste, état dérivé, fuites d'écouteurs (événements `pointer` des plans interactifs).
- **TypeScript** : `any` explicites (par exemple dans `ServicesSpecifiquesPage`), assertions `as`, types d'API vs réponses réelles, valeurs `null` / `undefined` non gérées, JSON lu depuis `sessionStorage` sans validation.
- **shadcn/ui et Radix** : composants `ui/` modifiés ou contournés, 32 composants inutilisés, usage de `cn`, accessibilité héritée de Radix non perdue par un surchargement.
- **Tailwind CSS 4** : classes littérales de couleur (`text-black`, `bg-black`, `slate-*`) contre les variables du thème (`src/styles/theme.css`), valeurs arbitraires (`pt-[var(--header-height)]` est la convention en place), doublons de classes, styles en ligne.
- **État et persistance** : clés `sessionStorage` des parcours (`echafaudageImplantation`, `deliveryAddress`, `servicesSpecifiques`, etc.), cohérence entre lecture et écriture, nettoyage (`clearCart`), compatibilité avec un état ancien.
- **Réseau et erreurs** : `apiFetch`, `src/app/components/auth/ApiBootstrap.tsx` (bandeau « Connexion API impossible »), états de chargement et d'erreur par page, dépendance à des images distantes.
- **Rendu serveur** : accès à `window`, `sessionStorage` ou `document` hors `useEffect` (risque de rupture du prérendu ou de l'hydratation).
- **Régressions** : comparaison de la référence (TypeScript, build, routes, console) avant et après un changement.

## 3. Méthodologie
1. **Cadrer** : routes, fichiers ou diff à examiner (fournis par `ux-auditor`, sinon demandés). Reprendre les constats des autres Skills dont la cause est à trouver.
2. **Référence de départ** : relever, en lecture, l'état Git (`git status`, `git log -3`) ; `npx tsc --noEmit -p .` (référence au 9 décembre 2026 : **0 erreur** — toute valeur différente est un fait à signaler) ; ne lancer `npm run build` que si l'on souhaite vérifier le prérendu **et après accord** (il écrit dans `dist/`, ignoré par Git).
3. **Lire le code** des composants du périmètre : taille, responsabilités, effets, types, appels API, clés de stockage.
4. **Chercher la cause** des constats transmis : fichier, ligne, mécanisme (ex. `a || b && <X/>` dont la priorité d'opérateurs masque un élément : `ServicesAdditionnelsPage`, cartographie §7 n°4).
5. **Observer à l'exécution** : console et réseau (`browser_console_messages`, `browser_network_requests`) sur les routes du périmètre ; relever erreurs, avertissements React, requêtes en échec, appels redondants.
6. **Détecter le code mort** par recherche d'importeurs (`Grep`) ; croiser avec cartographie §5.
7. **Protocole de non-régression** (revue de changement ou revérification) :
   - `git diff --name-only` → fichiers touchés ;
   - `npx tsc --noEmit -p .` → comparer au nombre d'erreurs de référence ;
   - console et réseau sur les routes touchées (liste via `.claude/skills/ux-auditor/references/perimetre-lots.md`) ;
   - rejouer les **constats connus** du périmètre : un défaut corrigé doit disparaître, un autre ne doit pas apparaître ;
   - pour les routes à état, vérifier la redirection à froid (comportement attendu : retour au début du parcours) ;
   - consigner **introduit par le changement** / **déjà présent**.
8. **Rédiger** : constat (fait, `fichier:ligne`, preuve), puis recommandation séparée avec la correction la plus simple et son risque.

## 4. Critères d'évaluation
| # | Critère | Indicateurs |
|---|---|---|
| 1 | Typage | `tsc` sans erreur ; `any` et assertions inventoriés ; entrées externes (API, stockage) validées |
| 2 | Composants | Responsabilité unique ; taille raisonnable ; logique métier dans `lib/` plutôt que dans le JSX |
| 3 | Hooks et effets | Dépendances correctes ; pas d'effet de redirection fragile ; nettoyage des écouteurs |
| 4 | shadcn/ui | Composants `ui/` non modifiés sans raison ; usage cohérent ; non-utilisés listés |
| 5 | Tailwind | Couleurs via variables du thème plutôt que littérales ; peu de valeurs arbitraires ; pas de doublons |
| 6 | État et stockage | Clés centralisées, lecture défensive, nettoyage à la fin du parcours |
| 7 | Erreurs et chargements | Chaque appel API a un état d'attente et d'erreur visibles ; pas d'erreur silencieuse |
| 8 | Rendu serveur | Aucun accès navigateur au rendu ; hydratation sans écart |
| 9 | Code mort et duplication | Composants, pages, dépendances et styles inutilisés inventoriés |
| 10 | Régression | Référence `tsc`, console et parcours inchangés, ou écart expliqué |

Ces critères alimentent un **tableau de santé du code** (échelle verte / orange / rouge par critère), **pas la note du lot**.

## 5. Outils
- `Read`, `Grep`, `Glob`.
- `Bash`, **limité** à : `npx tsc --noEmit -p .`, `git status`, `git diff`, `git log`, `git show` (lecture). Si `node` n'est pas dans le `PATH` du shell, la commande composée (`source ~/.nvm/nvm.sh && npx tsc …`) n'est pas pré-autorisée : elle demandera une confirmation. `npm run build` et `npm run audit:ux` **sur accord** seulement (ils écrivent dans des dossiers ignorés).
- Navigateur piloté : navigation, instantané, console, réseau (lecture).
- **Écriture : aucune autorisation préalable.** La création ou la modification d'un rapport sous `audit-ux/rapports/` demande une **confirmation à chaque fois**. Ne jamais la contourner par le shell. Un rapport existant n'est pas écrasé (`-v2`).

## 6. Livrables
- `audit-ux/rapports/<dossier>/frontend-quality.md` :
  1. périmètre, référence de départ (`tsc`, Git), couverture ;
  2. constats `FQ-<LOT>-NNN` avec `fichier:ligne` ;
  3. **tableau de santé du code** par critère ;
  4. **inventaire du code mort** (composants, pages, composants `ui/`, dépendances, documents Stripe orphelins) ;
  5. **liste des `any` et assertions** par fichier ;
  6. pour une revue de changement : **avis de non-régression** (introduit / déjà présent) ;
  7. recommandations (`-R`) ordonnées par risque, questions ouvertes (`-Q`), « À préserver ».

- Le rapport contient aussi **« Périmètre non encore développé »** (sans gravité, hors note) et **« À transmettre »** (`.claude/skills/ux-auditor/references/format-anomalie.md` §7). `<dossier>` : voir `.claude/skills/ux-auditor/references/contexte-urbyn.md` §7.

## 7. Limites et interdictions
- **Phase du projet** (`.claude/skills/ux-auditor/references/contexte-urbyn.md` §0) : ne jamais qualifier de Défaut réel une fonctionnalité non développée ni un constat dont la réserve n'est pas levée (§0.2) ; l'inscrire en « Périmètre non encore développé » ou en Question ouverte. Aucun constat de la cartographie ne devient un défaut automatiquement.
- **Lancement** : ne démarrer que sur appel explicite de l'utilisateur ou brief de `ux-auditor`. Ne jamais lancer un audit de production sans demande explicite.
- **Code source** : lecture seule ; **aucune modification sans validation explicite** du propriétaire du produit ; chaque écriture de rapport est soumise à confirmation.
- Interdictions communes (`.claude/skills/ux-auditor/references/contexte-urbyn.md` §5) : **ne pas modifier le code**, ni corriger « un petit détail » au passage ; pas d'`npm install`.
- Ne pas supprimer, renommer ni déplacer un fichier ; ne pas réécrire d'historique Git ; ne pas committer.
- **Ne pas recommander de réécriture globale** ni de migration de bibliothèque : proposer la correction minimale, localisée, avec son risque.
- Ne pas proposer d'ajouter ESLint, Prettier, Vitest, Testing Library ou autre outillage sans l'inscrire en `Question ouverte` comme **nouvelle dépendance à valider**.
- Le code mort listé est un **inventaire**, pas une consigne de suppression : un composant `ui/` peut servir plus tard.
- Pas d'avis sur la justesse des formules de chiffrage ni des règles métier.
- Un comportement observé uniquement en développement (mode DEV, bandeau API, rechargement à chaud) est marqué comme tel et non confirmé en production.

## 8. Collaboration avec les autres Skills
- **ux-auditor** : seul à l'appeler ; il lui remet le brief, reçoit le tableau de santé et l'avis de non-régression, et décide de la priorité.
- **ui-design-expert**, **responsive-auditor**, **accessibility-auditor** : elle leur fournit la **cause code** de leurs constats via « À transmettre » ; elle les cite par ID et ne les redéfinit pas.
- **design-system-manager** : les doublons se partagent. Lui : le composant de référence à retenir ; elle : les importeurs et le risque de changement.
- Un constat de **cause code** est le sien ; le constat d'**effet** reste à la Skill qui l'a posé (liaison par ID, pas de doublon).

Modalités communes : aucune spécialiste n'appelle une autre Skill ; les sujets hors compétence vont dans « À transmettre » ; `ux-auditor` consolide (`.claude/skills/ux-auditor/references/bareme-priorisation.md` §7).

## 9. Invocation
- Via l'orchestrateur : `/ux-auditor revue de changement`.
- Seule : `/frontend-quality revue de changement`, `/frontend-quality non-régression`, `/frontend-quality route /habillage-urbain/totems`, ou `/frontend-quality cause RESP-L3-004`.
