import type { CarDot, Snapshot, TrackMapModel } from "@/lib/dashboard/model";
import type { StaticView } from "@/lib/dashboard/snapshot";

const SECTOR_COLOURS = ["var(--s1)", "var(--s2)", "var(--s3)"];

type Props = { view: StaticView; map: TrackMapModel; circuit: string; snapshot: Snapshot; cars: CarDot[]; selected: number | null; onSelect: (driver: number) => void };

/** The circuit in its three timing sectors, with flags, stopped cars and every car where it is now; a car selects its driver. */
export function TrackMap({ view, map, circuit, snapshot, cars: dots, selected, onSelect }: Props) {
  // Cars found stopped around a flag: each yellow's, and the red flag's likely cause.
  const found = [...snapshot.flags.map((flag) => ({ key: `ms${flag.sector}`, cars: flag.stopped })), ...(snapshot.redFlag ? [{ key: "red", cars: snapshot.redFlag.stopped }] : [])];
  const redCause = snapshot.redFlag?.stopped.filter((car) => car.role !== "contact").map((car) => car.driver) ?? [];
  const stopped = new Set(found.flatMap((flag) => flag.cars.filter((car) => car.role === "first" || car.role === "stopped").map((car) => car.driver)));
  const placed = snapshot.flags.filter((flag) => flag.placement.known);
  // Draw the selected car last so it sits on top.
  const cars = [...dots].sort((first, second) => Number(first.driver === selected) - Number(second.driver === selected));
  const summary = [
    `Map of the ${circuit} circuit with three timing sectors and ${cars.length} cars.`,
    snapshot.safetyCar ? `${snapshot.safetyCar.kind === "VSC" ? "Virtual safety car" : "Safety car"}: whole track under caution.` : "",
    redCause.length ? `Red flag: ${redCause.length === 1 ? "car" : "cars"} ${redCause.join(", ")} stopped on track just before it, circled.` : "",
    ...snapshot.flags.map((flag) => `${flag.flag === "DOUBLE YELLOW" ? "Double yellow" : "Yellow"} flag in marshal sector ${flag.sector}${flag.placement.known ? ", highlighted" : ", position not known"}.`),
  ].join(" ");

  return (
    <svg viewBox={`0 0 ${map.width} ${map.height}`} role="img" aria-label={summary} className="map">
      {placed.map((flag) => flag.placement.known && (
        <path key={`glow-${flag.sector}`} d={flag.placement.path} fill="none" stroke="var(--yellow)" strokeOpacity={0.22} strokeWidth={40} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {map.sectorPaths.map((path, index) => <path key={`o${index}`} d={path} stroke="var(--track)" strokeWidth={22} />)}
        {map.sectorPaths.map((path, index) => <path key={`f${index}`} d={path} stroke="var(--track-fill)" strokeWidth={17} />)}
        {snapshot.safetyCar && map.sectorPaths.map((path, index) => <path key={`sc${index}`} d={path} stroke="var(--yellow)" strokeOpacity={0.5} strokeWidth={17} />)}
        {placed.map((flag) => flag.placement.known && (
          <path key={`hi-${flag.sector}`} d={flag.placement.path} stroke="var(--yellow)" strokeOpacity={0.9} strokeWidth={17} strokeDasharray="10 5" strokeLinecap="butt" />
        ))}
        {map.sectorPaths.map((path, index) => <path key={`c${index}`} d={path} stroke={SECTOR_COLOURS[index]} strokeWidth={2.5} />)}
      </g>
      <g stroke="var(--dot)">
        {map.ticks.map((tick, index) => <line key={index} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} strokeWidth={tick.start ? 4 : 2} />)}
      </g>
      <g fontFamily="var(--cond)" fontWeight={700} textAnchor="middle">
        {map.labels.map((label) => (
          <text key={label.text} x={label.x} y={label.y} fontSize={label.sector === 0 ? 12 : 18} fill={label.sector === 0 ? "var(--muted)" : SECTOR_COLOURS[label.sector - 1]}>{label.text}</text>
        ))}
      </g>
      {placed.map((flag) => flag.placement.known && (
        <g key={`flag-${flag.sector}`} transform={`translate(${flag.placement.flagX - 12} ${flag.placement.flagY - 18})`}>
          <line x1={0} y1={0} x2={0} y2={flag.flag === "DOUBLE YELLOW" ? 38 : 30} stroke="var(--dot)" strokeWidth={2.5} strokeLinecap="round" />
          <polygon points="0,0 24,8 0,16" fill="var(--yellow)" />
          {flag.flag === "DOUBLE YELLOW" && <polygon points="0,18 24,26 0,34" fill="var(--yellow)" />}
          <text x={30} y={13} fill="var(--yellow)" fontFamily="var(--sans)" fontWeight={700} fontSize={12}>MS {flag.sector}</text>
        </g>
      ))}
      {found.flatMap((flag) => flag.cars.filter((car) => car.x !== null && car.y !== null).map((car) => (
        <circle key={`stop-${flag.key}-${car.driver}`} cx={car.x!} cy={car.y!} r={20} fill="none" stroke="var(--yellow)" strokeWidth={2} strokeDasharray="4 3" />
      )))}
      {cars.map((car) => {
        const info = view.drivers[car.driver];
        const isSel = car.driver === selected;
        return (
          <g key={car.driver} data-driver={car.driver} onClick={() => onSelect(car.driver)} style={{ cursor: "pointer" }}>
            {isSel && <circle cx={car.x} cy={car.y} r={15} fill="none" stroke="var(--red)" strokeWidth={3} />}
            <circle cx={car.x} cy={car.y} r={9.5} fill="var(--dot)" stroke={stopped.has(car.driver) ? "var(--yellow)" : info?.colour ?? "var(--bg)"} strokeWidth={stopped.has(car.driver) ? 4 : 2.5} />
            <text x={car.x} y={car.y + 3.5} textAnchor="middle" fontFamily="var(--mono)" fontWeight={600} fontSize={9.5} fill="#0e1014">{car.driver}</text>
          </g>
        );
      })}
    </svg>
  );
}
