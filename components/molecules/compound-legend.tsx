import { compoundColour, compoundName } from "@/lib/driver/tyres";
import { Legend } from "./legend";

/** The key to tyre colours: the compounds a chart uses, in order of hardness. */
export function CompoundLegend({ compounds }: { compounds: (string | null)[] }) {
  const ORDER = ["SOFT", "MEDIUM", "HARD", "INTERMEDIATE", "WET"];
  const used = [...new Set(compounds)].sort((first, second) => (first === null ? 99 : ORDER.indexOf(first)) - (second === null ? 99 : ORDER.indexOf(second)));
  return (
    <Legend>
      {used.map((compound) => (
        <span key={compound ?? "unknown"}>
          <svg width="16" height="10"><rect width="16" height="10" rx="2" fill={compoundColour(compound)} /></svg>
          {compound ? compoundName(compound) : "Not known"}
        </span>
      ))}
    </Legend>
  );
}
