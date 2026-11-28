"use client";

import { useRef } from "react";
import { panelClass } from "@/components/atoms/panel";
import { useHeightTransition } from "@/lib/hooks/use-height-transition";
import { cx } from "@/lib/class-names";
import styles from "./alert-box.module.css";

/** A panel that grows or shrinks smoothly when what it shows changes size; `alert` gives it the warning border. */
export function AlertBox({ alert, className, label, children }: { alert: boolean; className?: string; label?: string; children: React.ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useHeightTransition(box, content);
  return (
    <section ref={box} className={panelClass(cx(styles.box, className), alert ? "alert" : undefined)} aria-label={label}>
      <div ref={content} className={styles.body}>{children}</div>
    </section>
  );
}

/** An alert's headline, in large condensed type. */
export function AlertTitle({ children }: { children: React.ReactNode }) {
  return <div className={styles.title}>{children}</div>;
}
