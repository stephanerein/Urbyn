import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Home, RotateCcw, RotateCw } from 'lucide-react';
import {
  NIVEAU_M,
  borner,
  departsPan,
  enFace,
  fileInterieure,
  largeursTravees,
  reperesTravees,
  fixerValeur,
  hauteursPan,
  libelleHauteurs,
  partiePan,
  reglerElement,
  lineaire,
  metres,
  metresCarres,
  surfacePan,
  nbNiveaux,
  segments,
  sommetsPan,
  surface,
  toutesHauteurs,
  type Face,
  type Implantation,
  type PointPlan,
} from '../../lib/echafaudageModele';
import { HAUTEUR_COTE_A_COTE_PX } from './PlanLineaire';
import { EncartOptions } from './EncartOptions';

// Modèle en volume de l'échafaudage, recalculé à chaque modification du linéaire
// ou des hauteurs. Projection orthographique dessinée en SVG. L'échafaudage pivote
// sur lui-même, autour de son centre, sur les trois axes : glisser de côté (axe
// vertical), glisser de haut en bas (inclinaison), Maj + glisser (bascule). Le
// cadrage ne dépend pas des angles : il reste entier, à la même échelle. Un clic sur
// une travée la sélectionne (un second clic prend tout le pan). Toile affichée, les
// poignée noire règle la hauteur de l'échafaudage, les poignées roses le haut et
// le bas de la toile (entre le pied et le sommet de l'échafaudage) : les deux se
// règlent à tout moment, la toile pouvant être masquée sans rien changer.

/** Angles de vue, en degrés. */
interface Angles {
  /** Autour de l'axe vertical. */
  azimut: number;
  /** Autour de l'axe horizontal : 0° de face, davantage en plongée. */
  inclinaison: number;
  /** Autour de l'axe du regard. */
  bascule: number;
}
const VUE_INITIALE: Angles = { azimut: -30, inclinaison: 28, bascule: 0 };
/** Au-delà, on ne voit plus la façade ; en deçà de 0°, on passerait sous le sol. */
const INCLINAISON_MAX = 75;
const PAS_BOUTON = 15;
const radians = (degres: number) => (degres * Math.PI) / 180;
const inclinaisonBornee = (angle: number) => Math.max(0, Math.min(INCLINAISON_MAX, Math.round(angle)));
/** Hauteur du modèle tant que le client n'a pas saisi la sienne : un simple aperçu. */
const HAUTEUR_APERCU_M = 10;
const SEUIL_GLISSE_PX = 6;

interface Selection {
  pan: number;
  travee: number;
  /** Régler tout le pan plutôt que la seule travée. */
  entier: boolean;
}

interface Pan {
  profondeur: number;
  elements: React.ReactNode;
}

const niveauxDe = (h: number) => Array.from({ length: nbNiveaux(h) }, (_, i) => Math.min(h, (i + 1) * NIVEAU_M));
/** Angle ramené entre 0 et 360° : on tourne sans butée. */
const tour = (angle: number) => ((angle % 360) + 360) % 360;

