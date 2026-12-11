import { ESTADUAIS } from "@/Domain/estaduais/config";

export interface EstadualFormat { format: "league" | "groups"; groups: string[][]; firstRounds: number }

const rounds = (n: number) => (n % 2 === 0 ? n - 1 : n);

/**
 * ≤ LEAGUE_MAX clubs and a single round robin fits FIRST_PHASE_DATES: one league; else two groups (snake by level).
 * A league of 9–12 clubs would need 9–11 single round robin dates, more than 7, so in practice "league" means 4–8
 * clubs (≤ 7 rounds) and 9–16 clubs make two groups of 5–8 (≤ 7 rounds). More than 16 clubs (series clubs always
 * stay) can need more than 7 rounds; it is returned anyway, with firstRounds above FIRST_PHASE_DATES.
 * Input ids are expected ordered strongest first (as estadualParticipants returns them).
 */
export function estadualFormat(clubIds: readonly string[]): EstadualFormat {
  const n = clubIds.length;
  const leagueRounds = rounds(n);
  if (n <= ESTADUAIS.LEAGUE_MAX && leagueRounds <= ESTADUAIS.FIRST_PHASE_DATES) {
    return { format: "league", groups: [[...clubIds]], firstRounds: leagueRounds };
  }
  const a: string[] = [], b: string[] = [];
  clubIds.forEach((id, i) => ((i % 4 === 0 || i % 4 === 3) ? a : b).push(id));
  const size = Math.max(a.length, b.length);
  return { format: "groups", groups: [a, b], firstRounds: rounds(size) };
}
