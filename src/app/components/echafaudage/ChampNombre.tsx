import { useState } from 'react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

/** Champ numérique validé à la sortie ou sur Entrée ; la virgule est acceptée. */
export function ChampNombre({
  id,
  libelle,
  valeur,
  min,
  max,
  fige = false,
  onValider,
}: {
  id: string;
  libelle: string;
  valeur: number;
  min: number;
  max: number;
  fige?: boolean;
  onValider: (v: number) => void;
}) {
  const [saisie, setSaisie] = useState<string | null>(null);
  const valider = () => {
    if (saisie !== null) {
      const v = Number(saisie.trim().replace(',', '.'));
      if (saisie.trim() && Number.isFinite(v) && v >= min && v <= max) onValider(v);
      setSaisie(null);
    }
  };
  return (
    <div>
      <Label htmlFor={id} className="text-black text-xs font-bold">
        {libelle}
      </Label>
      <Input
        id={id}
        inputMode="decimal"
        disabled={fige}
        className="border-gray-300 mt-1 bg-white"
        value={saisie ?? valeur.toLocaleString('fr-FR', { maximumFractionDigits: 2, useGrouping: false })}
        onChange={(e) => setSaisie(e.target.value)}
        onBlur={valider}
        onKeyDown={(e) => {
          if (e.key === 'Enter') valider();
        }}
      />
    </div>
  );
}
