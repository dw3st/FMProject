/**
 * National cups — save I/O. Pure logic lives in src/Domain/cups/.
 * A cup lives in leagues/cup_<country>/ like a league (meta, rounds, date-index; no standings)
 * and is NOT part of meta.activeLeagues.
 */
import { reserveClubIds } from "@/Domain/cups/reserves";
import { countryBlockedDays } from "@/Domain/national/fifaCalendar";
import type { SaveService } from "@/backend/SaveService";
import type { SquadIndex } from "@/backend/squadIndex";
import type { LeagueCalendarResult, LeagueSeasonMeta } from "@/types/calendarTypes";
import type { Pyramids } from "@/types/pyramidTypes";
import type { LeagueDataEntry } from "@/backend/advanceDay";
import { pyramidByLeague, tierOfLeague } from "@/Domain/season/countryRollover";
import { cupSlugOf, isCupSlug } from "@/Domain/cups/cupIds";
import { generateCup } from "@/Domain/cups/generateCup";
import { cupChampion, drawNextStage, stageComplete } from "@/Domain/cups/cupProgress";
import {
  BRAZIL_CUP, brazilCupChampion, drawNextBrazilStage, generateBrazilCup, isBrazilFormat, type BrazilCupClubs,
} from "@/Domain/cups/brazilCup";
import { withAggregate } from "@/Domain/continental/knockout";
import type { CupEntrant } from "@/Domain/cups/cupDraw";
import { CONTINENTAL_SLUGS } from "@/Domain/continental/competitions";
import { logError } from "@/Logger";
import { generateSupercup, SUPERCUP, SUPERCUP_SLUG, supercupClubs } from "@/Domain/cups/supercup";
import { buildCupArchive } from "@/Domain/cups/cupRollover";

/** leagueSlug → country, from the leagueData catalog. */
export function countryByLeague(catalog: LeagueDataEntry[]): Map<string, string> {
  return new Map(catalog.filter((l) => l.country).map((l) => [l.slug, l.country!]));
}

/** Clubs of a country (membership from the save's squad index) with their tier (1 when unknown). */
function countryClubs(
  country: string,
  index: SquadIndex,
  countryOf: Map<string, string>,
  pyramids: Pyramids,
): CupEntrant[] {
  const pyr = pyramidByLeague(pyramids);
  const out: CupEntrant[] = [];
  const names: { id: string; name: string }[] = [];
  for (const league of index.leagues()) {
    if (isCupSlug(league) || countryOf.get(league) !== country) continue;
    const p = pyr.get(league);
    const tier = (p && tierOfLeague(p, league)) ?? 1;
    for (const t of index.inLeague(league)) { out.push({ id: t.squadId, tier }); names.push({ id: t.squadId, name: t.name }); }
  }
  // Reserve / B sides never play the national cup.
  const reserves = reserveClubIds(names);
  return out.filter(e => !reserves.has(e.id));
}

/**
 * Prize base for a country's national cup: mean broadcasting of its tier-1 league clubs
 * (`.claude/rules/AI-clubs/finance.md`, design spec §3 "Copa nacional"). `cupStagePrize`/
 * `cupRunnerUpPrize` (src/Domain/finance/prizes.ts) take a fraction of this. Callers doing this
 * once per country per day should cache the result — the mean rarely changes within a day.
 */
export async function cupPrizeBase(
  service: SaveService,
  saveId: string,
  country: string,
  index: SquadIndex,
  countryOf: Map<string, string>,
  pyramids: Pyramids,
): Promise<number> {
  const tier1 = countryClubs(country, index, countryOf, pyramids).filter((c) => c.tier === 1);
  if (tier1.length === 0) return 0;
  const squads = await Promise.all(tier1.map((c) => service.getSquadById(saveId, c.id)));
  const total = squads.reduce((sum, s) => sum + (s?.finances?.broadcasting ?? 0), 0);
  return total / tier1.length;
}

/**
 * Continental competition slugs (ucl/uel/lib/sud) that already have at least one club of `country`
 * among their participants (`meta.continental.countryOf`) — so a national cup's own dates can be
 * scheduled to avoid double-booking those clubs the same way it already avoids the country's own
 * domestic leagues. A competition not yet generated for this save (e.g. every cup at career
 * creation, before continentals exist) or with no participant from `country` is simply absent —
 * a country with no continental participants gets none, same as before this existed.
 */
