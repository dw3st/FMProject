/**
 * Brazilian state championships (estaduais) — save I/O. Pure logic lives in src/Domain/estaduais/.
 * Each one lives in leagues/est_<uf>/ like a cup (meta `kind: "state"`, rounds, date index; no standings) and is NOT
 * part of meta.activeLeagues.
 */
import type { SaveService } from "@/backend/SaveService";
import type { SquadIndex } from "@/backend/squadIndex";
import type { LeagueDataEntry } from "@/backend/advanceDay";
import { continentalSlugsOf, countryByLeague, leagueBusyDates } from "@/backend/cupWorld";
import { ESTADUAIS } from "@/Domain/estaduais/config";
import { estadualParticipants, type EstadualClub } from "@/Domain/estaduais/participants";
import { estadualDates } from "@/Domain/estaduais/dates";
import { generateEstadual } from "@/Domain/estaduais/generate";
import { advanceEstadual } from "@/Domain/estaduais/progress";
import { estadualFinalOrder } from "@/Domain/estaduais/finalOrder";
import { poolFinalOrder } from "@/Domain/estaduais/poolOrder";
import { estadualSlugOf, isEstadualSlug } from "@/Domain/estaduais/ids";
import { STATE_NAMES } from "@/Domain/estaduais/names";
import { cupSlugOf } from "@/Domain/cups/cupIds";
import { buildKnockoutSeasonArchive } from "@/Domain/cups/cupRollover";
import { pyramidByLeague, tierOfLeague } from "@/Domain/season/countryRollover";
import { countryBlockedDays } from "@/Domain/national/fifaCalendar";
import { clubStateOf } from "@/Domain/world/clubStates";
import { logError } from "@/Logger";
import type { Fixture, LeagueSeasonMeta } from "@/types/calendarTypes";
import type { Pyramids } from "@/types/pyramidTypes";

/** Every Brazil club in the save (Séries A–D and the pool) with its state, pyramid tier and strength. */
async function brazilClubs(
  service: SaveService, saveId: string, index: SquadIndex, catalog: LeagueDataEntry[], pyramids: Pyramids,
): Promise<EstadualClub[]> {
  const countryOf = countryByLeague(catalog);
  const pyr = pyramidByLeague(pyramids);
  // Dynamic import: continentalWorld imports cupWorld, which this module imports.
  const { clubLevel } = await import("@/backend/continentalWorld");
  const out: EstadualClub[] = [];
  for (const league of index.leagues()) {
    if (countryOf.get(league) !== ESTADUAIS.COUNTRY) continue;
    const p = pyr.get(league);
    const tier = (p && tierOfLeague(p, league)) ?? 1;
    for (const t of index.inLeague(league)) {
      const state = clubStateOf(t.squadId);
      if (!state) continue;
      const squad = await service.getSquadById(saveId, t.squadId);
      let level = 0;
      try { level = squad ? clubLevel(squad) : 0; } catch { level = 0; }
      out.push({ id: t.squadId, state, tier, level });
    }
  }
  return out;
}

/**
 * Creates the estaduais of `year`: participants per state (`estadualParticipants`), the dates around the Brazil
 * leagues, the Copa do Brasil and the continentals with a Brazil club (and the FIFA days), one championship per state.
 * A state whose `est_<uf>` already has `year` (or later) is skipped; an older edition is archived first (one title).
 * Returns the metas written.
 */
