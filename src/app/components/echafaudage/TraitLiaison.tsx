import type { HabillagePieds } from '../../lib/echafaudageModele';

/** Habillage tendu entre deux pieds : plein pour la toile, hachuré pour le châssis bois. */
export function TraitLiaison({
  habillage,
  epaisseur,
  ...trait
}: {
  habillage: HabillagePieds;
  epaisseur: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}) {
  return (
    <>
      <line {...trait} stroke={habillage === 'gainee' ? '#db2777' : '#b45309'} strokeWidth={epaisseur} />
      {habillage === 'chassis' && <line {...trait} stroke="#ffffff" strokeWidth={epaisseur * 0.35} strokeDasharray="3 5" />}
    </>
  );
}
