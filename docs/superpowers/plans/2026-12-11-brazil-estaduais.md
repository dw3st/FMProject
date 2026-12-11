# Brazilian state championships (estaduais) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Delivery B of `docs/superpowers/specs/2026-12-11-brazil-calendar-estaduais-design.md`: 27 state championships
(`est_<uf>`) played January–March, a tier-5 support league of real state clubs (`brazil_estaduais`, format `pool`), and
the yearly exchange of 32 clubs between that league and the Série D.

**Architecture:** Pure rules in `src/Domain/estaduais/` (participants, format, dates, generation, progress, final order,
promotion quota), one I/O file `src/backend/estaduaisWorld.ts`, hooks in `advanceDay.ts` next to the national cups.
Each estadual is a competition folder like a cup (`kind: "state"`, outside `activeLeagues`, no `standings.json`); the
group/table phase uses `groupTable`, the knockout reuses `twoLegFixtures` / `withAggregate` / `tieWinner`. The support
league is an active league with no rounds; at the Brazil rollover its standings rows are ordered by the promotion quota
so the existing `planCountryRollover` moves the right 32 clubs up.

**Tech Stack:** Bun, TypeScript, bun:test, React 19 + Tailwind (UI).

**Version:** 12.63. **Branch/worktree:** `feat/brazil-estaduais` in `C:\Projects\FMProject-estaduais`.

---

## Rules every task follows

- Imports with `@/`. No `Math.random` (use `mulberry32(seedFrom(key))` from `@/Domain/rng`).
- Run one test file at a time when memory is low; full `bun test` only at the end.
- `bun run typecheck` before each commit that touches TS.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Never edit `src/Data` by hand except the documented `cp` sync; never touch the user's untracked files.

## File structure

| File | Responsibility |
|---|---|
| `src/Domain/advanceDay/tierFinances.ts` | tier 5 in `TIER_BROADCAST_MULT` |
| `src/types/calendarTypes.ts` | `LeagueFormat` += `"pool"`; `kind` += `"state"`; `StateCupMeta`; `LeagueSeasonMeta.state` |
| `src/Domain/season/buildSeasonCalendar.ts` | `pool` → empty calendar |
| `src/Domain/estaduais/config.ts` | `ESTADUAIS` constants |
| `src/Domain/estaduais/ids.ts` | `estadualSlugOf`, `isEstadualSlug`, `estadualStateOf` |
| `src/Domain/estaduais/participants.ts` | who plays each state's championship |
| `src/Domain/estaduais/format.ts` | league or two groups, round counts |
| `src/Domain/estaduais/dates.ts` | the 11 weekend dates |
| `src/Domain/estaduais/generate.ts` | meta + rounds + date index of one estadual |
| `src/Domain/estaduais/progress.ts` | semis after the first phase, final after the semis, champion |
| `src/Domain/estaduais/finalOrder.ts` | champion, runner-up, semifinalists, then the table |
| `src/Domain/estaduais/promotion.ts` | the 32 pool clubs that go up, by state quota |
| `src/backend/estaduaisWorld.ts` | create, advance, view, player's estadual |
| `src/backend/advanceDay.ts` | hooks (generation, stage advance, prizes, titles, pool rollover order) |
| `src/backend/saves.ts`, `advanceUntil.ts`, `matchSetup.ts` | the player's estadual in calendar, fast advance, match setup |
| `src/backend/estaduaisRoutes.ts` | `GET /api/saves/:id/estaduais[/:slug]` |
| `src/GameInterface/Components/EstadualView.tsx` | table/groups, bracket, champion |
| `src/GameInterface/LeagueTableScreen.tsx` | tab "Estadual" (Brazil only) |
| `data_process/curated/brazilEstaduais.json` | the real state clubs |
| `scripts/brazil/estaduais.ts` (+ test) | pure squad/finance builders for the pool |
| `scripts/brazil/applyEstaduais.ts` | writes pool squads, league, schedule, pyramid tier 5 |
| `.claude/rules/game/estaduais.md` | rule doc |

---

### Task 1: Tier 5 income

**Files:** Modify `src/Domain/advanceDay/tierFinances.ts`; Test `src/Domain/advanceDay/tierFinances.test.ts`

