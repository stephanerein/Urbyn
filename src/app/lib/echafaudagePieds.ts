// Pieds de l'échafaudage laissés visibles sous une toile qui démarre en hauteur :
// où le client les place, comment il les habille et lesquels il réunit.

import {
  departsPan,
  distance,
  enFace,
  fileInterieure,
  largeursTravees,
  metres,
  segments,
  tousDeparts,
  type HabillagePieds,
  type Implantation,
  type Liaison,
  type Pied,
} from './echafaudageModele'

/** À partir de ce départ de toile, le client place les pieds. */
export const DEPART_PIEDS_M = 2

export const HABILLAGES: Array<{ id: HabillagePieds; titre: string }> = [
  { id: 'gainee', titre: 'Toile imprimée gainée' },
  { id: 'chassis', titre: 'Châssis bois' },
]

export const FILES: Record<Pied['file'], string> = { rue: 'côté rue', batiment: 'côté bâtiment' }
const DEUX_FILES = ['rue', 'batiment'] as const

/** Écart en dessous duquel deux positions désignent le même pied. */
const MEME_M = 0.05
/** Deux paires de pieds ne se posent pas plus près que cela. */
const ENTRE_PIEDS_M = 0.2
/** Une position à cette distance d'un bout de pan s'y accroche. */
const BOUT_M = 0.25

const proche = (a: number, b: number) => Math.abs(a - b) < MEME_M
const assezHaut = (depart: number) => depart >= DEPART_PIEDS_M - 1e-6
const habillageConnu = (h: unknown) => HABILLAGES.find((x) => x.id === h)?.id ?? null

export const piedsAccessibles = (implantation: Implantation) =>
  implantation.hauteur !== null && tousDeparts(implantation).some(assezHaut)

// ── Où l'on peut poser ─────────────────────────────────────────────────────

/** Vrai si toutes les travées entre deux distances sont sous une toile assez haute. */
function couvert(implantation: Implantation, pan: number, debut: number, fin: number): boolean {
  const s = segments(implantation)[pan]
  const departs = departsPan(implantation, pan)
  let cumul = 0
  const touchees = largeursTravees(s.longueur, implantation.largeurTravee).flatMap((l, k) => {
    const [g, d] = [cumul, (cumul += l)]
    // Un point profite de la plus haute des travées qui le touchent.
    const dedans = debut === fin ? debut >= g - MEME_M && debut <= d + MEME_M : d > debut + MEME_M && g < fin - MEME_M
    return dedans ? [assezHaut(departs[k])] : []
  })
  return debut === fin ? touchees.some(Boolean) : touchees.length > 0 && touchees.every(Boolean)
}

/** Distance retenue sur un pan : au décimètre, accrochée aux bouts. */
export function accrocher(implantation: Implantation, pan: number, d: number): number {
  const l = segments(implantation)[pan].longueur
  if (d <= BOUT_M) return 0
  if (d >= l - BOUT_M) return Number(l.toFixed(3))
  return Number((Math.round(d * 10) / 10).toFixed(2))
}

export const posable = (implantation: Implantation, pan: number, d: number) => couvert(implantation, pan, d, d)

// ── Ce qui est posé ────────────────────────────────────────────────────────

export interface Emplacement {
  cle: string
  file: Pied['file']
  /** Position sur le plan, en mètres. */
  x: number
  y: number
  /** Pans qui passent par ce pied : deux à un angle. */
  refs: Array<{ point: number; pan: number; d: number }>
  habillage: HabillagePieds | null
}

