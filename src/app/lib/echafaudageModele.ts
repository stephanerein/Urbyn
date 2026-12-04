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
}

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
  /** Hauteur générale de l'échafaudage ; null tant qu'elle n'est pas saisie. */
  hauteur: number | null
  /** Départ général de la toile au-dessus du sol (0 : au sol). */
  bas: number
  reglageHaut: Reglage
  reglageBas: Reglage
  /** Largeur des travées, indiquée par le client. */
  largeurTravee: number
}

// Hypothèses du schéma de principe. L'implantation réelle est fixée par
// l'échafaudeur : elles ne servent qu'à la représentation.
/** Largeur de travée proposée par défaut. */
export const TRAVEE_M = 2.5
export const TRAVEE_MIN_M = 0.5
export const TRAVEE_MAX_M = 5
/** Reste trop étroit pour former une travée : la dernière l'absorbe. */
const RELIQUAT_M = 0.3
export const NIVEAU_M = 2
export const PROFONDEUR_M = 0.73

export const HAUTEUR_MIN_M = 2
export const HAUTEUR_MAX_M = 40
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

export const IMPLANTATION_VIDE: Implantation = {
  points: [],
  hauteur: null,
  bas: 0,
  reglageHaut: 'uniforme',
  reglageBas: 'uniforme',
  largeurTravee: TRAVEE_M,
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
    k === i ? { ...p, coupe: true, h: undefined, travees: undefined, b: undefined, basTravees: undefined, t: undefined, sommetTravees: undefined } : p,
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

/** « 4 × 2,5 m + 1 m » : la composition d'un pan en travées. */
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
export function fileInterieure({ points }: Pick<Implantation, 'points'>): PointPlan[] {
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
    const k = PROFONDEUR_M / Math.max(produit, 0.35)
    return { x: p.x + somme.x * k, y: p.y + somme.y * k }
  })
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

/**
 * Arrondit un pan : remplace le segment par un arc de flèche donnée (positive :
 * bombé vers la rue ; négative : creusé vers le bâtiment), approché par des pans.
 * Renvoie null si la flèche est trop grande ou si le tracé deviendrait trop long.
 */
export function arrondirPan(implantation: Implantation, index: number, fleche: number): PointPlan[] | null {
  const s = segments(implantation)[index]
  if (!s || !fleche) return null
  const corde = s.longueur
  const f = Math.abs(fleche)
  if (f > corde * 0.49) return null
  const bat = versBatiment(s.a, s.b, coteBatiment(implantation.points))
  const sens = fleche > 0 ? { x: -bat.x, y: -bat.y } : bat
  const milieu = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }
  const rayon = (corde * corde) / 4 / (2 * f) + f / 2
  const centre = { x: milieu.x - sens.x * (rayon - f), y: milieu.y - sens.y * (rayon - f) }
  const debut = Math.atan2(s.a.y - centre.y, s.a.x - centre.x)
  let ouverture = Math.atan2(s.b.y - centre.y, s.b.x - centre.x) - debut
  if (ouverture > Math.PI) ouverture -= 2 * Math.PI
  if (ouverture < -Math.PI) ouverture += 2 * Math.PI
  const n = Math.min(10, Math.max(3, Math.ceil(Math.abs(ouverture * rayon) / TRAVEE_M)))
  const arc = Array.from({ length: n - 1 }, (_, k) => {
    const angle = debut + (ouverture * (k + 1)) / n
    return { x: centre.x + rayon * Math.cos(angle), y: centre.y + rayon * Math.sin(angle), h: s.a.h, b: s.a.b, t: s.a.t }
  })
  const i = implantation.points.indexOf(s.a)
  // Les travées changent : seule la hauteur du pan est conservée sur l'arc.
  const depart = { ...s.a, travees: undefined, basTravees: undefined, sommetTravees: undefined }
  const points = [...implantation.points.slice(0, i), depart, ...arc, ...implantation.points.slice(i + 1)]
  return points.length > POINTS_MAX ? null : points.map(auCm)
}

/** Formes de départ, que le client ajuste ensuite. */
export const FORMES: Array<{ nom: string; points: PointPlan[] }> = [
  { nom: 'Façade droite', points: [{ x: 8, y: 14 }, { x: 28, y: 14 }] },
  { nom: 'En L', points: [{ x: 9, y: 6 }, { x: 9, y: 17 }, { x: 28, y: 17 }] },
  { nom: 'En U', points: [{ x: 9, y: 6 }, { x: 9, y: 17 }, { x: 27, y: 17 }, { x: 27, y: 6 }] },
]