- [ ] **Step 1: Failing test** (append to the existing test file)

```ts
import { tierIncomeRatio } from "@/Domain/advanceDay/tierFinances";
test("tier 5 income is 40% of tier 4", () => {
  expect(tierIncomeRatio(4, 5)).toBeCloseTo(0.4, 5);
  expect(tierIncomeRatio(5, 4)).toBeCloseTo(2.5, 5);
});
```

- [ ] **Step 2:** `bun test src/Domain/advanceDay/tierFinances.test.ts` → FAIL (tier 5 missing).
- [ ] **Step 3:** In `TIER_BROADCAST_MULT` add `5: 0.02` (0.05 × 0.4). If `tierIncomeRatio` falls back for unknown tiers,
  keep the fallback for tiers above 5.
- [ ] **Step 4:** Test passes. **Step 5:** commit `feat(finance): tier 5 income multiplier`.

---

### Task 2: Types and the `pool` format

**Files:** Modify `src/types/calendarTypes.ts`, `src/Domain/season/buildSeasonCalendar.ts`; Test `src/Domain/season/buildSeasonCalendar.test.ts`

- [ ] **Step 1: Types**

```ts
export type LeagueFormat = "groups_knockout" | "pool";

export type EstadualStageName = "first" | "sf" | "final";
export interface EstadualStage {
  name:   EstadualStageName;
  rounds: number[];
  dates:  string[];
  drawn:  boolean;
}
export interface StateCupMeta {
  state:       string;              // UF, "SP"
  format:      "league" | "groups";
  groups:      { name: string; clubs: string[] }[];  // one group when format = "league"
  stages:      EstadualStage[];     // first, sf, final
  semifinalists: string[];
  finalists:   string[];
  championId:  string | null;
}
```

  In `LeagueSeasonMeta`: `kind?: "cup" | "continental" | "youth" | "intercontinental" | "state";` and
  `state?: StateCupMeta;`.

- [ ] **Step 2: Failing test**

```ts
test("a pool league has no rounds", () => {
  const r = buildSeasonCalendar({ ...base, format: "pool" }, ids, 2027, { shuffleKey: "k" });
  expect(r.meta.format).toBe("pool");
  expect(r.meta.totalRounds).toBe(0);
  expect(r.rounds).toEqual([]);
  expect(r.dateIndex).toEqual({});
});
```

- [ ] **Step 3:** In `buildSeasonCalendar`, before the groups_knockout branch:

```ts
if (config.format === "pool") {
  const start = leagueSeasonStart(config, year);
  const end = leagueSeasonEnd(config, year);
  return { meta: { leagueSlug: config.slug, year, start, end, totalRounds: 0, format: "pool" }, rounds: [], dateIndex: {} };
}
```

  (Use the same `leagueSeasonStart/End` imports the file already has; add them if missing.)
- [ ] **Step 4:** Test passes; `bun run typecheck` clean (fix any exhaustive switch on `kind` by treating `"state"` like `"cup"`).
- [ ] **Step 5:** Grep `format === "groups_knockout"` in `src/backend/advanceDay.ts` (~2615) and `awardsWorld.ts:88`: a
  `pool` league must not break them (totalRounds 0 → no awards eligible). Check `computeStandings` on a league with no
  rounds returns rows with 0 games. Commit `feat(season): pool league format`.

---

### Task 3: Estadual ids and config

**Files:** Create `src/Domain/estaduais/config.ts`, `ids.ts`, `ids.test.ts`

```ts
// config.ts
export const ESTADUAIS = {
  COUNTRY: "Brazil",
  POOL_SLUG: "brazil_estaduais",
  SERIE_D_SLUG: "brazil_serie_d",
  /** First and last day of the dates window (MM-DD). */
  START_MMDD: "01-10",
  END_MMDD: "03-07",
  /** Weekend dates in the window. */
  DATES: 11,
  MAX_CLUBS: 16,
  MIN_CLUBS: 8,
  /** Up to this many clubs: one single round robin; more: two groups. */
  LEAGUE_MAX: 12,
  /** Dates available to the first phase (11 minus 2 semifinal + 2 final legs). */
  FIRST_PHASE_DATES: 7,
  SEMIFINALISTS: 4,
  /** Pool clubs promoted to the Série D and Série D clubs relegated (2 per group × 16). */
  EXCHANGE: 32,
  RELEGATED_PER_GROUP: 2,
  TITLE_POINTS: 20,
  BOARD_TITLE: 4,
  FANS_TITLE: 6,
  /** Prize to the champion: share of the Série D median TV. */
  PRIZE_SHARE: 0.1,
} as const;
```

