import type { ToileId } from './echafaudage'

// Habillage de façade : une seule façade par demande (le chiffrage ne porte que sur
// une façade), un rectangle de toile
// tendue sur un châssis, sans notion de profondeur.
//  - habillage de rue : châssis en bois ;
//  - habillage de mur : châssis en profilé aluminium.

export type TypeFacade = 'rue' | 'mur'

export const TYPES_FACADE: Array<{ id: TypeFacade; titre: string; chassis: string; description: string; points: string[] }> = [
  {
    id: 'rue',
    titre: 'Habillage de rue',
    chassis: 'Châssis en bois',
    description: 'Un habillage de façade : châssis en bois, sur lequel la toile est tendue.',
    points: [
      'La toile part obligatoirement du rez-de-chaussée (RDC).',
      'Possibilité d\'intégrer des portes de 2 m de haut, simples (1 m) ou double battant (2 m), ou une porte sur mesure dont vous choisissez la hauteur.',
    ],
  },
  {
    id: 'mur',
    titre: 'Habillage de mur',
    chassis: 'Châssis en profilé aluminium',
    description: 'Un habillage de façade : châssis en profilé aluminium, sur lequel la toile est tendue.',
    points: ['La toile peut partir d\'une hauteur au-dessus du sol : vous indiquez son départ.'],
  },
]

export type TypePorte = 'simple' | 'double' | 'surmesure'

/** Largeurs, en mètres : une porte double fait deux portes simples ; la porte sur mesure est une porte double. */
export const LARGEUR_PORTE_M = { simple: 1, double: 2, surmesure: 2 } as const
/** Hauteur d'une porte simple ou double, en mètres. Celle d'une porte sur mesure est saisie. */
export const HAUTEUR_PORTE_M = 2
/** Écart minimal entre deux portes, bord à bord, en mètres. */
export const ESPACE_PORTES_MIN_M = 1

export const TYPES_PORTE: Array<{ id: TypePorte; titre: string }> = [
  { id: 'simple', titre: 'Porte simple (1 m)' },
  { id: 'double', titre: 'Porte double battant (2 m)' },
  { id: 'surmesure', titre: 'Porte sur mesure' },
]

export const largeurPorte = (p: Pick<Porte, 'type'>) => LARGEUR_PORTE_M[p.type]

/** Hauteur de la porte ; 0 si une porte sur mesure n'a pas encore de hauteur. */
export const hauteurPorte = (p: Pick<Porte, 'type' | 'hauteur'>) =>
  p.type === 'surmesure' ? (p.hauteur ?? 0) : HAUTEUR_PORTE_M

/** Porte d'un habillage de rue, posée au sol. Ses mesures sont en mètres. */
export interface Porte {
  id: string
  type: TypePorte
  /** Saisie pour une porte sur mesure seulement : 2 m sinon. Jamais supérieure à la hauteur de la façade. */
  hauteur: number | null
  /** Distance entre le bord gauche de la façade et le bord gauche de la porte. */
  position: number
}

export const PORTES_MAX = 10

export interface Facade {
  id: string
  type: TypeFacade
  nom: string
  /** Mesures en mètres ; null tant que le client ne les a pas saisies. */
  largeur: number | null
  hauteur: number | null
  /** Départ : hauteur du bas de la toile par rapport au sol. Toujours 0 pour un habillage de rue. */
  bas: number
  /** Portes, pour un habillage de rue seulement. */
  portes: Porte[]
}

/** Bornes de saisie, alignées sur celles du serveur. */
export const LARGEUR_MIN_M = 0.5
export const LARGEUR_MAX_M = 100
export const HAUTEUR_MIN_M = 0.5
export const HAUTEUR_MAX_M = 40
/** Une seule façade par demande ; la liste est conservée pour pouvoir relever cette limite. */
export const FACADES_MAX = 1

export const nouvelleFacade = (type: TypeFacade = 'rue'): Facade => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  type,
  nom: '',
  largeur: null,
  hauteur: null,
  bas: 0,
  portes: [],
})

/** Les portes ne concernent que les façades de rue. */
export const portesDe = (f: Facade): Porte[] => (f.type === 'rue' ? f.portes : [])

/** Écart libre entre deux portes, bord à bord ; négatif si elles se chevauchent. */
export const ecartPortes = (a: Porte, b: Porte) =>
  Math.max(b.position - (a.position + largeurPorte(a)), a.position - (b.position + largeurPorte(b)))

