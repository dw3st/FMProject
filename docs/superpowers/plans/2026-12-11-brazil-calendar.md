# Calendário do Brasil (entrega A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Brazil plays the real CBF calendar: league dates, Série A midweek-only while the estaduais run, Brazil careers start on 06/01, fixed Brazil transfer windows, a 128-club Copa do Brasil (phases 1–4 single leg, from phase 5 two legs) and a Supercopa on 24/01.

**Architecture:** Pure rules in `src/Domain` (calendar generator, windows, Brazil cup builder, Supercopa), I/O wiring in `src/backend` (cupWorld, marketWindowWorld, advanceDay, SaveService). Every other country keeps today's behaviour; each change is guarded by the country/format so non-Brazil saves are byte-identical.

**Tech Stack:** Bun + TypeScript, `bun test`, `bun run typecheck`. Imports always `@/…`.

Spec: `docs/superpowers/specs/2026-12-11-brazil-calendar-estaduais-design.md` (part "Entrega A").

Working copy: worktree `C:\Projects\FMProject-brcal`, branch `feat/brazil-calendar`. Bash resets the cwd every call: prefix every command with `cd /c/Projects/FMProject-brcal &&`. Never touch the untracked files of the main checkout. Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Run only the related tests (never the whole suite at once; memory).

---

## File map

| File | Change |
|---|---|
| `src/Domain/season/leagueScheduleConfig.ts` | `midweekUntil?: string` on `LeagueScheduleConfig` |
| `src/Domain/season/generateCalendar.ts` | Rounds before `midweekUntil` snap to Wed/Thu |
| `src/example_data/leagueSchedules.json`, `data_process/native/leagueSchedules.json`, `scripts/brazil/applySerieD.ts` | CBF dates |
| `src/Domain/season/careerStart.ts` (new) | `calendarYearCareerStart(year)` = `${year}-01-06` |
| `src/backend/SaveService.ts` | Calendar-year careers start on 01-06 |
| `src/Domain/market/windowConfig.ts`, `src/Domain/market/windows.ts` | `WINDOWS.FIXED`, `fixedWindowStatus` |
| `src/backend/marketWindowWorld.ts` | Fixed windows by country |
| `src/types/calendarTypes.ts` | `CupMetaData.format/entries`, `CupStage.rounds/dates`, new stage names |
| `src/Domain/cups/brazilCup.ts` (new) | Pure Brazil cup: plan, generation, next draw, champion |
| `src/backend/cupWorld.ts` | Brazil uses `brazilCup`; two-leg progress; Supercopa |
| `src/Domain/cups/supercup.ts` (new) | Pure Supercopa |
| `src/backend/advanceDay.ts` | Leg-2 aggregate for cups, prizes per tie, Brazil cup/Supercopa regeneration timing |
| `src/Domain/finance/prizeConfig.ts` | Shares of the new stages, `SUPERCUP_PRIZE_SHARE` |
| `src/Domain/world/labels.ts` | "Supercopa do Brasil" |
| `src/GameInterface/Components/CupBracket.tsx`, `src/i18n/locales/{en,pt-BR}.json` | Two-leg ties, phase names, where each série enters |
| `scripts/serie-d-season.ts` | Season checks for the new calendar |
| `src/Domain/changelog/changelogData.ts`, `package.json`, `.claude/rules/game/*.md` | 12.62 |

---

### Task 1: `midweekUntil` in the calendar generator

**Files:**
- Modify: `src/Domain/season/leagueScheduleConfig.ts:4-18`
- Modify: `src/Domain/season/generateCalendar.ts` (`generateLeagueCalendar` ~180, `fitRoundsToWindow` 84, `placeRoundsAroundBlocks` 121)
- Test: `src/Domain/season/generateCalendar.test.ts`