export async function continentalSlugsOf(service: SaveService, saveId: string, country: string): Promise<string[]> {
  const out: string[] = [];
  for (const slug of CONTINENTAL_SLUGS) {
    const meta = await service.getLeagueMeta(saveId, slug);
    const countryOf = meta?.continental?.countryOf;
    if (countryOf && Object.values(countryOf).includes(country)) out.push(slug);
  }
  return out;
}

/** Dates on which any given league has a round. */
export async function leagueBusyDates(service: SaveService, saveId: string, leagues: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (const slug of leagues) {
    const idx = await service.getDateIndex(saveId, slug);
    for (const d of Object.keys(idx ?? {})) out.add(d);
  }
  return out;
}

/** Write a generated cup (meta, every round file, date index). */
async function writeCup(service: SaveService, saveId: string, cup: LeagueCalendarResult): Promise<void> {
  await service.writeLeagueMeta(saveId, cup.meta);
  for (const r of cup.rounds) await service.writeRound(saveId, cup.meta.leagueSlug, r.round, r);
  await service.writeDateIndex(saveId, cup.meta.leagueSlug, cup.dateIndex);
}

/** Generate and write one country's cup for a season. Returns the meta, or null (< 2 clubs). */
export async function createCountryCup(args: {
  service: SaveService;
  saveId: string;
  country: string;
  year: number;
  window: { start: string; end: string };
  index: SquadIndex;
  countryOf: Map<string, string>;
  pyramids: Pyramids;
}): Promise<LeagueSeasonMeta | null> {
  const clubs = countryClubs(args.country, args.index, args.countryOf, args.pyramids);
  const leagues = [...args.countryOf].filter(([, c]) => c === args.country).map(([s]) => s);
  const continentalSlugs = await continentalSlugsOf(args.service, args.saveId, args.country);
  if (args.country === BRAZIL_CUP.COUNTRY) {
    const brazil = await createBrazilCup(args, clubs, [...leagues, ...continentalSlugs]);
    if (brazil) return brazil;
    // A save without Série D (or another shape the format doesn't fit) keeps the generic cup.
  }
  const blocked = countryBlockedDays(args.country, args.window.start, args.window.end);
  const cup = generateCup({
    country: args.country,
    year: args.year,
    clubs,
    window: args.window,
    // The cup also stops in the FIFA windows and the country's summer tournament (`national-teams.md`).
    busyDates: new Set([
      ...(await leagueBusyDates(args.service, args.saveId, [...leagues, ...continentalSlugs])),
      ...blocked,
    ]),
    blockedDates: blocked,
    seedKey: `${args.saveId}:${args.year}:${args.country}`,
  });
  if (!cup) return null;
  await writeCup(args.service, args.saveId, cup);
  return cup.meta;
}

/**
 * The Copa do Brasil (`brazilCup.ts`): Séries A, B and C by pyramid tier, everyone else in Brazil (Série D and
 * below) ranked by squad strength (`clubLevel`, best first). Its dates are the CBF's (06/01–05/12), not the leagues'
 * window. Null when the clubs don't fit the format.
 */
async function createBrazilCup(
  args: { service: SaveService; saveId: string; year: number },
  clubs: CupEntrant[],
  busySlugs: string[],
): Promise<LeagueSeasonMeta | null> {
  const byTier = (t: number) => clubs.filter((c) => c.tier === t).map((c) => c.id);
  const rest = clubs.filter((c) => c.tier > 3);
  // Dynamic import: continentalWorld imports this module.
  const { clubLevel } = await import("@/backend/continentalWorld");
  const levels = new Map<string, number>();
  for (const c of rest) {
    const squad = await args.service.getSquadById(args.saveId, c.id);
    let level = 0;
    try { level = squad ? clubLevel(squad) : 0; } catch { level = 0; }
    levels.set(c.id, level);
  }
  const others = [...rest]
    .sort((a, b) => (levels.get(b.id)! - levels.get(a.id)!) || a.id.localeCompare(b.id))
    .map((c) => c.id);
  const brazilClubs: BrazilCupClubs = { serieA: byTier(1), serieB: byTier(2), serieC: byTier(3), others };
  const blocked = countryBlockedDays(BRAZIL_CUP.COUNTRY, `${args.year}-01-01`, `${args.year}-12-31`);
  const cup = generateBrazilCup({
    year: args.year,
    clubs: brazilClubs,
    tiers: Object.fromEntries(clubs.map((c) => [c.id, c.tier])),
    busyDates: await leagueBusyDates(args.service, args.saveId, busySlugs),
    blockedDates: blocked,
    seedKey: `${args.saveId}:${args.year}:${BRAZIL_CUP.COUNTRY}`,
  });
  if (!cup) return null;
  await writeCup(args.service, args.saveId, cup);
  return cup.meta;
}

