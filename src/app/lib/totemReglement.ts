import type { CartItem } from '../context/CartContext'

// Étape intermédiaire entre « Estimer ma commande » et le panier : l'utilisateur choisit
// entre l'acquisition et la mise à disposition (mensualités). La commande en cours est
// conservée le temps de ce choix, puis ajoutée au panier.

export const DUREE_MISE_A_DISPOSITION_MOIS = 36

export const CHEMIN_REGLEMENT_TOTEM = '/habillage-urbain/totems/mode-de-reglement'

export type ModeReglementTotem = 'acquisition' | 'mise-a-disposition'

export interface CommandeTotemEnAttente {
  /** Lignes prêtes à être ajoutées au panier, en acquisition. */
  lignes: CartItem[]
  totemId: string
  produit: string
  quantite: number
  /** Loyer mensuel d'un totem (€ HT). */
  loyerMensuelUnitaire: number
  livraisonHT: number
  installationHT: number
  /** Totems déjà au panier, pour la remise volume. */
  totemsDejaAuPanier: number
  /** Page à rouvrir pour modifier la commande. */
  retour: string
}

const CLE = 'totemCommandeEnAttente'

export function memoriserCommandeTotem(commande: CommandeTotemEnAttente) {
  sessionStorage.setItem(CLE, JSON.stringify(commande))
}

export function lireCommandeTotem(): CommandeTotemEnAttente | null {
  try {
    const brut = sessionStorage.getItem(CLE)
    return brut ? (JSON.parse(brut) as CommandeTotemEnAttente) : null
  } catch {
    return null
  }
}

export function oublierCommandeTotem() {
  sessionStorage.removeItem(CLE)
}

/**
 * Lignes du panier selon le mode choisi. En mise à disposition, le totem n'est pas payé
 * maintenant : sa ligne est à 0 € et porte la mensualité ; les panneaux restent à payer.
 * Un identifiant distinct évite de fusionner avec un même totem pris en acquisition.
 */
export function lignesPourMode(commande: CommandeTotemEnAttente, mode: ModeReglementTotem): CartItem[] {
  if (mode === 'acquisition') {
    return commande.lignes.map((l) =>
      l.id === commande.totemId ? { ...l, details: { ...l.details, reglement: 'acquisition' } } : l,
    )
  }
  const idMad = `${commande.totemId}-mad`
  return commande.lignes.map((l) => {
    if (l.id === commande.totemId) {
      return {
        ...l,
        id: idMad,
        price: 0,
        details: {
          ...l.details,
          mode: 'location',
          reglement: 'mise-a-disposition',
          prixAcquisitionUnitaire: l.price,
          loyerMensuelUnitaire: commande.loyerMensuelUnitaire,
          dureeMois: DUREE_MISE_A_DISPOSITION_MOIS,
        },
      }
    }
    if (l.details?.forTotemId === commande.totemId) {
      return { ...l, id: `panels-for-${idMad}`, details: { ...l.details, forTotemId: idMad } }
    }
    return l
  })
}