```ts
// ids.ts
export const ESTADUAL_PREFIX = "est_";
export const estadualSlugOf = (uf: string) => `${ESTADUAL_PREFIX}${uf.toLowerCase()}`;
export const isEstadualSlug = (slug: string) => /^est_[a-z]{2}$/.test(slug);
export const estadualStateOf = (slug: string) => slug.slice(ESTADUAL_PREFIX.length).toUpperCase();
```

- [ ] Tests: `estadualSlugOf("SP") === "est_sp"`, `isEstadualSlug("est_sp")`, `!isEstadualSlug("cup_brazil")`,
  `estadualStateOf("est_rj") === "RJ"`. Run, implement, pass, commit `feat(estaduais): ids and constants`.

---

### Task 4: Participants

**Files:** Create `src/Domain/estaduais/participants.ts` + test

```ts
export interface EstadualClub { id: string; state: string; tier: number; level: number }

/**
 * Clubs of each state: every Série A–D club (tier ≤ 4) plus the pool clubs, at most MAX_CLUBS. Over the cap, the
 * series clubs always stay and the pool clubs with the highest level fill the rest. States with fewer than MIN_CLUBS
 * take everyone; states with fewer than 4 clubs get no championship.
 */
export function estadualParticipants(clubs: readonly EstadualClub[]): Map<string, string[]> {
  const byState = new Map<string, EstadualClub[]>();
  for (const c of clubs) (byState.get(c.state) ?? byState.set(c.state, []).get(c.state)!).push(c);
  const out = new Map<string, string[]>();
  const order = (a: EstadualClub, b: EstadualClub) => b.level - a.level || a.id.localeCompare(b.id, undefined, { numeric: true });
  for (const [state, list] of byState) {
    const series = list.filter((c) => c.tier <= 4).sort(order);
    const pool = list.filter((c) => c.tier > 4).sort(order);
    const room = Math.max(0, ESTADUAIS.MAX_CLUBS - series.length);
    const chosen = [...series, ...pool.slice(0, room)];
    if (chosen.length < ESTADUAIS.SEMIFINALISTS) continue;
    out.set(state, chosen.map((c) => c.id));
  }
  return out;
}
```

- [ ] Tests: a state with 20 pool + 3 series clubs keeps the 3 series and the 13 strongest pool clubs; a state with 18
  series clubs keeps all 18 (series always stay, cap only limits the pool); a state with 3 clubs is absent.
- [ ] Implement, pass, commit `feat(estaduais): participants per state`.

---

### Task 5: Format and dates

**Files:** Create `src/Domain/estaduais/format.ts`, `dates.ts` + tests

```ts
// format.ts
export interface EstadualFormat { format: "league" | "groups"; groups: string[][]; firstRounds: number }

/** ≤ LEAGUE_MAX clubs and a single round robin fits FIRST_PHASE_DATES: one league; else two groups (snake by level). */
export function estadualFormat(clubIds: readonly string[]): EstadualFormat {
  const n = clubIds.length;
  const leagueRounds = n % 2 === 0 ? n - 1 : n;
  if (n <= ESTADUAIS.LEAGUE_MAX && leagueRounds <= ESTADUAIS.FIRST_PHASE_DATES) {
    return { format: "league", groups: [[...clubIds]], firstRounds: leagueRounds };
  }
  const a: string[] = [], b: string[] = [];
  clubIds.forEach((id, i) => ((i % 4 === 0 || i % 4 === 3) ? a : b).push(id));  // clubIds come ordered by level
  const size = Math.max(a.length, b.length);
  return { format: "groups", groups: [a, b], firstRounds: size % 2 === 0 ? size - 1 : size };
}
```

  Note: a league of 9–12 clubs needs 9–11 single-round-robin dates, more than 7 → two groups. So in practice "league" is
  8 clubs only (7 rounds); 9–16 → two groups of 5–8 (≤ 7 rounds). Write that in the docstring.

