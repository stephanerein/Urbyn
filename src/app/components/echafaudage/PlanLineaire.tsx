import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, Redo2, RotateCw, Trash2, Undo2, X } from 'lucide-react';
import { Button } from '../ui/button';
import { ChampNombre } from './ChampNombre';
import { EncartOptions } from './EncartOptions';
import {
  FORMES,
  HAUTEUR_MAX_M,
  HAUTEUR_MIN_M,
  PAS_EXPERT_M,
  LINEAIRE_MAX_M,
  PAS_GRILLE_M,
  POINTS_MAX,
  PROFONDEUR_M,
  arrondiGrille,
  changerLongueur,
  coteBatiment,
  distance,
  fileInterieure,
  hauteursPan,
  lineaire,
  metres,
  reglerElement,
  segments,
  supprimerPoint,
  supprimerSegment,
  type Implantation,
  type PointPlan,
} from '../../lib/echafaudageModele';

// Vue de dessus : le client dessine le linéaire de l'échafaudage et le manipule.
// - clic sur le fond : prolonge le tracé ;
// - glisser le fond : déplace la vue ;
// - glisser un angle : le déplace ; glisser un côté : le décale ;
// - clic sur un côté : le sélectionne, pour en saisir la longueur ou le supprimer.
// Cotes, points et « + » sont toujours affichés, pour travailler au centimètre ;
// rien n'apparaît au survol.

/** Proportion hauteur / largeur du plan : un bandeau, un peu plus haut sur téléphone. */
const RATIO_LARGE = 0.4;
const RATIO_ETROIT = 0.7;
const LARGEUR_ETROITE_PX = 500;
/** Sur grand écran, le plan ne dépasse pas cette hauteur. */
const HAUTEUR_MAX_PX = 300;
/** Hauteur commune du plan et du modèle quand ils sont placés côte à côte. */
export const HAUTEUR_COTE_A_COTE_PX = 320;
const VUE_MIN_M = 8;
const VUE_MAX_M = 400;
const SEUIL_GLISSE_PX = 6;
/** Part haute du plan laissée au métrage et aux options quand on cadre la forme. */
const BANDE_HAUTE = 0.2;

interface Vue {
  x: number;
  y: number;
  /** Largeur visible, en mètres. */
  l: number;
}

/** Mémorise, pour la session, le choix d'alignement à 45° et 90°. */
const CLE_ALIGNEMENT = 'echafaudagePlanAlignement';

/** Aligne le nouveau point à 45° ou 90° du précédent. */
function aligner(precedent: PointPlan, p: PointPlan, grille: number): PointPlan {
  const pas = Math.PI / 4;
  const angle = Math.round(Math.atan2(p.y - precedent.y, p.x - precedent.x) / pas) * pas;
  const enDiagonale = Math.abs(Math.sin(2 * angle)) > 0.5;
  const longueur = arrondiGrille(distance(precedent, p), grille);
  const x = precedent.x + Math.cos(angle) * longueur;
  const y = precedent.y + Math.sin(angle) * longueur;
  return enDiagonale ? { x, y } : { x: arrondiGrille(x, grille), y: arrondiGrille(y, grille) };
}

const rectangle = (points: PointPlan[]) => {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};

/** Vue qui cadre toute la forme, avec une marge. */
function cadrer(points: PointPlan[], ratio = RATIO_LARGE): Vue {
  if (points.length === 0) return { x: 0, y: 0, l: 40 };
  const r = rectangle(points);
  const l = Math.min(
    VUE_MAX_M,
    Math.max(20, (r.x1 - r.x0) * 1.35 + 4, ((r.y1 - r.y0) * 1.2 + 3) / (1 - BANDE_HAUTE) / ratio),
  );
  return { x: (r.x0 + r.x1) / 2 - l / 2, y: (r.y0 + r.y1) / 2 - l * ratio * (0.5 + BANDE_HAUTE / 2), l };
}

const arrondiCm = (v: number) => Number(v.toFixed(2));