/**
 * Nouvelle porte, posée à la première place libre : à gauche si possible, sinon après une
 * porte existante, en respectant l'écart minimal entre portes et la largeur de la façade.
 * Null s'il n'y a plus de place dans la façade.
 */
export function nouvellePorte(existantes: Porte[], type: TypePorte = 'simple', largeurFacade: number | null = null): Porte | null {
  const porte: Porte = { id: `p${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, type, hauteur: null, position: 0 }
  const candidates = [0, ...existantes.map((p) => p.position + largeurPorte(p) + ESPACE_PORTES_MIN_M)].sort((a, b) => a - b)
  const libre = candidates.find((position) => {
    const essai = { ...porte, position }
    return (
      (largeurFacade === null || position + largeurPorte(essai) <= largeurFacade + 1e-6) &&
      existantes.every((p) => ecartPortes(p, essai) >= ESPACE_PORTES_MIN_M - 1e-6)
    )
  })
  if (libre === undefined) return largeurFacade === null ? { ...porte, position: arrondi(candidates[candidates.length - 1]) } : null
  return { ...porte, position: arrondi(libre) }
}

/**
 * Panneaux bois du châssis d'un habillage de rue (OSB de 2,5 m × 1,25 m posés debout, comme
 * pour l'ONMT) : ils montent à 2 m au minimum et 2,5 m au maximum, sous la toile.
 */
export const HAUTEUR_PANNEAU_MIN_M = 2
export const HAUTEUR_PANNEAU_MAX_M = 2.5
export const LARGEUR_PANNEAU_M = 1.25

/**
 * Hauteur des panneaux bois du châssis : 2,5 m, ou celle de la palissade si elle est moins haute
 * (la palissade mesure 2 m au minimum). Au-dessus des panneaux, la toile est tendue sur l'ossature.
 */
export const hauteurPanneaux = (f: Pick<Facade, 'hauteur'>) => Math.min(HAUTEUR_PANNEAU_MAX_M, f.hauteur ?? 0)

export const arrondi = (v: number) => Math.round(v * 100) / 100

const fr = (v: number) => v.toLocaleString('fr-FR')

export const nomFacade = (facade: Facade, rang: number) =>
  facade.nom.trim() || (FACADES_MAX === 1 ? TYPES_FACADE.find((t) => t.id === facade.type)!.titre : `Façade ${rang + 1}`)

/** Message d'erreur d'une porte de la façade, ou null. `rang` : numéro de la porte, à partir de 1. */
export function erreurPorte(f: Facade, p: Porte, rang: number): string | null {
  const nom = `Porte ${rang}`
  if (f.largeur === null || f.hauteur === null) return null
  if (p.type === 'surmesure' && (p.hauteur === null || p.hauteur <= 0)) return `${nom} : indiquez sa hauteur.`
  if (hauteurPorte(p) > f.hauteur + 1e-6) {
    return `${nom} : sa hauteur (${fr(hauteurPorte(p))} m) ne peut pas dépasser celle de la palissade (${fr(f.hauteur)} m).`
  }
  if (p.position < 0 || p.position + largeurPorte(p) > f.largeur + 1e-6) {
    return `${nom} : elle doit tenir dans la largeur de la façade (${fr(f.largeur)} m).`
  }
  return null
}

/** Message d'erreur de la façade, ou null si elle est complète et dans les limites. */
export function erreurFacade(f: Facade): string | null {
  if (f.largeur === null || f.largeur < LARGEUR_MIN_M || f.largeur > LARGEUR_MAX_M) {
    return `Indiquez une largeur de ${fr(LARGEUR_MIN_M)} à ${fr(LARGEUR_MAX_M)} m.`
  }
  if (f.hauteur === null || f.hauteur < HAUTEUR_MIN_M || f.hauteur > HAUTEUR_MAX_M) {
    return `Indiquez une hauteur de ${fr(HAUTEUR_MIN_M)} à ${fr(HAUTEUR_MAX_M)} m.`
  }
  if (f.type === 'rue' && f.hauteur < HAUTEUR_PANNEAU_MIN_M - 1e-6) {
    return `La palissade d'un habillage de rue mesure au moins ${fr(HAUTEUR_PANNEAU_MIN_M)} m de haut.`
  }
  if (f.bas < 0 || f.bas + f.hauteur > HAUTEUR_MAX_M + 1e-6) {
    return `Le départ plus la hauteur de la toile ne dépassent pas ${fr(HAUTEUR_MAX_M)} m.`
  }
  const portes = portesDe(f)
  for (let i = 0; i < portes.length; i++) {
    const erreur = erreurPorte(f, portes[i], i + 1)
    if (erreur) return erreur
    for (let j = 0; j < i; j++) {
      const a = portes[j]
      const b = portes[i]
      if (ecartPortes(a, b) < ESPACE_PORTES_MIN_M - 1e-6) {
        return `Les portes ${j + 1} et ${i + 1} doivent être espacées d'au moins ${fr(ESPACE_PORTES_MIN_M)} m.`
      }
    }
  }
  return null
}

