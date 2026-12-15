// Implantation d'un échafaudage : le linéaire dessiné en vue de dessus, la
// hauteur, et la géométrie qui en découle. Longueurs en mètres.

export interface PointPlan {
  x: number
  y: number
  /** Hauteur propre au pan qui part de ce point ; sinon la hauteur générale. */
  h?: number
  /** Hauteurs propres à certaines travées de ce pan, par rang. */
  travees?: Record<string, number>
  /** Départ de la toile propre à ce pan ; sinon le départ général. */
  b?: number
  /** Départs de toile propres à certaines travées de ce pan, par rang. */
  basTravees?: Record<string, number>
  /** Haut de la toile abaissé sur ce pan ; sinon la toile monte jusqu'en haut. */
  t?: number
  /** Hauts de toile propres à certaines travées de ce pan, par rang. */
  sommetTravees?: Record<string, number>
  /** Segment retiré après ce point : le linéaire reprend au point suivant. */
  coupe?: boolean
  /** Pieds posés sur le pan qui part de ce point. */
  pieds?: Pied[]
  /** Habillages qui réunissent deux pieds de ce pan. */
  liaisons?: Liaison[]
}

/**
 * Habillage qui réunit des pieds : le long d'une file de la distance d à la
 * distance f, ou en travers, de la rue au bâtiment, à la distance d (f = d).
 */
export interface Liaison {
  cote: 'rue' | 'batiment' | 'travers'
  d: number
  f: number
  habillage: HabillagePieds
}

/** Un pied : sa file, sa distance depuis le début du pan, et son habillage. */
export interface Pied {
  file: 'rue' | 'batiment'
  d: number
  habillage?: HabillagePieds
}

/** Façon d'habiller les pieds laissés visibles sous la toile. */
export type HabillagePieds = 'gainee' | 'chassis'

/**
 * Ce qui se règle sur un élément de façade, mesuré depuis le sol : la hauteur de
 * l'échafaudage, puis le bas (départ) et le haut (sommet) de la toile.
 */
export type Face = 'haut' | 'bas' | 'sommet'

/** Même valeur pour toutes les travées, ou une valeur propre à chacune. */
export type Reglage = 'uniforme' | 'travee'

export interface Implantation {
  /** Sommets du linéaire (face extérieure, côté rue), dans l'ordre du tracé. */
  points: PointPlan[]
  /** Hauteur générale de l'échafaudage (10 m proposés par défaut) ; null si le client a vidé le champ. */
  hauteur: number | null
  /** Départ général de la toile au-dessus du sol (2 m proposés par défaut ; 0 : au sol). */
  bas: number
  /** Hauteur générale de la toile, de son départ vers le haut ; null : jusqu'en haut de l'échafaudage. */
  hauteurToile: number | null
  reglageHaut: Reglage
  reglageBas: Reglage
  /** Largeur des travées, indiquée par le client. */
  largeurTravee: number
  /** Profondeur de l'échafaudage, de la file côté rue à celle côté bâtiment. */
  profondeur: number
  /** Gamme de la profondeur : ses valeurs normalisées, ou « autre » pour une valeur libre. */
  gamme?: Gamme
  /** Réponse à « habiller les pieds ? » ; absente tant que le client n'a pas répondu. */
  avecHabillagePieds?: boolean
  /** Le client a confirmé la profondeur : il peut alors placer les pieds. */
  profondeurValidee: boolean
  /** Version du format enregistré : 2 = hauteur et départ de toile proposés par défaut (10 m et 2 m). */
  version?: number
}

const VERSION_IMPLANTATION = 2

// Hypothèses du schéma de principe. L'implantation réelle est fixée par
// l'échafaudeur : elles ne servent qu'à la représentation.
/** Largeur de travée proposée par défaut. */
export const TRAVEE_M = 2
export const TRAVEE_MIN_M = 0.5
export const TRAVEE_MAX_M = 5
/** Reste trop étroit pour former une travée : la dernière l'absorbe. */
const RELIQUAT_M = 0.3
export const NIVEAU_M = 2
/** Profondeur proposée par défaut. */
export const PROFONDEUR_M = 0.73
export const PROFONDEUR_MIN_M = 0.5
export const PROFONDEUR_MAX_M = 3.5