/**
 * After a day's cup fixtures are written: draw the next stage of every cup whose stage `round`
 * just completed, and record the champion after the final. Returns what changed.
 */
export async function advanceCupStages(
  service: SaveService,
  saveId: string,
  playedRounds: Map<string, number[]>,
): Promise<Array<{ slug: string; drawnRound?: number; championId?: string }>> {
  const changes: Array<{ slug: string; drawnRound?: number; championId?: string }> = [];
  for (const [slug, roundsUnsorted] of playedRounds) {
    if (!isCupSlug(slug)) continue;
    let meta = await service.getLeagueMeta(saveId, slug);
    if (!meta?.cup) continue;
    const rounds = [...roundsUnsorted].sort((a, b) => a - b);
    if (isBrazilFormat(meta)) {
      changes.push(...(await advanceBrazilCup(service, saveId, meta, rounds)));
      continue;
    }
    for (const round of rounds) {
      const fixtures = (await service.getRound(saveId, slug, round))?.fixtures ?? [];
      if (fixtures.length > 0 && fixtures.every((f) => f.played) && !stageComplete(fixtures)) {
        logError("cups", `save ${saveId}: ${slug} round ${round} finished with a level, undecided tie`, {
          fixtureIds: fixtures.filter((f) => f.result && f.result.home === f.result.away).map((f) => f.id),
        });
      }
      const next = drawNextStage(meta, round, fixtures, `${saveId}:${meta.year}:${meta.cup!.country}`);
      if (next) {
        meta = next.meta;
        await service.writeRound(saveId, slug, next.round.round, next.round);
        await service.writeLeagueMeta(saveId, meta);
        changes.push({ slug, drawnRound: next.round.round });
        continue;
      }
      const champ = cupChampion(meta, fixtures);
      if (champ && meta.cup!.championId !== champ) {
        meta = { ...meta, cup: { ...meta.cup!, championId: champ } };
        await service.writeLeagueMeta(saveId, meta);
        changes.push({ slug, championId: champ });
      }
    }
  }
  return changes;
}

/**
 * Copa do Brasil after a day's games: a complete first leg writes the aggregate on its second leg; a decided stage
 * (single leg, or a second leg on aggregate) draws the next one (both legs of a two-leg stage); the final crowns the
 * champion. The date index already lists all 13 rounds, so only the round files and the meta are written.
 */
async function advanceBrazilCup(
  service: SaveService,
  saveId: string,
  start: LeagueSeasonMeta,
  rounds: number[],
): Promise<Array<{ slug: string; drawnRound?: number; championId?: string }>> {
  const changes: Array<{ slug: string; drawnRound?: number; championId?: string }> = [];
  const slug = start.leagueSlug;
  let meta = start;
  for (const round of rounds) {
    const fixtures = (await service.getRound(saveId, slug, round))?.fixtures ?? [];
    const stage = meta.cup!.stages.find((s) => s.round === round || s.rounds?.includes(round));
    if (!stage) continue;
    const twoLeg = !!stage.rounds && stage.rounds.length > 1;
    const isLeg1 = twoLeg && stage.rounds![0] === round;

    if (isLeg1) {
      if (fixtures.length > 0 && fixtures.every((f) => f.played && f.result)) {
        const leg2Round = stage.rounds![1]!;
        const leg2 = await service.getRound(saveId, slug, leg2Round);
        if (leg2) {
          const updated = leg2.fixtures.map((f) => {
            if (f.played || f.aggregate !== undefined) return f;
            const l1 = fixtures.find((x) => x.tieId === f.tieId);
            return l1 ? withAggregate(f, l1) : f;
          });
          await service.writeRound(saveId, slug, leg2Round, { ...leg2, fixtures: updated });
        }
      }
      continue;
    }

    if (!twoLeg && fixtures.length > 0 && fixtures.every((f) => f.played) && !stageComplete(fixtures)) {
      logError("cups", `save ${saveId}: ${slug} round ${round} finished with a level, undecided tie`, {
        fixtureIds: fixtures.filter((f) => f.result && f.result.home === f.result.away).map((f) => f.id),
      });
    }
    const previous = twoLeg ? (await service.getRound(saveId, slug, stage.rounds![0]!))?.fixtures : undefined;
    const next = drawNextBrazilStage(meta, round, fixtures, `${saveId}:${meta.year}:${meta.cup!.country}`, previous);
    if (next) {
      meta = next.meta;
      for (const r of next.rounds) await service.writeRound(saveId, slug, r.round, r);
      await service.writeLeagueMeta(saveId, meta);
      // The draw news names the first (or only) round of the new stage.
      changes.push({ slug, drawnRound: next.rounds[0]!.round });
      continue;
    }
    const champ = brazilCupChampion(meta, fixtures);
    if (champ && meta.cup!.championId !== champ) {
      meta = { ...meta, cup: { ...meta.cup!, championId: champ } };
      await service.writeLeagueMeta(saveId, meta);
      changes.push({ slug, championId: champ });
    }
  }
  return changes;
}

