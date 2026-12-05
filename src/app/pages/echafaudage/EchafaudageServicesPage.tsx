import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';
import { SEOMeta } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { CarteChoix } from '../../components/ombrage/CarteChoix';
import {
  MISE_EN_PLACE,
  POSES,
  TOILES,
  ecrireSelection,
  lireSelection,
  type SelectionEchafaudage,
} from '../../lib/echafaudage';

// Choix des services d'habillage d'échafaudage : la mise en place (obligatoire),
// la demande d'enseigne temporaire (facultative), puis le type de toile, avec son
// option M1. Le mode de pose ne se choisit pas ici : les deux sont chiffrés.

/** Carte à choix unique (radio) : une seule par groupe. */
function CarteRadio({
  choisi,
  onChoisir,
  titre,
  children,
  pied,
}: {
  choisi: boolean;
  onChoisir: () => void;
  titre: string;
  children: React.ReactNode;
  /** Contenu sous la carte, hors de la zone cliquable (case à cocher…). */
  pied?: React.ReactNode;
}) {
  return (
    <div
      className={`flex flex-col rounded-xl border-2 transition-all ${
        choisi ? 'border-black bg-slate-50 shadow-md' : 'border-slate-200 hover:border-black'
      }`}
    >
      <button type="button" role="radio" aria-checked={choisi} onClick={onChoisir} className="flex-1 w-full text-left p-6">
        <span className="flex items-start gap-4">
          <span
            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
              choisi ? 'border-black bg-black' : 'border-slate-300 bg-white'
            }`}
          >
            {choisi && <Check className="h-4 w-4 text-white" />}
          </span>
          <span>
            <span className="block text-lg font-bold text-black">{titre}</span>
            {children}
          </span>
        </span>
      </button>
      {pied}
    </div>
  );
}

export function EchafaudageServicesPage() {
  const navigate = useNavigate();
  const [selection, setSelection] = useState<SelectionEchafaudage>(lireSelection);
  const [tentative, setTentative] = useState(false);

  const appliquer = (suivante: SelectionEchafaudage) => {
    setSelection(suivante);
    ecrireSelection(suivante);
  };

  const complete = selection.toile !== null;

  const valider = () => {
    setTentative(true);
    if (complete) navigate('/habillage-urbain/echafaudages/description');
  };

  const boutonValider = (taille: 'default' | 'lg') => (
    <Button onClick={valider} size={taille} className="bg-black text-white hover:bg-gray-800">
      Décrivez votre échafaudage
      <ArrowRight className="w-4 h-4 ml-2" />
    </Button>
  );

  return (
    <>
      <SEOMeta title="Habillage d'échafaudage — Vos services" noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={2} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => navigate('/habillage-urbain/echafaudages')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Présentation du service
              </Button>
              {boutonValider('default')}
            </div>

            <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Vos services d'habillage d'échafaudage</h1>
            <p className="text-lg text-gray-600 mb-10 max-w-[65ch]">
              Choisissez vos services et la toile. La mise en place est incluse d'office.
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

            {/* Service facultatif */}
            <CarteChoix
              coche={selection.demandeEnseigne}
              onChange={(demandeEnseigne) => appliquer({ ...selection, demandeEnseigne })}
              titre="Demande d'enseigne temporaire"
              className="mb-10"
            >
              <p className="text-sm text-gray-600 mt-1">
                Urbanize prépare et dépose auprès de la ville la demande d'autorisation d'enseigne temporaire pour
                votre habillage. L'autorisation reste délivrée par la ville.
              </p>
            </CarteChoix>

            <h2 id="titre-pose" className="text-xl font-bold text-black mb-2">
              Pose de la toile
            </h2>
            <p className="text-sm text-gray-600 mb-4">
              Nous vous proposerons deux solutions chiffrées, une pour chaque mode de pose : vous n'avez pas à choisir
              à ce stade.
            </p>
            <ul aria-labelledby="titre-pose" className="grid md:grid-cols-2 gap-4">
              {POSES.map((pose, i) => (
                <li key={pose.id} className="rounded-xl bg-slate-50 p-6">
                  <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Solution {i + 1}</p>
                  <h3 className="text-lg font-bold text-black mt-1">{pose.titre}</h3>
                  <p className="text-sm text-gray-600 mt-1">{pose.description}</p>
                  {pose.avertissement && (
                    <p className="mt-3 flex gap-2 text-sm text-black">
                      <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      {pose.avertissement}
                    </p>
                  )}
                </li>
              ))}
            </ul>

            <h2 id="titre-toile" className="text-xl font-bold text-black mt-10 mb-4">
              Type de toile
            </h2>
            <div role="radiogroup" aria-labelledby="titre-toile" className="grid md:grid-cols-2 gap-4">
              {TOILES.map((toile) => {
                const choisie = selection.toile === toile.id;
                return (
                  <CarteRadio
                    key={toile.id}
                    titre={toile.titre}
                    choisi={choisie}
                    onChoisir={() => appliquer({ ...selection, toile: toile.id })}
                    pied={
                      <label className="flex cursor-pointer items-center gap-3 border-t border-slate-200 px-6 py-4 text-sm font-bold text-black">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-black"
                          checked={choisie && selection.m1}
                          // Cocher l'option sur une toile la choisit aussi.
                          onChange={(e) => appliquer({ ...selection, toile: toile.id, m1: e.target.checked })}
                        />
                        Option M1
                        <span className="font-normal text-gray-500">classement de réaction au feu</span>
                      </label>
                    }
                  >
                    <span className="block text-sm text-gray-600 mt-1">{toile.description}</span>
                  </CarteRadio>
                );
              })}
            </div>
            {tentative && selection.toile === null && (
              <p role="alert" className="text-sm text-red-700 mt-2">Choisissez un type de toile.</p>
            )}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-8">
              <p className="text-sm text-gray-600 max-w-[55ch]">
                Étape suivante : dessinez votre échafaudage vu de dessus et indiquez sa hauteur.
              </p>
              {boutonValider('lg')}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
