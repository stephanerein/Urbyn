import { useId, useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import {
  FORMATS_ACCEPTES,
  TAILLE_MAX_OCTETS,
  EXTENSIONS_ACCEPTEES,
  ajouterFichiers,
  formaterTaille,
  retirerFichier,
  type CategorieDepot,
  type FichierDepose,
} from '../../lib/echafaudageDepot';

/**
 * Zone de dépôt : glisser-déposer, ou parcourir au clavier ou au toucher.
 * Les fichiers déposés se listent dessous, avec un bouton pour les retirer.
 */
export function ZoneDepot({
  categorie,
  titre,
  aide,
  fichiers,
}: {
  categorie: CategorieDepot;
  titre: string;
  aide: string;
  fichiers: FichierDepose[];
}) {
  const id = useId();
  const champ = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const [refus, setRefus] = useState<string[]>([]);
  const propres = fichiers.filter((f) => f.categorie === categorie);

  const recevoir = (liste: FileList | null) => {
    if (!liste || liste.length === 0) return;
    setRefus(ajouterFichiers(categorie, Array.from(liste)));
  };

  return (
    <div>
      <p id={`${id}-titre`} className="text-base font-bold text-black">
        {titre}
      </p>
      <p id={`${id}-aide`} className="text-sm text-gray-600 mt-1 mb-3">
        {aide}
      </p>

      <div
        data-zone-depot={categorie}
        onDragEnter={(e) => {
          e.preventDefault();
          setSurvol(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSurvol(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setSurvol(false);
          recevoir(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
          survol ? 'border-black bg-slate-100' : 'border-gray-300 bg-slate-50'
        }`}
      >
        <Upload className="mx-auto h-6 w-6 text-gray-500" aria-hidden="true" />
        <p className="mt-2 text-sm text-black">
          Glissez-déposez vos fichiers ici, ou{' '}
          <button
            type="button"
            onClick={() => champ.current?.click()}
            aria-describedby={`${id}-titre ${id}-aide`}
            className="font-bold underline underline-offset-2 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            parcourez votre appareil
          </button>
        </p>
        <p className="mt-1 text-xs text-gray-500">
          {FORMATS_ACCEPTES} · {formaterTaille(TAILLE_MAX_OCTETS)} au maximum par fichier
        </p>
        <input
          ref={champ}
          type="file"
          multiple
          tabIndex={-1}
          aria-hidden="true"
          accept={EXTENSIONS_ACCEPTEES.map((e) => `.${e}`).join(',')}
          className="hidden"
          onChange={(e) => {
            recevoir(e.target.files);
            // Permet de choisir de nouveau le même fichier après l'avoir retiré.
            e.target.value = '';
          }}
        />
      </div>

      {refus.length > 0 && (
        <ul role="alert" className="mt-2 space-y-1 text-sm text-red-800">
          {refus.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      {propres.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label={`${titre} : fichiers déposés`}>
          {propres.map(({ id: fichierId, file }) => (
            <li key={fichierId} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <FileText className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-sm text-black">{file.name}</span>
              <span className="shrink-0 text-xs text-gray-500">{formaterTaille(file.size)}</span>
              <button
                type="button"
                onClick={() => retirerFichier(fichierId)}
                aria-label={`Retirer ${file.name}`}
                className="shrink-0 rounded p-1 text-gray-500 hover:bg-gray-100 hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-black"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
