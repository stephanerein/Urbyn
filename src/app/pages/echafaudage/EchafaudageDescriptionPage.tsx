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
import { Switch } from '../../components/ui/switch';
import { ModeleEchafaudage } from '../../components/echafaudage/ModeleEchafaudage';
import { lienEnvoi, lireSelection } from '../../lib/echafaudage';
import {
  HAUTEUR_MAX_M,
  HAUTEUR_MIN_M,
  LINEAIRE_MAX_M,
  NIVEAU_M,
  PROFONDEUR_M,
  TRAVEE_M,
  TRAVEE_MAX_M,
  TRAVEE_MIN_M,
  changerLargeurTravee,
  libelleTravees,
  changerLongueur,
  ecrireImplantation,
  lineaire,
  lireImplantation,
  metres,
  resumeImplantation,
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
  const [expert, setExpert] = useState(false);
  const coteACote = useEcranLarge();

  // Les services se choisissent avant de décrire l'échafaudage.
  if (selection.pose === null || selection.toile === null) {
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
  const total = lineaire(implantation);
  const erreurLineaire =
    liste.length === 0
      ? 'Dessinez le linéaire : au moins deux points sur le plan.'
      : total > LINEAIRE_MAX_M
        ? `Au-delà de ${LINEAIRE_MAX_M} m de linéaire, contactez-nous directement.`
        : null;
  const erreurHauteur =
    implantation.hauteur === null ? `Indiquez une hauteur comprise entre ${HAUTEUR_MIN_M} et ${HAUTEUR_MAX_M} m.` : null;

  const envoyer = () => {
    setTentative(true);
    if (erreurLineaire || erreurHauteur) {
      // On amène le client sur ce qui manque : la hauteur est sous le modèle.
      const manque = document.getElementById(erreurLineaire ? 'titre-lineaire' : 'hauteur');
      manque?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (!erreurLineaire) manque?.focus({ preventScroll: true });
      return;
    }
    window.location.href = lienEnvoi(selection, resumeImplantation(implantation));
  };

  const boutonEnvoyer = (taille: 'default' | 'lg') => (
    <Button onClick={envoyer} size={taille} className="bg-black text-white hover:bg-gray-800">
      Envoyez votre demande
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
              {boutonEnvoyer('default')}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Décrivez votre échafaudage</h1>
            <p className="text-lg text-gray-600 mb-10 max-w-[70ch]">
              Dessinez son linéaire vu de dessus, indiquez sa hauteur : le modèle se construit en temps réel.
            </p>

            {/* Sur grand écran, le plan et le volume se lisent côte à côte */}
            <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2 lg:items-start">
            <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 id="titre-lineaire" className="text-xl font-bold text-black">1. Le linéaire, vu de dessus</h2>
              <label htmlFor="mode-expert" className="flex cursor-pointer items-center gap-3 text-sm font-bold text-black">
                Mode expert
                <Switch id="mode-expert" checked={expert} onCheckedChange={setExpert} />
              </label>
            </div>
            <PlanLineaire implantation={implantation} onChange={appliquer} expert={expert} coteACote={coteACote} />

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
              {(expert || liste.length > 0) && (
                <details className="group mt-3 border-t border-slate-200 pt-3">
                  <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-black [&::-webkit-details-marker]:hidden">
                    <Plus className="h-4 w-4 group-open:hidden" aria-hidden="true" />
                    <Minus className="hidden h-4 w-4 group-open:block" aria-hidden="true" />
                    {expert ? 'Détail des pans et options' : 'Détail des pans'}
                  </summary>
                  {expert ? (
                    <PansExpert implantation={implantation} onChange={appliquer} />
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                      {liste.map((s, i) => (
                        <ChampNombre
                          key={i}
                          id={`pan-${i}`}
                          libelle={`Pan ${i + 1} (m)`}
                          valeur={Number(s.longueur.toFixed(2))}
                          min={0.5}
                          max={LINEAIRE_MAX_M}
                          onValider={(v) => appliquer({ ...implantation, points: changerLongueur(implantation.points, s.i, v) })}
                        />
                      ))}
                    </div>
                  )}
                </details>
              )}
            </div>
            {expert && (
              <p className="text-sm text-gray-600 mt-3 max-w-[80ch]">
                Tracez n'importe quelle forme : angles libres au pas de 10 cm, décrochés, pans coupés, façades
                arrondies, ou saisie pan par pan à partir de vos relevés.
              </p>
            )}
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

            {/* Les réglages de hauteur, sous le modèle qui les montre */}
            <div className={PANNEAU}>
              <h3 className="text-sm font-bold text-black mb-3">Réglages des hauteurs</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="hauteur" className="text-black text-xs font-bold">
                    {implantation.reglageHaut === 'uniforme' ? 'Hauteur (m)' : 'Hauteur par défaut (m)'}{' '}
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
                    legende="Hauteur : identique pour toutes les travées, ou par travée"
                    valeur={implantation.reglageHaut}
                    onChange={(reglageHaut) => appliquer({ ...implantation, reglageHaut })}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <ChampNombre
                    id="depart"
                    libelle={implantation.reglageBas === 'uniforme' ? 'Départ de la toile (m)' : 'Départ par défaut (m)'}
                    valeur={implantation.bas}
                    min={0}
                    max={HAUTEUR_MAX_M}
                    onValider={(bas) => appliquer({ ...implantation, bas })}
                  />
                  <ChoixReglage
                    nom="reglage-bas"
                    legende="Départ de la toile : identique pour toutes les travées, ou par travée"
                    valeur={implantation.reglageBas}
                    onChange={(reglageBas) => appliquer({ ...implantation, reglageBas })}
                  />
                </div>
              </div>
              {(tentative || hauteurSaisie) && erreurHauteur && (
                <p role="alert" className="text-sm text-red-700 mt-2">{erreurHauteur}</p>
              )}
              <p className="text-xs text-gray-500 mt-2">
                Départ à 0 : la toile part du pied de l'échafaudage. Relevez-le pour laisser libre un passage ou une
                vitrine ; pour certaines travées seulement, cliquez-les sur le modèle.
              </p>
              {implantation.reglageHaut === 'travee' && implantation.hauteur !== null && liste.length > 0 && (
                <TableTravees face="haut" implantation={implantation} onChange={appliquer} />
              )}
              {implantation.reglageBas === 'travee' && implantation.hauteur !== null && liste.length > 0 && (
                <TableTravees face="bas" implantation={implantation} onChange={appliquer} />
              )}
            </div>
            </div>
            </div>

            <div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
              <p className="text-sm text-gray-600 max-w-[55ch]">
                Votre messagerie s'ouvre avec un message prérempli à destination d'Atelier Urbanize, reprenant vos
                services et ces dimensions : relisez-le, ajoutez vos coordonnées et envoyez-le.
              </p>
              {boutonEnvoyer('lg')}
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
