import type { HomeData } from "@/lib/home/data";
import { Hero } from "./hero";
import { HeroNumber } from "@/components/organisms/home/hero-number";

/** A finished season's card: its champion (once the standings are in), rounds and constructors' champion. */
export function SeasonHero({ year, meetings, standings }: { year: number; meetings: HomeData["meetings"]; standings: HomeData["standings"] }) {
  const champion = standings?.drivers[0] ?? null;
  // Built from separate pieces, as the markup always was (joining them changes the text's rendering slightly).
  const rounds = meetings.filter((meeting) => !meeting.cancelled).length;
  return (
    <Hero
      eyebrow={<>{year} season</>}
      title={champion ? <>{champion.fullName || champion.name || champion.code} <HeroNumber>#{champion.driver}</HeroNumber></> : "Season complete"}
      sub={champion ? <>{year} world champion · {champion.points} points{champion.team ? ` · ${champion.team}` : ""}</> : undefined}
      meta={<>{rounds} rounds{standings?.teams[0] ? ` · ${standings.teams[0].team} won the constructors' championship` : ""}</>}
    />
  );
}
