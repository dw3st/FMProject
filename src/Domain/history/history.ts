import type { PlayerHistoryRow, PlayerSeasonLog, RosterPlayer } from "@/types/playerTypes";
import { weightedScore } from "@/Domain/playerRating";

/** Pure player-history helpers (`.claude/rules/game/history.md`). No I/O. */

export interface HistoryClub {
  squadId: string;
  clubName: string;
  league: string;
}

/** "2026-27" for a league crossing the year, "2027" otherwise. */
export function seasonLabel(year: number, start: string, end: string): string {
  if (start.slice(0, 4) !== end.slice(0, 4)) return `${year}-${String((year + 1) % 100).padStart(2, "0")}`;
  return String(year);
}

/** Games and goals of a whole career, all clubs and competitions: the rows split a season, never repeat it. */
export function careerTotals(rows: readonly PlayerHistoryRow[] | undefined): { apps: number; goals: number } {
  let apps = 0, goals = 0;
  for (const r of rows ?? []) { apps += r.apps; goals += r.goals; }
  return { apps, goals };
}

/** Season counters a history row is made of (also the shape of an open partial row's stats). */
interface RowStats {
  apps: number; goals: number; assists: number; ratingSum: number;
  cupApps: number; cupGoals: number; contApps: number; contGoals: number;
  yellowCards: number; redCards: number; injuries: number; daysInjured: number; mvps: number;
}

function statsOfLog(log: PlayerSeasonLog): RowStats {
  return {
    apps: log.appearances, goals: log.goals, assists: log.assists,
    ratingSum: log.avgRating > 0 ? log.avgRating * log.appearances : 0,
    cupApps: log.cup?.appearances ?? 0, cupGoals: log.cup?.goals ?? 0,
    contApps: log.continental?.appearances ?? 0, contGoals: log.continental?.goals ?? 0,
    yellowCards: log.yellowCards ?? 0, redCards: log.redCards ?? 0,
    injuries: log.injuries ?? 0, daysInjured: log.daysInjured ?? 0, mvps: log.mvps ?? 0,
  };
}

/**
 * Partial rows written since the last season reset (`open: true`): their stats are still inside the
 * player's `seasonLog`, so every later row of the same log subtracts them.
 */
function openPartials(history: PlayerHistoryRow[] | undefined): PlayerHistoryRow[] {
  return (history ?? []).filter((r) => r.open);
}

/** `log` minus the open partial rows (never below 0). */
function remainingStats(log: PlayerSeasonLog, history: PlayerHistoryRow[] | undefined): RowStats {
  const s = statsOfLog(log);
  for (const r of openPartials(history)) {
    s.apps -= r.apps; s.goals -= r.goals; s.assists -= r.assists;
    s.ratingSum -= (r.avgRating ?? 0) * r.apps;
    s.cupApps -= r.cupApps; s.cupGoals -= r.cupGoals; s.contApps -= r.contApps; s.contGoals -= r.contGoals;
    s.yellowCards -= r.yellowCards; s.redCards -= r.redCards;
    s.injuries -= r.injuries; s.daysInjured -= r.daysInjured; s.mvps -= r.mvps ?? 0;
  }
  for (const k of Object.keys(s) as (keyof RowStats)[]) s[k] = Math.max(0, s[k]);
  return s;
}

function rowFromStats(s: RowStats, club: HistoryClub, season: string, titles: string[]): PlayerHistoryRow | null {
  if (s.apps <= 0) return null;
  const avg = s.ratingSum > 0 ? s.ratingSum / s.apps : 0;
  return {
    season, squadId: club.squadId, clubName: club.clubName, league: club.league,
    apps: s.apps, goals: s.goals, assists: s.assists,
    avgRating: avg > 0 ? Math.round(avg * 100) / 100 : null,
    cupApps: s.cupApps, cupGoals: s.cupGoals, contApps: s.contApps, contGoals: s.contGoals,
    yellowCards: s.yellowCards, redCards: s.redCards, injuries: s.injuries, daysInjured: s.daysInjured,
    ...(s.mvps > 0 ? { mvps: s.mvps } : {}),
    titles: [...titles],
  };
}

/**
 * The row of the player's current club from a season log: the log totals minus the open partial
 * rows (stints at clubs he left earlier this season). `null` when nothing is left (no games here).
 */
export function historyRowFromLog(
  log: PlayerSeasonLog | undefined, club: HistoryClub, season: string, titles: string[] = [],
  history?: PlayerHistoryRow[],
): PlayerHistoryRow | null {
  if (!log) return null;
  return rowFromStats(remainingStats(log, history), club, season, titles);
}

