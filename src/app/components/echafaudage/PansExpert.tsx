import { useState } from 'react';
import { Button } from '../ui/button';
import { ChampNombre } from './ChampNombre';
import {
  LINEAIRE_MAX_M,
  POINTS_MAX,
  ajouterPan,
  arrondirPan,
  changerDirection,
  changerLongueur,
  direction,
  segments,
  type Implantation,
} from '../../lib/echafaudageModele';

// Mode expert : chaque pan se saisit en longueur et en angle, s'arrondit, et de
// nouveaux pans s'ajoutent à partir des cotes relevées.

export function PansExpert({
  implantation,
  onChange,
}: {
  implantation: Implantation;
  onChange: (suivante: Implantation) => void;
}) {
  const liste = segments(implantation);
  const [longueur, setLongueur] = useState(5);
  const [rotation, setRotation] = useState(0);
  const [fleche, setFleche] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const plein = implantation.points.length >= POINTS_MAX;

  const arrondir = (i: number) => {
    const points = arrondirPan(implantation, i, fleche);
    if (!points) {
      setMessage(
        `Pan ${i + 1} : la flèche doit être non nulle et inférieure à la moitié de la longueur du pan (${POINTS_MAX} points au maximum).`,
      );
      return;
    }
    setMessage(null);
    onChange({ ...implantation, points });
  };

  return (
    <div className="mt-6 space-y-6">
      <div className="rounded-lg bg-slate-50 p-4">
        <p className="text-sm font-bold text-black mb-3">Ajouter un pan à partir de vos cotes</p>
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-32">
            <ChampNombre id="nouveau-longueur" libelle="Longueur (m)" valeur={longueur} min={0.1} max={LINEAIRE_MAX_M} onValider={setLongueur} />
          </div>
          <div className="w-44">
            <ChampNombre
              id="nouveau-rotation"
              libelle={implantation.points.length >= 2 ? 'Tourner de (°)' : 'Orientation (°)'}
              valeur={rotation}
              min={-180}
              max={180}
              onValider={setRotation}
            />
          </div>
          <Button
            variant="outline"
            disabled={plein}
            onClick={() => onChange({ ...implantation, points: ajouterPan(implantation.points, longueur, rotation) })}
          >
            Ajouter le pan
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          0° : tout droit. 90° : à gauche. −90° : à droite. Tout autre angle est possible.
        </p>
      </div>

      {liste.length > 0 && (
        <div>
          <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
            <p className="text-sm font-bold text-black">Vos pans, un par un</p>
            <div className="w-44">
              <ChampNombre id="fleche" libelle="Flèche pour arrondir (m)" valeur={fleche} min={-40} max={40} onValider={setFleche} />
            </div>
          </div>
          <ul className="divide-y divide-slate-200 border-y border-slate-200">
            {liste.map((s, i) => (
              <li key={i} className="grid grid-cols-[3.5rem_1fr_1fr_auto] items-end gap-3 py-3">
                <span className="pb-2 text-sm font-bold text-black">Pan {i + 1}</span>
                <ChampNombre
                  id={`expert-longueur-${i}`}
                  libelle="Longueur (m)"
                  valeur={Number(s.longueur.toFixed(2))}
                  min={0.1}
                  max={LINEAIRE_MAX_M}
                  onValider={(v) => onChange({ ...implantation, points: changerLongueur(implantation.points, s.i, v) })}
                />
                <ChampNombre
                  id={`expert-angle-${i}`}
                  libelle="Angle (°)"
                  valeur={direction(s.a, s.b)}
                  min={-360}
                  max={360}
                  onValider={(v) => onChange({ ...implantation, points: changerDirection(implantation.points, s.i, v) })}
                />
                <Button variant="outline" size="sm" className="mb-0.5" disabled={plein} onClick={() => arrondir(i)}>
                  Arrondir
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-500 mt-2">
            Angle : 0° vers la droite du plan, 90° vers le haut. Flèche positive : façade bombée vers la rue ; négative :
            creusée vers le bâtiment. L'arrondi est approché par une suite de pans.
          </p>
          {message && (
            <p role="alert" className="text-sm text-red-700 mt-2">
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
