import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  departsPan,
  enFace,
  fileInterieure,
  largeursTravees,
  metres,
  segments,
  type HabillagePieds,
  type Implantation,
  type PointPlan,
} from '../../lib/echafaudageModele';
import {
  DEPART_PIEDS_M,
  HABILLAGES,
  aSonVisAVis,
  accrocher,
  chemin,
  libelleEmplacement,
  posable,
  type Emplacement,
  type Lien,
} from '../../lib/echafaudagePieds';
import { SymbolePied } from './SymbolePied';
import { TraitLiaison } from './TraitLiaison';

const MARGE_PX = 72;
const MARGE_Y_PX = 56;
/** Cote de profondeur : son retrait au-delà du pan 1, et la taille de son champ. */
const COTE_RETRAIT_PX = 24;
const CHAMP_LARGEUR_PX = 84;
const CHAMP_HAUTEUR_PX = 50;
// Assez haut pour loger le choix de gamme, le curseur de profondeur et ses graduations.
const HAUTEUR_MIN_PX = 320;
const HAUTEUR_MAX_PX = 420;
/** Hauteur disponible dans le cadre, bordures déduites. */
const HAUTEUR_UTILE_PX = HAUTEUR_MAX_PX - 4;
/** Écart minimal entre les deux files à l'écran, pour les viser sans se tromper. */
const FILES_PX = 26;
/** Au-delà de cette distance de l'échafaudage, un clic ne pose rien. */
const PORTEE_PX = 14;
/** Décalage de la toile vers la rue, au-delà de la file extérieure. */
const TOILE_DECALAGE_PX = 5;

type File = Emplacement['file'];
type Position = { pan: number; d: number; file: File };

/**
 * Échafaudage vu de dessus, à l'échelle pour que les pieds des deux files restent
 * d'équerre. La zone grisée est l'emprise de l'échafaudage, la toile est tendue côté rue ;
 * la profondeur, affichée sur sa cote, se règle au-dessus du plan. On clique là
 * où se trouve un pied ; on le fait glisser pour le déplacer. Avec un habillage
 * sélectionné, on tire d'un pied à un autre pour les réunir.
 */