```ts
// dates.ts
/**
 * DATES weekend days (Sat or Sun, alternating to give 6–8 days between rounds) from START to END of `year`, avoiding
 * `busy` (league/cup dates of any participant) and `blocked` (FIFA days); a busy weekend day is swapped for the other
 * weekend day of the same week. Picks with pickDaysMinCost: cost 1e6 busy, 1e9 blocked, 10 a weekday, 1/day off the
 * evenly spaced target; minGap 3. Returns null when it cannot fit.
 */
export function estadualDates(year: number, busy: ReadonlySet<string>, blocked: ReadonlySet<string>): string[] | null
```

  Implement with `pickDaysMinCost` (`@/Domain/calendar/pickDays`) over the days of the window (`addDays` from
  `@/Domain/dates`). Mirror `brazilCupDates` in `src/Domain/cups/brazilCup.ts` for the cost shape.
- [ ] Tests: 8 clubs → league, 7 rounds; 16 clubs → two groups of 8, 7 rounds, groups balanced by level (1st and 4th in A,
  2nd and 3rd in B); 10 clubs → two groups of 5, 5 rounds. Dates: 11 dates, ascending, all within 01-10..03-07, gaps ≥ 3,
  none in `busy` when free days exist, none in `blocked`.
- [ ] Commit `feat(estaduais): format and dates`.

---

### Task 6: Generate one estadual

**Files:** Create `src/Domain/estaduais/generate.ts` + test

```ts
export interface GenerateEstadualInput {
  state: string; year: number; clubIds: string[]; dates: string[]; shuffleKey: string;
}
/** Meta + first-phase rounds (single round robin per group, home team alternating) + empty sf/final rounds. */
export function generateEstadual(input: GenerateEstadualInput): LeagueCalendarResult
```

- Rounds: first phase rounds 1..F on `dates[0..F-1]`; semifinals rounds F+1 (leg 1), F+2 (leg 2) on the next two dates;
  final F+3, F+4 on the last two of the 11 dates (dates beyond F+4 unused when F < 7: take `dates.slice(0, F)` then the
  last 4 dates for the knockout).
- Pairings: `firstLegPairings(group)` from `@/Domain/season/generateCalendar` (single leg), shuffled by `shuffle(..,
  mulberry32(seedFrom(`estadual:${shuffleKey}`)))` first. Fixture id `${slug}-${year}-${round}-${n}` like other generators
  (copy the id shape used in `buildGroupsKnockoutSeason`).
- Meta: `{ leagueSlug: estadualSlugOf(state), year, start: dates[0], end: dates.at(-1), totalRounds: F + 4, kind: "state",
  state: { state, format, groups: [{name:"A",clubs},…], stages: [first(drawn), sf, final], semifinalists: [],
  finalists: [], championId: null } }`.
- Date index: `{ [date]: [round] }` for the first-phase rounds only (the knockout rounds are added when drawn).
- [ ] Tests: 8 clubs → 7 rounds of 4 games, each club plays every other once; 16 clubs → 7 rounds of 8 games, no cross-group
  game; totalRounds = F + 4; stages dates are the last 4 dates; date index has only F entries.
- [ ] Commit `feat(estaduais): generate a championship`.

---

### Task 7: Progress and final order

**Files:** Create `src/Domain/estaduais/progress.ts`, `finalOrder.ts` + tests

```ts
export type EstadualEvent =
  | { kind: "drawn"; stage: "sf" | "final" }
  | { kind: "undecidedTie"; stage: string; tieId: string }
  | { kind: "champion"; squadId: string; runnerUp: string };

/** Same contract as advanceGroupsKnockout: call once per played round, ascending; null when nothing changes. */
export function advanceEstadual(meta: LeagueSeasonMeta, roundsById: ReadonlyMap<number, Fixture[]>, playedRound: number):
  { meta: LeagueSeasonMeta; writes: RoundFixtures[]; dateIndexAdds: Record<string, number[]>; events: EstadualEvent[] } | null
```

