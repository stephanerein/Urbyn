import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { SEOMeta } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { ChampNombre } from '../../components/echafaudage/ChampNombre';
import { PaletteHabillage } from '../../components/echafaudage/PaletteHabillage';
import { PlanPieds } from '../../components/echafaudage/PlanPieds';
import { CurseurProfondeur } from '../../components/echafaudage/ProfondeurGamme';
import { lireSelection } from '../../lib/echafaudage';
import {
  ecrireImplantation,
  implantationChiffrable,
  lireImplantation,
  metres,
  segments,
  type HabillagePieds,
  type Implantation,
} from '../../lib/echafaudageModele';
import {
  FILES,
  aSonVisAVis,
  chemin,
  completerPaire,
  delier,
  deplacerPied,
  emplacements,
  habillerPieds,
  libellePieds,
  liens,
  longueurReliee,
  piedsAccessibles,
  piedsPourDemande,
  placerPied,
  relier,
  retirerPied,
  toutRetirer,
  type Emplacement,
} from '../../lib/echafaudagePieds';

/** Mode de pose retenu pour la session : par paire (par défaut) ou pied par pied. */
const CLE_POSE = 'echafaudagePiedsPose';
const lirePoseIndividuelle = () => {
  try {
    return window.sessionStorage.getItem(CLE_POSE) === 'unite';
  } catch {
    return false;
  }
};

// Étape proposée quand la toile démarre à 2 m ou plus. On demande d'abord si les
// pieds sont à habiller ; si oui : profondeur, position des pieds, puis habillage.

