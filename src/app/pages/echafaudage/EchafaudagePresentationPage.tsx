import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Frame, Layers, Link2 } from 'lucide-react';
import { SEOMeta, breadcrumbSchema } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { ImageWithFallback } from '../../components/figma/ImageWithFallback';
import echafaudageImg from 'figma:asset/echafaudage.png';

// Présentation du service d'habillage d'échafaudage, avant le choix des services.
//
// Les arguments viennent des supports Urbanize (présentation et propositions
// d'habillage d'échafaudage) et des précisions de Stéphane Rein. Ne rien ajouter
// qui n'y figure pas ; aucun nom de client ni d'adresse de chantier.

const BENEFICES: Array<[string, string]> = [
  ['Masquer la structure', "La bâche habille l'échafaudage et soigne l'image du chantier vis-à-vis des riverains."],
  ['Rester visible pendant les travaux', 'Un commerce signale qu’il reste ouvert et reste repérable depuis la rue.'],
  ['Prolonger votre univers sur la façade', 'Votre identité et vos messages s’affichent en grand format sur la façade en travaux.'],
  ['Mettre le chantier en scène', 'Bâche décorative ou trompe-l’œil : le chantier devient un support de communication.'],
];

const ETAPES: Array<[string, string]> = [
  ['Repérage sur site', 'Relevé de l’échafaudage et identification des contraintes d’intervention (co-activité).'],
  ['Protocole de prêt', 'Rédaction du protocole de prêt d’échafaudage avant toute intervention.'],
  ['Calepinage et graphisme', 'Identification du calepinage pour le graphisme, puis plans et fichiers d’impression.'],
  ['Autorisations', 'En option, Urbanize se charge de la demande d’enseigne temporaire auprès de la ville.'],
  ['Fabrication et pose', 'Impression grand format, ourlets et œillets, puis pose coordonnée avec l’échafaudeur.'],
  ['Dépose', 'En fin de chantier, dépose de l’habillage, tri et valorisation des matériaux.'],
];

const PREREQUIS = [
  'Signature du protocole de prêt d’échafaudage, rédigé par Urbanize, avant toute intervention sur la structure',
  'Demande d’enseigne temporaire auprès de la ville (Urbanize peut s’en charger)',
  'Largeur libre du passage piétons à préserver après habillage des pieds',
  'Horaires d’intervention compatibles avec l’activité du site',
];

