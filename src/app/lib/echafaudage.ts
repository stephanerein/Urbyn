// Sélection du client pour l'habillage d'échafaudage.

export type PoseId = 'sans-cadre' | 'cadre-deporte'
export type ToileId = 'pleine' | 'microperforee'

export interface SelectionEchafaudage {
  // La mise en place est obligatoire : elle n'est pas un choix.
  /** Service facultatif : Urbanize se charge de la demande d'enseigne temporaire. */
  demandeEnseigne: boolean
  /** Solution retenue sur la page de chiffrage, après lecture des deux solutions chiffrées. */
  pose: PoseId | null
  toile: ToileId | null
  /** Option M1 (réaction au feu), possible sur les deux toiles. */
  m1: boolean
}

/** Contenu de la mise en place, prestation initiale et obligatoire. */
export const MISE_EN_PLACE = [
  'Repérage sur site',
  "Identification des contraintes d'intervention (co-activité)",
  "Rédaction d'un protocole de prêt d'échafaudage",
  'Identification du calepinage pour le graphisme',
]

export const POSES: Array<{ id: PoseId; titre: string; description: string; avertissement?: string }> = [
  {
    id: 'sans-cadre',
    titre: 'Toile sur échafaudage, sans cadre',
    description: "La toile est fixée directement sur l'échafaudage.",
    avertissement: "Un échafaudage comporte des colliers d'assemblage, potentiellement visibles.",
  },
  {
    id: 'cadre-deporte',
    titre: "Toile avec fourniture d'un cadre déporté",
    description: "Un cadre est fourni et déporté par rapport à l'échafaudage : la toile est tendue sur ce cadre.",
  },
]

export const TOILES: Array<{ id: ToileId; titre: string; description: string }> = [
  {
    id: 'pleine',
    titre: 'Toile pleine',
    description: 'Densité de 450 g/m². Surface continue, pour un rendu couleur exceptionnel.',
  },
  {
    id: 'microperforee',
    titre: 'Toile microperforée (mesh)',
    description: 'Densité de 330 g/m². Laisse passer une partie de la lumière et limite la prise au vent.',
  },
]

const CLE = 'echafaudageSelection'
const VIDE: SelectionEchafaudage = { demandeEnseigne: false, pose: null, toile: null, m1: false }

export function lireSelection(): SelectionEchafaudage {
  if (typeof window === 'undefined') return VIDE
  try {
    const brut = window.sessionStorage.getItem(CLE)
    if (!brut) return VIDE
    const s = JSON.parse(brut) as SelectionEchafaudage
    return {
      demandeEnseigne: s.demandeEnseigne === true,
      pose: POSES.some((p) => p.id === s.pose) ? s.pose : null,
      toile: TOILES.some((t) => t.id === s.toile) ? s.toile : null,
      m1: s.m1 === true,
    }
  } catch {
    return VIDE
  }
}

export function ecrireSelection(selection: SelectionEchafaudage) {
  try {
    window.sessionStorage.setItem(CLE, JSON.stringify(selection))
  } catch {
    /* stockage indisponible : la sélection reste valable pour la page courante */
  }
}

/** Options choisies après l'estimation ; la solution retenue est la pose de la sélection. */
export interface OptionsChiffrage {
  /** Dépose de la toile sans cadre ; toujours comprise avec le cadre déporté. */
  depose: boolean
  /** Boisage (lambourdes), solution sans cadre uniquement. */
  boisage: boolean
  /** Graphisme (conception, puis exécution) demandé ; chiffré à part. */
  graphisme: boolean
  /** Urbanize règle les fournisseurs et facture le tout. */
  priseEnChargeGlobale: boolean
}

const CLE_OPTIONS = 'echafaudageChiffrage'
const OPTIONS_DEFAUT: OptionsChiffrage = {
  depose: true,
  boisage: false,
  graphisme: false,
  priseEnChargeGlobale: false,
}

export function lireOptionsChiffrage(): OptionsChiffrage {
  if (typeof window === 'undefined') return OPTIONS_DEFAUT
  try {
    const brut = window.sessionStorage.getItem(CLE_OPTIONS)
    if (!brut) return OPTIONS_DEFAUT
    const o = JSON.parse(brut) as Partial<OptionsChiffrage>
    return {
      depose: o.depose !== false,
      boisage: o.boisage === true,
      graphisme: o.graphisme === true,
      priseEnChargeGlobale: o.priseEnChargeGlobale === true,
    }
  } catch {
    return OPTIONS_DEFAUT
  }
}

export function ecrireOptionsChiffrage(options: OptionsChiffrage) {
  try {
    window.sessionStorage.setItem(CLE_OPTIONS, JSON.stringify(options))
  } catch {
    /* stockage indisponible : les options restent valables pour la page courante */
  }
}

export const euros = (v: number) =>
  `${v.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })} €`

export const fourchetteEuros = (bas: number, haut: number) => `${euros(bas).replace(' €', '')} à ${euros(haut)} HT`

/** Coût du dispositif : une fourchette, ou un montant ferme en prise en charge globale. */
export const montantDispositif = (d: { fourchette_basse: number; fourchette_haute: number; montant_ferme: number | null }) =>
  d.montant_ferme === null ? fourchetteEuros(d.fourchette_basse, d.fourchette_haute) : `${euros(d.montant_ferme)} HT`
