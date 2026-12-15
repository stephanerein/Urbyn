# Barème, notation et priorisation

Appliqué par `ux-auditor`. Les Skills spécialistes **proposent** ; `ux-auditor` valide ou corrige lors de la consolidation. Chemin : `.claude/skills/ux-auditor/references/bareme-priorisation.md`.

**Phase du projet : développement.** Ce barème est calibré pour une plateforme en développement (`.claude/skills/ux-auditor/references/contexte-urbyn.md` §0). Le barème de production (§9) n'est actif que sur demande explicite du propriétaire du produit.

## 1. Gravité (Défaut réel uniquement)

La gravité ne s'applique **qu'au statut « Défaut réel »** (voir `.claude/skills/ux-auditor/references/format-anomalie.md` §1 bis). Les autres statuts n'ont pas de gravité.

| Niveau | Nom | Définition | Exemple Urbyn |
|---|---|---|---|
| **S0** | Bloquant | L'utilisateur ne peut pas accomplir la tâche, perd des données saisies, ou arrive dans une impasse **sur une fonction construite** | Un parcours construit mène à un écran d'erreur sans issue |
| **S1** | Majeur | La tâche reste possible mais très dégradée pour une partie des utilisateurs ; non-conformité WCAG A ou AA sur une fonction construite qui exclut une catégorie d'usagers | Glisser-déposer des pieds sans alternative clavier ni saisie |
| **S2** | Modéré | Gêne réelle, contournement évident ; incohérence visible | Libellé différent pour la même action d'une étape à l'autre |
| **S3** | Mineur | Écart cosmétique ou de finition sans effet sur la tâche | Espacement différent entre deux cartes similaires |

Règles :
- Un constat **⛔ non vérifié** ne dépasse pas S2 et reste, tant qu'il n'est pas confirmé, une Question ouverte.
- Une anomalie qui touche le **tunnel de demande de devis** (envoi, coordonnées, chiffrage) monte d'un cran si elle bloque ou ambiguïse l'envoi.
- Une anomalie qui touche une **décision produit arbitrée** n'est pas notée : elle devient une Question ouverte.
- Une fonction **non développée** n'a **ni gravité ni priorité**.

## 2. Portée

