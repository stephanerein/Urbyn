/** Options d'affichage ou de tracé, en haut à droite du cadre : même encart pour le plan et le volume. */
export function EncartOptions({
  options,
}: {
  options: ReadonlyArray<readonly [libelle: string, coche: boolean, cocher: (coche: boolean) => void]>;
}) {
  return (
    <div className="absolute right-3 top-3 z-10 flex flex-col gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-black">
      {options.map(([libelle, coche, cocher]) => (
        <label key={libelle} className="flex cursor-pointer items-center gap-2 text-xs font-normal">
          <input type="checkbox" className="h-3.5 w-3.5 accent-black" checked={coche} onChange={(e) => cocher(e.target.checked)} />
          {libelle}
        </label>
      ))}
    </div>
  );
}
