import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import type { AttributeId } from "@/Domain/attributes";
import { attrDisplay } from "@/Domain/attributes";
import { getMainRole } from "@/Domain/roles";
import { rangeMid, seenAttributeRange } from "@/Domain/scouting/seen";
import { visibleAttributeGroups, type AttributeGroupId } from "@/Domain/scout/scoutFilterState";

/**
 * Side-by-side comparison of two players of the same line on the squad screen (user request, 12.57): the pinned
 * player against the one under the pointer. Values on the 0–100 screen scale, as the scout sees them (a blurred
 * attribute counts by the middle of its range; a hidden one is null and has no difference).
 */
export interface CompareRow { id: AttributeId; a: number | null; b: number | null; diff: number | null }
export interface CompareGroup { id: AttributeGroupId; rows: CompareRow[] }

/** Line of a player for the comparison: GK, DEF, MID or FWD, by his natural position. */
export function compareLine(p: Pick<DisplayPlayer, "natural" | "pos">): string {
  return getMainRole(p.natural ?? p.pos);
}

/** Two different players of the same line can be compared. */
export function canCompare(a: DisplayPlayer, b: DisplayPlayer): boolean {
  return a.id !== b.id && compareLine(a) === compareLine(b);
}

function shownValue(p: DisplayPlayer, id: AttributeId): number | null {
  if (p.hiddenAttrs) return null;
  const raw = p.stats[id] ?? 0;
  const range = seenAttributeRange(raw, p.statNoise);
  return attrDisplay(range ? rangeMid(range) : raw);
}

/** Attribute groups for the line (keepers without the attack group, outfield players without the keeper one). */
export function comparePlayers(a: DisplayPlayer, b: DisplayPlayer): CompareGroup[] {
  const gk = compareLine(a) === "GK";
  const groups = visibleAttributeGroups().filter((g) => (gk ? g.id !== "attack" : g.id !== "goalkeeper"));
  if (gk) groups.sort((x, y) => (x.id === "goalkeeper" ? -1 : y.id === "goalkeeper" ? 1 : 0));
  return groups.map((g) => ({
    id: g.id,
    rows: g.attributes.map((id) => {
      const va = shownValue(a, id);
      const vb = shownValue(b, id);
      return { id, a: va, b: vb, diff: va === null || vb === null ? null : va - vb };
    }),
  }));
}