export function PlanPieds({
  implantation,
  liste,
  intervalles,
  placement,
  individuel,
  choisi,
  outil,
  cible,
  glisseHabillage,
  onPlacer,
  onChoisir,
  onDeplacer,
  onRetirer,
  onHabiller,
  onLien,
  onRelier,
  curseur,
}: {
  implantation: Implantation;
  liste: Emplacement[];
  intervalles: Lien[];
  /** Faux tant que la profondeur n'est pas validée : on ne pose pas encore de pied. */
  placement: boolean;
  /** Vrai : un clic pose un seul pied, du côté visé ; faux : la paire rue et bâtiment. */
  individuel: boolean;
  /** Pied dont la distance est affichée sous le plan. */
  choisi: string | null;
  /** Habillage sélectionné : les clics habillent et réunissent. */
  outil: HabillagePieds | null;
  /** Pied ou intervalle survolé pendant qu'on fait glisser un habillage. */
  cible: string | null;
  glisseHabillage: boolean;
  onPlacer: (pan: number, d: number, file: File) => void;
  onChoisir: (emplacement: Emplacement) => void;
  onDeplacer: (emplacement: Emplacement, pan: number, d: number) => void;
  onRetirer: (emplacement: Emplacement) => void;
  onHabiller: (emplacement: Emplacement) => void;
  onLien: (lien: Lien) => void;
  onRelier: (de: Emplacement, a: Emplacement) => void;
  /** Curseur de profondeur, intégré à gauche du plan, dans son cadre. */
  curseur?: ReactNode;
}) {
  const cadre = useRef<HTMLDivElement>(null);
  const [largeur, setLargeur] = useState(900);
  /** Position sous la souris, où un clic poserait un pied. */
  const [survol, setSurvol] = useState<Position | null>(null);
  /** Geste en cours depuis un pied : déplacement, ou liaison vers un autre. */
  const [tire, setTire] = useState<{ de: Emplacement; x: number; y: number; vers: Emplacement | null; ou: Position | null } | null>(null);
  const appui = useRef<{ de: Emplacement; x: number; y: number; deplace: boolean } | null>(null);
  /** Le clic qui suit un geste ne doit pas agir. */
  const ignorerClic = useRef(false);

  useEffect(() => {
    const element = cadre.current;
    if (!element) return;
    const observateur = new ResizeObserver(() => setLargeur(element.clientWidth));
    observateur.observe(element);
    return () => observateur.disconnect();
  }, []);

  const pans = segments(implantation);
  const interieure = fileInterieure(implantation);
  const emprise = pans.flatMap((s) => [s.a, s.b, interieure[s.i], interieure[s.i + 1]]);
  const xs = emprise.map((p) => p.x);
  const ys = emprise.map((p) => p.y);
  const etendueX = Math.max(...xs) - Math.min(...xs);
  const etendueY = Math.max(...ys) - Math.min(...ys);
  // La cote de profondeur sort du dessin dans le prolongement du pan 1 : on lui
  // réserve la place de ce côté-là.
  const premier = pans[0];
  const hors = {
    x: (premier.a.x - premier.b.x) / (premier.longueur || 1),
    y: (premier.a.y - premier.b.y) / (premier.longueur || 1),
  };
  const placeX = COTE_RETRAIT_PX + CHAMP_LARGEUR_PX + 16;
  const placeY = COTE_RETRAIT_PX + CHAMP_HAUTEUR_PX + 16;
  const marge = {
    gauche: hors.x < -0.3 ? placeX : MARGE_PX,
    droite: hors.x > 0.3 ? placeX : MARGE_PX,
    haut: hors.y < -0.3 ? placeY : MARGE_Y_PX,
    bas: hors.y > 0.3 ? placeY : MARGE_Y_PX,
  };
  const echelle = Math.max(
    FILES_PX / implantation.profondeur,
    Math.min(
      (largeur - marge.gauche - marge.droite) / Math.max(etendueX, 1),
      (HAUTEUR_UTILE_PX - marge.haut - marge.bas) / Math.max(etendueY, 1),
    ),
  );
  const utileX = etendueX * echelle + marge.gauche + marge.droite;
  const utileY = etendueY * echelle + marge.haut + marge.bas;
  const large = Math.max(largeur - 4, utileX);
  const hauteur = Math.max(HAUTEUR_MIN_PX, utileY);
  // Quelques pixels de marge qui dépassent ne cachent rien de l'échafaudage.
  const deborde = large > largeur + 24 || hauteur > HAUTEUR_UTILE_PX + 0.5;

  const px = (p: PointPlan) => ({
    x: (large - utileX) / 2 + marge.gauche + (p.x - Math.min(...xs)) * echelle,
    y: (hauteur - utileY) / 2 + marge.haut + (p.y - Math.min(...ys)) * echelle,
  });
  const entre = (a: PointPlan, b: PointPlan, t: number) => px({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const rayon = Math.min(8, Math.max(5, implantation.profondeur * echelle * 0.4));

  /** Points d'écran d'une paire de pieds à une position donnée. */
  const paireEn = ({ pan, d }: Pick<Position, 'pan' | 'd'>) => {
    const s = pans[pan];
    return {
      rue: entre(s.a, s.b, d / (s.longueur || 1)),
      mur: px(enFace(s.a, s.b, interieure[s.i], interieure[s.i + 1], d)),
    };
  };
  /** Vecteur unitaire, à l'écran, du bâtiment vers la rue pour un pan. */
  const versRue = (pan: number) => {
    const { rue, mur } = paireEn({ pan, d: pans[pan].longueur / 2 });
    const l = Math.hypot(rue.x - mur.x, rue.y - mur.y) || 1;
    return { x: (rue.x - mur.x) / l, y: (rue.y - mur.y) / l };
  };

  /** Pan et distance désignés par un point d'écran, s'il est sur l'échafaudage. */
  const viser = (clientX: number, clientY: number, dessin: Element): Position | null => {
    const boite = dessin.getBoundingClientRect();
    const p = { x: clientX - boite.left, y: clientY - boite.top };
    let meilleur: { pan: number; d: number; file: File; ecart: number } | null = null;
    pans.forEach((s, pan) => {
      const a = px(s.a);
      const b = px(s.b);
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const le = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l;
      const n = versRue(pan);
      const vers = -((p.x - a.x) * n.x + (p.y - a.y) * n.y);
      const ecart = Math.hypot(Math.max(0, -le, le - l), Math.max(0, -vers, vers - implantation.profondeur * echelle));
      const file: File = vers > (implantation.profondeur * echelle) / 2 ? 'batiment' : 'rue';
      if (ecart <= PORTEE_PX && (!meilleur || ecart < meilleur.ecart)) meilleur = { pan, d: le / echelle, file, ecart };
    });
    const trouve = meilleur as Position | null;
    if (!trouve) return null;
    const d = accrocher(implantation, trouve.pan, trouve.d);
    return posable(implantation, trouve.pan, d) ? { pan: trouve.pan, d, file: trouve.file } : null;
  };

  /** Position suivante où un pied peut se poser, en avançant le long du linéaire. */
  const avancer = ({ pan, d, file }: Position, pas: number): Position => {
    let [p, x] = [pan, d];
    for (let essai = 0; essai < 2000; essai++) {
      x += pas;
      if (x > pans[p].longueur + 1e-6) [p, x] = [p + 1, 0];
      else if (x < -1e-6) [p, x] = [p - 1, pans[p - 1]?.longueur ?? 0];
      if (p < 0 || p >= pans.length) break;
      if (posable(implantation, p, x)) return { pan: p, d: Number(x.toFixed(2)), file };
    }
    return { pan, d, file };
  };
  /** Au clavier, sur le plan lui-même : les flèches déplacent le repère, Entrée pose le pied. */
  const auClavier = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.target !== e.currentTarget || !placement || outil) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (survol) onPlacer(survol.pan, survol.d, survol.file);
      return;
    }
    // Pied par pied, les flèches haut et bas changent de côté.
    if (individuel && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      if (survol) setSurvol({ ...survol, file: survol.file === 'rue' ? 'batiment' : 'rue' });
      return;
    }
    const sens = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!sens) return;
    e.preventDefault();
    const depart: Position = survol ?? { pan: 0, d: 0, file: 'rue' };
    setSurvol(!survol && posable(implantation, 0, 0) ? depart : avancer(depart, sens * (e.shiftKey ? 0.1 : 0.5)));
  };

  // Cote de la profondeur : lignes de rappel depuis les deux files, flèche entre
  // elles, champ au-delà.
  const vers = { x: -versRue(0).x, y: -versRue(0).y };
  const boutRue = px(premier.a);
  const boutMur = { x: boutRue.x + vers.x * implantation.profondeur * echelle, y: boutRue.y + vers.y * implantation.profondeur * echelle };
  const auDela = (p: { x: number; y: number }, d: number) => ({ x: p.x + hors.x * d, y: p.y + hors.y * d });
  const devant = auDela(boutRue, COTE_RETRAIT_PX);
  const derriere = auDela(boutMur, COTE_RETRAIT_PX);
  const ancre = auDela({ x: (devant.x + derriere.x) / 2, y: (devant.y + derriere.y) / 2 }, 10);
  /** Pointe de flèche de la cote, en p, dirigée selon le sens donné. */
  const fleche = (p: { x: number; y: number }, sens: 1 | -1) => {
    const x = p.x - vers.x * 6 * sens;
    const y = p.y - vers.y * 6 * sens;
    return `${p.x},${p.y} ${x - vers.y * 3.5},${y + vers.x * 3.5} ${x + vers.y * 3.5},${y - vers.x * 3.5}`;
  };

  // Toile côté rue : la file extérieure décalée de quelques pixels vers la rue.
  const normales = pans.map((_, pan) => versRue(pan));
  const toile = [pans[0].a, ...pans.map((s) => s.b)].map((sommet, k) => {
    const avant = normales[Math.max(0, k - 1)];
    const apres = normales[Math.min(pans.length - 1, k)];
    const facteur = TOILE_DECALAGE_PX / Math.max(0.35, 1 + avant.x * apres.x + avant.y * apres.y);
    const base = px(sommet);
    return { x: base.x + (avant.x + apres.x) * facteur, y: base.y + (avant.y + apres.y) * facteur };
  });

  const fantome = tire?.ou ?? (placement && !outil && !tire && !glisseHabillage ? survol : null);

  /** Files occupées par le repère : une seule pied par pied, ou quand le pied tiré n'a pas de vis-à-vis. */
  const filesFantome: File[] = tire
    ? individuel || !aSonVisAVis(liste, tire.de) ? [tire.de.file] : ['rue', 'batiment']
    : individuel && fantome ? [fantome.file] : ['rue', 'batiment'];

  /** Distance d'un pied depuis le début de son pan, écrite à l'extérieur de sa file. */
  const cote = (position: Position, accent = false, ligne = 0) => {
    const paire = paireEn(position);
    const rue = position.file === 'rue' ? paire.rue : paire.mur;
    const sens = position.file === 'rue' ? 1 : -1;
    const n = { x: versRue(position.pan).x * sens, y: versRue(position.pan).y * sens };
    const lateral = Math.abs(n.x) > 0.5;
    const retrait = rayon + (lateral ? 9 : 14 + ligne * 12);
    return (
      <text
        key={`${position.file}-${position.pan}-${position.d}`}
        x={rue.x + n.x * retrait}
        y={rue.y + n.y * retrait}
        textAnchor={lateral ? (n.x > 0 ? 'start' : 'end') : 'middle'}
        dominantBaseline="central"
        fontSize={11}
        fontWeight={accent ? 700 : 400}
        fill={accent ? '#db2777' : '#475569'}
        stroke="#ffffff"
        strokeWidth={3}
        paintOrder="stroke"
        pointerEvents="none"
      >
        {metres(Number(position.d.toFixed(2)))}
      </text>
    );
  };

  return (
    <>
      <div className="flex overflow-hidden rounded-lg border-2 border-slate-200 bg-white">
      {curseur}
      <div ref={cadre} className="min-w-0 flex-1 overflow-auto" style={{ maxHeight: HAUTEUR_MAX_PX }}>
        <div className="relative" style={{ width: large, height: hauteur }}>
          <svg
            width={large}
            height={hauteur}
            role="group"
            aria-label="Échafaudage vu de dessus : placez les pieds"
            tabIndex={placement && !outil ? 0 : undefined}
            onKeyDown={auClavier}
            onBlur={(e) => {
              if (e.target === e.currentTarget) setSurvol(null);
            }}
            className={`block select-none focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-pink-500 ${fantome ? 'cursor-copy' : ''}`}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse' && !appui.current) setSurvol(viser(e.clientX, e.clientY, e.currentTarget));
            }}
            onPointerLeave={() => setSurvol(null)}
            onClick={(e) => {
              if (!placement || outil || (e.target as Element).closest('[role="button"]')) return;
              const position = viser(e.clientX, e.clientY, e.currentTarget);
              if (position) onPlacer(position.pan, position.d, position.file);
            }}
          >
            {pans.map((s, pan) => {
              const departs = departsPan(implantation, pan);
              let cumul = 0;
              const separations = [0, ...largeursTravees(s.longueur, implantation.largeurTravee).map((l) => (cumul += l))];
              const bords = separations.map((d) => paireEn({ pan, d }));
              const a = px(s.a);
              const b = px(s.b);
              const c = px(interieure[s.i + 1]);
              const d = px(interieure[s.i]);
              return (
                <g key={s.i}>
                  {departs.map((depart, k) => (
                    <polygon
                      key={k}
                      points={[bords[k].rue, bords[k + 1].rue, bords[k + 1].mur, bords[k].mur].map((p) => `${p.x},${p.y}`).join(' ')}
                      fill={depart >= DEPART_PIEDS_M - 1e-6 ? '#e2e8f0' : '#f1f5f9'}
                    />
                  ))}
                  <line x1={d.x} y1={d.y} x2={c.x} y2={c.y} stroke="#94a3b8" strokeWidth={2} />
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0f172a" strokeWidth={3} strokeLinecap="round" />
                </g>
              );
            })}

            {/* Toile : tendue côté rue, juste au-delà de la file extérieure, sommets prolongés en onglet */}
            <polyline
              data-toile="rue"
              points={toile.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#db2777"
              strokeWidth={5}
              strokeLinejoin="miter"
              strokeLinecap="butt"
              pointerEvents="none"
              aria-hidden="true"
            />

            <g pointerEvents="none" aria-hidden="true">
              {[boutRue, boutMur].map((bout, i) => {
                const de = auDela(bout, rayon + 3);
                const a = auDela(bout, COTE_RETRAIT_PX + 5);
                return <line key={i} x1={de.x} y1={de.y} x2={a.x} y2={a.y} stroke="#0f172a" strokeWidth={1} />;
              })}
              <line x1={devant.x} y1={devant.y} x2={derriere.x} y2={derriere.y} stroke="#0f172a" strokeWidth={1.2} />
              <polygon points={fleche(devant, -1)} fill="#0f172a" />
              <polygon points={fleche(derriere, 1)} fill="#0f172a" />
            </g>

            {/* Intervalles entre pieds : habillage tendu, ou place libre où en tendre un */}
            {intervalles.map((lien) => {
              const u = px(lien.de);
              const v = px(lien.a);
              if (!lien.habillage && !outil && !glisseHabillage) return null;
              const titre = HABILLAGES.find((h) => h.id === lien.habillage)?.titre;
              const nom = `Entre ${libelleEmplacement(lien.de)} et ${libelleEmplacement(lien.a)}`;
              return (
                <g
                  key={lien.cle}
                  role="button"
                  tabIndex={0}
                  aria-label={titre ? `${nom} : ${titre} (retirer)` : `${nom} : relier`}
                  className="cursor-pointer focus:outline-none [&:focus-visible>line:first-child]:stroke-pink-300"
                  onClick={() => onLien(lien)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return;
                    e.preventDefault();
                    onLien(lien);
                  }}
                >
                  <line data-lien={lien.cle} x1={u.x} y1={u.y} x2={v.x} y2={v.y} stroke={cible === lien.cle ? '#fbcfe8' : 'transparent'} strokeWidth={16} />
                  {lien.habillage ? (
                    <TraitLiaison habillage={lien.habillage} x1={u.x} y1={u.y} x2={v.x} y2={v.y} epaisseur={rayon * 1.2} />
                  ) : (
                    <line x1={u.x} y1={u.y} x2={v.x} y2={v.y} stroke="#db2777" strokeWidth={1.5} strokeDasharray="4 4" opacity={0.6} />
                  )}
                </g>
              );
            })}

            {/* Distances des pieds posés ; les voisines passent sur une seconde ligne */}
            {pans.map((s, pan) => {
              const lateral = Math.abs(versRue(pan).x) > 0.5;
              const ecart = lateral ? 14 : 38;
              const distances = (file: File) =>
                liste
                  .filter((e) => e.file === file)
                  .flatMap((e) => e.refs.filter((r) => r.pan === pan).map((r) => r.d))
                  .sort((a, b) => a - b);
              const rue = distances('rue');
              // Côté bâtiment, seuls les pieds sans vis-à-vis ont besoin de leur propre distance.
              const seuls = distances('batiment').filter((d) => !rue.some((r) => Math.abs(r - d) < 0.05));
              return ([['rue', rue], ['batiment', seuls]] as const).flatMap(([file, valeurs]) => {
                const derniers = lateral ? [-Infinity] : [-Infinity, -Infinity];
                return valeurs.map((d) => {
                  const ligne = derniers.findIndex((dernier) => (d - dernier) * echelle >= ecart);
                  if (d < 0.01 || ligne < 0) return null;
                  derniers[ligne] = d;
                  return cote({ pan, d, file }, false, ligne);
                });
              });
            })}

            {fantome && (
              <g pointerEvents="none" opacity={0.55}>
                {filesFantome.map((file) => {
                  const paire = paireEn(fantome);
                  const p = file === 'rue' ? paire.rue : paire.mur;
                  return <rect key={file} x={p.x - rayon} y={p.y - rayon} width={rayon * 2} height={rayon * 2} rx={2} fill="#db2777" />;
                })}
              </g>
            )}
            {fantome && cote({ ...fantome, file: filesFantome.includes('rue') ? 'rue' : 'batiment' }, true)}

            {tire && !tire.ou && outil && (
              <line
                x1={px(tire.de).x}
                y1={px(tire.de).y}
                x2={tire.vers ? px(tire.vers).x : tire.x}
                y2={tire.vers ? px(tire.vers).y : tire.y}
                stroke="#db2777"
                strokeWidth={3}
                strokeDasharray="6 4"
                pointerEvents="none"
              />
            )}

            {liste.map((emplacement, rang) => {
              const p = px(emplacement);
              const habit = HABILLAGES.find((h) => h.id === emplacement.habillage)?.titre;
              return (
                <g
                  key={`${emplacement.file}-${rang}`}
                  data-emplacement={emplacement.cle}
                  role="button"
                  tabIndex={0}
                  aria-pressed={choisi === emplacement.cle}
                  aria-label={`${libelleEmplacement(emplacement)}${habit ? `, ${habit}` : ''}${
                    outil ? ' (habiller)' : ' : flèches pour déplacer, Suppr pour retirer'
                  }`}
                  className={`focus:outline-none [&:focus-visible>circle:first-child]:stroke-pink-500 ${outil ? 'cursor-pointer' : 'cursor-grab'}`}
                  onClick={() => {
                    if (ignorerClic.current) ignorerClic.current = false;
                    else if (outil) onHabiller(emplacement);
                    else onChoisir(emplacement);
                  }}
                  onPointerDown={(e) => {
                    if (e.button !== 0) return;
                    ignorerClic.current = false;
                    appui.current = { de: emplacement, x: e.clientX, y: e.clientY, deplace: false };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    const depart = appui.current;
                    if (!depart) return;
                    if (!depart.deplace && Math.hypot(e.clientX - depart.x, e.clientY - depart.y) < 5) return;
                    depart.deplace = true;
                    const dessin = e.currentTarget.ownerSVGElement!;
                    const boite = dessin.getBoundingClientRect();
                    const x = e.clientX - boite.left;
                    const y = e.clientY - boite.top;
                    const vise = outil
                      ? liste.find((a) => Math.hypot(px(a).x - x, px(a).y - y) <= rayon + 8 && chemin(intervalles, depart.de, a).length > 0)
                      : undefined;
                    setTire({ de: depart.de, x, y, vers: vise ?? null, ou: outil ? null : viser(e.clientX, e.clientY, dessin) });
                  }}
                  onPointerUp={() => {
                    if (appui.current?.deplace) {
                      ignorerClic.current = true;
                      if (tire?.vers) onRelier(tire.de, tire.vers);
                      if (tire?.ou) onDeplacer(tire.de, tire.ou.pan, tire.ou.d);
                    }
                    appui.current = null;
                    setTire(null);
                  }}
                  onPointerCancel={() => {
                    appui.current = null;
                    setTire(null);
                  }}
                  onKeyDown={(e) => {
                    const { pan, d } = emplacement.refs[0];
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (outil) onHabiller(emplacement);
                      else onChoisir(emplacement);
                    } else if (e.key === 'Delete' || e.key === 'Backspace') {
                      e.preventDefault();
                      onRetirer(emplacement);
                    } else if (e.key.startsWith('Arrow')) {
                      e.preventDefault();
                      const pas = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 0.1 : -0.1;
                      onDeplacer(emplacement, pan, Number(Math.min(pans[pan].longueur, Math.max(0, d + pas)).toFixed(2)));
                    }
                  }}
                >
                  <circle cx={p.x} cy={p.y} r={rayon + 2} fill="transparent" strokeWidth={2} />
                  {(cible === emplacement.cle || choisi === emplacement.cle) && (
                    <circle cx={p.x} cy={p.y} r={rayon + 6} fill="#fbcfe8" stroke="#db2777" strokeWidth={2} />
                  )}
                  <SymbolePied habillage={emplacement.habillage} x={p.x} y={p.y} r={rayon} />
                </g>
              );
            })}
          </svg>
          <div
            className="absolute rounded-md border border-slate-900 bg-white px-2 py-1.5 text-center shadow-sm"
            style={{
              width: CHAMP_LARGEUR_PX,
              left: ancre.x,
              top: ancre.y,
              transform: `translate(${-50 + 50 * hors.x}%, ${-50 + 50 * hors.y}%)`,
            }}
          >
            <p className="text-xs font-bold text-black">Profondeur</p>
            <p className="text-sm text-black">{metres(implantation.profondeur)}</p>
          </div>
        </div>
      </div>
      </div>
      {deborde && <p className="mt-2 text-xs font-medium text-black">Faites défiler le plan pour voir tout l'échafaudage.</p>}
    </>
  );
}
