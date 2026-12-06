import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const loaded = (page: Page) => expect(page.getByText(/Car data (\d+) of \1 parts loaded/)).toBeVisible({ timeout: 20_000 });

test("home shows the season calendar, opens a race from it and links back", async ({ page }) => {
  await page.goto("/?season=2026"); // a fixed season: the default is the current year
  await expect(page.getByRole("heading", { name: "2026 calendar" })).toBeVisible();
  await page.getByRole("link", { name: "Replay the race: Spanish Grand Prix" }).click();
  await expect(page).toHaveURL(/\/session\/11369$/);
  await expect(page.getByRole("heading", { name: "Spanish Grand Prix" })).toBeVisible();
  await page.getByRole("link", { name: "← All sessions" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: /^\d{4} calendar$/ })).toBeVisible(); // the current season, whatever year it is
});

test("home has no detectable accessibility violations and fits the screen", async ({ page }) => {
  await page.goto("/?season=2026"); // a fixed season: the default is the current year
  await expect(page.getByRole("heading", { name: "2026 calendar" })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
});

test("race replay shows the lap-5 yellow, the stopped car and the race-control log", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  const panel = page.getByRole("region", { name: "YELLOW flag in marshal sector 23" });
  await expect(panel.getByText("Marshal sector 23", { exact: true })).toBeVisible();
  await expect(panel.getByText("#44 HAM")).toBeVisible();
  await expect(panel.getByText("STOPPED FIRST")).toBeVisible();
  // Madrid has no MultiViewer markers, and its only learned positions come from this same race, which
  // are left out, so the sector is named but not drawn.
  await expect(panel.getByText("Not shown on the map.")).toBeVisible();
  await expect(page.getByText("YELLOW IN TRACK SECTOR 23").first()).toBeVisible();
  await expect(page.getByRole("table", { name: /Race order/ }).getByRole("row")).toHaveCount(23);
});

test("play, speed, jump forwards and backwards keep the dashboard consistent", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  const label = page.locator("[data-clock-label]");
  await expect(label).toContainText(/Replay lap 6 \/ \d+/);

  await page.getByRole("button", { name: "16×", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(label).not.toContainText("13:12:27"); // time moves on
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  await page.getByLabel("Jump to").selectOption({ label: "Lap 40" });
  await expect(label).toContainText("Replay lap 40");
  await expect(page.getByText("Lap 40 / 57", { exact: true })).toBeVisible();
  // No telemetry is recorded there in fixture mode, and the page says so.
  await expect(page.getByText("No car positions were recorded for this moment.")).toBeVisible();

  await page.getByLabel("Jump to").selectOption({ label: "Lap 2" });
  await expect(label).toContainText("Replay lap 2");
  await expect(page.getByText("Lap 2 / 57", { exact: true })).toBeVisible();
  await expect(page.getByText("Track clear").first()).toBeVisible();
});

test("a race replay's tyres, on the leaderboard and in the strategy, follow the playhead", async ({ page }) => {
  // Norris pitted from mediums to hards at the end of lap 15, leaving the lane at 13:30:20.8.
  const norrisStints = async (time: string, tyre: string) => {
    await page.goto(`/session/11369?t=${time}`);
    await loaded(page);
    await expect(page.getByRole("region", { name: "Race order and splits" }).getByRole("row", { name: /NOR/ })).toContainText(tyre);
    await page.getByRole("button", { name: "Tyre strategy" }).click();
    const dialog = page.getByRole("dialog", { name: "Tyre strategy" });
    await expect(dialog.getByRole("region", { name: "Tyre strategy chart" })).toBeVisible();
    await dialog.getByText("Every stint as a table").click();
    return dialog.getByRole("row", { name: /^NOR / });
  };
  await expect(await norrisStints("2026-09-13T13:29:30Z", "Mediums, lap 15 on the set")).not.toContainText("Hards");
  const after = await norrisStints("2026-09-13T13:30:30Z", "Hards, lap 1 on the set");
  await expect(after).toContainText("Mediums 1–15 · Hards 16–");
  const results = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  await page.getByRole("dialog").getByRole("link", { name: "The race in detail →" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/race\/1$/);
});

test("a race replay counts down to the formation lap, then shows it until lights out", async ({ page }) => {
  // Madrid: formation lap at the scheduled 13:00, lights out at 13:04:04.
  await page.goto("/session/11369?t=2026-09-13T12:59:30Z");
  await loaded(page);
  await expect(page.getByText("Formation lap in 0:30")).toBeVisible();
  await page.goto("/session/11369?t=2026-09-13T13:02:00Z");
  await loaded(page);
  await expect(page.getByText("Formation lap", { exact: true })).toBeVisible();
});

test("a replay keeps the screen awake while it plays, and lets it sleep when paused", async ({ page }) => {
  // A stand-in for the browser's wake lock that records what the page asks for.
  await page.addInitScript(() => {
    const record = { held: 0, requests: 0 };
    (window as unknown as { wakeLocks: typeof record }).wakeLocks = record;
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          record.requests++;
          record.held++;
          const listeners: (() => void)[] = [];
          return {
            released: false,
            addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
            release: async () => {
              record.held--;
              listeners.forEach((listener) => listener());
            },
          };
        },
      },
    });
  });
  const held = () => page.evaluate(() => (window as unknown as { wakeLocks: { held: number } }).wakeLocks.held);
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  expect(await held()).toBe(0);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(held).toBe(1);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect.poll(held).toBe(0);
});

