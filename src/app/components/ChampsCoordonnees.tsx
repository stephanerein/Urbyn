import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import type { PatioChantier, PatioContact } from '../api/ombrage';
import { PAYS, POSTAL_CODE_FORMATS, useVillesParCodePostal } from '../lib/postalLookup';

export const CONTACT_VIDE: PatioContact = { prenom: '', nom: '', email: '', telephone: '', societe: '', message: '' };
export const CHANTIER_VIDE: PatioChantier = { adresse: '', complement: '', code_postal: '', ville: '', pays: 'France' };

export const Obligatoire = () => (
  <span className="text-red-500" aria-hidden="true">*</span>
);

/** Coordonnées du client, adresse du chantier et précisions : champs du formulaire de demande de devis. */
export function ChampsCoordonnees({
  contact,
  setContact,
  chantier,
  setChantier,
  placeholderMessage,
}: {
  contact: PatioContact;
  setContact: (contact: PatioContact) => void;
  chantier: PatioChantier;
  setChantier: (chantier: PatioChantier) => void;
  placeholderMessage?: string;
}) {
  // La ville se remplit d'après le code postal, comme pour l'adresse de livraison.
  const { suggestions, chargement } = useVillesParCodePostal(chantier.pays, chantier.code_postal);
  useEffect(() => {
    if (suggestions.length === 1 && chantier.ville !== suggestions[0].nom) {
      setChantier({ ...chantier, ville: suggestions[0].nom });
    }
    // Seules les suggestions déclenchent le remplissage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestions]);
  const plusieursVilles = suggestions.length > 1 && !suggestions.some((v) => v.nom === chantier.ville);
  const formatCodePostal = POSTAL_CODE_FORMATS[chantier.pays];

  const champContact = (cle: keyof PatioContact) => ({
    value: contact[cle],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setContact({ ...contact, [cle]: e.target.value }),
  });
  const champChantier = (cle: keyof PatioChantier) => ({
    value: chantier[cle],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setChantier({ ...chantier, [cle]: e.target.value }),
  });

  return (
    <>
          <fieldset className="space-y-4">
            <legend className="text-xl font-bold text-black mb-1">Vos coordonnées</legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact-prenom" className="text-black font-bold">Prénom <Obligatoire /></Label>
                <Input id="contact-prenom" autoComplete="given-name" required maxLength={80} className="border-gray-300 mt-1" {...champContact('prenom')} />
              </div>
              <div>
                <Label htmlFor="contact-nom" className="text-black font-bold">Nom <Obligatoire /></Label>
                <Input id="contact-nom" autoComplete="family-name" required maxLength={80} className="border-gray-300 mt-1" {...champContact('nom')} />
              </div>
              <div>
                <Label htmlFor="contact-email" className="text-black font-bold">Email <Obligatoire /></Label>
                <Input id="contact-email" type="email" autoComplete="email" required className="border-gray-300 mt-1" {...champContact('email')} />
              </div>
              <div>
                <Label htmlFor="contact-telephone" className="text-black font-bold">Téléphone <Obligatoire /></Label>
                <Input id="contact-telephone" type="tel" autoComplete="tel" required minLength={6} maxLength={30} className="border-gray-300 mt-1" {...champContact('telephone')} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="contact-societe" className="text-black font-bold">
                  Société <span className="font-normal text-gray-500">(facultatif)</span>
                </Label>
                <Input id="contact-societe" autoComplete="organization" maxLength={120} className="border-gray-300 mt-1" {...champContact('societe')} />
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-xl font-bold text-black mb-1">Adresse du chantier</legend>
            <p className="text-sm text-gray-600">L'adresse de l'échafaudage à habiller.</p>
            <div>
              <Label htmlFor="chantier-adresse" className="text-black font-bold">Adresse <Obligatoire /></Label>
              <Input id="chantier-adresse" autoComplete="address-line1" required minLength={3} maxLength={200} className="border-gray-300 mt-1" {...champChantier('adresse')} />
            </div>
            <div>
              <Label htmlFor="chantier-complement" className="text-black font-bold">
                Adresse, ligne 2 <span className="font-normal text-gray-500">(facultatif)</span>
              </Label>
              <Input id="chantier-complement" autoComplete="address-line2" maxLength={200} placeholder="Bâtiment, étage, accès…" className="border-gray-300 mt-1" {...champChantier('complement')} />
            </div>
            <div className="grid sm:grid-cols-[1fr_1fr_2fr] gap-4">
              <div>
                <Label htmlFor="chantier-pays" className="text-black font-bold">Pays <Obligatoire /></Label>
                <Select value={chantier.pays} onValueChange={(pays) => setChantier({ ...chantier, pays, code_postal: '', ville: '' })}>
                  <SelectTrigger id="chantier-pays" className="border-gray-300 mt-1 w-full">
                    <SelectValue placeholder="Sélectionnez un pays" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYS.map((pays) => (
                      <SelectItem key={pays} value={pays}>{pays}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="chantier-code-postal" className="text-black font-bold">Code postal <Obligatoire /></Label>
                <Input
                  id="chantier-code-postal"
                  autoComplete="postal-code"
                  required
                  minLength={4}
                  maxLength={formatCodePostal?.length ?? 12}
                  placeholder={formatCodePostal?.placeholder}
                  className="border-gray-300 mt-1"
                  {...champChantier('code_postal')}
                />
              </div>
              <div className="relative">
                <Label htmlFor="chantier-ville" className="text-black font-bold">
                  Ville <Obligatoire />
                  {chargement && <Loader2 className="w-3 h-3 ml-2 inline animate-spin text-gray-400" aria-label="Recherche de la ville" />}
                </Label>
                <Input id="chantier-ville" autoComplete="address-level2" required maxLength={80} className="border-gray-300 mt-1" {...champChantier('ville')} />
                {!chargement && !chantier.ville && (
                  <p className="text-xs text-gray-500 mt-1">La ville se remplit d'après le code postal.</p>
                )}
                {plusieursVilles && (
                  <ul
                    role="listbox"
                    aria-label="Villes correspondant à ce code postal"
                    className="absolute z-20 mt-1 left-0 min-w-[240px] w-max max-w-sm bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                  >
                    {suggestions.map((ville) => (
                      <li key={`${ville.code}-${ville.nom}`} role="option" aria-selected={false}>
                        <button type="button" className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100" onClick={() => setChantier({ ...chantier, ville: ville.nom })}>
                          {ville.nom}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </fieldset>

          <div>
            <Label htmlFor="contact-message" className="text-black font-bold">
              Précisions sur le projet <span className="font-normal text-gray-500">(facultatif)</span>
            </Label>
            <Textarea
              id="contact-message"
              rows={4}
              maxLength={2000}
              placeholder={placeholderMessage}
              className="border-gray-300 mt-1"
              {...champContact('message')}
            />
          </div>
    </>
  );
}
