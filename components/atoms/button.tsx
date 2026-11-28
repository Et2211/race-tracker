import { cx } from "@/lib/class-names";
import styles from "./button.module.css";

export type ButtonKind = "tab" | "seg" | "seg-small" | "picker";

/**
 * The class for a control of this kind, for elements other than <button> (a Link, a <summary>, a
 * <select>) that should look like one. "tab": boxed; "seg": a segment inside a ButtonGroup.
 */
export function buttonClass(kind: ButtonKind = "tab", className?: string) {
  return cx(kind === "picker" ? styles.picker : kind === "tab" ? styles.tab : styles.seg, kind === "seg-small" && styles.small, className);
}

/** A button. Selected state is `aria-pressed` (a toggle) or `aria-current` (a link). */
export function Button({ kind = "tab", className, type = "button", ...rest }: React.ComponentPropsWithRef<"button"> & { kind?: ButtonKind }) {
  return <button type={type} className={buttonClass(kind, className)} {...rest} />;
}

/** Segments side by side in one box (playback speed, Q1/Q2/Q3); its buttons use kind "seg". */
export const buttonGroupClass = styles.group;
