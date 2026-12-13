import { useRef } from 'react';
import { HAUTEUR_PANNEAU_MAX_M, HAUTEUR_PANNEAU_MIN_M, HAUTEUR_PORTE_M, LARGEUR_PANNEAU_M, arrondi, hauteurPanneaux, decoupePanneauxImprimes, hauteurPorte, largeurPorte, nomFacade, portesDe, positionPorteContrainte, type Facade, type SupportRue } from '../../lib/facade';

// Vue de face des façades décrites, à l'échelle commune : chaque façade est un
// rectangle de toile, posé à sa hauteur de départ au-dessus du sol. Le liseré
// distingue le châssis : bois pour un habillage de rue, aluminium pour un mur. Les
// portes d'un habillage de rue se posent au sol et se déplacent à la souris, au
// toucher ou aux flèches du clavier.

const COULEUR_CHASSIS = { rue: '#92400e', mur: '#64748b' } as const;
const COULEUR_PANNEAU = '#e0c49a';
const COULEUR_PANNEAU_IMPRIME = '#334155';
const LARGEUR_VUE = 800;
const MARGE = 30;

const metres = (v: number) => `${v.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} m`;

const PAS_M = 0.05;
const PAS_CLAVIER_M = 0.1;

export function ElevationFacades({
  facades,
  supportRue = 'toile',
  onDeplacerPorte,
}: {
  facades: Facade[];
  /** Habillage de rue sur panneaux imprimés : la vue ne montre plus ni bois ni toile. */
  supportRue?: SupportRue;
  /** Appelée avec la nouvelle distance, en mètres, entre le bord gauche de la façade et celui de la porte. */
  onDeplacerPorte?: (facadeId: string, porteId: string, position: number) => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  /** Écart, en mètres, entre le point saisi et le bord gauche de la porte. */
  const prise = useRef(0);

  const mesurees = facades
    .map((facade, rang) => ({ facade, rang }))
    .filter(({ facade }) => facade.largeur !== null && facade.hauteur !== null && facade.largeur > 0 && facade.hauteur > 0);

  if (mesurees.length === 0) {
    return (
      <p className="rounded-xl bg-slate-50 p-6 text-sm text-gray-600">
        La vue de face de votre habillage s'affiche dès que sa largeur et sa hauteur sont saisies.
      </p>
    );
  }

  const largeurs = mesurees.map(({ facade }) => facade.largeur as number);
  const somme = largeurs.reduce((a, b) => a + b, 0);
  const ecart = Math.max(0.5, (somme / mesurees.length) * 0.15);
  const totalM = somme + ecart * (mesurees.length - 1);
  const hautMax = Math.max(1, ...mesurees.map(({ facade }) => facade.bas + (facade.hauteur as number)));
  const echelle = Math.min((LARGEUR_VUE - 2 * MARGE) / totalM, 240 / hautMax);
  const hauteurVue = MARGE + hautMax * echelle + 56;
  const sol = MARGE + hautMax * echelle;

  let x = (LARGEUR_VUE - totalM * echelle) / 2;
  const elements = mesurees.map(({ facade, rang }) => {
    const l = (facade.largeur as number) * echelle;
    const h = (facade.hauteur as number) * echelle;
    const y = sol - (facade.bas + (facade.hauteur as number)) * echelle;
    const bloc = { facade, rang, x, y, l, h };
    x += l + ecart * echelle;
    return bloc;
  });

  return (
    <div>
      <svg
        ref={svg}
        viewBox={`0 0 ${LARGEUR_VUE} ${hauteurVue}`}
        role="img"
        aria-label={`Vue de face de ${mesurees.length} façade${mesurees.length > 1 ? 's' : ''}`}
        className="w-full h-auto rounded-xl bg-slate-50"
      >
        <line x1={8} x2={LARGEUR_VUE - 8} y1={sol} y2={sol} stroke="#94a3b8" strokeWidth={2} />
        {elements.map(({ facade, rang, x: x0, y, l, h }) => (
          <g key={facade.id}>
            <rect
              x={x0}
              y={y}
              width={l}
              height={h}
              fill="#fbcfe8"
              stroke={facade.type === 'rue' && supportRue === 'panneau' ? COULEUR_PANNEAU_IMPRIME : COULEUR_CHASSIS[facade.type]}
              strokeWidth={5}
            />
            {facade.type === 'rue' && supportRue === 'panneau' && (
              <g aria-hidden="true">
                {/* Joints entre panneaux imprimés (2 m × 3 m au maximum). */}
                {(() => {
                  const { colonnes, lignes } = decoupePanneauxImprimes(facade.largeur as number, facade.hauteur as number);
                  return (
                    <>
                      {Array.from({ length: colonnes - 1 }, (_, k) => (
                        <line key={`c${k}`} x1={x0 + ((k + 1) * l) / colonnes} x2={x0 + ((k + 1) * l) / colonnes} y1={y} y2={y + h} stroke={COULEUR_PANNEAU_IMPRIME} strokeWidth={1.5} />
                      ))}
                      {Array.from({ length: lignes - 1 }, (_, k) => (
                        <line key={`l${k}`} x1={x0} x2={x0 + l} y1={y + ((k + 1) * h) / lignes} y2={y + ((k + 1) * h) / lignes} stroke={COULEUR_PANNEAU_IMPRIME} strokeWidth={1.5} />
                      ))}
                    </>
                  );
                })()}
              </g>
            )}
            {facade.type === 'rue' && supportRue === 'toile' && (
              <g aria-hidden="true">
                {/* Panneaux bois du châssis, posés debout depuis le sol, sous la toile. */}
                <rect
                  x={x0}
                  y={sol - hauteurPanneaux(facade) * echelle}
                  width={l}
                  height={hauteurPanneaux(facade) * echelle}
                  fill={COULEUR_PANNEAU}
                  stroke={COULEUR_CHASSIS.rue}
                  strokeWidth={2}
                />
                {Array.from({ length: Math.max(0, Math.ceil((facade.largeur as number) / LARGEUR_PANNEAU_M) - 1) }, (_, k) => (
                  <line
                    key={k}
                    x1={x0 + (k + 1) * LARGEUR_PANNEAU_M * echelle}
                    x2={x0 + (k + 1) * LARGEUR_PANNEAU_M * echelle}
                    y1={sol - hauteurPanneaux(facade) * echelle}
                    y2={sol}
                    stroke={COULEUR_CHASSIS.rue}
                    strokeWidth={1}
                  />
                ))}
              </g>
            )}
            {l > 60 && h - (facade.type === 'rue' && supportRue === 'toile' ? hauteurPanneaux(facade) * echelle : 0) > 24 && (
              <text
                x={x0 + l / 2}
                y={y + (h - (facade.type === 'rue' && supportRue === 'toile' ? hauteurPanneaux(facade) * echelle : 0)) / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={14}
                fontWeight={700}
                fill="#111827"
              >
                {facade.type === 'rue' ? 'Rue' : 'Mur'}
              </text>
            )}
            {portesDe(facade).map((porte, i) => {
              const px = x0 + porte.position * echelle;
              const pl = largeurPorte(porte) * echelle;
              // Une porte sur mesure sans hauteur saisie est dessinée à 2 m.
              const ph = Math.min(hauteurPorte(porte) || HAUTEUR_PORTE_M, facade.hauteur as number) * echelle;
              const py = sol - ph;
              const libelle = `Porte ${i + 1} de ${nomFacade(facade, rang)}, à ${porte.position.toLocaleString('fr-FR')} m du bord gauche`;
              const deplacer = (position: number) => {
                if (!onDeplacerPorte) return;
                // La porte reste dans la façade et à au moins 1 m des autres portes.
                const borne = positionPorteContrainte(facade, porte.id, Math.round(position / PAS_M) * PAS_M);
                onDeplacerPorte(facade.id, porte.id, arrondi(borne));
              };
              const metresDepuis = (e: React.PointerEvent) => {
                const ctm = svg.current?.getScreenCTM();
                if (!svg.current || !ctm) return 0;
                const pt = svg.current.createSVGPoint();
                pt.x = e.clientX;
                pt.y = e.clientY;
                return (pt.matrixTransform(ctm.inverse()).x - x0) / echelle;
              };
              return (
                <g
                  key={porte.id}
                  role={onDeplacerPorte ? 'slider' : 'img'}
                  aria-label={libelle}
                  aria-valuemin={0}
                  aria-valuemax={(facade.largeur as number) - largeurPorte(porte)}
                  aria-valuenow={porte.position}
                  tabIndex={onDeplacerPorte ? 0 : undefined}
                  style={{ cursor: onDeplacerPorte ? 'ew-resize' : undefined, touchAction: 'none' }}
                  onPointerDown={(e) => {
                    if (!onDeplacerPorte) return;
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      /* pointeur déjà relâché : le glisser ne démarre pas */
                    }
                    prise.current = metresDepuis(e) - porte.position;
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) deplacer(metresDepuis(e) - prise.current);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') deplacer(porte.position - PAS_CLAVIER_M);
                    else if (e.key === 'ArrowRight') deplacer(porte.position + PAS_CLAVIER_M);
                    else return;
                    e.preventDefault();
                  }}
                >
                  <rect x={px} y={py} width={pl} height={ph} fill="#ffffff" stroke="#111827" strokeWidth={2} />
                  {porte.type === 'double' && <line x1={px + pl / 2} x2={px + pl / 2} y1={py} y2={py + ph} stroke="#111827" strokeWidth={2} />}
                  <circle cx={porte.type === 'double' ? px + pl / 2 - 4 : px + pl - 5} cy={py + ph / 2} r={2} fill="#111827" />
                  {porte.type === 'double' && <circle cx={px + pl / 2 + 4} cy={py + ph / 2} r={2} fill="#111827" />}
                  {l > 60 && pl > 14 && (
                    <text x={px + pl / 2} y={py - 5} textAnchor="middle" fontSize={11} fontWeight={700} fill="#111827">
                      P{i + 1}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={x0 + l / 2} y={sol + 20} textAnchor="middle" fontSize={13} fontWeight={700} fill="#111827">
              {nomFacade(facade, rang)}
            </text>
            <text x={x0 + l / 2} y={sol + 38} textAnchor="middle" fontSize={12} fill="#4b5563">
              {metres(facade.largeur as number)} × {metres(facade.hauteur as number)}
            </text>
          </g>
        ))}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-600" aria-label="Légende">
        {supportRue === 'panneau' && mesurees.some(({ facade }) => facade.type === 'rue') && (
          <li className="flex items-center gap-2">
            <span className="inline-block h-3 w-5 border-4" style={{ borderColor: COULEUR_PANNEAU_IMPRIME, background: '#fbcfe8' }} aria-hidden="true" />
            Panneaux imprimés, de 2 m × 3 m au maximum
          </li>
        )}
        {supportRue === 'toile' && mesurees.some(({ facade }) => facade.type === 'rue') && (
          <>
            <li className="flex items-center gap-2">
              <span className="inline-block h-3 w-5 border-4" style={{ borderColor: COULEUR_CHASSIS.rue, background: '#fbcfe8' }} aria-hidden="true" />
              Toile tendue sur un châssis en bois
            </li>
            <li className="flex items-center gap-2">
              <span className="inline-block h-3 w-5 border" style={{ borderColor: COULEUR_CHASSIS.rue, background: COULEUR_PANNEAU }} aria-hidden="true" />
              Panneaux bois, de {HAUTEUR_PANNEAU_MIN_M} à {HAUTEUR_PANNEAU_MAX_M.toLocaleString('fr-FR')} m de haut
            </li>
          </>
        )}
        {mesurees.some(({ facade }) => facade.type === 'mur') && (
          <li className="flex items-center gap-2">
            <span className="inline-block h-3 w-5 border-4" style={{ borderColor: COULEUR_CHASSIS.mur, background: '#fbcfe8' }} aria-hidden="true" />
            Toile tendue sur un châssis en profilé aluminium
          </li>
        )}
      </ul>
    </div>
  );
}