export function ModeleEchafaudage({
  implantation,
  onChange,
  toile,
  coteACote,
}: {
  implantation: Implantation;
  onChange: (suivante: Implantation) => void;
  /** Toile choisie à l'étape précédente, pour son rendu. */
  toile: 'pleine' | 'microperforee' | null;
  /** Modèle placé à côté du plan : il en prend la hauteur. */
  coteACote: boolean;
}) {
  const [angles, setAngles] = useState(VUE_INITIALE);
  const pivoter = (d: Partial<Angles>) =>
    setAngles((a) => ({
      azimut: tour(a.azimut + (d.azimut ?? 0)),
      inclinaison: inclinaisonBornee(a.inclinaison + (d.inclinaison ?? 0)),
      bascule: tour(a.bascule + (d.bascule ?? 0)),
    }));
  const [avecToile, setAvecToile] = useState(true);
  const [avecPans, setAvecPans] = useState(true);
  const [choix, setChoix] = useState<Selection | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const rotation = useRef<{ x: number; y: number; angles: Angles; basculer: boolean; bouge: boolean; cible: string | null } | null>(null);
  /** Poignée tirée : l'échelle à la prise convertit le geste en mètres. */
  const tirage = useRef<{ face: Face; x: number; y: number; valeur: number; pixelsParMetre: number } | null>(null);

  const apercu = implantation.hauteur === null;
  // Ce qui est dessiné. Les chiffres et la demande ne reprennent que la saisie.
  const vu = useMemo(() => (apercu ? { ...implantation, hauteur: HAUTEUR_APERCU_M } : implantation), [implantation, apercu]);
  const liste = useMemo(() => segments(implantation), [implantation]);
  const selection = choix && choix.pan < liste.length && choix.travee < hauteursPan(implantation, choix.pan).length ? choix : null;
  const valeurChoisie = (face: Face) => partiePan(face, implantation, selection!.pan)[selection!.travee];

  /** Valeur ramenée dans ce que permet la travée choisie. */
  const limiter = (face: Face, v: number) =>
    borner(face, v, { haut: valeurChoisie('haut'), bas: valeurChoisie('bas'), sommet: valeurChoisie('sommet') });

  const regler = (face: Face, v: number) => {
    if (!selection) return;
    // Une toile remontée jusqu'en haut suit de nouveau l'échafaudage.
    const pan = liste[selection.pan].a;
    // Sans limite générale de hauteur de toile, elle suit de nouveau le sommet.
    const suit =
      face === 'sommet' &&
      implantation.hauteurToile === null &&
      v >= valeurChoisie('haut') &&
      (selection.entier || pan.t === undefined);
    onChange(reglerElement(implantation, face, selection.pan, selection.entier ? null : selection.travee, suit ? null : v));
  };

  /** La travée (ou le pan) sélectionnée porte-t-elle un réglage propre ? */
  const depart = selection ? liste[selection.pan].a : undefined;
  const ajustee =
    selection !== null &&
    depart !== undefined &&
    ((selection.entier ? depart.t !== undefined || !!depart.sommetTravees : depart.sommetTravees?.[selection.travee] !== undefined) ||
      (implantation.reglageHaut === 'travee' &&
      (selection.entier ? depart.h !== undefined || !!depart.travees : depart.travees?.[selection.travee] !== undefined)) ||
      (implantation.reglageBas === 'travee' &&
        (selection.entier ? depart.b !== undefined || !!depart.basTravees : depart.basTravees?.[selection.travee] !== undefined)));
  const retablir = () => {
    if (!selection) return;
    const travee = selection.entier ? null : selection.travee;
    let points = implantation.points;
    (['haut', 'bas', 'sommet'] as const).forEach((face) => (points = fixerValeur(points, face, selection.pan, travee, null)));
    onChange({ ...implantation, points });
  };

  // Taille du dessin à l'écran : les étiquettes des pans gardent un corps lisible.
  const [taille, setTaille] = useState({ l: 700, h: 380 });
  const dessine = liste.length > 0;
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observateur = new ResizeObserver(([entree]) => setTaille({ l: entree.contentRect.width, h: entree.contentRect.height }));
    observateur.observe(element);
    return () => observateur.disconnect();
  }, [dessine]);

  const rendu = useMemo(() => {
    if (liste.length === 0) return null;
    const theta = radians(angles.azimut);
    const inclinaison = radians(angles.inclinaison);
    const bascule = radians(angles.bascule);
    const interieure = fileInterieure(vu);
    // Centre de rotation : le milieu de l'emprise au sol, à mi-hauteur.
    const sol = liste.flatMap((s) => [s.a, s.b, interieure[s.i], interieure[s.i + 1]]);
    const xs = sol.map((p) => p.x);
    const ys = sol.map((p) => p.y);
    const axe = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
    const hautMax = Math.max(...toutesHauteurs(vu));
    const profondeur = (p: PointPlan) => (p.x - axe.x) * Math.sin(theta) + (p.y - axe.y) * Math.cos(theta);
    const travers = (p: PointPlan) => (p.x - axe.x) * Math.cos(theta) - (p.y - axe.y) * Math.sin(theta);
    const ecran = (p: PointPlan, z: number) => {
      const x = travers(p);
      const y = profondeur(p) * Math.sin(inclinaison) - (z - hautMax / 2) * Math.cos(inclinaison);
      return { x: x * Math.cos(bascule) - y * Math.sin(bascule), y: x * Math.sin(bascule) + y * Math.cos(bascule) };
    };
    const projeter = (p: PointPlan, z: number) => {
      const { x, y } = ecran(p, z);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    };
    const trait = (a: PointPlan, za: number, b: PointPlan, zb: number) => `M${projeter(a, za)}L${projeter(b, zb)}`;
    const face = (a: PointPlan, b: PointPlan, bas: number, haut: number) =>
      `${projeter(a, bas)} ${projeter(b, bas)} ${projeter(b, haut)} ${projeter(a, haut)}`;
    const entre = (a: PointPlan, b: PointPlan, t: number): PointPlan => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

    const marques: Array<{ points: string }> = [];
    /** Milieu de chaque pan, pour son étiquette, et largeur qu'il occupe à l'écran. */
    const milieux: Array<{ pan: number; x: number; y: number; emprise: number }> = [];
    const poignees: Array<{ face: Face; x: number; y: number }> = [];

    const pans: Pan[] = liste.map((s, index) => {
      const ia = interieure[s.i];
      const ib = interieure[s.i + 1];
      const hauteurs = hauteursPan(vu, index);
      const departs = departsPan(vu, index);
      const sommets = sommetsPan(vu, index);
      const n = hauteurs.length;
      const reperes = reperesTravees(s.longueur, vu.largeurTravee);
      const rue = reperes.map((t) => entre(s.a, s.b, t));
      // Les montants intérieurs font face aux montants côté rue.
      const mur = reperes.map((t) => enFace(s.a, s.b, ia, ib, t * s.longueur));
      // Un montant monte jusqu'au sommet le plus haut de ses travées voisines.
      const voisines = (k: number) => [k - 1, k].filter((t) => t >= 0 && t < n);
      const tete = Array.from({ length: n + 1 }, (_, k) => Math.max(...voisines(k).map((t) => hauteurs[t])));
      const planchersDe = (t: number) => niveauxDe(hauteurs[t]);

      const file = (poteaux: PointPlan[]) => {
        let d = '';
        poteaux.forEach((p, k) => (d += trait(p, 0, p, tete[k])));
        hauteurs.forEach((_, k) => planchersDe(k).forEach((z) => (d += trait(poteaux[k], z, poteaux[k + 1], z))));
        return d;
      };
      let diagonales = '';
      let traverses = '';
      const planchers: string[] = [];
      hauteurs.forEach((_, k) => {
        planchersDe(k).forEach((z, niveau, tous) => {
          const dessous = niveau === 0 ? 0 : tous[niveau - 1];
          if (k % 4 === 0) {
            const [g, d] = niveau % 2 === 0 ? [k, k + 1] : [k + 1, k];
            diagonales += trait(rue[g], dessous, rue[d], z);
          }
          planchers.push(`${projeter(rue[k], z)} ${projeter(rue[k + 1], z)} ${projeter(mur[k + 1], z)} ${projeter(mur[k], z)}`);
        });
      });
      rue.forEach((p, k) => new Set(voisines(k).flatMap(planchersDe)).forEach((z) => (traverses += trait(p, z, mur[k], z))));
      // Assise au sol sous chaque travée.
      const assises = hauteurs.map((_, k) => `${projeter(rue[k], 0)} ${projeter(rue[k + 1], 0)} ${projeter(mur[k + 1], 0)} ${projeter(mur[k], 0)}`);

      if (selection && selection.pan === index) {
        const rangs = selection.entier ? hauteurs.map((_, k) => k) : [selection.travee];
        rangs.forEach((k) =>
          marques.push({ points: face(rue[k], rue[k + 1], avecToile ? departs[k] : 0, avecToile ? sommets[k] : hauteurs[k]) }),
        );
        const k = selection.travee;
        const milieu = selection.entier ? entre(s.a, s.b, 0.5) : entre(rue[k], rue[k + 1], 0.5);
        // L'échafaudage et la toile se règlent chacun à leur poignée, ensemble.
        poignees.push({ face: 'haut', ...ecran(milieu, hauteurs[k]) });
        if (avecToile) {
          poignees.push({ face: 'sommet', ...ecran(milieu, sommets[k]) });
          poignees.push({ face: 'bas', ...ecran(milieu, departs[k]) });
        }
      }

      const central = Math.floor(n / 2);
      milieux.push({
        pan: index,
        ...ecran(entre(s.a, s.b, 0.5), avecToile ? (departs[central] + sommets[central]) / 2 : hauteurs[central] / 2),
        emprise: Math.abs(travers(s.b) - travers(s.a)),
      });

      const proRue = (profondeur(s.a) + profondeur(s.b)) / 2;
      const proMur = (profondeur(ia) + profondeur(ib)) / 2;

      const faceMur = <path key="mur" d={file(mur)} stroke="#94a3b8" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" pointerEvents="none" />;
      const faceRue = (
        <g key="rue">
          <path d={file(rue)} stroke="#334155" strokeWidth="1.6" fill="none" vectorEffect="non-scaling-stroke" pointerEvents="none" />
          <path d={diagonales} stroke="#64748b" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" pointerEvents="none" />
          {avecToile &&
            hauteurs.map((h, k) => (
              <polygon
                key={`toile${k}`}
                points={face(rue[k], rue[k + 1], departs[k], sommets[k])}
                fill={toile === 'microperforee' ? 'url(#toile-micro)' : '#ec4899'}
                fillOpacity={toile === 'microperforee' ? 1 : 0.55}
                stroke="#db2777"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
                pointerEvents="none"
              />
            ))}
          {hauteurs.map((h, k) => (
            // Zone de sélection de la travée, du pied jusqu'en haut.
            <polygon
              key={k}
              data-element={`${index}:${k}`}
              points={face(rue[k], rue[k + 1], 0, h)}
              fill="transparent"
              pointerEvents="all"
              className={apercu ? undefined : 'cursor-pointer'}
            />
          ))}
        </g>
      );
      const structure = (
        <g key="structure" pointerEvents="none">
          {planchers.map((points, k) => (
            <polygon key={k} points={points} fill="#cbd5e1" fillOpacity="0.55" />
          ))}
          <path d={traverses} stroke="#64748b" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" />
        </g>
      );

      return {
        profondeur: (proRue + proMur) / 2,
        elements: (
          <g key={index}>
            {assises.map((points, k) => (
              <polygon key={`sol${k}`} points={points} fill="#cbd5e1" stroke="#94a3b8" strokeWidth="0.5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
            ))}
            {proRue >= proMur ? [faceMur, structure, faceRue] : [faceRue, structure, faceMur]}
          </g>
        ),
      };
    });

    // Les pans les plus éloignés sont dessinés en premier.
    pans.sort((a, b) => a.profondeur - b.profondeur);
    // Cadre indépendant des angles : il contient la sphère qui enveloppe tout
    // l'échafaudage. L'échelle ne change donc pas quand celui-ci pivote.
    const rayonSol = Math.max(...sol.map((p) => Math.hypot(p.x - axe.x, p.y - axe.y)));
    const sphere = Math.hypot(rayonSol, hautMax / 2);
    const demi = sphere * 1.06 + 0.4;
    const rayon = sphere * 0.044 + 0.15;
    // Toile affichée, la poignée de l'échafaudage se place au-dessus de son sommet
    // (à l'écran, quel que soit l'angle) : elle ne masque pas celle du haut de la toile.
    const decalage = avecToile ? rayon * 2.3 : 0;
    return {
      pans: pans.map((p) => p.elements),
      marques,
      poignees: poignees.map((p) =>
        p.face === 'haut' ? { ...p, x: p.x + decalage * Math.sin(bascule), y: p.y - decalage * Math.cos(bascule) } : p,
      ),
      milieux,
      cadre: { l: 2 * demi, h: 2 * demi },
      rayon,
      viewBox: `${-demi} ${-demi} ${2 * demi} ${2 * demi}`,
    };
  }, [vu, liste, angles, avecToile, toile, selection?.pan, selection?.travee, selection?.entier]);

  // Étiquettes « pan et surface » : les plus larges d'abord ; un pan vu de chant ou
  // une étiquette qui en recouvrirait une autre sont laissés au tableau.
  const echelle = rendu ? Math.min(taille.l / rendu.cadre.l, taille.h / rendu.cadre.h) || 1 : 1;
  const etiquettes: Array<{ x: number; y: number; texte: string; l: number; h: number }> = [];
  [...((avecPans ? rendu?.milieux : undefined) ?? [])]
    .sort((a, b) => b.emprise - a.emprise)
    .forEach((m) => {
      const texte = apercu ? `Pan ${m.pan + 1}` : `Pan ${m.pan + 1} · ${metresCarres(surfacePan(implantation, m.pan))}`;
      const l = (texte.length * 5.6 + 12) / echelle;
      const h = 17 / echelle;
      if (m.emprise * echelle < 45) return;
      if (etiquettes.some((e) => Math.abs(e.x - m.x) < (e.l + l) / 2 && Math.abs(e.y - m.y) < h)) return;
      etiquettes.push({ x: m.x, y: m.y, texte, l, h });
    });

  const total = lineaire(implantation);
  const hauteurs = toutesHauteurs(vu);
  // Nulle tant que la hauteur n'est pas saisie : l'aperçu ne chiffre rien.
  const aire = surface(implantation);

  return (
    <div>
      {rendu ? (
        <>
          <div className="relative">
            <EncartOptions
              options={[
                ['Afficher la toile', avecToile, setAvecToile],
                ['Afficher les pans', avecPans, setAvecPans],
              ]}
            />
            {/* Indicateurs distincts, mis à jour à chaque réglage, comme le métrage sur le plan :
                l'échafaudage en noir, la toile en rose comme leurs poignées */}
            <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-col items-start gap-1" aria-live="polite">
              <div className="rounded-md bg-black px-2.5 py-1.5 text-white shadow-md">
                <span className="block text-[10px] font-normal uppercase tracking-wide text-gray-300">Échafaudage</span>
                <span className="block text-sm font-medium leading-tight">
                  {`${Number(total.toFixed(2)).toLocaleString('fr-FR')} ml`}
                </span>
              </div>
              <div className="rounded-md bg-pink-600 px-2.5 py-1.5 text-white shadow-md">
                <span className="block text-[10px] font-normal uppercase tracking-wide text-pink-100">Toile</span>
                <span className="block text-sm font-medium leading-tight">
                  {aire > 0 ? metresCarres(aire) : '—'}
                </span>
              </div>
            </div>
          <svg
            ref={svg}
            viewBox={rendu.viewBox}
            role="application"
            aria-label={`Modèle de l'échafaudage : ${metres(Number(total.toFixed(2)))} de linéaire, hauteur ${libelleHauteurs(hauteurs)}. Flèches pour le faire pivoter, Maj + flèches gauche et droite pour le basculer.`}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Escape') return setChoix(null);
              const lateral = e.key === 'ArrowLeft' ? -10 : e.key === 'ArrowRight' ? 10 : 0;
              const vertical = e.key === 'ArrowUp' ? -10 : e.key === 'ArrowDown' ? 10 : 0;
              if (!lateral && !vertical) return;
              e.preventDefault();
              pivoter(e.shiftKey ? { bascule: lateral } : { azimut: lateral, inclinaison: vertical });
            }}
            className="block w-full h-[360px] md:h-[440px] pt-24 pb-10 lg:py-0 rounded-lg border-2 border-slate-200 bg-slate-50 cursor-grab active:cursor-grabbing select-none"
            style={{ touchAction: 'pan-y', ...(coteACote && { height: HAUTEUR_COTE_A_COTE_PX }) }}
            onPointerDown={(e) => {
              rotation.current = {
                x: e.clientX,
                y: e.clientY,
                angles,
                basculer: e.shiftKey,
                bouge: false,
                cible: (e.target as Element).getAttribute('data-element'),
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const r = rotation.current;
              if (!r) return;
              const dx = e.clientX - r.x;
              const dy = e.clientY - r.y;
              if (!r.bouge && Math.hypot(dx, dy) < SEUIL_GLISSE_PX) return;
              r.bouge = true;
              setAngles(
                r.basculer
                  ? { ...r.angles, bascule: tour(Math.round(r.angles.bascule + dx * 0.5)) }
                  : {
                      ...r.angles,
                      azimut: tour(Math.round(r.angles.azimut + dx * 0.5)),
                      inclinaison: inclinaisonBornee(r.angles.inclinaison + dy * 0.4),
                    },
              );
            }}
            onPointerCancel={() => (rotation.current = null)}
            onPointerUp={() => {
              const r = rotation.current;
              rotation.current = null;
              if (!r || r.bouge || apercu) return;
              if (!r.cible) return setChoix(null);
              const [pan, travee] = r.cible.split(':').map(Number);
              // Un second clic sur la même travée prend tout le pan, et inversement.
              const encore = choix?.pan === pan && choix.travee === travee;
              setChoix({ pan, travee, entier: encore ? !choix.entier : false });
            }}
          >
            <defs>
              <pattern id="toile-micro" patternUnits="userSpaceOnUse" width="0.5" height="0.5">
                <rect width="0.5" height="0.5" fill="#ec4899" fillOpacity="0.18" />
                <circle cx="0.25" cy="0.25" r="0.14" fill="#ec4899" fillOpacity="0.55" />
              </pattern>
            </defs>
            {rendu.pans}
            {rendu.marques.map((m, i) => (
              <polygon key={i} points={m.points} fill="#facc15" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2.5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
            ))}
            {etiquettes.map((e) => (
              <g key={e.texte} pointerEvents="none" data-etiquette>
                <rect x={e.x - e.l / 2} y={e.y - e.h / 2} width={e.l} height={e.h} rx={4 / echelle} fill="#ffffff" fillOpacity="0.94" stroke="#0f172a" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                <text x={e.x} y={e.y} textAnchor="middle" dominantBaseline="central" fontSize={10.5 / echelle} fontWeight="500" fill="#0f172a">
                  {e.texte}
                </text>
              </g>
            ))}
            {rendu.poignees.map((p) => {
              const r = rendu.rayon;
              return (
                <g
                  key={p.face}
                  data-poignee={p.face}
                  className="cursor-ns-resize"
                  style={{ touchAction: 'none' }}
                  aria-label={
                    p.face === 'haut'
                      ? "Tirez pour changer la hauteur de l'échafaudage"
                      : p.face === 'sommet'
                        ? 'Tirez pour abaisser ou remonter le haut de la toile'
                        : 'Tirez pour relever ou redescendre le bas de la toile'
                  }
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    tirage.current = { face: p.face, x: e.clientX, y: e.clientY, valeur: valeurChoisie(p.face), pixelsParMetre: svg.current!.getScreenCTM()!.a };
                  }}
                  onPointerMove={(e) => {
                    const t = tirage.current;
                    if (!t) return;
                    // Réglage par demi-mètre, ramené dans les bornes avant d'être comparé :
                    // tirer sous le pied ne change rien.
                    // La verticale de l'échafaudage suit la bascule de la vue.
                    const montee =
                      (e.clientX - t.x) * Math.sin(radians(angles.bascule)) - (e.clientY - t.y) * Math.cos(radians(angles.bascule));
                    const metre = montee / (t.pixelsParMetre * Math.cos(radians(angles.inclinaison)));
                    const v = limiter(t.face, Math.round((t.valeur + metre) * 2) / 2);
                    if (v !== valeurChoisie(t.face)) regler(t.face, v);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    tirage.current = null;
                  }}
                >
                  <circle cx={p.x} cy={p.y} r={r * 1.8} fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={r} fill={p.face === 'haut' ? '#0f172a' : '#db2777'}
                    data-couleur={p.face === 'haut' ? 'echafaudage' : 'toile'} stroke="#ffffff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  <path
                    d={`M${p.x} ${p.y - r * 0.6}V${p.y + r * 0.6}M${p.x - r * 0.35} ${p.y - r * 0.25}l${r * 0.35} ${-r * 0.35}l${r * 0.35} ${r * 0.35}M${p.x - r * 0.35} ${p.y + r * 0.25}l${r * 0.35} ${r * 0.35}l${r * 0.35} ${-r * 0.35}`}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    fill="none"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>
            {/* Boutons de vue : indispensables au doigt, où le glisser vertical fait défiler la page */}
            <div className="absolute bottom-2 right-2 z-10 flex gap-1 lg:bottom-auto lg:right-3 lg:top-[4.5rem] lg:flex-col" role="group" aria-label="Orientation de la vue">
              {(
                [
                  ['Incliner : voir plus de dessus', ChevronUp, () => pivoter({ inclinaison: PAS_BOUTON })],
                  ['Incliner : voir plus de face', ChevronDown, () => pivoter({ inclinaison: -PAS_BOUTON })],
                  ['Basculer vers la gauche', RotateCcw, () => pivoter({ bascule: -PAS_BOUTON })],
                  ['Basculer vers la droite', RotateCw, () => pivoter({ bascule: PAS_BOUTON })],
                  ['Revenir à la vue de départ', Home, () => setAngles(VUE_INITIALE)],
                ] as const
              ).map(([libelle, Icone, action]) => (
                <button
                  key={libelle}
                  type="button"
                  title={libelle}
                  aria-label={libelle}
                  onClick={action}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-black hover:border-black"
                >
                  <Icone className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <div className="mt-2 min-h-9 text-xs text-gray-500 lg:min-h-12" aria-live="polite">
            {apercu ? (
              <p>
                <span className="font-medium text-black">Aperçu à {metres(HAUTEUR_APERCU_M)} :</span> indiquez votre hauteur
                ci-dessous. Glissez pour faire pivoter.
              </p>
            ) : selection ? (
              <p>
                <span className="font-medium text-black">
                  {selection.entier
                    ? `Pan ${selection.pan + 1} entier`
                    : `Pan ${selection.pan + 1}, travée ${selection.travee + 1} (${metres(
                        Number(largeursTravees(liste[selection.pan].longueur, implantation.largeurTravee)[selection.travee].toFixed(2)),
                      )})`}
                </span>{' '}
                :{' '}
                {`échafaudage de ${selection.entier ? libelleHauteurs(hauteursPan(implantation, selection.pan)) : metres(valeurChoisie('haut'))} de haut`}
                {avecToile
                  ? `, toile de ${metresCarres(
                      selection.entier
                        ? surfacePan(implantation, selection.pan)
                        : largeursTravees(liste[selection.pan].longueur, implantation.largeurTravee)[selection.travee] *
                            (valeurChoisie('sommet') - valeurChoisie('bas')),
                    )}`
                  : ''}
                . Poignée noire : hauteur de l'échafaudage{avecToile ? ' ; poignées roses : haut et bas de la toile' : ''}.{' '}
                {selection.entier ? 'Nouveau clic : la travée.' : 'Nouveau clic : tout le pan.'}
                {ajustee && (
                  <>
                    {' '}
                    <button type="button" className="text-xs font-medium text-black underline" onClick={retablir}>
                      Revenir aux valeurs générales
                    </button>
                  </>
                )}
              </p>
            ) : (
              <p>
                {avecToile
                  ? 'Cliquez une travée pour régler l’échafaudage (poignée noire) et sa toile (poignées roses).'
                  : 'Cliquez une travée pour régler la hauteur de l’échafaudage.'}{' '}
                Glissez pour faire pivoter, Maj + glisser pour basculer.
              </p>
            )}
          </div>
        </>
      ) : (
        <div
          className="flex h-[360px] md:h-[440px] items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-6 text-center text-sm text-gray-600"
          style={coteACote ? { height: HAUTEUR_COTE_A_COTE_PX } : undefined}
        >
          Dessinez au moins deux points sur le plan pour voir le modèle.
        </div>
      )}

    </div>
  );
}
