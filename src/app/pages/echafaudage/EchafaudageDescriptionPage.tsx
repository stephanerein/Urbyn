import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { SEOMeta } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { PlanLineaire } from '../../components/echafaudage/PlanLineaire';
import { PansExpert } from '../../components/echafaudage/PansExpert';
import { ChoixReglage, TableTravees } from '../../components/echafaudage/Hauteurs';
import { ChampNombre } from '../../components/echafaudage/ChampNombre';
import { SurfacesPans } from '../../components/echafaudage/SurfacesPans';
import { ModeleEchafaudage } from '../../components/echafaudage/ModeleEchafaudage';
import { lireSelection } from '../../lib/echafaudage';
import {
  HAUTEUR_MAX_M,
  HAUTEUR_MIN_M,
  LINEAIRE_MAX_M,
  NIVEAU_M,
  PROFONDEUR_M,
  TRAVEE_M,
  TRAVEE_MAX_M,
  TOILE_MIN_M,
  TRAVEE_MIN_M,
  changerLargeurTravee,
  departGeneral,
  departMaximum,
  hauteurToileGenerale,
  hauteurToileMaximum,
  libelleTravees,
  ecrireImplantation,
  lineaire,
  lireImplantation,
  metres,
  segments,
  type Implantation,
} from '../../lib/echafaudageModele';

// Description de l'échafaudage : linéaire dessiné vu de dessus, hauteur, et
// modèle en volume mis à jour en temps réel.

const lireNombre = (texte: string) => {
  const v = Number(texte.trim().replace(',', '.'));
  return texte.trim() && Number.isFinite(v) ? v : null;
};

/** À partir de cette largeur d'écran, le plan et le modèle sont côte à côte. */
const ECRAN_LARGE = '(min-width: 1024px)';

function useEcranLarge() {
  const [large, setLarge] = useState(() => typeof window !== 'undefined' && window.matchMedia(ECRAN_LARGE).matches);
  useEffect(() => {
    const requete = window.matchMedia(ECRAN_LARGE);
    const suivre = () => setLarge(requete.matches);
    suivre();
    requete.addEventListener('change', suivre);
    return () => requete.removeEventListener('change', suivre);
  }, []);
  return large;
}

/** Encadré des réglages, sous le cadre auquel ils se rapportent. */
const PANNEAU = 'mt-2 rounded-lg border-2 border-slate-200 bg-white p-3';

