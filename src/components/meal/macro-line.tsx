type MacroLineProps = {
  carbs: number;
  protein: number;
  fats: number;
};

const fmt = (n: number) => `${Math.round(n * 10) / 10}`;

/** "C 45 · P 30 · F 12" with each letter in its macro color. */
export function MacroLine({ carbs, protein, fats }: MacroLineProps) {
  return (
    <p className="mt-1 flex gap-2 text-xs tabular-nums text-ink/65">
      <span>
        <span className="font-semibold text-carb">C</span> {fmt(carbs)}
      </span>
      <span>
        <span className="font-semibold text-protein">P</span> {fmt(protein)}
      </span>
      <span>
        <span className="font-semibold text-fat">F</span> {fmt(fats)}
      </span>
    </p>
  );
}