/** Historique des tracés, pour annuler et rétablir quelle que soit l'action. */
function useHistorique(points: PointPlan[], appliquer: (p: PointPlan[]) => void) {
  const [histoire, setHistoire] = useState({ liste: [points], i: 0 });
  const cle = JSON.stringify(points);
  useEffect(() => {
    // Attente brève : un glisser ne compte que pour une étape.
    const attente = setTimeout(() => {
      setHistoire((h) => {
        if (JSON.stringify(h.liste[h.i]) === cle) return h;
        const liste = [...h.liste.slice(0, h.i + 1), JSON.parse(cle) as PointPlan[]].slice(-50);
        return { liste, i: liste.length - 1 };
      });
    }, 350);
    return () => clearTimeout(attente);
  }, [cle]);

  const enAttente = JSON.stringify(histoire.liste[histoire.i]) !== cle;
  return {
    peutAnnuler: enAttente || histoire.i > 0,
    peutRetablir: !enAttente && histoire.i < histoire.liste.length - 1,
    annuler: () => {
      const i = enAttente ? histoire.i : Math.max(0, histoire.i - 1);
      setHistoire({ ...histoire, i });
      appliquer(histoire.liste[i]);
    },
    retablir: () => {
      const i = Math.min(histoire.liste.length - 1, histoire.i + 1);
      setHistoire({ ...histoire, i });
      appliquer(histoire.liste[i]);
    },
  };
}