export function EchafaudageDescriptionPage() {
  const navigate = useNavigate();
  const [selection] = useState(lireSelection);
  const [implantation, setImplantation] = useState<Implantation>(lireImplantation);
  const [hauteurSaisie, setHauteurSaisie] = useState(() => {
    const h = lireImplantation().hauteur;
    return h ? String(h).replace('.', ',') : '';
  });
  const [tentative, setTentative] = useState(false);
  const coteACote = useEcranLarge();

  // Les services se choisissent avant de décrire l'échafaudage.
  if (selection.toile === null) {
    return <Navigate to="/habillage-urbain/echafaudages/services" replace />;
  }

  const appliquer = (suivante: Implantation) => {
    setImplantation(suivante);
    ecrireImplantation(suivante);
  };

  const saisirHauteur = (texte: string) => {
    setHauteurSaisie(texte);
    const v = lireNombre(texte);
    appliquer({ ...implantation, hauteur: v !== null && v >= HAUTEUR_MIN_M && v <= HAUTEUR_MAX_M ? v : null });
  };

  const liste = segments(implantation);
  // Le départ de la toile et sa hauteur tiennent toujours sous le haut de l'échafaudage.
  const departMax = departMaximum(implantation.hauteur);
  const toileMax = hauteurToileMaximum(implantation);
  const total = lineaire(implantation);
  const erreurLineaire =
    liste.length === 0
      ? 'Dessinez le linéaire : au moins deux points sur le plan.'
      : total > LINEAIRE_MAX_M
        ? `Au-delà de ${LINEAIRE_MAX_M} m de linéaire, contactez-nous directement.`
        : null;
  const erreurHauteur =
    implantation.hauteur === null ? `Indiquez la hauteur maximale de l'échafaudage, comprise entre ${HAUTEUR_MIN_M} et ${HAUTEUR_MAX_M} m.` : null;

  const estimer = () => {
    setTentative(true);
    if (erreurLineaire || erreurHauteur) {
      // On amène le client sur ce qui manque : la hauteur est sous le modèle.
      const manque = document.getElementById(erreurLineaire ? 'titre-lineaire' : 'hauteur');
      manque?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (!erreurLineaire) manque?.focus({ preventScroll: true });
      return;
    }
    navigate('/habillage-urbain/echafaudages/chiffrage');
  };

  const boutonEstimer = (taille: 'default' | 'lg') => (
    <Button onClick={estimer} size={taille} className="bg-black text-white hover:bg-gray-800">
      Obtenir mon estimation
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  return (
    <>
      <SEOMeta title="Habillage d'échafaudage — Votre échafaudage" noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={3} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-5xl lg:max-w-7xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate('/habillage-urbain/echafaudages/services')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Vos services
              </Button>
              {boutonEstimer('default')}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Décrivez votre échafaudage</h1>
            <p className="text-lg text-gray-600 mb-10 max-w-[70ch]">
              Dessinez son linéaire vu de dessus, indiquez sa hauteur maximale : le modèle se construit en temps réel.
            </p>

            {/* Sur grand écran, le plan et le volume se lisent côte à côte */}
            <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2 lg:items-start">
            <div className="min-w-0">
            <h2 id="titre-lineaire" className="text-xl font-bold text-black mb-4">1. Le linéaire, vu de dessus</h2>
            <PlanLineaire implantation={implantation} onChange={appliquer} coteACote={coteACote} />

            {/* Les réglages du linéaire, sous le plan qu'ils décrivent */}
            <div className={PANNEAU}>
              <h3 className="text-sm font-bold text-black mb-3">Réglages du linéaire</h3>
              <div className="max-w-[220px]">
                <ChampNombre
                  id="largeur-travee"
                  libelle="Largeur d'une travée (m)"
                  valeur={implantation.largeurTravee}
                  min={TRAVEE_MIN_M}
                  max={TRAVEE_MAX_M}
                  onValider={(largeur) => appliquer(changerLargeurTravee(implantation, largeur))}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                De {metres(TRAVEE_MIN_M)} à {metres(TRAVEE_MAX_M)}, {metres(TRAVEE_M)} par défaut. Quand un pan ne tombe
                pas juste, une travée de complément le termine.
              </p>
              {liste.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-black">
                  {liste.map((s, i) => (
                    <li key={i}>
                      <span className="font-medium">Pan {i + 1} :</span> {libelleTravees(s.longueur, implantation.largeurTravee)}
                    </li>
                  ))}
                </ul>
              )}

              {/* Description des pans et options associées : repliées, le « + » les affiche */}
              <details className="group mt-3 border-t border-slate-200 pt-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-black [&::-webkit-details-marker]:hidden">
                  <Plus className="h-4 w-4 group-open:hidden" aria-hidden="true" />
                  <Minus className="hidden h-4 w-4 group-open:block" aria-hidden="true" />
                  Détail des pans et options
                </summary>
                <PansExpert implantation={implantation} onChange={appliquer} />
              </details>
            </div>
            <p className="text-sm text-gray-600 mt-3 max-w-[80ch]">
              Tracez n'importe quelle forme : décrochés, pans coupés, ou saisie pan par pan à partir de vos
              relevés. Les points se calent tous les 50 cm ; décochez « Aligner sur la grille » pour
              travailler à 10 cm près.
            </p>
            {tentative && erreurLineaire && (
              <p role="alert" className="text-sm text-red-700 mt-3">{erreurLineaire}</p>
            )}
            </div>

            <div className="min-w-0">
            <h2 className="text-xl font-bold text-black mb-4">2. Votre échafaudage en volume</h2>
            {/* Même hauteur que les outils du plan : les deux cadres s'alignent */}
            <p className="text-sm text-gray-600 mb-4 max-w-[80ch] lg:mb-0 lg:h-[88px]">
              Les travées affichées ne sont pas représentatives de l'échafaudage, mais elles aident à se rapprocher au
              plus près de la réalité de votre futur échafaudage.
            </p>
            <ModeleEchafaudage implantation={implantation} onChange={appliquer} toile={selection.toile} coteACote={coteACote} />

            {/* Les réglages, sous le modèle qui les montre : l'échafaudage d'un côté, la toile de l'autre */}
            <div className={PANNEAU}>
              <h3 className="text-sm font-bold text-black mb-3">Réglages de l'échafaudage et de la toile</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <fieldset className="rounded-md border border-slate-300 p-3">
                  <legend className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wide text-black">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-900" aria-hidden="true" />
                    Échafaudage
                  </legend>
                  <Label htmlFor="hauteur" className="text-black text-xs font-bold">
                    Hauteur maximale de l'échafaudage (m){' '}
                    <span className="text-red-500" aria-hidden="true">*</span>
                  </Label>
                  <Input
                    id="hauteur"
                    inputMode="decimal"
                    required
                    placeholder="Ex. : 12"
                    className="border-gray-300 mt-1 mb-2 bg-white"
                    value={hauteurSaisie}
                    onChange={(e) => saisirHauteur(e.target.value)}
                  />
                  <ChoixReglage
                    nom="reglage-haut"
                    legende="Hauteur de l'échafaudage : identique pour toutes les travées, ou par travée"
                    valeur={implantation.reglageHaut}
                    onChange={(reglageHaut) => appliquer({ ...implantation, reglageHaut })}
                  />
                  <p className="text-xs text-gray-500 mt-2">De {HAUTEUR_MIN_M} à {HAUTEUR_MAX_M} m.</p>
                </fieldset>
                <fieldset className="rounded-md border border-pink-300 p-3">
                  <legend className="flex items-center gap-1.5 px-1 text-xs font-bold uppercase tracking-wide text-black">
                    <span className="h-2.5 w-2.5 rounded-full bg-pink-600" aria-hidden="true" />
                    Toile
                  </legend>
                  <div className="flex flex-col gap-2">
                    <ChampNombre
                      id="depart"
                      libelle={implantation.reglageBas === 'uniforme' ? 'Départ de la toile (m)' : 'Départ par défaut (m)'}
                      valeur={departGeneral(implantation)}
                      min={0}
                      max={departMax}
                      borne
                      onValider={(bas) => appliquer({ ...implantation, bas })}
                    />
                    {implantation.hauteur !== null ? (
                      <ChampNombre
                        id="hauteur-toile"
                        libelle={implantation.reglageBas === 'uniforme' ? 'Hauteur de la toile (m)' : 'Hauteur maximale de la toile (m)'}
                        valeur={hauteurToileGenerale(implantation)}
                        min={TOILE_MIN_M}
                        max={toileMax}
                        borne
                        // Jusqu'en haut : la toile suit l'échafaudage s'il change de hauteur.
                        onValider={(v) => appliquer({ ...implantation, hauteurToile: v >= toileMax ? null : v })}
                      />
                    ) : (
                      <p className="text-xs text-gray-500">
                        La hauteur de la toile se règle dès que celle de l'échafaudage est saisie.
                      </p>
                    )}
                    <ChoixReglage
                      nom="reglage-bas"
                      legende="Toile : départ et hauteur identiques pour toutes les travées, ou par travée"
                      valeur={implantation.reglageBas}
                      onChange={(reglageBas) => appliquer({ ...implantation, reglageBas })}
                    />
                  </div>
                </fieldset>
              </div>
              {(tentative || hauteurSaisie) && erreurHauteur && (
                <p role="alert" className="text-sm text-red-700 mt-2">{erreurHauteur}</p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                Départ à 0 : la toile part du pied de l'échafaudage. Relevez-le pour laisser libre un passage ou une
                vitrine ; pour certaines travées seulement, cliquez-les sur le modèle. Le départ plus la hauteur de la
                toile ne dépassent jamais le haut de l'échafaudage
                {implantation.hauteur !== null
                  ? ` : départ de 0 à ${metres(departMax)}, la toile gardant ${metres(TOILE_MIN_M)} au moins.`
                  : '.'}
              </p>
              {implantation.reglageHaut === 'travee' && implantation.hauteur !== null && liste.length > 0 && (
                <TableTravees face="haut" implantation={implantation} onChange={appliquer} />
              )}
              {implantation.reglageBas === 'travee' && implantation.hauteur !== null && liste.length > 0 && (
                <>
                  <TableTravees face="bas" implantation={implantation} onChange={appliquer} />
                  <TableTravees face="hauteurToile" implantation={implantation} onChange={appliquer} />
                </>
              )}
              {liste.length > 0 &&
                (implantation.hauteur !== null ? (
                  <SurfacesPans implantation={implantation} />
                ) : (
                  <p className="mt-3 border-t border-slate-200 pt-3 text-xs text-gray-500">
                    Les surfaces par pan s'affichent dès que la hauteur est saisie.
                  </p>
                ))}
            </div>
            </div>
            </div>

            <div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
              <p className="text-sm text-gray-600 max-w-[55ch]">
                Étape suivante : l'estimation, établie d'après vos services et ces dimensions.
              </p>
              {boutonEstimer('lg')}
            </div>

            <p className="text-xs text-gray-500 mt-8 max-w-[90ch]">
              Dimensions du schéma : niveaux de {metres(NIVEAU_M)}, profondeur de{' '}
              {metres(PROFONDEUR_M)}. L'implantation réelle est fixée par l'échafaudeur et vérifiée lors du repérage.
              {total > 0 ? ' La surface de toile additionne chaque travée, de son départ à son sommet.' : ''}
            </p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
