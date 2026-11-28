"use client";

import { useEffect, useRef } from "react";
import { buttonClass } from "@/components/atoms/button";
import styles from "./dialog.module.css";

/**
 * A modal dialog near full size: a heading, a line beside it, a Close button, then its content.
 * Escape, Close or a click on the backdrop closes it, and focus goes back where it was. Show it by
 * rendering it, hide it by not rendering it (`onClose` is when to stop).
 */
export function Dialog({ titleId, title, titleClassName, aside, onClose, children }: {
  titleId: string;
  title: React.ReactNode;
  titleClassName?: string;
  aside?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // No close() on cleanup: React's development double-mount would close it straight away, and the
  // "close" event would then unmount it. Taking the element out of the page ends the modal anyway.
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose(); // the backdrop
      }}
    >
      <div className={styles.body}>
        <header className={styles.head}>
          <h3 id={titleId} className={titleClassName}>{title}</h3>
          {aside}
          <button type="button" className={buttonClass("tab", styles.close)} onClick={onClose}>Close</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