export function PlanLineaire({
  implantation,
  onChange,
  coteACote,
}: {
  implantation: Implantation;
  onChange: (suivante: Implantation) => void;
  /** Plan placé à côté du modèle : il en prend la hauteur. */
  coteACote: boolean;
}) {
  const { points } = implantation;
  const poser = (suivants: PointPlan[]) => onChange({ ...implantation, points: suivants });
  const svg = useRef<SVGSVGElement>(null);
  /**
   * Alignement à 45° et 90° activé à la première arrivée ; le choix de
   * l'utilisateur est ensuite conservé pour la session (retour sur la page).
   */
  const [alignement, setAlignementEtat] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(CLE_ALIGNEMENT) !== 'non';
    } catch {
      return true;
    }
  });
  const setAlignement = (actif: boolean) => {
    setAlignementEtat(actif);
    try {
      sessionStorage.setItem(CLE_ALIGNEMENT, actif ? 'oui' : 'non');
    } catch {
      /* stockage indisponible : le choix ne vaut que pour cet affichage */
    }
  };
  /** Aimantation des points sur la grille de 50 cm, décochable dans l'encart du plan. */
  const [surGrille, setSurGrille] = useState(true);
  const [choisi, setChoisi] = useState<number | null>(null);
  const point = choisi !== null ? points[choisi] : undefined;
  /** Segment sélectionné, désigné par le rang de son point de départ. */
  const [segment, setSegment] = useState<number | null>(null);
  const historique = useHistorique(points, poser);

  const [vue, setVue] = useState<Vue>(() => (points.length ? cadrer(points) : { x: 0, y: 0, l: 40 }));
  /** Écartement des lignes dessinées : très dézoomé, 50 cm se confondraient en aplat. */
  const maille = vue.l <= 80 ? PAS_GRILLE_M : 5;
  /** Pas des points posés ou déplacés. */
  const pas = surGrille ? PAS_GRILLE_M : PAS_EXPERT_M;

  // Largeur du plan à l'écran : sur téléphone, cotes et points restent lisibles.
  const [pixels, setPixels] = useState(1000);
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observateur = new ResizeObserver(([entree]) => setPixels(entree.contentRect.width || 1000));
    observateur.observe(element);
    return () => observateur.disconnect();
  }, []);
  // Unité des épaisseurs et des textes : entre 15 et 25 pixels, quel que soit le zoom.
  const u = (vue.l * Math.min(25, Math.max(15, pixels / 40))) / pixels;
  const ratio = coteACote
    ? (HAUTEUR_COTE_A_COTE_PX - 4) / pixels
    : pixels < LARGEUR_ETROITE_PX
      ? RATIO_ETROIT
      : Math.min(RATIO_LARGE, HAUTEUR_MAX_PX / pixels);
  const hauteur = vue.l * ratio;
  // Changement de proportion (rotation du téléphone, fenêtre) : on recadre.
  useEffect(() => {
    if (points.length) setVue(cadrer(points, ratio));
  }, [ratio]);

  /** Zoome en gardant fixe le point donné (par défaut le centre de la vue). */
  const zoomer = (facteur: number, ancre?: PointPlan) =>
    setVue((v) => {
      const l = Math.min(VUE_MAX_M, Math.max(VUE_MIN_M, v.l * facteur));
      const a = ancre ?? { x: v.x + v.l / 2, y: v.y + (v.l * ratio) / 2 };
      const k = l / v.l;
      return { l, x: a.x - (a.x - v.x) * k, y: a.y - (a.y - v.y) * k };
    });

  // Ctrl ou ⌘ + molette (et le pincement du pavé tactile) zoome sous le curseur ;
  // la molette seule continue de faire défiler la page.
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const molette = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const cadre = element.getBoundingClientRect();
      setVue((v) => {
        const l = Math.min(VUE_MAX_M, Math.max(VUE_MIN_M, v.l * Math.exp(e.deltaY * 0.01)));
        const a = {
          x: v.x + ((e.clientX - cadre.left) / cadre.width) * v.l,
          y: v.y + ((e.clientY - cadre.top) / cadre.height) * v.l * (cadre.height / cadre.width),
        };
        const k = l / v.l;
        return { l, x: a.x - (a.x - v.x) * k, y: a.y - (a.y - v.y) * k };
      });
    };
    element.addEventListener('wheel', molette, { passive: false });
    return () => element.removeEventListener('wheel', molette);
  }, []);

  // Un point ajouté hors de la vue (saisie par cotes, forme, annulation) la recadre.
  const nombre = points.length;
  useEffect(() => {
    // Le tracé a changé de composition : la sélection n'a plus de sens.
    setSegment(null);
    if (glisse.current) return;
    setVue((v) =>
      points.some((p) => p.x < v.x || p.x > v.x + v.l || p.y < v.y || p.y > v.y + v.l * ratio) ? cadrer(points, ratio) : v,
    );
  }, [nombre]);

  const position = (e: { clientX: number; clientY: number }): PointPlan => {
    const cadre = svg.current!.getBoundingClientRect();
    return {
      x: vue.x + ((e.clientX - cadre.left) / cadre.width) * vue.l,
      y: vue.y + ((e.clientY - cadre.top) / cadre.height) * hauteur,
    };
  };

  // ── Glisser ───────────────────────────────────────────────────────────────
  // Un seul geste à la fois : la vue, un point, un pan ou toute la forme.
  // Sous le seuil de déplacement, le geste est un simple clic.
  type Geste = { client: PointPlan; bouge: boolean } & (
    | { type: 'vue'; vue: Vue }
    | { type: 'point'; index: number }
    | { type: 'pan'; index: number; depart: PointPlan; points: PointPlan[] }
  );
  const glisse = useRef<Geste | null>(null);

  const commencer = (e: React.PointerEvent<SVGElement>, geste: Geste) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    glisse.current = geste;
  };

  const debut = (e: React.PointerEvent) => ({ client: { x: e.clientX, y: e.clientY }, bouge: false });

  const bouger = (e: React.PointerEvent) => {
    const geste = glisse.current;
    if (!geste) return;
    const dxEcran = e.clientX - geste.client.x;
    const dyEcran = e.clientY - geste.client.y;
    if (!geste.bouge && Math.hypot(dxEcran, dyEcran) < SEUIL_GLISSE_PX) return;
    geste.bouge = true;
    if (geste.type === 'vue') {
      const echelle = geste.vue.l / pixels;
      setVue({ ...geste.vue, x: geste.vue.x - dxEcran * echelle, y: geste.vue.y - dyEcran * echelle });
      return;
    }
    if (geste.type === 'point') {
      deplacer(geste.index, position(e));
      return;
    }
    const ici = position(e);
    // Sur la grille, c'est le premier point du côté qui rejoint un croisement : la longueur est conservée.
    const repere = surGrille ? geste.points[geste.index] : { x: 0, y: 0 };
    const dx = arrondiGrille(repere.x + ici.x - geste.depart.x, pas) - repere.x;
    const dy = arrondiGrille(repere.y + ici.y - geste.depart.y, pas) - repere.y;
    poser(
      geste.points.map((p, k) =>
        k === geste.index || k === geste.index + 1 ? { ...p, x: arrondiCm(p.x + dx), y: arrondiCm(p.y + dy) } : p,
      ),
    );
  };

  const terminer = (e: React.PointerEvent) => {
    const geste = glisse.current;
    glisse.current = null;
    if (!geste || geste.bouge) return;
    if (geste.type === 'pan') {
      setSegment(geste.index);
      setChoisi(null);
    }
    // Clic sur le fond : il désélectionne un côté, sinon il prolonge le tracé.
    else if (geste.type === 'vue') {
      setChoisi(null);
      if (segment !== null) setSegment(null);
      else ajouter(position(e));
    }
  };

  // ── Actions sur le tracé ──────────────────────────────────────────────────
  /** Point qui serait posé à cet endroit, ou null s'il n'y en a pas lieu. */
  const futurPoint = (brut: PointPlan): PointPlan | null => {
    if (points.length >= POINTS_MAX) return null;
    const precedent = points[points.length - 1];
    const vise = precedent && alignement ? aligner(precedent, brut, pas) : brut;
    // En diagonale, l'alignement ne tombe sur la grille que si on l'y ramène.
    const p =
      precedent && alignement && !surGrille ? vise : { x: arrondiGrille(vise.x, pas), y: arrondiGrille(vise.y, pas) };
    return precedent && distance(precedent, p) < pas ? null : p;
  };

  const ajouter = (brut: PointPlan) => {
    const p = futurPoint(brut);
    if (p) poser([...points, p]);
  };

  const total = lineaire(implantation);

  const deplacer = (i: number, p: PointPlan, grille = pas) =>
    poser(points.map((q, k) => (k === i ? { ...q, x: arrondiGrille(p.x, grille), y: arrondiGrille(p.y, grille) } : q)));

  /** Insère un point au milieu d'un pan, pour dessiner un décroché ou un pan coupé. */
  const inserer = (a: PointPlan, b: PointPlan) => {
    if (points.length >= POINTS_MAX) return;
    const i = points.indexOf(a);
    const milieu = { x: arrondiGrille((a.x + b.x) / 2, PAS_EXPERT_M), y: arrondiGrille((a.y + b.y) / 2, PAS_EXPERT_M), h: a.h, b: a.b, t: a.t };
    // Le pan est coupé en deux : ses travées changent, sa hauteur est conservée.
    poser([...points.slice(0, i), { ...a, travees: undefined, basTravees: undefined, sommetTravees: undefined }, milieu, ...points.slice(i + 1)]);
    setChoisi(i + 1);
  };

  const supprimer = (i: number) => {
    poser(supprimerPoint(points, i));
    setChoisi(null);
  };

  const retirerSegment = (i: number) => {
    poser(supprimerSegment(points, i));
    setSegment(null);
    setChoisi(null);
  };

  /** Transforme toute la forme autour de son centre. */
  const transformer = (f: (dx: number, dy: number) => [number, number]) => {
    const r = rectangle(points);
    const cx = (r.x0 + r.x1) / 2;
    const cy = (r.y0 + r.y1) / 2;
    poser(
      points.map((p) => {
        const [dx, dy] = f(p.x - cx, p.y - cy);
        return { ...p, x: arrondiCm(cx + dx), y: arrondiCm(cy + dy) };
      }),
    );
  };

  const fleches = (e: React.KeyboardEvent): [number, number] | null => {
    const sens: Record<string, [number, number]> = {
      ArrowLeft: [-pas, 0],
      ArrowRight: [pas, 0],
      ArrowUp: [0, -pas],
      ArrowDown: [0, pas],
    };
    const d = sens[e.key];
    if (!d) return null;
    e.preventDefault();
    return d;
  };

  const liste = segments(implantation);
  const interieure = fileInterieure(implantation);
  const trace = liste.map((s) => `M${s.a.x} ${s.a.y}L${s.b.x} ${s.b.y}`).join('');
  const segmentChoisi = liste.find((s) => s.i === segment);

  // Grille dessinée, avec un trait plus soutenu tous les 5 m.
  const lignes = (debut: number, etendue: number) =>
    Array.from({ length: Math.floor(etendue / maille) + 2 }, (_, i) => Math.floor(debut / maille) * maille + i * maille);

  const outil = (libelle: string, icone: React.ReactNode, action: () => void, inactif = false) => (
    <Button variant="outline" size="sm" title={libelle} aria-label={libelle} disabled={inactif} onClick={action}>
      {icone}
    </Button>
  );

  return (
    <div
      onKeyDown={(e) => {
        if (e.key === 'Escape') return setSegment(null);
        if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.target instanceof HTMLInputElement) return;
        e.preventDefault();
        if (e.shiftKey) historique.retablir();
        else historique.annuler();
      }}
    >
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-sm text-gray-600">Partir d'une forme :</span>
        {FORMES.map((forme) => (
          <Button
            key={forme.nom}
            variant="outline"
            size="sm"
            onClick={() => {
              poser(forme.points);
              setVue(cadrer(forme.points, ratio));
              setChoisi(null);
              setSegment(null);
            }}
          >
            {forme.nom}
          </Button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3" role="toolbar" aria-label="Outils du plan">
        <span className="flex gap-1">
          {outil('Annuler', <Undo2 className="h-4 w-4" />, () => { setSegment(null); historique.annuler(); }, !historique.peutAnnuler)}
          {outil('Rétablir', <Redo2 className="h-4 w-4" />, () => { setSegment(null); historique.retablir(); }, !historique.peutRetablir)}
        </span>
        <span className="flex gap-1">
          {outil(
            'Pivoter de 90°',
            <RotateCw className="h-4 w-4" />,
            () => transformer((dx, dy) => [-dy, dx]),
            points.length < 2,
          )}
          <Button variant="outline" size="sm" disabled={points.length === 0} onClick={() => poser([])}>
            Tout effacer
          </Button>
        </span>
        <span className="ml-auto flex gap-1">
          {outil('Zoomer', <Plus className="h-4 w-4" />, () => zoomer(1 / 1.4), vue.l <= VUE_MIN_M)}
          {outil('Dézoomer', <Minus className="h-4 w-4" />, () => zoomer(1.4), vue.l >= VUE_MAX_M)}
          <Button variant="outline" size="sm" disabled={points.length === 0} onClick={() => setVue(cadrer(points, ratio))}>
            <Maximize2 className="h-4 w-4 mr-1" />
            Recentrer
          </Button>
        </span>
      </div>

      <div className="relative">
        {/* Indicateur de métrage, mis à jour à chaque point */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-md bg-black px-2.5 py-1.5 text-white shadow-md" aria-live="polite">
          <span className="block text-[10px] font-normal uppercase tracking-wide text-gray-300">Métrage linéaire</span>
          <span className="block text-sm font-medium leading-tight">{metres(Number(total.toFixed(2)))}</span>
        </div>
        <EncartOptions
          options={[
            ['Aligner à 45° et 90°', alignement, setAlignement],
            ['Aligner sur la grille', surGrille, setSurGrille],
          ]}
        />
      <svg
        ref={svg}
        viewBox={`${vue.x} ${vue.y} ${vue.l} ${hauteur}`}
        role="application"
        aria-label="Plan vu de dessus : cliquez pour prolonger le tracé, glissez le fond pour déplacer la vue"
        className="block w-full rounded-lg border-2 border-slate-200 bg-white cursor-crosshair select-none"
        style={{ touchAction: 'none', ...(coteACote ? { height: HAUTEUR_COTE_A_COTE_PX } : { aspectRatio: `${1 / ratio}` }) }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          commencer(e, { type: 'vue', vue, ...debut(e) });
        }}
        onPointerMove={bouger}
        onPointerUp={terminer}
        onPointerCancel={() => (glisse.current = null)}
      >
        {lignes(vue.x, vue.l).map((x) => (
          <line key={`v${x}`} x1={x} y1={vue.y} x2={x} y2={vue.y + hauteur} stroke={x % 5 === 0 ? '#b8c4d4' : '#e2e8f0'} strokeWidth={0.04 * u} />
        ))}
        {lignes(vue.y, hauteur).map((y) => (
          <line key={`h${y}`} x1={vue.x} y1={y} x2={vue.x + vue.l} y2={y} stroke={y % 5 === 0 ? '#b8c4d4' : '#e2e8f0'} strokeWidth={0.04 * u} />
        ))}

        {/* Emprise de l'échafaudage (profondeur), côté bâtiment */}
        {liste.map((s) => {
          const ia = interieure[s.i];
          const ib = interieure[s.i + 1];
          if (!ia || !ib) return null;
          return (
            <polygon
              key={s.i}
              points={`${s.a.x},${s.a.y} ${s.b.x},${s.b.y} ${ib.x},${ib.y} ${ia.x},${ia.y}`}
              fill="#fce7f3"
              stroke="#db2777"
              strokeWidth={0.05 * u}
              pointerEvents="none"
            />
          );
        })}

        <path d={trace} fill="none" stroke="#0f172a" strokeWidth={0.22 * u} strokeLinecap="round" pointerEvents="none" />

        {segmentChoisi && (
          <line
            x1={segmentChoisi.a.x}
            y1={segmentChoisi.a.y}
            x2={segmentChoisi.b.x}
            y2={segmentChoisi.b.y}
            stroke="#db2777"
            strokeWidth={0.55 * u}
            strokeLinecap="round"
            pointerEvents="none"
          />
        )}

        {/* Zones de prise des côtés : un clic sélectionne, un glisser décale */}
        {liste.map((s, rang) => (
          <line
            key={`prise${s.i}`}
            data-segment={s.i}
            x1={s.a.x}
            y1={s.a.y}
            x2={s.b.x}
            y2={s.b.y}
            stroke="transparent"
            strokeWidth={1.1 * u}
            tabIndex={0}
            role="button"
            aria-label={`Côté ${rang + 1} : Entrée pour le sélectionner, Suppr pour le retirer, flèches pour le décaler`}
            className="cursor-pointer focus:outline-none focus-visible:stroke-pink-300/60"
            onPointerDown={(e) => commencer(e, { type: 'pan', index: s.i, depart: position(e), points, ...debut(e) })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSegment(s.i);
                return;
              }
              if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                retirerSegment(s.i);
                return;
              }
              const d = fleches(e);
              if (d) poser(points.map((p, k) => (k === s.i || k === s.i + 1 ? { ...p, x: arrondiCm(p.x + d[0]), y: arrondiCm(p.y + d[1]) } : p)));
            }}
          />
        ))}

        {/* Cotes côté rue (omises sur les côtés trop courts) */}
        {liste.map((s) => {
          if (s.longueur < 1.8 * u) return null;
          const l = s.longueur || 1;
          const cote = coteBatiment(points);
          const nx = (-(s.b.y - s.a.y) / l) * cote;
          const ny = ((s.b.x - s.a.x) / l) * cote;
          // À côté d'un côté plutôt vertical, le texte part du trait pour ne pas couvrir le « + ».
          const lateral = Math.abs(nx) > 0.5;
          const ecart = (lateral ? 0.8 : 1.1) * u;
          return (
            <text
              key={s.i}
              x={(s.a.x + s.b.x) / 2 + nx * ecart}
              y={(s.a.y + s.b.y) / 2 + ny * ecart}
              textAnchor={lateral ? (nx > 0 ? 'start' : 'end') : 'middle'}
              dominantBaseline="central"
              fontSize={0.8 * u}
              fontWeight="500"
              fill="#0f172a"
              stroke="#ffffff"
              strokeWidth={0.28 * u}
              paintOrder="stroke"
              pointerEvents="none"
            >
              {metres(s.longueur)}
            </text>
          );
        })}

        {/* « + » au milieu de chaque côté pour y insérer un point */}
        {liste.map((s) => {
          if (s.longueur < 2 * u) return null;
          const x = (s.a.x + s.b.x) / 2;
          const y = (s.a.y + s.b.y) / 2;
          return (
            <g
              key={`plus${s.i}`}
              tabIndex={0}
              role="button"
              aria-label={`Insérer un point au milieu du côté partant du point ${s.i + 1}`}
              className="cursor-copy focus:outline-none [&:focus-visible>circle]:stroke-pink-500"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => {
                e.stopPropagation();
                inserer(s.a, s.b);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inserer(s.a, s.b);
                }
              }}
            >
              <circle cx={x} cy={y} r={0.42 * u} fill="#ffffff" stroke="#db2777" strokeWidth={0.12 * u} />
              <path d={`M${x - 0.22 * u} ${y}H${x + 0.22 * u}M${x} ${y - 0.22 * u}V${y + 0.22 * u}`} stroke="#db2777" strokeWidth={0.12 * u} />
            </g>
          );
        })}

        {/* Angles */}
        {points.map((p, i) => (
          <g
            key={i}
            data-point={i}
            tabIndex={0}
            role="button"
            aria-label={`Angle ${i + 1} : glissez ou utilisez les flèches pour le déplacer`}
            className="cursor-grab focus:outline-none active:cursor-grabbing [&:focus-visible>circle]:stroke-pink-500"
            onPointerDown={(e) => {
              setChoisi(i);
              setSegment(null);
              commencer(e, { type: 'point', index: i, ...debut(e) });
            }}
            onKeyDown={(e) => {
              setChoisi(i);
              if (e.key === 'Delete' || e.key === 'Backspace') {
                e.preventDefault();
                supprimer(i);
                return;
              }
              const d = fleches(e);
              if (d) deplacer(i, { x: p.x + d[0], y: p.y + d[1] });
            }}
          >
            <circle cx={p.x} cy={p.y} r={0.9 * u} fill="transparent" strokeWidth={0.12 * u} />
            <circle
              cx={p.x}
              cy={p.y}
              r={0.38 * u}
              fill={choisi === i ? '#db2777' : '#0f172a'}
              stroke="#ffffff"
              strokeWidth={0.12 * u}
            />
          </g>
        ))}

        {points.length === 0 && (
          <text x={vue.x + vue.l / 2} y={vue.y + hauteur / 2} textAnchor="middle" fontSize={1.1 * u} fill="#64748b" pointerEvents="none">
            Cliquez pour commencer le tracé
          </text>
        )}
      </svg>
      </div>

      {/* Sous le plan, pour ne rien masquer du tracé */}
      <div className="mt-2 min-h-9 lg:min-h-12" aria-live="polite">
        {segmentChoisi ? (
          <div className="flex flex-wrap items-end gap-3">
            <p className="text-sm font-bold text-black self-center">Pan {liste.indexOf(segmentChoisi) + 1}</p>
            <div className="w-36">
              {/* Un autre côté, une autre valeur : le champ est recréé et reprend le focus */}
              <ChampNombre
                key={segmentChoisi.i}
                id="segment-longueur"
                libelle="Longueur (m)"
                valeur={Number(segmentChoisi.longueur.toFixed(2))}
                min={PAS_EXPERT_M}
                max={LINEAIRE_MAX_M}
                autoFocus={coteACote}
                onValider={(v) => poser(changerLongueur(points, segmentChoisi.i, v))}
              />
            </div>
            {/* Hauteur de l'échafaudage sur ce pan, une fois la hauteur générale saisie */}
            {implantation.hauteur !== null && (
              <div className="w-48">
                <ChampNombre
                  key={`hauteur-${segmentChoisi.i}`}
                  id="segment-hauteur"
                  libelle="Hauteur maximale de l'échafaudage (m)"
                  valeur={Math.max(...hauteursPan(implantation, liste.indexOf(segmentChoisi)))}
                  min={HAUTEUR_MIN_M}
                  max={HAUTEUR_MAX_M}
                  borne
                  onValider={(v) => onChange(reglerElement(implantation, 'haut', liste.indexOf(segmentChoisi), null, v))}
                />
              </div>
            )}
            <Button size="sm" className="bg-black text-white hover:bg-gray-800" onClick={() => retirerSegment(segmentChoisi.i)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Supprimer ce segment
            </Button>
            <Button variant="ghost" size="sm" aria-label="Désélectionner" onClick={() => setSegment(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : point && choisi !== null ? (
          <div className="flex flex-wrap items-end gap-3">
            <p className="text-sm font-bold text-black self-center">Point {choisi + 1}</p>
            <div className="w-36">
              <ChampNombre id="point-x" libelle="Horizontal (m)" valeur={point.x} min={-1000} max={1000} onValider={(x) => deplacer(choisi, { x, y: point.y }, PAS_EXPERT_M)} />
            </div>
            <div className="w-36">
              <ChampNombre id="point-y" libelle="Vertical (m)" valeur={point.y} min={-1000} max={1000} onValider={(y) => deplacer(choisi, { x: point.x, y }, PAS_EXPERT_M)} />
            </div>
            <Button variant="outline" size="sm" onClick={() => supprimer(choisi)}>
              Supprimer ce point
            </Button>
            <Button variant="ghost" size="sm" aria-label="Désélectionner" onClick={() => setChoisi(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <p className="text-xs text-gray-500">
            Cliquez pour tracer, un point pour le positionner, un côté pour en saisir la longueur ou le supprimer ;
            «&nbsp;+&nbsp;» insère un point.
            Carreau&nbsp;: {maille < 1 ? '50\u00a0cm' : `${maille}\u00a0m`}&nbsp;; bande rose&nbsp;: côté bâtiment.
          </p>
        )}
      </div>
    </div>
  );
}