/** Erreur d'espacement entre portes, affichée dès la saisie (null si elles sont assez espacées). */
export function erreurEspacePortes(f: Facade): string | null {
  const portes = portesDe(f)
  for (let i = 0; i < portes.length; i++) {
    for (let j = 0; j < i; j++) {
      if (ecartPortes(portes[j], portes[i]) < ESPACE_PORTES_MIN_M - 1e-6) {
        return `Les portes ${j + 1} et ${i + 1} doivent être espacées d'au moins ${fr(ESPACE_PORTES_MIN_M)} m.`
      }
    }
  }
  return null
}

/**
 * Position la plus proche de celle souhaitée qui respecte la largeur de la façade et l'écart
 * minimal avec les autres portes, qu'une porte ne peut pas enjamber.
 */
export function positionPorteContrainte(f: Facade, porteId: string, souhaitee: number): number {
  const porte = f.portes.find((p) => p.id === porteId)
  if (!porte || f.largeur === null) return souhaitee
  let bas = 0
  let haut = f.largeur - largeurPorte(porte)
  for (const autre of portesDe(f)) {
    if (autre.id === porteId) continue
    if (autre.position < porte.position) bas = Math.max(bas, autre.position + largeurPorte(autre) + ESPACE_PORTES_MIN_M)
    else haut = Math.min(haut, autre.position - largeurPorte(porte) - ESPACE_PORTES_MIN_M)
  }
  if (bas > haut) return porte.position
  return Math.min(Math.max(souhaitee, bas), haut)
}

export const facadesCompletes = (facades: Facade[]) => facades.length > 0 && facades.every((f) => erreurFacade(f) === null)

export const surfaceFacade = (f: Facade) => (f.largeur ?? 0) * (f.hauteur ?? 0)
export const surfaceTotale = (facades: Facade[]) => facades.reduce((somme, f) => somme + surfaceFacade(f), 0)

// --- Services choisis -------------------------------------------------------

/** Support imprimé d'un habillage de rue : toile tendue sur un châssis en bois, ou panneaux imprimés (sans bois). */
export type SupportRue = 'toile' | 'panneau'

export const SUPPORTS_RUE: Array<{ id: SupportRue; titre: string; description: string }> = [
  {
    id: 'toile',
    titre: 'Toile imprimée',
    description: 'Une toile imprimée grand format, tendue sur le châssis en bois et ses panneaux bois.',
  },
  {
    id: 'panneau',
    titre: 'Panneau imprimé',
    description: 'Le visuel est imprimé sur des panneaux de 2 m × 3 m au maximum, quelle que soit leur orientation.',
  },
]

/** Dimensions maximales d'un panneau imprimé, en mètres, dans un sens ou dans l'autre. */
export const PANNEAU_IMPRIME_PETIT_COTE_M = 2
export const PANNEAU_IMPRIME_GRAND_COTE_M = 3

/**
 * Découpe indicative d'une palissade en panneaux imprimés : le sens (2 × 3 m ou 3 × 2 m) qui
 * demande le moins de panneaux, puis le moins de joints. Les panneaux sont de tailles égales.
 */
export function decoupePanneauxImprimes(largeur: number, hauteur: number) {
  const sens = [
    [PANNEAU_IMPRIME_PETIT_COTE_M, PANNEAU_IMPRIME_GRAND_COTE_M],
    [PANNEAU_IMPRIME_GRAND_COTE_M, PANNEAU_IMPRIME_PETIT_COTE_M],
  ].map(([l, h]) => ({ colonnes: Math.max(1, Math.ceil(largeur / l - 1e-9)), lignes: Math.max(1, Math.ceil(hauteur / h - 1e-9)) }))
  const [choix] = sens.sort((a, b) => a.colonnes * a.lignes - b.colonnes * b.lignes || a.colonnes + a.lignes - (b.colonnes + b.lignes))
  return { ...choix, nombre: choix.colonnes * choix.lignes }
}

/** Au-dessus de cette hauteur de palissade, la toile imprimée est recommandée pour des raisons esthétiques. */
export const HAUTEUR_RECOMMANDATION_TOILE_M = 3