/** Les pieds posés. Un pied d'angle appartient aux deux pans qui s'y rejoignent. */
export function emplacements(implantation: Implantation): Emplacement[] {
  const pans = segments(implantation)
  const interieure = fileInterieure(implantation)
  const liste = new Map<string, Emplacement>()

  for (const file of DEUX_FILES) {
    const poses = pans.map((s) =>
      (s.a.pieds ?? [])
        .filter((p) => p.file === file && p.d <= s.longueur + MEME_M)
        .map((p) => ({ d: p.d, habillage: habillageConnu(p.habillage) })),
    )
    // Un pied posé au bout d'un pan est aussi au début du suivant, et inversement.
    pans.forEach((s, k) => {
      const suivant = pans[k + 1]
      if (!suivant || suivant.i !== s.i + 1) return
      const aLaFin = poses[k].find((p) => proche(p.d, s.longueur))
      const auDebut = poses[k + 1].find((p) => proche(p.d, 0))
      if (aLaFin && !auDebut) poses[k + 1].push({ ...aLaFin, d: 0 })
      if (auDebut && !aLaFin) poses[k].push({ ...auDebut, d: s.longueur })
    })

    pans.forEach((s, pan) => {
      for (const { d, habillage } of [...poses[pan]].sort((u, v) => u.d - v.d)) {
        if (!posable(implantation, pan, d)) continue
        const point =
          file === 'batiment'
            ? enFace(s.a, s.b, interieure[s.i], interieure[s.i + 1], d)
            : { x: s.a.x + (s.b.x - s.a.x) * (d / (s.longueur || 1)), y: s.a.y + (s.b.y - s.a.y) * (d / (s.longueur || 1)) }
        const cle = `${file}:${point.x.toFixed(1)}:${point.y.toFixed(1)}`
        const emplacement = liste.get(cle) ?? { cle, file, x: point.x, y: point.y, refs: [], habillage: null }
        emplacement.refs.push({ point: s.i, pan, d })
        emplacement.habillage ??= habillage
        liste.set(cle, emplacement)
      }
    })
  }

  return [...liste.values()]
}


/** Le pied et celui d'en face, posés ensemble. */
export const paire = (liste: Emplacement[], pied: Emplacement) =>
  liste.filter((e) => e.refs.some((r) => pied.refs.some((p) => p.pan === r.pan && proche(p.d, r.d))))

/** Un intervalle entre deux pieds voisins, qu'un habillage peut réunir. */
export interface Lien {
  cle: string
  cote: Liaison['cote']
  point: number
  pan: number
  /** Distances depuis le début du pan ; confondues en travers. */
  debut: number
  fin: number
  de: Emplacement
  a: Emplacement
  habillage: HabillagePieds | null
}

/** Intervalles à réunir : le long de chaque file, et de la rue au bâtiment. */
export function liens(implantation: Implantation, liste = emplacements(implantation)): Lien[] {
  const trouves = new Map<string, Lien>()

  segments(implantation).forEach((s, pan) => {
    const surLePan = (file: Pied['file']) =>
      liste
        .filter((e) => e.file === file)
        .flatMap((e) => e.refs.filter((r) => r.pan === pan).map((r) => ({ e, d: r.d })))
        .sort((u, v) => u.d - v.d)

    const ajouter = (cote: Liaison['cote'], de: Emplacement, a: Emplacement, debut: number, fin: number) => {
      const cle = `${cote}|${de.cle}|${a.cle}`
      if (de === a || trouves.has(cle)) return
      const posee = s.a.liaisons?.find((l) => l.cote === cote && l.d <= debut + MEME_M && l.f >= fin - MEME_M)
      trouves.set(cle, { cle, cote, point: s.i, pan, debut, fin, de, a, habillage: habillageConnu(posee?.habillage) })
    }

    for (const file of DEUX_FILES) {
      const rang = surLePan(file)
      rang.slice(1).forEach((suivant, k) => {
        if (couvert(implantation, pan, rang[k].d, suivant.d)) ajouter(file, rang[k].e, suivant.e, rang[k].d, suivant.d)
      })
    }
    for (const { e, d } of surLePan('rue')) {
      const face = surLePan('batiment').find((b) => proche(b.d, d))
      if (face) ajouter('travers', e, face.e, d, d)
    }
  })

  return [...trouves.values()]
}

// ── Écritures ──────────────────────────────────────────────────────────────

/** Enregistre (ou efface, avec null) un habillage entre deux distances d'un pan. */
function couvrir(
  implantation: Implantation,
  { cote, point, debut, fin }: Pick<Lien, 'cote' | 'point' | 'debut' | 'fin'>,
  habillage: HabillagePieds | null,
): Implantation {
  const [d, f] = [Number(debut.toFixed(3)), Number(fin.toFixed(3))]
  const anciennes = (implantation.points[point].liaisons ?? []).filter((l) => Number.isFinite(l.f))
  const suite: Liaison[] = anciennes.flatMap((l) => {
    if (l.cote !== cote) return [l]
    if (cote === 'travers') return proche(l.d, d) ? [] : [l]
    if (l.f <= d + MEME_M || l.d >= f - MEME_M) return [l]
    // Ce qui dépasse de part et d'autre garde son habillage.
    return [...(l.d < d - MEME_M ? [{ ...l, f: d }] : []), ...(l.f > f + MEME_M ? [{ ...l, d: f }] : [])]
  })
  if (habillage) suite.push({ cote, d, f, habillage })

  const reunies: Liaison[] = []
  for (const l of suite.sort((u, v) => u.cote.localeCompare(v.cote) || u.d - v.d)) {
    const avant = reunies[reunies.length - 1]
    if (l.cote !== 'travers' && avant?.cote === l.cote && avant.habillage === l.habillage && proche(avant.f, l.d)) avant.f = l.f
    else reunies.push({ ...l })
  }
  const points = [...implantation.points]
  points[point] = { ...points[point], liaisons: reunies.length ? reunies : undefined }
  return { ...implantation, points }
}

