import { ICC_BRACKET, type IccSide } from "@/Domain/intercontinental/iccConfig";
import type { IntercontinentalMetaData } from "@/types/calendarTypes";

/**
 * The days an Intercontinental Cup club may still play on, for the games whose sides are not known yet (no fixture
 * written). A club that could reach such a game (its own entry, or the winner of a game it may still win) counts as
 * busy on its date, so a league game never moves next to it. Games already written are fixtures and count by
 * themselves.
 */
export function iccPendingClubDates(meta: IntercontinentalMetaData): { club: string; date: string }[] {
  const byN = new Map(meta.matches.map((m) => [m.n, m]));
  const slotOf = new Map(ICC_BRACKET.map((s) => [s.n, s]));
  const sideClubs = (side: IccSide): string[] => {
    if ("confed" in side) {
      const id = meta.entrants[side.confed]?.clubId;
      return id ? [id] : [];
    }
    return matchClubs(side.winnerOf);
  };
  const matchClubs = (n: number): string[] => {
    const m = byN.get(n as 1);
    if (m?.done) return m.winner ? [m.winner] : [];
    const slot = slotOf.get(n as 1);
    return slot ? [...sideClubs(slot.home), ...sideClubs(slot.away)] : [];
  };
  const out: { club: string; date: string }[] = [];
  for (const m of meta.matches) {
    if (m.done || (m.home !== undefined && m.away !== undefined)) continue;
    for (const club of new Set(matchClubs(m.n))) out.push({ club, date: m.date });
  }
  return out;
}
