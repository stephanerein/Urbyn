# Lots d'audit Urbyn

Issus de `audit-ux/00-cartographie-urbyn.md` §8. Chemin de ce fichier : `.claude/skills/ux-auditor/references/perimetre-lots.md`. **Mettre à jour ce fichier quand le périmètre change.**

Légende des Skills : `UX` ux-auditor · `UI` ui-design-expert · `RESP` responsive-auditor · `A11Y` accessibility-auditor · `FQ` frontend-quality · `DS` design-system-manager. **P** = Skill principale du lot, **S** = secondaire.

**Phase du projet : développement.** Un lot est audité sur son **périmètre construit** ; ce qui n'est pas encore développé est listé à part, sans note (`.claude/skills/ux-auditor/references/contexte-urbyn.md` §0).

## 1. Lots et dossiers de rapport

| Lot | Dossier de rapport | Contenu | UX | UI | RESP | A11Y | FQ | DS |
|---|---|---|---|---|---|---|---|---|
| **L1 — Socle** | `lot-01-socle` | `Header` (desktop et menu replié sous 1024 px), `Footer`, `AuthModal`, `CartSidebar`, `ChatWidget`, `ProgressSteps`, `ApiBootstrap`, états vides (panier, 404, API indisponible) | P | S | P | P | S | P |
| **L2 — Entrée et configurateur** | `lot-02-entree-configurateur` | `/`, `/habillage-urbain`, `/solutions-ombrage`, `/configurateur` et ses trois sous-pages, `/realisations` et fiches | P | P | S | S | S | S |
| **L3 — Demandes de devis guidées** | `lot-03-devis-guides` | Échafaudage (8 étapes), façade (6), patio (6) ; plans, 3D, pieds, élévation, calibrage, dépôt de fichiers, coordonnées | P | P | P | P | P | S |
| **L4 — Totems** | `lot-04-totems` | Modèles, familles, formats, comparaison, fiche produit, location, Sign-IZ, conformité vent, mode de règlement | P | S | S | S | S | S |
| **L5 — Palissades, massifs béton, BET** | `lot-05-palissades-massifs-bet` | Calculateurs et résultats | P | S | P | S | S | — |
| **L6 — Tunnel de commande** | `lot-06-tunnel-commande` | `/panier`, `/livraison`, `/chiffrage-final`, connexion au moment de l'envoi, confirmation, `/paiement` | P | S | S | P | P | — |
| **L7 — Contenu et conformité** | `lot-07-contenu-conformite` | `/contact`, `/a-propos`, pages légales, `/cookies`, `/plan-du-site`, `/sitemap` | P | S | S | S | S | — |
| **L8 — Espaces connectés** | `lot-08-espaces-connectes` | Client (`/compte/*`), fournisseur (`/fournisseur/*`), administration (`/admin/*`) | P | S | S | P | S | S |

**Lot L8** : à ne lancer qu'avec des comptes de test fournis et saisis par le propriétaire du produit. Sans eux, le lot reste **⛔ non audité** et son score n'est pas calculé.

## 2. Constats de la cartographie §7 rattachés aux lots

Deux colonnes, pour ne pas confondre ce que la cartographie dit et ce qui en est déduit. Les **statuts initiaux provisoires** de chaque numéro sont dans `.claude/skills/ux-auditor/references/contexte-urbyn.md` §8 : un numéro cité ici est **connu**, pas encore un défaut.