/** Gammes d'échafaudage : profondeurs normalisées proposées ; « autre » laisse le choix libre. */
export type Gamme = 'metrix' | 'layher' | 'autre'
export const GAMMES: Record<Gamme, { nom: string; profondeurs: number[] }> = {
  metrix: { nom: 'Metrix', profondeurs: [0.7, 1, 1.5, 2, 2.5, 3] },
  layher: { nom: 'Layher', profondeurs: [0.73, 1.09, 1.4, 1.57, 2.07, 2.57, 3.07] },
  autre: { nom: 'Autre', profondeurs: [] },
}
export const GAMMES_ORDRE: Gamme[] = ['metrix', 'layher', 'autre']
/** Gamme proposée par défaut, celle de la profondeur par défaut. */
export const GAMME_DEFAUT: Gamme = 'layher'

export const HAUTEUR_MIN_M = 2
export const HAUTEUR_MAX_M = 40
/** Hauteur de l'échafaudage proposée à la première arrivée. */
export const HAUTEUR_DEFAUT_M = 10
/** Départ de la toile proposé à la première arrivée. */
export const DEPART_TOILE_DEFAUT_M = 2
/** Hauteur minimale de toile entre son départ et le haut de l'échafaudage. */
export const TOILE_MIN_M = 0.5

const CLES = {
  haut: ['h', 'travees'],
  bas: ['b', 'basTravees'],
  sommet: ['t', 'sommetTravees'],
} as const
export const LINEAIRE_MAX_M = 150
export const POINTS_MAX = 60
export const PAS_GRILLE_M = 0.5
export const PAS_EXPERT_M = 0.1

/** Façade droite de 20 m, première des formes de départ proposées. */
const FACADE_DROITE: PointPlan[] = [{ x: 8, y: 14 }, { x: 28, y: 14 }]

/**
 * Tracé déjà posé à la première arrivée : 8 m de façade, un retrait de 2 m sur 2 m de large,
 * puis 3 m de façade (17 m de linéaire, soit 5 pans de 8, 2, 2, 2 et 3 m).
 */
const TRACE_INITIAL: PointPlan[] = [
  { x: 8, y: 12 },
  { x: 16, y: 12 },
  { x: 16, y: 14 },
  { x: 18, y: 14 },
  { x: 18, y: 12 },
  { x: 21, y: 12 },
]

/** Implantation proposée à la première arrivée : un tracé déjà posé, donc déjà modélisé. */
export const IMPLANTATION_DEFAUT: Implantation = {
  points: TRACE_INITIAL.map((p) => ({ ...p })),
  hauteur: HAUTEUR_DEFAUT_M,
  bas: DEPART_TOILE_DEFAUT_M,
  hauteurToile: null,
  reglageHaut: 'uniforme',
  reglageBas: 'uniforme',
  largeurTravee: TRAVEE_M,
  profondeur: PROFONDEUR_M,
  gamme: GAMME_DEFAUT,
  profondeurValidee: false,
  version: VERSION_IMPLANTATION,
}

export const arrondiGrille = (v: number, pas = PAS_GRILLE_M) => Number((Math.round(v / pas) * pas).toFixed(2))

export const distance = (a: PointPlan, b: PointPlan) => Math.hypot(b.x - a.x, b.y - a.y)

export interface Segment {
  a: PointPlan
  b: PointPlan
  longueur: number
  /** Rang, dans le tracé, du point où commence le segment. */
  i: number
}

/** Segments du linéaire, sans ceux qui ont été retirés. */
export function segments({ points }: Pick<Implantation, 'points'>): Segment[] {
  return points.slice(1).flatMap((b, i) => (points[i].coupe ? [] : [{ a: points[i], b, longueur: distance(points[i], b), i }]))
}

