import type { HabillagePieds } from '../../lib/echafaudageModele';

/**
 * Un pied sur le plan, en SVG. La forme distingue l'habillage autant que la
 * couleur : carré nu, rond pour la toile gainée, carré croisé pour le châssis.
 */
export function SymbolePied({ habillage, x, y, r }: { habillage: HabillagePieds | null; x: number; y: number; r: number }) {
  if (habillage === 'gainee') {
    return (
      <g>
        <circle cx={x} cy={y} r={r + 1} fill="#db2777" stroke="#ffffff" strokeWidth={1.5} />
        <circle cx={x} cy={y} r={r * 0.35} fill="#ffffff" />
      </g>
    );
  }
  const carre = { x: x - r, y: y - r, width: r * 2, height: r * 2, stroke: '#ffffff', strokeWidth: 1.5 };
  if (habillage === 'chassis') {
    const c = r * 0.6;
    return (
      <g>
        <rect {...carre} fill="#b45309" />
        <path d={`M${x - c} ${y - c}L${x + c} ${y + c}M${x + c} ${y - c}L${x - c} ${y + c}`} stroke="#ffffff" strokeWidth={1.5} />
      </g>
    );
  }
  return <rect {...carre} rx={2} fill="#0f172a" />;
}
