import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Frame, Link2 } from 'lucide-react';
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
  ['Masquer la structure', 'Soigne l’image du chantier vis-à-vis des riverains.'],
  ['Rester visible', 'Un commerce signale qu’il reste ouvert.'],
  ['Prolonger votre univers', 'Votre identité en grand format sur la façade.'],
  ['Mettre le chantier en scène', 'Bâche décorative ou trompe-l’œil.'],
];

const PREREQUIS = [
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

            <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-[60ch]">
                <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Habillage d'échafaudage</h1>
                <p className="text-lg text-gray-600">
                  Pendant les travaux, une toile imprimée grand format habille la façade, masque la structure et porte
                  vos messages.
                </p>
              </div>
              <ImageWithFallback
                src={echafaudageImg}
                alt="Échafaudage de façade habillé d'une bâche imprimée"
                className="w-full h-40 sm:w-60 sm:h-40 shrink-0 object-cover rounded-lg"
              />
            </div>

            <section aria-labelledby="titre-benefices" className="mt-10">
              <h2 id="titre-benefices" className="text-xl font-bold text-black mb-4">
                Ce que l'habillage apporte
              </h2>
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-4">
                {BENEFICES.map(([titre, texte]) => (
                  <div key={titre} className="flex gap-3">
                    <Check className="h-5 w-5 shrink-0 mt-0.5 text-emerald-700" aria-hidden="true" />
                    <p className="text-sm text-gray-700 leading-relaxed">
                      <strong className="font-bold text-black">{titre}.</strong> {texte}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby="titre-options" className="mt-10">
              <h2 id="titre-options" className="text-xl font-bold text-black mb-4">
                Les options de l'habillage
              </h2>
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">Pose de la toile</h3>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    <strong className="inline-flex items-center gap-1.5 font-bold text-black">
                      <Link2 className="h-4 w-4" aria-hidden="true" />
                      Sans cadre.
                    </strong>{' '}
                    Fixée directement sur l'échafaudage ; les colliers d'assemblage peuvent rester visibles.
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    <strong className="inline-flex items-center gap-1.5 font-bold text-black">
                      <Frame className="h-4 w-4" aria-hidden="true" />
                      Cadre déporté.
                    </strong>{' '}
                    Toile tendue sur un cadre fourni, à distance des colliers.
                  </p>
                </div>
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500">Type de toile</h3>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    <strong className="font-bold text-black">Pleine.</strong> Surface continue pour un visuel dense ;
                    davantage de prise au vent.
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    <strong className="font-bold text-black">Microperforée.</strong> Laisse passer une partie de la
                    lumière et limite la prise au vent.
                  </p>
                </div>
              </div>
              <p className="text-sm text-black mt-4">
                Les deux toiles sont proposées avec une <strong>option M1</strong> (classement de réaction au feu).
              </p>
            </section>

            <p className="text-sm text-black mt-10">
              <strong>À prévoir :</strong> {PREREQUIS.map((p) => p.charAt(0).toLowerCase() + p.slice(1)).join(' ; ')}.
            </p>

            <div className="mt-10 rounded-xl bg-gray-50 p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-[55ch]">
                <h2 className="text-xl font-bold text-black">Composez votre habillage</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Indiquez ce dont vous avez besoin : les deux modes de pose vous seront chiffrés.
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