test("qualifying replay jumps to phases and shows the red flag", async ({ page }) => {
  await page.goto("/session/11408");
  await expect(page.getByRole("heading", { name: "São Paulo Grand Prix" })).toBeVisible();
  const phases = page.getByRole("group", { name: "Jump to a phase" });
  await phases.getByRole("button", { name: "Q1" }).click();
  await expect(page.getByRole("timer")).toContainText("Q1 starts in 0:10"); // lands 10 s before the start
  // 2:23 into Q1 the session was red-flagged: the clock stops with 15:37.4 left, shown rounded up.
  await page.goto("/session/11408?t=2026-11-07T18:02:40Z");
  await expect(page.getByText("Red flag · session stopped")).toBeVisible();
  await expect(page.getByRole("timer")).toContainText("Q1 · clock stopped · 15:38 left");
  await phases.getByRole("button", { name: "Q2" }).click();
  await expect(phases.getByRole("button", { name: "Q2" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("timer")).toContainText("Q2 starts in 0:10");
  await expect(page.getByRole("checkbox", { name: "Skip breaks" })).toBeChecked();
});

test("qualifying marks the drop zone while a phase runs, and the eliminated once it's decided", async ({ page }) => {
  // Madrid, 15 minutes into Q1: 16 go through, so the line is under P16.
  await page.goto("/session/11365?t=2026-09-12T14:15:00Z");
  const table = page.getByRole("region", { name: "Qualifying sector times, Q1" });
  await expect(table.locator("tr.cut")).toHaveCount(1);
  await expect(table.locator("tr.cut td").first()).toHaveText("16");
  await expect(page.getByText("Below the dashed line: in the drop zone, out if the phase ended now")).toBeVisible();
  // In Q2: ten go through; Q1 is decided.
  await page.goto("/session/11365?t=2026-09-12T14:36:00Z");
  await expect(page.getByRole("region", { name: "Qualifying sector times, Q2" }).locator("tr.cut td").first()).toHaveText("10");
  await page.getByRole("group", { name: "Qualifying phase" }).getByRole("button", { name: "Q1" }).click();
  await expect(page.getByText("Drivers below the dashed line are eliminated")).toBeVisible();
});

test("while a session loads, its circuit is drawn with a car lapping it; the car data fills it in", async ({ page }) => {
  // Hold the session's data, so the loading panel stays up.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/sessions/11369/meta*", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  const loader = page.getByRole("progressbar", { name: /^Loading timing, flags and results/ });
  await expect(loader).toBeVisible();
  await expect(loader).toHaveAttribute("data-circuit", "Madring"); // the Madrid race's own circuit
  await expect(loader).not.toHaveAttribute("aria-valuenow"); // one request: no progress to claim
  release();
  await loaded(page);
  const carData = page.getByRole("progressbar", { name: "Car data loaded" });
  await expect(carData).toHaveAttribute("data-circuit", "Madring");
  await expect(carData).toHaveAttribute("aria-valuenow", "100");
});

test("the dashboard has no detectable accessibility violations", async ({ page }) => {
  await page.goto("/session/11412?t=2026-11-08T17:28:05Z");
  await loaded(page);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
});

test("the page fits the screen without sideways scrolling", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T13:27:30Z");
  await loaded(page);
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
});

test("clicking a driver selects it; clicking elsewhere or pressing Escape clears it", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  const ham = page.getByRole("table", { name: /Race order/ }).getByRole("button", { name: /^HAM/ });
  await ham.click();
  await expect(ham).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("#44 HAM · Hamilton")).toBeVisible();
  // The same car on the map is the same selection: clicking it clears, clicking again selects.
  await page.locator('svg.map [data-driver="44"]').click();
  await expect(ham).toHaveAttribute("aria-pressed", "false");
  await page.locator('svg.map [data-driver="44"]').click();
  await expect(ham).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("heading", { name: "Track map" }).click();
  await expect(ham).toHaveAttribute("aria-pressed", "false");
  await ham.click();
  await page.keyboard.press("Escape");
  await expect(ham).toHaveAttribute("aria-pressed", "false");
});

/** Animations currently running on rows of the table whose name matches. */
const rowAnimations = (page: Page, table: string) =>
  page.evaluate((name) => document.getAnimations().filter((animation) => {
    const el = (animation.effect as KeyframeEffect | null)?.target;
    return el instanceof HTMLTableRowElement && el.closest("table")?.querySelector("caption")?.textContent?.includes(name);
  }).length, table);