/** Enregistre ou efface les pieds des emplacements donnés. */
function ecrirePieds(
  implantation: Implantation,
  choisis: Emplacement[],
  pied: { habillage: HabillagePieds | null } | null,
): Implantation {
  const points = [...implantation.points]
  for (const { file, refs } of choisis) {
    // Un pied d'angle n'est enregistré qu'une fois, sur le premier pan, et retiré des deux.
    refs.forEach(({ point, d }, rang) => {
      const autres = (points[point].pieds ?? []).filter((p) => p.file !== file || !proche(p.d, d))
      const pieds =
        pied && rang === 0
          ? [...autres, { file, d: Number(d.toFixed(3)), habillage: pied.habillage ?? undefined }]
          : autres
      points[point] = { ...points[point], pieds: pieds.length ? pieds : undefined }
    })
  }
  return { ...implantation, points }
}

/** Pose une paire de pieds, côté rue et côté bâtiment, à la distance d d'un pan. */
export function placerPied(
  implantation: Implantation,
  pan: number,
  d: number,
  habillages: Partial<Record<Pied['file'], HabillagePieds | null>> = {},
): Implantation {
  const s = segments(implantation)[pan]
  const occupe = emplacements(implantation).some((e) => e.refs.some((r) => r.pan === pan && Math.abs(r.d - d) < ENTRE_PIEDS_M))
  if (!s || occupe || !posable(implantation, pan, d)) return implantation
  const points = [...implantation.points]
  const nouveaux = DEUX_FILES.map((file) => {
    // Posé au milieu d'un habillage tendu, le pied en fait partie.
    const tendu = s.a.liaisons?.find((l) => l.cote === file && l.d < d && l.f > d)
    return { file, d, habillage: habillages[file] ?? tendu?.habillage ?? undefined }
  })
  points[s.i] = { ...points[s.i], pieds: [...(points[s.i].pieds ?? []), ...nouveaux] }
  return { ...implantation, points }
}

/** Retire un pied, ou, avec seul = false, la paire : le pied et celui d'en face. */
export function retirerPied(implantation: Implantation, pied: Emplacement, seul = false): Implantation {
  const liste = emplacements(implantation)
  const retires = seul ? [pied] : paire(liste, pied)
  const cles = new Set(retires.map((e) => e.cle))
  const touchees = liens(implantation, liste).filter((l) => l.habillage && (cles.has(l.de.cle) || cles.has(l.a.cle)))
  let suite = implantation
  for (const lien of touchees) {
    // Un habillage qui passait par ce pied, des deux côtés, continue sans lui.
    const traverse = touchees.some(
      (autre) =>
        autre !== lien && autre.cote === lien.cote && autre.pan === lien.pan && autre.habillage === lien.habillage &&
        (proche(autre.debut, lien.fin) || proche(autre.fin, lien.debut)),
    )
    if (lien.cote === 'travers' || !traverse) suite = couvrir(suite, lien, null)
  }
  return ecrirePieds(suite, retires, null)
}

/** Vrai si le pied a son vis-à-vis, de l'autre côté de l'échafaudage. */
export const aSonVisAVis = (liste: Emplacement[], pied: Emplacement) => paire(liste, pied).some((e) => e.file !== pied.file)

/** Repose le pied d'en face d'un pied resté seul. */
export function completerPaire(implantation: Implantation, pied: Emplacement): Implantation {
  if (aSonVisAVis(emplacements(implantation), pied)) return implantation
  const { point, d } = pied.refs[0]
  const autre = pied.file === 'rue' ? 'batiment' : 'rue'
  const points = [...implantation.points]
  points[point] = { ...points[point], pieds: [...(points[point].pieds ?? []), { file: autre, d: Number(d.toFixed(3)) }] }
  return { ...implantation, points }
}

