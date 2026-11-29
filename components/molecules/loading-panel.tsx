import { panelClass } from "@/components/atoms/panel";
import { TrackLoader } from "./track-loader";

/** A panel for a wait: an optional heading, and a circuit with a car lapping it (see TrackLoader). */
export function LoadingPanel({ title, label, circuitKey, random }: { title?: string; label: string; circuitKey?: number | null; random?: boolean }) {
  return (
    <section className={panelClass()} aria-busy="true">
      {title && <h2>{title}</h2>}
      <TrackLoader label={label} circuitKey={circuitKey} random={random} />
    </section>
  );
}
