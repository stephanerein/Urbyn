import { Minus, Plus } from 'lucide-react';
import { ChampNombre } from './ChampNombre';
import {
  HAUTEUR_MAX_M,
  borner,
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

const TITRES: Record<'haut' | 'bas', string> = {
  haut: 'Hauteurs travée par travée',
  bas: 'Départs de toile travée par travée',
};

/** Saisie de toutes les travées d'une partie (haute ou basse), pan par pan. */
export function TableTravees({
  face,
  implantation,
  onChange,
}: {
  face: Extract<Face, 'haut' | 'bas'>;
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
          const valeurs = partiePan(face, implantation, pan);
          const sommets = sommetsPan(implantation, pan);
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
                    min={0}
                    max={HAUTEUR_MAX_M}
                    onValider={(saisie) =>
                      onChange({
                        ...implantation,
                        points: fixerValeur(
                          implantation.points,
                          face,
                          pan,
                          travee,
                          borner(face, saisie, { haut: hauts[travee] ?? HAUTEUR_MAX_M, bas: 0, sommet: sommets[travee] ?? HAUTEUR_MAX_M }),
                        ),
                      })
                    }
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