export interface SelectionFacade {
  /** Habillage de rue seulement : toile imprimée ou panneau imprimé. */
  supportRue: SupportRue | null
  /** Service choisi : habillage de rue (châssis bois) ou de mur (châssis aluminium). */
  typeFacade: TypeFacade | null
  /** Service facultatif : Urbanize se charge de la demande d'enseigne temporaire. */
  demandeEnseigne: boolean
  /** Graphisme (conception, puis exécution) demandé ; défini avec le client. */
  graphisme: boolean
  toile: ToileId | null
  /** Option M1 (réaction au feu). */
  m1: boolean
}

const CLE_SELECTION = 'facadeSelection'
const CLE_FACADES = 'facadeDescription'
const SELECTION_VIDE: SelectionFacade = { supportRue: null, typeFacade: null, demandeEnseigne: false, graphisme: false, toile: 'pleine', m1: false }

function lire<T>(cle: string): unknown {
  if (typeof window === 'undefined') return null
  try {
    const brut = window.sessionStorage.getItem(cle)
    return brut ? (JSON.parse(brut) as T) : null
  } catch {
    return null
  }
}

function ecrire(cle: string, valeur: unknown) {
  try {
    window.sessionStorage.setItem(cle, JSON.stringify(valeur))
  } catch {
    /* stockage indisponible : la saisie reste valable pour la page courante */
  }
}

export function lireSelectionFacade(): SelectionFacade {
  const s = lire<Partial<SelectionFacade>>(CLE_SELECTION) as Partial<SelectionFacade> | null
  if (!s) return SELECTION_VIDE
  return {
    supportRue: s.supportRue === 'toile' || s.supportRue === 'panneau' ? s.supportRue : null,
    typeFacade: s.typeFacade === 'rue' || s.typeFacade === 'mur' ? s.typeFacade : null,
    demandeEnseigne: s.demandeEnseigne === true,
    graphisme: s.graphisme === true,
    // Seule la toile pleine est proposée : le client coche seulement l'option M1.
    toile: 'pleine',
    m1: s.m1 === true,
  }
}

/** Habillage de rue sur panneaux imprimés : ni toile ni bois. */
export const estPanneau = (s: Pick<SelectionFacade, 'typeFacade' | 'supportRue'>) =>
  s.typeFacade === 'rue' && s.supportRue === 'panneau'

/** Les choix obligatoires des services sont faits : type d'habillage et, pour la rue, son support. */
export const selectionFaite = (s: SelectionFacade) =>
  s.typeFacade !== null && (s.typeFacade === 'rue' ? s.supportRue !== null : true)

export const ecrireSelectionFacade = (s: SelectionFacade) => ecrire(CLE_SELECTION, s)

const mesure = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)

export function lireFacades(): Facade[] {
  const brut = lire<unknown[]>(CLE_FACADES)
  if (!Array.isArray(brut)) return []
  return brut
    .filter((f): f is Record<string, unknown> => typeof f === 'object' && f !== null)
    .slice(0, FACADES_MAX)
    .map((f) => ({
      id: typeof f.id === 'string' ? f.id : nouvelleFacade().id,
      type: f.type === 'mur' ? ('mur' as const) : ('rue' as const),
      nom: typeof f.nom === 'string' ? f.nom.slice(0, 80) : '',
      largeur: mesure(f.largeur),
      hauteur: mesure(f.hauteur),
      // La toile d'un habillage de rue part obligatoirement du RDC.
      bas: f.type === 'mur' ? (mesure(f.bas) ?? 0) : 0,
      portes: (Array.isArray(f.portes) ? f.portes : [])
        .filter((p): p is Record<string, unknown> => typeof p === 'object' && p !== null)
        .slice(0, PORTES_MAX)
        .map((p) => ({
          id: typeof p.id === 'string' ? p.id : nouvellePorte([])!.id,
          type: p.type === 'double' || p.type === 'surmesure' ? p.type : ('simple' as const),
          hauteur: p.type === 'surmesure' ? mesure(p.hauteur) : null,
          position: mesure(p.position) ?? 0,
        })),
    }))
}

export const ecrireFacades = (facades: Facade[]) => ecrire(CLE_FACADES, facades)

/** Page de description de chaque habillage : deux produits qui se configurent différemment. */
export const CHEMIN_DESCRIPTION: Record<TypeFacade, string> = {
  rue: '/habillage-urbain/facades/habillage-de-rue',
  mur: '/habillage-urbain/facades/habillage-de-mur',
}
