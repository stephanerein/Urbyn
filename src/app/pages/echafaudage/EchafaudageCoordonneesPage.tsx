import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { SEOMeta } from '../../components/SEOMeta';
import { ProgressSteps } from '../../components/ProgressSteps';
import { Button } from '../../components/ui/button';
import { CHANTIER_VIDE, CONTACT_VIDE, ChampsCoordonnees, Obligatoire } from '../../components/ChampsCoordonnees';
import { submitDemandeEchafaudage } from '../../api/echafaudage';
import { ApiError } from '../../api/client';
import type { PatioChantier, PatioContact } from '../../api/ombrage';
import { POSES, TOILES } from '../../lib/echafaudage';
import { fichiersAEnvoyer, useDepotEchafaudage, viderDepot } from '../../lib/echafaudageDepot';
import { metresCarres } from '../../lib/echafaudageModele';
import { useDevisEchafaudage } from '../../lib/useDevisEchafaudage';
import { resumeHabillage } from '../../lib/echafaudagePieds';

// Dernière étape du parcours échafaudage : les coordonnées du client et
// l'adresse du chantier, pour établir le devis officiel.

export function EchafaudageCoordonneesPage() {
  const navigate = useNavigate();
  const { retour, selection, options, description, pieds, devis, erreur } = useDevisEchafaudage();
  const { descriptionGraphique, descriptionProjet } = useDepotEchafaudage();

  const [contact, setContact] = useState<PatioContact>(CONTACT_VIDE);
  const [chantier, setChantier] = useState<PatioChantier>(CHANTIER_VIDE);
  const [envoi, setEnvoi] = useState<'idle' | 'en-cours' | 'envoye'>('idle');
  const [erreurEnvoi, setErreurEnvoi] = useState<string | null>(null);
  const [nbFichiers, setNbFichiers] = useState(0);

  if (retour) return <Navigate to={retour} replace />;
  // La solution se retient sur l'estimation, une fois les deux solutions chiffrées lues.
  if (selection.pose === null) return <Navigate to="/habillage-urbain/echafaudages/chiffrage" replace />;

  const pose =POSES.find((p) => p.id === selection.pose)!;
  const toile = TOILES.find((t) => t.id === selection.toile)!;
  const solution = devis?.solutions[pose.id];

  const envoyer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!description) return;
    setEnvoi('en-cours');
    setErreurEnvoi(null);
    try {
      const aEnvoyer = fichiersAEnvoyer(options.graphisme);
      await submitDemandeEchafaudage(
        {
          ...description,
          pieds,
          solution: pose.id,
          contact,
          chantier,
          description_graphique: options.graphisme ? descriptionGraphique : '',
          description_projet: descriptionProjet,
        },
        aEnvoyer.map(({ categorie, file }) => ({ categorie, file })),
      );
      setNbFichiers(aEnvoyer.length);
      viderDepot();
      setEnvoi('envoye');
      window.scrollTo({ top: 0 });
    } catch (e) {
      setEnvoi('idle');
      setErreurEnvoi(
        e instanceof ApiError && e.code === 'fichier_invalide'
          ? `${e.message} Retirez le fichier concerné à l'étape précédente, ou écrivez-nous à info@urbanize.site.`
          : "L'envoi de la demande a échoué. Vérifiez les champs et réessayez, ou écrivez-nous à info@urbanize.site.",
      );
    }
  };

  return (
    <>
      <SEOMeta title="Habillage d'échafaudage — Vos coordonnées" noIndex />
      <div className="bg-white min-h-screen pt-[var(--header-height)]">
        <ProgressSteps currentStep={4} />

        <section className="pt-8 pb-20 px-6">
          <div className="max-w-3xl mx-auto">
            {envoi === 'envoye' ? (
              <div className="flex items-start gap-4 rounded-xl bg-gray-50 p-6 md:p-8" role="status">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black">
                  <Check className="h-5 w-5 text-white" />
                </span>
                <div>
                  <h1 className="text-2xl font-bold text-black">Votre demande de devis officiel est enregistrée</h1>
                  <p className="text-gray-600 mt-2">Nous préparons votre devis et le dossier de votre projet.</p>
                  <p className="font-bold text-black mt-2">
                    Un représentant d'Urbanize vous contactera sous 48 h pour affiner votre demande.
                  </p>
                  {nbFichiers > 0 && (
                    <p className="text-sm text-gray-600 mt-2">
                      {nbFichiers} fichier{nbFichiers > 1 ? 's' : ''} transmis avec votre demande.
                    </p>
                  )}
                  <p className="text-sm text-gray-600 mt-2">
                    Chantier : {chantier.adresse}
                    {chantier.complement ? `, ${chantier.complement}` : ''}, {chantier.code_postal} {chantier.ville}
                    {chantier.pays !== 'France' ? `, ${chantier.pays}` : ''}.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <Button variant="outline" onClick={() => navigate('/habillage-urbain/echafaudages/informations')}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Retour aux informations
                  </Button>
                </div>

                <h1 className="text-3xl md:text-4xl font-bold mb-3 text-black">Vos coordonnées et le chantier</h1>
                <p className="text-lg text-gray-600 mb-3 max-w-[65ch]">
                  Ces informations nous permettent d'établir votre devis en bonne et due forme, et de constituer le
                  dossier de votre projet.
                </p>
                <p className="text-base font-bold text-black mb-8 max-w-[65ch]">
                  Votre demande correspond à une demande de devis officiel.
                </p>

                <div className="rounded-lg bg-slate-50 p-5 mb-8 text-sm text-black">
                  <p className="font-bold">Votre projet</p>
                  <ul className="mt-2 space-y-1">
                    <li>• {pose.titre}</li>
                    <li>
                      • {toile.titre}
                      {selection.m1 ? ' M1' : ''}
                      {devis ? `, ${metresCarres(devis.geometrie.surface_m2)}` : ''}
                    </li>
                    {solution && (
                      <>
                        {pose.id === 'sans-cadre' && (
                          <li>• {solution.dispositif.depose ? 'Dépose de la toile comprise' : 'Sans dépose de la toile'}</li>
                        )}
                        {solution.dispositif.boisage && <li>• Boisage</li>}
                        {solution.total.ferme && <li>• Prise en charge globale par Urbanize</li>}
                        {selection.demandeEnseigne && <li>• Demande d'enseigne temporaire</li>}
                        {resumeHabillage(pieds) && <li>• Habillage des pieds, à définir avec vous : {resumeHabillage(pieds)}</li>}
                        {solution.accompagnement.a_chiffrer.length > 0 && (
                          <li>• À définir avec vous : {solution.accompagnement.a_chiffrer.join(', ').toLowerCase()}</li>
                        )}
                      </>
                    )}
                  </ul>
                  {erreur && <p role="alert" className="mt-2 text-red-800">{erreur}</p>}
                </div>

                <p className="text-xs text-gray-500 mb-4">
                  <Obligatoire /> Champs obligatoires
                </p>

                <form onSubmit={envoyer} className="space-y-8">
                  <ChampsCoordonnees
                    contact={contact}
                    setContact={setContact}
                    chantier={chantier}
                    setChantier={setChantier}
                    placeholderMessage="Date souhaitée, échafaudeur, contraintes d'accès…"
                  />

                  {erreurEnvoi && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                      {erreurEnvoi}
                    </p>
                  )}
                  <p className="text-sm text-gray-700 max-w-[65ch]">
                    Un représentant d'Urbanize vous contactera sous 48 h pour affiner votre demande.
                  </p>
                  <Button type="submit" disabled={envoi === 'en-cours' || !devis} className="bg-black text-white hover:bg-gray-800" size="lg">
                    {envoi === 'en-cours' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Envoyer ma demande de devis officiel
                  </Button>
                </form>
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