test("race rows slide when positions change during playback, and snap on a jump", async ({ page }) => {
  // Hamilton spins at 13:12:24 and drops from 5th to 10th within six seconds.
  await page.goto("/session/11369?t=2026-09-13T13:12:20Z");
  await loaded(page);
  await page.getByRole("button", { name: "2×", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => rowAnimations(page, "Race order"), { timeout: 10_000, intervals: [50] }).toBeGreaterThan(0);
  await page.getByRole("button", { name: "Pause", exact: true }).click();

  await expect.poll(() => rowAnimations(page, "Race order")).toBe(0); // the slide has finished
  await page.getByLabel("Jump to").selectOption({ label: "Lap 30" });
  await expect(page.locator("[data-clock-label]")).toContainText("Replay lap 30");
  expect(await rowAnimations(page, "Race order")).toBe(0);
});

test("qualifying rows slide when a new best lap changes the order", async ({ page }) => {
  await page.goto("/session/11408?t=2026-11-07T19:30:00Z");
  await expect(page.getByRole("heading", { name: "São Paulo Grand Prix" })).toBeVisible();
  await page.getByRole("button", { name: "16×", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.poll(() => rowAnimations(page, "Qualifying sector times"), { timeout: 15_000, intervals: [50] }).toBeGreaterThan(0);
});

test("rows do not animate when the system asks for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/session/11369?t=2026-09-13T13:12:20Z");
  await loaded(page);
  await page.getByRole("button", { name: "2×", exact: true }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  let seen = 0;
  for (let index = 0; index < 40; index++) {
    seen += await rowAnimations(page, "Race order");
    await page.waitForTimeout(100);
  }
  await expect(page.locator("[data-clock-label]")).not.toContainText("13:12:20");
  expect(seen).toBe(0);
});

test("sync to video jumps to lights out, plays at normal speed and ends when the replay is moved", async ({ page }) => {
  await page.goto("/session/11369");
  await expect(page.getByRole("heading", { name: "Spanish Grand Prix" })).toBeVisible();
  await page.getByText("Sync to video").click();
  await expect(page.getByLabel("Moment")).toHaveValue("lights-out");
  await page.getByRole("button", { name: "Now", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Synced at lights out." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Playback speed" }).getByRole("button", { name: "1×" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-clock-label]")).toContainText("Replay lap 1");
  await page.getByRole("button", { name: "+5 s" }).click();
  await expect(page.getByText("Synced to video")).toBeVisible();
  await page.getByRole("group", { name: "Playback speed" }).getByRole("button", { name: "4×" }).click();
  await expect(page.getByText("Sync to video", { exact: true })).toBeVisible();
});

test("retired cars leave the map once they have stopped", async ({ page }) => {
  // #44 retired on lap 7 and sits in the garage; #18 crawls to a halt on track at about 13:26:50 during the lap-14 VSC.
  await page.goto("/session/11369?t=2026-09-13T13:26:46Z");
  await loaded(page);
  await expect(page.locator('svg.map [data-driver="44"]')).toHaveCount(0);
  await expect(page.locator('svg.map [data-driver="18"]')).toHaveCount(1);
  await page.goto("/session/11369?t=2026-09-13T13:27:30Z");
  await loaded(page);
  await expect(page.locator('svg.map [data-driver="18"]')).toHaveCount(0);
  await expect(page.locator('svg.map [data-driver="63"]')).toHaveCount(1);
});

test("race control keeps every message so far and scrolls", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T14:30:00Z");
  await loaded(page);
  const log = page.getByRole("list", { name: "Race control" });
  expect(await log.getByRole("listitem").count()).toBeGreaterThan(20);
  const { scrolls } = await log.evaluate((el) => ({ scrolls: el.scrollHeight > el.clientHeight }));
  expect(scrolls).toBe(true);
  // The oldest message is at the bottom of the list, reachable by scrolling.
  await log.evaluate((el) => el.scrollTo(0, el.scrollHeight));
  const oldest = log.getByRole("listitem").last();
  await expect(oldest).toContainText("GREEN LIGHT - PIT EXIT OPEN");
  await expect(oldest).toContainText("12:20:01"); // its time, UTC
  const inside = await log.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const item = el.lastElementChild!.getBoundingClientRect();
    return item.top >= box.top - 1 && item.bottom <= box.bottom + 1;
  });
  expect(inside).toBe(true);
});

