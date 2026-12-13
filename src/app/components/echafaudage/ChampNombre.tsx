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
  borne = false,
  autoFocus = false,
  onValider,
}: {
  id: string;
  libelle: string;
  valeur: number;
  min: number;
  max: number;
  fige?: boolean;
  /** Une valeur hors limites est ramenée à la limite, au lieu d'être refusée. */
  borne?: boolean;
  /** Prend le focus à l'affichage, valeur sélectionnée : on peut taper tout de suite. */
  autoFocus?: boolean;
  onValider: (v: number) => void;
}) {
  const [saisie, setSaisie] = useState<string | null>(null);
  const valider = () => {
    if (saisie !== null) {
      const v = Number(saisie.trim().replace(',', '.'));
      if (saisie.trim() && Number.isFinite(v)) {
        if (borne) onValider(Math.min(max, Math.max(min, v)));
        else if (v >= min && v <= max) onValider(v);
      }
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
        autoFocus={autoFocus}
        onFocus={autoFocus ? (e) => e.target.select() : undefined}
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
