import {
  departsPan,
  metres,
  metresCarres,
  segments,
  sommetsPan,
  surface,
  surfacePan,
  type Implantation,
} from '../../lib/echafaudageModele';

const arrondi = (v: number) => Number(v.toFixed(2));

/** « 8 m × 6 m = 48 m² » quand la toile a partout la même hauteur. */
function resume(implantation: Implantation, pan: number) {
  const departs = departsPan(implantation, pan);
  const hauteurs = sommetsPan(implantation, pan).map((sommet, k) => arrondi(sommet - departs[k]));
  const aire = metresCarres(surfacePan(implantation, pan));
  return hauteurs.every((h) => h === hauteurs[0])
    ? `${metres(arrondi(segments(implantation)[pan].longueur))} × ${metres(hauteurs[0])} = ${aire}`
    : `${aire}, toile de ${metres(Math.min(...hauteurs))} à ${metres(Math.max(...hauteurs))} de haut`;
}

/** Surfaces de toile par pan, sous le modèle en volume. Pas de détail par travée. */
export function SurfacesPans({ implantation }: { implantation: Implantation }) {
  const liste = segments(implantation);
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-200 pt-3 text-xs text-black">
      {liste.map((_, i) => (
        <li key={i}>
          <span className="font-medium">Pan {i + 1} :</span> {resume(implantation, i)}
        </li>
      ))}
      {liste.length > 1 && (
        <li>
          <span className="font-medium">Total :</span> {metresCarres(surface(implantation))}
        </li>
      )}
    </ul>
  );
}
