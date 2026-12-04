// Sélection du client pour l'habillage d'échafaudage.

export type PoseId = 'sans-cadre' | 'cadre-deporte'
export type ToileId = 'pleine' | 'microperforee'

export interface SelectionEchafaudage {
  // La mise en place est obligatoire : elle n'est pas un choix.
  /** Service facultatif : Urbanize se charge de la demande d'enseigne temporaire. */
  demandeEnseigne: boolean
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
    description: 'Surface continue, pour un visuel dense.',
  },
  {
    id: 'microperforee',
    titre: 'Toile microperforée',
    description: 'Laisse passer une partie de la lumière et limite la prise au vent.',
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

const DESTINATAIRE = 'info@urbanize.site'

/** Message prérempli reprenant la sélection et l'échafaudage décrit, ouvert dans la messagerie du client. */
export function lienEnvoi(selection: SelectionEchafaudage, echafaudage: string[]): string {
  const pose = POSES.find((p) => p.id === selection.pose)?.titre ?? '—'
  const toile = TOILES.find((t) => t.id === selection.toile)?.titre ?? '—'
  const corps = [
    'Bonjour,',
    '',
    "Je souhaite un devis pour un habillage d'échafaudage :",
    '- Mise en place :',
    ...MISE_EN_PLACE.map((prestation) => `    . ${prestation}`),
    `- Demande d'enseigne temporaire : ${selection.demandeEnseigne ? 'oui' : 'non'}`,
    `- Pose : ${pose}`,
    `- Toile : ${toile}`,
    `- Option M1 : ${selection.m1 ? 'oui' : 'non'}`,
    '',
    'Mon échafaudage :',
    ...echafaudage,
    '',
    'Adresse du chantier :',
    'Date souhaitée :',
    '',
    'Mes coordonnées :',
  ].join('\n')
  const sujet = "Habillage d'échafaudage — demande de devis"
  return `mailto:${DESTINATAIRE}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`
}