/** Cup slug of the player's country (from the leagueData catalog), or null. */
export async function playerCupSlug(leagueSlug: string): Promise<string | null> {
  const { getLeagueData } = await import("@/backend/advanceDay");
  const country = (await getLeagueData()).find((l) => l.slug === leagueSlug)?.country;
  return country ? cupSlugOf(country) : null;
}

/**
 * Supercopa do Brasil of `year` (final on 24/01): the Série A champion of `year − 1` (archive) against the Copa do
 * Brasil champion (`cupChampion`), filled with the two best Série A clubs by `clubLevel` when one is missing (first
 * season). Archives the previous edition. Null (nothing written) when the date is before `minDate`, the edition
 * already exists, or there are not two clubs.
 */
export async function createSupercup(a: {
  service: SaveService;
  saveId: string;
  year: number;
  index: SquadIndex;
  catalog: LeagueDataEntry[];
  pyramids: Pyramids;
  cupChampion: string | null;
  minDate?: string;
}): Promise<LeagueCalendarResult | null> {
  const date = `${a.year}-${SUPERCUP.DATE}`;
  if (a.minDate && date < a.minDate) return null;
  const old = await a.service.getLeagueMeta(a.saveId, SUPERCUP_SLUG);
  if (old && old.year >= a.year) return null;
  const { clubLevel, topLeagueOf } = await import("@/backend/continentalWorld");
  const serieA = topLeagueOf(SUPERCUP.COUNTRY, a.catalog, a.pyramids);
  if (!serieA) return null;
  const standings = (await a.service.readLeagueSeasonArchive(a.saveId, serieA, a.year - 1))?.standings ?? [];
  const input = {
    serieAChampion: standings[0]?.squadId ?? null,
    serieARunnerUp: standings[1]?.squadId ?? null,
    cupChampion: a.cupChampion,
  };
  let clubs = supercupClubs({ ...input, fallbackTop2: [] });
  if (!clubs) {
    const levels: { id: string; level: number }[] = [];
    for (const t of a.index.inLeague(serieA)) {
      const squad = await a.service.getSquadById(a.saveId, t.squadId);
      if (squad) levels.push({ id: t.squadId, level: clubLevel(squad) });
    }
    levels.sort((x, y) => y.level - x.level || x.id.localeCompare(y.id, undefined, { numeric: true }));
    clubs = supercupClubs({ ...input, fallbackTop2: levels.slice(0, 2).map((l) => l.id) });
  }
  if (!clubs) return null;
  if (old) {
    const nameOf = (id: string) => ({ name: a.index.byId(id)?.name ?? id, coachId: null, coachName: "" });
    await a.service.writeLeagueSeasonArchive(a.saveId, buildCupArchive(old, nameOf));
  }
  const cup = generateSupercup({ year: a.year, clubs, tiers: { [clubs[0]]: 1, [clubs[1]]: 1 } });
  await writeCup(a.service, a.saveId, cup);
  return cup;
}

/** The Supercopa slug when `clubId` plays the current edition, else null. */
export async function playerSupercupSlug(service: SaveService, saveId: string, clubId: string | null | undefined): Promise<string | null> {
  if (!clubId) return null;
  const meta = await service.getLeagueMeta(saveId, SUPERCUP_SLUG);
  return meta?.cup?.stages.some((s) => s.entrants.includes(clubId)) ? SUPERCUP_SLUG : null;
}
