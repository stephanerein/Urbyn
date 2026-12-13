import { Checkbox } from '../ui/checkbox';

/** Option à cocher, avec son explication. */
export function OptionCase({
  id,
  titre,
  detail,
  coche,
  inactive = false,
  onChange,
}: {
  id: string;
  titre: string;
  detail: string;
  coche: boolean;
  inactive?: boolean;
  onChange: (coche: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={id}
        className="mt-0.5 border-gray-400"
        checked={coche}
        disabled={inactive}
        onCheckedChange={(v) => onChange(v === true)}
      />
      <label htmlFor={id} className={inactive ? 'text-gray-500' : 'cursor-pointer text-black'}>
        <span className="block text-sm font-bold">{titre}</span>
        <span className="block text-xs font-normal text-gray-600">{detail}</span>
      </label>
    </div>
  );
}
