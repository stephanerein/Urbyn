import { Check } from 'lucide-react';

/** Carte à choix unique (radio) : une seule par groupe. */
export function CarteRadio({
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