export function EchafaudagePiedsPage() {
  const navigate = useNavigate();
  const [selection] = useState(lireSelection);
  const [implantation, setImplantation] = useState<Implantation>(lireImplantation);
  const [arme, setArme] = useState<HabillagePieds | null>(null);
  const [individuel, setIndividuel] = useState(lirePoseIndividuelle);
  // undefined : aucun glisser en cours ; null : glisser hors de tout repère.
  const [cible, setCible] = useState<string | null | undefined>(undefined);
  /** Pied dont on affiche la distance, repéré par son pan, sa distance et sa file. */
  const [vise, setVise] = useState<{ pan: number; d: number; file: Emplacement['file'] } | null>(null);

  if (selection.toile === null) {
    return <Navigate to="/habillage-urbain/echafaudages/services" replace />;
  }
  if (!implantationChiffrable(implantation) || !piedsAccessibles(implantation)) {
    return <Navigate to="/habillage-urbain/echafaudages/description" replace />;
  }

  const appliquer = (suivante: Implantation) => {
    setImplantation(suivante);
    ecrireImplantation(suivante);
  };

  const habiller = implantation.avecHabillagePieds;
  const validee = implantation.profondeurValidee;
  const liste = emplacements(implantation);
  const nombre = liste.length;
  const outil = nombre > 0 ? arme : null;
  const nombres = {
    gainee: liste.filter((e) => e.habillage === 'gainee').length,
    chassis: liste.filter((e) => e.habillage === 'chassis').length,
  };
  const intervalles = liens(implantation, liste);
  const demande = piedsPourDemande(implantation)!;
  const reliees = { gainee: longueurReliee(demande, 'gainee'), chassis: longueurReliee(demande, 'chassis') };
  const surRue = intervalles.filter((l) => l.cote === 'rue');
  const choisi = outil
    ? undefined
    : liste.find((e) => e.file === vise?.file && e.refs.some((r) => r.pan === vise.pan && Math.abs(r.d - vise.d) < 0.01));
  const refChoisi = choisi?.refs.find((r) => r.pan === vise!.pan);
  const pret = habiller === false || (habiller === true && validee && nombre > 0);

  const deplacer = (pied: Emplacement, pan: number, d: number) => {
    appliquer(deplacerPied(implantation, pied, pan, d, individuel));
    setVise({ pan, d, file: pied.file });
  };
  const choisirPose = (unite: boolean) => {
    setIndividuel(unite);
    try {
      window.sessionStorage.setItem(CLE_POSE, unite ? 'unite' : 'paire');
    } catch {
      /* stockage indisponible : le choix reste valable pour la page courante */
    }
  };
  /** Retire ce seul pied (le vis-à-vis reste), ou la paire avec seul = false. */
  const retirer = (pied: Emplacement, seul = true) => {
    appliquer(retirerPied(implantation, pied, seul));
    setVise(null);
  };

  const boutonEstimer = (taille: 'default' | 'lg') => (
    <Button
      onClick={() => navigate('/habillage-urbain/echafaudages/chiffrage')}
      disabled={!pret}
      size={taille}
      className="bg-black text-white hover:bg-gray-800"
    >
      Obtenir mon estimation
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  return (
    <>
      <SEOMeta title="Habillage d'échafaudage — Les pieds" noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={3} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate('/habillage-urbain/echafaudages/description')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Votre échafaudage
              </Button>
              {boutonEstimer('default')}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Les pieds de votre échafaudage</h1>
            <p className="text-lg text-gray-600 mb-8 max-w-[70ch]">
              Votre toile démarre à 2 m ou plus : les pieds de l'échafaudage restent visibles.
            </p>

            <fieldset className="mb-8">
              <legend className="mb-3 text-xl font-bold text-black">Souhaitez-vous habiller les pieds de votre échafaudage ?</legend>
              <div className="flex flex-wrap gap-3">
                {[
                  { valeur: true, libelle: 'Oui, habiller les pieds' },
                  { valeur: false, libelle: 'Non, pas d\'habillage des pieds' },
                ].map(({ valeur, libelle }) => (
                  <label
                    key={libelle}
                    className={`cursor-pointer rounded-lg border-2 px-5 py-3 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-500 ${
                      habiller === valeur ? 'border-black bg-black text-white' : 'border-slate-200 text-black hover:border-slate-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="habillage-pieds"
                      className="sr-only"
                      checked={habiller === valeur}
                      onChange={() => appliquer({ ...implantation, avecHabillagePieds: valeur })}
                    />
                    {libelle}
                  </label>
                ))}
              </div>
            </fieldset>

            {habiller && (
              <>
                <h2 className="text-xl font-bold text-black mb-1">1. La profondeur de l'échafaudage</h2>
                <p className="text-sm text-gray-600 mb-3">
                  La zone grisée du plan est l'espace occupé par l'échafaudage. Choisissez la gamme et réglez la profondeur dans la colonne à gauche du plan.
                </p>
                <div className="mb-6">
                  {validee ? (
                    <p className="flex items-center gap-2 text-sm font-medium text-black">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Profondeur validée : {metres(implantation.profondeur)}
                    </p>
                  ) : (
                    <Button className="bg-black text-white hover:bg-gray-800" onClick={() => appliquer({ ...implantation, profondeurValidee: true })}>
                      <Check className="w-4 h-4 mr-2" />
                      Valider la profondeur
                    </Button>
                  )}
                </div>

                {validee && (
                  <>
                    <h2 className="text-xl font-bold text-black mb-1">2. La position des pieds</h2>
                    <p className="text-sm text-gray-600 mb-3">
                      {individuel
                        ? 'Placez les pieds un par un : cliquez sur le plan là où se trouve chacun, côté rue ou côté bâtiment.'
                        : 'Placez les pieds par paire : cliquez sur le plan là où se trouve un pied, celui d\'en face est posé avec lui.'}{' '}
                      Faites glisser un pied pour le déplacer, cliquez dessus pour saisir sa distance ou le retirer. Au clavier,
                      sur le plan : {individuel ? 'les flèches gauche et droite choisissent l\'emplacement, haut et bas le côté' : 'les flèches choisissent l\'emplacement'},
                      Entrée pose.
                    </p>
                    <div className="mb-3 flex max-w-[52rem] flex-wrap items-center gap-2">
                      <div role="group" aria-label="Mode de pose des pieds" className="flex rounded-lg border border-slate-300 p-0.5">
                        {[
                          { unite: false, libelle: 'Par paire' },
                          { unite: true, libelle: 'Individuellement' },
                        ].map(({ unite, libelle }) => (
                          <button
                            key={libelle}
                            type="button"
                            aria-pressed={individuel === unite}
                            onClick={() => choisirPose(unite)}
                            className={`rounded-md px-3 py-1 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-pink-500 ${
                              individuel === unite ? 'bg-black text-white' : 'text-black hover:bg-slate-100'
                            }`}
                          >
                            {libelle}
                          </button>
                        ))}
                      </div>
                      <Button variant="outline" size="sm" disabled={nombre === 0} onClick={() => appliquer(toutRetirer(implantation))}>
                        Tout retirer
                      </Button>
                      <p className="ml-auto text-sm font-medium text-black" aria-live="polite">
                        {nombre === 0 ? 'Aucun pied posé' : `${libellePieds(nombre)} posé${nombre > 1 ? 's' : ''}`}
                      </p>
                    </div>
                  </>
                )}

                <div className="max-w-[52rem]">
                  <PlanPieds
                    implantation={implantation}
                    liste={liste}
                    intervalles={intervalles}
                    placement={validee}
                  individuel={individuel}
                    curseur={<CurseurProfondeur implantation={implantation} onChange={appliquer} />}
                    choisi={choisi?.cle ?? null}
                    outil={outil}
                    cible={cible ?? null}
                    glisseHabillage={cible !== undefined}
                    onPlacer={(pan, d, file) => {
                      appliquer(placerPied(implantation, pan, d, {}, individuel ? [file] : undefined));
                      setVise(null);
                    }}
                    onChoisir={(e) => setVise({ pan: e.refs[0].pan, d: e.refs[0].d, file: e.file })}
                    onDeplacer={deplacer}
                    onRetirer={retirer}
                    onHabiller={(e) => appliquer(habillerPieds(implantation, [e], e.habillage === outil ? null : outil))}
                    onLien={(lien) =>
                      appliquer(outil && lien.habillage !== outil ? relier(implantation, [lien], outil) : delier(implantation, [lien]))
                    }
                    onRelier={(de, a) => outil && appliquer(relier(implantation, chemin(intervalles, de, a), outil))}
                  />
                </div>

                {choisi && refChoisi && (
                  <div className="mt-3 flex flex-wrap items-end gap-3" aria-live="polite">
                    <p className="self-center text-sm font-bold text-black">
                      Pied du pan {refChoisi.pan + 1}, {FILES[choisi.file]}
                    </p>
                    <div className="w-64">
                      <ChampNombre
                        key={choisi.cle}
                        id="distance-pied"
                        libelle="Distance depuis le début du pan (m)"
                        valeur={refChoisi.d}
                        min={0}
                        max={Number(segments(implantation)[refChoisi.pan].longueur.toFixed(2))}
                        borne
                        onValider={(d) => deplacer(choisi, refChoisi.pan, d)}
                      />
                    </div>
                    <Button variant="outline" size="sm" onClick={() => retirer(choisi)}>
                      Retirer ce pied
                    </Button>
                    {aSonVisAVis(liste, choisi) ? (
                      <Button variant="outline" size="sm" onClick={() => retirer(choisi, false)}>
                        Retirer la paire
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => appliquer(completerPaire(implantation, choisi))}>
                        Reposer le pied d'en face
                      </Button>
                    )}
                  </div>
                )}

                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-600" aria-label="Légende du plan">
                  <li className="flex items-center gap-1.5">
                    <span className="h-3 w-5 rounded-sm bg-slate-200" aria-hidden="true" />
                    Zone grisée : l'échafaudage (plus soutenue là où la toile démarre à 2 m ou plus)
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-1.5 w-5 bg-pink-600" aria-hidden="true" />
                    Toile, tournée vers la rue
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-0.5 w-5 bg-slate-900" aria-hidden="true" />
                    Pieds côté rue
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-0.5 w-5 bg-slate-400" aria-hidden="true" />
                    Pieds côté bâtiment
                  </li>
                </ul>

                {pret && (
                  <div className="mt-8">
                    <h2 className="text-xl font-bold text-black mb-1">3. L'habillage des pieds</h2>
                    <p className="text-sm text-gray-600 mb-3">
                      Faites glisser un habillage sur un pied, ou entre deux pieds pour les réunir. Sélectionnez-le pour
                      habiller au clic, ou tirer d'un pied jusqu'à un autre ; recliquez dessus pour revenir au placement.
                    </p>
                    <PaletteHabillage
                      nombres={nombres}
                      reliees={reliees}
                      outil={outil}
                      onOutil={setArme}
                      onSurvol={setCible}
                      onDeposer={(cle, habillage) => {
                        const lien = intervalles.find((l) => l.cle === cle);
                        appliquer(
                          lien
                            ? relier(implantation, [lien], habillage)
                            : habillerPieds(implantation, liste.filter((e) => e.cle === cle), habillage),
                        );
                      }}
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {outil && (
                        <Button variant="outline" size="sm" onClick={() => appliquer(habillerPieds(implantation, liste, outil))}>
                          Habiller tous les pieds
                        </Button>
                      )}
                      {outil && surRue.length > 0 && (
                        <Button variant="outline" size="sm" onClick={() => appliquer(relier(implantation, surRue, outil))}>
                          Relier les pieds côté rue
                        </Button>
                      )}
                      {nombres.gainee + nombres.chassis > 0 && (
                        <Button variant="outline" size="sm" onClick={() => appliquer(habillerPieds(implantation, liste, null))}>
                          Retirer les habillages
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="mt-12 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-8">
              {!pret && (
                <p className="text-sm text-gray-600">
                  {habiller === undefined
                    ? 'Indiquez si vous souhaitez habiller les pieds.'
                    : validee
                      ? 'Placez au moins un pied pour obtenir l\'estimation.'
                      : 'Validez la profondeur, puis placez les pieds.'}
                </p>
              )}
              {boutonEstimer('lg')}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