| Portée | Définition | Coefficient |
|---|---|---|
| Globale | Socle ou composant partagé (en-tête, panier latéral, fenêtre d'authentification, bandeau de progression) | ×3 |
| Famille de parcours | Un parcours entier (échafaudage, totems, etc.) | ×2 |
| Page unique | Une seule page ou un seul écran | ×1 |

## 3. Priorité de traitement (P0 à P3)

Définitions pour la phase de développement :

| Priorité | Sens |
|---|---|
| **P0** | **Bloque la poursuite du développement du parcours concerné, ou fausse un parcours construit** (impasse, perte de saisie, résultat trompeur). À traiter avant d'étendre ce parcours |
| **P1** | À traiter dans le prochain cycle de développement du parcours |
| **P2** | À planifier, ou à grouper avec un chantier voisin |
| **P3** | À traiter seulement avec un chantier voisin ; ne pas traiter seul |

### 3.1 Défaut réel : gravité × portée

Priorité = gravité, relevée d'un cran si la portée est **Globale**, abaissée d'un cran si l'effort est **L** et la gravité **S3**.

| Gravité | Page unique | Famille de parcours | Globale |
|---|---|---|---|
| S0 | P0 | P0 | P0 |
| S1 | P1 | P1 | P0 |
| S2 | P2 | P2 | P1 |
| S3 | P3 | P3 | P2 |

### 3.2 Autres statuts

| Statut | Priorité | Note |
|---|---|---|
| Non encore développé | **aucune** | Listé dans « Périmètre non encore développé » |
| Anticipation | **P1 à P3** (jamais P0) | P1 si le risque toucherait un parcours en cours de développement et serait coûteux à rattraper |
| Bonne pratique à intégrer | **P2 à P3** | À appliquer au prochain développement du fichier concerné |
| À prévoir avant production | **plafonnée à P2** | À regrouper dans une liste de bascule vers la production |

À priorité égale, trier par **effort croissant** (rapide à corriger d'abord), puis par nombre de routes touchées.

## 4. Effort

XS (< 1 h, libellé ou classe) · S (≤ 0,5 jour) · M (≤ 2 jours) · L (> 2 jours ou transverse). L'effort est une **estimation** : le dire, ne pas la présenter comme un engagement.

## 5. Notation d'un lot (0 à 100) : un repère, pas un verdict

En développement, la note est un **indicateur de progression** : elle sert à comparer deux revues ou deux lots dans le temps. **Aucun seuil de réussite n'est imposé.**

Chaque critère est noté de **0 à 4** : 0 absent ou bloquant · 1 insuffisant · 2 partiel · 3 satisfaisant · 4 exemplaire. La note se justifie par **au moins deux faits** cités (anomalies de statut Défaut réel ou « À préserver »).

| # | Critère (cartographie §8.3) | Poids | Skill principale |
|---|---|---|---|
| 1 | Clarté du parcours et de l'étape courante | 20 | ux-auditor |
| 2 | Lisibilité et hiérarchie | 10 | ui-design-expert |
| 3 | Formulaires | 15 | ux-auditor + accessibility-auditor |
| 4 | États (vide, chargement, erreur, succès, API indisponible) | 10 | ux-auditor |
| 5 | Responsive | 15 | responsive-auditor |
| 6 | Accessibilité de base | 15 | accessibility-auditor |
| 7 | Cohérence visuelle | 10 | ui-design-expert + design-system-manager |
| 8 | Cohérence de contenu | 5 | ux-auditor |

**Score du lot** = Σ (poids × note ÷ 4). Exemple : toutes notes à 3 → 75/100.

- **Seuls les Défauts réels et les points « À préserver » entrent dans la note.** Les statuts Non encore développé, Anticipation, Bonne pratique à intégrer et À prévoir avant production **n'en font pas partie**.
- Le score ne porte que sur le **périmètre construit**. Un critère qui repose sur une fonction non développée, ou non évalué (⛔), est **exclu** : les poids restants sont renormalisés à 100 et le score est suffixé « (périmètre construit ; critères exclus : n°X) ».
- Ne jamais afficher le score sans la liste des faits qui le fondent.
- La qualité du code (`frontend-quality`) et la gouvernance du design system (`design-system-manager`) **ne sont pas notées** ici : elles alimentent un tableau de santé séparé.

## 6. Niveaux de confiance

Chaque lot reçoit un indice de couverture : `routes vues à l'écran / routes construites du lot`, et la liste des routes ⛔. Un score avec couverture < 70 % porte la mention « couverture partielle ».

## 7. Propriété des constats et collaboration entre Skills

Un constat a **un seul propriétaire** ; les autres Skills le référencent par son ID.

| Sujet | Propriétaire | Les autres… |
|---|---|---|
| Parcours, libellés, états, retours, messages d'erreur, contenu | `ux-auditor` | citent l'ID |
| Hiérarchie, typographie, couleurs, espacements, patterns visuels | `ui-design-expert` | `design-system-manager` traite la cause (token ou composant manquant) |
| Débordements, cibles tactiles, comportement par taille d'écran, gestes | `responsive-auditor` | `accessibility-auditor` qualifie le critère WCAG (1.4.10, 2.5.8) |
| Contrastes, clavier, focus, étiquettes, lecteurs d'écran, WCAG | `accessibility-auditor` | `ui-design-expert` commente l'effet esthétique d'une correction |
| Cause dans le code (composant monolithique, classe littérale, type `any`, effet fragile) | `frontend-quality` | `design-system-manager` si la cause est un doublon de composant |
| Tokens, doublons de composants, gouvernance, documentation | `design-system-manager` | `frontend-quality` s'il faut un changement de code |

**Modalités de collaboration** (les mêmes pour les six Skills) :
1. **Aucune Skill spécialiste n'en appelle une autre.** Seule `ux-auditor` orchestre.
2. `ux-auditor` donne à chaque spécialiste un **brief** (périmètre, routes, profils, question, hors-compétence).
3. Une spécialiste qui rencontre un sujet hors compétence l'écrit dans le bloc **« À transmettre »** de son rapport (`.claude/skills/ux-auditor/references/format-anomalie.md` §7), sans le traiter.
4. `ux-auditor` consolide : il relance le destinataire avec la question si besoin (second tour, sur demande), dédoublonne, et relie les constats de même cause par leur **ID**.
5. Lancée **seule**, une spécialiste n'a pas d'orchestrateur : elle laisse ses « À transmettre » à l'utilisateur, qui décide de la suite.

## 8. Arbitrage des conflits entre recommandations

Ordre de priorité : **1.** accessibilité (WCAG 2.2 AA) → **2.** utilisabilité sur mobile et tactile → **3.** simplicité du parcours → **4.** cohérence visuelle → **5.** esthétique. Une exception n'est possible que par **décision écrite du propriétaire du produit** ; elle est alors consignée en Question ouverte résolue.

## 9. Barème de production (inactif par défaut)

**N'est utilisé que si le propriétaire du produit demande explicitement un « audit de production »** (`.claude/skills/ux-auditor/references/contexte-urbyn.md` §0.4). Dans ce cas seulement :
- les constats « À prévoir avant production » reçoivent une **gravité S0 à S3** selon les définitions du §1, entrent dans la note, et peuvent atteindre P0 ;
- P0 signifie alors « à traiter avant toute mise en ligne » ;
- les fonctions « Non encore développé » **encore visibles de l'utilisateur** sont listées comme **points de bascule à arbitrer** (retirer, masquer ou terminer), sans note ;
- l'audit couvre l'ensemble des lots L1 à L7 (L8 sous réserve de comptes de test), et la performance et le SEO détaillé, hors périmètre en développement, doivent être explicitement ajoutés par le propriétaire du produit.
