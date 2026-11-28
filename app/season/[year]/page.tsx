import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CarPaceChart } from "@/components/season/car-pace-chart";
import { SiteLinks } from "@/components/site-links";
import { getSeasonData, seasonYears } from "@/lib/season/data";
import { FIRST_YEAR } from "@/lib/session/catalog";

const yearOf = (value: string) => {
  const year = Number(value);
  return seasonYears().includes(year) ? year : null;
};

export async function generateMetadata({ params }: PageProps<"/season/[year]">): Promise<Metadata> {
  // No clock here (the page itself checks the year against the current one): just the shape.
  const { year } = await params;
  return { title: /^\d{4}$/.test(year) && Number(year) >= FIRST_YEAR ? `${year} season · Speed Trace` : "Speed Trace" };
}

async function Season({ params }: PageProps<"/season/[year]">) {
  await connection();
  const year = yearOf((await params).year);
  if (!year) notFound();
  let data;
  try {
    data = await getSeasonData(year);
  } catch (e) {
    return (
      <section className="panel" role="alert">
        <h2>Could not load the {year} season</h2>
        <p className="note">{e instanceof Error ? e.message : String(e)}</p>
      </section>
    );
  }
  return (
    <>
      <nav aria-label="Season" className="seasons">
        {seasonYears().map((y) => (
          <Link key={y} href={`/season/${y}`} className="tab" aria-current={y === year ? "page" : undefined}>{y}</Link>
        ))}
      </nav>
      <section className="panel" aria-labelledby="pace-title">
        <div className="split">
          <h2 id="pace-title">Car pace</h2>
          <span className="muted">From every qualifying of {year} so far</span>
        </div>
        <p className="note">
          How far each team&apos;s fastest car was behind the fastest car in qualifying, round by round. Zero is the fastest car; lower down is slower. Times are the official
          classification&apos;s best of Q1, Q2 and Q3.
        </p>
        <CarPaceChart pace={data.pace} year={year} />
        <p className="note">
          Limits: a team knocked out in Q1 or Q2 set its time on a slower track than the Q3 runners, and rain or a red flag can leave some teams several percent back (those
          rounds are marked ▼ where they leave the scale). The typical gap is the median, so one such round doesn&apos;t move it. A car disqualified or left out of the
          classification counts as no time. Sprint qualifying is left out.
        </p>
      </section>
    </>
  );
}

export default function Page(props: PageProps<"/season/[year]">) {
  return (
    <div className="page">
      <header className="masthead">
        <div>
          <Link href="/" className="back">← All sessions</Link>
          <div className="hd" style={{ color: "var(--red-text)" }}><Link href="/" className="home-link">Speed Trace</Link></div>
          <h1>Season analysis</h1>
          <p>How the cars and drivers compared over a whole season, from every session stored.</p>
        </div>
      </header>
      <main className="page-main">
        <Suspense fallback={<section className="panel" aria-busy="true"><p className="note">Loading the season…</p></section>}>
          <Season {...props} />
        </Suspense>
      </main>
      <footer className="footer">An unofficial fan site, not affiliated with Formula 1. Data from OpenF1 (CC BY-NC-SA 4.0). <SiteLinks /></footer>
    </div>
  );
}
