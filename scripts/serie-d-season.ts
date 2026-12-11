/**
 * Smoke season of the Brazilian Série D (groups + two-legged knockout, `brazil_serie_d`).
 *
 * Creates a career the way the new-game wizard does (createSave + applyBroadcasting + applyRandomStartKit, same as
 * bench-advance-day / season-rollover-smoke) with the first Série D club, advances day by day with `runBufferedDay`
 * (the unit of work of POST /api/advance-day) until the Brazil rollover, and checks:
 *   - no group or knockout fixture left unplayed in the past (every day), every group round played by the groups' end;
 *   - 64 qualifiers seeded;
 *   - each knockout stage drawn the day the previous stage's leg 2 (or the last group round) ended;
 *   - every leg 2 with an aggregate; one champion;
 *   - at the rollover: the 4 semifinalists in `brazil_serie_c`, 4 former Série C clubs in `brazil_serie_d`,
 *     Série C 20 clubs, Série D 96; the new Série D meta has fresh groups (new year, 16 × 6, rounds 11–22 empty).
 * And the Brazilian calendar (12.62), every day:
 *   - every fixture of the four séries, the Copa do Brasil and the Supercopa inside its competition's window;
 *   - no Série A fixture on a Saturday or Sunday up to 03-07 (midweek-only rounds, `midweekUntil`);
 *   - no club with two games on the same day across the Brazilian competitions, the continental cups and the ICC
 *     (fixtures dated before today, so a clash the rescheduler still fixes does not count);
 *   - the Copa do Brasil reaches 128 clubs and crowns a champion (the run goes on past the rollover until the
 *     12-05 final is decided, at most 20 days), the Supercopa do Brasil is played (champion set).
 * And the estaduais (12.63):
 *   - one `est_<uf>` of the start year for every state with at least SEMIFINALISTS clubs in the Brazil leagues and the
 *     pool (`estadualParticipants`), none for the others; their games enter the same-day clash scan;
 *   - each one crowns a champion by 03-07;
 *   - at the Brazil rollover: 32 Série D clubs down to the pool (2 per group of the closed season), 32 pool clubs up;
 *   - next year's estaduais created after the rollover, inside the creation window (`estaduaisCreationYear`, before
 *     their first date); the run goes on until they exist (at most 20 days).
 * The save is deleted at the end (also on failure). Exit code 1 on any FAIL.
 *
 * Works with or without a start kit (the kit only covers the Aug→Feb pre-simulation; the Série D starts in Feb).
 *
 * Run:  bun scripts/serie-d-season.ts [--until YYYY-MM-DD]
 *   --until  stop after advancing to this date (debugging); end-of-season checks are skipped.
 */
import { fileURLToPath } from "node:url";

// Windows-safe default for the runtime dir; must be set before backend modules load.
process.env.RUNTIME_DATA_DIR ||= fileURLToPath(new URL("../src/Data", import.meta.url));

const args = process.argv.slice(2);
const argValue = (name: string): string | undefined => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const UNTIL = argValue("--until");
if (UNTIL && !/^\d{4}-\d{2}-\d{2}$/.test(UNTIL)) throw new Error(`--until must be YYYY-MM-DD, got ${UNTIL}`);

const LEAGUE_D = "brazil_serie_d";
const LEAGUE_C = "brazil_serie_c";
const MAX_DAYS = 500;
const CUP = "cup_brazil";
const SUPERCUP = "cup_super_brazil";
const BRAZIL_LEAGUES = ["brazil_serie_a", "brazil_serie_b", "brazil_serie_c", LEAGUE_D];
/** Days the run may go on after the Brazil rollover, waiting for the Copa do Brasil final (12-05). */
const AFTER_ROLLOVER_MAX = 20;
const GROUP_ROUNDS = 10;
const TOTAL_ROUNDS = 22;

