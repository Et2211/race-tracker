import { compoundColour, compoundName } from "@/lib/driver/tyres";
import { Legend } from "./legend";

/** The key to tyre colours: the compounds a chart uses, in order of hardness. */
export function CompoundLegend({ compounds, usedSets = false }: { compounds: (string | null)[]; /** Whether to explain the hatching for a used set. */ usedSets?: boolean }) {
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
      {usedSets ? (
        <span>
          <svg width="16" height="10">
            <defs>
              <pattern id="legend-used-set" width={4} height={4} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width={1.6} height={4} fill="rgba(11, 14, 20, 0.55)" />
              </pattern>
            </defs>
            <rect width="16" height="10" rx="2" fill="var(--muted)" />
            <rect width="16" height="10" rx="2" fill="url(#legend-used-set)" />
          </svg>
          Used set
        </span>
      ) : null}
    </Legend>
  );
}
