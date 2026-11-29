/** Said in place of a race's analysis when what it is made from isn't stored. */
export function NotStoredNote({ what }: { what: string }) {
  return <p className="note">{what} for this race isn&apos;t stored yet.</p>;
}
