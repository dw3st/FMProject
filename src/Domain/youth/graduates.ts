import { addDays } from "@/Domain/dates";
import { YOUTH as Y } from "@/Domain/youth/youthConfig";
import type { RosterPlayer } from "@/types/playerTypes";

/**
 * Academy graduates (`.claude/rules/game/youth.md` → "Formandos"): a human academy player who reached the age limit at
 * the rollover stays in the academy, marked, for `GRADUATE_DAYS`, so the manager decides what to do with him.
 */
export function markGraduating(players: RosterPlayer[], date: string): RosterPlayer[] {
  const until = addDays(date, Y.GRADUATE_DAYS);
  return players.map((p) => (p.graduating ? p : { ...p, graduating: { until } }));
}

/** The academy split on a day: who still waits and who ran out of time (leaves free today). */
export function dueGraduates(youth: RosterPlayer[], date: string): { kept: RosterPlayer[]; due: RosterPlayer[] } {
  const due = youth.filter((p) => p.graduating && p.graduating.until < date);
  if (due.length === 0) return { kept: youth, due };
  const gone = new Set(due.map((p) => p.id));
  return { kept: youth.filter((p) => !gone.has(p.id)), due };
}

/** The mark off (promoted, or the record leaves the academy). */
export function withoutGraduating(p: RosterPlayer): RosterPlayer {
  if (!p.graduating) return p;
  const { graduating: _g, ...rest } = p;
  return rest;
}

export type GraduateAction = "promote" | "sell" | "loan" | "release";
export const GRADUATE_ACTIONS: readonly GraduateAction[] = ["promote", "sell", "loan", "release"];
export const isGraduateAction = (v: unknown): v is GraduateAction => typeof v === "string" && (GRADUATE_ACTIONS as readonly string[]).includes(v);