Rule: when `config.midweekUntil` ("MM-DD") is set, every round whose date is on or before `${year}-${midweekUntil}` must fall on Wednesday or Thursday (`MIDWEEK_ONLY = [3, 4]`); later rounds use `config.matchDays` as today. Absent field = identical output to today (test with a fixed config and compare to a snapshot of today's dates taken before the change).

- [ ] **Step 1: Add the field**

```ts
  /** "MM-DD": rounds on or before this day of the season's year are played midweek (Wed/Thu) only. */
  midweekUntil?: string;
```

- [ ] **Step 2: Write the failing tests**

```ts
test("midweekUntil: rounds before the cutoff are on Wed/Thu, later ones on the league's days", () => {
  const cfg: LeagueScheduleConfig = { slug: "x", seasonStartMMDD: "01-27", seasonEndMMDD: "12-01", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 3, midweekUntil: "03-07" };
  const teams = Array.from({ length: 20 }, (_, i) => `t${i}`);
  const cal = generateLeagueCalendar(cfg, teams, 2027);
  const dates = cal.rounds.map((r) => r.date ?? r.fixtures[0]!.date);
  for (const d of dates) {
    const dow = new Date(d + "T12:00:00Z").getUTCDay();
    if (d <= "2027-03-07") expect([3, 4]).toContain(dow);
  }
  expect(dates.some((d) => d > "2027-03-07" && [6, 0].includes(new Date(d + "T12:00:00Z").getUTCDay()))).toBe(true);
  expect(dates[0]! >= "2027-01-27").toBe(true);
  expect(dates[dates.length - 1]! <= "2027-12-01").toBe(true);
});
test("midweekUntil also holds with blocked days", () => { /* same, with { blocked: new Set(["2027-03-24","2027-03-25"]) } */ });
test("no midweekUntil: same dates as before", () => { /* config without the field: compare to the dates recorded before the change */ });
```

(Read the existing test file and the real `generateLeagueCalendar` return shape first; adapt the field names.)

- [ ] **Step 3: Run, expect FAIL** — `cd /c/Projects/FMProject-brcal && bun test src/Domain/season/generateCalendar.test.ts`

- [ ] **Step 4: Implement**

Add a helper `daysFor(date, config, year)` returning `[3, 4]` when `config.midweekUntil && date <= \`${year}-${config.midweekUntil}\``, else `config.matchDays`. Use it in `roundDate` (snap), in `fitRoundsToWindow` (pass a function instead of a fixed list, or snap again after fitting), and as tier 0 of `placeRoundsAroundBlocks` (`isMatchDay(d, daysFor(d))`). Rounds also keep `MIN_ROUND_GAP` (Wed then next Wed is fine: one round per week).

- [ ] **Step 5: Run, expect PASS** (plus `bun test src/Domain/season`).

- [ ] **Step 6: Commit** — `feat(calendar): midweek-only rounds until a cutoff (midweekUntil)`

---

### Task 2: CBF dates for the four séries

**Files:**
- Modify: `src/example_data/leagueSchedules.json` (brazil_serie_a/b/c/d), `data_process/native/leagueSchedules.json` (a/b/c), `scripts/brazil/applySerieD.ts:146`, and `src/Data/leagueSchedules.json` (runtime copy, gitignored: copy the example file over it)

| Slug | seasonStartMMDD | seasonEndMMDD | extra |
|---|---|---|---|
| brazil_serie_a | 01-27 | 12-01 | `"midweekUntil": "03-07"` |
| brazil_serie_b | 03-20 | 11-27 | |
| brazil_serie_c | 04-04 | 10-31 | |
| brazil_serie_d | 04-04 | 09-12 | |

- [ ] **Step 1:** Edit the three sources. Série D in `applySerieD.ts` becomes `seasonStartMMDD: "04-04", seasonEndMMDD: "09-12"`.
- [ ] **Step 2:** `grep -rn "02-05\|11-23" src --include=*.test.ts` and fix any Brazil test that pinned the old dates (only Brazil: other countries keep 02-05).
- [ ] **Step 3:** Série D groups-knockout fits: 10 group rounds + 12 knockout rounds = 22 dates between 04-04 and 09-12 (23 weeks). Run `bun test src/Domain/groupsKnockout src/backend/groupsKnockout.advanceDay.test.ts` and fix fallout.
- [ ] **Step 4:** Commit — `feat(brazil): CBF season dates for the four séries`

---

### Task 3: Calendar-year careers start on 06/01

**Files:**
- Create: `src/Domain/season/careerStart.ts` (+ test)
- Modify: `src/backend/SaveService.ts` (~1015–1105, `playerLeagueStart` / `currentDate` / `careerStart`), docs in `src/backend/startKits.ts:18` and `scripts/generateStartKits.ts:5`

```ts
/** First playable day of a career in a calendar-year league (the Copa do Brasil opens on 06/01). */
export const CALENDAR_YEAR_CAREER_START_MMDD = "01-06";
export function careerStartFor(leagueStart: string, crossYear: boolean): string {
  if (crossYear) return leagueStart;
  const candidate = `${leagueStart.slice(0, 4)}-${CALENDAR_YEAR_CAREER_START_MMDD}`;
  return candidate < leagueStart ? candidate : leagueStart;
}
```

- [ ] **Step 1:** Test: `careerStartFor("2027-01-27", false) === "2027-01-06"`, `careerStartFor("2027-02-05", false) === "2027-01-06"`, `careerStartFor("2026-08-15", true) === "2026-08-15"`.
- [ ] **Step 2:** In `createSave`, the human's `currentDate` / `careerStart` / board start become `careerStartFor(meta.start, config.crossYear)` for the player's league (keep `playerLeagueStart` = the league start where it means the league start, e.g. rest days; use the new value where it means "the career's first day"). A world-only (public) save uses the earliest calendar-year start the same way.
- [ ] **Step 3:** Test in `src/backend` (existing createSave tests: find with `grep -rln "createSave" src/backend/*.test.ts`): a Série A career has `currentDate` 2027-01-06; a Premier League career is unchanged.
- [ ] **Step 4:** Update the two doc comments (2027-01-06). The kits are regenerated in Task 9.
- [ ] **Step 5:** Commit — `feat(brazil): calendar-year careers start on 06/01`

---

### Task 4: Fixed Brazil transfer windows

**Files:**
- Modify: `src/Domain/market/windowConfig.ts`, `src/Domain/market/windows.ts` (+ `windows.test.ts`), `src/backend/marketWindowWorld.ts`

```ts
// windowConfig.ts, inside WINDOWS
  /** Countries with fixed windows (MM-DD, same every year) instead of the tier-1 league's dates. */
  FIXED: {
    Brazil: [
      { kind: "pre", open: "01-04", close: "03-02" },
      { kind: "mid", open: "07-19", close: "09-10" },
    ],
  } as Record<string, { kind: "pre" | "mid"; open: string; close: string }[]>,
```

```ts
// windows.ts
/** Windows of a fixed-window country around `date` (previous, this and next year). */
export function fixedWindows(table: { kind: "pre" | "mid"; open: string; close: string }[], date: string): TransferWindow[] {
  const y = parseInt(date.slice(0, 4), 10);
  const out: TransferWindow[] = [];
  for (const yy of [y - 1, y, y + 1]) for (const w of table) out.push({ kind: w.kind, open: `${yy}-${w.open}`, close: `${yy}-${w.close}` });
  return out.sort((a, b) => (a.open < b.open ? -1 : a.open > b.open ? 1 : 0));
}
/** Same result shape as windowStatus, for a fixed-window country. */
export function fixedWindowStatus(table: …, date: string): WindowStatus { /* same current/next/until/opensOn logic as windowStatus, over fixedWindows */ }
```

Refactor `windowStatus` so both share one `statusOver(all, date)` helper. `humanWindowStatus` gains an optional `fixed` table argument (or accept a pre-built status) so the 30-day arrival grace still applies.

- [ ] **Step 1:** Tests: Brazil on 2027-01-03 closed, opensOn 2027-01-04; on 2027-02-10 open until 2027-03-02; on 2027-05-01 closed, opensOn 2027-07-19; on 2027-12-20 closed, opensOn 2028-01-04. `isDeadlineRush` works on the fixed status.
- [ ] **Step 2:** Run, FAIL; implement; PASS.
- [ ] **Step 3:** `marketWindowWorld.buildWindowContext`: `ofLeague`, `seat` (`on(day)`) and `countries()` use `fixedWindowStatus(WINDOWS.FIXED[country], day)` when the country has an entry (the seat keeps the career grace). Test in `src/backend/windows.routes.test.ts` or a new small test: a Brazilian league on 2027-05-01 is closed; England unchanged.
- [ ] **Step 4:** `bun test src/Domain/market src/backend/windows.routes.test.ts src/backend/marketWindow.seats.test.ts`
- [ ] **Step 5:** Commit — `feat(brazil): fixed transfer windows`

---

### Task 5: Pure Brazil cup (`brazilCup.ts`)

**Files:**
- Modify: `src/types/calendarTypes.ts` (~95–120)
- Create: `src/Domain/cups/brazilCup.ts`, `src/Domain/cups/brazilCup.test.ts`
- Modify: `src/Domain/finance/prizeConfig.ts` (`CUP_STAGE_SHARE`), every exhaustive switch/record over `CupStageName` (typecheck finds them), i18n `cups.stage.*` (en, pt-BR)

Types:

```ts
export type CupStageName = "preliminary" | "phase1" | "phase2" | "phase3" | "phase4" | "r128" | "r64" | "r32" | "r16" | "qf" | "sf" | "final";
export interface CupStage {
  round: number;            // first round file of the stage
  name: CupStageName;
  date: string;             // first date
  entrants: string[];
  drawn: boolean;
  /** Two-leg stage: both round files and dates (leg 1, leg 2). Absent = one round. */
  rounds?: number[];
  dates?: string[];
}
export interface CupMetaData {
  …today's fields…
  /** "brazil" = the CBF format (`.claude/rules/game/cups.md` → "Copa do Brasil"). Absent = today's cup. */
  format?: "brazil";
  /** Brazil: clubs that join at a stage (first round of the stage → ids), merged in when it is drawn. */
  entries?: Record<number, string[]>;
}
```

Shares (`CUP_STAGE_SHARE`): `phase1` 0.003, `phase2` 0.003, `phase3` 0.003, `phase4` 0.005 (same-size stage). Labels: pt-BR "1ª fase" … "4ª fase", en "First round" … "Fourth round". Brazil phase 5 is named `r32` ("16 avos de final" / "Round of 32").

Plan of the Brazil cup (rounds):

| Stage | name | round(s) | legs | clubs |
|---|---|---|---|---|
| 1 | phase1 | 1 | 1 | 64 (non A–C, ranks 5–68) |
| 2 | phase2 | 2 | 1 | 32 + Série C 20 + 4 invited |
| 3 | phase3 | 3 | 1 | 28 + Série B 20 |
| 4 | phase4 | 4 | 1 | 24 |
| 5 | r32 | 5, 6 | 2 | 12 + Série A 20 |
| r16 | r16 | 7, 8 | 2 | 16 |
| qf | qf | 9, 10 | 2 | 8 |
| sf | sf | 11, 12 | 2 | 4 |
| final | final | 13 | 1, neutral | 2 |

API:

```ts
export interface BrazilCupClubs { serieA: string[]; serieB: string[]; serieC: string[]; others: string[] /* ordered best first */ }
export function brazilCupEntrants(c: BrazilCupClubs): { phase1: string[]; invited: string[] } // invited = others[0..4), phase1 = others[4..68)
export function brazilCupDates(year: number, busy: Set<string>, blocked: Set<string>): string[] // 13 dates: [0]=`${year}-01-06`, phase-5 leg 1 = `${year}-02-24`, [12] = `${year}-12-05`; phases 2–4 between them, r32 leg 2 onwards spread to 12-05 with scheduleStageDates-like rules (Wednesdays, >=3 days apart, never a blocked day; legs of a tie 7+ days apart)
export function generateBrazilCup(args: { year: number; clubs: BrazilCupClubs; tiers: Record<string, number>; busyDates: Set<string>; blockedDates: Set<string>; seedKey: string }): LeagueCalendarResult | null
export function drawNextBrazilStage(meta: LeagueSeasonMeta, round: number, fixtures: Fixture[], seedKey: string): { meta: LeagueSeasonMeta; rounds: RoundFixtures[] } | null
export function brazilCupChampion(meta: LeagueSeasonMeta, finalFixtures: Fixture[]): string | null
```

- `generateBrazilCup`: meta `kind: "cup"`, `cup.format = "brazil"`, `cup.country = "Brazil"`, stages per the table (entrants empty except stage 1, drawn only stage 1), `entries = { 2: [...serieC, ...invited], 3: serieB, 5: serieA }`, `tiers` (A 1, B 2, C 3, others 4), stage 1 drawn with `drawTies` (seed `${seedKey}:1`), writes empty rounds 2..13, the date index for round 1.
- Single-leg stage fixtures: `stageFixtures` of `generateCup.ts` (lower tier hosts, `knockout: true`).
- Two-leg stages: `twoLegFixtures(slug, year, stage, ties, [legRound1, legRound2], [d1, d2], 0)` from `src/Domain/continental/knockout.ts` (leg 1 not knockout, leg 2 knockout with `tieId`/`leg`). The tie's first club hosts leg 1; order ties so the lower-tier club hosts leg 1.
- `drawNextBrazilStage(meta, round, fixtures)`: when `round` is the last round of a stage and the stage is complete (single: `fixtureWinner` on each; two-leg: `tieWinner(leg1, leg2)` for each `tieId`, needs the leg-1 fixtures: take them from the argument `fixtures` of both rounds — the caller passes `round`'s fixtures; read leg 1 via a second parameter `previousRound?: Fixture[]`), the winners plus `entries[nextStage.round]` are drawn (`drawTies`, seed `${seedKey}:${nextRound}`), returning the meta with the next stage drawn and its round file(s). Leg 1 of a two-leg stage completing returns null (the aggregate is filled by advanceDay).
- `brazilCupChampion`: winner of round 13.

Tests (`brazilCup.test.ts`):
- entrants: 156 clubs (20/20/20/96) → phase 1 has 64, invited 4, 28 clubs left out.
- generation: 13 round numbers, stage 1 has 32 fixtures, every fixture date `2027-01-06`, dates strictly increasing, r32 leg 1 = `2027-02-24`, final = `2027-12-05`, no date in `blocked`.
- draw chain with every home team winning: 32 → stage 2 has 28 fixtures (56 clubs) → stage 3 24 fixtures (48) → stage 4 12 fixtures → r32 16 ties (two rounds, 32 fixtures, `tieId` on both, leg 2 `knockout: true`) → r16 8 ties → qf 4 → sf 2 → final 1 fixture `neutral: true` → champion.
- a Série A club never appears before r32; a Série C club first appears in stage 2.

- [ ] Steps: write tests → FAIL → implement → PASS (`bun test src/Domain/cups`) → `bun run typecheck` → commit `feat(cups): pure Copa do Brasil with 128 clubs and two-leg stages`

---

### Task 6: Wire the Brazil cup into the world

**Files:**
- Modify: `src/backend/cupWorld.ts` (`createCountryCup` 104, `advanceCupStages` 140)
- Modify: `src/backend/advanceDay.ts` (leg-2 aggregate ~781–815, cup prizes ~1490–1555, cup regeneration ~3348–3377)
- Modify: `src/Domain/cups/cupRollover.ts` if `countriesToRegenerate` needs the delay
- Test: `src/backend/brazilCup.advanceDay.test.ts` (new; copy the setup of `src/backend/groupsKnockout.advanceDay.test.ts`)

- [ ] **createCountryCup:** when `args.country === "Brazil"`, build `BrazilCupClubs` from the save's squad index (leagues by pyramid tier: tier 1 = serieA, 2 = serieB, 3 = serieC, everything else ordered by `clubLevel` (`continentalWorld.ts:81`, best first)), busy = league busy dates + continental dates of Brazil's clubs + blocked days, then `generateBrazilCup`. Window is fixed (06/01–05/12), not the leagues'. Other countries: unchanged.
- [ ] **advanceCupStages:** for a `format: "brazil"` meta use `drawNextBrazilStage` (pass leg-1 fixtures when the round is leg 2 of a stage) and `brazilCupChampion`; write all returned round files and update the date index for the new rounds (check how `writeRound` + date index are maintained today for drawn cup rounds and do the same).
- [ ] **Leg-2 aggregate (advanceDay ~781):** today the fill only covers continental and groups-knockout (`legScope`). Add cups: before simulating a cup fixture with `leg === 2` and no `aggregate`, compute it from the played leg 1 with `withAggregate` (same as continental), and the leg-1 completion also writes the aggregate into the leg-2 fixtures (mirror whatever the continental path does when leg 1 finishes).
- [ ] **Prizes (~1490–1555):** map a played round to its stage by `stage.round === r || stage.rounds?.includes(r)`; for a two-leg stage pay only on leg 2 and decide the winner with `tieWinner(leg1, leg2)`; the runner-up of the final as today.
- [ ] **Regeneration:** the old Brazil cup ends on 05/12, after Série A (01/12) and the country rollover. Do not archive/regenerate a `format: "brazil"` cup while it has no `championId` and today ≤ its last stage date. Once it has its champion (or the date passed), archive it and create the next year's cup with the year of the leagues. Make sure the Supercopa slug (Task 7) is never mistaken for the country cup (key by slug, not only by `cup.country`).
- [ ] **Titles:** the cup title still goes to `pendingTitles` as `cup:cup_brazil`.
- [ ] **Test:** create a Brazil career save (use the helper of `groupsKnockout.advanceDay.test.ts`), check the cup meta has `format: "brazil"`, 13 rounds, stage 1 on 2027-01-06 with 32 fixtures; advance through 06/01 and the next cup date; stage 2 drawn with 28 fixtures including the Série C clubs.
- [ ] `bun test src/backend/brazilCup.advanceDay.test.ts src/Domain/cups src/backend/cups*.test.ts` (whatever cup tests exist: `ls src/backend | grep -i cup`), `bun run typecheck`, commit `feat(cups): Brazil plays the 128-club Copa do Brasil`

---

### Task 7: Supercopa do Brasil

**Files:**
- Create: `src/Domain/cups/supercup.ts` (+ test)
- Modify: `src/backend/cupWorld.ts` (create), `src/backend/advanceDay.ts` (regenerate with the new Copa, prize, title), `src/Domain/finance/prizeConfig.ts` (`SUPERCUP_PRIZE_SHARE = 0.02`), `src/Domain/world/labels.ts` (`"cup_super_brazil"` → "Supercopa do Brasil" in both languages)

Rules:
- Slug `cup_super_brazil` (so `isCupSlug` treats it as a cup everywhere: rest days, refs, stats). `SUPERCUP_SLUG` constant in `supercup.ts`; `isSupercupSlug(slug)`.
- Meta `kind: "cup"`, `cup: { country: "Brazil", format: undefined, stages: [{ round: 1, name: "final", date: `${year}-01-24`, entrants: [a, b], drawn: true }], byes: [], tiers, championId: null }`, one fixture, `neutral: true`, `knockout: true`.
- Clubs (`supercupClubs(args)`): Série A champion of the previous season vs the Copa champion; same club → Série A runner-up. No stored champions (first season): the two best Série A clubs by `clubLevel`.
- Created when the new Copa do Brasil is created (Task 6 regeneration point) and at `createSave` (first season, with the two best clubs). If 24/01 is before the save's current date, skip it that season.
- Prize: winner gets `SUPERCUP_PRIZE_SHARE × mean Série A broadcasting` (same helper as the cup prize base, `awardClubPrize`). Title `cup:cup_super_brazil` in `pendingTitles`. Archive like a cup (`buildCupArchive`) when the next one is created.
- `countriesToRegenerate` / the cup loop must skip `cup_super_brazil` (it is regenerated only with the Brazil cup).

- [ ] Tests (pure): clubs selection (champions differ / same club / first season). Backend: a Brazil save has `cup_super_brazil` with one fixture on 2027-01-24 between two Série A clubs; after the day it has a champion and a pending title.
- [ ] `bun test src/Domain/cups src/backend/brazilCup.advanceDay.test.ts`, typecheck, commit `feat(cups): Supercopa do Brasil`

---

### Task 8: Screens

**Files:**
- Modify: `src/GameInterface/Components/CupBracket.tsx`, `src/GameInterface/LeagueTableScreen.tsx` (cup selector), i18n en/pt-BR

- [ ] CupBracket: a two-leg stage (`stage.rounds?.length === 2`) lists each tie as two legs with the aggregate (reuse the tie row of `ContinentalView`/`KnockoutTieList`), stage date range; a stage with `cup.entries[stage.round]` shows one line "Entram os clubes da Série C" / "Série B" / "Série A" (pt-BR) and en equivalents; phase names from `cups.stage.phase1..4`.
- [ ] The Cup tab of a Brazilian league offers a second option "Supercopa do Brasil" (`SegmentedTabs compact`) when `cup_super_brazil` exists (404 → hide).
- [ ] `bun run ui:audit --hard` (0 hard), `bun test src/GameInterface`, typecheck, commit `feat(ui): Copa do Brasil phases, two-leg ties and the Supercopa`

---

### Task 9: Season check, conflicts, start kits, release

- [ ] `scripts/serie-d-season.ts`: add checks — every Brazil competition inside its window; no Série A round on Sat/Sun up to 03-07; Copa do Brasil with 128 entrants and a champion; Supercopa played; no club with two games the same day. Run it (`bun scripts/serie-d-season.ts`, long: run in background, one heavy job at a time) and record the output.
- [ ] `bun scripts/fixture-conflicts.ts --league brazil_serie_a` before (main) and after; record the table.
- [ ] Regenerate the runtime world and start kits per `.claude/rules/data/espn-import.md` ("Regenerar": only the last steps are needed: `cp` of `src/example_data` to `src/Data` after `rm -rf src/Data/squads src/Data/logos/espn`, `bun run kits:generate 5`, copy the kits to `src/example_data/startKits/`). Heavy: alone.
- [ ] Changelog 12.62 (`src/Domain/changelog/changelogData.ts`, items with `tab`), "Em breve" updated (estaduais next), `package.json` version 12.62.
- [ ] Docs: `.claude/rules/game/cups.md` (section "Copa do Brasil (12.62)" and "Supercopa"), `serie-d.md` (dates), `transfer-windows.md` (fixed windows), `.claude/rules/data/openfootball-import.md` (career start 01-06), `docs/ROADMAP.md` if it lists the stage.
- [ ] `bun run typecheck`, `bun test src/GameInterface/changelog`, commit `chore: 12.62 changelog, docs, start kits`
