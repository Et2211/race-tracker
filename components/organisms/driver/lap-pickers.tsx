import type { StaticView } from "@/lib/dashboard/snapshot";
import type { LapOption } from "@/lib/driver/lap-compare";
import { lapOptionLabel } from "@/lib/driver/words";
import { LabelledSelect, SelectRow } from "@/components/molecules/labelled-select";

/** Pick the selected driver's lap and the lap to compare it with (any driver, any lap). */
export function LapPickers({ options, driver, a, b, onA, onB, view }: { options: LapOption[]; driver: number; a: LapOption; b: LapOption | null; onA: (o: LapOption) => void; onB: (o: LapOption) => void; view: StaticView }) {
  const code = (n: number) => view.drivers[n]?.code ?? `#${n}`;
  const mine = options.filter((o) => o.driver === driver);
  const drivers = [...new Set(options.map((o) => o.driver))].sort((x, y) => (view.drivers[x]?.code ?? "").localeCompare(view.drivers[y]?.code ?? ""));
  const bLaps = b ? options.filter((o) => o.driver === b.driver) : [];
  return (
    <SelectRow>
      <LabelledSelect label={<>{code(driver)} lap</>} value={a.lap} onChange={(v) => onA(mine.find((o) => o.lap === Number(v))!)}>
        {mine.map((o) => <option key={o.lap} value={o.lap}>{lapOptionLabel(o)}</option>)}
      </LabelledSelect>
      <LabelledSelect
        label="Compare with"
        value={b?.driver ?? ""}
        onChange={(v) => {
          // Their best normal lap, else their first.
          const d = Number(v);
          const laps = options.filter((o) => o.driver === d && !o.deleted && !o.note);
          const pick = laps.sort((x1, x2) => x1.time - x2.time)[0] ?? options.find((o) => o.driver === d);
          if (pick) onB(pick);
        }}
      >
        {drivers.map((d) => <option key={d} value={d}>{code(d)} · {view.drivers[d]?.name ?? ""}</option>)}
      </LabelledSelect>
      {b && (
        <LabelledSelect label={<>{code(b.driver)} lap</>} value={b.lap} onChange={(v) => onB(bLaps.find((o) => o.lap === Number(v))!)}>
          {bLaps.map((o) => <option key={o.lap} value={o.lap}>{lapOptionLabel(o)}</option>)}
        </LabelledSelect>
      )}
    </SelectRow>
  );
}
