import type { StaticView } from "@/lib/dashboard/snapshot";
import type { LapOption } from "@/lib/driver/lap-compare";
import { lapOptionLabel } from "@/lib/driver/words";
import { LabelledSelect } from "@/components/molecules/labelled-select";
import { SelectRow } from "@/components/molecules/select-row";

/** Pick the selected driver's lap and the lap to compare it with (any driver, any lap). */
export function LapPickers({ options, driver, lapA, lapB, onLapA, onLapB, view }: { options: LapOption[]; driver: number; lapA: LapOption; lapB: LapOption | null; onLapA: (o: LapOption) => void; onLapB: (o: LapOption) => void; view: StaticView }) {
  const code = (driver: number) => view.drivers[driver]?.code ?? `#${driver}`;
  const mine = options.filter((option) => option.driver === driver);
  const drivers = [...new Set(options.map((option) => option.driver))].sort((first, second) => (view.drivers[first]?.code ?? "").localeCompare(view.drivers[second]?.code ?? ""));
  const bLaps = lapB ? options.filter((option) => option.driver === lapB.driver) : [];
  return (
    <SelectRow>
      <LabelledSelect label={<>{code(driver)} lap</>} value={lapA.lap} onChange={(value) => onLapA(mine.find((option) => option.lap === Number(value))!)}>
        {mine.map((option) => <option key={option.lap} value={option.lap}>{lapOptionLabel(option)}</option>)}
      </LabelledSelect>
      <LabelledSelect
        label="Compare with"
        value={lapB?.driver ?? ""}
        onChange={(value) => {
          // Their best normal lap, else their first.
          const chosen = Number(value);
          const laps = options.filter((option) => option.driver === chosen && !option.deleted && !option.note);
          const pick = laps.sort((x1, x2) => x1.time - x2.time)[0] ?? options.find((option) => option.driver === chosen);
          if (pick) onLapB(pick);
        }}
      >
        {drivers.map((driver) => <option key={driver} value={driver}>{code(driver)} · {view.drivers[driver]?.name ?? ""}</option>)}
      </LabelledSelect>
      {lapB && (
        <LabelledSelect label={<>{code(lapB.driver)} lap</>} value={lapB.lap} onChange={(value) => onLapB(bLaps.find((option) => option.lap === Number(value))!)}>
          {bLaps.map((option) => <option key={option.lap} value={option.lap}>{lapOptionLabel(option)}</option>)}
        </LabelledSelect>
      )}
    </SelectRow>
  );
}
