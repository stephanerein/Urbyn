import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Layers, Store } from 'lucide-react';
import { SEOMeta, breadcrumbSchema } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { TYPES_FACADE } from '../../lib/facade';

// Présentation du service d'habillage de façade, avant le choix des services.
//
// Ne dire que ce que Stéphane a précisé : deux types de façade (rue, sur châssis
// bois ; mur, sur châssis en profilé aluminium), une seule façade par demande, pas
// de notion de profondeur. Aucun nom de client, aucune image de projet réel.

const ETAPES: Array<[string, string]> = [
  ['Vos services', 'Le type d’habillage, de rue ou de mur, le type de toile, avec son option M1, la demande d’enseigne temporaire et le graphisme.'],
  ['Votre habillage', 'Sa largeur et sa hauteur de toile ; pour un habillage de rue, ses portes éventuelles.'],
  ['Vos informations', 'Une description de votre projet, vos plans, documents d’appel d’offre et photos de la façade.'],
  ['Votre demande', 'Vos coordonnées et l’adresse du chantier : un représentant d’Urbanize vous contacte.'],
];

export function FacadePresentationPage() {
  const navigate = useNavigate();
  const continuer = () => navigate('/habillage-urbain/facades/services');

  return (
    <>
      <SEOMeta
        title="Habillage de façade : toile imprimée tendue sur châssis"
        description="Habiller une façade avec une toile imprimée grand format tendue sur un châssis : bois pour un habillage de rue, profilé aluminium pour un habillage de mur. Atelier Urbanize."
        keywords="habillage de façade, toile tendue façade, châssis bois, châssis aluminium, bâche imprimée façade, habillage de rue, habillage de mur, Atelier Urbanize"
        url="/habillage-urbain/facades"
        jsonLd={[
          breadcrumbSchema([
            { name: 'Accueil', url: '/' },
            { name: 'Habillage urbain', url: '/habillage-urbain' },
            { name: 'Habillage de façade', url: '/habillage-urbain/facades' },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: 'Habillage de façade',
            serviceType: 'Habillage de façade par toile imprimée tendue sur châssis',
            description:
              'Habillage de façade par toile imprimée grand format tendue sur un châssis en bois (habillage de rue) ou en profilé aluminium (habillage de mur).',
            provider: { '@type': 'Organization', name: 'Atelier Urbanize', url: 'https://www.urbanize.site' },
            url: 'https://plateform.urbanize.site/habillage-urbain/facades',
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

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Habillage de façade</h1>
            <p className="text-lg text-gray-600 mb-8 max-w-[70ch]">
              Une toile imprimée grand format, tendue sur un châssis, habille votre façade. La demande porte sur une seule
              façade, habillée en rue ou en mur.
            </p>

            <section aria-labelledby="titre-types" className="mt-12">
              <h2 id="titre-types" className="text-2xl font-bold text-black mb-6">
                Habillage de rue ou habillage de mur
              </h2>
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
                {TYPES_FACADE.map((type) => (
                  <div key={type.id}>
                    <h3 className="flex items-center gap-2 text-base font-bold text-black">
                      {type.id === 'rue' ? (
                        <Store className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Layers className="h-5 w-5" aria-hidden="true" />
                      )}
                      {type.titre}
                    </h3>
                    <p className="text-sm text-gray-700 mt-2 leading-relaxed">{type.description}</p>
                  </div>
                ))}
              </div>
              <p className="text-sm text-black mt-6">
                Dans les deux cas, la façade se décrit comme un rectangle : largeur et hauteur, sans profondeur.
              </p>
            </section>

            <section aria-labelledby="titre-etapes" className="mt-12">
              <h2 id="titre-etapes" className="text-2xl font-bold text-black mb-6">
                Votre demande, en quatre étapes
              </h2>
              <ol className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
                {ETAPES.map(([titre, texte], i) => (
                  <li key={titre}>
                    <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Étape {i + 1}</p>
                    <h3 className="text-base font-bold text-black mt-1">{titre}</h3>
                    <p className="text-sm text-gray-700 mt-1 leading-relaxed">{texte}</p>
                  </li>
                ))}
              </ol>
            </section>

            <div className="mt-14 rounded-xl bg-gray-50 p-6 md:p-8 flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-[55ch]">
                <h2 className="text-xl font-bold text-black">Décrivez votre projet</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Commencez par choisir vos services, puis décrivez votre habillage.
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
