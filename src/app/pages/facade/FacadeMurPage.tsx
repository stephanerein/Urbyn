import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SEOMeta } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { ChampMesure } from '../../components/facade/ChampMesure';
import { ElevationFacades } from '../../components/facade/ElevationFacades';
import { useDescriptionFacade } from '../../components/facade/useDescriptionFacade';
import { metresCarres } from '../../lib/echafaudageModele';
import {
  CHEMIN_DESCRIPTION,
  HAUTEUR_MAX_M,
  HAUTEUR_MIN_M,
  LARGEUR_MAX_M,
  LARGEUR_MIN_M,
  TYPES_FACADE,
  erreurFacade,
  selectionFaite,
  lireSelectionFacade,
  surfaceFacade,
} from '../../lib/facade';

// Description de l'habillage de mur (châssis en profilé aluminium) : sa largeur, la hauteur de la
// toile et son départ au-dessus du sol. Pas de portes.

export function FacadeMurPage() {
  const navigate = useNavigate();
  const [selection] = useState(lireSelectionFacade);
  const { facade, modifier } = useDescriptionFacade('mur');
  const [tentative, setTentative] = useState(false);

  if (!selectionFaite(selection) || selection.typeFacade === null) return <Navigate to="/habillage-urbain/facades/services" replace />;
  if (selection.typeFacade !== 'mur') return <Navigate to={CHEMIN_DESCRIPTION[selection.typeFacade]} replace />;

  const erreur = erreurFacade(facade);
  const continuer = () => {
    setTentative(true);
    if (erreur === null) navigate('/habillage-urbain/facades/informations');
  };

  const bouton = (taille: 'default' | 'lg') => (
    <Button onClick={continuer} size={taille} className="bg-black text-white hover:bg-gray-800">
      Continuer : informations complémentaires
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  const type = TYPES_FACADE.find((t) => t.id === 'mur')!;
  const total = erreur === null ? surfaceFacade(facade) : 0;

  return (
    <>
      <SEOMeta title="Habillage de mur — Description" noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={3} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate('/habillage-urbain/facades/services')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Retour aux services
              </Button>
              {bouton('default')}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Décrivez votre habillage de mur</h1>
            <p className="text-lg text-gray-600 mb-8 max-w-[65ch]">
              {type.chassis}, toile tendue. Indiquez ses dimensions et la hauteur à laquelle la toile commence.{' '}
              <Link to="/habillage-urbain/facades/services" className="text-base underline hover:text-black">
                Modifier le type d'habillage
              </Link>
            </p>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <ChampMesure
                    id={`largeur-${facade.id}`}
                    libelle="Largeur (m)"
                    placeholder="Ex. : 12"
                    valeur={facade.largeur}
                    onChange={(largeur) => modifier({ largeur })}
                  />
                  <ChampMesure
                    id={`hauteur-${facade.id}`}
                    libelle="Hauteur de toile (m)"
                    placeholder="Ex. : 4"
                    valeur={facade.hauteur}
                    onChange={(hauteur) => modifier({ hauteur })}
                  />
                  <ChampMesure
                    id={`bas-${facade.id}`}
                    libelle="Départ (m)"
                    valeur={facade.bas}
                    onChange={(bas) => modifier({ bas: bas ?? 0 })}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Départ : hauteur du bas de la toile au-dessus du sol ; 0 si elle part du sol. Largeur de{' '}
                  {LARGEUR_MIN_M.toLocaleString('fr-FR')} à {LARGEUR_MAX_M} m, hauteur de {HAUTEUR_MIN_M.toLocaleString('fr-FR')} à{' '}
                  {HAUTEUR_MAX_M} m.
                </p>

                {tentative && erreur && (
                  <p role="alert" className="mt-4 text-sm text-red-700">
                    {erreur}
                  </p>
                )}
              </div>

              <div className="lg:sticky lg:top-[calc(var(--header-height)+7rem)] lg:self-start">
                <ElevationFacades facades={[facade]} />
                {total > 0 && (
                  <p className="mt-3 text-sm text-black" aria-live="polite">
                    <span className="font-bold">{metresCarres(total)}</span> de toile.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
              <p className="text-sm text-gray-600 max-w-[55ch]">
                Étape suivante : déposez vos plans, documents d'appel d'offre et photos, et décrivez votre projet.
              </p>
              {bouton('lg')}
            </div>
            <p className="text-xs text-gray-500 mt-8 max-w-[90ch]">Les dimensions saisies sont indicatives.</p>
          </div>
        </section>
      </div>
    </>
  );
}
