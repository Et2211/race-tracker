import type { HomeData } from "@/lib/home/data";
import { finalScoring } from "@/lib/home/champion";
import { Hero } from "./hero";
import { HeroNumber } from "@/components/organisms/home/hero-number";

/**
 * A finished season's card: its champion and constructors' champion, once the standings are the
 * final ones (`final`). Between the last race and its results, the leader isn't named champion.
 */
export function SeasonHero({ year, meetings, standings, final }: { year: number; meetings: HomeData["meetings"]; standings: HomeData["standings"]; final: boolean }) {
  const champion = final ? (standings?.drivers[0] ?? null) : null;
  const constructors = final ? (standings?.teams[0] ?? null) : null;
  const awaited = standings && !final ? finalScoring(meetings) : null;
  // Built from separate pieces, as the markup always was (joining them changes the text's rendering slightly).
  const rounds = meetings.filter((meeting) => !meeting.cancelled).length;
  return (
    <Hero
      eyebrow={<>{year} season</>}
      title={champion ? <>{champion.fullName || champion.name || champion.code} <HeroNumber>#{champion.driver}</HeroNumber></> : "Season complete"}
      sub={champion ? <>{year} world champion · {champion.points} points{champion.team ? ` · ${champion.team}` : ""}</> : awaited ? <>The champion is named here once the {awaited.meeting.name} results are in.</> : undefined}
      meta={<>{rounds} rounds{constructors ? ` · ${constructors.team} won the constructors' championship` : ""}</>}
    />
  );
}
