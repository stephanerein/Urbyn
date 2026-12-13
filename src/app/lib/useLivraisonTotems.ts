import { useEffect, useMemo, useState } from 'react'
import { quoteCart } from '../api/pricing'
import { cartLinesFromItems, pricingContextFromSession } from './orderPricing'
import { computeTotemShippingByOrigin, totemGroupKey } from './totemShipping'

// Livraison des totems : le montant retenu est celui du calcul serveur (distance routière
// depuis l'adresse de départ du fournisseur), le même que celui de « Estimer ma commande ».
// Le calcul local fournit le remplissage des camions, et le montant seulement à défaut de
// réponse du serveur.

type LigneLivraison = Parameters<typeof computeTotemShippingByOrigin>[0][number] & {
  quantity: number
  details?: Record<string, any>
}

interface Adresse {
  postalCode?: string
  city?: string
  country?: string
}

export function useLivraisonTotems(items: LigneLivraison[], adresse: Adresse | null | undefined) {
  const codePostal = adresse?.postalCode?.trim() ?? ''
  const ville = adresse?.city ?? ''
  const pays = adresse?.country || 'France'

  const totems = items.filter((i) => i.details?.itemType === 'totem')
  const local = computeTotemShippingByOrigin(totems, codePostal, pays)

  // Une requête par camionnage (fournisseur + départ) ; null si le serveur ne peut pas tout chiffrer.
  const demande = (() => {
    if (!codePostal || totems.length === 0) return null
    const groupes = new Map<string, LigneLivraison[]>()
    for (const t of totems) groupes.set(totemGroupKey(t), [...(groupes.get(totemGroupKey(t)) ?? []), t])
    const requetes = [...groupes].map(([cle, lignes]) => ({ cle, lignes: cartLinesFromItems(lignes as Parameters<typeof cartLinesFromItems>[0]), attendu: lignes.length }))
    if (requetes.some((r) => r.lignes.length !== r.attendu)) return null
    return JSON.stringify({
      requetes: requetes.map(({ cle, lignes }) => ({ cle, lignes })),
      contexte: pricingContextFromSession(codePostal, ville, pays),
    })
  })()

  const [reponse, setReponse] = useState<{ demande: string; montants: Record<string, number> | null } | null>(null)

  useEffect(() => {
    if (!demande) return
    let annule = false
    const { requetes, contexte } = JSON.parse(demande)
    Promise.all(
      requetes.map(async (r: { cle: string; lignes: Parameters<typeof quoteCart>[0]['lines'] }) => {
        const devis = await quoteCart({ lines: r.lignes, context: contexte })
        return [r.cle, devis.shipping] as const
      }),
    )
      .then((paires) => {
        if (!annule) setReponse({ demande, montants: Object.fromEntries(paires) })
      })
      .catch(() => {
        if (!annule) setReponse({ demande, montants: null })
      })
    return () => {
      annule = true
    }
  }, [demande])

  const aJour = reponse !== null && reponse.demande === demande
  const montants = aJour ? reponse.montants : null
  const enCours = demande !== null && !aJour

  const livraison = useMemo(() => {
    if (!montants) return local
    const groups = local.groups.map((g) => ({ ...g, shippingTotal: montants[g.groupKey] ?? g.shippingTotal }))
    const shippingTotal = Math.round(groups.reduce((s, g) => s + g.shippingTotal, 0) * 100) / 100
    return { ...local, groups, shippingTotal }
  }, [montants, JSON.stringify(local)])

  return { ...livraison, enCours }
}
