import { useSyncExternalStore } from 'react'

// Pièces et précisions que le client dépose avant ses coordonnées : plan
// d'échafaudage, photos du site et, avec l'option Graphisme, son projet
// graphique. Les fichiers restent en mémoire (le stockage de session ne sait
// pas les garder) : ils sont envoyés avec la demande, puis oubliés.

export type CategorieDepot = 'documents' | 'photo' | 'graphisme'

export interface FichierDepose {
  id: string
  categorie: CategorieDepot
  file: File
}

/** Mêmes formats et limites que le serveur, qui contrôle en plus le contenu. */
export const EXTENSIONS_ACCEPTEES = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'dwg', 'psd', 'eps', 'doc', 'docx', 'xls', 'xlsx', 'zip']
export const FORMATS_ACCEPTES = 'PDF, JPEG, PNG, WebP, DWG, PSD, EPS, Word, Excel, ZIP'
export const TAILLE_MAX_OCTETS = 10 * 1024 * 1024
export const FICHIERS_MAX = 20

const CLE_DESCRIPTION = 'echafaudageDescriptionGraphique'
const CLE_PROJET = 'echafaudageDescriptionProjet'

interface Etat {
  fichiers: FichierDepose[]
  descriptionGraphique: string
  /** Description libre du projet. */
  descriptionProjet: string
}

function lireTexte(cle: string): string {
  try {
    return window.sessionStorage.getItem(cle) ?? ''
  } catch {
    return ''
  }
}

function ecrireTexte(cle: string, texte: string) {
  try {
    window.sessionStorage.setItem(cle, texte)
  } catch {
    /* stockage indisponible : le texte reste en mémoire */
  }
}

let etat: Etat = {
  fichiers: [],
  descriptionGraphique: lireTexte(CLE_DESCRIPTION),
  descriptionProjet: lireTexte(CLE_PROJET),
}
const abonnes = new Set<() => void>()

function changer(suivant: Etat) {
  etat = suivant
  abonnes.forEach((notifier) => notifier())
}

export function useDepotEchafaudage(): Etat {
  return useSyncExternalStore(
    (notifier) => {
      abonnes.add(notifier)
      return () => abonnes.delete(notifier)
    },
    () => etat,
  )
}

export function ecrireDescriptionGraphique(texte: string) {
  ecrireTexte(CLE_DESCRIPTION, texte)
  changer({ ...etat, descriptionGraphique: texte })
}

export function ecrireDescriptionProjet(texte: string) {
  ecrireTexte(CLE_PROJET, texte)
  changer({ ...etat, descriptionProjet: texte })
}

export const formaterTaille = (octets: number) =>
  octets >= 1024 * 1024
    ? `${(octets / (1024 * 1024)).toFixed(1).replace('.0', '').replace('.', ',')} Mo`
    : `${Math.max(1, Math.round(octets / 1024))} Ko`

const extension = (nom: string) => nom.split('.').pop()?.toLowerCase() ?? ''

/** Ajoute les fichiers valides ; renvoie un message par fichier refusé. */
export function ajouterFichiers(categorie: CategorieDepot, candidats: File[]): string[] {
  const refus: string[] = []
  const retenus: FichierDepose[] = []
  for (const file of candidats) {
    if (!EXTENSIONS_ACCEPTEES.includes(extension(file.name))) {
      refus.push(`« ${file.name} » : format non accepté (${FORMATS_ACCEPTES}).`)
    } else if (file.size === 0) {
      refus.push(`« ${file.name} » : fichier vide.`)
    } else if (file.size > TAILLE_MAX_OCTETS) {
      refus.push(`« ${file.name} » : fichier trop lourd (${formaterTaille(TAILLE_MAX_OCTETS)} au maximum).`)
    } else if (
      [...etat.fichiers, ...retenus].some(
        (f) => f.categorie === categorie && f.file.name === file.name && f.file.size === file.size,
      )
    ) {
      refus.push(`« ${file.name} » : déjà ajouté.`)
    } else if (etat.fichiers.length + retenus.length >= FICHIERS_MAX) {
      refus.push(`« ${file.name} » : ${FICHIERS_MAX} fichiers au maximum.`)
    } else {
      retenus.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, categorie, file })
    }
  }
  if (retenus.length > 0) changer({ ...etat, fichiers: [...etat.fichiers, ...retenus] })
  return refus
}

export function retirerFichier(id: string) {
  changer({ ...etat, fichiers: etat.fichiers.filter((f) => f.id !== id) })
}

/** Les éléments graphiques n'ont de sens qu'avec l'option Graphisme. */
export function fichiersAEnvoyer(graphisme: boolean): FichierDepose[] {
  return etat.fichiers.filter((f) => graphisme || f.categorie !== 'graphisme')
}

export function viderDepot() {
  try {
    window.sessionStorage.removeItem(CLE_DESCRIPTION)
    window.sessionStorage.removeItem(CLE_PROJET)
  } catch {
    /* sans effet */
  }
  changer({ fichiers: [], descriptionGraphique: '', descriptionProjet: '' })
}