test("the live page says live data is not set up when the server has no OpenF1 account", async ({ page }) => {
  await page.goto("/live/11369");
  await expect(page.getByRole("heading", { name: "Could not connect to the live session" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Live timing isn't available" })).toBeVisible();
  // A replay of a session that is not on now offers no live view.
  await page.goto("/session/11369");
  await expect(page.getByRole("heading", { name: "Spanish Grand Prix" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Watch live" })).toHaveCount(0);
});

test("a part that fails for a moment is fetched again by itself", async ({ page }) => {
  let failed = 0;
  // The first request for each telemetry part gets "busy, try again in 1 s"; later ones go through.
  await page.route(/\/api\/sessions\/11369\/chunks\/\d+/, async (route) => {
    if (failed < 2) {
      failed++;
      return route.fulfill({ status: 503, headers: { "retry-after": "1" }, contentType: "application/json", body: JSON.stringify({ error: "Busy", code: "busy" }) });
    }
    return route.continue();
  });
  await page.goto("/session/11369");
  await loaded(page);
  expect(failed).toBe(2);
  await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0);
});

test("driver focus shows the selected driver's race so far", async ({ page }) => {
  // Lap 6 of the 2026 Spanish GP: #12 started second and has not stopped yet.
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  const panel = page.getByRole("region", { name: "Driver focus" });
  await expect(panel.getByText("Pick a driver on the map or in a timing table")).toBeVisible();
  await page.getByRole("table", { name: /Race order/ }).locator('[data-driver="12"]').first().click();
  await expect(panel.getByText("#12 ANT")).toBeVisible();
  await expect(panel.getByText("Started P2")).toBeVisible();
  await expect(panel.getByText("No stops yet.")).toBeVisible();
  // Clicking inside the panel keeps the driver selected.
  await panel.getByText("Places gained and lost", { exact: true }).click();
  await expect(panel.getByText("#12 ANT")).toBeVisible();
  const results = await new AxeBuilder({ page }).include("#driver-focus").analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);

  // Race pace: #12 against the car ahead, #1.
  await panel.getByRole("button", { name: "Race pace" }).click();
  await expect(panel.getByLabel("Compare with")).toHaveValue("1");
  await expect(panel.getByRole("table", { name: "ANT stints" })).toContainText("Mediums");
  const pace = await new AxeBuilder({ page }).include("#driver-focus").analyze();
  expect(pace.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);

  // Gaps: lap by lap at the line, as a table too.
  await panel.getByRole("button", { name: "Gaps" }).click();
  await panel.getByText("Gaps as a table").click();
  await expect(panel.getByRole("region", { name: "Gaps lap by lap" }).getByRole("row").nth(1)).toContainText("P");
  const gaps = await new AxeBuilder({ page }).include("#driver-focus").analyze();
  expect(gaps.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);

  // Lap comparison: #12's best lap so far against the fastest by anyone else. The fixtures only
  // record car data around two incidents, so the page says this lap has none.
  await panel.getByRole("button", { name: "Lap comparison" }).click();
  await expect(panel.getByLabel("ANT lap")).toBeVisible();
  await expect(panel.getByRole("table", { name: "Lap comparison by sector" })).toContainText("Sector 3");
  await expect(panel.getByText(/No car data was recorded for this lap/).first()).toBeVisible();
  const laps = await new AxeBuilder({ page }).include("#driver-focus").analyze();
  expect(laps.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);

  // Corners: the same two laps, so the same message.
  await panel.getByRole("button", { name: "Corners" }).click();
  await expect(panel.getByLabel("ANT lap")).toBeVisible();
  await expect(panel.getByText(/No car data was recorded for this lap/).first()).toBeVisible();
  const corners = await new AxeBuilder({ page }).include("#driver-focus").analyze();
  expect(corners.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
});

test("a chart can be read by tapping it on a phone, without selecting text", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "needs a touch screen");
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  const panel = page.getByRole("region", { name: "Driver focus" });
  await page.getByRole("table", { name: /Race order/ }).locator('[data-driver="12"]').first().click();
  await panel.getByRole("button", { name: "Race pace" }).click();

  const chart = panel.locator("[data-chart-frame]");
  await expect(chart).toHaveCSS("user-select", "none");
  const area = (await chart.locator("[data-chart-hit]").boundingBox())!;
  const centreX = area.x + area.width / 2;
  await page.touchscreen.tap(centreX, area.y + area.height / 2);

  // The point stays up after the finger lifts, and the tooltip sits over the line it describes
  // (the chart is wider than the screen, so its tooltip is placed against the chart, not the screen).
  const tooltip = chart.locator("[data-chart-tooltip]");
  await expect(tooltip).toBeVisible();
  const box = (await tooltip.boundingBox())!;
  const line = (await chart.locator("svg line[stroke-dasharray='3 3']").last().boundingBox())!;
  expect(Math.abs(box.x + box.width / 2 - line.x)).toBeLessThan(2);
  expect(await page.evaluate(() => String(getSelection()))).toBe("");

  // Touching anywhere else puts it away.
  await page.touchscreen.tap(4, 300);
  await expect(tooltip).toHaveCount(0);
});

test("sessions the app does not list are refused without a download, and crawlers are kept off the API", async ({ request }) => {
  for (const path of ["/api/sessions/1234567/meta", "/api/sessions/1234567/chunks/0", "/api/sessions/1234567/corners"]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(404);
    expect((await res.json()).code, path).toBe("unknown");
    expect(res.headers()["cache-control"], path).toContain("s-maxage=300");
  }
  // A listed session still opens.
  expect((await request.get("/api/sessions/11369/meta")).status()).toBe(200);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /api/");
});

test("the footer links to feedback and privacy; the privacy and not-found pages are accessible and fit the screen", async ({ page }) => {
  await page.goto("/?season=2026");
  await expect(page.getByRole("link", { name: "Report a problem" })).toHaveAttribute("href", /github\.com\/.+\/issues\/new/);
  await page.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy", level: 1 })).toBeVisible();
  for (const path of ["/privacy", "/no-such-page"]) {
    const res = await page.goto(path);
    if (path === "/no-such-page") {
      expect(res?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
      await expect(page.getByRole("link", { name: "← All sessions" })).toBeVisible();
    }
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((violation) => `${path} ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    expect(sw, path).toBeLessThanOrEqual(cw);
  }
});

test("the season page shows car pace for every team, has no detectable accessibility violations and fits the screen", async ({ page }) => {
  await page.goto("/?season=2026");
  await page.getByRole("link", { name: "2026 season analysis →" }).click();
  await expect(page).toHaveURL(/\/season\/2026$/);
  await expect(page.getByRole("heading", { name: "Car pace" })).toBeVisible();
  // The recorded fixtures hold two qualifying sessions (Madrid and São Paulo): eleven teams, ranked.
  await expect(page.getByRole("list", { name: /Typical gap to the fastest car/ }).getByRole("listitem")).toHaveCount(11);
  await expect(page.locator("[data-team-chart]")).toHaveCount(11);
  // Pointing at a round reads it out below the chart without changing any chart's height.
  const heights = () => page.locator("[data-team-chart]").evaluateAll((els) => els.map((element) => element.getBoundingClientRect().height));
  const before = await heights();
  await page.locator("[data-team-chart]").first().scrollIntoViewIfNeeded();
  const hit = await page.locator("[data-team-chart]").first().locator("rect[data-chart-hit]").boundingBox();
  await page.mouse.move(hit!.x + hit!.width * 0.9, hit!.y + hit!.height / 2);
  await expect(page.locator("[data-team-chart]").first().getByRole("status")).toContainText(/R2 · /);
  expect(await heights()).toEqual(before);
  // Pointing at one of the grey lines (another team) names that team.
  const onGreyLine = await page.locator("[data-team-chart]").first().locator("svg.map").evaluate((svg: SVGSVGElement) => {
    const middleOf = (line: SVGPolylineElement) => new DOMPoint((line.points.getItem(0).x + line.points.getItem(1).x) / 2, (line.points.getItem(0).y + line.points.getItem(1).y) / 2);
    const own = middleOf(svg.querySelector<SVGPolylineElement>("g[stroke='var(--text)'] polyline")!);
    // The grey line furthest from the team's own, so the pointer can't be nearer that.
    const grey = [...svg.querySelectorAll<SVGPolylineElement>("g[stroke='#3b4252'] polyline")].map(middleOf).sort((first, second) => Math.abs(second.y - own.y) - Math.abs(first.y - own.y))[0];
    const middle = grey.matrixTransform(svg.getScreenCTM()!);
    return { x: middle.x, y: middle.y };
  });
  await page.mouse.move(onGreyLine.x, onGreyLine.y);
  const firstTeam = await page.locator("[data-team-chart] [data-team-name]").first().innerText();
  const named = page.locator("[data-team-chart]").first().getByRole("status").locator("strong");
  await expect(named).toBeVisible();
  await expect(named).not.toHaveText(firstTeam);
  // Teams compared on one chart: the fastest three to start with, switched on and off by their buttons.
  const toggles = page.getByRole("group", { name: "Teams to compare" });
  const compareChart = page.getByRole("img", { name: /^Compare teams:/ });
  await expect(toggles.getByRole("button", { name: firstTeam })).toHaveAttribute("aria-pressed", "true");
  await toggles.getByRole("button", { name: firstTeam }).click();
  await expect(toggles.getByRole("button", { name: firstTeam })).toHaveAttribute("aria-pressed", "false");
  await expect(compareChart).not.toHaveAccessibleName(new RegExp(`for ${firstTeam}`));
  // Choosing never moves the chart: the line saying how many are shown is always there.
  const chartTop = async () => (await page.getByRole("region", { name: "Compare teams chart" }).boundingBox())!.y;
  const top = await chartTop();
  await toggles.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("Pick teams above to compare them.")).toBeVisible();
  expect(await chartTop()).toBe(top);
  await toggles.getByRole("button", { name: "Select all" }).click();
  await expect(toggles.locator("button[aria-pressed='false']")).toHaveCount(0);
  await expect(toggles.getByRole("button", { name: "Select all" })).toBeDisabled();
  await expect(page.getByText(/^(\d+) of \1 teams shown$/)).toBeVisible();
  expect(await chartTop()).toBe(top);
  await toggles.getByRole("button", { name: "Reset" }).click();
  await expect(toggles.getByRole("button", { name: firstTeam })).toHaveAttribute("aria-pressed", "true");
  // Driver pace below: the fastest four drivers compared to start with. (Two recorded rounds: too few to rank anyone.)
  await expect(page.getByRole("heading", { level: 2, name: "Driver pace" })).toBeVisible();
  const driverToggles = page.getByRole("group", { name: "Drivers to compare" });
  await expect(driverToggles.locator("button[aria-pressed='true']")).toHaveCount(4);
  await expect(page.getByText(/Not ranked, fewer than 3 qualifying times: .*Lando Norris \(2\)/)).toBeVisible();
  // Any team's chart opens near full size in a dialog, and closes with Escape or its button.
  const first = await page.locator("[data-team-chart] [data-team-name]").first().innerText();
  await page.getByRole("button", { name: `Show ${first} larger` }).click();
  const dialog = page.getByRole("dialog", { name: first });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img")).toBeVisible();
  const inDialog = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(inDialog.violations.map((violation) => `dialog ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: `Show ${first} larger` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByText("Gap to the fastest car by round, as a table").click();
  await expect(page.getByRole("region", { name: "Gap to the fastest car by round" }).getByRole("row")).toHaveCount(12);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
  // A year outside 2023 to now: the not-found page (sent after the page has started streaming, so with status 200).
  await page.goto("/season/1999");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("the season page's tabs show one analysis at a time, each with its own address, and keep it across years", async ({ page }) => {
  await page.goto("/season/2026");
  const tabs = page.getByRole("navigation", { name: "Season analysis" });
  await expect(tabs.getByRole("link", { name: "Pace", exact: true })).toHaveAttribute("aria-current", "page");
  const views: [string, RegExp, string][] = [
    ["Teammates", /view=teammates$/, "Teammate head-to-head"],
    ["Racecraft", /view=racecraft$/, "Racecraft"],
    ["Qualifying vs race", /view=qualifying$/, "Qualifying against the race"],
    ["Tyres", /view=tyres$/, "Tyres"],
    ["Tyre wear", /view=wear$/, "Tyre wear"],
    ["Undercuts", /view=undercuts$/, "Undercuts and overcuts"],
    ["Pit stops", /view=pits$/, "Pit stops"],
    ["Stewards", /view=stewards$/, "Stewards' record"],
    ["Pace", /\/season\/2026$/, "Car pace"],
  ];
  // Pace has two sections, car pace then driver pace; every other tab has one.
  const sections = (tab: string) => (tab === "Pace" ? 2 : 1);
  for (const [tab, address, heading] of views) {
    await tabs.getByRole("link", { name: tab }).click();
    await expect(page).toHaveURL(address);
    await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(sections(tab)); // one analysis at a time
    await expect(tabs.getByRole("link", { name: tab })).toHaveAttribute("aria-current", "page");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((violation) => `${tab} ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  }
  // Another year keeps the view.
  await tabs.getByRole("link", { name: "Racecraft" }).click();
  await page.getByRole("navigation", { name: "Season" }).getByRole("link", { name: "2025" }).click();
  await expect(page).toHaveURL(/\/season\/2025\?view=racecraft$/);
  // An unknown view shows car pace.
  await page.goto("/season/2026?view=nonsense");
  await expect(page.getByRole("heading", { level: 2, name: "Car pace" })).toBeVisible();
});

test("pages link to each other: the homepage to drivers and races, a replayed race to the race in detail, a driver's rounds to the races", async ({ page }) => {
  // The last race's podium, and a calendar card's winner, open the driver's season; the card links to the race in detail.
  // (The recorded season has no championship standings; their links were checked against the real season.)
  await page.goto("/?season=2026");
  await page.getByRole("link", { name: "Norris" }).first().click();
  await expect(page).toHaveURL(/\/season\/2026\/driver\/1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lando Norris" })).toBeVisible();
  await page.goto("/?season=2026");
  await page.getByRole("link", { name: "Antonelli" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/driver\/12$/);
  await page.goto("/?season=2026");
  await page.getByRole("link", { name: "The race in detail →" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/race\/2$/);
  await expect(page.getByRole("heading", { level: 1, name: "Interlagos · round 2" })).toBeVisible();
  // Each calendar card with a replayable race has a second button for its stats.
  await page.goto("/?season=2026");
  await page.getByRole("link", { name: "Race stats: Spanish Grand Prix" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/race\/1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Madring · round 1" })).toBeVisible();
  // A replayed grand prix links to the race in detail; qualifying doesn't.
  await page.goto("/session/11412");
  await page.getByRole("link", { name: "The race in detail →" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/race\/2$/);
  await expect(page.getByRole("heading", { level: 1, name: "Interlagos · round 2" })).toBeVisible();
  await page.goto("/session/11408");
  await expect(page.getByRole("heading", { name: "São Paulo Grand Prix" })).toBeVisible();
  await expect(page.getByRole("link", { name: "The race in detail →" })).toHaveCount(0);
  // A driver's round opens that race's places.
  await page.goto("/season/2026/driver/1");
  await page.getByRole("link", { name: "R1 Madring" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/race\/1\?view=places$/);
  await expect(page.getByRole("heading", { level: 2, name: "Places" })).toBeVisible();
});

test("a race in detail, reached from the Tyres tab", async ({ page }) => {
  await page.goto("/season/2026?view=tyres");
  // Madrid 2026: Antonelli won on mediums then hards.
  const madrid = page.getByRole("row", { name: /R1 Madring/ });
  await expect(madrid).toContainText("ANT · M–H");
  await madrid.getByRole("link", { name: "R1 Madring" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/race\/1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Madring · round 1" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Tyre strategy of every driver in the Madring race/ })).toBeVisible();
  await page.getByText("Every stint as a table").click();
  await expect(page.getByRole("row", { name: /^NOR/ })).toContainText("Mediums 1–15 · Hards 16–57");
  let results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `race strategy ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  // The other views of the race, each with its own address.
  const tabs = page.getByRole("navigation", { name: "Race analysis" });
  const views: [string, RegExp, string][] = [
    ["Tyre wear", /race\/1\?view=wear$/, "Tyre wear"],
    ["Pit stops", /race\/1\?view=pits$/, "Pit stops"],
    ["Undercuts", /race\/1\?view=undercuts$/, "Undercuts and overcuts"],
    ["Places", /race\/1\?view=places$/, "Places"],
    ["Stewards", /race\/1\?view=stewards$/, "Stewards"],
  ];
  for (const [tab, address, heading] of views) {
    await tabs.getByRole("link", { name: tab }).click();
    await expect(page).toHaveURL(address);
    await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
    results = await new AxeBuilder({ page }).analyze();
    expect(results.violations.map((violation) => `race ${tab} ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  }
  // Undercuts: Piastri's on Lawson, which didn't work.
  await tabs.getByRole("link", { name: "Undercuts" }).click();
  await expect(page.getByRole("row", { name: /^PIA L42/ })).toContainText("Undercut, by PIA");
  // Places: Norris from pole to third.
  await tabs.getByRole("link", { name: "Places" }).click();
  const norris = page.getByRole("row", { name: /^NOR/ });
  await expect(norris).toContainText("P1");
  await expect(norris).toContainText("P3");
  // A driver's code opens their season.
  await norris.getByRole("link", { name: "NOR" }).click();
  await expect(page).toHaveURL(/\/season\/2026\/driver\/1$/);
  await page.goBack();
  // The replay of the race.
  await expect(page.getByRole("link", { name: "Watch the replay →" })).toHaveAttribute("href", "/session/11369");
  await page.getByRole("link", { name: "← 2026 season" }).click();
  await expect(page).toHaveURL(/\/season\/2026\?view=tyres$/);
  // A round without a stored race: not found.
  await page.goto("/season/2026/race/99");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("the season tabs chart their figures round by round, drivers switched on and off", async ({ page }) => {
  // Places: finish, grid or qualifying (the race first), keeping the drivers chosen across the switch.
  await page.goto("/season/2026?view=qualifying");
  const measure = page.getByRole("group", { name: "Places round by round: measure" });
  const drivers = page.getByRole("group", { name: "Places round by round: drivers" });
  await expect(page.getByRole("img", { name: /^Places round by round: finishing place, round by round/ })).toBeVisible();
  await drivers.getByRole("button", { name: "Select all" }).click();
  await measure.getByRole("button", { name: "Qualifying" }).click();
  await expect(measure.getByRole("button", { name: "Qualifying" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("img", { name: /^Places round by round: qualifying place/ })).toBeVisible();
  await expect(drivers.locator("button[aria-pressed='false']")).toHaveCount(0);
  // Running totals on racecraft and the stewards' record, reached by the tabs: each its own chart,
  // not the last tab's measure and drivers carried over.
  const tabs = page.getByRole("navigation", { name: "Season analysis" });
  await tabs.getByRole("link", { name: "Racecraft" }).click();
  await expect(page.getByRole("img", { name: /^Net passes through the season: passes on track made minus lost/ })).toBeVisible();
  await expect(page.getByRole("group", { name: "Net passes through the season: drivers" }).locator("button[aria-pressed='true']")).toHaveCount(4);
  await tabs.getByRole("link", { name: "Stewards" }).click();
  await expect(page.getByRole("img", { name: /^Penalties through the season: penalties/ })).toBeVisible();
  await tabs.getByRole("link", { name: "Qualifying vs race" }).click();
  await expect(page.getByRole("img", { name: /^Places round by round: finishing place/ })).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
});

test("a driver's and a team's season pages, reached from the season tables", async ({ page }) => {
  await page.goto("/season/2026?view=racecraft");
  await page.getByRole("link", { name: "NOR", exact: true }).click();
  await expect(page).toHaveURL(/\/season\/2026\/driver\/1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lando Norris" })).toBeVisible();
  // Madrid: pole, first on the grid, third at the flag.
  const madrid = page.getByRole("region", { name: "NOR, round by round" }).getByRole("row", { name: /R1 Madring/ });
  await expect(madrid).toContainText("P1");
  await expect(madrid).toContainText("P3");
  await expect(page.getByRole("heading", { level: 3, name: "McLaren: NOR and PIA" })).toBeVisible();
  // Their qualifying pace over the field's, their teammate dashed.
  await expect(page.getByRole("heading", { level: 2, name: "Qualifying pace" })).toBeVisible();
  await expect(page.getByText("their teammate, Oscar Piastri, dashed")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Lando Norris: gap to the fastest car/ })).toBeVisible();
  let results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `driver ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  // The team, from the driver's page.
  await page.getByRole("link", { name: "McLaren", exact: true }).click();
  await expect(page).toHaveURL(/\/season\/2026\/team\/mclaren$/);
  await expect(page.getByRole("heading", { level: 1, name: "McLaren" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Oscar Piastri/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /^McLaren: gap to the fastest car/ })).toBeVisible();
  results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `team ${violation.id}: ${violation.nodes.length}`)).toEqual([]);
  // Back to the analysis.
  await page.getByRole("link", { name: "← 2026 season analysis" }).click();
  await expect(page).toHaveURL(/\/season\/2026$/);
  // A driver or team that didn't take part: not found.
  await page.goto("/season/2026/driver/999");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.goto("/season/2026/team/no-such-team");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});


test("a race puts the positions first, and charts how they changed below everything else", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z"); // lap 6
  await loaded(page);
  const top = async (name: string) => (await page.getByRole("heading", { name, level: 2 }).boundingBox())!.y;
  // The race order comes before the track map, and driver focus after both.
  expect(await top("Race · splits")).toBeLessThan(await top("Track map"));
  // ...and the weekend's qualifying, where it is shown beside the race, comes after the race order.
  // On screen, the race panel is above the qualifying one, or level with it and to its left (side by side on a wide screen).
  const qualifying = page.getByRole("heading", { name: /^Qualifying · sector times/, level: 2 });
  await expect(qualifying).toHaveCount(1);
  const raceBox = (await page.getByRole("heading", { name: "Race · splits", level: 2 }).boundingBox())!;
  const qualifyingBox = (await qualifying.boundingBox())!;
  expect(raceBox.y < qualifyingBox.y - 1 || (Math.abs(raceBox.y - qualifyingBox.y) <= 1 && raceBox.x < qualifyingBox.x)).toBe(true);
  expect(await top("Track map")).toBeLessThan(await top("Driver focus"));

  // The positions chart is the last panel, and has only drawn the completed laps (the leader is starting lap 6).
  const chart = page.getByRole("img", { name: /^Race positions of \d+ drivers lap by lap, from the grid to lap 5\./ });
  await expect(chart).toBeVisible();
  expect(await top("Race positions · lap by lap")).toBeGreaterThan(await top("Driver focus"));
  const table = page.getByRole("region", { name: "Race positions by lap" });
  await page.getByText("Race positions as a table").click();
  await expect(table.getByRole("row")).toHaveCount(1 + 6); // the header, the grid and laps 1 to 5
  await expect(table.getByRole("row", { name: /^Grid / })).toBeVisible();

  // Reading a lap: the order at the end of it.
  const area = (await page.locator('[data-chart-frame] rect[fill="transparent"]').last().boundingBox())!;
  await page.mouse.move(area.x + area.width * 0.4, area.y + area.height / 2);
  await expect(page.getByRole("status").filter({ hasText: /End of lap \d+|Grid/ })).toBeVisible();
});

test("the positions chart does not show laps that have not happened yet", async ({ page }) => {
  await page.goto("/session/11369?t=2026-09-13T13:12:27Z");
  await loaded(page);
  // A jump lands as the leader starts the lap: the lap before it is the last one drawn (give or take the line-crossing a moment either side).
  await page.getByLabel("Jump to").selectOption({ label: "Lap 40" });
  await expect(page.getByRole("img", { name: /from the grid to lap 3[89]\./ })).toBeVisible();
  await page.getByLabel("Jump to").selectOption({ label: "Lap 2" });
  await expect(page.getByRole("img", { name: /from the grid to lap [01]\./ })).toBeVisible();
});
