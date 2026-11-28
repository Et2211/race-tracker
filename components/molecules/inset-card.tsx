import { cx } from "@/lib/class-names";

/** A sunken card inside a panel, with a small heading. */
export function InsetCard({ title, className, children }: { title?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cx("inset", className)}>
      {title !== undefined && <div className="hd">{title}</div>}
      {children}
    </div>
  );
}