/** Découpe le tracé en parties d'un seul tenant. */
function parties(points: PointPlan[]): PointPlan[][] {
  const liste: PointPlan[][] = []
  points.forEach((p, i) => {
    if (i === 0 || points[i - 1].coupe) liste.push([])
    liste[liste.length - 1].push(p)
  })
  return liste
}

/** Recompose le tracé ; un point resté seul au milieu ne porte plus rien : il disparaît. */
function assembler(liste: PointPlan[][], garderDernierSeul: boolean): PointPlan[] {
  const utiles = liste.filter((partie, i) => partie.length > 1 || (garderDernierSeul && i === liste.length - 1))
  return utiles.flatMap((partie, i) =>
    partie.map((p, k) => ({ ...p, coupe: k === partie.length - 1 && i < utiles.length - 1 ? true : undefined })),
  )
}

/** Retire le segment qui part du point i : les autres restent en place. */
export function supprimerSegment(points: PointPlan[], i: number): PointPlan[] {
  if (!points[i + 1]) return points
  // Le segment disparu, ses réglages aussi.
  const sans = points.map((p, k) =>
    k === i ? { ...p, coupe: true, h: undefined, travees: undefined, b: undefined, basTravees: undefined, t: undefined, sommetTravees: undefined, pieds: undefined, liaisons: undefined } : p,
  )
  return assembler(parties(sans), false)
}

/** Retire le point i ; les segments voisins se raccordent. */
export function supprimerPoint(points: PointPlan[], i: number): PointPlan[] {
  const copie = points.map((p, k) => (k === i - 1 && points[i].coupe ? { ...p, coupe: true } : p))
  copie.splice(i, 1)
  return assembler(parties(copie), true)
}

export const lineaire = (implantation: Implantation) =>
  segments(implantation).reduce((total, s) => total + s.longueur, 0)

/**
 * Largeurs des travées d'un pan : des travées à la largeur indiquée, puis une
 * travée de complément pour le reste.
 */
export function largeursTravees(longueur: number, largeur: number): number[] {
  const entieres = Math.floor(longueur / largeur + 1e-6)
  if (entieres === 0) return [longueur]
  const liste = Array.from({ length: entieres }, () => largeur)
  const reste = longueur - entieres * largeur
  if (reste >= RELIQUAT_M - 1e-6) liste.push(reste)
  else liste[entieres - 1] += reste
  return liste
}

export const nbTravees = (longueur: number, largeur: number) => largeursTravees(longueur, largeur).length

/** Positions des séparations de travées le long du pan, de 0 à 1. */
export function reperesTravees(longueur: number, largeur: number): number[] {
  let cumul = 0
  return [0, ...largeursTravees(longueur, largeur).map((l) => (cumul += l) / (longueur || 1))]
}

/** « 4 × 2 m + 1 m » : la composition d'un pan en travées. */
export function libelleTravees(longueur: number, largeur: number): string {
  const groupes: Array<{ l: number; n: number }> = []
  largeursTravees(longueur, largeur).forEach((brute) => {
    const l = Number(brute.toFixed(2))
    const dernier = groupes[groupes.length - 1]
    if (dernier && dernier.l === l) dernier.n++
    else groupes.push({ l, n: 1 })
  })
  return groupes.map((g) => (g.n > 1 ? `${g.n} × ${metres(g.l)}` : metres(g.l))).join(' + ')
}

/**
 * Change la largeur des travées. Les réglages propres à une travée suivent leur
 * emplacement sur la façade.
 */
export function changerLargeurTravee(implantation: Implantation, largeur: number): Implantation {
  const points = [...implantation.points]
  segments(implantation).forEach((s) => {
    const anciennes = largeursTravees(s.longueur, implantation.largeurTravee)
    const nouvelles = largeursTravees(s.longueur, largeur)
    const reporter = (propres?: Record<string, number>) => {
      if (!propres) return undefined
      const suite: Record<string, number> = {}
      let x = 0
      nouvelles.forEach((l, k) => {
        const centre = x + l / 2
        x += l
        let j = 0
        for (let fin = anciennes[0]; j < anciennes.length - 1 && fin < centre; fin += anciennes[++j]);
        if (propres[j] !== undefined) suite[k] = propres[j]
      })
      return Object.keys(suite).length ? suite : undefined
    }
    points[s.i] = {
      ...points[s.i],
      travees: reporter(s.a.travees),
      basTravees: reporter(s.a.basTravees),
      sommetTravees: reporter(s.a.sommetTravees),
    }
  })
  return { ...implantation, points, largeurTravee: largeur }
}

