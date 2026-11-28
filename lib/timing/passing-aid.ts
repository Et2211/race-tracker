/** The passing aid a car gets within a second of the one ahead: DRS until 2025, Overtake Mode from 2026. */
export const passingAid = (year: number) => (year >= 2026 ? "Overtake Mode" : "DRS");
