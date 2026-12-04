import ROLES from "@/Data/roles.json";
import type { PlayerStatsRecord } from "@/types/playerTypes";

type Key = keyof PlayerStatsRecord;
export type AttributeColumnId = "technical" | "goalkeeping" | "mental" | "physical";
export interface AttributeColumn { id: AttributeColumnId; keys: Key[] }

/** A key attribute weighs at least this share of the heaviest attribute of the natural role. */
export const KEY_ATTR_SHARE = 0.8;

/** The three attribute columns of the player profile (spec 2026-12-04). */
export function attributeColumns(isKeeper: boolean, showMental: boolean): AttributeColumn[] {
  const first: AttributeColumn = isKeeper
    ? { id: "goalkeeping", keys: ["reflex", "jump", "passing"] }
    : { id: "technical", keys: ["finishing", "dribbling", "passing", "tackling", "heading"] };
  const mental: Key[] = ["vision", "pressing", ...(showMental ? (["decisions", "composure", "flair", "anticipation"] as Key[]) : [])];
  const physical: Key[] = isKeeper ? ["speed", "acceleration", "strength", "stamina"] : ["speed", "acceleration", "strength", "stamina", "jump"];
  return [first, { id: "mental", keys: mental }, { id: "physical", keys: physical }];
}

/** Attributes that matter most for `role` (`roles.json` attrWeights ≥ 80% of the heaviest). */
export function keyAttributes(role: string): Set<string> {
  const w = (ROLES as Record<string, { attrWeights?: Record<string, number> }>)[role]?.attrWeights;
  if (!w) return new Set();
  const max = Math.max(...Object.values(w));
  return new Set(Object.entries(w).filter(([, v]) => v >= max * KEY_ATTR_SHARE).map(([k]) => k));
}
