import { panelClass } from "@/components/atoms/panel";

/**
 * One analysis on the season page: a heading with the sessions it draws from, what it shows, the
 * analysis itself, and its limits (shown with every analysis, so a reader knows what the figures
 * can't tell them).
 */
export function AnalysisSection({ id, title, source, intro, limits, children }: {
  id: string;
  title: React.ReactNode;
  source?: React.ReactNode;
  intro?: React.ReactNode;
  limits?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={panelClass()} aria-labelledby={id}>
      <div className="split">
        <h2 id={id}>{title}</h2>
        {source && <span className="muted">{source}</span>}
      </div>
      {intro && <p className="note">{intro}</p>}
      {children}
      {limits && <p className="note">{limits}</p>}
    </section>
  );
}
