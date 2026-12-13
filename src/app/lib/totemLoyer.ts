// Loyer mensuel affiché en regard du prix d'acquisition des totems.
// Montants communiqués par Stéphane (barème de location), non issus du catalogue.
// Gabion et LIZ modèle bois 3 : aucun loyer communiqué, rien n'est affiché.

/** Arty et Caisson Bois partagent le même loyer, selon la largeur nominale du format. */
const LOYER_ARTY_CAISSON: Record<string, number> = { '80': 86, '120': 103, '160': 128, '200': 153 }

/** Modèles à format unique. */
const LOYER_FORMAT_UNIQUE: Record<string, number> = {
  'LIZ Modèle acier 3': 104,
  'LIZ Modèle acier 4': 123,
  'Sign-IZ': 71,
}

const FORMATS_ARTY_CAISSON = [80, 120, 160, 200]

/** Format nominal (80, 120, 160 ou 200) d'après la largeur du libellé « L 88,4 cm x … ». */
function formatNominal(dimensionsLabel: string | null | undefined): string | null {
  const largeur = dimensionsLabel?.match(/L\s*(\d+(?:[.,]\d+)?)/)?.[1]
  if (!largeur) return null
  const cm = Number(largeur.replace(',', '.'))
  const plusProche = FORMATS_ARTY_CAISSON.reduce((a, b) => (Math.abs(b - cm) < Math.abs(a - cm) ? b : a))
  // Les largeurs réelles dépassent le format nominal de 5 à 10 cm : au-delà, ce n'est pas un format connu.
  return Math.abs(plusProche - cm) <= 12 ? String(plusProche) : null
}

/** Loyer mensuel (€) d'un format de totem, ou null si aucun n'a été communiqué. */
export function loyerMensuelTotem(famille: string, dimensionsLabel?: string | null): number | null {
  if (famille === 'Arty' || famille === 'Caisson Bois') {
    const format = formatNominal(dimensionsLabel)
    return format ? LOYER_ARTY_CAISSON[format] ?? null : null
  }
  return LOYER_FORMAT_UNIQUE[famille] ?? null
}

/** Famille du catalogue d'après le nom d'un produit (« Totem Arty 120 », « Totem LIZ Modèle acier 3 faces »…). */
function familleDepuisNomProduit(nomProduit: string): string | null {
  const n = nomProduit.toLowerCase()
  if (n.includes('arty')) return 'Arty'
  if (n.includes('caisson')) return 'Caisson Bois'
  if (n.includes('sign-iz') || n.includes('sign iz')) return 'Sign-IZ'
  if (n.includes('liz') && n.includes('acier 3')) return 'LIZ Modèle acier 3'
  if (n.includes('liz') && n.includes('acier 4')) return 'LIZ Modèle acier 4'
  return null
}

/** Loyer mensuel (€) d'un produit identifié par son nom et ses dimensions, ou null. */
export function loyerMensuelProduit(nomProduit: string, dimensionsLabel?: string | null): number | null {
  const famille = familleDepuisNomProduit(nomProduit)
  return famille ? loyerMensuelTotem(famille, dimensionsLabel) : null
}
