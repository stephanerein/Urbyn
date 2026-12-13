import { Minus, Plus } from 'lucide-react';
import { ChampNombre } from './ChampNombre';
import {
  HAUTEUR_MAX_M,
  TOILE_MIN_M,
  borner,
  departsPan,
  fixerValeur,
  hauteursPan,
  largeursTravees,
  metres,
  partiePan,
  segments,
  sommetsPan,
  type Face,
  type Implantation,
  type Reglage,
} from '../../lib/echafaudageModele';

const REGLAGES: Record<Reglage, string> = { uniforme: 'Identique', travee: 'Par travée' };

/** Alternative compacte : même valeur pour toutes les travées, ou propre à chacune. */
export function ChoixReglage({
  nom,
  legende,
  valeur,
  onChange,
}: {
  nom: string;
  /** Ce que l'on règle, pour les lecteurs d'écran. */
  legende: string;
  valeur: Reglage;
  onChange: (r: Reglage) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{legende}</legend>
      <div className="flex gap-0.5 rounded-lg border border-slate-300 bg-white p-0.5">
        {(['uniforme', 'travee'] as const).map((r) => (
          <label
            key={r}
            className={`flex-1 cursor-pointer rounded-md px-2 py-1.5 text-center text-xs font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-500 ${
              valeur === r ? 'bg-black text-white' : 'text-black hover:bg-slate-100'
            }`}
          >
            <input type="radio" name={nom} className="sr-only" checked={valeur === r} onChange={() => onChange(r)} />
            {REGLAGES[r]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Ce que l'on règle travée par travée : l'échafaudage (haut), la toile (départ et hauteur). */
export type FaceTable = Extract<Face, 'haut' | 'bas'> | 'hauteurToile';

const TITRES: Record<FaceTable, string> = {
  haut: "Hauteurs de l'échafaudage travée par travée",
  bas: 'Départs de toile travée par travée',
  hauteurToile: 'Hauteurs de toile travée par travée',
};

const arrondi = (v: number) => Math.round(v * 100) / 100;

/** Saisie de toutes les travées d'une partie (échafaudage ou toile), pan par pan. */
export function TableTravees({
  face,
  implantation,
  onChange,
}: {
  face: FaceTable;
  implantation: Implantation;
  onChange: (suivante: Implantation) => void;
}) {
  return (
    <details className="group mt-3 border-t border-slate-200 pt-3">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-black [&::-webkit-details-marker]:hidden">
        <Plus className="h-4 w-4 group-open:hidden" aria-hidden="true" />
        <Minus className="hidden h-4 w-4 group-open:block" aria-hidden="true" />
        {TITRES[face]}
      </summary>
      <div className="mt-3 space-y-4">
        {segments(implantation).map((s, pan) => {
          const hauts = hauteursPan(implantation, pan);
          const sommets = sommetsPan(implantation, pan);
          const departs = departsPan(implantation, pan);
          // La hauteur de toile d'une travée : de son départ à son haut.
          const valeurs =
            face === 'hauteurToile' ? sommets.map((s, k) => arrondi(s - departs[k])) : partiePan(face, implantation, pan);
          return (
            <fieldset key={pan}>
              <legend className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
                Pan {pan + 1} ({metres(Number(s.longueur.toFixed(2)))})
              </legend>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {valeurs.map((v, travee) => (
                  <ChampNombre
                    key={travee}
                    id={`${face}-${pan}-${travee}`}
                    libelle={`T${travee + 1} · ${metres(Number(largeursTravees(s.longueur, implantation.largeurTravee)[travee].toFixed(2)))}`}
                    valeur={v}
                    min={face === 'hauteurToile' ? TOILE_MIN_M : 0}
                    max={HAUTEUR_MAX_M}
                    borne
                    onValider={(saisie) => {
                      const haut = hauts[travee] ?? HAUTEUR_MAX_M;
                      if (face === 'hauteurToile') {
                        // Le haut de la toile ne dépasse pas l'échafaudage ; s'il l'atteint sans
                        // limite générale, la toile suit de nouveau son sommet.
                        const sommet = borner('sommet', (departs[travee] ?? 0) + saisie, {
                          haut,
                          bas: departs[travee] ?? 0,
                          sommet: sommets[travee] ?? haut,
                        });
                        const suit = sommet >= haut && implantation.hauteurToile === null;
                        return onChange({
                          ...implantation,
                          points: fixerValeur(implantation.points, 'sommet', pan, travee, suit ? null : sommet),
                        });
                      }
                      onChange({
                        ...implantation,
                        points: fixerValeur(
                          implantation.points,
                          face,
                          pan,
                          travee,
                          borner(face, saisie, { haut, bas: 0, sommet: sommets[travee] ?? HAUTEUR_MAX_M }),
                        ),
                      });
                    }}
                  />
                ))}
              </div>
            </fieldset>
          );
        })}
      </div>
    </details>
  );
}
