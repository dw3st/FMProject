import { ESTADUAIS } from "@/Domain/estaduais/config";
import { pickDaysMinCost } from "@/Domain/calendar/pickDays";
import { addDays, daysBetween } from "@/Domain/dates";

const isWeekend = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return d === 0 || d === 6;
};

/**
 * DATES weekend days (Sat or Sun, alternating to give 6–8 days between rounds) from START to END of `year`, avoiding
 * `busy` (league/cup dates of any participant) and `blocked` (FIFA days); a busy weekend day is swapped for the other
 * weekend day of the same week. Picks with pickDaysMinCost: cost 1e6 busy, 1e9 blocked, 10 a weekday, 1/day off the
 * evenly spaced target; minGap 3. Returns null when it cannot fit.
 */
export function estadualDates(year: number, busy: ReadonlySet<string>, blocked: ReadonlySet<string>): string[] | null {
  const start = `${year}-${ESTADUAIS.START_MMDD}`;
  const end = `${year}-${ESTADUAIS.END_MMDD}`;
  const days = daysBetween(start, end) + 1;
  const k = ESTADUAIS.DATES;
  const iso = (j: number) => addDays(start, j);
  const target = (i: number) => (i * (days - 1)) / (k - 1);
  const picks = pickDaysMinCost({
    days, k, minGap: 3,
    dayCost: (j, i) => {
      const d = iso(j);
      return (blocked.has(d) ? 1e9 : 0) + (busy.has(d) ? 1e6 : 0) + (isWeekend(d) ? 0 : 10) + Math.abs(j - target(i));
    },
    gapCost: (g) => Math.abs(g - 7) * 0.1,
  });
  return picks ? picks.map(iso) : null;
}
