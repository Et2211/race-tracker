import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CarPace } from "@/components/organisms/season/car-pace";
import { TeammateHeadToHead } from "@/components/organisms/season/teammate-head-to-head";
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
    </>
  );
}