export const nbNiveaux = (hauteur: number) => Math.max(1, Math.ceil(hauteur / NIVEAU_M - 1e-6))

/**
 * Côté du tracé où se trouve le bâtiment, déduit de sa forme. Un tracé qui
 * tourne franchement (L, U, tour d'angle) entoure le bâtiment : il est à
 * l'intérieur du virage. Sinon c'est une façade, même avec des décrochés : le
 * bâtiment est vers le haut du plan (ou à gauche si elle est verticale).
 */
export function coteBatiment(points: PointPlan[]): 1 | -1 {
  let virage = 0
  for (let i = 1; i < points.length - 1; i++) {
    const u = { x: points[i].x - points[i - 1].x, y: points[i].y - points[i - 1].y }
    const v = { x: points[i + 1].x - points[i].x, y: points[i + 1].y - points[i].y }
    virage += Math.atan2(u.x * v.y - u.y * v.x, u.x * v.x + u.y * v.y)
  }
  if (Math.abs(virage) >= Math.PI / 3) return virage < 0 ? 1 : -1
  if (points.length < 2) return 1
  const dx = points[points.length - 1].x - points[0].x
  const dy = points[points.length - 1].y - points[0].y
  if (Math.abs(dx) > 0.01) return dx > 0 ? 1 : -1
  return dy > 0 ? -1 : 1
}

/** Vecteur unitaire vers le bâtiment, perpendiculaire au segment (a → b). */
export function versBatiment(a: PointPlan, b: PointPlan, cote: 1 | -1): PointPlan {
  const l = distance(a, b) || 1
  return { x: (cote * (b.y - a.y)) / l, y: (-cote * (b.x - a.x)) / l }
}

/**
 * File intérieure (côté bâtiment) : le linéaire décalé de la profondeur, avec
 * les angles raccordés en onglet.
 */
export function fileInterieure({
  points,
  profondeur = PROFONDEUR_M,
}: Pick<Implantation, 'points'> & { profondeur?: number }): PointPlan[] {
  const n = points.length
  if (n < 2) return []
  const cote = coteBatiment(points)
  return points.map((p, i) => {
    const avant = i > 0 && !points[i - 1].coupe ? versBatiment(points[i - 1], p, cote) : null
    const apres = i < n - 1 && !p.coupe ? versBatiment(p, points[i + 1], cote) : null
    const a = avant ?? apres ?? { x: 0, y: 0 }
    const b = apres ?? avant ?? { x: 0, y: 0 }
    const somme = { x: a.x + b.x, y: a.y + b.y }
    const produit = 1 + a.x * b.x + a.y * b.y
    // Angle très fermé : on évite que l'onglet parte à l'infini.
    const k = profondeur / Math.max(produit, 0.35)
    return { x: p.x + somme.x * k, y: p.y + somme.y * k }
  })
}

/**
 * Point de la file intérieure d'équerre avec la file côté rue, à la distance d du
 * début du pan (a → b), ia et ib étant les angles intérieurs. Les extrémités se
 * font face d'angle à angle.
 */
export function enFace(a: PointPlan, b: PointPlan, ia: PointPlan, ib: PointPlan, d: number): PointPlan {
  const l = distance(a, b)
  if (d <= 1e-6) return ia
  if (d >= l - 1e-6) return ib
  const u = { x: (b.x - a.x) / l, y: (b.y - a.y) / l }
  // Écart entre les deux files : la part de a → ia perpendiculaire au pan.
  const le = (ia.x - a.x) * u.x + (ia.y - a.y) * u.y
  return { x: ia.x + u.x * (d - le), y: ia.y + u.y * (d - le) }
}

