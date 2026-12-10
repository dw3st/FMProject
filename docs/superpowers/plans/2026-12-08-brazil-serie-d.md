# Série D do Brasileirão Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `brazil_serie_d` (96 clubs, tier 4 of Brazil) with a new league format (16 regional groups of 6, then a two-legged knockout from the last 64), its 4 semifinalists promoted and 4 clubs relegated from Série C, in new careers and in running saves.

**Architecture:** The groups and the knockout live in one league folder (`leagues/brazil_serie_d`): rounds 1–10 are the groups, rounds 11–22 the six knockout stages (two legs each). The meta carries `format: "groups_knockout"` and a `groupsKnockout` block (groups, stages, seeds, semifinalists, champion), in the same mould as the continental meta. Pure logic sits in `src/Domain/groupsKnockout/`: the group draw, the season calendar, the progress (one call per played round, like `advanceContinental`) and the final order. The final order feeds the country rollover, so `planPromotionRelegation` promotes the 4 semifinalists unchanged. The clubs and squads are generated offline by a data script at the end of the world chain.

**Tech Stack:** Bun, TypeScript, React 19, `bun test`.

Spec: `docs/superpowers/specs/2026-12-08-brazil-serie-d-design.md`.

**Deviation from the spec (recorded here and in the rules doc).** Stadium names and capacities come from the curated file, filled by hand from Wikipedia while the club list is curated. There is no Wikidata pipeline. A club without a stadium falls back to the generated municipal stadium.

**Running saves (spec "Mundos existentes").** The first Brazil rollover that sees the Série D missing creates it. In that rollover no Série D games were played, so the 4 clubs promoted to Série C are the 4 strongest by `clubLevel`. This is recorded in the rules doc.

---

## File structure

| File | Responsibility |
|---|---|
| `src/types/calendarTypes.ts` (modify) | `LeagueFormat`, `GkStageName`, `GroupsKnockoutStage`, `GroupsKnockoutMeta`; `LeagueSeasonMeta.format` / `.groupsKnockout` |
| `src/Domain/season/leagueScheduleConfig.ts` (modify) | `LeagueScheduleConfig.format?` |
| `src/Domain/groupsKnockout/config.ts` | `GROUPS_KNOCKOUT` constants: group size, qualifiers per group, stage list |
| `src/Domain/groupsKnockout/groupsDraw.ts` (+test) | `STATE_ORDER`, `drawRegionalGroups` |
| `src/Domain/groupsKnockout/season.ts` (+test) | `buildGroupsKnockoutSeason` → `LeagueCalendarResult` |
| `src/Domain/groupsKnockout/seeding.ts` (+test) | `rankQualifiers`, `bracketSlotOrder` |
| `src/Domain/groupsKnockout/progress.ts` (+test) | `advanceGroupsKnockout` |
| `src/Domain/groupsKnockout/finalOrder.ts` (+test) | `groupsKnockoutFinalOrder`, `reorderRows` |
| `src/Domain/season/buildSeasonCalendar.ts` (+test) | Dispatcher: groups-knockout or round robin |
| `src/Domain/world/clubStates.ts` | `clubStateOf(id)` reading `@/Data/clubStates.json` |
| `src/Domain/season/computeStandings.ts` (modify) | Ignore knockout fixtures (`tieId`) |
| `src/Domain/calendar/rescheduling.ts` (modify) | Fixtures with `tieId` never move |
| `src/backend/groupsKnockoutWorld.ts` | E/S: `advanceGroupsKnockoutStages`, `groupsKnockoutView`, `finalOrderStandings` |
| `src/backend/newLeagueWorld.ts` (+test) | `ensurePyramidLeagues`: create a missing pyramid league at its country's rollover |
| `src/backend/SaveService.ts`, `src/Domain/season/seasonTransition.ts`, `src/backend/advanceDay.ts` (modify) | Use the dispatcher, hook the stage progress, final order at the rollover, create missing leagues |
| `src/backend/awardsWorld.ts`, `src/backend/pressWorld.ts` (modify) | Awards count only group rounds; no run-in press on knockout fixtures |
| `src/backend/routes.ts` (modify) | `GET /api/saves/:id/leagues/:slug/groups-knockout` |
| `src/GameInterface/Components/GroupsKnockoutView.tsx` | Groups and bracket of a groups-knockout league |
| `src/GameInterface/LeagueTableScreen.tsx` (modify) | Show the view on the Table tab of such a league |
| `data_process/curated/brazilSerieD.json` | The 96 clubs (curated by hand) |
| `data_process/curated/brazilClubStates.json` | State (UF) of the 60 Brazilian clubs already in the world |
| `scripts/brazil/serieD.ts` (+test) | Pure: club → `Squad`, line levels, finances |
| `scripts/brazil/applySerieD.ts` | Writes squads, leagueData, leagueSchedules, pyramids, databases, clubStates into `src/example_data` |
| `.claude/rules/game/serie-d.md` | Rules doc |
| `src/Domain/changelog/changelogData.ts`, `package.json` | 12.60 |

---

### Task 1: Types and constants

**Files:**
- Modify: `src/types/calendarTypes.ts` (next to `LeagueSeasonMeta`, line ~198)
- Modify: `src/Domain/season/leagueScheduleConfig.ts:3-15`
- Create: `src/Domain/groupsKnockout/config.ts`

- [ ] **Step 1: Add the types**

In `src/types/calendarTypes.ts`, before `LeagueSeasonMeta`:

```ts
/** A league that is not a plain double round robin. */
export type LeagueFormat = "groups_knockout";

/** Knockout stages of a groups-knockout league, first to last. */
export type GkStageName = "r64" | "r32" | "r16" | "qf" | "sf" | "final";

export interface GroupsKnockoutStage {
  name:   GkStageName;
  rounds: [number, number];   // leg 1, leg 2
  dates:  [string, string];
  drawn:  boolean;
}

export interface GroupsKnockoutMeta {
  groups:        { name: string; clubs: string[] }[];
  groupRounds:   number[];               // 1..10
  stages:        GroupsKnockoutStage[];
  seeds:         Record<string, number>; // 1..64, set when the groups end
  semifinalists: string[];               // set when the quarterfinals end
  finalists:     string[];               // set when the semifinals end
  championId:    string | null;
}
```

Inside `LeagueSeasonMeta`, after `youth?`:

```ts
  /** Absent = double round robin. */
  format?:        LeagueFormat;
  groupsKnockout?: GroupsKnockoutMeta;
```

- [ ] **Step 2: Add `format` to the schedule config**

In `LeagueScheduleConfig` (`leagueScheduleConfig.ts`), add:

```ts
  /** Absent = double round robin. */
  format?: LeagueFormat;
```

and `import type { LeagueFormat } from "@/types/calendarTypes";`.

- [ ] **Step 3: Create the constants**

`src/Domain/groupsKnockout/config.ts`:

```ts
import type { GkStageName } from "@/types/calendarTypes";

export const GROUPS_KNOCKOUT = {
  /** Clubs per group. */
  GROUP_SIZE: 6,
  /** Clubs per group that reach the knockout. */
  QUALIFY: 4,
  /** Knockout stages, first to last (64 → 1). */
  STAGES: ["r64", "r32", "r16", "qf", "sf", "final"] as readonly GkStageName[],
  /** Clubs promoted (the semifinalists). */
  PROMOTED: 4,
} as const;

/** Group rounds for a group of `size` clubs (double round robin). */
export function groupRoundCount(size: number): number {
  return (size - 1) * 2;
}
```

- [ ] **Step 4: Typecheck**

Run: `bun run typecheck`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add src/types/calendarTypes.ts src/Domain/season/leagueScheduleConfig.ts src/Domain/groupsKnockout/config.ts
git commit -m "feat(serie-d): groups-knockout league types"
```

---

### Task 2: Regional group draw

**Files:**
- Create: `src/Domain/groupsKnockout/groupsDraw.ts`
- Test: `src/Domain/groupsKnockout/groupsDraw.test.ts`

The states are ordered along a geographic path, so consecutive states are neighbours. Clubs are sorted by (state position, a hash of id + season) and cut into groups of 6. Clubs of one state mostly end up together, and the order inside a state changes each season.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, test } from "bun:test";
import { drawRegionalGroups, STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";

const ids = Array.from({ length: 96 }, (_, i) => `c${i}`);
const stateOf = (id: string) => STATE_ORDER[Number(id.slice(1)) % STATE_ORDER.length]!;

describe("drawRegionalGroups", () => {
  test("16 groups of 6, every club once", () => {
    const groups = drawRegionalGroups(ids, stateOf, 6, "s:2027");
    expect(groups).toHaveLength(16);
    expect(groups.every((g) => g.clubs.length === 6)).toBe(true);
    expect(new Set(groups.flatMap((g) => g.clubs)).size).toBe(96);
    expect(groups[0]!.name).toBe("A");
    expect(groups[15]!.name).toBe("P");
  });

  test("deterministic per key, different across seasons", () => {
    const a = drawRegionalGroups(ids, stateOf, 6, "s:2027");
    expect(drawRegionalGroups(ids, stateOf, 6, "s:2027")).toEqual(a);
    expect(drawRegionalGroups(ids, stateOf, 6, "s:2028")).not.toEqual(a);
  });

  test("states follow the path: group A starts in the north, group P ends in the south", () => {
    const groups = drawRegionalGroups(ids, stateOf, 6, "s:2027");
    const first = STATE_ORDER.indexOf(stateOf(groups[0]!.clubs[0]!));
    const last = STATE_ORDER.indexOf(stateOf(groups[15]!.clubs[5]!));
    expect(first).toBeLessThan(last);
  });

  test("an unknown state goes to the end", () => {
    const groups = drawRegionalGroups([...ids.slice(0, 95), "zz"], (id) => (id === "zz" ? "" : stateOf(id)), 6, "k");
    expect(groups[15]!.clubs.at(-1)).toBe("zz");
  });

  test("throws when the count is not a multiple of the group size", () => {
    expect(() => drawRegionalGroups(ids.slice(0, 95), stateOf, 6, "k")).toThrow();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `bun test src/Domain/groupsKnockout/groupsDraw.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

