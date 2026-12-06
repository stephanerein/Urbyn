import { getApiBase, resolveApiBase } from './apiBase'
import { ApiError } from './client'
import type { PatioChantier, PatioContact } from './ombrage'
import type { ToileId } from '../lib/echafaudage'
import type { FichierDemande } from './echafaudage'
import type { TypeFacade, TypePorte } from '../lib/facade'

// Demande de devis « habillage de façade » : décrite, sans chiffrage pour l'instant.

export interface DemandeFacade {
  facades: Array<{
    type: TypeFacade
    nom: string
    largeur: number
    hauteur: number
    bas: number
    /** Habillage de rue seulement (2 m de haut sauf sur mesure ; largeur : 1 m une porte simple, 2 m une double ou sur mesure) : position = distance depuis le bord gauche de la façade. */
    portes: Array<{ type: TypePorte; hauteur?: number; position: number }>
  }>
  options: { support: 'toile' | 'panneau'; toile?: ToileId; m1: boolean; demande_enseigne: boolean; graphisme: boolean }
  contact: PatioContact
  chantier: PatioChantier
  description_projet: string
  description_graphique: string
}

/** Envoie la demande de devis officiel avec les pièces déposées par le client. */
export async function submitDemandeFacade(
  demande: DemandeFacade,
  fichiers: FichierDemande[],
): Promise<{ id: number; fichiers: number }> {
  const form = new FormData()
  form.append('payload', JSON.stringify(demande))
  for (const { categorie, file } of fichiers) {
    form.append('fichiers', file, file.name)
    form.append('categories', categorie)
  }

  // Pas de Content-Type explicite : le navigateur pose lui-même la frontière multipart.
  await resolveApiBase()
  const response = await fetch(`${getApiBase()}/api/v1/facade/demandes`, { method: 'POST', body: form })
  if (!response.ok) {
    let message = "L'envoi de la demande a échoué."
    let code: string | undefined
    try {
      const body = await response.json()
      if (body.detail?.message) message = body.detail.message
      code = body.detail?.code
    } catch {
      /* réponse non JSON */
    }
    throw new ApiError(message, response.status, code)
  }
  return response.json()
}