- First phase complete (all first rounds played) → semifinalists:
  - league: top 4 of `groupTable(group, fx)`; ties `1st × 4th`, `2nd × 3rd`;
  - groups: top 2 of each; ties `A1 × B2`, `B1 × A2`.
  The better-placed club hosts leg 2: `KnockoutTie { first: lower, second: higher }`. Write with
  `twoLegFixtures(slug, year, "sf", ties, sf.rounds, sf.dates)`; set `semifinalists`; `drawn` true; date index adds.
- Semis leg 1 complete → `withAggregate` on leg 2 (as `advanceGroupsKnockout`). Leg 2 complete → `tieWinner` per tie
  (undecided → event, no draw); final tie: better first-phase position hosts leg 2; `finalists` set.
- Final leg 2 complete → `championId`, event champion with runner-up.

```ts
/** Champion, runner-up, other semifinalists (better first-phase position first), then the first-phase table order. */
export function estadualFinalOrder(st: StateCupMeta, fixtures: readonly Fixture[]): string[]
```

- [ ] Tests: build a full 8-club estadual with `generateEstadual`, fill results deterministically (home wins), call
  `advanceEstadual` round by round: semis drawn after round 7 with 1×4 and 2×3, aggregate written after leg 1, final
  drawn after leg 2, champion after the final; a level aggregate decided by penalties (`decider`) goes to the penalty
  winner; `estadualFinalOrder` starts with champion and runner-up and lists all clubs once. Same for 16 clubs (A1 × B2).
- [ ] Commit `feat(estaduais): stage advance and final order`.

---

### Task 8: Promotion quota

**Files:** Create `src/Domain/estaduais/promotion.ts` + test

```ts
export interface PoolClubResult { id: string; state: string; rank: number }  // rank inside its state (1 = best)

/**
 * The EXCHANGE pool clubs that go up: one per state (its best), then the remaining slots to the states with the most
 * pool clubs (one extra each, ties by state code), then any slot still free to the next best club overall. A state
 * with no pool club gives its slot to the next state. Returns ids in promotion order.
 */
export function promotedPoolClubs(clubs: readonly PoolClubResult[], slots = ESTADUAIS.EXCHANGE): string[]
```

- State rank comes from `estadualFinalOrder` of that state's championship, keeping only pool clubs (champion, runner-up,
  semifinalists, then the table). A pool club that did not play the estadual (over the cap) ranks after those who did, by
  level.
- [ ] Tests: 27 states with ≥ 2 pool clubs each → 27 + 5 = 32, the 5 extras from the 5 states with most pool clubs;
  20 states → 20 + 12 (second round of extras by size, then third…); fewer than 32 pool clubs → all of them.
- [ ] Commit `feat(estaduais): promotion quota`.

---

### Task 9: Data: the real state clubs

**Files:** Create `data_process/curated/brazilEstaduais.json`, `scripts/brazil/estaduais.ts` (+ test),
`scripts/brazil/applyEstaduais.ts`

- [ ] **Step 1: Curate the list.** ~120–150 clubs that play a 2026 state first division and are not in Séries A–D of
  the world (check against `src/example_data/clubStates.json` and the squads of the four series). Same format as
  `brazilSerieD.json` (`id: "br_<slug>"`, name, shortName (3 letters), city, state (UF), colors[2], venue { name,
  capacity }). Sources: Wikipedia pages "Campeonato <Estado> de Futebol de 2026". Every UF must have ≥ 4 clubs counting
  series clubs + pool clubs. No duplicate ids against the world (`br_*` of the Série D included).
- [ ] **Step 2: Pure builders** in `scripts/brazil/estaduais.ts`:

```ts
export const POOL_LEVEL_SHARE = 0.85;
/** Pool line levels: share of the Série D line averages. */
export function lineLevelsPool(d: LineLevels): LineLevels
/** 0.8 × Série D minimum × tierIncomeRatio(4, 5) for every money field; capacity from the venue. */
export function poolFinances(minD: MoneyFields): SerieDFinances
```
  Squads reuse `buildSerieDSquad(club, ctx)` with `ctx.levels = lineLevelsPool(...)` and the pool league slug.
  Test: levels are 0.85 × D; finances 0.8 × min × 0.4.