```ts
import { mulberry32, seedFrom } from "@/Domain/rng";

/** Brazilian states (UF) along a north → south path; neighbours sit next to each other. */
export const STATE_ORDER: readonly string[] = [
  "AM", "RR", "AP", "PA", "AC", "RO", "TO", "MA", "PI", "CE", "RN", "PB", "PE", "AL", "SE", "BA",
  "MT", "MS", "GO", "DF", "MG", "ES", "RJ", "SP", "PR", "SC", "RS",
];

const GROUP_NAMES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Regional groups: clubs sorted by state along `STATE_ORDER` (unknown states last), then by a draw of
 * `seedKey` + id inside the state, cut into groups of `size`. Deterministic per `seedKey`.
 */
export function drawRegionalGroups(
  clubIds: readonly string[],
  stateOf: (id: string) => string,
  size: number,
  seedKey: string,
): { name: string; clubs: string[] }[] {
  if (clubIds.length % size !== 0) {
    throw new Error(`drawRegionalGroups: ${clubIds.length} clubs is not a multiple of ${size}`);
  }
  const rank = (id: string) => {
    const i = STATE_ORDER.indexOf(stateOf(id));
    return i < 0 ? STATE_ORDER.length : i;
  };
  const draw = new Map(clubIds.map((id) => [id, mulberry32(seedFrom(`${seedKey}:${id}`))()]));
  const sorted = [...clubIds].sort(
    (a, b) => rank(a) - rank(b) || draw.get(a)! - draw.get(b)! || a.localeCompare(b),
  );
  const groups: { name: string; clubs: string[] }[] = [];
  for (let g = 0; g * size < sorted.length; g++) {
    groups.push({ name: GROUP_NAMES[g] ?? `G${g + 1}`, clubs: sorted.slice(g * size, (g + 1) * size) });
  }
  return groups;
}
```

Check that `mulberry32` and `seedFrom` are exported from `@/Domain/rng` (`project-structure.md` says they are). If `seedFrom` lives in `@/Domain/cups/cupIds`, import it from there.

- [ ] **Step 4: Run the test to see it pass**

Run: `bun test src/Domain/groupsKnockout/groupsDraw.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/Domain/groupsKnockout/groupsDraw.ts src/Domain/groupsKnockout/groupsDraw.test.ts
git commit -m "feat(serie-d): regional group draw"
```

---

### Task 3: Season calendar of a groups-knockout league

**Files:**
- Create: `src/Domain/groupsKnockout/season.ts`
- Test: `src/Domain/groupsKnockout/season.test.ts`