/** Vrai si le point k suit le segment partant de i, sans interruption. */
const enAval = (points: PointPlan[], i: number, k: number) => k > i && !points.slice(i, k).some((p) => p.coupe)

/** Modifie la longueur du segment partant du point i : les sommets suivants suivent. */
export function changerLongueur(points: PointPlan[], i: number, longueur: number): PointPlan[] {
  const a = points[i]
  const b = points[i + 1]
  if (!a || !b) return points
  const l = distance(a, b)
  if (!l) return points
  const dx = ((b.x - a.x) / l) * (longueur - l)
  const dy = ((b.y - a.y) / l) * (longueur - l)
  return points.map((p, k) => (enAval(points, i, k) ? { ...p, x: p.x + dx, y: p.y + dy } : p))
}

// ── Mode expert ────────────────────────────────────────────────────────────
// Angles en degrés, comptés dans le sens inverse des aiguilles d'une montre tels
// qu'ils se voient sur le plan : 0° vers la droite, 90° vers le haut.

export function direction(a: PointPlan, b: PointPlan): number {
  const angle = (Math.atan2(a.y - b.y, b.x - a.x) * 180) / Math.PI
  return Number((((angle % 360) + 360) % 360).toFixed(1))
}

const auCm = (p: PointPlan): PointPlan => ({ ...p, x: Number(p.x.toFixed(2)), y: Number(p.y.toFixed(2)) })

const deplace = (p: PointPlan, longueur: number, angle: number): PointPlan => {
  const r = (angle * Math.PI) / 180
  return { x: p.x + Math.cos(r) * longueur, y: p.y - Math.sin(r) * longueur }
}

/** Change l'angle du pan i : les sommets suivants suivent. */
export function changerDirection(points: PointPlan[], i: number, angle: number): PointPlan[] {
  const a = points[i]
  const b = points[i + 1]
  if (!a || !b) return points
  const nouveau = deplace(a, distance(a, b), angle)
  const dx = nouveau.x - b.x
  const dy = nouveau.y - b.y
  return points.map((p, k) => (enAval(points, i, k) ? auCm({ ...p, x: p.x + dx, y: p.y + dy }) : p))
}

/** Ajoute un pan à la suite : longueur, et angle de rotation par rapport au précédent. */
export function ajouterPan(points: PointPlan[], longueur: number, rotation: number): PointPlan[] {
  if (points.length >= POINTS_MAX) return points
  if (points.length === 0) {
    const depart = { x: 8, y: 14 }
    return [depart, auCm(deplace(depart, longueur, rotation))]
  }
  const n = points.length
  const base = n >= 2 ? direction(points[n - 2], points[n - 1]) : 0
  return [...points, auCm(deplace(points[n - 1], longueur, base + rotation))]
}

/** Formes de départ, que le client ajuste ensuite. */
export const FORMES: Array<{ nom: string; points: PointPlan[] }> = [
  { nom: 'Façade droite', points: FACADE_DROITE },
  { nom: 'En L', points: [{ x: 9, y: 6 }, { x: 9, y: 17 }, { x: 28, y: 17 }] },
  { nom: 'En U', points: [{ x: 9, y: 6 }, { x: 9, y: 17 }, { x: 27, y: 17 }, { x: 27, y: 6 }] },
]

const CLE = 'echafaudageImplantation'

