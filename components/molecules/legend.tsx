/** A chart's key, beside or above it; hidden from screen readers, as each chart says the same in words. */
export function Legend({ children }: { children: React.ReactNode }) {
  return <div className="legend" aria-hidden="true">{children}</div>;
}
