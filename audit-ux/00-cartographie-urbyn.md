# Urbyn — Cartographie technique et fonctionnelle

Phase 1 de l'audit UX/UI · document établi le 9 décembre 2026 · **lecture seule, aucune correction effectuée**.

## 0. Méthode, légende et limites

**Sources utilisées**
- Le code source (`src/`, `vercel.json`, `prerender.mjs`, `public/`, `index.html`).
- Playwright (Chromium 159) sur `http://localhost:5180`, avec l'API locale sur le port 8001. Chaque route a été ouverte dans un contexte vierge, sans connexion, aux trois largeurs : desktop 1440×900, tablette 820×1180, mobile 390×844. Aucun formulaire n'a été soumis.
- Quelques clics de navigation (sans envoi de données) pour confirmer des impasses.

**Légende de la colonne « Vérifié »**

| Marque | Sens |
|---|---|
| 🌐 | Ouvert dans le navigateur (3 profils d'écran) |
| 🖱️ | Parcours cliqué dans le navigateur |
| 📄 | Établi par lecture du code uniquement |
| ⛔ | Impossible à vérifier (voir limites) |

**Limites : ce qui n'a pas pu être vérifié**
1. **Aucun écran connecté n'a été vu.** Pas d'identifiants de test, et je ne saisis aucun mot de passe. Les espaces client (`/compte/*`), fournisseur (`/fournisseur/*`) et administration (`/admin/*`) ne sont connus que par le code et par leurs redirections (⛔ pour leur rendu).
2. **Les étapes dépendantes d'un état de session** (résultats, chiffrages, coordonnées, panier rempli, livraison, chiffrage final) redirigent quand on les ouvre à froid. Leur contenu a été lu dans le code, pas vu à l'écran.
3. **Le serveur de développement ne reflète pas la production.** Le prérendu (`prerender.mjs`), l'en-tête `<head>` final et les redirections 301 de `vercel.json` n'ont pas été testés en production.
4. **Pas de débordement horizontal mesuré nulle part, mais c'est peu probant.** L'application enveloppe son contenu dans `overflow-x-clip` (`App.tsx`), ce qui peut masquer un débordement réel. À revérifier visuellement en phase 2.
5. **Les données de l'API** (familles et produits de totems, catalogue fournisseur) dépendent de la base distante. Seuls les identifiants 475 (Arty), 474 (Caisson Bois location) et 305 (Arty 80) ont été utilisés.
6. **Aucune mesure d'accessibilité, de performance ni de contraste** n'a été faite à ce stade (hors périmètre de la cartographie).

---

## 1. Architecture générale

| Élément | Constat |
|---|---|
| Type | Application web monopage (SPA) avec prérendu statique de 25 routes indexables |
| Framework | React 18.3.1 + TypeScript, Vite 6.3.5 |
| Routage | React Router 7.12.0 (`BrowserRouter`), 102 chemins déclarés dans `src/app/routes.tsx` |
| Interface | Tailwind CSS 4.1.12, 48 composants shadcn/ui (Radix), lucide-react, `motion`, `sonner` (toasts), `recharts`, `jspdf` |
| SEO | `react-helmet-async` (`SEOMeta`), `sitemap.xml` (23 URL), `robots.txt`, `llms.txt`, prérendu via `entry-server.tsx` + `prerender.mjs` |
| État global | `AuthContext` (session), `CartContext` (panier, 862 lignes), `SupplierSessionContext` |
| Persistance côté navigateur | `sessionStorage` pour la session (`urbyn_session`), le panier invité et les configurations de parcours ; `localStorage` pour le cache du panier d'un client connecté et des frais de port |
| API | FastAPI séparée (`CRM_URBYN`). 16 modules dans `src/app/api/`. L'adresse de base est testée au démarrage (`apiBase.ts`, sonde `/health`, variables `VITE_API_URL_WEB` / `VITE_API_URL_LOCAL`) |
| Déploiement | Vercel (`vercel.json` : 25 redirections 301 d'anciennes URL, réécriture de tout le reste vers `index.html`) |
| Volumétrie | 99 fichiers de pages, 67 composants métier, 33 modules `lib/`, 16 modules `api/` |

**Structure de rendu** (`App.tsx`)
- Coque publique : `Header` (fixe) + contenu + `ChatWidget` + `Footer` + `CartSidebar` + toasts.
- Espace partenaire (`/fournisseur*`) : même en-tête, mais ni pied de page ni chat.
- Espace admin (`/admin*`) : coque dédiée, sans en-tête, pied de page ni chat, avec sa propre feuille de style (`Admin.css`).

**Organisation du code**
- `pages/` par famille (echafaudage, facade, ombrage, totem, supplier, admin), plus des pages à la racine.
- Une partie des pages racine est un simple habillage d'un composant volumineux (`Calculator`, `MassifCalculator`, `BETCalculator`, `TotemCalculator` et leurs écrans de résultats).
- Les estimations de l'échafaudage et du patio sont calculées côté serveur (`api/echafaudage.ts`, `api/ombrage.ts`) ; la façade n'a pas de chiffrage.

---

## 2. Inventaire des pages

**Comportement général d'accès** : toutes les pages de l'espace public sont sans connexion. Les étapes de parcours reposent sur un état en `sessionStorage` : sans cet état, elles renvoient vers le début du parcours (colonne « Ouverture à froid »).

### 2.1 Public — pages de contenu

| Route | Page | Contenu et fonctions | Vérifié |
|---|---|---|---|
| `/` | HomePage | Accueil : trois entrées (Habillage urbain, Solutions d'ombrage, Configurateur), prestations de conseil, bouton « Estimez votre projet » | 🌐 |
| `/habillage-urbain` | HabillageUrbainPage | Hub des 5 produits : échafaudage et mur, palissade, totem, massif béton, panneau de chantier | 🌐 |
| `/solutions-ombrage` | SolutionsOmbragePage | 4 solutions : façades, patios, Ciel de Rue, films solaires ; contact | 🌐 |
| `/realisations` | RealisationsPage | 3 réalisations (cartes) + appels à l'action | 🌐 |
| `/realisations/:slug` | RealisationDetailPage | Détail ; slug inconnu → redirige vers `/realisations` | 🌐 |
| `/a-propos` | AboutPage | Chiffres clés, valeurs | 🌐 |
| `/contact` | ContactPage | Formulaire (5 champs) + coordonnées de 2 bureaux | 🌐 |
| `/mentions-legales`, `/confidentialite`, `/cookies`, `/cgv` | Pages légales | Texte long, titres numérotés | 🌐 |
| `/plan-du-site` | PlanDuSitePage | Plan du site public (4 sections) | 🌐 |
| `/sitemap` | SitemapPage | Document technique interne : « Architecture des pages et parcours utilisateur » avec statuts (actif, prévu), tableau de toutes les routes | 🌐 |

### 2.2 Public — configurateur et produits « catalogue »

| Route | Page | Contenu et fonctions | Ouverture à froid | Vérifié |
|---|---|---|---|---|
| `/configurateur` | DefinirBesoinPage | Choix du besoin en 4 sections : Produits, Habillage urbain, Solutions d'ombrage, Accompagnements. Cartes cliquables | — | 🖱️ |
| `/configurateur/:product/services-additionnels` | ServicesAdditionnelsPage | Cases transport, enlèvement, kit, conseil, expertises (selon produit) | OK | 🌐 |
| `/configurateur/:product/services-specifiques` | ServicesSpecifiquesPage | Acquisition ou location, transport, déchargement, installation, note de calcul (selon produit) | `mat`, `panneau-chantier` → services-additionnels | 🌐 |
| `/configurateur/:product/choix-service` | SelectServicePage | Choix du sous-service (totem, palissade, massif, façade) | Produit inconnu → « Produit non trouvé » | 🖱️ |

### 2.3 Public — Échafaudage (`/habillage-urbain/echafaudages/…`)

| Route | Fonctions | Ouverture à froid | Vérifié |
|---|---|---|---|
| (racine) | Présentation (arguments, deux façons de poser la toile) | — | 🌐 |
| `/services` | Mise en place (obligatoire), demande d'enseigne temporaire, pose de la toile (sans cadre / cadre déporté), type de toile (pleine ou microperforée), option M1 | — | 🌐 |
| `/description` | Tracé du linéaire vu de dessus (`PlanLineaire`), hauteurs, modèle 3D (`ModeleEchafaudage`), réglage pan par pan | → services | 📄 (3 profils : redirection seule) |
| `/pieds` | Profondeur, placement des pieds, habillage (glisser-déposer). **Accessible seulement si le départ de toile est ≥ 2 m** | → services | 📄 |
| `/chiffrage` | Estimation en deux parties, calculée par le serveur | → services | 📄 |
| `/options` | Options de la solution retenue | → services | 📄 |
| `/informations` | Dépôt de fichiers par glisser-déposer, description du projet graphique | → services | 📄 |
| `/coordonnees` | Formulaire de coordonnées + envoi de la demande (multipart) | → services | 📄 |

### 2.4 Public — Façade (`/habillage-urbain/facades/…`)

| Route | Fonctions | Ouverture à froid | Vérifié |
|---|---|---|---|
| (racine) | Présentation : rue ou mur, demande en quatre étapes | — | 🌐 |
| `/services` | Mise en place, enseigne temporaire, graphisme, type d'habillage (rue, châssis bois / mur, châssis aluminium) | — | 🌐 |
| `/habillage-de-rue`, `/habillage-de-mur` | Description de l'habillage (cotes, éléments de façade) | → services | 📄 |
| `/description` | Redirection selon le type choisi (ancienne adresse) | → services | 📄 |
| `/informations`, `/coordonnees` | Dépôt de pièces ; coordonnées + envoi de la demande | → services | 📄 |

Pas de chiffrage sur ce parcours.

### 2.5 Public — Solutions d'ombrage / patio (`/solutions-ombrage/patio/…`)

| Route | Fonctions | Ouverture à froid | Vérifié |
|---|---|---|---|
| `/patio` | Comparaison « couverture repliable ou fixe » (bénéfices, limites, tableau) | — | 🌐 |
| `/services` | Mise en place, vérification annuelle, installation avril / démontage octobre | — | 🌐 |
| `/dimensions` | Nombre de patios, nom, côtés A–D, photo | — | 🌐 |
| `/calibrage`, `/chiffrage`, `/coordonnees` | Calibrage sur photo, chiffrage (invite à se connecter), coordonnées + envoi | → dimensions | 📄 |

### 2.6 Public — Totems (`/habillage-urbain/totems/…`)

| Route | Fonctions | Ouverture à froid | Vérifié |
|---|---|---|---|
| (racine) | Choix du modèle : Caisson Bois, Gabion, LIZ, Sign-IZ | — | 🖱️ |
| `/acquisition`, `/location` | Familles issues de l'API (acquisition : Arty, Caisson Bois, Gabion, LIZ, Sign-IZ ; location : Caisson Bois, LIZ, Sign-IZ) | — | 🌐 |
| `/:offer/famille/:familyId` | Formats de la famille, sélection pour comparaison | — | 🌐 |
| `/:offer/produit/:productId` | Fiche produit : quantité, panneaux imprimés, « comment les obtenir », fiche technique, « Estimer ma commande » | — | 🌐 |
| `/:offer/comparer` | Tableau comparatif (≥ 2 formats) | « Comparaison impossible » sans sélection | 🌐 |
| `/caisson-bois/format`, `/caisson-bois/:format`, `/caisson-bois/comparer` | Formats Caisson Bois, configuration, comparaison, « Ajouter au panier » | — | 🌐 |
| `/caisson-bois-120/location` | Nombre de totems, durée de location, localisation, « Demander un devis location » | — | 🌐 |
| `/sign-iz`, `/sign-iz/acquisition`, `/sign-iz/location` | Sign-IZ : ajout au panier « sur devis » ; acquisition ; location | — | 🌐 |
| `/gabion/configuration`, `/liz/configuration` | **Impasse : « Format non trouvé »** (voir §7, point 1) | — | 🖱️ |
| `/conformite`, `/conformite/resultats` | Vérification de conformité au vent (exige un code postal de livraison) | Messages « Code postal requis » / « Aucun résultat disponible » | 🌐 |
| `/mode-de-reglement` | Acquisition ou mise à disposition 36 mois | → `/totems` | 🌐 (redirection) + 📄 |
| `/resultats` | Résultat d'un calcul de totem | → `/totems` | 🌐 |

### 2.7 Public — Palissades, massifs béton, bureau d'études

| Route | Fonctions | Ouverture à froid | Vérifié |
|---|---|---|---|
| `/habillage-urbain/palissades` | Choix du type (habiller / monter + habiller), matériaux | — | 🌐 |
| `…/palissades/habillage`, `…/montage` | Calculateur (longueur, hauteur, Dibond, lamination, portails et portillons, sol), services complémentaires, « Continuer vers l'estimation » | — | 🌐 |
| `…/palissades/resultats` | Résultat, ajout au panier | → palissades | 🌐 |
| `/habillage-urbain/massifs-beton` | Choix de la classe de poids (5 classes), aide au dimensionnement d'un mât | — | 🌐 |
| `…/massifs-beton/calcul` | Calcul (localisation de livraison, quantités), « Estimer ma commande » | — | 🌐 |
| `…/massifs-beton/resultats` | Résultat | → calcul | 🌐 |
| `/bureau-d-etudes` | Étude BET vent : adresse, code postal, ville, pays, type d'environnement, matériau, « Voir le récapitulatif » | — | 🌐 |
| `/bureau-d-etudes/resultats` | Récapitulatif | → `/bureau-d-etudes` | 🌐 |

### 2.8 Commande et compte

| Route | Fonctions | Accès | Ouverture à froid | Vérifié |
|---|---|---|---|---|
| `/panier` | Lignes, quantités, suppression, bouton « Vérifier la conformité vent » (totems), récapitulatif, « Continuer » | Public | Panier vide : message + retour accueil | 🌐 (vide) / 📄 |
| `/livraison` | Adresse et informations de livraison (`DeliveryAddressForm`) | Public | Panier vide → `/panier` | 📄 |
| `/chiffrage-final` | Récapitulatif de la demande ; **l'envoi exige une connexion ou une inscription** ; remplissage camion (massifs, totems) ; écran « Demande envoyée » | Connexion requise **au moment de l'envoi** | Panier vide → `/panier` | 📄 |
| `/paiement` | Paiement **simulé** (voir §7, point 5) | Public | Panier vide → `/panier` | 📄 |
| `/compte/commandes` | Liste des commandes du client | Client connecté | Sinon → `/` | 📄 ⛔ |
| `/compte/parametres` | Profil (14 champs) | Connecté (client ou fournisseur) | Sinon → `/` | 📄 ⛔ |
| `/login`, `/partner/login` | Ouvrent la fenêtre d'authentification puis renvoient vers `/` (ou `/fournisseur` si déjà connecté en partenaire) | Public | — | 🌐 |

### 2.9 Espace fournisseur (`/fournisseur/…`, connexion « Partenaire »)

| Route | Fonctions | Vérifié |
|---|---|---|
| (racine) | « Espace partenaire » : tableau « Vos produits » (prix HT, délai), « Proposer des produits du catalogue » (recherche nom ou référence, sélection), adresses | 📄 ⛔ |
| `/offres/catalogue`, `/offres/produit` | Assistant en 2 étapes (catalogue, puis produit : 12 champs + tableau) | 📄 ⛔ |
| `/leads` | Liste des devis reçus. **Déclarée hors de la mise en page `SupplierLayout`** : sa protection est propre à la page | 📄 ⛔ |
| `/expedition`, `/expedition/creer/zones`, `/creer/tarifs`, `/modifier/choix`, `/modifier/zones`, `/modifier/tarifs` | Gestion des zones et des tarifs d'expédition | 📄 ⛔ |
| `/paiement`, `/paiement/creer/methode`, `/creer/banque`, `/modifier/choix`, `/modifier/methode`, `/modifier/banque` | Méthodes et coordonnées bancaires de paiement | 📄 ⛔ |
| `/offres/service`, `/offres/liaison`, `/offres/prix` | Redirections vers catalogue ou produit | 📄 |

Accès : toute la section renvoie vers `/` si la session n'est pas celle d'un partenaire (🌐 vérifié, 9 routes testées).

### 2.10 Administration (`/admin/…`)

| Route | Fonctions | Vérifié |
|---|---|---|
| `/admin/login` | Formulaire de connexion administrateur | 🌐 (affichage) |
| `/admin` | Tableau de bord : cartes vers catalogues, sociétés, utilisateurs | 📄 ⛔ |
| `/admin/catalogues` | Arbre du catalogue, édition, import CSV (`AdminCsvImportPanel`) | 📄 ⛔ |
| `/admin/produits/:id` | Fiche produit : tableau fournisseurs (prix HT, coefficient, délai, abonné) | 📄 ⛔ |
| `/admin/utilisateurs`, `/:id` | Tableau (nom, email, société, statut) et détail | 📄 ⛔ |
| `/admin/societes`, `/:tva` | Tableau (société, TVA, ville, utilisateurs, produits, abonné) et détail | 📄 ⛔ |

Accès : les 7 URL testées (hors `/admin/login`) renvoient vers `/admin/login` sans jeton (🌐). La garde est côté navigateur ; l'autorisation côté serveur n'est pas vérifiable ici.

### 2.11 Anciennes URL (redirigées)

Rejouées côté navigateur par le composant `RedirectionHeritee`, qui lit `vercel.json` (🌐 testé sur 12 anciennes adresses : `/totem`, `/palissade`, `/massif`, `/bet`, `/cart`, `/definir-besoin`, `/habillage-thermique`, `/urbyn`, `/services-additionnels/…`, `/totem/…/family/…`, `/solutions-ombrage/patio/solutions` et `/estimation`). Toutes aboutissent à la cible attendue ; les autres règles de `vercel.json` n'ont pas été jouées.

**URL inconnue** (`/page-inexistante`) : aucune page 404. Le site affiche l'en-tête, le pied de page et le chat autour d'une zone vide (🌐).

---

## 3. Inventaire des fonctionnalités transverses

### 3.1 Formulaires (comptage par le code)

| Formulaire | Page | Champs | Envoi réel ? |
|---|---|---|---|
| Contact | `/contact` | Nom, email, téléphone, objet, message | **Non** : affiche `alert('… fonctionnalité à implémenter')` |
| Authentification | Fenêtre `AuthModal` | Connexion, inscription, mot de passe oublié ; étapes identifiants → code de vérification (OTP) → profil → société (SIRET) ; deux côtés : Client / Partenaire | Oui (API) |
| Coordonnées échafaudage / façade / patio | 3 pages `…/coordonnees` | Composant partagé `ChampsCoordonnees` (champs détaillés non relevés à l'écran) et fichiers déposés aux étapes précédentes | Oui (API, multipart) |
| Livraison | `/livraison` | Adresse, complément, code postal, ville, pays, informations de livraison | Enregistrement local |
| Chiffrage final | `/chiffrage-final` | Adresse de livraison, envoi de la demande (nécessite un compte) | Oui (API) |
| Calculateurs | Palissades (2), massifs, BET, totems | Dimensions, matériaux, options, localisation | Calcul + panier |
| Réglages du compte | `/compte/parametres` | 14 champs | Oui (API) |
| Espace fournisseur | Dashboard et assistants | Produit (12 champs), expédition (zones 4, tarifs 6), paiement (méthode, banque 4) | Oui (API) |
| Admin | Connexion, import CSV, édition catalogue | — | Oui (API) |

### 3.2 Tableaux, filtres, menus, interactions

| Type | Où |
|---|---|
| Tableaux | `/sitemap` ; patio (comparatif) ; comparaison de totems ; dashboard fournisseur ; produit fournisseur ; admin (catalogue, produits, utilisateurs, sociétés) |
| Recherche / filtres | Recherche « Nom ou référence » (fournisseur) ; arbre de catalogue (admin) ; **pas de filtre ni tri dans les pages publiques** |
| Menus | En-tête : liens + menu « Expertise » (Urbaine, Ombrage) ; menu replié sous 1024 px ; variante partenaire (Accueil, Devis, Expédition, Paiement) ; menu du compte (commandes, paramètres, déconnexion) |
| Panneaux et fenêtres | `CartSidebar` (panier latéral) ; `AuthModal` ; `EstimateOfferPopup` ; aide au dimensionnement mât (massifs) ; toasts `sonner` |
| Interactions riches | Plan d'échafaudage vu de dessus (tracé, glisser, zoom, pivot) ; modèle 3D (rotation, poignées de hauteur) ; placement des pieds et glisser-déposer d'habillage ; élévation de façade ; plan et calibrage de patio sur photo ; sélecteur de période de location ; dépôt de fichiers par glisser-déposer ; recherche d'entreprise par SIRET |
| Chat | `ChatWidget` : **simulation** (réponse fixe après 1,5 s, sans API) |
| Documents | Fiche technique téléchargeable (`FicheTechniqueButton`) ; PDF de résultats (`jspdf`) |

---

## 4. Parcours utilisateurs principaux

1. **Découverte → devis par configurateur**
   `/` → `/configurateur` → choix du produit → services additionnels et / ou spécifiques → choix du service → page de calcul → résultat → `/panier` → `/livraison` → `/chiffrage-final` → connexion ou inscription → demande envoyée.
2. **Totem (catalogue, deux offres)**
   `/habillage-urbain/totems` ou `/acquisition` / `/location` → famille → format (comparaison possible) → fiche produit → panier. Location : devis. Sign-IZ : ajout « sur devis ». Options : `mode-de-reglement` (acquisition ou 36 mois), `conformite` vent depuis le panier.
3. **Échafaudage (estimation en ligne)**
   Présentation → services → description (tracé, hauteurs) → pieds (si départ de toile ≥ 2 m) → chiffrage → options → informations → coordonnées → demande enregistrée.
4. **Façade (demande de devis, sans prix)**
   Présentation → services → rue ou mur → informations → coordonnées.
5. **Patio (ombrage)**
   Solutions → services → dimensions → calibrage → chiffrage → coordonnées.
6. **Palissade / massif béton / BET** : calculateur → résultat → panier (palissade, massif) ou récapitulatif (BET).
7. **Fournisseur** : connexion Partenaire → espace partenaire → proposer ses produits et prix → expédition → paiement ; consultation des devis.
8. **Administration** : connexion administrateur → catalogues, sociétés, utilisateurs.
9. **Information** : réalisations, à-propos, contact, pages légales, plan du site.

**Observation sur le tunnel d'achat** : le tunnel actuel aboutit à une **demande de devis** (`/chiffrage-final`), pas à un paiement. La page `/paiement` n'est liée depuis aucun écran (voir §7).

---

## 5. Composants partagés

**Structure (une seule occurrence)** : `Header`, `Footer`, `ChatWidget`, `CartSidebar`, `ScrollToTop`, `ApiBootstrap` (bandeau d'erreur si l'API est injoignable ; pastille d'URL en mode développement), `AuthModal` (+ `OtpInput`, `CompanyOnboardingStep`).

**Les plus réutilisés (nombre de fichiers importeurs)**

| Composant | Utilisé par |
|---|---|
| `SEOMeta` | 47 fichiers (titre, description, JSON-LD, `noIndex`) |
| `ProgressSteps` | 40 fichiers dont 37 pages (bandeau « 1 Définir votre besoin … 4 Échanger avec un spécialiste ») |
| `ImageWithFallback` | 24 |
| `ProgressBar`, `DeliveryAddressForm`, `ChampNombre` | 6 chacun |
| `StripeCheckout`, `MassifCalculator`, `FicheTechniqueButton` | 5 chacun |
| `TotemCalculator`, `PlanPatio`, `CarteChoix` (ombrage) | 4 chacun |

**Par famille**
- **Échafaudage** : `PlanLineaire`, `ModeleEchafaudage`, `Hauteurs`, `PansExpert`, `SurfacesPans`, `PlanPieds`, `PaletteHabillage`, `SymbolePied`, `TraitLiaison`, `EncartOptions`, `CarteRadio`, `OptionCase`, `ChampNombre`, `ZoneDepot`.
- **Façade** : `ElevationFacades`, `ChampMesure`, `useDescriptionFacade`.
- **Patio** : `PlanPatio`, `CarteChoix`, `SectionDepliable`, `CoupeCouverture`, `ComparatifEconomique`, `ExempleSimulation`, `GlossaireCouverture`, `SimulationPhoto`.
- **Formulaires partagés** : `ChampsCoordonnees`, `InformationsComplementaires`, `DeliveryAddressForm`, `SiretLookup`, `PeriodeLocationPicker`.
- **Bibliothèque UI** : 48 fichiers shadcn/ui, dont les plus utilisés : `button` (72 importeurs), `card` (37), `label` (28), `input` (25), `select` (16), `checkbox` (10).

**Composants et pages jamais utilisés (constat du code)**
- Composants métier sans aucun importeur : `DeliveryForm`, `PartnerDashboard`, `PaymentIcons`, `ProjectTypeSelector`, `RALColorSelector`, `TotemCart`.
- Page non routée : `TotemCalculatorPage`.
- 32 composants `ui/` non utilisés hors du dossier : `accordion`, `alert`, `alert-dialog`, `aspect-ratio`, `avatar`, `badge`, `breadcrumb`, `carousel`, `chart`, `collapsible`, `command`, `context-menu`, `dialog`, `drawer`, `form`, `hover-card`, `input-otp`, `menubar`, `navigation-menu`, `pagination`, `progress`, `resizable`, `scroll-area`, `sidebar`, `skeleton`, `sonner`, `table`, `tabs`, `toggle`, `toggle-group`, `tooltip`, `use-mobile`.

---

## 6. Zones nécessitant une authentification

| Zone | Mécanisme | Comportement sans connexion | Vérifié |
|---|---|---|---|
| Espace fournisseur `/fournisseur/*` | `SupplierLayout` : session de type partenaire exigée | Redirection vers `/` | 🌐 (9 routes) |
| `/fournisseur/leads` | Garde propre à la page (hors `SupplierLayout`) | Redirection vers `/fournisseur`, qui renvoie à son tour vers `/` | 🌐 |
| `/compte/commandes` | Session client (`isBuyer`) | Redirection vers `/` | 🌐 |
| `/compte/parametres` | N'importe quelle session connectée | Redirection vers `/` | 🌐 |
| Administration `/admin/*` | `AdminGuard` : jeton en `sessionStorage` (`urbyn_admin_token`) | Redirection vers `/admin/login` | 🌐 (7 routes) |
| Envoi d'une demande `/chiffrage-final` | Connexion ou inscription demandée **au clic d'envoi** (`openAuth`) ; la demande est mise de côté puis reprise après l'inscription | Fenêtre d'authentification | 📄 |
| Chiffrage du patio | `useAuth` + `openAuth` | Invitation à se connecter | 📄 |
| Reste du site | Aucune | Accès libre | 🌐 |

**Session** : stockée dans `sessionStorage` (`urbyn_session`), donc **perdue à la fermeture de l'onglet**. Deux rôles côté site : Client (acheteur) et Fournisseur (partenaire), plus l'administrateur, qui est un mécanisme distinct.

⛔ Non vérifiable ici : le rendu connecté des trois espaces, les droits côté serveur, le comportement d'expiration de session.

---

## 7. Points de vigilance

Constats **factuels** à instruire, sans présumer de la correction. Gravité indicative pour prioriser l'audit.

### A. Parcours cassés ou incohérents (vérifiés)

| # | Constat | Vérifié |
|---|---|---|
| 1 | **Totems Gabion et LIZ : impasse.** Depuis `/habillage-urbain/totems`, cliquer « Totem Gabion » ou « Totem LIZ » mène à `/…/gabion/configuration` ou `/liz/configuration`, qui affiche « Format non trouvé ». `TotemConfigPage` attend un paramètre `format` que ces deux routes ne fournissent pas. Le même chemin existe depuis `/configurateur/totem/choix-service` | 🖱️ |
| 2 | **Panneau de chantier : impasse.** Carte « Panneau de chantier » du configurateur → services additionnels → « Continuer » → `/configurateur/panneau-chantier/choix-service` = « Produit non trouvé » (aucune entrée pour ce produit dans `SelectServicePage`) | 🖱️ |
| 3 | **Sign-IZ : retour inattendu après ajout.** `TotemSignIzPage` ajoute un article à 0 € puis navigue vers `/totems/resultats`, qui redirige vers `/totems` faute de configuration enregistrée (le seul écran qui l'enregistre, `TotemCalculatorPage`, n'est branché sur aucune route). L'utilisateur atterrit sur la liste des modèles au lieu du panier | 📄 + 🌐 (redirection) |
| 4 | **Badge « Obligatoire » absent pour la palissade.** Dans `ServicesAdditionnelsPage` (ligne 127), `product === 'palissade' \|\| product === 'panneau-chantier' && (…)` : à cause de la priorité des opérateurs, le badge n'apparaît que pour le panneau de chantier. Constaté : 0 badge sur la palissade, 1 sur le panneau de chantier | 🖱️ |
| 5 | **Paiement simulé et non relié.** `/paiement` n'est la cible d'aucune navigation du site. `StripeCheckout` est une simulation (« Simulation de paiement Stripe », succès après 2 s), et l'écran de confirmation fabrique un numéro de commande à partir de l'horloge. La page reste accessible par URL avec un panier rempli | 📄 |
| 6 | **Contact non fonctionnel.** Le formulaire de `/contact` affiche une alerte « fonctionnalité à implémenter » ; le chat répond par un message fixe (« Un conseiller technique … va vous répondre ») sans rien envoyer. Un visiteur peut croire son message transmis | 🌐 + 📄 |
| 7 | **Produit « Mât » et « Cahier des charges »** : annoncés par un toast « Service bientôt disponible » ; `/configurateur/mat/services-additionnels` reste atteignable par URL et affiche un titre vide (« Services d'accompagnement pour ») | 🖱️ |
| 8 | **Entrée orpheline** : la clé `facade-echafaudage` de `SelectServicePage` (branche « bientôt disponible ») n'est plus liée depuis le configurateur ; la page reste atteignable par URL | 🌐 |

### B. Contenu, cohérence et conformité

| # | Constat | Vérifié |
|---|---|---|
| 9 | **Pas de page 404** : une URL inconnue affiche une page vide encadrée par l'en-tête et le pied de page | 🌐 |
| 10 | **Contact incohérent** : deux numéros différents (page contact : `+33 6 24 20 22 43` ; chat : `01 80 87 77 80`) et deux adresses (`info@urbanize.site` presque partout, `contact@urbanize.fr` sur la politique de confidentialité) | 📄 |
| 11 | **Mesure d'audience sans bandeau de consentement** : `index.html` charge Google Tag Manager (gtag) dès l'arrivée ; aucun bandeau ni mécanisme de consentement repéré, alors que `CookiesPage` décrit des cookies analytiques et marketing | 📄 |
| 12 | **Détails techniques exposés à l'utilisateur** : `TotemComplianceResultsPage` peut afficher l'erreur brute d'un export Google Sheets et un lien vers la console développeur Google avec un identifiant de projet | 📄 |
| 13 | **Page technique publique** : `/sitemap` (architecture interne, statuts « prévu ») est servie sans `noindex` et n'est pas exclue dans `robots.txt` | 🌐 + 📄 |
| 14 | **Pied de page très réduit** : 4 liens (À propos, Contact, Mentions légales, Plan du site). Les liens Confidentialité, Cookies et CGV n'y figurent pas | 🌐 |
| 15 | **Images externes** : plusieurs cartes (Gabion, LIZ, panneau de chantier, BET, cahier des charges) utilisent des photos Unsplash distantes comme visuels de substitution | 📄 |

### C. Structure, SEO technique et accessibilité de base (indices)

| # | Constat | Vérifié |
|---|---|---|
| 16 | **Pages sans titre de niveau 1** : `/bureau-d-etudes`, `/habillage-urbain/palissades/habillage`, `/montage`, `/totems/conformite`, `/conformite/resultats`, `/totems/gabion/configuration`, `/liz/configuration`, les deux pages `comparer`, `/panier` (panier vide) | 🌐 |
| 17 | **Titre d'onglet générique** : 32 URL testées gardent le titre par défaut « Atelier Urbanize » (tout le configurateur, les pages de calcul, `/panier`, `/sitemap`, etc.) | 🌐 |
| 18 | **Balises dupliquées dans `<head>`** : `index.html` déclare `index, follow` et un `canonical` vers l'accueil ; les pages avec `SEOMeta` en ajoutent une seconde (`noindex,nofollow`, ou un `canonical` propre à la page) au lieu de remplacer la première. Relevé en développement sur 7 pages ; à contrôler sur le HTML prérendu de production | 🌐 (dev) |
| 19 | **`robots.txt` incomplet** : ne couvre pas `/compte/*`, `/fournisseur*`, `/admin*`, `/chiffrage-final`, `/sitemap` | 📄 |
| 20 | **Plan du site et `sitemap.xml` non alignés sur les routes** : le plan du site public ne liste ni échafaudages, ni façades, ni patio ; `sitemap.xml` omet `/habillage-urbain/totems`, `/sitemap` et d'autres pages | 📄 |
| 21 | **Notifications de panier dans le DOM sur toutes les pages** : « Article ajouté au panier / Aucun article récemment ajouté » est rendu en permanence (présent dans le texte de page) ; à contrôler (masqué ou non, lecteurs d'écran) | 🌐 |
| 22 | **Bandeau de développement** : la pastille « API : http://127.0.0.1:8001 » n'existe qu'en développement (`import.meta.env.DEV`) ; elle masque une partie du bas de page dans les captures locales | 📄 |

### D. Dette technique visible (sans effet direct sur l'écran)

- Code mort : six composants jamais importés, une page non routée, 32 composants `ui/` inutilisés, documents Stripe à la racine (`STRIPE_SETUP.md`, `QUICK_START_STRIPE.md`, `server-stripe-example.js`, `test-stripe-connection.js`) sans usage dans l'application.
- Plusieurs écrans de plus de 900 lignes (`CartPage` 1044, `ChiffrageFinalPage` 1034, `ServicesSpecifiquesPage` 1023, `TotemProductDetailPage` 961, `AdminCatalogPage` 950, `MassifSelectionPage` 921).

---

## 8. Proposition de périmètre pour l'audit UX/UI complet

### 8.1 Principe
Auditer **chaque famille de parcours de bout en bout**, aux trois profils d'écran, en partant des pages d'entrée jusqu'à la demande envoyée ou au panier. Les écrans connectés sont audités seulement si vous fournissez des comptes de test.

### 8.2 Lots proposés (par ordre de priorité)

| Lot | Contenu | Pourquoi d'abord |
|---|---|---|
| **1. Socle** | En-tête, menus (desktop et mobile), pied de page, fenêtre d'authentification, panier latéral, chat, bandeau de progression, états vides (panier, 404, erreurs API) | S'applique à toutes les pages |
| **2. Entrée et configurateur** | `/`, `/habillage-urbain`, `/solutions-ombrage`, `/configurateur` et ses 3 sous-pages, pages de réalisations | Porte d'entrée commerciale ; contient les impasses n° 1, 2, 4, 7, 8 |
| **3. Parcours « demande de devis »** | Échafaudage (8 étapes), façade (6), patio (6) : lisibilité, cohérence des libellés, aides, retours, états d'erreur, envoi | Parcours récents et les plus interactifs |
| **4. Totems** | Modèles, familles, formats, comparaison, fiche produit, location, Sign-IZ, conformité vent, mode de règlement | Le plus de pages (19 routes) ; impasses n° 1 et 3 |
| **5. Palissades, massifs béton, BET** | Calculateurs et résultats | Calculs longs, formulaires denses |
| **6. Tunnel de commande** | Panier, livraison, chiffrage final, connexion au moment de l'envoi, confirmation | Conversion ; point n° 5 |
| **7. Contenu et conformité** | Contact, à-propos, pages légales, plan du site, cookies | Points n° 6, 9–14 |
| **8. Espaces connectés** *(sous réserve de comptes de test)* | Client (commandes, paramètres), fournisseur (dashboard, expédition, paiement, devis), administration | ⛔ non vus à ce stade |

### 8.3 Critères d'évaluation proposés
1. Clarté du parcours et de l'étape courante (progression, retour, reprise).
2. Lisibilité et hiérarchie (titres, textes, libellés, vocabulaire commun).
3. Formulaires : libellés, aides, erreurs, champs obligatoires, saisie mobile, focus.
4. États : vide, chargement, erreur, succès, hors ligne ou API indisponible.
5. Responsive : desktop, tablette, mobile ; cibles tactiles ; défilement interne (plans, tableaux).
6. Accessibilité de base : titres, contrastes, navigation clavier, étiquettes, texte alternatif.
7. Cohérence visuelle : composants, couleurs, espacements, typographie.
8. Cohérence de contenu : coordonnées, termes, mentions légales.

### 8.4 Hors périmètre proposé (à confirmer)
- Performance (poids, vitesse) et SEO technique détaillé, à traiter dans une phase dédiée.
- Contenus rédactionnels longs (pages légales) : relecture de forme seulement, pas de fond juridique.
- Calculs de prix et règles métier (échafaudage, totems, patio) : on vérifie leur présentation, pas leur exactitude.

### 8.5 Décisions attendues de votre part
1. Valider ou ajuster les lots (ordre, lots à exclure).
2. Fournir (ou non) des comptes de test pour client, fournisseur, administrateur. Je ne saisirai aucun mot de passe : vous les saisiriez vous-même dans la session de test.
3. Dire si les impasses du §7 A sont à traiter dans l'audit (constat uniquement) ou à corriger à part.
4. Confirmer les profils d'écran : desktop 1440×900, tablette 820×1180, mobile 390×844.
5. Dire si les captures d'écran doivent être archivées (dans `audit-ux/sorties/`, ignoré par Git) ou seulement décrites.