const CLE = 'echafaudageImplantation'

export function lireImplantation(): Implantation {
  if (typeof window === 'undefined') return IMPLANTATION_VIDE
  try {
    const brut = window.sessionStorage.getItem(CLE)
    if (!brut) return IMPLANTATION_VIDE
    const s = JSON.parse(brut) as Implantation
    const points = Array.isArray(s.points)
      ? s.points.filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)).slice(0, POINTS_MAX)
      : []
    const hauteurValide = typeof s.hauteur === 'number' && s.hauteur >= HAUTEUR_MIN_M && s.hauteur <= HAUTEUR_MAX_M
    const reglage = (r: unknown, propres: boolean): Reglage => (r === 'travee' || r === 'uniforme' ? r : propres ? 'travee' : 'uniforme')
    return {
      bas: typeof s.bas === 'number' && s.bas >= 0 && s.bas <= HAUTEUR_MAX_M ? s.bas : 0,
      reglageHaut: reglage(s.reglageHaut, points.some((p) => p.h !== undefined || p.travees)),
      reglageBas: reglage(s.reglageBas, points.some((p) => p.b !== undefined || p.basTravees)),
      largeurTravee:
        typeof s.largeurTravee === 'number' && s.largeurTravee >= TRAVEE_MIN_M && s.largeurTravee <= TRAVEE_MAX_M
          ? s.largeurTravee
          : TRAVEE_M,
      points,
      hauteur: hauteurValide ? s.hauteur : null,
    }
  } catch {
    return IMPLANTATION_VIDE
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
 * Hauts de toile des travées du pan i : le haut de l'échafaudage, sauf si la
 * toile a été abaissée ; elle ne le dépasse jamais.
 */
export function sommetsPan(implantation: Implantation, i: number): number[] {
  const s = segments(implantation)[i]
  if (!s) return []
  const departs = departsPan(implantation, i)
  return hauteursPan(implantation, i).map((h, k) => {
    const propre = s.a.sommetTravees?.[k] ?? s.a.t
    return propre === undefined ? h : Math.min(h, Math.max(propre, departs[k] + TOILE_MIN_M))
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

/** Résumé de l'implantation, pour le message envoyé à Urbanize. */
export function resumeImplantation(implantation: Implantation): string[] {
  const liste = segments(implantation)
  const total = lineaire(implantation)
  const nombres = (v: number[]) => v.map((x) => x.toLocaleString('fr-FR')).join(' / ')
  const nbParties = parties(implantation.points).filter((p) => p.length > 1).length
  return [
    `- Linéaire : ${metres(total)} en ${liste.length} pan${liste.length > 1 ? 's' : ''}${nbParties > 1 ? `, ${nbParties} parties séparées` : ''}`,
    ...liste.flatMap((s, i) => {
      const hauts = hauteursPan(implantation, i)
      const bas = departsPan(implantation, i)
      const sommets = sommetsPan(implantation, i)
      const abaissee = sommets.some((t, k) => t < hauts[k])
      return [
        `    . pan ${i + 1} : ${metres(s.longueur)}, hauteur ${libelleHauteurs(hauts)}, départ de toile ${libelleHauteurs(bas)}, toile ${metresCarres(surfacePan(implantation, i))}`,
        `      travées : ${libelleTravees(s.longueur, implantation.largeurTravee)}`,
        ...(new Set(hauts).size > 1 ? [`      hauteurs par travée : ${nombres(hauts)} m`] : []),
        ...(new Set(bas).size > 1 ? [`      départs par travée : ${nombres(bas)} m`] : []),
        ...(abaissee ? [`      toile abaissée, haut de toile par travée : ${nombres(sommets)} m`] : []),
      ]
    }),
    `- Largeur des travées : ${metres(implantation.largeurTravee)}`,
    `- Hauteur générale : ${metres(implantation.hauteur ?? 0)}${implantation.reglageHaut === 'travee' ? ' (ajustée par travée)' : ''}`,
    `- Départ général de la toile : ${metres(implantation.bas)}${implantation.reglageBas === 'travee' ? ' (ajusté par travée)' : ''}`,
    `- Surface de toile (indicative) : ${metresCarres(surface(implantation))}`,
    '  (le découpage en travées est indicatif et ne représente pas l\'échafaudage réel)',
  ]
}