export function lireImplantation(): Implantation {
  if (typeof window === 'undefined') return IMPLANTATION_DEFAUT
  try {
    const brut = window.sessionStorage.getItem(CLE)
    if (!brut) return IMPLANTATION_DEFAUT
    const s = JSON.parse(brut) as Implantation
    const pointsLus = Array.isArray(s.points)
      ? s.points.filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)).slice(0, POINTS_MAX)
      : []
    const hauteurValide = typeof s.hauteur === 'number' && s.hauteur >= HAUTEUR_MIN_M && s.hauteur <= HAUTEUR_MAX_M
    // Un état enregistré avant les valeurs par défaut ne distingue pas « jamais saisi » d'un choix du
    // client : sa hauteur vide (null) et son départ à 0 reprennent alors les valeurs proposées.
    const ancien = s.version !== VERSION_IMPLANTATION
    // Même règle pour le tracé : un ancien état sans point reprend le tracé proposé.
    const points = ancien && pointsLus.length === 0 ? TRACE_INITIAL.map((p) => ({ ...p })) : pointsLus
    const profondeur =
      typeof s.profondeur === 'number' && s.profondeur >= PROFONDEUR_MIN_M && s.profondeur <= PROFONDEUR_MAX_M
        ? s.profondeur
        : PROFONDEUR_M
    // Un état sans gamme (enregistré avant leur ajout) prend celle qui contient sa profondeur, sinon « autre ».
    const gammeDeLaProfondeur = (['metrix', 'layher'] as const).find((g) => GAMMES[g].profondeurs.includes(profondeur)) ?? 'autre'
    const reglage = (r: unknown, propres: boolean): Reglage => (r === 'travee' || r === 'uniforme' ? r : propres ? 'travee' : 'uniforme')
    return {
      bas:
        typeof s.bas === 'number' && s.bas >= 0 && s.bas <= HAUTEUR_MAX_M && !(ancien && s.bas === 0)
          ? s.bas
          : DEPART_TOILE_DEFAUT_M,
      hauteurToile:
        typeof s.hauteurToile === 'number' && s.hauteurToile >= TOILE_MIN_M && s.hauteurToile <= HAUTEUR_MAX_M
          ? s.hauteurToile
          : null,
      reglageHaut: reglage(s.reglageHaut, points.some((p) => p.h !== undefined || p.travees)),
      reglageBas: reglage(s.reglageBas, points.some((p) => p.b !== undefined || p.basTravees)),
      largeurTravee:
        typeof s.largeurTravee === 'number' && s.largeurTravee >= TRAVEE_MIN_M && s.largeurTravee <= TRAVEE_MAX_M
          ? s.largeurTravee
          : TRAVEE_M,
      points,
      // null : le client a vidé le champ (état à jour) ; sinon, valeur absente ou illisible = hauteur par défaut.
      hauteur: hauteurValide ? s.hauteur : s.hauteur === null && !ancien ? null : HAUTEUR_DEFAUT_M,
      profondeur,
      gamme: s.gamme === 'metrix' || s.gamme === 'layher' || s.gamme === 'autre' ? s.gamme : gammeDeLaProfondeur,
      profondeurValidee: s.profondeurValidee === true,
      avecHabillagePieds: typeof s.avecHabillagePieds === 'boolean' ? s.avecHabillagePieds : undefined,
      version: VERSION_IMPLANTATION,
    }
  } catch {
    return IMPLANTATION_DEFAUT
  }
}

export function ecrireImplantation(implantation: Implantation) {
  try {
    window.sessionStorage.setItem(CLE, JSON.stringify(implantation))
  } catch {
    /* stockage indisponible : le tracé reste valable pour la page courante */
  }
}

