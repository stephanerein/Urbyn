import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SEOMeta } from './SEOMeta';
import { ProgressSteps } from './ProgressSteps';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { ZoneDepot } from './echafaudage/ZoneDepot';
import { ecrireDescriptionGraphique, ecrireDescriptionProjet, useDepotEchafaudage } from '../lib/echafaudageDepot';

// Informations complémentaires, entre les options et les coordonnées : description
// du projet, plan et documents d'appel d'offre, photos du site et de la façade,
// puis le projet graphique si le client a choisi le Graphisme. Rien n'est
// obligatoire. Partagé par les parcours échafaudage et façade.

export function InformationsComplementaires({
  titreSEO,
  graphisme,
  demandeEnseigne,
  retour,
  suivant,
  optionsAvant,
}: {
  titreSEO: string;
  graphisme: boolean;
  demandeEnseigne: boolean;
  retour: { chemin: string; libelle: string };
  suivant: string;
  /** Options propres au parcours, proposées avant le dépôt des pièces (ex. option M1 d'une toile). */
  optionsAvant?: React.ReactNode;
}) {
  const navigate = useNavigate();
  const { fichiers, descriptionGraphique, descriptionProjet } = useDepotEchafaudage();

  const continuer = (taille?: 'lg') => (
    <Button
      onClick={() => navigate(suivant)}
      size={taille}
      className="bg-black text-white hover:bg-gray-800"
    >
      Continuer : mes coordonnées
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  return (
    <>
      <SEOMeta title={titreSEO} noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={4} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-3xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate(retour.chemin)}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                {retour.libelle}
              </Button>
              {continuer()}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Informations complémentaires</h1>
            <p className="text-lg text-gray-600 mb-8 max-w-[65ch]">
              Déposez ce dont vous disposez pour que nous étudiions votre projet. Rien n'est obligatoire : vous pourrez
              aussi nous transmettre ces éléments plus tard.
            </p>

            {demandeEnseigne && (
              <p className="mb-8 rounded-lg bg-slate-50 p-4 text-sm text-black" role="note">
                <span className="font-bold">Demande d'enseigne temporaire :</span> nous reviendrons vers vous pour vous
                demander des informations complémentaires.
              </p>
            )}

            {optionsAvant && <div className="mb-10">{optionsAvant}</div>}

            <div className="space-y-10">
              <fieldset className="space-y-6 border-t border-slate-200 pt-6">
                <legend className="sr-only">Votre projet</legend>
                <p className="text-xl font-bold text-black" aria-hidden="true">
                  Votre projet
                </p>
                <div>
                  <Label htmlFor="description-projet" className="text-black font-bold">
                    Décrivez votre projet
                  </Label>
                  <p className="text-sm text-gray-600 mt-1">
                    Contexte du chantier, contraintes, calendrier, tout ce qui nous aide à bien comprendre votre besoin.
                  </p>
                  <Textarea
                    id="description-projet"
                    rows={6}
                    maxLength={3000}
                    value={descriptionProjet}
                    onChange={(e) => ecrireDescriptionProjet(e.target.value)}
                    className="border-gray-300 mt-2 min-h-32"
                  />
                </div>
                <ZoneDepot
                  categorie="documents"
                  titre="Plan d'échafaudage et documents d'appel d'offre"
                  aide="Le plan établi par votre échafaudeur, le CCTP et les autres pièces du dossier de consultation, s'ils existent."
                  fichiers={fichiers}
                />
                <ZoneDepot
                  categorie="photo"
                  titre="Photos du site et de la façade"
                  aide="La façade à habiller, ses abords et l'accès au chantier."
                  fichiers={fichiers}
                />
              </fieldset>

              {graphisme && (
                <fieldset className="space-y-6 border-t border-slate-200 pt-6">
                  <legend className="sr-only">Votre projet graphique</legend>
                  <p className="text-xl font-bold text-black" aria-hidden="true">
                    Votre projet graphique
                  </p>
                  <div>
                    <Label htmlFor="description-graphique" className="text-black font-bold">
                      Décrivez votre projet graphique
                    </Label>
                    <p className="text-sm text-gray-600 mt-1">
                      Message à faire passer, visuels, couleurs, logos, références, textes à faire figurer sur la toile…
                    </p>
                    <Textarea
                      id="description-graphique"
                      rows={6}
                      maxLength={3000}
                      value={descriptionGraphique}
                      onChange={(e) => ecrireDescriptionGraphique(e.target.value)}
                      className="border-gray-300 mt-2 min-h-32"
                    />
                  </div>
                  <ZoneDepot
                    categorie="graphisme"
                    titre="Éléments graphiques dont vous disposez"
                    aide="Logos, charte graphique, visuels, maquettes, photos à intégrer."
                    fichiers={fichiers}
                  />
                </fieldset>
              )}
            </div>

            <div className="mt-10 flex justify-end">{continuer('lg')}</div>
            <p className="mt-6 text-xs text-gray-500">
              Les fichiers sont envoyés avec votre demande, à l'étape suivante. Si vous rechargez la page, il faudra les
              déposer de nouveau.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