export async function createEstaduais(a: {
  service: SaveService;
  saveId: string;
  year: number;
  index: SquadIndex;
  catalog: LeagueDataEntry[];
  pyramids: Pyramids;
}): Promise<LeagueSeasonMeta[]> {
  const { service, saveId, year, index, catalog, pyramids } = a;
  const clubs = await brazilClubs(service, saveId, index, catalog, pyramids);
  const participants = estadualParticipants(clubs);
  if (participants.size === 0) return [];

  const countryOf = countryByLeague(catalog);
  const brazilLeagues = [...countryOf].filter(([, c]) => c === ESTADUAIS.COUNTRY).map(([s]) => s);
  const continental = await continentalSlugsOf(service, saveId, ESTADUAIS.COUNTRY);
  const busy = await leagueBusyDates(service, saveId, [...brazilLeagues, cupSlugOf(ESTADUAIS.COUNTRY), ...continental]);
  const blocked = countryBlockedDays(
    ESTADUAIS.COUNTRY, `${year}-${ESTADUAIS.START_MMDD}`, `${year}-${ESTADUAIS.END_MMDD}`,
  );
  const dates = estadualDates(year, busy, blocked);
  if (!dates) {
    logError("estaduais", `save ${saveId}: no dates for the ${year} estaduais`);
    return [];
  }

  const nameOf = (id: string) => ({ name: index.byId(id)?.name ?? id, coachId: null, coachName: "" });
  const out: LeagueSeasonMeta[] = [];
  for (const [state, ids] of [...participants].sort(([x], [y]) => x.localeCompare(y))) {
    const slug = estadualSlugOf(state);
    const old = await service.getLeagueMeta(saveId, slug);
    if (old && old.year >= year) continue;
    if (old) {
      await service.writeLeagueSeasonArchive(
        saveId, buildKnockoutSeasonArchive(old, old.state?.championId ?? null, nameOf),
      );
    }
    let comp;
    try {
      comp = generateEstadual({ state, year, clubIds: ids, dates, shuffleKey: `${saveId}:${year}:${state}` });
    } catch (err) {
      logError("estaduais", `save ${saveId}: ${slug} ${year} not generated`, { error: String(err) });
      continue;
    }
    await service.writeLeagueMeta(saveId, comp.meta);
    for (const r of comp.rounds) await service.writeRound(saveId, slug, r.round, r);
    await service.writeDateIndex(saveId, slug, comp.dateIndex);
    out.push(comp.meta);
  }
  return out;
}

/** What an estadual did today: the new meta, the champion crowned and the knockout stages drawn. */
export interface EstadualChange {
  slug: string;
  meta: LeagueSeasonMeta;
  championId?: string;
  runnerUp?: string;
  drawn: ("sf" | "final")[];
}

/** Draw news of an estadual stage for one club: the leg-1 fixture's opponent, date and venue; null when not in it. */
export function estadualDrawFor(
  meta: LeagueSeasonMeta, stage: "sf" | "final", legFixtures: readonly Fixture[], clubId: string,
): { opponentId: string; tieDate: string; venue: "home" | "away" } | null {
  const st = meta.state?.stages.find((s) => s.name === stage);
  if (!st) return null;
  const f = legFixtures.find((x) => x.round === st.rounds[0] && (x.home === clubId || x.away === clubId));
  if (!f) return null;
  return { opponentId: f.home === clubId ? f.away : f.home, tieDate: f.date, venue: f.home === clubId ? "home" : "away" };
}

/**
 * After the day's rounds: advance every estadual that played a round today (semifinals when the first phase ends,
 * aggregate on leg 2, final, champion). Returns the metas that changed, with the champion crowned today.
 */
export async function advanceEstaduaisStages(
  service: SaveService,
  saveId: string,
  playedRounds: ReadonlyMap<string, number[]>,
): Promise<EstadualChange[]> {
  const out: EstadualChange[] = [];
  for (const [slug, rounds] of playedRounds) {
    if (!isEstadualSlug(slug)) continue;
    let meta = await service.getLeagueMeta(saveId, slug);
    if (!meta?.state) continue;
    const byRound = new Map<number, Fixture[]>();
    for (let r = 1; r <= meta.totalRounds; r++) byRound.set(r, (await service.getRound(saveId, slug, r))?.fixtures ?? []);
    let championId: string | undefined;
    let runnerUp: string | undefined;
    let changed = false;
    const drawn: ("sf" | "final")[] = [];
    const indexAdds: Record<string, number[]> = {};
    for (const played of [...rounds].sort((x, y) => x - y)) {
      const res = advanceEstadual(meta, byRound, played);
      if (!res) continue;
      changed = true;
      for (const w of res.writes) {
        await service.writeRound(saveId, slug, w.round, w);
        byRound.set(w.round, w.fixtures);
      }
      for (const [d, rs] of Object.entries(res.dateIndexAdds)) (indexAdds[d] ??= []).push(...rs);
      meta = res.meta;
      for (const e of res.events) {
        if (e.kind === "undecidedTie") logError("estaduais", `save ${saveId}: ${slug} ${e.stage} tie ${e.tieId} undecided`);
        if (e.kind === "champion") { championId = e.squadId; runnerUp = e.runnerUp; }
        if (e.kind === "drawn") drawn.push(e.stage);
      }
    }
    if (!changed) continue;
    if (Object.keys(indexAdds).length > 0) {
      const idx = { ...((await service.getDateIndex(saveId, slug)) ?? {}) };
      for (const [d, rs] of Object.entries(indexAdds)) {
        idx[d] = [...new Set([...(idx[d] ?? []), ...rs])].sort((x, y) => x - y);
      }
      await service.writeDateIndex(saveId, slug, idx);
    }
    await service.writeLeagueMeta(saveId, meta);
    out.push({ slug, meta, championId, runnerUp, drawn });
  }
  return out;
}

