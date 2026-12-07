import { describe, expect, test } from "bun:test";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { canCompare, comparePlayers } from "@/Domain/squad/comparePlayers";

const base = { speed: 5, acceleration: 5, strength: 5, stamina: 5, finishing: 5, dribbling: 5, passing: 5, vision: 5,
  tackling: 5, pressing: 5, heading: 5, reflex: 5, jump: 5, decisions: 5, composure: 5, flair: 5, anticipation: 5 };
const p = (id: string, natural: string, stats: Partial<typeof base> = {}, extra: Partial<DisplayPlayer> = {}) =>
  ({ id, natural, pos: natural, stats: { ...base, ...stats }, ...extra }) as unknown as DisplayPlayer;

describe("comparePlayers", () => {
  test("same line only, never the same player", () => {
    expect(canCompare(p("a", "CDM"), p("b", "CAM"))).toBe(true);
    expect(canCompare(p("a", "CDM"), p("b", "CB"))).toBe(false);
    expect(canCompare(p("a", "CDM"), p("a", "CDM"))).toBe(false);
  });

  test("differences on the 0-100 scale", () => {
    const rows = comparePlayers(p("a", "CM", { passing: 6.2 }), p("b", "CM", { passing: 5.8 })).flatMap((g) => g.rows);
    expect(rows.find((r) => r.id === "passing")).toEqual({ id: "passing", a: 62, b: 58, diff: 4 });
    expect(rows.some((r) => r.id === "reflex")).toBe(false);
  });

  test("keepers start with the keeper group and skip attack", () => {
    const groups = comparePlayers(p("a", "GK"), p("b", "GK")).map((g) => g.id);
    expect(groups[0]).toBe("goalkeeper");
    expect(groups).not.toContain("attack");
  });

  test("a hidden attribute has no difference", () => {
    const rows = comparePlayers(p("a", "ST"), p("b", "ST", {}, { hiddenAttrs: true })).flatMap((g) => g.rows);
    expect(rows[0]!.b).toBeNull();
    expect(rows[0]!.diff).toBeNull();
  });
});
