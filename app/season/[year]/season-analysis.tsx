import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CarPace } from "@/components/organisms/season/car-pace";
import { TeammateHeadToHead } from "@/components/organisms/season/teammate-head-to-head";
import { RacecraftTable } from "@/components/organisms/season/racecraft-table";
import { StewardsRecord } from "@/components/organisms/season/stewards-record";
import { QualifyingRaceTable } from "@/components/organisms/season/qualifying-race-table";
import { LoadError } from "@/components/molecules/load-error";
import { SeasonTabs } from "@/components/molecules/season-tabs";
import { getSeasonData, seasonYears } from "@/lib/season/data";
import { panelClass } from "@/components/atoms/panel";

const yearOf = (value: string) => {
  const year = Number(value);
  return seasonYears().includes(year) ? year : null;
};

export async function SeasonAnalysis({ params }: PageProps<"/season/[year]">) {
  await connection();
  const year = yearOf((await params).year);
  if (!year) notFound();
  let data;
  try {
    data = await getSeasonData(year);
  } catch (error) {
    return <LoadError title={`Could not load the ${year} season`} error={error} />;
  }
  return (
    <>
      <SeasonTabs years={seasonYears()} current={year} href={(season) => `/season/${season}`} />
      <section className={panelClass()} aria-labelledby="pace-title">
        <div className="split">
          <h2 id="pace-title">Car pace</h2>
          <span className="muted">From every qualifying of {year} so far</span>
        </div>
        <p className="note">
          How far each team&apos;s fastest car was behind the fastest car in qualifying, round by round. Zero is the fastest car; lower down is slower. Times are the official
          classification&apos;s best of Q1, Q2 and Q3.
        </p>
        <CarPace pace={data.pace} year={year} />
        <p className="note">
          Limits: a team knocked out in Q1 or Q2 set its time on a slower track than the Q3 runners, and rain or a red flag can leave some teams several percent back (those
          rounds are marked ▼ where they leave the scale). The typical gap is the median, so one such round doesn&apos;t move it. A car disqualified or left out of the
          classification counts as no time. Sprint qualifying is left out.
        </p>
      </section>
      <section className={panelClass()} aria-labelledby="teammates-title">
        <div className="split">
          <h2 id="teammates-title">Teammate head-to-head</h2>
          <span className="muted">From every qualifying and race of {year} so far</span>
        </div>
        <p className="note">
          Teammates have the same car, so beating each other is the fairest comparison there is. Qualifying: who was classified ahead, and the gap in the last phase both
          set a time in. Race: who finished ahead (the only one to finish, if the other didn&apos;t), and the pace gap on laps both ran clean on the same tyres.
        </p>
        <TeammateHeadToHead headToHead={data.headToHead} year={year} />
        <p className="note">
          Limits: clean laps leave out lap 1, pit laps, safety car, VSC and red flag laps, laps over 7% off a driver&apos;s best and deleted laps; a race needs five such laps
          shared on the same compound for a pace gap, and the same compound can still be a different age. A retirement counts as finishing behind, whatever caused it. The
          typical gaps are medians over the rounds with a gap. Sprints are left out.
        </p>
      </section>
      <section className={panelClass()} aria-labelledby="racecraft-title">
        <div className="split">
          <h2 id="racecraft-title">Racecraft</h2>
          <span className="muted">From every race of {year} so far</span>
        </div>
        <p className="note">
          Places gained on lap 1 (from the grid to the end of the opening lap), then every change of place through the races, split by why: passes on track, places
          changed around pit stops (strategy rather than racing), and places gained from cars retiring. Net is passes on track made minus lost.
        </p>
        <RacecraftTable racecraft={data.racecraft} year={year} />
        <p className="note">
          Limits: passes come from the position feed (a change of order between two cars), which matches OpenF1&apos;s own overtakes list closely but can split or merge
          a few in the lap 1 scramble. A pass within a minute of either car&apos;s pit stop counts as the stop. A car counts as retiring from the start of its final lap, so
          a genuine pass on a car that then broke down that lap counts as a retirement. Races a driver didn&apos;t start aren&apos;t counted. Sprints are left out.
        </p>
      </section>
      <section className={panelClass()} aria-labelledby="quali-race-title">
        <div className="split">
          <h2 id="quali-race-title">Qualifying against the race</h2>
          <span className="muted">From every qualifying and race of {year} so far</span>
        </div>
        <p className="note">
          Where each driver typically qualified, started and finished, and how many places they typically made up from the grid to the flag. Saturday specialists sit
          higher in qualifying than at the finish; strong racers the other way round.
        </p>
        <QualifyingRaceTable data={data.qualifyingRace} year={year} />
        <p className="note">
          Limits: the grid is the order at lights out, so grid penalties and pit lane starts are in it. A race not finished counts as a retirement, not in the average
          finish, so a breakdown doesn&apos;t drag it down; a driver with few finishes has an average from few races (hover a figure for how many). Sprints are left out.
        </p>
      </section>
      <section className={panelClass()} aria-labelledby="stewards-title">
        <div className="split">
          <h2 id="stewards-title">Stewards&apos; record</h2>
          <span className="muted">From race control in every qualifying and race of {year} so far</span>
        </div>
        <p className="note">
          What race control said about each driver: incidents the stewards noted or investigated and how they ended, penalty decisions, black and white flags, and laps
          deleted (mostly for track limits). Each is counted once, though race control announces most of them several times.
        </p>
        <StewardsRecord stewards={data.stewards} year={year} />
        <p className="note">
          Limits: an incident counts once per car named, and as penalised only when a decision names that car at the same time stamp. Decisions published after a
          session (or after the data was stored) aren&apos;t in race control, so some incidents show no decision. Reprimands count as penalties. Practice and sprints
          are left out.
        </p>
      </section>
    </>
  );
}
