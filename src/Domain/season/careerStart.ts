/** First playable day of a career in a calendar-year league (the Copa do Brasil opens on 06/01). */
export const CALENDAR_YEAR_CAREER_START_MMDD = "01-06";

/**
 * The career's first day for a league starting on `leagueStart`: a cross-year league keeps its own start;
 * a calendar-year league starts on 06/01 of its season year (or its own start, if that comes earlier).
 */
export function careerStartFor(leagueStart: string, crossYear: boolean): string {
  if (crossYear) return leagueStart;
  const candidate = `${leagueStart.slice(0, 4)}-${CALENDAR_YEAR_CAREER_START_MMDD}`;
  return candidate < leagueStart ? candidate : leagueStart;
}
