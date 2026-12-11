import { addDays } from "@/Domain/dates";
import { spreadOnWeekday } from "@/Domain/calendar/spreadDates";

const DAY = 86_400_000;
const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const WEDNESDAY = 3;
const FINAL_BEFORE_END_DAYS = 7;
const MIN_GAP_DAYS = 3;

/**
 * Dates for `stages` cup stages inside [start, end − 7d]: spread evenly, snapped to a Wednesday
 * with no league game that day or the day before (`busy` = dates any club of the country plays
 * a league or continental game, plus `blocked`).
 *
 * `blocked` (FIFA dates and the country's national-team tournament, a subset of `busy`) only
 * matters when the normal search fails (a window too tight, or every day around a stage's target
 * taken): the fallback then re-chooses the remaining stages over the days left, never on a blocked
 * day if any other day exists, then avoiding a same-day clash (`busy`), then the day after one,
 * then a gap under 3 days (`spreadOnWeekday` → `fallbackAvoid`). The normal search is unchanged.
 */
export function scheduleStageDates(
  start: string,
  end: string,
  stages: number,
  busy: Set<string>,
  blocked: ReadonlySet<string> = new Set(),
): string[] {
  const lo = toMs(start);
  const hi = toMs(end) - FINAL_BEFORE_END_DAYS * DAY;
  // scheduleStageDates blocks a busy date AND the day after it; spreadOnWeekday only checks the
  // exact date, so pre-expand busy with each date's following day before delegating.
  const expandedBusy = new Set<string>();
  for (const d of busy) {
    expandedBusy.add(d);
    expandedBusy.add(toIso(toMs(d) + DAY));
  }
  return spreadOnWeekday(lo, hi, stages, WEDNESDAY, expandedBusy, MIN_GAP_DAYS, {
    fallbackAvoid: { never: blocked, hard: busy },
  });
}

/**
 * Where the ties of each cup stage may be moved to, by round: from the start of the cup to two days before the next
 * stage, so a moved tie is played and the next draw done before that stage. The final may go up to the end of the cup.
 *
 * A two-leg stage (`rounds`/`dates`, the Copa do Brasil) has a window per leg: leg 1 up to two days before leg 2, leg 2
 * from three days after leg 1 up to two days before the next stage. `resolveFixtureConflicts` also keeps the two legs
 * of a tie in order (by `tieId`).
 */
export function cupTieWindows(
  stages: ReadonlyArray<{ round: number; date: string; rounds?: number[]; dates?: string[] }>, start: string, end: string,
): Record<number, { start: string; end: string }> {
  const first = (s: { date: string; dates?: string[] }) => s.dates?.[0] ?? s.date;
  const sorted = [...stages].sort((a, b) => first(a).localeCompare(first(b)));
  const out: Record<number, { start: string; end: string }> = {};
  sorted.forEach((s, i) => {
    const next = sorted[i + 1];
    const stageEnd = next ? addDays(first(next), -2) : end;
    if (s.rounds && s.dates && s.rounds.length === 2 && s.dates.length === 2) {
      out[s.rounds[0]!] = { start, end: addDays(s.dates[1]!, -2) };
      out[s.rounds[1]!] = { start: addDays(s.dates[0]!, 3), end: stageEnd };
    } else {
      out[s.round] = { start, end: stageEnd };
    }
  });
  return out;
}