const { SaveService, saveService } = await import("@/backend/SaveService");
const { FileSystemDAL } = await import("@/backend/dal/FileSystemDAL");
const { runBufferedDay } = await import("@/backend/advanceDay");
const { applyRandomStartKit } = await import("@/backend/startKits");
const { applyBroadcasting } = await import("@/backend/FinancialService");
const { RUNTIME_DATA_DIR } = await import("@/backend/runtimeDir");
const { ESTADUAIS } = await import("@/Domain/estaduais/config");
const { estadualSlugOf } = await import("@/Domain/estaduais/ids");
const { STATE_NAMES } = await import("@/Domain/estaduais/names");
const { clubStateOf } = await import("@/Domain/world/clubStates");
const { estaduaisCreationWindow } = await import("@/Domain/estaduais/creation");
const POOL = ESTADUAIS.POOL_SLUG;
const UFS = Object.keys(STATE_NAMES).sort();
const EST_SLUGS = UFS.map((uf) => estadualSlugOf(uf));
/** Competitions where a Brazilian club may play on the same day: the double-booking scan. */
const CLASH_SLUGS = [...BRAZIL_LEAGUES, CUP, SUPERCUP, "lib", "sud", "icc", ...EST_SLUGS];
type Fixture = import("@/types/calendarTypes").Fixture;

type LeagueEntry = { slug: string; name: string; standings: Array<{ squadId: string; name?: string; colors?: [string, string] }> };
const leagueData = (await Bun.file(`${RUNTIME_DATA_DIR}/leagueData.json`).json()) as LeagueEntry[];
const databases = (await Bun.file(`${RUNTIME_DATA_DIR}/databases.json`).json()) as Array<{
  id: string; name: string; version: string; startDate: string;
}>;

