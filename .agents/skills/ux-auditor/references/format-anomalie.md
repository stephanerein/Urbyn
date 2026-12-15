# Format commun des constats (toutes les Skills)

Un seul format, pour que `ux-auditor` puisse dédoublonner, noter et prioriser sans reformater. Chemin : `.claude/skills/ux-auditor/references/format-anomalie.md`. Principes de phase du projet : `.claude/skills/ux-auditor/references/contexte-urbyn.md` §0.

## 1. Trois types, jamais mélangés

| Type | Définition | Exige |
|---|---|---|
| **Anomalie constatée** | Un fait observé : ce que l'on voit, mesure ou lit dans le code, qui s'écarte d'un critère explicite | Une **preuve** reproductible et un **statut** (§1 bis) |
| **Recommandation** | Une action proposée pour traiter une ou plusieurs anomalies, ou pour intégrer une bonne pratique | Les ID traités, la justification, l'option la plus simple, un **premier pas applicable immédiatement** |
| **Question ouverte** | Un point à arbitrer ou à confirmer (décision produit, donnée manquante, comportement attendu inconnu, ⛔, réserve non levée) | La question précise et qui peut y répondre |

**Règle d'or : le constat ne contient ni jugement ni solution.** « Le bouton mesure 28 × 28 px » est un constat ; « il est trop petit, agrandissez-le » mélange constat et recommandation. Le second se place dans un bloc `Recommandation` séparé.

**Un constat dont la réserve n'est pas levée** (comportement attendu inconnu, impact non démontré, non reproduit) **est une Question ouverte**, pas une Anomalie constatée.

## 1 bis. Cinq statuts de maturité

Chaque constat porte **un** statut. Il décide s'il reçoit une gravité, une priorité, et s'il compte dans la note (`.claude/skills/ux-auditor/references/bareme-priorisation.md`).