| Lot | Cités par la cartographie §8.2 | Rattachement complémentaire (déduit du texte du §7, à confirmer) |
|---|---|---|
| L1 | aucun | 6 (chat), 9 (404), 14 (pied de page), 21, 22 |
| L2 | **1, 2, 4, 7, 8** | 15 (cartes à visuel de substitution) |
| L3 | aucun | aucun |
| L4 | **1, 3** | 12 (page `TotemComplianceResultsPage`), 16 (conformité, gabion, LIZ, comparer) |
| L5 | aucun | 15 (carte BET), 16 (bureau d'études, palissades) |
| L6 | **5** | 16 (panier vide) |
| L7 | **6, 9, 10, 11, 12, 13, 14** (cartographie : « 6, 9–14 ») | 19, 20 |
| L8 | aucun (non vu) | aucun |
| Transversaux (toutes routes) | non listés par §8.2 | 17 (titres d'onglet), 18 (balises dupliquées) |

Note : le n°12 est cité au lot L7 par la cartographie ; la page concernée relève du lot L4. Les numéros 6, 9 et 14 apparaissent aussi au lot L1 comme éléments du socle.

## 3. Profils d'écran par défaut

`desktop` 1440×900 · `tablette` 820×1180 · `mobile` 390×844 (cartographie §8.5, point 4). Pour la bascule de l'en-tête, ajouter au besoin 1023 px et 1024 px (seuil `lg`).

## 4. Modes d'utilisation

- **Revue de changement : mode principal.** À partir d'un diff, d'une branche ou d'une liste de fichiers : déduire les routes touchées (§5) et n'invoquer que les Skills concernées. Dossier : `audit-ux/rapports/revues/<AAAA-MM-JJ>-<sujet>/`.
- **Audit de lot** : ponctuel, sur demande. Dossier : `audit-ux/rapports/lot-NN-<nom>/`.
- **Audit d'une route isolée** : un seul périmètre `LX`, Skills choisies selon la question. Dossier : `audit-ux/rapports/hors-lot/<AAAA-MM-JJ>-<sujet>/`.
- **Revérification** : rejouer uniquement les constats listés après une correction ; le rapport précédent n'est pas écrasé (`-v2`).
- **Audit de production : uniquement sur demande explicite du propriétaire du produit** (`.claude/skills/ux-auditor/references/contexte-urbyn.md` §0.4 ; barème : `.claude/skills/ux-auditor/references/bareme-priorisation.md` §9).

## 5. Familles de fichiers → routes (aide à la revue de changement)

| Fichiers modifiés | Routes à revoir |
|---|---|
| `src/app/components/Header.tsx`, `Footer.tsx`, `CartSidebar.tsx`, `ChatWidget.tsx` (même dossier), `src/app/App.tsx`, `src/app/components/auth/*` | **Toutes** (lot L1) |
| `src/styles/*`, `src/app/components/ui/*` | **Toutes** les routes qui importent le composant ou la variable (chercher les importeurs) |
| `src/app/pages/echafaudage/*`, `src/app/components/echafaudage/*`, `src/app/lib/echafaudage*.ts`, `src/app/lib/useDevisEchafaudage.ts`, `src/app/api/echafaudage.ts` | `/habillage-urbain/echafaudages/*` (lot L3) |
| `src/app/pages/facade/*`, `src/app/components/facade/*`, `src/app/lib/facade.ts`, `src/app/api/facade.ts` | `/habillage-urbain/facades/*` (lot L3) |
| `src/app/pages/ombrage/*`, `src/app/components/ombrage/*`, `src/app/lib/patioOmbrage.ts`, `src/app/lib/usePatioDevis.ts`, `src/app/api/ombrage.ts` | `/solutions-ombrage/patio/*` (lot L3) |
| `src/app/pages/totem/*`, `src/app/pages/Totem*.tsx`, `src/app/lib/totem*.ts`, `src/app/api/totem.ts` | `/habillage-urbain/totems/*` (lot L4) |
| `src/app/pages/CartPage.tsx`, `DeliveryPage.tsx`, `ChiffrageFinalPage.tsx`, `PaymentPage.tsx`, `src/app/context/CartContext.tsx` | Lot L6 + toute page qui ajoute au panier |
| `src/app/pages/supplier/*`, `src/app/pages/admin/*` | Lot L8 (⛔ sans compte de test) |
| `src/app/routes.tsx`, `vercel.json`, `public/robots.txt`, `public/sitemap.xml`, `prerender.mjs` | Redirections et accès : lot L7 + cartographie §2.11 |
