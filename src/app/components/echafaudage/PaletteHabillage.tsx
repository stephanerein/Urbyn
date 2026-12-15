import { useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { metres, type HabillagePieds } from '../../lib/echafaudageModele';
import { HABILLAGES, libellePieds } from '../../lib/echafaudagePieds';
import { SymbolePied } from './SymbolePied';
import photoGainee from '../../../imports/echafaudage-pieds-toile-gainee.jpg';
import photoChassis from '../../../imports/echafaudage-pieds-chassis-bois.jpg';

const ILLUSTRATIONS: Record<HabillagePieds, { src: string; alt: string; legende: string }> = {
  gainee: {
    src: photoGainee,
    alt: "Pieds d'échafaudage gainés d'une toile imprimée, avec un zoom sur les poteaux, la lisse et la diagonale",
    legende: 'Poteaux, lisses et diagonale gainés et imprimés.',
  },
  chassis: {
    src: photoChassis,
    alt: "Pieds d'échafaudage sous arcades coffrés par des châssis bois, certains avec un visuel végétal imprimé",
    legende: 'Pieds coffrés en châssis bois, bruts ou avec un visuel imprimé.',
  },
};

/** En deçà, un appui qui bouge reste un clic. */
const SEUIL_PX = 5;
/** Distances auxquelles un lâcher est attribué : pied visé, intervalle, pied voisin. */
const PLEIN_PX = 10;
const PRES_PX = 12;
const PORTEE_PX = 30;

/**
 * Ce qui se trouve sous le point d'écran : un pied, ou l'intervalle entre deux
 * pieds. Un pied visé en plein l'emporte, puis l'intervalle, puis le pied voisin.
 */
function repereSous(x: number, y: number): string | null {
  const visible = (element: SVGElement) => {
    // Ce que le défilement a sorti du cadre n'est pas visible.
    const cadre = element.ownerSVGElement!.parentElement!.parentElement!.getBoundingClientRect();
    return x >= cadre.left && x <= cadre.right && y >= cadre.top && y <= cadre.bottom;
  };
  const plusProche = (selecteur: string, ecart: (element: SVGElement) => number) => {
    let choisi: { element: SVGElement; ecart: number } | null = null;
    document.querySelectorAll<SVGElement>(selecteur).forEach((element) => {
      if (!visible(element)) return;
      const e = ecart(element);
      if (!choisi || e < choisi.ecart) choisi = { element, ecart: e };
    });
    return choisi as { element: SVGElement; ecart: number } | null;
  };

  const pied = plusProche('[data-emplacement]', (element) => {
    const boite = element.getBoundingClientRect();
    return Math.hypot(boite.left + boite.width / 2 - x, boite.top + boite.height / 2 - y);
  });
  if (pied && pied.ecart <= PLEIN_PX) return pied.element.dataset.emplacement!;

  const intervalle = plusProche('[data-lien]', (element) => {
    const dessin = element.ownerSVGElement!.getBoundingClientRect();
    const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map((n) => Number(element.getAttribute(n)));
    const px = x - dessin.left - x1;
    const py = y - dessin.top - y1;
    const t = Math.max(0, Math.min(1, (px * (x2 - x1) + py * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)));
    return Math.hypot(px - t * (x2 - x1), py - t * (y2 - y1));
  });
  if (intervalle && intervalle.ecart <= PRES_PX) return intervalle.element.dataset.lien!;

  return pied && pied.ecart <= PORTEE_PX ? pied.element.dataset.emplacement! : null;
}

/**
 * Les habillages à faire glisser sur les pieds, à la souris comme au doigt. Un
 * clic (ou Entrée) sélectionne l'habillage pour l'appliquer pied par pied.
 */
export function PaletteHabillage({
  nombres,
  reliees,
  outil,
  onOutil,
  onSurvol,
  onDeposer,
}: {
  nombres: Record<HabillagePieds, number>;
  /** Longueurs réunies par chaque habillage, en mètres. */
  reliees: Record<HabillagePieds, number>;
  outil: HabillagePieds | null;
  onOutil: (habillage: HabillagePieds | null) => void;
  /** Pendant le glisser : le repère survolé ; undefined quand il est fini. */
  onSurvol: (cle: string | null | undefined) => void;
  onDeposer: (cle: string, habillage: HabillagePieds) => void;
}) {
  const [glisse, setGlisse] = useState<{ habillage: HabillagePieds; x: number; y: number } | null>(null);
  const appui = useRef<{ x: number; y: number; deplace: boolean } | null>(null);
  /** Le clic qui suit un glisser ne doit pas sélectionner l'habillage. */
  const ignorerClic = useRef(false);

  const terminer = () => {
    appui.current = null;
    setGlisse(null);
    onSurvol(undefined);
  };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {HABILLAGES.map(({ id, titre }) => (
          <div key={id} className="flex flex-col gap-2">
            <button
              type="button"
              aria-pressed={outil === id}
              className={`flex touch-none select-none items-center gap-3 rounded-xl border-2 p-4 text-left cursor-grab active:cursor-grabbing ${
                outil === id ? 'border-black bg-slate-50 shadow-md' : 'border-slate-200 hover:border-black'
              }`}
              onClick={() => {
                if (ignorerClic.current) ignorerClic.current = false;
                else onOutil(outil === id ? null : id);
              }}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                ignorerClic.current = false;
                appui.current = { x: e.clientX, y: e.clientY, deplace: false };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const depart = appui.current;
                if (!depart) return;
                if (!depart.deplace && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < SEUIL_PX) return;
                depart.deplace = true;
                setGlisse({ habillage: id, x: e.clientX, y: e.clientY });
                onSurvol(repereSous(e.clientX, e.clientY));
              }}
              onPointerUp={(e) => {
                if (appui.current?.deplace) {
                  ignorerClic.current = true;
                  const cle = repereSous(e.clientX, e.clientY);
                  if (cle) onDeposer(cle, id);
                }
                terminer();
              }}
              onPointerCancel={terminer}
            >
              <GripVertical className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
              <svg width="22" height="22" className="shrink-0" aria-hidden="true">
                <SymbolePied habillage={id} x={11} y={11} r={9} />
              </svg>
              <span className="text-base font-bold text-black">{titre}</span>
              {nombres[id] > 0 && (
                <span className="ml-auto text-right text-sm text-gray-600">
                  {libellePieds(nombres[id])}
                  {reliees[id] > 0 && <span className="block text-xs">{metres(Number(reliees[id].toFixed(2)))} reliés</span>}
                </span>
              )}
            </button>
            <figure>
              <img
                src={ILLUSTRATIONS[id].src}
                alt={ILLUSTRATIONS[id].alt}
                width={1465}
                height={828}
                loading="lazy"
                className="h-auto w-full rounded-lg border border-slate-200"
              />
              <figcaption className="mt-1 text-xs text-gray-600">{ILLUSTRATIONS[id].legende}</figcaption>
            </figure>
          </div>
        ))}
      </div>

      {glisse && (
        <div
          className="pointer-events-none fixed z-[100] flex items-center gap-2 rounded-lg border-2 border-black bg-white px-3 py-2 text-sm font-bold text-black shadow-lg"
          style={{ left: glisse.x + 14, top: glisse.y + 14 }}
          aria-hidden="true"
        >
          <svg width="18" height="18">
            <SymbolePied habillage={glisse.habillage} x={9} y={9} r={7} />
          </svg>
          {HABILLAGES.find((h) => h.id === glisse.habillage)?.titre}
        </div>
      )}
    </>
  );
}
