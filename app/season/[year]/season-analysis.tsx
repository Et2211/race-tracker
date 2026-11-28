import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CarPace } from "@/components/organisms/season/car-pace";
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
    </>
  );
}