export const metres = (v: number) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} m`

// ── Hauteurs par élément de façade ─────────────────────────────────────────

function valeursPan(implantation: Implantation, i: number, general: number, propre: boolean, face: Face): number[] {
  const s = segments(implantation)[i]
  if (!s) return []
  const [cle, cleTravees] = CLES[face]
  const base = s.a[cle] ?? general
  const travees = s.a[cleTravees]
  return Array.from({ length: nbTravees(s.longueur, implantation.largeurTravee) }, (_, k) => (propre ? (travees?.[k] ?? base) : general))
}

/** Hauteurs des travées du pan i. */
export function hauteursPan(implantation: Implantation, i: number): number[] {
  if (implantation.hauteur === null) return []
  return valeursPan(implantation, i, implantation.hauteur, implantation.reglageHaut === 'travee', 'haut')
}

/** Valeurs réglables des travées du pan i pour la partie demandée. */
export function partiePan(face: Face, implantation: Implantation, i: number): number[] {
  if (face === 'haut') return hauteursPan(implantation, i)
  return face === 'bas' ? departsPan(implantation, i) : sommetsPan(implantation, i)
}

/**
 * Hauts de toile des travées du pan i : le départ plus la hauteur de toile
 * générale, ou le haut de l'échafaudage si elle n'est pas limitée, sauf réglage
 * propre à la travée ; la toile ne dépasse jamais l'échafaudage.
 */
export function sommetsPan(implantation: Implantation, i: number): number[] {
  const s = segments(implantation)[i]
  if (!s) return []
  const departs = departsPan(implantation, i)
  return hauteursPan(implantation, i).map((h, k) => {
    const propre = s.a.sommetTravees?.[k] ?? s.a.t
    const voulu = propre ?? (implantation.hauteurToile === null ? h : departs[k] + implantation.hauteurToile)
    return Math.min(h, Math.max(voulu, departs[k] + TOILE_MIN_M))
  })
}

/**
 * Départs de toile des travées du pan i : jamais plus bas que le pied de
 * l'échafaudage, et toujours sous le haut de la travée.
 */
export function departsPan(implantation: Implantation, i: number): number[] {
  const hauts = hauteursPan(implantation, i)
  return valeursPan(implantation, i, implantation.bas, implantation.reglageBas === 'travee', 'bas')
    .slice(0, hauts.length)
    .map((b, k) => Math.max(0, Math.min(b, hauts[k] - TOILE_MIN_M)))
}

/**
 * Plus haut départ de toile possible : la toile garde au moins TOILE_MIN_M sous
 * le haut de l'échafaudage, donc départ + hauteur de toile ne le dépassent pas.
 */
export function departMaximum(hauteur: number | null): number {
  return Math.round(((hauteur ?? HAUTEUR_MAX_M) - TOILE_MIN_M) * 100) / 100
}

/** Départ général effectif : celui saisi, ramené sous le haut de l'échafaudage. */
export function departGeneral(implantation: Implantation): number {
  return Math.min(implantation.bas, departMaximum(implantation.hauteur))
}

/** Plus grande hauteur de toile générale : du départ jusqu'au haut de l'échafaudage. */
export function hauteurToileMaximum(implantation: Implantation): number {
  return Math.round(((implantation.hauteur ?? HAUTEUR_MAX_M) - departGeneral(implantation)) * 100) / 100
}

/** Hauteur de toile générale effective : celle saisie, sans dépasser l'échafaudage. */
export function hauteurToileGenerale(implantation: Implantation): number {
  const max = hauteurToileMaximum(implantation)
  return implantation.hauteurToile === null ? max : Math.min(implantation.hauteurToile, max)
}

/** Fixe le haut ou le départ d'une travée, ou du pan entier ; null rétablit la valeur héritée. */
export function fixerValeur(
  points: PointPlan[],
  face: Face,
  pan: number,
  travee: number | null,
  valeur: number | null,
): PointPlan[] {
  const [cle, cleTravees] = CLES[face]
  const depart = segments({ points })[pan]?.i
  return points.map((p, i) => {
    if (i !== depart) return p
    if (travee === null) return { ...p, [cle]: valeur ?? undefined, [cleTravees]: undefined }
    const travees = { ...p[cleTravees] }
    if (valeur === null) delete travees[travee]
    else travees[travee] = valeur
    return { ...p, [cleTravees]: Object.keys(travees).length ? travees : undefined }
  })
}

/**
 * Règle une travée (ou tout un pan) depuis le modèle. Si la hauteur ou le départ
 * était identique partout, il devient réglable par travée, sans faire resurgir
 * d'anciens réglages. Le haut de la toile se règle toujours à l'endroit voulu.
 */
export function reglerElement(
  implantation: Implantation,
  face: Face,
  pan: number,
  travee: number | null,
  valeur: number | null,
): Implantation {
  if (face === 'sommet') {
    return { ...implantation, points: fixerValeur(implantation.points, face, pan, travee, valeur) }
  }
  const reglage = face === 'haut' ? 'reglageHaut' : 'reglageBas'
  const [cle, cleTravees] = CLES[face]
  const points =
    implantation[reglage] === 'travee'
      ? implantation.points
      : implantation.points.map((p) => ({ ...p, [cle]: undefined, [cleTravees]: undefined }))
  return { ...implantation, [reglage]: 'travee', points: fixerValeur(points, face, pan, travee, valeur) }
}

/** Valeur saisie ramenée dans les bornes, au décimètre. */
export function borner(face: Face, valeur: number, travee: { haut: number; bas: number; sommet: number }): number {
  const [min, max] = {
    haut: [HAUTEUR_MIN_M, HAUTEUR_MAX_M],
    bas: [0, travee.sommet - TOILE_MIN_M],
    sommet: [travee.bas + TOILE_MIN_M, travee.haut],
  }[face]
  return Math.round(Math.min(max, Math.max(min, valeur)) * 10) / 10
}

/** Surface de toile du pan i, travée par travée. */
export function surfacePan(implantation: Implantation, i: number): number {
  const s = segments(implantation)[i]
  if (!s) return 0
  const sommets = sommetsPan(implantation, i)
  const bas = departsPan(implantation, i)
  const largeurs = largeursTravees(s.longueur, implantation.largeurTravee)
  return sommets.reduce((total, t, k) => total + (t - bas[k]) * largeurs[k], 0)
}

export function surface(implantation: Implantation): number {
  return segments(implantation).reduce((total, _, i) => total + surfacePan(implantation, i), 0)
}

/** Au dixième : les surfaces des pans s'additionnent sans écart visible. */
export const metresCarres = (v: number) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} m²`