The function draws the groups, writes the 10 group rounds (`firstLegPairings` per group, second leg mirrored) and pre-writes 12 empty knockout rounds, filled in later. All 22 rounds are dated with `placeRoundsAroundBlocks`, and the date index covers all 22.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, test } from "bun:test";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";
import { STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";
import type { LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";

const config: LeagueScheduleConfig = {
  slug: "brazil_serie_d", seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false,
  matchDays: [3, 6, 0], baseWeekOffset: 2, format: "groups_knockout",
};
const ids = Array.from({ length: 96 }, (_, i) => `c${i}`);
const stateOf = (id: string) => STATE_ORDER[Number(id.slice(1)) % STATE_ORDER.length]!;

describe("buildGroupsKnockoutSeason", () => {
  const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "save:brazil_serie_d:2027" });
  const gk = res.meta.groupsKnockout!;

  test("22 rounds: 10 of groups, 12 of knockout", () => {
    expect(res.meta.totalRounds).toBe(22);
    expect(res.meta.format).toBe("groups_knockout");
    expect(gk.groupRounds).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(gk.stages.map((s) => s.name)).toEqual(["r64", "r32", "r16", "qf", "sf", "final"]);
    expect(gk.stages[0]!.rounds).toEqual([11, 12]);
    expect(gk.stages[5]!.rounds).toEqual([21, 22]);
    expect(gk.stages.every((s) => !s.drawn)).toBe(true);
  });

  test("each group round has 48 games, each club plays every group mate twice", () => {
    for (let r = 1; r <= 10; r++) expect(res.rounds[r - 1]!.fixtures).toHaveLength(48);
    const games = res.rounds.slice(0, 10).flatMap((r) => r.fixtures);
    for (const g of gk.groups) {
      for (const a of g.clubs) {
        const mine = games.filter((f) => f.home === a || f.away === a);
        expect(mine).toHaveLength(10);
        expect(mine.every((f) => g.clubs.includes(f.home) && g.clubs.includes(f.away))).toBe(true);
        expect(mine.filter((f) => f.home === a)).toHaveLength(5);
      }
    }
  });

  test("knockout rounds are empty but dated in the index; dates ascend", () => {
    for (let r = 11; r <= 22; r++) expect(res.rounds[r - 1]!.fixtures).toHaveLength(0);
    const dates = [...gk.stages.flatMap((s) => s.dates)];
    expect(Object.values(res.dateIndex).flat().sort((a, b) => a - b)).toEqual(
      Array.from({ length: 22 }, (_, i) => i + 1),
    );
    expect([...dates].sort()).toEqual(dates);
    expect(dates[0]! > res.rounds[9]!.fixtures[0]!.date).toBe(true);
  });

  test("fixtures belong to the league, ids unique", () => {
    const all = res.rounds.flatMap((r) => r.fixtures);
    expect(all.every((f) => f.competition === "brazil_serie_d" && !f.played)).toBe(true);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `bun test src/Domain/groupsKnockout/season.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement**

```ts
import { firstLegPairings, placeRoundsAroundBlocks } from "@/Domain/season/generateCalendar";
import { generateRestDays } from "@/Domain/season/generateRestDays";
import { leagueSeasonEnd, leagueSeasonStart, type LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";
import { drawRegionalGroups } from "@/Domain/groupsKnockout/groupsDraw";
import { GROUPS_KNOCKOUT, groupRoundCount } from "@/Domain/groupsKnockout/config";
import type {
  Fixture, GroupsKnockoutStage, LeagueCalendarResult, LeagueDateIndex, LeagueSeasonMeta, RoundFixtures,
} from "@/types/calendarTypes";

export interface GroupsKnockoutSeasonOpts {
  stateOf:    (id: string) => string;
  shuffleKey: string;
  blocked?:   ReadonlySet<string>;
}

/** A whole season of a groups-knockout league: groups drawn, group rounds written, knockout rounds dated and empty. */
export function buildGroupsKnockoutSeason(
  config: LeagueScheduleConfig,
  teamIds: readonly string[],
  year: number,
  opts: GroupsKnockoutSeasonOpts,
): LeagueCalendarResult {
  const size = GROUPS_KNOCKOUT.GROUP_SIZE;
  const groups = drawRegionalGroups(teamIds, opts.stateOf, size, `groups:${opts.shuffleKey}`);
  const groupRoundsN = groupRoundCount(size);
  const totalRounds = groupRoundsN + GROUPS_KNOCKOUT.STAGES.length * 2;

  const start = leagueSeasonStart(config, year);
  const end = leagueSeasonEnd(config, year);
  const dates = placeRoundsAroundBlocks(totalRounds, start, end, config, opts.blocked ?? new Set());

  const byRound = new Map<number, Fixture[]>();
  let seq = 0;
  for (const g of groups) {
    const firstLeg = firstLegPairings(g.clubs);
    const legs = [...firstLeg, ...firstLeg.map((round) => round.map(([h, a]) => [a, h] as [string, string]))];
    legs.forEach((pairs, i) => {
      const round = i + 1;
      const list = byRound.get(round) ?? [];
      for (const [home, away] of pairs) {
        seq++;
        list.push({
          id: `fix_${String(seq).padStart(4, "0")}`, date: dates[i]!, competition: config.slug, round,
          home, away, played: false, result: null,
        });
      }
      byRound.set(round, list);
    });
  }

  const rounds: RoundFixtures[] = [];
  for (let r = 1; r <= totalRounds; r++) rounds.push({ leagueSlug: config.slug, round: r, fixtures: byRound.get(r) ?? [] });

  const dateIndex: LeagueDateIndex = {};
  dates.forEach((d, i) => { (dateIndex[d] ??= []).push(i + 1); });

  const stages: GroupsKnockoutStage[] = GROUPS_KNOCKOUT.STAGES.map((name, i) => {
    const r1 = groupRoundsN + i * 2 + 1;
    return { name, rounds: [r1, r1 + 1], dates: [dates[r1 - 1]!, dates[r1]!], drawn: false };
  });

  const meta: LeagueSeasonMeta = {
    leagueSlug: config.slug, year, start, end, totalRounds,
    restDays: generateRestDays(rounds.flatMap((r) => r.fixtures)),
    format: "groups_knockout",
    groupsKnockout: {
      groups, groupRounds: Array.from({ length: groupRoundsN }, (_, i) => i + 1), stages,
      seeds: {}, semifinalists: [], finalists: [], championId: null,
    },
  };
  return { meta, rounds, dateIndex };
}
```

Before writing this, confirm three things and fix the imports and calls if needed:
- the exact signatures of `leagueSeasonStart` and `leagueSeasonEnd` (`leagueScheduleConfig.ts:21-26`);
- the `generateRestDays` export (`generateCalendar.ts:~289` calls it);
- that `placeRoundsAroundBlocks(rounds: number, …)` takes a count.

The explore report gave it as `placeRoundsAroundBlocks(rounds, start, end, config, blocked): string[]`.

- [ ] **Step 4: Run the test to see it pass**

Run: `bun test src/Domain/groupsKnockout/season.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/Domain/groupsKnockout/season.ts src/Domain/groupsKnockout/season.test.ts
git commit -m "feat(serie-d): groups-knockout season calendar"
```

---

### Task 4: Seeding and bracket order

**Files:**
- Create: `src/Domain/groupsKnockout/seeding.ts`
- Test: `src/Domain/groupsKnockout/seeding.test.ts`

The 64 qualifiers are seeded 1..64: group position first (every group winner ahead of every runner-up), then points, goal difference, goals, id. They are placed in standard bracket order, so that 1 and 2 can only meet in the final. `bracketTies` (`leaguePhase.ts:296`) then pairs consecutive clubs, and the better seed hosts the second leg.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, test } from "bun:test";
import { bracketSlotOrder, rankQualifiers } from "@/Domain/groupsKnockout/seeding";
import type { Fixture } from "@/types/calendarTypes";

const played = (home: string, away: string, h: number, a: number, round = 1): Fixture => ({
  id: `${home}-${away}-${round}`, date: "2027-03-01", competition: "x", round, home, away, played: true,
  result: { home: h, away: a },
} as Fixture);

describe("bracketSlotOrder", () => {
  test("standard order for 8", () => {
    expect(bracketSlotOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });
  test("64 slots, each seed once, 1 and 2 in opposite halves", () => {
    const o = bracketSlotOrder(64);
    expect(new Set(o).size).toBe(64);
    expect(o.indexOf(1) < 32).toBe(true);
    expect(o.indexOf(2) >= 32).toBe(true);
    expect(o.slice(0, 2)).toEqual([1, 64]);
  });
});

describe("rankQualifiers", () => {
  test("group winners first, then by points; top `qualify` of each group", () => {
    const groups = [{ name: "A", clubs: ["a1", "a2", "a3"] }, { name: "B", clubs: ["b1", "b2", "b3"] }];
    const fixtures = [
      played("a1", "a2", 3, 0), played("a1", "a3", 1, 0), played("a2", "a3", 2, 2),
      played("b1", "b2", 1, 1), played("b1", "b3", 5, 0), played("b2", "b3", 0, 1),
    ];
    // A: a1 6, a2 1, a3 1. B: b1 4, b3 3, b2 1.
    const seeds = rankQualifiers(groups, fixtures, 2);
    expect(seeds).toEqual(["a1", "b1", "b3", "a2"]);
  });
});
```

The test leaves two fields out of `result` (pens etc.). Check the `Fixture.result` shape in `calendarTypes.ts:11-46`, adjust the helper and keep the cast. In group A, a2 and a3 are level on 1 point and goal difference; head-to-head was 2–2. Order: a2 has gf 2 and gd −3; a3 has gf 2 and gd −2 (lost 1–0 to a1, drew 2–2), so a3 should lead by goal difference. Compute the expected seed list from `groupTable` itself when writing the test (`groupTable(["a1","a2","a3"], fixtures)`), so the test asserts the rule, not hand arithmetic. Expected rule: `[winner A or B by pts, …]`.

Write the assertion as:

```ts
    const tA = groupTable(groups[0]!.clubs, fixtures);
    const tB = groupTable(groups[1]!.clubs, fixtures);
    expect(seeds.slice(0, 2)).toEqual(["a1", "b1"]);          // winners, a1 has more points
    expect(seeds.slice(2)).toEqual([tB[1]!.squadId, tA[1]!.squadId].sort((x, y) => {
      const rx = [...tA, ...tB].find((r) => r.squadId === x)!;
      const ry = [...tA, ...tB].find((r) => r.squadId === y)!;
      return ry.pts - rx.pts || ry.gd - rx.gd || ry.gf - rx.gf || x.localeCompare(y);
    }));
```

with `import { groupTable } from "@/Domain/continental/groupTable";`.

- [ ] **Step 2: Run it to see it fail**

Run: `bun test src/Domain/groupsKnockout/seeding.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
import { groupTable, type GroupRow } from "@/Domain/continental/groupTable";
import type { Fixture } from "@/types/calendarTypes";

/** Standard bracket order of seeds 1..n (n a power of two): [1, n, n/2, n/2+1, …]. */
export function bracketSlotOrder(n: number): number[] {
  let order = [1];
  while (order.length < n) {
    const size = order.length * 2;
    order = order.flatMap((s) => [s, size + 1 - s]);
  }
  return order;
}

/** The `qualify` best of each group, ranked: group position, points, goal difference, goals, id. */
export function rankQualifiers(
  groups: readonly { clubs: string[] }[],
  groupFixtures: readonly Fixture[],
  qualify: number,
): string[] {
  const rows: { row: GroupRow; pos: number }[] = [];
  for (const g of groups) {
    groupTable(g.clubs, groupFixtures as Fixture[]).slice(0, qualify).forEach((row, i) => rows.push({ row, pos: i }));
  }
  rows.sort((x, y) =>
    x.pos - y.pos || y.row.pts - x.row.pts || y.row.gd - x.row.gd || y.row.gf - x.row.gf
    || x.row.squadId.localeCompare(y.row.squadId));
  return rows.map((r) => r.row.squadId);
}
```

- [ ] **Step 4: Run the test to see it pass**

Run: `bun test src/Domain/groupsKnockout/seeding.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/Domain/groupsKnockout/seeding.ts src/Domain/groupsKnockout/seeding.test.ts
git commit -m "feat(serie-d): qualifier seeding and bracket order"
```

---

### Task 5: Stage progress

**Files:**
- Create: `src/Domain/groupsKnockout/progress.ts`
- Test: `src/Domain/groupsKnockout/progress.test.ts`

This is called once per played round, in ascending round order. It follows the pattern of `advanceContinental` (`continentalProgress.ts:101`):
- groups complete → seeds → round of 64 drawn;
- leg 1 complete → aggregate written on leg 2;
- leg 2 complete → winners → next stage drawn (semifinalists, finalists, champion recorded).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, test } from "bun:test";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";
import { advanceGroupsKnockout } from "@/Domain/groupsKnockout/progress";
import { STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";

const config = {
  slug: "brazil_serie_d", seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false,
  matchDays: [3, 6, 0], baseWeekOffset: 2, format: "groups_knockout" as const,
};
const ids = Array.from({ length: 96 }, (_, i) => `c${String(i).padStart(2, "0")}`);
const stateOf = (id: string) => STATE_ORDER[Number(id.slice(1)) % STATE_ORDER.length]!;

/** Home side wins by the lower id (deterministic); a second leg never needs penalties. */
function playRound(fixtures: Fixture[]): Fixture[] {
  return fixtures.map((f) => ({ ...f, played: true, result: f.home < f.away ? { home: 2, away: 0 } : { home: 0, away: 1 } } as Fixture));
}

function runSeason() {
  const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
  let meta: LeagueSeasonMeta = res.meta;
  const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
  for (let r = 1; r <= 22; r++) {
    rounds.set(r, playRound(rounds.get(r)!));
    const out = advanceGroupsKnockout(meta, rounds, r, "save:2027:brazil_serie_d");
    if (out) {
      meta = out.meta;
      for (const w of out.writes) rounds.set(w.round, w.fixtures);
    }
  }
  return { meta, rounds };
}

describe("advanceGroupsKnockout", () => {
  test("a whole season: 64 → 32 → … → champion, 4 semifinalists", () => {
    const { meta, rounds } = runSeason();
    const gk = meta.groupsKnockout!;
    expect(Object.keys(gk.seeds)).toHaveLength(64);
    expect(rounds.get(11)!).toHaveLength(32);
    expect(rounds.get(13)!).toHaveLength(16);
    expect(rounds.get(21)!).toHaveLength(1);
    expect(gk.stages.every((s) => s.drawn)).toBe(true);
    expect(gk.semifinalists).toHaveLength(4);
    expect(gk.finalists).toHaveLength(2);
    expect(gk.finalists.every((c) => gk.semifinalists.includes(c))).toBe(true);
    expect(gk.finalists).toContain(gk.championId);
  });

  test("leg 2 carries the aggregate of leg 1; better seed hosts leg 2", () => {
    const { meta, rounds } = runSeason();
    const seeds = meta.groupsKnockout!.seeds;
    for (const f of rounds.get(12)!) {
      expect(f.aggregate).toBeDefined();
      expect(f.knockout).toBe(true);
      expect(seeds[f.home]!).toBeLessThan(seeds[f.away]!);
    }
  });

  test("nothing happens before the last group round", () => {
    const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
    const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
    rounds.set(1, playRound(rounds.get(1)!));
    expect(advanceGroupsKnockout(res.meta, rounds, 1, "s")).toBeNull();
  });

  test("an undecided tie (level, no penalties) stops with an event", () => {
    const res = buildGroupsKnockoutSeason(config, ids, 2027, { stateOf, shuffleKey: "k" });
    let meta = res.meta;
    const rounds = new Map(res.rounds.map((r) => [r.round, r.fixtures]));
    for (let r = 1; r <= 11; r++) {
      rounds.set(r, playRound(rounds.get(r)!));
      const out = advanceGroupsKnockout(meta, rounds, r, "s");
      if (out) { meta = out.meta; for (const w of out.writes) rounds.set(w.round, w.fixtures); }
    }
    // leg 2 mirrors leg 1 exactly → aggregate level, no decider
    rounds.set(12, rounds.get(12)!.map((f) => ({ ...f, played: true, result: { home: 2, away: 0 } } as Fixture)));
    const out = advanceGroupsKnockout(meta, rounds, 12, "s")!;
    expect(out.events.some((e) => e.kind === "undecidedTie")).toBe(true);
    expect(out.meta.groupsKnockout!.stages[1]!.drawn).toBe(false);
  });
});
```

In the undecided test, leg 1 was "home wins 2–0 when home < away" and leg 2 swaps the hosts. Make sure the leg-2 result levels the aggregate: if leg 1 gave the leg-1 home side 2–0, leg 2 must give the leg-2 home side (the other club) 2–0. Setting every leg-2 result to `home 2 away 0` does exactly that only if every leg-1 home side won 2–0. With the `playRound` rule, some leg-1 results are 0–1. Write the round-12 override from the leg-1 results instead:

```ts
    const leg1 = new Map(rounds.get(11)!.map((f) => [f.tieId, f]));
    rounds.set(12, rounds.get(12)!.map((f) => {
      const l1 = leg1.get(f.tieId)!;
      return { ...f, played: true, result: { home: l1.result!.home, away: l1.result!.away } } as Fixture;
    }));
```

Leg 1 home X scored h; leg 2 home Y scores the same h, so the aggregate is level.

- [ ] **Step 2: Run it to see it fail**

Run: `bun test src/Domain/groupsKnockout/progress.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
import { tieWinner, twoLegFixtures, withAggregate, type KnockoutTie } from "@/Domain/continental/knockout";
import { bracketTies } from "@/Domain/continental/leaguePhase";
import { bracketSlotOrder, rankQualifiers } from "@/Domain/groupsKnockout/seeding";
import { GROUPS_KNOCKOUT } from "@/Domain/groupsKnockout/config";
import type { Fixture, GroupsKnockoutMeta, LeagueSeasonMeta, RoundFixtures } from "@/types/calendarTypes";

export type GroupsKnockoutEvent =
  | { kind: "drawn"; stage: string }
  | { kind: "undecidedTie"; stage: string; tieId: string }
  | { kind: "champion"; squadId: string };

export interface GroupsKnockoutAdvance {
  meta:   LeagueSeasonMeta;
  writes: RoundFixtures[];
  events: GroupsKnockoutEvent[];
}

const allPlayed = (fx: readonly Fixture[] | undefined) => !!fx && fx.length > 0 && fx.every((f) => f.played && f.result);

/** Ties of a stage in tie order (the `_n` suffix of `tieId`). */
function tieOrder(leg1: readonly Fixture[]): Fixture[] {
  const n = (f: Fixture) => Number(f.tieId?.split("_").at(-1) ?? 0);
  return [...leg1].sort((a, b) => n(a) - n(b));
}

function draw(meta: LeagueSeasonMeta, gk: GroupsKnockoutMeta, stageIndex: number, ties: KnockoutTie[]): RoundFixtures[] {
  const stage = gk.stages[stageIndex]!;
  const fx = twoLegFixtures(meta.leagueSlug, meta.year, stage.name, ties, [...stage.rounds], [...stage.dates]);
  stage.drawn = true;
  return stage.rounds.map((round) => ({ leagueSlug: meta.leagueSlug, round, fixtures: fx.filter((f) => f.round === round) }));
}

/** Advances the knockout after `playedRound` was played. Null when nothing changes. */
export function advanceGroupsKnockout(
  meta: LeagueSeasonMeta,
  roundsById: ReadonlyMap<number, Fixture[]>,
  playedRound: number,
  _seedKey: string,
): GroupsKnockoutAdvance | null {
  const src = meta.groupsKnockout;
  if (!src) return null;
  const gk: GroupsKnockoutMeta = structuredClone(src);
  const next: LeagueSeasonMeta = { ...meta, groupsKnockout: gk };
  const writes: RoundFixtures[] = [];
  const events: GroupsKnockoutEvent[] = [];

  // Groups → round of 64
  if (gk.groupRounds.includes(playedRound)) {
    if (gk.stages[0]!.drawn || !gk.groupRounds.every((r) => allPlayed(roundsById.get(r)))) return null;
    const groupFx = gk.groupRounds.flatMap((r) => roundsById.get(r) ?? []);
    const ranked = rankQualifiers(gk.groups, groupFx, GROUPS_KNOCKOUT.QUALIFY);
    gk.seeds = Object.fromEntries(ranked.map((id, i) => [id, i + 1]));
    const slotted = bracketSlotOrder(ranked.length).map((s) => ranked[s - 1]!);
    writes.push(...draw(next, gk, 0, bracketTies(gk.seeds, slotted)));
    events.push({ kind: "drawn", stage: gk.stages[0]!.name });
    return { meta: next, writes, events };
  }

  const si = gk.stages.findIndex((s) => s.rounds.includes(playedRound));
  if (si < 0) return null;
  const stage = gk.stages[si]!;
  const [r1, r2] = stage.rounds;

  // Leg 1 → aggregate on leg 2
  if (playedRound === r1) {
    const leg1 = roundsById.get(r1);
    if (!allPlayed(leg1)) return null;
    const byTie = new Map(leg1!.map((f) => [f.tieId, f]));
    writes.push({
      leagueSlug: meta.leagueSlug, round: r2,
      fixtures: (roundsById.get(r2) ?? []).map((f) => withAggregate(f, byTie.get(f.tieId)!)),
    });
    return { meta: next, writes, events };
  }

  // Leg 2 → winners → next stage
  const leg1 = roundsById.get(r1);
  const leg2 = roundsById.get(r2);
  if (!allPlayed(leg1) || !allPlayed(leg2)) return null;
  const leg2ByTie = new Map(leg2!.map((f) => [f.tieId, f]));
  const winners: string[] = [];
  for (const l1 of tieOrder(leg1!)) {
    const w = tieWinner(l1, leg2ByTie.get(l1.tieId)!);
    if (!w) {
      events.push({ kind: "undecidedTie", stage: stage.name, tieId: l1.tieId ?? "" });
      return { meta: next, writes, events };
    }
    winners.push(w);
  }

  if (stage.name === "qf") gk.semifinalists = winners;
  if (stage.name === "sf") gk.finalists = winners;
  if (stage.name === "final") {
    gk.championId = winners[0]!;
    events.push({ kind: "champion", squadId: winners[0]! });
    return { meta: next, writes, events };
  }
  writes.push(...draw(next, gk, si + 1, bracketTies(gk.seeds, winners)));
  events.push({ kind: "drawn", stage: gk.stages[si + 1]!.name });
  return { meta: next, writes, events };
}
```

`tieWinner(leg1, leg2)` (`knockout.ts:200`) reads the aggregate and the leg-2 penalties. If its argument order differs, follow its doc comment. `withAggregate(leg2, leg1)` order is confirmed by the explore report (`knockout.ts:181`). Drop the unused `_seedKey` parameter if nothing needs a draw. Keep it only if the backend wrapper passes one for symmetry with `advanceContinental`; otherwise remove it from the signature and the test.

- [ ] **Step 4: Run the test to see it pass**

Run: `bun test src/Domain/groupsKnockout/progress.test.ts`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/Domain/groupsKnockout/progress.ts src/Domain/groupsKnockout/progress.test.ts
git commit -m "feat(serie-d): knockout stage progress"
```

---

### Task 6: Final order (for the rollover)

**Files:**
- Create: `src/Domain/groupsKnockout/finalOrder.ts`
- Test: `src/Domain/groupsKnockout/finalOrder.test.ts`

The final order is:
- champion, runner-up;
- the semifinal losers by seed, then the quarterfinal losers by seed, and so on down to the round-of-64 losers;
- then the clubs that never qualified, by group position, points, goal difference, goals, id.

The first 4 are therefore always the semifinalists. With nothing played (a league created at the rollover), the order is the clubs' `level` descending.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, test } from "bun:test";
import { groupsKnockoutFinalOrder, reorderRows } from "@/Domain/groupsKnockout/finalOrder";
import type { StandingRow } from "@/types/calendarTypes";

describe("groupsKnockoutFinalOrder", () => {
  test("champion, runner-up, semifinal losers by seed, then the rest", () => {
    const meta = {
      groups: [{ name: "A", clubs: ["a", "b", "c", "d", "e", "f"] }], groupRounds: [1], stages: [],
      seeds: { a: 3, b: 1, c: 2, d: 4 }, semifinalists: ["a", "b", "c", "d"], finalists: ["a", "c"], championId: "c",
      knockoutLosers: [],
    };
    const order = groupsKnockoutFinalOrder(meta as never, [], () => 0);
    expect(order.slice(0, 4)).toEqual(["c", "a", "b", "d"]);
    expect(order).toHaveLength(6);
  });

  test("nothing played → by level", () => {
    const meta = {
      groups: [{ name: "A", clubs: ["a", "b", "c"] }], groupRounds: [1], stages: [], seeds: {},
      semifinalists: [], finalists: [], championId: null,
    };
    const level: Record<string, number> = { a: 1, b: 3, c: 2 };
    expect(groupsKnockoutFinalOrder(meta as never, [], (id) => level[id]!)).toEqual(["b", "c", "a"]);
  });
});

describe("reorderRows", () => {
  test("rows follow the order; unknown ids dropped", () => {
    const row = (squadId: string) => ({ squadId } as StandingRow);
    expect(reorderRows([row("a"), row("b"), row("c")], ["c", "a", "b", "z"]).map((r) => r.squadId)).toEqual(["c", "a", "b"]);
  });
});
```

The first test's meta has no stage fixtures, so the losers of the earlier stages cannot come from fixtures. The implementation reads them from the stage fixtures passed in (`roundsById`), and the clubs found in no stage fall to the group order. In this test the group order of e and f (no fixtures) is by id. Adjust `StandingRow` import to its real module (`grep -n "interface StandingRow" src/types`). Remove the stray `knockoutLosers: []` field from the first test meta.

- [ ] **Step 2: Run it to see it fail**

Run: `bun test src/Domain/groupsKnockout/finalOrder.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

```ts
import { groupTable } from "@/Domain/continental/groupTable";
import type { Fixture, GroupsKnockoutMeta, StandingRow } from "@/types/calendarTypes";

/**
 * Final order of a groups-knockout season: champion, runner-up, then each stage's losers (latest stage first,
 * better seed first), then the non-qualifiers by group position, points, goal difference, goals, id.
 * Nothing played → by `levelOf` descending. `fixtures` = every fixture of the season (groups and knockout).
 */
export function groupsKnockoutFinalOrder(
  gk: GroupsKnockoutMeta,
  fixtures: readonly Fixture[],
  levelOf: (id: string) => number,
): string[] {
  const all = gk.groups.flatMap((g) => g.clubs);
  if (!fixtures.some((f) => f.played) && Object.keys(gk.seeds).length === 0) {
    return [...all].sort((a, b) => levelOf(b) - levelOf(a) || a.localeCompare(b));
  }
  const seed = (id: string) => gk.seeds[id] ?? 999;
  const order: string[] = [];
  const push = (ids: readonly string[]) => { for (const id of ids) if (!order.includes(id)) order.push(id); };

  if (gk.championId) push([gk.championId]);
  push([...gk.finalists].sort((a, b) => seed(a) - seed(b)));
  push([...gk.semifinalists].sort((a, b) => seed(a) - seed(b)));
  // Earlier stages, latest first: clubs that played a stage, by seed.
  for (const stage of [...gk.stages].reverse()) {
    const inStage = new Set(fixtures.filter((f) => stage.rounds.includes(f.round as never)).flatMap((f) => [f.home, f.away]));
    push([...inStage].sort((a, b) => seed(a) - seed(b)));
  }
  const groupFx = fixtures.filter((f) => gk.groupRounds.includes(f.round));
  const rest = gk.groups.flatMap((g) => groupTable(g.clubs, groupFx as Fixture[]).map((row, pos) => ({ row, pos })))
    .sort((x, y) => x.pos - y.pos || y.row.pts - x.row.pts || y.row.gd - x.row.gd || y.row.gf - x.row.gf
      || x.row.squadId.localeCompare(y.row.squadId));
  push(rest.map((r) => r.row.squadId));
  push(all);
  return order;
}

/** `rows` in `order`; ids not in `rows` are skipped, rows not in `order` go last. */
export function reorderRows(rows: readonly StandingRow[], order: readonly string[]): StandingRow[] {
  const byId = new Map(rows.map((r) => [r.squadId, r]));
  const out = order.map((id) => byId.get(id)).filter((r): r is StandingRow => !!r);
  for (const r of rows) if (!order.includes(r.squadId)) out.push(r);
  return out;
}
```

- [ ] **Step 4: Run the test to see it pass**

Run: `bun test src/Domain/groupsKnockout/finalOrder.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/Domain/groupsKnockout/finalOrder.ts src/Domain/groupsKnockout/finalOrder.test.ts
git commit -m "feat(serie-d): final order for promotion"
```

---

### Task 7: Calendar dispatcher, club states, standings without knockout fixtures

**Files:**
- Create: `src/Domain/season/buildSeasonCalendar.ts` (+test)
- Create: `src/Domain/world/clubStates.ts`
- Create: `src/example_data/clubStates.json` (an empty `{}` for now; Task 10 fills it), copied to `src/Data/clubStates.json`
- Modify: `src/Domain/season/computeStandings.ts:5`
- Modify: `src/Domain/season/seasonTransition.ts:132-153`
- Modify: `src/backend/SaveService.ts:1040`

- [ ] **Step 1: Write the failing tests**

`src/Domain/season/buildSeasonCalendar.test.ts`:

```ts
import { describe, expect, test } from "bun:test";
import { buildSeasonCalendar } from "@/Domain/season/buildSeasonCalendar";

const base = { slug: "x", seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 0 };
const ids = Array.from({ length: 12 }, (_, i) => `c${i}`);

describe("buildSeasonCalendar", () => {
  test("round robin by default", () => {
    const r = buildSeasonCalendar(base, ids, 2027, { shuffleKey: "k" });
    expect(r.meta.format).toBeUndefined();
    expect(r.meta.totalRounds).toBe(22);
  });
  test("groups-knockout when the config says so", () => {
    const r = buildSeasonCalendar({ ...base, format: "groups_knockout" }, ids, 2027, { shuffleKey: "k" });
    expect(r.meta.format).toBe("groups_knockout");
    expect(r.meta.groupsKnockout!.groups).toHaveLength(2);
  });
});
```

Append to the existing `computeStandings` test file (`src/Domain/season/*.test.ts`; create `computeStandings.test.ts` if none exists):

```ts
test("knockout fixtures (tieId) never count in the table", () => {
  const teams = [{ squadId: "a", name: "A" }, { squadId: "b", name: "B" }] as never;
  const fx = [
    { id: "1", date: "2027-03-01", competition: "x", round: 1, home: "a", away: "b", played: true, result: { home: 1, away: 0 } },
    { id: "2", date: "2027-09-01", competition: "x", round: 11, home: "a", away: "b", played: true, result: { home: 5, away: 0 }, tieId: "x_2027_r64_1", leg: 1 },
  ] as never;
  const rows = computeStandings(teams, fx, "x");
  expect(rows.find((r) => r.squadId === "a")!.gf).toBe(1);
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `bun test src/Domain/season/buildSeasonCalendar.test.ts src/Domain/season/computeStandings.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

`src/Domain/world/clubStates.ts`:

```ts
import states from "@/Data/clubStates.json";

const STATES = states as Record<string, string>;

/** Brazilian state (UF) of a club; "" when unknown. */
export function clubStateOf(id: string): string {
  return STATES[id] ?? "";
}
```

`src/Domain/season/buildSeasonCalendar.ts`:

```ts
import { generateLeagueCalendar } from "@/Domain/season/generateCalendar";
import { buildGroupsKnockoutSeason } from "@/Domain/groupsKnockout/season";
import { clubStateOf } from "@/Domain/world/clubStates";
import type { LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";
import type { LeagueCalendarResult } from "@/types/calendarTypes";

/** A season calendar in the league's format (double round robin, or groups and knockout). */
export function buildSeasonCalendar(
  config: LeagueScheduleConfig,
  teamIds: string[],
  year: number,
  opts: { blocked?: ReadonlySet<string>; shuffleKey?: string; stateOf?: (id: string) => string } = {},
): LeagueCalendarResult {
  if (config.format === "groups_knockout") {
    return buildGroupsKnockoutSeason(config, teamIds, year, {
      stateOf: opts.stateOf ?? clubStateOf,
      shuffleKey: opts.shuffleKey ?? `${config.slug}:${year}`,
      blocked: opts.blocked,
    });
  }
  return generateLeagueCalendar(config, teamIds, year, { blocked: opts.blocked, shuffleKey: opts.shuffleKey });
}
```

The 12-club test needs `GROUP_SIZE` 6 to divide 12. It does: 2 groups.

`computeStandings.ts`: in the fixture filter, add `&& !f.tieId`.

`seasonTransition.ts` `buildNextSeasonCalendar`: replace the `generateLeagueCalendar(...)` call with `buildSeasonCalendar(...)` and the same arguments.

`SaveService.ts:1040`: replace `generateLeagueCalendar(config, teamIds, year, { blocked })` with `buildSeasonCalendar(config, teamIds, year, { blocked, shuffleKey: \`${saveId}:${config.slug}:${year}\` })`. Use the save id variable in scope there; check the name. Keep the round robin unshuffled, as `createSave` does today: pass `shuffleKey` only when `config.format` is set.

Create `src/example_data/clubStates.json` with `{}` and copy it to `src/Data/clubStates.json`.

- [ ] **Step 4: Run the tests to see them pass**

Run: `bun test src/Domain/season src/Domain/groupsKnockout`
Expected: PASS.

- [ ] **Step 5: Typecheck and commit**

```bash
bun run typecheck
git add src/Domain/season src/Domain/world/clubStates.ts src/example_data/clubStates.json src/backend/SaveService.ts
git commit -m "feat(serie-d): season calendar dispatcher; tables ignore knockout fixtures"
```

---

### Task 8: Backend stage progress, rescheduling, leg-2 safety net

**Files:**
- Create: `src/backend/groupsKnockoutWorld.ts`
- Modify: `src/backend/advanceDay.ts` (near L1349-1357 and the leg-2 check at L777)
- Modify: `src/Domain/calendar/rescheduling.ts` (movable fixture check)
- Test: `src/backend/groupsKnockout.advanceDay.test.ts`

- [ ] **Step 1: Write the failing test**

The test builds a save with `createSave` the way the other backend tests do. Copy the setup of `src/backend/continentalWorld.leaguePhase.test.ts`: temp `RUNTIME_DATA_DIR` from the preload, a `SaveService` on a `FileSystemDAL`.

It then writes a small groups-knockout league (12 clubs: 2 groups, 8 qualifiers) straight into the save:
- meta and rounds come from `buildGroupsKnockoutSeason` with `GROUP_SIZE` 6 and the 12 club ids of an existing league;
- the bracket of 8 in that test only uses stages qf, sf and final, so the test meta drops the first 3 stages;
- it marks every group fixture played and calls `advanceGroupsKnockoutStages(service, saveId, new Map([[slug, [10]]]))`;
- it then asserts that round 17 (the qf leg 1 after the stage cut) has 4 fixtures and the meta shows qf drawn.

Write it as:

```ts
test("groups end → first knockout stage drawn on disk", async () => {
  const { service, saveId } = await makeSave(); // as in continentalWorld.leaguePhase.test.ts
  const slug = "test_gk";
  const ids = (await service.getSquadIndex(saveId)).inLeague("premier_league").slice(0, 12).map((e) => e.squadId);
  const season = buildGroupsKnockoutSeason(
    { slug, seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 0, format: "groups_knockout" },
    ids, 2027, { stateOf: () => "SP", shuffleKey: "k" },
  );
  const gk = season.meta.groupsKnockout!;
  gk.stages = gk.stages.slice(3); // 8 qualifiers: qf, sf, final
  await service.writeLeagueMeta(saveId, slug, season.meta);
  for (const r of season.rounds) {
    const fixtures = r.round <= 10
      ? r.fixtures.map((f) => ({ ...f, played: true, result: { home: 1, away: 0 } }))
      : r.fixtures;
    await service.writeRound(saveId, slug, r.round, { ...r, fixtures } as never);
  }
  await advanceGroupsKnockoutStages(service, saveId, new Map([[slug, [10]]]));
  const meta = await service.getLeagueMeta(saveId, slug);
  expect(meta!.groupsKnockout!.stages[0]!.drawn).toBe(true);
  expect((await service.getRound(saveId, slug, gk.stages[0]!.rounds[0]))!.fixtures).toHaveLength(4);
});
```

Check the real `writeRound` / `getRound` / `writeLeagueMeta` signatures in `SaveService.ts:859-887` and adapt the call shapes.

- [ ] **Step 2: Run it to see it fail**

Run: `bun test src/backend/groupsKnockout.advanceDay.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement the backend wrapper**

`src/backend/groupsKnockoutWorld.ts`:

```ts
import { advanceGroupsKnockout } from "@/Domain/groupsKnockout/progress";
import { logError } from "@/Logger";
import type { SaveService } from "@/backend/SaveService";
import type { Fixture } from "@/types/calendarTypes";

/** After the day's rounds: advance every groups-knockout league that played a round today. */
export async function advanceGroupsKnockoutStages(
  service: SaveService,
  saveId: string,
  playedRounds: ReadonlyMap<string, number[]>,
): Promise<{ slug: string; championId?: string }[]> {
  const out: { slug: string; championId?: string }[] = [];
  for (const [slug, rounds] of playedRounds) {
    let meta = await service.getLeagueMeta(saveId, slug);
    if (meta?.format !== "groups_knockout" || !meta.groupsKnockout) continue;
    const byRound = new Map<number, Fixture[]>();
    for (let r = 1; r <= meta.totalRounds; r++) byRound.set(r, (await service.getRound(saveId, slug, r))?.fixtures ?? []);
    let championId: string | undefined;
    for (const played of [...rounds].sort((a, b) => a - b)) {
      const res = advanceGroupsKnockout(meta, byRound, played, `${saveId}:${meta.year}:${slug}`);
      if (!res) continue;
      for (const w of res.writes) {
        await service.writeRound(saveId, slug, w.round, w);
        byRound.set(w.round, w.fixtures);
      }
      meta = res.meta;
      for (const e of res.events) {
        if (e.kind === "undecidedTie") logError("groupsKnockout", `${slug} ${e.stage} ${e.tieId} undecided`);
        if (e.kind === "champion") championId = e.squadId;
      }
    }
    await service.writeLeagueMeta(saveId, slug, meta);
    out.push({ slug, championId });
  }
  return out;
}
```

Check the `logError` import path (`@/Logger`) and its signature.

- [ ] **Step 4: Hook it into the day**

In `advanceDay.ts`, right after the continental block (L1349-1353), call it on the same `roundUpdates`:

```ts
    const leaguePlayed = new Map(
      [...roundUpdates].filter(([slug]) => !isKnockoutComp(slug)).map(([slug, rounds]) => [slug, [...rounds]]),
    );
    if (leaguePlayed.size > 0) await advanceGroupsKnockoutStages(service, saveId, leaguePlayed);
```

Match `roundUpdates` to its real shape (map of slug → set or array of rounds); read L1326-1353 first.

Leg-2 safety net (L777): change `isContinentalSlug(leagueSlug) && fixture.leg === 2 && fixture.aggregate === undefined` to `fixture.tieId && fixture.leg === 2 && fixture.aggregate === undefined`. The leg-1 lookup in that block must read the leg-1 round of the same folder. Check that it uses `fixture.round - 1` or the stage meta, and generalise to the previous round of the same slug if it reads `meta.continental`.

- [ ] **Step 5: Rescheduling never moves a knockout leg**

In `src/Domain/calendar/rescheduling.ts`, find the predicate that decides which fixture may move (a league fixture, not played, on or after `minDate`). Add `!f.tieId` to it. Add a test next to the existing ones in `rescheduling.test.ts`: two clashing fixtures where the league one has `tieId` → it does not move (the other competition's fixture moves, or the clash is only counted).

- [ ] **Step 6: Run the tests**

Run: `bun test src/backend/groupsKnockout.advanceDay.test.ts src/Domain/calendar`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
bun run typecheck
git add src/backend/groupsKnockoutWorld.ts src/backend/advanceDay.ts src/Domain/calendar src/backend/groupsKnockout.advanceDay.test.ts
git commit -m "feat(serie-d): knockout stages advance with the day"
```

---

### Task 9: Rollover uses the final order; a missing pyramid league is created

**Files:**
- Modify: `src/backend/advanceDay.ts` (rollover step 1, L2554-2564; steps 3 and 6, L2603-2615 and L2912-2944)
- Create: `src/backend/newLeagueWorld.ts`
- Test: `src/backend/newLeague.rollover.test.ts`

- [ ] **Step 1: Final order in step 1**

After the line that computes `standings[slug]` (L2554-2564), add:

```ts
      const lmeta = await service.getLeagueMeta(saveId, slug);
      if (lmeta?.format === "groups_knockout" && lmeta.groupsKnockout) {
        const fixtures = await service.getAllFixturesForLeague(saveId, slug);
        const order = groupsKnockoutFinalOrder(lmeta.groupsKnockout, fixtures, (id) => levelById.get(id) ?? 0);
        standings[slug] = reorderRows(standings[slug]!, order);
      }
```

`levelById` is the `clubLevel` of the league's squads (`src/backend/continentalWorld.ts` exports `clubLevel`). It is only needed when nothing was played, so compute it lazily inside the `if`.

The champion credited at the rollover (`standings[slug][0]` with `mp > 0`) is then the knockout champion. Prizes, history and awards use this order too.

- [ ] **Step 2: Write the failing test for the missing league**

`src/backend/newLeague.rollover.test.ts`:
- Create a save with `createSave`.
- Remove `brazil_serie_d` from `meta.activeLeagues`, delete its `leagues/brazil_serie_d` folder and its squads folder. This simulates a save from before the Série D.
- Call `ensurePyramidLeagues(service, saveId, "Brazil", 2027)`.
- Assert that the 96 squads are back in `brazil_serie_d`, that the function returns `["brazil_serie_d"]` and that `meta.activeLeagues` has the entry.
- Assert that a second call returns `[]` (idempotent).

This test needs the Série D data from Task 10. Write it now and leave it to fail until Task 10 lands; mark the commit accordingly.

```ts
test("a save without the Série D gets it at the Brazil rollover", async () => {
  const { service, saveId } = await makeSave();
  await dropLeague(service, saveId, "brazil_serie_d"); // helper in the test: meta patch + rm folders
  expect(await ensurePyramidLeagues(service, saveId, "Brazil", 2027)).toEqual(["brazil_serie_d"]);
  const index = await service.getSquadIndex(saveId);
  expect(index.inLeague("brazil_serie_d")).toHaveLength(96);
  const meta = await service.getMeta(saveId);
  expect(meta.activeLeagues.some((l) => l.leagueSlug === "brazil_serie_d")).toBe(true);
  expect(await ensurePyramidLeagues(service, saveId, "Brazil", 2027)).toEqual([]);
});
```

- [ ] **Step 3: Implement `ensurePyramidLeagues`**

```ts
/**
 * Creates, in a running save, the leagues of `country`'s pyramid that the save lacks (a league added to the world
 * after the save was made): copies their squads from the world data, prepared as `createSave` prepares squads, and
 * adds an `activeLeagues` entry for the ending season (`year`, no games). Returns the slugs created.
 */
export async function ensurePyramidLeagues(
  service: SaveService,
  saveId: string,
  country: string,
  year: number,
): Promise<string[]>
```

Steps inside:
1. Find the pyramid of `country` (`getPyramids()`) and its league slugs (`pyramidLeagueSlugs`).
2. Keep the slugs that are not in `meta.activeLeagues`, have a `LEAGUE_SCHEDULE_CONFIGS` entry and a `leagueData` entry, and have a folder in `${DATA_DIR}/squads/<slug>`.
3. Copy each squad the way `createSave` does (`SaveService.ts` L1110-1165: `fillSquadMentalInPlace`, the wage factor and basis, `withContracts`). Extract that per-squad preparation from `createSave` into an exported `prepareWorldSquad(squad, ctx)` in `SaveService.ts` and call it from both places. Skip any squad whose id already exists in the save.
4. Push `{ leagueSlug, leagueName, year, start, end, totalRounds: 0, currentRound: 0 }`, using `leagueSeasonStart` / `leagueSeasonEnd` of `year`.
5. Drop the squad index.

- [ ] **Step 4: Call it at the rollover**

In the rollover loop, for each due unit, before step 1, call `ensurePyramidLeagues(service, saveId, unit.country, <ending year of the unit's leagues>)`. Add the returned slugs to `unit.leagues`.

For a created slug, step 1 has no meta and no fixtures. Build its standings as zero rows ordered by `clubLevel` descending, using `groupsKnockoutFinalOrder` with an empty meta or a plain sort.

Step 3 (archive and reset) skips created slugs: there is nothing to archive. Their squads are still aged and reset, as `runSeasonTransition` does for the others; call the same reset on them, or skip ageing for this one season and note it in the rules doc. Prefer calling the same reset.

Step 6 then generates their next season through `buildNextSeasonCalendar`, which already dispatches to the groups-knockout calendar (Task 7). It also writes the activeLeagues state of the new season, as it does for every slug in `unit.leagues`.

Make sure the `activeLeagues` patch written at the end of the day contains the new slug. The meta write is the last one of the day: read how step 7 builds the new `activeLeagues` and include the slug there.

- [ ] **Step 5: Run the tests**

Run: `bun test src/backend/newLeague.rollover.test.ts src/backend/managers.rollover.test.ts src/backend/contracts.rollover.test.ts`
Expected: `newLeague.rollover.test.ts` passes after Task 10; the other two still pass.

- [ ] **Step 6: Commit**

```bash
bun run typecheck
git add src/backend/newLeagueWorld.ts src/backend/advanceDay.ts src/backend/SaveService.ts src/backend/newLeague.rollover.test.ts
git commit -m "feat(serie-d): final order at the rollover; running saves get the new league"
```

---

### Task 10: The world data — 96 clubs, squads, league entries

**Files:**
- Create: `data_process/curated/brazilSerieD.json`, `data_process/curated/brazilClubStates.json`
- Create: `scripts/brazil/serieD.ts` (+test), `scripts/brazil/applySerieD.ts`
- Output (generated, never hand-edited): `src/example_data/squads/brazil_serie_d/*.json`, `leagueData.json`, `leagueSchedules.json`, `pyramids.json`, `databases.json`, `clubStates.json`

- [ ] **Step 1: Curate the club list**

Research the 96 clubs of the 2026 Série D (official CBF list, groups by state) on the web: Wikipedia "Campeonato Brasileiro de Futebol de 2026 – Série D" and the CBF site.

For each club record:

```json
{ "id": "br_<slug>", "name": "Nome de exibição", "shortName": "SIG", "city": "Cidade", "state": "UF",
  "colors": ["#rrggbb", "#rrggbb"], "venue": { "name": "Estádio X", "capacity": 12000 } }
```

`venue` is optional. The slug is lowercase ASCII with underscores. Display names follow `clubNameCorrections.md` style: accents, no data suffixes.

Leave out any club that already exists in the world (any league folder in `src/example_data/squads`, matched by name and city). Replace it with another club from the same state that played the 2026 state championship, so the file has exactly 96. Write the list as `{ "season": "2026", "clubs": [ … ] }`.

`brazilClubStates.json`: `{ "<squadId>": "UF" }` for the 60 clubs of `brazil_serie_a`, `_b` and `_c` (state from `venue.city` and general knowledge).

- [ ] **Step 2: Write the failing test of the pure generator**

`scripts/brazil/serieD.test.ts`:

```ts
import { describe, expect, test } from "bun:test";
import { buildSerieDSquad, lineLevelsD, serieDFinances } from "@/../scripts/brazil/serieD";
```

The `@/` alias maps to `src/`; scripts import with relative-free paths like the other `scripts/**/*.test.ts`. Check how `scripts/curated/corrections.test.ts` imports its module and use the same form.

```ts
const club = { id: "br_test", name: "Teste FC", shortName: "TES", city: "Cidade", state: "SP", colors: ["#112233", "#ffffff"] as [string, string] };
const ctx = {
  levels: { GK: 3.2, Defender: 3.4, Midfielder: 3.3, Forward: 3.3 },
  finances: { broadcasting: 100000, commercial: 50000, budget: 20000, followers: 5000, score: 10 },
  nameOf: (seed: string) => `Nome ${seed.length}`,
};

describe("buildSerieDSquad", () => {
  const squad = buildSerieDSquad(club, ctx);
  test("26 players: GK 3, DEF 8, MID 8, FWD 7, ages 18–34, Brazilian", () => {
    expect(squad.players).toHaveLength(26);
    const count = (r: string) => squad.players.filter((p) => p.positions[0] === r).length;
    expect([count("GK"), count("Defender"), count("Midfielder"), count("Forward")]).toEqual([3, 8, 8, 7]);
    expect(squad.players.every((p) => p.age >= 18 && p.age <= 34 && p.nationality === "Brazil")).toBe(true);
    expect(new Set(squad.players.map((p) => p.id)).size).toBe(26);
  });
  test("mental attributes present; overall near the line level", () => {
    expect(squad.players.every((p) => typeof p.stats.decisions === "number")).toBe(true);
  });
  test("deterministic", () => {
    expect(buildSerieDSquad(club, ctx)).toEqual(squad);
  });
  test("venue fallback, coach, finances", () => {
    expect(squad.venue.capacity).toBeGreaterThanOrEqual(5000);
    expect(squad.venue.capacity).toBeLessThanOrEqual(15000);
    expect(squad.coach.nationality).toBe("Brazil");
    expect(squad.finances.total).toBe(150000);
  });
});

describe("lineLevelsD", () => {
  test("C minus the B–C step", () => {
    expect(lineLevelsD({ GK: 4, Defender: 4, Midfielder: 4, Forward: 4 }, { GK: 3.5, Defender: 3.6, Midfielder: 3.5, Forward: 3.4 }))
      .toEqual({ GK: 3, Defender: 3.2, Midfielder: 3, Forward: 2.8 });
  });
});

describe("serieDFinances", () => {
  test("0.8 × the Série C minimum × tier 4 / tier 3", () => {
    const f = serieDFinances({ broadcasting: 1200, commercial: 600, budget: 300, followers: 12000, score: 7 });
    expect(f.broadcasting).toBe(Math.round(0.8 * 1200 * 0.05 / 0.12));
    expect(f.total).toBe(f.broadcasting + f.commercial);
  });
});
```

Use `toBeCloseTo` per line in the `lineLevelsD` test if float error appears.

- [ ] **Step 3: Run it to see it fail**

Run: `bun test scripts/brazil/serieD.test.ts`
Expected: FAIL.

- [ ] **Step 4: Implement `scripts/brazil/serieD.ts`**

Export the following, all pure:
- `SerieDClub` type.
- `POSITIONS_D` (the 26 specific roles): GK×3, CB×4, LB×2, RB×2, CDM×2, CM×3, CAM×1, LM×1, RM×1, ST×3, LW×2, RW×2.
- `lineLevelsD(b, c)`: per line, `2·c − b`.
- `serieDFinances(minC)`: each money field `round(0.8 × min × TIER_BROADCAST_MULT[4] / TIER_BROADCAST_MULT[3])`; followers by the same factor; `total = broadcasting + commercial`; `score` copied.
- `buildSerieDSquad(club, ctx)`. Per player i:
  - `id = ${club.id}_p${i+1}`;
  - specific role from `POSITIONS_D[i]`, line = `getMainRole(specific)`;
  - seeded rng `mulberry32(seedFrom(id))`;
  - age = 18 + floor(rng × 17);
  - level = `ctx.levels[line] + 0.35 × gaussian(rng)` (Box–Muller from two rng draws), clamped 1.5..8;
  - stats = `mentalStatsFor(statsFor(id, specific, level), age, id)`;
  - preferredFoot right 75% (left for LB/LM/LW 70%);
  - name = `ctx.nameOf(id)`, fullName the same;
  - `positions: [line]`, `naturalPosition: specific`, `nationality: "Brazil"`, `squadId: club.id`, `profile: { summary: "", archetype: "" }`.
  
  Venue: `club.venue` or `{ name: \`Estádio Municipal de ${club.city}\`, city: club.city, capacity: 5000 + 500·floor(rng × 21), surface: "grass" }`, so capacity runs 5000..15000. Coach: `{ id: \`${club.id}_coach\`, name: ctx.nameOf(\`${club.id}:coach\`), age: 40 + floor(rng × 21), nationality: "Brazil", points: 0 }`. Squad: `{ id: club.id, slug: club.id, name, colors, code: shortName, country: "Brazil", venue, coach, players, finances }`.

Read `statsFor` (`src/Domain/youth/youth.ts:55`), `mentalStatsFor` (`src/Domain/mental/mental.ts:131`), `getMainRole` (`src/Domain/roles.ts`), `TIER_BROADCAST_MULT` (`src/Domain/advanceDay/tierFinances.ts:8`) and `mulberry32` / `seedFrom` for their exact exports. Compare with one real squad file (`src/example_data/squads/brazil_serie_c/1197.json`) so every required `Squad`/`RosterPlayer` field is present: run `bun run typecheck` on the script.

- [ ] **Step 5: Run the test to see it pass**

Run: `bun test scripts/brazil/serieD.test.ts`
Expected: PASS.

- [ ] **Step 6: Implement `scripts/brazil/applySerieD.ts`**

1. Refuse to run against `src/Data`, like `applyMentalAttributes`: it always writes into `src/example_data`.
2. Read `brazilSerieD.json`. Check exactly 96 clubs, unique ids, every id absent from the other squad folders, every state in `STATE_ORDER`, and valid colors. Otherwise throw with the reason.
3. Line averages of `brazil_serie_b` and `brazil_serie_c` from their squad files: per line, the mean of `lineAverage(squad, line)` over the clubs (`src/Domain/youth/youth.ts:36`). Levels = `lineLevelsD(b, c)`.
4. Série C minimum per money field over its 20 squads → `serieDFinances`.
5. Name book: `buildStaffNameBook` (`src/Domain/staff/staffOrigin.ts:62`) over the world squads (read its input shape there). `nameOf(seed)` = initial + surname drawn from the Brazil entry with `mulberry32(seedFrom(seed))`, never repeating a surname inside one club.
6. `rm -rf src/example_data/squads/brazil_serie_d`, then write the 96 squads (indent 2, like the other squad files).
7. `leagueData.json`:
   - insert or replace the entry `{ slug: "brazil_serie_d", name: "Brasileirão Série D", country: "Brazil", iso2: "BR", season: "2027", zones: [{ id: "prom", label: "Promotion", color: "green", from: 1, to: 4 }], standings }`, with standings rows `{ squadId, slug, name, colors, country: "Brazil" }`, right after `brazil_serie_c`;
   - set the Série C zones to its `prom` zone plus `{ id: "rel", label: "Relegation", color: "red", fromEnd: 4 }` (copy the exact `rel` zone shape of `brazil_serie_a`).
8. `leagueSchedules.json`: insert `{ slug: "brazil_serie_d", seasonStartMMDD: "02-05", seasonEndMMDD: "11-23", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 3, format: "groups_knockout" }` after `brazil_serie_c`.
9. `pyramids.json` Brazil: Série C `relegate: 4`; append `{ tier: 4, groups: [{ leagueSlug: "brazil_serie_d", promote: 4, relegate: 0 }] }`.
10. `databases.json`: recount `leagues`, `playableLeagues` and `players` from the files.
11. `clubStates.json`: `brazilClubStates.json` plus `{ id: state }` of the 96 clubs.
12. Idempotent: a second run writes the same bytes. Print the line levels, the finances and the counts.

- [ ] **Step 7: Run the chain step and sync**

```bash
bun scripts/brazil/applySerieD.ts
bun scripts/brazil/applySerieD.ts   # second run: no diff
git status --short src/example_data | head
rm -rf src/Data/squads src/Data/logos/espn
cp -R src/example_data/. src/Data/
```

Expected: 96 new squad files; leagueData, leagueSchedules, pyramids, databases and clubStates changed; the second run changes nothing.

- [ ] **Step 8: Document it in the chain**

In `.claude/rules/data/espn-import.md`, section "Regenerar", add `bun scripts/brazil/applySerieD.ts` right after `bun scripts/applyMentalAttributes.ts`. Add one line under the table of sources: `data_process/curated/brazilSerieD.json` is the Série D source.

- [ ] **Step 9: Run every test touched so far**

Run: `bun test scripts/brazil src/Domain/groupsKnockout src/Domain/season src/backend/newLeague.rollover.test.ts src/backend/groupsKnockout.advanceDay.test.ts`
Expected: PASS (the Task 9 test now passes).

- [ ] **Step 10: Commit**

```bash
git add data_process/curated/brazilSerieD.json data_process/curated/brazilClubStates.json scripts/brazil src/example_data .claude/rules/data/espn-import.md
git commit -m "feat(serie-d): 96 clubs, squads and league entries"
```

---

### Task 11: Consumers that read a flat league

**Files:**
- Modify: `src/backend/awardsWorld.ts:86`
- Modify: `src/backend/pressWorld.ts:198-202`
- Test: the existing test files of each (`src/Domain/awards`, `src/Domain/press`)

- [ ] **Step 1: Awards count only the group rounds**

In `awardsWorld.ts`, where `computeLeagueAwards` gets `totalRounds: state.totalRounds`, pass instead the number of rounds a club of the league plays for sure. Read the league meta: `meta.format === "groups_knockout" ? meta.groupsKnockout!.groupRounds.length : state.totalRounds`. With 22 the minimum of 11 league games was out of reach for any club out in the round of 64.

- [ ] **Step 2: No run-in press on knockout fixtures**

In `pressWorld.ts`, skip the `run_in` candidate when `f.tieId` is set or the league meta has a `format`. The run-in uses `totalRounds − round`, which means nothing in a knockout. A knockout fixture of the league still gets the `knockout` trigger. Check that trigger's condition (`triggers.ts`): it fires on `isCupSlug` or continental. Add `|| !!f.tieId` so a Série D knockout tie counts.

- [ ] **Step 3: Tests**

Add to `src/Domain/press/triggers.test.ts` a case: a fixture with `tieId` on a league slug fires `knockout` and never `run_in`.

Run: `bun test src/Domain/press src/Domain/awards src/backend/awards.rollover.test.ts`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/backend/awardsWorld.ts src/backend/pressWorld.ts src/Domain/press
git commit -m "feat(serie-d): awards and press understand the group format"
```

---

### Task 12: Screens — groups and bracket on the league's Table tab

**Files:**
- Modify: `src/backend/routes.ts` (next to the standings route, L487)
- Modify: `src/backend/groupsKnockoutWorld.ts` (add `groupsKnockoutView`)
- Create: `src/GameInterface/Components/GroupsKnockoutView.tsx`
- Modify: `src/GameInterface/LeagueTableScreen.tsx` (Table tab, L75 and the place it renders `StandingsTable`)
- Modify: `src/i18n/locales/en.json`, `src/i18n/locales/pt-BR.json`

- [ ] **Step 1: The route**

`GET /api/saves/:saveId/leagues/:slug/groups-knockout`. Owner or member, using `requireSeat` like the standings route. It answers 404 when the league has no `format`, otherwise:

```ts
{
  meta:     LeagueSeasonMeta;
  fixtures: Fixture[];                         // every round of the folder
  names:    Record<string, string>;            // squadId → name, from the index
  groups:   { name: string; rows: GroupRow[] }[]; // groupTable of each group over the group rounds
}
```

Build it in `groupsKnockoutView(service, saveId, slug)` in `groupsKnockoutWorld.ts`, the same way the continental route builds its view (`routes.ts`, the `continental/:slug` handler).

- [ ] **Step 2: The view**

`GroupsKnockoutView({ data, myClubId })`, dumb, modelled on `ContinentalView.tsx`:
- champion band when `championId` is set;
- the 16 groups in a `grid sm:grid-cols-2 xl:grid-cols-3 gap-3`, each a table with `TABLE_STYLE` / `StatsTable` (Pos, club with `ClubLogo` 32px, J, SG, Pts); the first 4 rows marked as qualified (check icon and a green left border, as `ContinentalView` does); the player's club row `bg-primary/10`;
- below, one section per knockout stage (`r64` … `final`): "não sorteada" when `!drawn`, else the ties: leg 1, leg 2, the aggregate with names and the winner in bold.

If the tie rows can be shared, extract them from `ContinentalView` into a small component (`KnockoutTieList`) used by both. Otherwise copy the rendering. Stage labels: `continental.stage.r16|qf|sf|final` (existing) and new `groupsKnockout.stage.r64` ("32 avos de final" / "Round of 64") and `groupsKnockout.stage.r32` ("16 avos de final" / "Round of 32"). Group header: `groupsKnockout.group` ("Grupo {{name}}" / "Group {{name}}").

- [ ] **Step 3: The Table tab**

In `LeagueTableScreen.tsx`, when the active league's meta has `format === "groups_knockout"`, fetch the new route and render `GroupsKnockoutView` instead of `StandingsTable`. The meta is available from the standings or fixtures fetch, or from the route itself: fetch the route first and fall back to the flat table on 404. Reset the state on league change, as the Cup tab does, with a `loadFailed` message on network error.

- [ ] **Step 4: Check the screens**

```bash
bun test src/GameInterface src/i18n
bun run ui:audit --hard
bun run typecheck
```

Expected: 0 hard violations; key tests pass (en and pt-BR have the same keys).

Real render: start the dev server (`.claude/rules/dev-login.md`; Windows, `C:\Projects\FMProject` casing). Create a new career in a Série D club through the wizard. Open Ligas → Série D: the 16 groups show with the player's club highlighted. Take a screenshot for the user. Stop the dev server afterwards.

- [ ] **Step 5: Commit**

```bash
git add src/backend/routes.ts src/backend/groupsKnockoutWorld.ts src/GameInterface src/i18n
git commit -m "feat(serie-d): groups and bracket on the league screen"
```

---

### Task 13: Measure the Série D in the engine and the quickSim

**Files:** none changed unless a number is off.

- [ ] **Step 1: Collect engine matches**

The cache gets its own output folder, in the scratchpad.

```bash
bun scripts/quicksim-spread.ts collect brazil_serie_d 20 2 <scratchpad>/recal-d/brazil_serie_d.json --fitness 88 --ai
bun scripts/quicksim-spread.ts analyze <scratchpad>/recal-d
```

The script plays pairs inside the league; the group format does not matter. Expected: 40 engine matches, ~15 min. Goals and ratings sit between Série C and the weak `of_*` leagues (Série C 4.6 goals in the last recalibration; the quickSim error within ±15% given 40 matches of noise).

- [ ] **Step 2: Record**

Put the numbers (engine and quickSim goals, ratings by line) in the rules doc (Task 15). Nothing is tuned here: one league with 40 matches does not move global constants.

---

### Task 14: Start kits and a smoke season

- [ ] **Step 1: Regenerate the kits** (background, long)

```bash
bun run kits:generate 5
rm -f src/example_data/startKits/* && cp src/Data/startKits/* src/example_data/startKits/
```

Expected: 5 kits; `validateWorldMatchesExampleData` passes (the Série D folder is in both trees).

- [ ] **Step 2: Smoke season**

Write `scripts/serie-d-season.ts` and run it in the background (~10–20 min). It:
- creates a career in `brazil_serie_d` through the same path as `bench-advance-day.ts`, with the start kit;
- advances day by day until the Brazil rollover;
- asserts:
  - every group round played on its date;
  - 64 qualifiers seeded;
  - each stage drawn the day its previous leg 2 ends;
  - every leg 2 with an aggregate;
  - one champion;
  - at the rollover the 4 semifinalists in `brazil_serie_c`, 4 former Série C clubs in `brazil_serie_d`;
  - the Série C has 20 clubs and the Série D 96;
  - the new season's meta of the Série D has fresh groups;
- deletes the save at the end.

```bash
bun scripts/serie-d-season.ts
```

Expected: every check prints ok. A failure goes back to the task it belongs to, with superpowers:systematic-debugging.

- [ ] **Step 3: Commit**

```bash
git add scripts/serie-d-season.ts src/example_data/startKits
git commit -m "chore(serie-d): start kits with the Série D; season smoke"
```

---

### Task 15: Rules doc, changelog, version

**Files:**
- Create: `.claude/rules/game/serie-d.md`
- Modify: `.claude/rules/game/membership.md` (one line: pyramid leagues missing from a save are created at the country's rollover, `ensurePyramidLeagues`)
- Modify: `src/Domain/changelog/changelogData.ts`, `package.json`

- [ ] **Step 1: Rules doc**

`.claude/rules/game/serie-d.md` describes:
- the format (groups, seeding, bracket, stage progress, rounds 1–22);
- promotion (final order, semifinalists) and the files;
- the data chain step;
- running saves (created at the Brazil rollover; the first time, the 4 promoted are the strongest by `clubLevel`);
- the deviation on stadiums;
- the measurements of Task 13;
- the tests;
- limitations:
  - board, fan and sacking rules read the 96-club flat table;
  - the Copa do Brasil gets 96 more entrants (stage 2 resizes it);
  - nobody is relegated from the Série D until the state championships (stage 3);
  - real CBF dates come in stage 2.

- [ ] **Step 2: Changelog 12.60**

New entry first in `changelog`, version `12.60`, today's date, São Paulo time. Items (pt / en, tab `leagues`):
- "Série D do Brasileirão: 96 clubes em 16 grupos regionais e mata-mata em ida e volta; os 4 semifinalistas sobem" / "Brazilian Série D: 96 clubs in 16 regional groups and a two-legged knockout; the 4 semifinalists go up".
- "Em carreiras já em andamento, a Série D aparece na próxima virada do Brasil" / "In running careers, the Série D appears at Brazil's next season change".

Update `upcoming`: remove the Série D if it is listed; keep or add "Calendário real do futebol brasileiro" and "Campeonatos estaduais" in player language. `package.json` `"version": "12.60"` (no BOM).

- [ ] **Step 3: Verify**

```bash
bun test src/GameInterface/changelog
bun run typecheck
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add .claude/rules src/Domain/changelog/changelogData.ts package.json
git commit -m "docs(serie-d): rules, changelog 12.60"
```

- [ ] **Step 5: Final check before asking to publish**

```bash
bun test src/Domain src/backend scripts/brazil src/GameInterface src/i18n
```

Expected: PASS (rerun one directory at a time if memory runs short). Then summarise the work for the user and ask before deploying (standing rule).
