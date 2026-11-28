/** Joins class names, skipping the empty ones: cx("a", on && "b"). */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");
