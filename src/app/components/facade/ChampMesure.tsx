import { useEffect, useRef, useState } from 'react';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

/** Champ de mesure en mètres ; la virgule est acceptée, vide = non saisi. */
export function ChampMesure({
  id,
  libelle,
  valeur,
  aide,
  placeholder,
  onChange,
}: {
  id: string;
  libelle: string;
  valeur: number | null;
  aide?: string;
  placeholder?: string;
  onChange: (v: number | null) => void;
}) {
  const texte = (v: number | null) =>
    v === null ? '' : v.toLocaleString('fr-FR', { maximumFractionDigits: 2, useGrouping: false });
  const [saisie, setSaisie] = useState(texte(valeur));
  const actif = useRef(false);
  // La valeur peut changer ailleurs (porte glissée sur la vue de face) : on suit, sauf en pleine saisie.
  useEffect(() => {
    if (!actif.current) setSaisie(texte(valeur));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valeur]);
  return (
    <div>
      <Label htmlFor={id} className="text-black text-xs font-bold">
        {libelle}
      </Label>
      <Input
        id={id}
        inputMode="decimal"
        placeholder={placeholder}
        className="border-gray-300 mt-1 bg-white"
        value={saisie}
        onFocus={() => (actif.current = true)}
        onBlur={() => {
          actif.current = false;
          setSaisie(texte(valeur));
        }}
        onChange={(e) => {
          setSaisie(e.target.value);
          const v = Number(e.target.value.trim().replace(',', '.'));
          onChange(e.target.value.trim() !== '' && Number.isFinite(v) && v >= 0 ? v : null);
        }}
      />
      {aide && <p className="text-xs text-gray-500 mt-1">{aide}</p>}
    </div>
  );
}