/** Déplace un pied et celui d'en face ; leurs habillages les suivent. */
export function deplacerPied(implantation: Implantation, pied: Emplacement, pan: number, d: number): Implantation {
  const retires = paire(emplacements(implantation), pied)
  const habillages = Object.fromEntries(retires.map((e) => [e.file, e.habillage]))
  const ancien = pied.refs.find((r) => r.pan === pan)
  const libre = !emplacements(implantation).some(
    (e) => !retires.some((r) => r.cle === e.cle) && e.refs.some((r) => r.pan === pan && Math.abs(r.d - d) < ENTRE_PIEDS_M),
  )
  if (!libre || !posable(implantation, pan, d) || (ancien && ancien.d === d)) return implantation
  if (!ancien) return placerPied(retirerPied(implantation, pied), pan, d, habillages)

  // Sur le même pan, les habillages qui aboutissaient à ce pied l'accompagnent.
  const points = [...implantation.points]
  const point = ancien.point
  const liaisons = points[point].liaisons?.map((l) =>
    l.cote === 'travers'
      ? proche(l.d, ancien.d) ? { ...l, d, f: d } : l
      : { ...l, d: proche(l.d, ancien.d) ? d : l.d, f: proche(l.f, ancien.d) ? d : l.f },
  )
  points[point] = { ...points[point], liaisons: liaisons?.filter((l) => l.cote === 'travers' || l.f > l.d + MEME_M) }
  return placerPied(ecrirePieds({ ...implantation, points }, retires, null), pan, d, habillages)
}

/** Place une paire à chaque séparation de travée : une base que le client ajuste. */
export function preplacer(implantation: Implantation): Implantation {
  return segments(implantation).reduce((suite, s, pan) => {
    let cumul = 0
    const separations = [0, ...largeursTravees(s.longueur, implantation.largeurTravee).map((l) => (cumul += l))]
    return separations.reduce((courante, d) => placerPied(courante, pan, Number(d.toFixed(3))), suite)
  }, implantation)
}

/** Emplacement proposé pour un pied de plus : un bout libre, sinon le plus grand vide. */
export function emplacementLibre(implantation: Implantation): { pan: number; d: number } | null {
  const liste = emplacements(implantation)
  const vides = segments(implantation).flatMap((s, pan) => {
    const pris = liste.flatMap((e) => e.refs.filter((r) => r.pan === pan).map((r) => r.d))
    const bouts = [0, Number(s.longueur.toFixed(3))].filter((d) => !pris.some((p) => proche(p, d)))
    const jalons = [...new Set([0, ...pris, s.longueur])].sort((a, b) => a - b)
    return [
      ...bouts.map((d) => ({ pan, d, taille: Infinity })),
      ...jalons.slice(1).map((fin, k) => ({ pan, d: accrocher(implantation, pan, (jalons[k] + fin) / 2), taille: fin - jalons[k] })),
    ]
  })
  const possibles = vides.filter(
    (v) => v.taille > 2 * ENTRE_PIEDS_M && placerPied(implantation, v.pan, v.d) !== implantation,
  )
  return possibles.sort((a, b) => b.taille - a.taille)[0] ?? null
}

export const toutRetirer = (implantation: Implantation): Implantation => ({
  ...implantation,
  points: implantation.points.map((p) => ({ ...p, pieds: undefined, liaisons: undefined })),
})

/** Habille des pieds posés ; null retire l'habillage. */
export function habillerPieds(implantation: Implantation, choisis: Emplacement[], habillage: HabillagePieds | null): Implantation {
  const cles = new Set(choisis.map((e) => e.cle))
  // Un pied qui change d'habillage quitte les liaisons de l'ancien.
  const quittees = liens(implantation).filter(
    (l) => l.habillage && l.habillage !== habillage && (cles.has(l.de.cle) || cles.has(l.a.cle)),
  )
  return ecrirePieds(delier(implantation, quittees), choisis, { habillage })
}

/** Réunit des intervalles par un habillage, qui habille aussi les pieds de leurs bouts. */
export function relier(implantation: Implantation, choisis: Lien[], habillage: HabillagePieds): Implantation {
  const bouts = new Map(choisis.flatMap((l) => [l.de, l.a]).map((e) => [e.cle, e]))
  const tendu = choisis.reduce((suite, lien) => couvrir(suite, lien, habillage), implantation)
  return ecrirePieds(tendu, [...bouts.values()], { habillage })
}