/** The row with how he arrived, when it is the first one of this spell at the club. */
export function withArrival(row: PlayerHistoryRow | null, player: RosterPlayer): PlayerHistoryRow | null {
  const a = player.arrival;
  if (!row || !a || a.squadId !== row.squadId) return row;
  if ((player.history ?? []).some((r) => r.arrival?.squadId === a.squadId && r.arrival.on === a.on)) return row;
  return { ...row, arrival: a };
}

/** Appends `row` (if any) to the player's history. Returns the same player when nothing changes. */
function appendHistoryRow(player: RosterPlayer, row: PlayerHistoryRow | null): RosterPlayer {
  if (!row) return player;
  return { ...player, history: [...(player.history ?? []), row] };
}

/**
 * A player leaves a club mid-season (transfer): appends an open partial row with his stats at the
 * old club so far. The `seasonLog` is NOT touched — the engine reads its form/training data and the
 * league archive, rankings, stars and retirement read its totals; the next season row subtracts
 * the open partials instead (`.claude/rules/game/history.md`).
 */
export function closePartialSeason(
  player: RosterPlayer, club: HistoryClub, season: string, opts: { loan?: boolean } = {},
): RosterPlayer {
  const row = withArrival(historyRowFromLog(player.seasonLog, club, season, [], player.history), player);
  return row
    ? appendHistoryRow(player, { ...row, partial: true, open: true, ...(opts.loan ? { loan: true as const } : {}) })
    : player;
}

/**
 * The season log was reset (rollover): its open partial rows are settled. An open partial row at a
 * club of `titlesByClub` (a club of the same rolled league) also gets that club's titles.
 */
function settleOpenPartials(
  history: PlayerHistoryRow[] | undefined, titlesByClub: Record<string, string[]>,
): PlayerHistoryRow[] | undefined {
  if (!history?.some((r) => r.open)) return history;
  return history.map((r) => {
    if (!r.open) return r;
    const { open: _, ...rest } = r;
    const extra = (titlesByClub[r.squadId] ?? []).filter((t) => !rest.titles.includes(t));
    return extra.length > 0 ? { ...rest, titles: [...rest.titles, ...extra] } : rest;
  });
}

/** Merges new titles into a pending map (no duplicates). */
export function addPendingTitle(
  pending: Record<string, string[]>, squadId: string, title: string,
): Record<string, string[]> {
  const cur = pending[squadId] ?? [];
  if (cur.includes(title)) return pending;
  return { ...pending, [squadId]: [...cur, title] };
}

/**
 * Season-end rows for one squad at rollover: every player gets the row of his closed log (from the
 * archive, since the squad is already reset) minus his open partial rows (stints at clubs he left
 * this season), plus the club's titles (`titlesByClub[club.squadId]`: league + pending titles). The
 * open partials are then settled; one at a club of `titlesByClub` (same league, e.g. a player sold
 * by the champion to a rival) gets that club's titles too. A player without games here gets no row.
 */
/** The player with his career-best level brought up to date (the same object when it did not grow). */
export function withPeakLevel(p: RosterPlayer): RosterPlayer {
  const level = Math.round(weightedScore(p.stats, p.positions[0] ?? "CM") * 100) / 100;
  return level > (p.peakLevel ?? 0) ? { ...p, peakLevel: level } : p;
}

export function closeSeasonForPlayers(
  players: RosterPlayer[], logs: Record<string, PlayerSeasonLog>, club: HistoryClub, season: string,
  titlesByClub: Record<string, string[]>,
): RosterPlayer[] {
  const titles = titlesByClub[club.squadId] ?? [];
  return players.map((before) => {
    const p = withPeakLevel(before);
    const base = withArrival(historyRowFromLog(logs[p.id], club, season, titles, p.history), p);
    // A player on loan at the rollover: his row at the borrowing club is a loan stint.
    const row = base && p.loan ? { ...base, loan: true as const } : base;
    const history = settleOpenPartials(p.history, titlesByClub);
    const settled = history === p.history ? p : { ...p, history };
    return appendHistoryRow(settled, row);
  });
}

/**
 * A title decided after the club's rollover (the Copa do Brasil final, after the Brazil league ends): added to his
 * last closed row at that club for that season (not an open partial). The same player when he has no such row or
 * already has the title.
 */
export function addTitleToClosedSeason(p: RosterPlayer, squadId: string, season: string, title: string): RosterPlayer {
  const rows = p.history ?? [];
  let i = rows.length - 1;
  while (i >= 0 && !(rows[i]!.squadId === squadId && rows[i]!.season === season && !rows[i]!.open)) i--;
  if (i < 0 || rows[i]!.titles.includes(title)) return p;
  const history = rows.slice();
  history[i] = { ...rows[i]!, titles: [...rows[i]!.titles, title] };
  return { ...p, history };
}