export function EchafaudagePresentationPage() {
  const navigate = useNavigate();
  const continuer = () => navigate('/habillage-urbain/echafaudages/services');

  return (
    <>
      <SEOMeta
        title="Habillage d'échafaudage : bâche imprimée, pleine ou microperforée"
        description="Habiller un échafaudage de chantier avec une bâche imprimée grand format : toile pleine ou microperforée, option M1, pose directe ou sur cadre déporté. Repérage, autorisations, pose et dépose par Atelier Urbanize."
        keywords="habillage échafaudage, bâche échafaudage, bâche imprimée chantier, bâche microperforée échafaudage, bâche M1, trompe-l'œil chantier, enseigne temporaire échafaudage, Atelier Urbanize"
        url="/habillage-urbain/echafaudages"
        jsonLd={[
          breadcrumbSchema([
            { name: 'Accueil', url: '/' },
            { name: 'Habillage urbain', url: '/habillage-urbain' },
            { name: "Habillage d'échafaudage", url: '/habillage-urbain/echafaudages' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: "Habillage d'échafaudage",
            serviceType: 'Habillage de chantier par bâche imprimée',
            description:
              "Habillage d'échafaudage par toile imprimée grand format, pleine ou microperforée, avec option M1, posée sur l'échafaudage ou sur un cadre déporté, avec repérage sur site, pose et dépose.",
            provider: { '@type': 'Organization', name: 'Atelier Urbanize', url: 'https://www.urbanize.site' },
            url: 'https://plateform.urbanize.site/habillage-urbain/echafaudages',
          },
        ]}
      />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={2} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate('/configurateur')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Retour aux solutions
              </Button>
              <Button onClick={continuer} className="bg-black text-white hover:bg-gray-800">
                Choisissez vos services
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Habillage d'échafaudage</h1>
            <p className="text-lg text-gray-600 mb-8 max-w-[70ch]">
              Pendant les travaux, l'échafaudage devient un support : une toile imprimée grand format habille la
              façade, masque la structure et porte vos messages.
            </p>

            <ImageWithFallback
              src={echafaudageImg}
              alt="Échafaudage de façade habillé d'une bâche imprimée"
              className="w-full max-h-[420px] object-cover rounded-xl"
            />

            <section aria-labelledby="titre-benefices" className="mt-14">
              <h2 id="titre-benefices" className="text-2xl font-bold text-black mb-6">
                Ce que l'habillage apporte
              </h2>
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
                {BENEFICES.map(([titre, texte]) => (
                  <div key={titre} className="flex gap-3">
                    <Check className="h-5 w-5 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                    <div>
                      <h3 className="text-base font-bold text-black">{titre}</h3>
                      <p className="text-sm text-gray-700 mt-1 leading-relaxed">{texte}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="titre-pose" className="mt-14">
              <h2 id="titre-pose" className="text-2xl font-bold text-black mb-6">
                Deux façons de poser la toile
              </h2>
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-black">
                    <Link2 className="h-5 w-5" aria-hidden="true" />
                    Sur l'échafaudage, sans cadre
                  </h3>
                  <p className="text-sm text-gray-700 mt-2 leading-relaxed">
                    La toile est fixée directement sur l'échafaudage. À savoir : un échafaudage comporte des colliers
                    d'assemblage, qui peuvent rester visibles.
                  </p>
                </div>
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-black">
                    <Frame className="h-5 w-5" aria-hidden="true" />
                    Avec un cadre déporté
                  </h3>
                  <p className="text-sm text-gray-700 mt-2 leading-relaxed">
                    Un cadre est fourni et déporté par rapport à l'échafaudage : la toile est tendue sur ce cadre, à
                    distance des colliers.
                  </p>
                </div>
              </div>
            </section>

            <section aria-labelledby="titre-toile" className="mt-14">
              <h2 id="titre-toile" className="flex items-center gap-2 text-2xl font-bold text-black mb-6">
                <Layers className="h-6 w-6" aria-hidden="true" />
                Toile pleine ou toile microperforée
              </h2>
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
                <div>
                  <h3 className="text-base font-bold text-black">Toile pleine</h3>
                  <p className="text-sm text-gray-700 mt-1 leading-relaxed">
                    Une surface continue pour un visuel dense. Elle offre davantage de prise au vent qu'une toile
                    microperforée.
                  </p>
                </div>
                <div>
                  <h3 className="text-base font-bold text-black">Toile microperforée</h3>
                  <p className="text-sm text-gray-700 mt-1 leading-relaxed">
                    La toile laisse passer une partie de la lumière et limite la prise au vent.
                  </p>
                </div>
              </div>
              <p className="text-sm text-black mt-4">
                Les deux toiles sont proposées avec une <strong>option M1</strong> (classement de réaction au feu).
              </p>
            </section>

            <section aria-labelledby="titre-etapes" className="mt-14">
              <h2 id="titre-etapes" className="text-2xl font-bold text-black mb-6">
                Urbanize, interlocuteur unique
              </h2>
              <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-6">
                {ETAPES.map(([titre, texte], i) => (
                  <li key={titre}>
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Étape {i + 1}</p>
                    <h3 className="text-base font-bold text-black mt-1">{titre}</h3>
                    <p className="text-sm text-gray-700 mt-1 leading-relaxed">{texte}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="titre-prerequis" className="mt-14">
              <h2 id="titre-prerequis" className="text-2xl font-bold text-black mb-4">
                À prévoir avant la pose
              </h2>
              <ul className="space-y-2 text-sm text-black">
                {PREREQUIS.map((p) => (
                  <li key={p}>• {p}</li>
                ))}
              </ul>
            </section>

            <div className="mt-14 rounded-xl bg-gray-50 p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-[55ch]">
                <h2 className="text-xl font-bold text-black">Composez votre habillage</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Mise en place (repérage, contraintes d'intervention, protocole de prêt, calepinage), demande d'enseigne temporaire et type de toile : indiquez ce dont vous avez besoin, les deux modes de pose vous seront chiffrés.
                </p>
              </div>
              <Button onClick={continuer} className="bg-black text-white hover:bg-gray-800" size="lg">
                Choisissez vos services
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
