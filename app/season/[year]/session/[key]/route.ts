import { raceRoundOf, seasonYearOf } from "@/lib/season/data";
import { raceView, raceViewHref } from "@/lib/season/race-views";
import { seasonHref } from "@/lib/season/views";

/**
 * From a session to its race page: `/season/2026/session/11369?view=pits` goes to round 14's pit
 * stops. The session dashboard knows its session, not its round. A session that isn't a stored
 * grand prix race goes to the season's races instead.
 */
export async function GET(request: Request, context: RouteContext<"/season/[year]/session/[key]">) {
  const { year: yearText, key } = await context.params;
  const year = seasonYearOf(yearText);
  if (!year || !/^\d+$/.test(key)) return new Response("Not found", { status: 404 });
  const round = await raceRoundOf(year, Number(key));
  const view = raceView(new URL(request.url).searchParams.get("view") ?? undefined);
  return Response.redirect(new URL(round ? raceViewHref(year, round, view) : seasonHref(year, "tyres"), request.url), 307);
}