/** Défait des liaisons ; les pieds restent posés et habillés. */
export const delier = (implantation: Implantation, choisis: Lien[]) =>
  choisis.reduce((suite, lien) => couvrir(suite, lien, null), implantation)

/**
 * Intervalles qui vont d'un pied à un autre : tous ceux qui les séparent sur la
 * même file, ou la traverse s'ils se font face. Vide s'ils ne sont pas alignés.
 */
export function chemin(tous: Lien[], de: Emplacement, a: Emplacement): Lien[] {
  if (de.cle === a.cle) return []
  if (de.file !== a.file) {
    return tous.filter((l) => l.cote === 'travers' && [l.de.cle, l.a.cle].includes(de.cle) && [l.de.cle, l.a.cle].includes(a.cle))
  }
  for (const u of de.refs) {
    const v = a.refs.find((r) => r.pan === u.pan)
    if (!v) continue
    const [bas, haut] = u.d < v.d ? [u.d, v.d] : [v.d, u.d]
    return tous.filter((l) => l.cote === de.file && l.pan === u.pan && l.debut >= bas - MEME_M && l.fin <= haut + MEME_M)
  }
  return []
}

// ── Ce qui accompagne la demande ───────────────────────────────────────────

/** null quand la toile démarre trop bas pour que les pieds se posent. */
export interface PiedsDemande {
  profondeur: number
  positions: Array<{ pan: number; file: Pied['file']; distance: number; habillage: HabillagePieds | null }>
  liaisons: Array<{ pan: number; cote: Liaison['cote']; debut: number; fin: number; habillage: HabillagePieds }>
}

/** Liaisons posées, les intervalles qui se suivent étant réunis en un seul tronçon. */
function troncons(tous: Lien[]): PiedsDemande['liaisons'] {
  const liste: PiedsDemande['liaisons'] = []
  const posees = tous.filter((l) => l.habillage)
  posees.sort((u, v) => u.pan - v.pan || u.cote.localeCompare(v.cote) || u.debut - v.debut)
  for (const { pan, cote, debut, fin, habillage } of posees) {
    const dernier = liste[liste.length - 1]
    if (
      cote !== 'travers' && dernier && dernier.pan === pan + 1 && dernier.cote === cote &&
      dernier.habillage === habillage && proche(dernier.fin, debut)
    ) {
      dernier.fin = Number(fin.toFixed(2))
    } else {
      liste.push({ pan: pan + 1, cote, debut: Number(debut.toFixed(2)), fin: Number(fin.toFixed(2)), habillage: habillage! })
    }
  }
  return liste
}

export function piedsPourDemande(implantation: Implantation): PiedsDemande | null {
  if (!piedsAccessibles(implantation)) return null
  const longueurs = segments(implantation).map((s) => distance(s.a, s.b))
  return {
    profondeur: implantation.profondeur,
    positions: emplacements(implantation).map(({ file, habillage, refs: [ref] }) => ({
      pan: ref.pan + 1,
      file,
      distance: Number(Math.min(ref.d, longueurs[ref.pan]).toFixed(2)),
      habillage,
    })),
    liaisons: troncons(liens(implantation)),
  }
}

/** Longueur réunie par un habillage ; en travers, c'est la profondeur. */
export const longueurReliee = (pieds: PiedsDemande, habillage: HabillagePieds) =>
  pieds.liaisons
    .filter((l) => l.habillage === habillage)
    .reduce((total, l) => total + (l.cote === 'travers' ? pieds.profondeur : l.fin - l.debut), 0)

export const libellePieds = (nombre: number) => `${nombre} pied${nombre > 1 ? 's' : ''}`

/** « Châssis bois sur 4 pieds » ; null tant qu'aucun pied n'est habillé. */
export function resumeHabillage(pieds: PiedsDemande | null): string | null {
  const parties = HABILLAGES.flatMap(({ id, titre }) => {
    const nombre = pieds?.positions.filter((p) => p.habillage === id).length ?? 0
    const reliee = pieds ? longueurReliee(pieds, id) : 0
    return nombre
      ? [`${titre} sur ${libellePieds(nombre)}${reliee ? ` (${metres(Number(reliee.toFixed(2)))} reliés)` : ''}`]
      : []
  })
  return parties.length ? parties.join(', ') : null
}

export const libelleEmplacement = ({ file, refs: [ref] }: Emplacement) =>
  `Pan ${ref.pan + 1}, ${FILES[file]}, à ${metres(Number(ref.d.toFixed(2)))}`

