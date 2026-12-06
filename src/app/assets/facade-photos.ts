// Photos de réalisation illustrant les deux services de façade. Déposer le fichier dans
// `src/imports/` sous l'un de ces noms (n'importe quelle extension jpg, jpeg, png ou
// webp) : il apparaît sur la carte du service, sans autre modification. Tant qu'aucun
// fichier n'est déposé, la carte s'affiche sans photo.
//
//   facade-rue-realisation.<ext>   — façade de rue (châssis bois)
//   facade-mur-realisation.<ext>   — façade de mur (châssis aluminium)

const fichiers = import.meta.glob<string>('../../imports/facade-{rue,mur}-realisation.{jpg,jpeg,png,webp}', {
  eager: true,
  import: 'default',
})

const trouver = (nom: string): string | null => {
  const chemin = Object.keys(fichiers).find((c) => c.includes(`/${nom}.`))
  return chemin ? fichiers[chemin] : null
}

export const PHOTO_FACADE: Record<'rue' | 'mur', string | null> = {
  rue: trouver('facade-rue-realisation'),
  mur: trouver('facade-mur-realisation'),
}