const failures: string[] = [];
function check(ok: boolean, label: string): void {
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}`);
  if (!ok) failures.push(label);
}

/** Fresh service per read: nothing cached across days. */
const plain = () => new SaveService(new FileSystemDAL());

async function createSave(): Promise<string> {
  const lg = leagueData.find((l) => l.slug === LEAGUE_D);
  const club = lg?.standings[0];
  if (!lg || !club) throw new Error(`${LEAGUE_D} not found in leagueData`);
  const db = databases[0]!;
  const meta = await saveService.createSave({
    leagueSlug: lg.slug,
    leagueName: lg.name,
    clubId: club.squadId,
    clubName: club.name ?? club.squadId,
    clubColors: club.colors ?? ["#888888", "#ffffff"],
    database: { id: db.id, name: db.name, version: db.version, startDate: db.startDate },
    manager: { name: "Serie D Smoke", nationalityIso: "br", backgroundId: "former-player" },
    sackingEnabled: false,
  });
  await applyBroadcasting(meta.id, meta, meta.leagueSlug, meta.clubId, meta.seatId);
  const kit = await applyRandomStartKit(meta.id);
  console.log(`Save ${meta.id} — ${club.name} (${lg.name}), start ${meta.currentDate}, kit: ${kit.applied ? kit.kit : kit.reason}\n`);
  return meta.id;
}

async function rounds(saveId: string, slug: string): Promise<Map<number, Fixture[]>> {
  const svc = plain();
  const out = new Map<number, Fixture[]>();
  for (let r = 1; r <= TOTAL_ROUNDS; r++) out.set(r, (await svc.getRound(saveId, slug, r))?.fixtures ?? []);
  return out;
}

async function membership(saveId: string): Promise<{ c: Set<string>; d: Set<string>; pool: Set<string> }> {
  const index = await plain().getSquadIndex(saveId);
  return {
    c: new Set(index.inLeague(LEAGUE_C).map((t) => t.squadId)),
    d: new Set(index.inLeague(LEAGUE_D).map((t) => t.squadId)),
    pool: new Set(index.inLeague(POOL).map((t) => t.squadId)),
  };
}

/**
 * States that must have an estadual: the code's rule (`estadualParticipants`) caps each state at MAX_CLUBS and skips a
 * state with fewer than SEMIFINALISTS clubs, so the set is every state with that many Brazil clubs (Séries A–D + pool).
 */
async function expectedEstaduais(saveId: string): Promise<Set<string>> {
  const index = await plain().getSquadIndex(saveId);
  const perState = new Map<string, number>();
  for (const slug of [...BRAZIL_LEAGUES, POOL]) {
    for (const t of index.inLeague(slug)) {
      const uf = clubStateOf(t.squadId);
      if (uf) perState.set(uf, (perState.get(uf) ?? 0) + 1);
    }
  }
  return new Set([...perState].filter(([, n]) => n >= ESTADUAIS.SEMIFINALISTS).map(([uf]) => uf));
}

/** UFs whose `est_<uf>` meta is a state championship of `year`. */
async function estaduaisOfYear(saveId: string, year: number): Promise<Set<string>> {
  const out = new Set<string>();
  for (const uf of UFS) {
    const m = await plain().getLeagueMeta(saveId, estadualSlugOf(uf));
    if (m?.kind === "state" && m.state && m.year === year) out.add(uf);
  }
  return out;
}

const setDiff = (a: Set<string>, b: Set<string>) => [...a].filter((x) => !b.has(x));

const lastDate = (fx: readonly Fixture[]) => fx.reduce((m, f) => (f.date > m ? f.date : m), "");

/** Every fixture of a competition (all its rounds), with its meta; null without a meta. */
async function competition(saveId: string, slug: string): Promise<{ meta: import("@/types/calendarTypes").LeagueSeasonMeta; fixtures: Fixture[] } | null> {
  const svc = plain();
  const meta = await svc.getLeagueMeta(saveId, slug);
  if (!meta) return null;
  const fixtures: Fixture[] = [];
  for (let r = 1; r <= meta.totalRounds; r++) fixtures.push(...((await svc.getRound(saveId, slug, r))?.fixtures ?? []));
  return { meta, fixtures };
}

const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

/** Calendar checks of one day (accumulated across the run). */
const outOfWindow = new Set<string>();
const weekendEarlyA = new Set<string>();
const clashes = new Set<string>();
const windowsSeen = new Map<string, string>();
async function scanBrazil(saveId: string, today: string): Promise<void> {
  const byDayClub = new Map<string, string>();
  for (const slug of CLASH_SLUGS) {
    const c = await competition(saveId, slug);
    if (!c) continue;
    const { meta, fixtures } = c;
    if (slug !== "lib" && slug !== "sud" && slug !== "icc" && !slug.startsWith("est_")) {
      windowsSeen.set(`${slug} ${meta.year}`, `${meta.start}..${meta.end}`);
      for (const f of fixtures) {
        if (f.date < meta.start || f.date > meta.end) outOfWindow.add(`${slug} ${meta.year} r${f.round} ${f.date} ${f.home}-${f.away} (window ${meta.start}..${meta.end})`);
      }
    }
    if (slug === "brazil_serie_a") {
      const cutoff = `${meta.year}-03-07`;
      for (const f of fixtures) {
        const wd = weekday(f.date);
        if (f.date <= cutoff && (wd === 0 || wd === 6)) weekendEarlyA.add(`r${f.round} ${f.date} ${f.home}-${f.away}`);
      }
    }
    for (const f of fixtures) {
      if (f.date >= today) continue;
      for (const club of [f.home, f.away]) {
        const key = `${f.date} ${club}`;
        const prev = byDayClub.get(key);
        const here = `${slug} r${f.round}`;
        if (prev && prev !== here) clashes.add(`${key}: ${prev} + ${here}`);
        else byDayClub.set(key, here);
      }
    }
  }
}

let saveId = "";
try {
  saveId = await createSave();
  const startMeta = await plain().getMeta(saveId);
  const startYear = startMeta?.activeLeagues?.find((l) => l.leagueSlug === LEAGUE_D)?.year;
  const dMeta0 = await plain().getLeagueMeta(saveId, LEAGUE_D);
  check(!!dMeta0?.groupsKnockout, `${LEAGUE_D} meta with groupsKnockout at start`);
  check(startYear !== undefined, `${LEAGUE_D} in activeLeagues (year ${startYear})`);
  if (!dMeta0?.groupsKnockout || startYear === undefined) throw new Error("no Série D to follow");
  const before = await membership(saveId);
  console.log(`Start: Série C ${before.c.size} clubs, Série D ${before.d.size} clubs, year ${startYear}\n`);

  // Calendar of the four séries and the Brazilian cups at the start of the career.
  const expectedWindows: Record<string, [string, string]> = {
    brazil_serie_a: ["01-27", "12-01"], brazil_serie_b: ["03-20", "11-27"],
    brazil_serie_c: ["04-04", "10-31"], brazil_serie_d: ["04-04", "09-12"],
  };
  for (const [slug, [from, to]] of Object.entries(expectedWindows)) {
    const m = await plain().getLeagueMeta(saveId, slug);
    check(!!m && m.start.slice(5) === from && m.end.slice(5) === to,
      `${slug} season ${m?.start}..${m?.end} (CBF ${from}..${to})`);
  }
  check(startMeta!.currentDate === `${startYear}-01-06`, `career starts on 06/01 (${startMeta!.currentDate})`);
  const cup0 = await plain().getLeagueMeta(saveId, CUP);
  check(cup0?.cup?.format === "brazil", `${CUP} in the CBF format (${cup0?.cup?.format})`);
  const cupYear = cup0?.year ?? startYear;
  const cupEntrants = new Set<string>([
    ...(cup0?.cup?.stages[0]?.entrants ?? []),
    ...Object.values(cup0?.cup?.entries ?? {}).flat(),
  ]);
  check(cupEntrants.size === 128, `${CUP} ${cupYear}: 128 clubs (${cupEntrants.size}: phase 1 ${cup0?.cup?.stages[0]?.entrants.length}, entries ${Object.entries(cup0?.cup?.entries ?? {}).map(([r, ids]) => `${r}:${ids.length}`).join(" ")})`);
  check(cup0?.start === `${cupYear}-01-06` && cup0?.end === `${cupYear}-12-05`, `${CUP} ${cup0?.start}..${cup0?.end}`);
  const super0 = await plain().getLeagueMeta(saveId, SUPERCUP);
  check(!!super0 && super0.start === `${startYear}-01-24`, `${SUPERCUP} ${super0?.year} on ${super0?.start}`);
  const supercupYear = super0?.year ?? startYear;
  // Estaduais of the start year: one per state with enough clubs, created with the career.
  const expectedEst = await expectedEstaduais(saveId);
  const estStart = await estaduaisOfYear(saveId, startYear);
  const estMissing = setDiff(expectedEst, estStart);
  const estExtra = setDiff(estStart, expectedEst);
  check(expectedEst.size > 0 && estMissing.length === 0 && estExtra.length === 0,
    `estaduais ${startYear}: ${estStart.size} created, ${expectedEst.size} expected (states with ≥ ${ESTADUAIS.SEMIFINALISTS} clubs)${estMissing.length ? `; missing ${estMissing.join(",")}` : ""}${estExtra.length ? `; extra ${estExtra.join(",")}` : ""}`);
  const estChampionDay = new Map<string, string>();
  const trackEstaduais = async (date: string) => {
    for (const uf of estStart) {
      if (estChampionDay.has(uf)) continue;
      const m = await plain().getLeagueMeta(saveId, estadualSlugOf(uf));
      if (m?.year === startYear && m.state?.championId) estChampionDay.set(uf, date);
    }
  };
  const nextEstYear = startYear + 1;
  let nextEstCreatedOn = "";
  let nextEst = new Set<string>();
  let expectedNextEst = new Set<string>();
  const cupClubsSeen = new Set<string>();
  let cupChampion: string | null = null;
  let supercupChampion: string | null = null;
  let cupFinalDay = "";
  const trackCups = async (date: string) => {
    const cm = await competition(saveId, CUP);
    if (cm && cm.meta.year === cupYear) {
      for (const f of cm.fixtures) { cupClubsSeen.add(f.home); cupClubsSeen.add(f.away); }
      if (cm.meta.cup?.championId && !cupChampion) { cupChampion = cm.meta.cup.championId; cupFinalDay = date; }
    } else if (cm && cm.meta.year > cupYear && !cupChampion) {
      // Regenerated on the final's day: the champion is in the archive.
      const arch = await plain().readLeagueSeasonArchive(saveId, CUP, cupYear);
      cupChampion = arch?.titles[0]?.clubId ?? null;
      cupFinalDay = date;
    }
    const sm = await plain().getLeagueMeta(saveId, SUPERCUP);
    if (sm && sm.year === supercupYear && sm.cup?.championId) supercupChampion = sm.cup.championId;
    else if (sm && sm.year > supercupYear && !supercupChampion) {
      const arch = await plain().readLeagueSeasonArchive(saveId, SUPERCUP, supercupYear);
      supercupChampion = arch?.titles[0]?.clubId ?? null;
    }
  };
  await scanBrazil(saveId, startMeta!.currentDate!);

  let lastGk = structuredClone(dMeta0);
  const pastUnplayed = new Set<string>();
  const drawDays: { stage: string; on: string; expected: string }[] = [];
  let rolledOver = false;
  let groupsUnplayed: number | null = null;
  const aggregates = new Map<string, { withAgg: number; total: number }>();
  let days = 0;
  let afterRollover = 0;
  let rolloverDate = "";
  let rolloverState: {
    after: { c: Set<string>; d: Set<string>; pool: Set<string> };
    fresh: import("@/types/calendarTypes").LeagueSeasonMeta | null;
    newRounds: Map<number, Fixture[]>;
  } | null = null;
  const t0 = performance.now();

  for (let i = 0; i < MAX_DAYS; i++) {
    const metaBefore = await plain().getMeta(saveId);
    const date = metaBefore!.currentDate!;
    if (UNTIL && date >= UNTIL) break;
    const prevRounds = await rounds(saveId, LEAGUE_D);

    const out = await runBufferedDay(saveId);
    if (!out.ok) {
      check(false, `runBufferedDay ${date}: ${out.status} ${out.error}`);
      break;
    }
    days++;

    const metaAfter = await plain().getMeta(saveId);
    const today = metaAfter!.currentDate!;
    await scanBrazil(saveId, today);
    await trackCups(date);
    if (date <= `${startYear}-03-31`) await trackEstaduais(date);
    if (rolledOver) {
      // After the rollover: only the cups and the next estaduais, until the Copa do Brasil final is decided and the
      // next year's estaduais exist.
      afterRollover++;
      if (!nextEstCreatedOn) {
        nextEst = await estaduaisOfYear(saveId, nextEstYear);
        if (nextEst.size > 0) nextEstCreatedOn = date;
      }
      if ((cupChampion && nextEstCreatedOn) || afterRollover >= AFTER_ROLLOVER_MAX) break;
      continue;
    }
    const yearNow = metaAfter!.activeLeagues?.find((l) => l.leagueSlug === LEAGUE_D)?.year;
    if (yearNow !== undefined && yearNow !== startYear) {
      rolledOver = true;
      rolloverDate = date;
      console.log(`Rollover on ${date} (Série D year ${startYear} → ${yearNow})\n`);
      rolloverState = { after: await membership(saveId), fresh: await plain().getLeagueMeta(saveId, LEAGUE_D), newRounds: await rounds(saveId, LEAGUE_D) };
      expectedNextEst = await expectedEstaduais(saveId);
      nextEst = await estaduaisOfYear(saveId, nextEstYear);
      if (nextEst.size > 0) nextEstCreatedOn = date;
      if (UNTIL || (cupChampion && nextEstCreatedOn)) break;
      continue;
    }

    const dMeta = await plain().getLeagueMeta(saveId, LEAGUE_D);
    const gk = dMeta?.groupsKnockout;
    if (!dMeta || !gk) { check(false, `${date}: Série D meta lost`); break; }
    const nowRounds = await rounds(saveId, LEAGUE_D);

    // No fixture unplayed in the past (the day just played included).
    for (const [r, fx] of nowRounds) {
      for (const f of fx) if (!f.played && f.date < today) pastUnplayed.add(`round ${r} ${f.date} ${f.home}-${f.away}`);
    }

    // Stages drawn today: the previous stage's leg 2 (or the last group round) must have ended today.
    lastGk.groupsKnockout!.stages.forEach((s, si) => {
      if (s.drawn || !gk.stages[si]?.drawn) return;
      const prevFx = si === 0
        ? gk.groupRounds.flatMap((r) => prevRounds.get(r) ?? [])
        : prevRounds.get(gk.stages[si - 1]!.rounds[1]) ?? [];
      drawDays.push({ stage: s.name, on: date, expected: lastDate(prevFx) });
    });
    // Groups all played once the round of 64 is drawn; leg 2 carries the aggregate once leg 1 is played
    // (checked during the season: the old rounds are replaced at the rollover).
    if (gk.stages[0]!.drawn && groupsUnplayed === null) {
      groupsUnplayed = gk.groupRounds.flatMap((n) => nowRounds.get(n) ?? []).filter((f) => !f.played).length;
    }
    for (const s of gk.stages) {
      if (!s.drawn || aggregates.has(s.name)) continue;
      const leg1 = nowRounds.get(s.rounds[0]) ?? [];
      if (leg1.length === 0 || !leg1.every((f) => f.played)) continue;
      const leg2 = nowRounds.get(s.rounds[1]) ?? [];
      aggregates.set(s.name, { withAgg: leg2.filter((f) => !!f.aggregate).length, total: leg2.length });
    }
    lastGk = structuredClone(dMeta);
    if (days % 30 === 0) console.log(`  ${date} … ${days} days, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  }

  console.log(`\nAdvanced ${days} days in ${((performance.now() - t0) / 1000).toFixed(0)} s\n`);

  check(pastUnplayed.size === 0, `no Série D fixture unplayed in the past (${pastUnplayed.size})${pastUnplayed.size ? `: ${[...pastUnplayed].slice(0, 5).join("; ")}` : ""}`);
  if (groupsUnplayed !== null) check(groupsUnplayed === 0, `every group round played by the groups' end (${groupsUnplayed} unplayed)`);
  for (const [stage, a] of aggregates) check(a.total > 0 && a.withAgg === a.total, `${stage} leg 2 with aggregate (${a.withAgg}/${a.total})`);
  for (const d of drawDays) check(d.on === d.expected, `${d.stage} drawn on ${d.on} (previous leg ended ${d.expected})`);

  console.log(`\nCompetition windows seen: ${[...windowsSeen].map(([k, v]) => `${k} ${v}`).join("; ")}`);
  check(outOfWindow.size === 0, `every Brazilian fixture inside its competition's window (${outOfWindow.size})${outOfWindow.size ? `: ${[...outOfWindow].slice(0, 5).join("; ")}` : ""}`);
  check(weekendEarlyA.size === 0, `no Série A fixture on a weekend up to 03-07 (${weekendEarlyA.size})${weekendEarlyA.size ? `: ${[...weekendEarlyA].slice(0, 5).join("; ")}` : ""}`);
  check(clashes.size === 0, `no club with two games on the same day (${clashes.size})${clashes.size ? `: ${[...clashes].slice(0, 5).join("; ")}` : ""}`);
  if (!UNTIL || UNTIL > `${supercupYear}-01-25`) check(!!supercupChampion, `${SUPERCUP} ${supercupYear} played (champion ${supercupChampion})`);
  if (!UNTIL || UNTIL > `${startYear}-03-08`) {
    const noChamp = [...estStart].filter((uf) => !estChampionDay.has(uf));
    const late = [...estChampionDay].filter(([, d]) => d > `${startYear}-${ESTADUAIS.END_MMDD}`);
    const lastChamp = [...estChampionDay.values()].sort().at(-1) ?? "";
    check(estStart.size > 0 && noChamp.length === 0 && late.length === 0,
      `every estadual ${startYear} crowned a champion by ${ESTADUAIS.END_MMDD} (${estChampionDay.size}/${estStart.size}, last ${lastChamp})${noChamp.length ? `; none: ${noChamp.join(",")}` : ""}${late.length ? `; late: ${late.map(([u, d]) => `${u} ${d}`).join(",")}` : ""}`);
  }
  if (!UNTIL) {
    check(cupClubsSeen.size === 128, `${CUP} ${cupYear}: 128 distinct clubs in its fixtures (${cupClubsSeen.size})`);
    check(!!cupChampion, `${CUP} ${cupYear} champion (${cupChampion}${cupFinalDay ? `, decided ${cupFinalDay}` : ""}; rollover ${rolloverDate})`);
  }

  if (UNTIL && !rolledOver) {
    console.log(`\nStopped at --until ${UNTIL}: end-of-season checks skipped.`);
  } else {
    check(rolledOver, "Brazil rollover reached");
    // The season just closed, as it stood the day before the rollover.
    const gk = lastGk.groupsKnockout!;
    check(Object.keys(gk.seeds).length === 64, `64 qualifiers seeded (${Object.keys(gk.seeds).length})`);
    check(gk.stages.every((s) => s.drawn), `every knockout stage drawn (${gk.stages.filter((s) => s.drawn).length}/${gk.stages.length})`);
    check(drawDays.length === gk.stages.length, `every draw seen during the run (${drawDays.length}/${gk.stages.length})`);
    check(!!gk.championId, `one champion (${gk.championId})`);
    check(gk.semifinalists.length === 4, `4 semifinalists (${gk.semifinalists.length})`);
    check(groupsUnplayed !== null, "group stage finished during the run");
    check(aggregates.size === gk.stages.length, `leg 2 aggregate checked for every stage (${aggregates.size}/${gk.stages.length})`);
    check(gk.finalists.length === 2, `2 finalists (${gk.finalists.length})`);

    if (rolledOver && rolloverState) {
      const after = rolloverState.after;
      const upMissing = gk.semifinalists.filter((id) => !after.c.has(id));
      check(gk.semifinalists.length === 4 && upMissing.length === 0, `the 4 semifinalists in ${LEAGUE_C}${upMissing.length ? ` (missing ${upMissing.join(", ")})` : ""}`);
      const down = [...after.d].filter((id) => before.c.has(id));
      check(down.length === 4, `4 former Série C clubs in ${LEAGUE_D} (${down.length}: ${down.join(", ")})`);
      check(after.c.size === 20, `Série C has 20 clubs (${after.c.size})`);
      check(after.d.size === 96, `Série D has 96 clubs (${after.d.size})`);

      // Exchange with the estaduais pool: 2 per group of the closed season down, 32 pool clubs up.
      const downToPool = [...after.pool].filter((id) => before.d.has(id));
      check(downToPool.length === ESTADUAIS.EXCHANGE, `${ESTADUAIS.EXCHANGE} Série D clubs down to the pool (${downToPool.length})`);
      const downSet = new Set(downToPool);
      const perGroup = gk.groups.map((g) => g.clubs.filter((id) => downSet.has(id)).length);
      check(gk.groups.length === 16 && perGroup.every((n) => n === ESTADUAIS.RELEGATED_PER_GROUP),
        `${ESTADUAIS.RELEGATED_PER_GROUP} down from each Série D group (${perGroup.join(",")})`);
      const upFromPool = [...after.d].filter((id) => before.pool.has(id));
      check(upFromPool.length === ESTADUAIS.EXCHANGE, `${ESTADUAIS.EXCHANGE} pool clubs up to the Série D (${upFromPool.length})`);
      check(after.pool.size === before.pool.size, `pool keeps its size (${before.pool.size} → ${after.pool.size})`);

      // Next year's estaduais: created after the rollover, inside the creation window, before their first date.
      const nMissing = setDiff(expectedNextEst, nextEst);
      const nExtra = setDiff(nextEst, expectedNextEst);
      check(!!nextEstCreatedOn && nMissing.length === 0 && nExtra.length === 0,
        `estaduais ${nextEstYear}: ${nextEst.size} created on ${nextEstCreatedOn || "never"}, ${expectedNextEst.size} expected${nMissing.length ? `; missing ${nMissing.join(",")}` : ""}${nExtra.length ? `; extra ${nExtra.join(",")}` : ""}`);
      if (nextEstCreatedOn) {
        check(nextEstCreatedOn >= rolloverDate && estaduaisCreationWindow(nextEstCreatedOn) && nextEstCreatedOn < `${nextEstYear}-${ESTADUAIS.START_MMDD}`,
          `estaduais ${nextEstYear} created on ${nextEstCreatedOn} (rollover ${rolloverDate}, before ${nextEstYear}-${ESTADUAIS.START_MMDD}, Copa do Brasil final ${cupFinalDay})`);
      }

      const fresh = rolloverState.fresh;
      const fgk = fresh?.groupsKnockout;
      check(!!fresh && fresh.year > lastGk.year, `new Série D season year (${lastGk.year} → ${fresh?.year})`);
      check(!!fgk && fgk.groups.length === 16 && fgk.groups.every((g) => g.clubs.length === 6), `new season: 16 groups of 6 (${fgk?.groups.length}: ${fgk?.groups.map((g) => g.clubs.length).join(",")})`);
      check(!!fgk && !fgk.championId && fgk.stages.every((s) => !s.drawn) && Object.keys(fgk.seeds).length === 0,
        "new season: no champion, no seeds, no stage drawn");
      const newRounds = rolloverState.newRounds;
      const knockoutFilled = [...newRounds].filter(([r, fx]) => r > GROUP_ROUNDS && fx.length > 0).map(([r]) => r);
      check(knockoutFilled.length === 0, `new season: rounds 11–22 empty${knockoutFilled.length ? ` (filled: ${knockoutFilled.join(",")})` : ""}`);
      const groupFixtures = [...newRounds].filter(([r]) => r <= GROUP_ROUNDS).reduce((n, [, fx]) => n + fx.length, 0);
      check(groupFixtures === 16 * 3 * GROUP_ROUNDS, `new season: ${16 * 3 * GROUP_ROUNDS} group fixtures (${groupFixtures})`);
    }
  }

} catch (e) {
  failures.push(`exception: ${e instanceof Error ? e.stack ?? e.message : String(e)}`);
  console.error(e);
} finally {
  if (saveId) {
    await saveService.deleteSave(saveId);
    console.log(`\nDeleted save ${saveId}`);
  }
}

if (failures.length) {
  console.log(`\n${failures.length} check(s) FAILED:`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("\nAll checks ok");
