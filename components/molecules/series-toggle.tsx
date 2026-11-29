import { Button } from "@/components/atoms/button";
import { Swatch } from "@/components/atoms/swatch";

/** A team or driver to switch on or off in a comparison: its colour and name, pressed while shown. */
export function SeriesToggle({ label, colour, pressed, onToggle }: { label: string; colour: string; pressed: boolean; onToggle: () => void }) {
  return (
    <Button kind="seg-small" aria-pressed={pressed} onClick={onToggle}>
      <Swatch colour={colour} />
      {label}
    </Button>
  );
}
