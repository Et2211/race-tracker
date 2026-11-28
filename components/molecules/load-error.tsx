import { panelClass } from "@/components/atoms/panel";

/** A panel saying something could not be loaded, and why. */
export function LoadError({ title, error }: { title: string; error: unknown }) {
  return (
    <section className={panelClass()} role="alert">
      <h2>{title}</h2>
      <p className="note">{error instanceof Error ? error.message : String(error)}</p>
    </section>
  );
}
