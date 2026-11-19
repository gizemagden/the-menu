import { ACCENTS } from "../profile";
import { CheckIcon } from "./icons";

/** Radio group of accent swatches. The chosen one carries a check mark. */
export function AccentPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (hex: string) => void;
}) {
  const current = value ?? ACCENTS[0].hex;
  return (
    <div aria-label="Accent colour" className="flex flex-wrap gap-3" role="radiogroup">
      {ACCENTS.map((accent) => {
        const on = accent.hex === current;
        return (
          <button
            aria-checked={on}
            aria-label={accent.name}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-surface text-white shadow-[0_0_0_1.5px_var(--border-strong)] aria-checked:shadow-[0_0_0_3px_var(--text)]"
            key={accent.hex}
            onClick={() => onChange(accent.hex)}
            role="radio"
            style={{ background: accent.hex }}
            title={accent.name}
            type="button"
          >
            {on ? <CheckIcon /> : null}
          </button>
        );
      })}
    </div>
  );
}
