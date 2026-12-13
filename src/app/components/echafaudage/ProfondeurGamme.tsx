import {
  GAMMES,
  GAMMES_ORDRE,
  PROFONDEUR_MAX_M,
  PROFONDEUR_MIN_M,
  metres,
  type Gamme,
  type Implantation,
} from '../../lib/echafaudageModele';
import { ChampNombre } from './ChampNombre';

const plusProche = (valeurs: number[], v: number) =>
  valeurs.reduce((meilleur, x) => (Math.abs(x - v) < Math.abs(meilleur - v) ? x : meilleur), valeurs[0]);

/** Demi-largeur de la poignée d'un curseur : les graduations s'alignent sur ses positions. */
const POIGNEE_PX = 8;

/** Choix de la gamme d'échafaudage, en colonne : Metrix, Layher ou une profondeur libre. */
function ChoixGamme({
  implantation,
  onChange,
}: {
  implantation: Implantation;
  onChange: (suivante: Implantation) => void;
}) {
  const gamme: Gamme = implantation.gamme ?? 'autre';
  const choisir = (g: Gamme) => {
    const propres = GAMMES[g].profondeurs;
    // Les valeurs d'une gamme sont normalisées : on prend la plus proche de la profondeur actuelle.
    const profondeur = propres.length > 0 ? plusProche(propres, implantation.profondeur) : implantation.profondeur;
    onChange({ ...implantation, gamme: g, profondeur });
  };
  return (
    <fieldset>
      <legend className="mb-1 text-xs font-bold text-black">Gamme d'échafaudage</legend>
      <div className="flex flex-col gap-0.5 rounded-lg border border-slate-300 bg-white p-0.5">
        {GAMMES_ORDRE.map((g) => (
          <label
            key={g}
            className={`cursor-pointer rounded-md px-2 py-1 text-center text-xs font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-500 ${
              gamme === g ? 'bg-black text-white' : 'text-black hover:bg-slate-100'
            }`}
          >
            <input type="radio" name="gamme" className="sr-only" checked={gamme === g} onChange={() => choisir(g)} />
            {GAMMES[g].nom}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Colonne de la profondeur, à placer dans le cadre du plan : choix de la gamme, puis curseur vertical. Gamme Metrix ou Layher : il saute
 * d'une profondeur normalisée à l'autre, repérées par des graduations. « Autre » : curseur continu et champ libre.
 */
export function CurseurProfondeur({
  implantation,
  onChange,
}: {
  implantation: Implantation;
  onChange: (suivante: Implantation) => void;
}) {
  const gamme: Gamme = implantation.gamme ?? 'autre';
  const valeurs = GAMMES[gamme].profondeurs;
  const libre = valeurs.length === 0;
  const rang = libre ? 0 : valeurs.indexOf(plusProche(valeurs, implantation.profondeur));
  const vertical = { writingMode: 'vertical-lr' } as const;

  return (
    // La hauteur vient du plan : le curseur s'y adapte, il ne l'agrandit pas.
    <div className="relative w-32 shrink-0 border-r-2 border-slate-200 bg-slate-50">
      <div className="absolute inset-0 flex flex-col gap-2 p-2">
      <ChoixGamme implantation={implantation} onChange={onChange} />
      <label htmlFor="profondeur" className="text-xs font-bold text-black">
        Profondeur
      </label>
      <div className="relative flex min-h-0 flex-1 gap-2">
        {libre ? (
          <input
            id="profondeur"
            type="range"
            aria-orientation="vertical"
            aria-valuetext={metres(implantation.profondeur)}
            min={PROFONDEUR_MIN_M}
            max={PROFONDEUR_MAX_M}
            step={0.01}
            value={implantation.profondeur}
            onChange={(e) => onChange({ ...implantation, profondeur: Number(e.target.value) })}
            style={vertical}
            className="mx-auto h-full w-4 cursor-pointer accent-pink-600"
          />
        ) : (
          <>
            <input
              id="profondeur"
              type="range"
              aria-orientation="vertical"
              aria-valuetext={metres(valeurs[rang])}
              min={0}
              max={valeurs.length - 1}
              step={1}
              value={rang}
              onChange={(e) => onChange({ ...implantation, profondeur: valeurs[Number(e.target.value)] })}
              style={vertical}
              className="h-full w-4 shrink-0 cursor-pointer accent-pink-600"
            />
            {/* Graduations : une par profondeur de la gamme, cliquable */}
            <ul className="relative flex-1" aria-label={`Profondeurs ${GAMMES[gamme].nom}`}>
              {valeurs.map((v, k) => (
                <li
                  key={v}
                  className="absolute left-0 -translate-y-1/2"
                  style={{ top: `calc(${POIGNEE_PX}px + (100% - ${POIGNEE_PX * 2}px) * ${k / (valeurs.length - 1)})` }}
                >
                  <button
                    type="button"
                    onClick={() => onChange({ ...implantation, profondeur: v })}
                    aria-pressed={k === rang}
                    className={`flex items-center gap-1 rounded px-0.5 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-500 ${
                      k === rang ? 'font-bold text-pink-600' : 'text-gray-600 hover:text-black'
                    }`}
                  >
                    <span className={`h-0.5 w-2 ${k === rang ? 'bg-pink-600' : 'bg-slate-400'}`} aria-hidden="true" />
                    {v.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      {libre ? (
        <ChampNombre
          id="profondeur-valeur"
          libelle={`Valeur (m)`}
          valeur={implantation.profondeur}
          min={PROFONDEUR_MIN_M}
          max={PROFONDEUR_MAX_M}
          borne
          onValider={(profondeur) => onChange({ ...implantation, profondeur })}
        />
      ) : (
        <p className="text-sm font-bold text-black" aria-hidden="true">
          {metres(valeurs[rang])}
        </p>
      )}
      </div>
    </div>
  );
}