| Statut | Définition | Gravité | Priorité | Dans la note |
|---|---|---|---|---|
| **Défaut réel** | Fonction **construite et présentée comme disponible** qui s'écarte d'un critère, vérifié et reproduit | S0 à S3 | P0 à P3 | Oui |
| **Non encore développé** | Fonction absente, annoncée « bientôt », simulée, non routée ou provisoire. **Ce n'est pas une anomalie** | Aucune | Aucune | Non (critère exclu) |
| **Anticipation** | Risque ou dette plausible dans un développement en cours ou à venir ; la preuve est dans le code ou le plan, pas dans un écran cassé | Aucune | P1 à P3 | Non |
| **Bonne pratique à intégrer** | Pratique à adopter dès maintenant (token, composant commun, étiquette, nom accessible) pour ne pas créer de dette | Aucune | P2 à P3 | Non |
| **À prévoir avant production** | Exigence de finition propre à une application en production (404, consentement, SEO, titres d'onglet, pages légales, performance) | Aucune en développement | **Plafonnée à P2** | Non |

Règles :
- Un statut **n'est jamais présumé** : un constat de la cartographie §7 garde le statut initial provisoire de `.claude/skills/ux-auditor/references/contexte-urbyn.md` §8 jusqu'à vérification.
- Un constat **Non encore développé** ne s'écrit pas en fiche d'anomalie : il va dans la section « Périmètre non encore développé » du rapport (une ligne : élément, route, preuve, ce qui devra exister avant production).
- Entre **Défaut réel** et **Non encore développé**, le doute se tranche par une **Question ouverte** adressée au propriétaire du produit.

## 2. Fiche d'une anomalie

```markdown
### <ID> — <titre factuel, 80 caractères max>

- **Type** : Anomalie constatée
- **Statut** : Défaut réel | Anticipation | Bonne pratique à intégrer | À prévoir avant production
- **Skill** : <skill propriétaire>
- **Lot / route(s)** : <lot> · `<route>`, `<route>`
- **Profil(s)** : desktop | tablette | mobile
- **Vérifié** : 🌐 | 🖱️ | 📄 | ⛔
- **Preuve** : <capture `audit-ux/sorties/…`, sélecteur CSS, mesure chiffrée, extrait `chemin/fichier.tsx:ligne`>
- **Reproduction** : <étapes numérotées, état de départ (session vierge ?)>
- **Constat** : <ce qui est observé, sans jugement>
- **Critère** : <critère de la grille, ou WCAG x.y.z, ou règle de la cartographie>
- **Impact** : <effet sur la tâche de l'utilisateur ; qui est touché>
- **Gravité** : S0 | S1 | S2 | S3   (Défaut réel uniquement)
- **Portée** : Globale | Famille de parcours | Page unique
- **Connu** : <cartographie §7 n°X | non>
- **Décision produit liée** : <référence à `.claude/skills/ux-auditor/references/contexte-urbyn.md` §4 | aucune>
```

## 3. Fiche d'une recommandation

```markdown
### <ID-R> — <titre>

- **Type** : Recommandation
- **Traite** : <ID des constats>
- **Proposition** : <action concrète, la plus simple qui suffit>
- **Premier pas applicable immédiatement** : <la plus petite action utile, faisable dès maintenant>
- **Dette évitée** : <ce que cela empêche d'accumuler dans les prochains développements>
- **Justification** : <problème résolu, preuve>
- **Alternatives écartées** : <et pourquoi> (obligatoire si la proposition est structurante)
- **Effort** : XS | S | M | L
- **Risque** : <régression possible, parcours touchés>
- **Dépendance** : <nouvelle dépendance ? validation requise : oui/non>
- **Validation requise avant modification du code** : oui (toujours)
- **Vérification après correction** : <comment prouver que c'est réglé>
```

## 4. Fiche d'une question ouverte

```markdown
### <ID-Q> — <question>

- **Type** : Question ouverte
- **Contexte** : <pourquoi on ne peut pas trancher>
- **Qui peut répondre** : <propriétaire du produit | juridique | technique>
- **Impact si non résolue** : <ce qui reste non audité ou non priorisable>
```

## 5. Identifiants

`<SKILL>-<LOT>-<NNN>` avec :
- `SKILL` : `UX` (ux-auditor), `UI` (ui-design-expert), `RESP` (responsive-auditor), `A11Y` (accessibility-auditor), `FQ` (frontend-quality), `DS` (design-system-manager) ;
- `LOT` : `L1` à `L8` (voir `.claude/skills/ux-auditor/references/perimetre-lots.md`), `LX` pour tout ce qui n'est pas un lot : revue de changement, route isolée, Skill lancée seule (dossiers `revues/<AAAA-MM-JJ>-<sujet>/` et `hors-lot/<AAAA-MM-JJ>-<sujet>/`) ;
- `NNN` : numéro à trois chiffres, continu dans la Skill et le dossier de rapport.

Exemples : `RESP-L3-004`, `A11Y-L4-012`, `UX-LX-001`. Une recommandation prend le suffixe `-R` (`UX-L2-001-R`), une question ouverte `-Q`.

## 6. Règles de rédaction

1. Une anomalie = **un** fait, une cause apparente, une preuve. Découper si besoin.
2. Chiffrer quand c'est possible (pixels, ratio de contraste, nombre d'éléments, durée).
3. Dire **comment** on a vérifié (🌐 🖱️ 📄 ⛔) ; un constat ⛔ ne peut pas être un Défaut réel de gravité S0 ou S1 sans confirmation.
4. Citer les fichiers sous la forme `chemin/complet/fichier.tsx:ligne`, jamais le seul nom du composant.
5. Marquer « **Connu** » les constats déjà présents dans la cartographie §7.
6. Pas de formule vague (« à améliorer », « pas très clair ») : nommer l'élément, l'écart et le critère.
7. Les points positifs notables (pratiques à conserver) vont dans une section « À préserver », sans fiche.
8. Un doute n'est jamais présenté comme un fait : le placer en `Question ouverte`.

## 7. Bloc « À transmettre » (collaboration entre Skills)

Une Skill spécialiste **n'appelle pas** une autre Skill. Lorsqu'un constat relève d'une autre compétence, elle l'inscrit en fin de rapport :

```markdown
## À transmettre
| ID source | Destinataire | Question ou information | Pourquoi |
|---|---|---|---|
| RESP-L3-004 | accessibility-auditor | Cible 22 × 22 px : critère 2.5.8 ? | Qualification WCAG |
```

`ux-auditor` lit ces blocs, relance le destinataire avec la question si nécessaire, puis consolide. Voir `.claude/skills/ux-auditor/references/bareme-priorisation.md` §7.