- [ ] **Step 3: `applyEstaduais.ts`**, modelled on `applySerieD.ts` (same validation, `checkWorldIntegrity`, line
  endings kept, refuses `src/Data`): writes squads under `src/example_data/squads/brazil_estaduais/`, the leagueData
  entry (`slug: "brazil_estaduais"`, name "Estaduais", country Brazil, standings with every pool club, no zones), the
  `leagueSchedules.json` entry `{ "slug": "brazil_estaduais", "seasonStartMMDD": "01-10", "seasonEndMMDD": "12-01",
  "crossYear": false, "matchDays": [6, 0], "baseWeekOffset": 0, "format": "pool" }`, the Brazil pyramid tier 5
  `{ leagueSlug: "brazil_estaduais", promote: 32, relegate: 0 }` and Série D `relegate: 32`, and `clubStates.json` for
  every pool club. Idempotent.
- [ ] **Step 4: Crests.** For each pool club, search TheSportsDB by name (as done for the Série D in 12.60), review
  sport/country/city, add pairs to `data_process/thesportsdb/badgeOverrides.json`, run
  `bun scripts/fetchTsdbBadgeOverrides.ts`, `bun scripts/applyTsdbBadges.ts`, `bun scripts/logoContrast.ts`.
- [ ] **Step 5:** Run the chain: `bun scripts/brazil/applyEstaduais.ts`, sync `src/Data` (`rm -rf src/Data/squads
  src/Data/logos/espn && cp -R src/example_data/. src/Data/`). Commit `data(brazil): state clubs and the estaduais pool`.

---

### Task 10: Backend: create and advance the estaduais

**Files:** Create `src/backend/estaduaisWorld.ts`; Modify `src/backend/advanceDay.ts`, `src/backend/SaveService.ts`
(createSave); Test `src/backend/estaduais.advanceDay.test.ts`

- [ ] **`createEstaduais(service, saveId, year, index, catalog, pyramids, blockedOf)`**: for every Brazil club in the
  index (leagues of the Brazil pyramid), state from `clubStateOf`, tier from the pyramid, level `clubLevel(squad)`;
  `estadualParticipants`; per state `estadualFormat` (participants already level-ordered), `estadualDates(year, busy,
  blocked)` with `busy` = `leagueBusyDates` of the Brazil leagues + `cup_brazil` + continentals with a Brazil club;
  `generateEstadual`; archive the old edition (`buildKnockoutSeasonArchive`, one title) when one exists for `year - 1`;
  write with `writeCup`. Skip when `est_<uf>` for `year` already exists. Return the created metas.