/** Champion's prize: PRIZE_SHARE of the Série D clubs' median TV money (0 without a Série D). */
export async function estadualPrize(service: SaveService, saveId: string, index: SquadIndex): Promise<number> {
  const tv: number[] = [];
  for (const t of index.inLeague(ESTADUAIS.SERIE_D_SLUG)) {
    const s = await service.getSquadById(saveId, t.squadId);
    if (s?.finances?.broadcasting !== undefined) tv.push(s.finances.broadcasting);
  }
  if (tv.length === 0) return 0;
  tv.sort((x, y) => x - y);
  const mid = Math.floor(tv.length / 2);
  const median = tv.length % 2 ? tv[mid]! : (tv[mid - 1]! + tv[mid]!) / 2;
  return Math.round(median * ESTADUAIS.PRIZE_SHARE);
}

/**
 * Final order of the estaduais pool league at the Brazil rollover (`poolFinalOrder`): the 32 promoted to the Série D
 * first. Each state's rank comes from its estadual of `year` (`estadualFinalOrder`); a state without one (a save made
 * before 12.63, a state below the minimum) ranks its pool clubs by level.
 */
export async function poolRolloverOrder(
  service: SaveService,
  saveId: string,
  year: number,
  poolIds: readonly string[],
  levelOf: (id: string) => number,
): Promise<string[]> {
  const pool = poolIds.map((id) => ({ id, state: clubStateOf(id), level: levelOf(id) }));
  const finalOrders = new Map<string, string[]>();
  for (const state of new Set(pool.map((c) => c.state).filter(Boolean))) {
    const slug = estadualSlugOf(state);
    const meta = await service.getLeagueMeta(saveId, slug);
    if (!meta?.state || meta.year !== year) continue;
    const fixtures: Fixture[] = [];
    for (let r = 1; r <= meta.totalRounds; r++) fixtures.push(...((await service.getRound(saveId, slug, r))?.fixtures ?? []));
    finalOrders.set(state, estadualFinalOrder(meta.state, fixtures));
  }
  return poolFinalOrder(pool, finalOrders);
}

/**
 * The estadual the club plays: the `est_<uf>` of its state whose meta lists it in a first-phase group; null for a
 * club outside Brazil's states, a state without an estadual or a club that is not in it.
 */
export async function playerEstadualSlug(
  service: SaveService, saveId: string, clubId: string | null | undefined,
): Promise<string | null> {
  if (!clubId) return null;
  const state = clubStateOf(clubId);
  if (!state) return null;
  const slug = estadualSlugOf(state);
  const meta = await service.getLeagueMeta(saveId, slug).catch(() => null);
  return meta?.state?.groups.some((g) => g.clubs.includes(clubId)) ? slug : null;
}

/** The estaduais in the save: each one's clubs and every date of its stages (busy days for the youth competitions). */
export async function estaduaisBusy(
  service: SaveService, saveId: string,
): Promise<{ clubs: Set<string>; dates: Set<string> }[]> {
  const out: { clubs: Set<string>; dates: Set<string> }[] = [];
  for (const uf of Object.keys(STATE_NAMES)) {
    const st = (await service.getLeagueMeta(saveId, estadualSlugOf(uf)).catch(() => null))?.state;
    if (!st) continue;
    out.push({ clubs: new Set(st.groups.flatMap((g) => g.clubs)), dates: new Set(st.stages.flatMap((s) => s.dates)) });
  }
  return out;
}