export function tousDeparts(implantation: Implantation): number[] {
  return segments(implantation).flatMap((_, i) => departsPan(implantation, i))
}

export function toutesHauteurs(implantation: Implantation): number[] {
  return segments(implantation).flatMap((_, i) => hauteursPan(implantation, i))
}

/** « 9 m », ou « 6 à 9 m » quand la façade n'a pas partout la même hauteur. */
export function libelleHauteurs(hauteurs: number[]): string {
  if (hauteurs.length === 0) return '—'
  const min = Math.min(...hauteurs)
  const max = Math.max(...hauteurs)
  return min === max ? metres(max) : `${min.toLocaleString('fr-FR')} à ${metres(max)}`
}

const auDixMillieme = (v: number) => Number(v.toFixed(4))

/**
 * Tracé et hauteurs tels que le chiffrage les reçoit : une liste de segments par
 * partie continue du linéaire (donc par toile), chacun découpé en travées.
 */
export function toilesPourChiffrage(implantation: Implantation) {
  const toiles: Array<Array<{ x1: number; y1: number; x2: number; y2: number; travees: Array<{ largeur: number; hauteur: number; bas: number; sommet: number }> }>> = []
  let precedent = -2
  segments(implantation).forEach((s, i) => {
    // Un point posé deux fois au même endroit ne fait pas un pan.
    if (s.longueur < 0.05) return
    // Même toile tant qu'aucun segment retiré ne la sépare du pan précédent.
    const suite = precedent >= 0 && !implantation.points.slice(precedent, s.i).some((p) => p.coupe)
    if (!suite) toiles.push([])
    precedent = s.i
    const hauts = hauteursPan(implantation, i)
    const bas = departsPan(implantation, i)
    const sommets = sommetsPan(implantation, i)
    toiles[toiles.length - 1].push({
      x1: auDixMillieme(s.a.x),
      y1: auDixMillieme(s.a.y),
      x2: auDixMillieme(s.b.x),
      y2: auDixMillieme(s.b.y),
      travees: largeursTravees(s.longueur, implantation.largeurTravee).map((largeur, k) => ({
        largeur: auDixMillieme(largeur),
        hauteur: auDixMillieme(hauts[k]),
        bas: auDixMillieme(bas[k]),
        sommet: auDixMillieme(sommets[k]),
      })),
    })
  })
  return toiles
}

/** Vrai quand le tracé et la hauteur permettent un chiffrage. */
export const implantationChiffrable = (implantation: Implantation) =>
  implantation.hauteur !== null && lineaire(implantation) > 0 && lineaire(implantation) <= LINEAIRE_MAX_M