- [ ] **When:** in `createSave` after the Copa do Brasil (year = the Brazil season year; skip if 01-10 is before the
  save date's season start, i.e. always create for the current year when `currentDate ≤ YYYY-03-07`); and in
  `advanceOneDay` right after the Brazil rollover (`due.units` contains Brazil) for `year + 1`, after the new Série A–D
  composition (so promoted/relegated clubs play their new state's tier rules). Fail-fast like the cups.
- [ ] **`advanceEstaduaisStages(service, saveId, playedRoundsBySlug)`**: like `advanceGroupsKnockoutStages`: load the 4 +
  F rounds, call `advanceEstadual` per played round, write rounds, merge `dateIndexAdds` into the date index, log
  `undecidedTie` with `logError("estaduais", …)`, return events per slug.
- [ ] **`advanceDay.ts` hooks:**
  - `isKnockoutComp(slug)` (~248) returns true for `isEstadualSlug` too (no standings recompute; leg-2 aggregate safety
    at ~783 applies).
  - The match gate (~816) treats an estadual like a league game (no gate revenue change needed beyond the home gate the
    league already pays: use kind `"league"` for the gate).
  - After the cup stage advance (~1377 area), call `advanceEstaduaisStages` for played `est_*` rounds. On `champion`:
    `recordTitle(champion, \`cup:${slug}\`)` (pendingTitles, so the history/clubs pages show it as a cup title), manager
    points `ESTADUAIS.TITLE_POINTS` × country weight (`MANAGERS.POINTS` gets `STATE: 20`; `kind: "cup"`,
    `competition: slug`), board/fans `+4/+6` via `applyCompetitionEvent` for a seat's club, prize
    `awardClubPrize(champion, prize, "estadual", { competition: slug })` with prize = `PRIZE_SHARE` × median TV of the
    Série D, inbox `cup` / `champion` for a seat club (reuse `buildCupMessage` with the estadual name).
  - Cards in an estadual count like cup cards (suspension served in the next official game of the club) — the existing
    path already does this for any official competition; confirm nothing filters by slug.
- [ ] **Test** (`estaduais.advanceDay.test.ts`, pattern of `brazilCup.advanceDay.test.ts`): a Brazil career created on
  2027-01-06 has `est_sp` and `est_rj` with dates 01-10..03-07; advancing to 03-08 plays every first-phase and knockout
  game, each estadual has a champion, the champion's `pendingTitles` contains `cup:est_sp`, no club has two games on one
  day (estadual × Série A midweek, estadual × Copa do Brasil).
- [ ] Commit `feat(estaduais): create, advance and reward the state championships`.

---

### Task 11: The Série D ↔ pool exchange at the Brazil rollover

**Files:** Modify `src/backend/advanceDay.ts` (rollover step 1, ~2600–2640); Test in `src/backend/estaduais.rollover.test.ts`

- [ ] At step 1, when building the final standings of `brazil_estaduais` (format `pool`): load each estadual of the
  closing year, compute `estadualFinalOrder`, keep pool clubs, rank within state, call `promotedPoolClubs`, and order the
  pool rows: promoted ids first (promotion order), then the rest by level. Use `reorderRows(rows, order)`.
- [ ] The Série D rows already come in `groupsKnockoutFinalOrder` order; the last 32 are the 5th and 6th of every group
  (assert this in the test). With pyramid `relegate: 32` / `promote: 32`, `planCountryRollover` moves them.
- [ ] Edge: a save created before 12.63 has no `brazil_estaduais`: `ensurePyramidLeagues` (step 0) creates it from the
  world data like the Série D in 12.60; with no estaduais played that year, promote the 32 strongest pool clubs by level
  (`promotedPoolClubs` with ranks from level).
- [ ] **Test:** fake final orders → exactly 32 down from the D (2 per group), 32 up from the pool (one per state with a
  pool club, extras by size), Série D stays 96, Série C still sends 4 down to D and receives 4.
- [ ] Commit `feat(estaduais): Série D exchange with the state pool`.

---

### Task 12: The player's estadual everywhere

**Files:** Modify `src/backend/estaduaisWorld.ts` (`playerEstadualSlug`), `src/backend/saves.ts:140-165`,
`src/backend/advanceUntil.ts:~200`, `src/backend/matchSetup.ts:~81`, registration (`registrationWorld.ts:36`), rest days
seeding, `src/Domain/world/labels.ts` (`competitionName`)

- [ ] `playerEstadualSlug(service, saveId, clubId)`: the `est_<uf>` of the club's state whose meta lists the club in
  `state.groups`; null otherwise.
- [ ] Add it next to `playerSupercupSlug` in the calendar (filter own fixtures), in the fast-advance competition list
  and in `match-setup`'s fixture filter.
- [ ] Registration: an estadual uses the rule of the club's league (`compKind` returns `"league"`-like using the club's
  league rule; follow how the Supercopa is handled).
- [ ] `competitionName("est_sp", …)` → "Paulistão"? No: use a generic "Campeonato <Estado>" with the state name from a
  small map `STATE_NAMES` (27 UFs, pt and en identical) in `src/Domain/estaduais/names.ts`; unknown → "Estadual (UF)".
- [ ] Preview label: `MatchPreviewScreen` shows "Estadual · rodada N" in the first phase, "Semifinal · ida/volta",
  "Final · ida/volta" (`estaduais.*` i18n).
- [ ] Test: `GET /api/saves/:id` for a Série A club in SP lists `est_sp` fixtures; `advance-until` stops on an estadual
  game. Commit `feat(estaduais): the player's estadual in calendar, advance and match setup`.

---

### Task 13: Route and UI

**Files:** Create `src/backend/estaduaisRoutes.ts`, `src/GameInterface/Components/EstadualView.tsx`; Modify
`src/backend/routes.ts` (mount), `src/GameInterface/LeagueTableScreen.tsx`, `src/i18n/locales/{en,pt-BR}.json`

- [ ] `GET /api/saves/:saveId/estaduais` → `{ states: { uf, slug, name }[], mine: string | null }`;
  `GET /api/saves/:saveId/estaduais/:slug` → `{ meta, fixtures, names, groups: { name, rows: GroupRow[] }[] }` (rows by
  `groupTable` over first-phase rounds), 400 bad slug, 404 missing; `requireSeat`.
- [ ] `EstadualView`: champion band, the group table(s) in `TABLE_STYLE` (top 4 / top 2 marked), semifinal and final
  ties with both legs and aggregate (reuse `KnockoutTieList`), "Remarcado de" notes.
- [ ] Leagues screen: tab "Estadual" only when the selected league's country is Brazil, after "Copa"; a state selector
  (`SelectCombobox` label "ESTADO", default the player's state, else SP).
- [ ] i18n `estaduais.*` (tab, state, stage names, round label, champion, not drawn yet). `bun run ui:audit --hard` 0.
- [ ] Commit `feat(estaduais): Leagues tab and route`.

---

### Task 14: Inbox

**Files:** Modify `src/backend/advanceDay.ts`, `src/Domain/inbox/inboxEvents.ts` if needed

- [ ] Estadual title of a seat's club → `cup` / `champion` message (estadual name). Semifinal draw → `cup` / `draw`.
  Promotion of a seat's pool club to the Série D and relegation to the pool use the existing `season` messages (they
  come from `planCountryRollover`). Deferred like the Copa do Brasil messages (`DaySeat.deferred.cup`).
- [ ] Commit `feat(estaduais): inbox messages`.

---

### Task 15: Season smoke and measurement

**Files:** Modify `scripts/serie-d-season.ts`; Create `scripts/estaduais-measure.ts`

- [ ] `serie-d-season.ts` adds checks: 27 (or every state with ≥ 4 clubs) estaduais created; each has a champion by
  03-07; no club with two games on a day; at the Brazil rollover 32 down from D (2 per group) and 32 up from the pool;
  D = 96; next year's estaduais created on the rollover day.
- [ ] `estaduais-measure.ts`: 40 pool-vs-pool games in the engine vs quickSim (goals, home/draw/away). Record only.
- [ ] Run `bun scripts/serie-d-season.ts` (≈ 30–60 min, alone). Commit `test: estaduais season checks`.

---

### Task 16: Docs, changelog, start kits

- [ ] `.claude/rules/game/estaduais.md` (rule, files, routes, screens, tests, limits). Links from `serie-d.md`,
  `cups.md`, `membership.md` ("Pastas que não são ligas"), `CLAUDE.md` unchanged.
- [ ] Changelog 12.63 (`src/Domain/changelog/changelogData.ts`): items with `tab` (`leagues`), remove the estaduais from
  `upcoming`, add the next roadmap items. `package.json` version 12.63. Run
  `bun test src/GameInterface/changelog` and `bun run typecheck`.
- [ ] Regenerate start kits: `bun run kits:generate 5` then copy to `src/example_data/startKits/` (Git LFS).
- [ ] Full `bun test` (one run, alone). Commit `chore: 12.63 changelog, docs, start kits`.

---

## Self-review notes

- Spec coverage: curated clubs (T9), support league `pool` (T2, T9), 27 competitions + format + dates (T3–T7, T10),
  effects/title/prize (T10), registration (T12), exchange with quotas (T8, T11), screens (T12–T14), tests (each task,
  T15). Suspension "served only in the estadual" from the spec is simplified to the existing rule (served in the next
  official game) — state this in the rule doc as a limitation.
- Types: `StateCupMeta`, `EstadualStage`, `estadualFinalOrder`, `promotedPoolClubs`, `advanceEstadual` are used with the
  same names in later tasks.
