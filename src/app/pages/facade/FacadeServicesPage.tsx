import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SEOMeta } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { CarteChoix } from '../../components/ombrage/CarteChoix';
import { CarteRadio } from '../../components/echafaudage/CarteRadio';
import { CHEMIN_DESCRIPTION, SUPPORTS_RUE, TYPES_FACADE, estPanneau, selectionFaite, ecrireSelectionFacade, lireSelectionFacade, type SelectionFacade } from '../../lib/facade';
import { MISE_EN_PLACE } from '../../lib/echafaudage';
import { PHOTO_FACADE } from '../../assets/facade-photos';

// Choix des services d'habillage de façade : le type d'habillage (de rue ou de mur), le
// support (toile ou panneau imprimé pour une rue, toile imprimée seule pour un mur), puis la demande d'enseigne temporaire et le graphisme, facultatifs.

export function FacadeServicesPage() {
  const navigate = useNavigate();
  const [selection, setSelection] = useState<SelectionFacade>(lireSelectionFacade);
  const [tentative, setTentative] = useState(false);

  const appliquer = (suivante: SelectionFacade) => {
    setSelection(suivante);
    ecrireSelectionFacade(suivante);
  };

  const valider = () => {
    setTentative(true);
    if (selection.typeFacade !== null && selectionFaite(selection)) navigate(CHEMIN_DESCRIPTION[selection.typeFacade]);
  };

  const boutonValider = (taille: 'default' | 'lg') => (
    <Button onClick={valider} size={taille} className="bg-black text-white hover:bg-gray-800">
      Décrivez votre habillage
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  return (
    <>
      <SEOMeta title="Habillage de façade — Vos services" noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={2} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate('/habillage-urbain/facades')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Présentation du service
              </Button>
              {boutonValider('default')}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Vos services d'habillage de façade</h1>
            <p className="text-lg text-gray-600 mb-10 max-w-[65ch]">
              Choisissez vos services, puis votre type d'habillage et votre support. La mise en place est incluse d'office.
            </p>

            {/* Prestation initiale, obligatoire */}
            <CarteChoix coche obligatoire onChange={() => {}} titre="Mise en place" className="mb-4">
              <p className="text-sm text-gray-600 mt-1 mb-3">Prestation initiale et obligatoire.</p>
              <ul className="text-sm text-black space-y-1">
                {MISE_EN_PLACE.map((prestation) => (
                  <li key={prestation}>• {prestation}</li>
                ))}
              </ul>
            </CarteChoix>

            {/* Services facultatifs */}
            <CarteChoix
              coche={selection.demandeEnseigne}
              onChange={(demandeEnseigne) => appliquer({ ...selection, demandeEnseigne })}
              titre="Demande d'enseigne temporaire"
              className="mb-4"
            >
              <p className="text-sm text-gray-600 mt-1">
                Urbanize prépare et dépose auprès de la ville la demande d'autorisation d'enseigne temporaire pour
                votre habillage. L'autorisation reste délivrée par la ville.
              </p>
            </CarteChoix>
            <CarteChoix
              coche={selection.graphisme}
              onChange={(graphisme) => appliquer({ ...selection, graphisme })}
              titre="Graphisme : conception, puis exécution"
              className="mb-10"
            >
              <p className="text-sm text-gray-600 mt-1">
                Prestation possible sur demande, définie avec vous. Vous pourrez décrire votre projet graphique et
                déposer vos éléments à l'étape des informations complémentaires.
              </p>
            </CarteChoix>

            <h2 id="titre-type" className="text-xl font-bold text-black mb-2">
              Votre type d'habillage
            </h2>
            <p className="text-sm text-gray-600 mb-4">Choisissez le service qui correspond à votre projet.</p>
            <div role="radiogroup" aria-labelledby="titre-type" className="grid md:grid-cols-2 gap-4">
              {TYPES_FACADE.map((type) => {
                const photo = PHOTO_FACADE[type.id];
                return (
                  <CarteRadio
                    key={type.id}
                    titre={type.titre}
                    choisi={selection.typeFacade === type.id}
                    onChoisir={() => appliquer({ ...selection, typeFacade: type.id })}
                  >
                    {photo && (
                      <img
                        src={photo}
                        alt={`Réalisation : ${type.titre.toLowerCase()}, ${type.chassis.toLowerCase()}`}
                        loading="lazy"
                        className="mt-3 mb-1 w-full aspect-[4/3] object-cover rounded-lg bg-slate-100"
                      />
                    )}
                    <span className="block text-xs font-bold uppercase tracking-wide text-gray-500 mt-1">
                      {type.chassis}
                    </span>
                    <span className="block text-sm text-gray-600 mt-1">{type.description}</span>
                    <ul className="mt-2 list-disc pl-5 text-sm text-gray-600 space-y-1">
                      {type.points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  </CarteRadio>
                );
              })}
            </div>
            {tentative && selection.typeFacade === null && (
              <p role="alert" className="text-sm text-red-700 mt-2">Indiquez l'habillage qui correspond à votre projet.</p>
            )}

            {selection.typeFacade === 'rue' && (
              <>
                <h2 id="titre-support" className="text-xl font-bold text-black mt-10 mb-2">
                  Votre support d'impression
                </h2>
                <p className="text-sm text-gray-600 mb-4">Un habillage de rue se fait en toile imprimée ou en panneau imprimé.</p>
                <div role="radiogroup" aria-labelledby="titre-support" className="space-y-4">
                  {SUPPORTS_RUE.map((support) => (
                    <CarteRadio
                      key={support.id}
                      titre={support.titre}
                      choisi={selection.supportRue === support.id}
                      onChoisir={() => appliquer({ ...selection, supportRue: support.id })}
                    >
                      <span className="block text-sm text-gray-600 mt-1">{support.description}</span>
                    </CarteRadio>
                  ))}
                </div>
                {tentative && selection.supportRue === null && (
                  <p role="alert" className="text-sm text-red-700 mt-2">Indiquez le support de votre habillage de rue.</p>
                )}
              </>
            )}

            {/* Habillage de mur : la toile imprimée est le seul support, déjà retenu. */}
            {selection.typeFacade === 'mur' && (
              <>
                <h2 id="titre-support-mur" className="text-xl font-bold text-black mt-10 mb-2">
                  Votre support d'impression
                </h2>
                <p className="text-sm text-gray-600 mb-4">Un habillage de mur se fait en toile imprimée.</p>
                <div role="radiogroup" aria-labelledby="titre-support-mur">
                  <CarteRadio titre="Toile imprimée" choisi onChoisir={() => {}}>
                    <span className="block text-sm text-gray-600 mt-1">
                      Une toile imprimée grand format, tendue sur le châssis en profilé aluminium.
                    </span>
                  </CarteRadio>
                </div>
              </>
            )}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
              <p className="text-sm text-gray-600 max-w-[55ch]">
                Étape suivante : décrivez votre habillage et ses dimensions.
              </p>
              {boutonValider('lg')}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
