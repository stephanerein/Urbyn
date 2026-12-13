import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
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
  HAUTEUR_PANNEAU_MIN_M,
  LARGEUR_MAX_M,
  LARGEUR_MIN_M,
  PORTES_MAX,
  TYPES_FACADE,
  TYPES_PORTE,
  arrondi,
  erreurEspacePortes,
  erreurFacade,
  HAUTEUR_RECOMMANDATION_TOILE_M,
  decoupePanneauxImprimes,
  ecrireSelectionFacade,
  estPanneau,
  selectionFaite,
  lireSelectionFacade,
  nouvellePorte,
  portesDe,
  surfaceFacade,
  type Porte,
  type TypePorte,
} from '../../lib/facade';

// Description de l'habillage de rue (châssis en bois) : sa largeur, la hauteur de la toile,
// qui part obligatoirement du RDC, et ses portes. Les portes se placent sur la vue de face.

export function FacadeRuePage() {
  const navigate = useNavigate();
  const [selection, setSelection] = useState(lireSelectionFacade);
  const [basculeVersToile, setBasculeVersToile] = useState(false);
  const { facade, modifier } = useDescriptionFacade('rue');
  const [tentative, setTentative] = useState(false);

  if (!selectionFaite(selection) || selection.typeFacade === null) return <Navigate to="/habillage-urbain/facades/services" replace />;
  if (selection.typeFacade !== 'rue') return <Navigate to={CHEMIN_DESCRIPTION[selection.typeFacade]} replace />;

  /** Passe de panneaux imprimés à toile imprimée depuis cette page, sans repasser par les services. */
  const choisirToile = () => {
    const suivante = { ...selection, supportRue: 'toile' as const, toile: 'pleine' as const };
    setSelection(suivante);
    ecrireSelectionFacade(suivante);
    setBasculeVersToile(true);
  };

  const modifierPorte = (porteId: string, changement: Partial<Porte>) =>
    modifier({ portes: facade.portes.map((p) => (p.id === porteId ? { ...p, ...changement } : p)) });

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

  const type = TYPES_FACADE.find((t) => t.id === 'rue')!;
  const panneau = estPanneau(selection);
  const total = erreur === null ? surfaceFacade(facade) : 0;
  const recommanderToile = panneau && (facade.hauteur ?? 0) > HAUTEUR_RECOMMANDATION_TOILE_M;

  return (
    <>
      <SEOMeta title="Habillage de rue — Description" noIndex />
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

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Décrivez votre habillage de rue</h1>
            <p className="text-lg text-gray-600 mb-8 max-w-[65ch]">
              {panneau ? 'Panneaux imprimés.' : `${type.chassis}, toile tendue.`} Indiquez ses dimensions, puis placez ses portes
              éventuelles.{' '}
              <Link to="/habillage-urbain/facades/services" className="text-base underline hover:text-black">
                Modifier le type d'habillage
              </Link>
            </p>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ChampMesure
                    id={`largeur-${facade.id}`}
                    libelle="Largeur (m)"
                    placeholder="Ex. : 12"
                    valeur={facade.largeur}
                    onChange={(largeur) => modifier({ largeur })}
                  />
                  <ChampMesure
                    id={`hauteur-${facade.id}`}
                    libelle={panneau ? 'Hauteur (m)' : 'Hauteur de toile (m)'}
                    placeholder="Ex. : 4"
                    valeur={facade.hauteur}
                    onChange={(hauteur) => modifier({ hauteur })}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {panneau ? "Le panneau" : "La toile"} d'un habillage de rue part obligatoirement du RDC. Largeur de {LARGEUR_MIN_M.toLocaleString('fr-FR')} à{' '}
                  {LARGEUR_MAX_M} m, hauteur de {HAUTEUR_PANNEAU_MIN_M} à {HAUTEUR_MAX_M} m : la palissade mesure au moins{' '}
                  {HAUTEUR_PANNEAU_MIN_M} m de haut.
                </p>

                {recommanderToile && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-3 rounded-lg border-2 border-amber-400 bg-amber-50 p-4 text-sm text-amber-900"
                  >
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <p>
                      <span className="font-bold">Attention :</span> votre palissade mesure plus de {HAUTEUR_RECOMMANDATION_TOILE_M} m de
                      haut. Avec des panneaux imprimés, nous vous recommandons de passer sur de la toile imprimée, pour des raisons
                      esthétiques.{' '}
                      <button type="button" onClick={choisirToile} className="font-bold underline">
                        Choisir la toile imprimée
                      </button>
                    </p>
                  </div>
                )}
                {basculeVersToile && !panneau && (
                  <p role="status" className="mt-4 rounded-lg border-2 border-green-300 bg-green-50 p-3 text-sm text-green-900">
                    Vous avez choisi la toile imprimée. L'option M1 vous sera proposée à l'étape suivante.
                  </p>
                )}

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-sm font-bold text-black">Portes</p>
          <p className="text-xs text-gray-600 mt-1">
            Un habillage de rue peut comporter des portes : simple (1 m de large), double battant (2 m) ou sur mesure
            (double battant, dont vous indiquez la hauteur). Les portes simples et doubles font 2 m de haut ;
            deux portes sont espacées d'au moins 1 m. Positionnez-les
            avec le champ « Position », ou en les glissant sur la vue de face.
          </p>
          <div className="mt-3 space-y-3">
            {portesDe(facade).map((porte, i) => (
              <div key={porte.id} className="rounded-lg bg-slate-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Porte {i + 1}</p>
                  <div role="radiogroup" aria-label={`Type de la porte ${i + 1}`} className="flex flex-wrap gap-2">
                    {TYPES_PORTE.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        role="radio"
                        aria-checked={porte.type === type.id}
                        onClick={() => modifierPorte(porte.id, { type: type.id as TypePorte })}
                        className={`rounded-md border-2 px-3 py-1 text-xs font-bold ${
                          porte.type === type.id ? 'border-black bg-white' : 'border-slate-200 bg-white hover:border-black'
                        }`}
                      >
                        {type.titre}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-3 max-w-[16rem]">
                  <ChampMesure
                    id={`porte-position-${porte.id}`}
                    libelle="Position (m)"
                    valeur={porte.position}
                    aide="Depuis le bord gauche."
                    onChange={(position) => modifierPorte(porte.id, { position: position ?? 0 })}
                  />
                  {porte.type === 'surmesure' && (
                    <div className="mt-3">
                      <ChampMesure
                        id={`porte-hauteur-${porte.id}`}
                        libelle="Hauteur de la porte (m)"
                        placeholder="Ex. : 2,5"
                        valeur={porte.hauteur}
                        aide={`Porte double battant (2 m de large), sans dépasser la hauteur de la palissade${
                          facade.hauteur ? ` : ${facade.hauteur.toLocaleString('fr-FR')} m au maximum` : ''
                        }.`}
                        onChange={(hauteur) => modifierPorte(porte.id, { hauteur })}
                      />
                    </div>
                  )}
                </div>
                <div className="mt-2 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => modifier({ portes: facade.portes.filter((p) => p.id !== porte.id) })}
                    className="text-gray-600 hover:text-black"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Supprimer la porte {i + 1}
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            disabled={facade.portes.length >= PORTES_MAX || nouvellePorte(facade.portes, 'simple', facade.largeur) === null}
            onClick={() => {
              const porte = nouvellePorte(facade.portes, 'simple', facade.largeur);
              if (porte) modifier({ portes: [...facade.portes, porte] });
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Ajouter une porte
          </Button>
          {facade.largeur !== null && facade.portes.length > 0 && nouvellePorte(facade.portes, 'simple', facade.largeur) === null && (
            <p className="mt-2 text-xs text-gray-600">Il n'y a plus de place pour une porte supplémentaire dans cette façade.</p>
          )}
          {erreurEspacePortes(facade) && (
            <p role="alert" className="mt-2 text-sm font-bold text-red-700">
              {erreurEspacePortes(facade)}
            </p>
          )}
        </div>

                {tentative && erreur && (
                  <p role="alert" className="mt-4 text-sm text-red-700">
                    {erreur}
                  </p>
                )}
              </div>

              <div className="lg:sticky lg:top-[calc(var(--header-height)+7rem)] lg:self-start">
                <ElevationFacades
                  facades={[facade]}
                  supportRue={selection.supportRue ?? 'toile'}
                  onDeplacerPorte={(_facadeId, porteId, position) => modifierPorte(porteId, { position: arrondi(position) })}
                />
                {total > 0 && (
                  <p className="mt-3 text-sm text-black" aria-live="polite">
                    <span className="font-bold">{metresCarres(total)}</span> {panneau ? 'de panneaux imprimés' : 'de toile'}.
                    {panneau && ` Environ ${decoupePanneauxImprimes(facade.largeur as number, facade.hauteur as number).nombre} panneaux de 2 m × 3 m au maximum.`}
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
