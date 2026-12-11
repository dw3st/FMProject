import { ESTADUAIS } from "@/Domain/estaduais/config";

/** Only December and January can need next year's estaduais: the cheap guard before any read. */
export const estaduaisCreationWindow = (currentDate: string) => {
  const month = currentDate.slice(5, 7);
  return month === "12" || month === "01";
};

/**
 * The year whose estaduais must be created today, or null. Due when every Brazil league already rolled to `Y` (the
 * lowest of `brazilYears`), the estaduais of `Y` do not exist yet (`existingYear` < Y), today is before their first
 * date (`Y-01-10`), and the Copa do Brasil of `Y` exists (its dates are avoided) or it is already January of `Y`.
 */
export function estaduaisCreationYear(a: {
  currentDate: string;
  brazilYears: readonly number[];
  existingYear: number | null;
  cupYear: number | null;
}): number | null {
  if (a.brazilYears.length === 0) return null;
  const year = Math.min(...a.brazilYears);
  if (a.existingYear !== null && a.existingYear >= year) return null;
  if (a.currentDate >= `${year}-${ESTADUAIS.START_MMDD}`) return null;
  if ((a.cupYear ?? 0) < year && a.currentDate < `${year}-01-01`) return null;
  return year;
}
