import { describe, expect, test } from "bun:test";
import { CRAFT } from "@/Domain/craft/craftConfig";
import { componentValue, mixFor, physicalCounts, recipeFor, recipeValue, worksRecipe } from "@/Domain/craft/recipes";

const R = 100_000_000;
describe("craft recipes", () => {
  test("component value is the sum of its materials at the base price", () => {
    // beam = 3 steel + 1 concrete
    expect(componentValue("beam", R)).toBe(Math.round(R * (3 * CRAFT.MATERIAL_SHARE.steel + CRAFT.MATERIAL_SHARE.concrete)));
  });
  test("mix by works", () => {
    expect(mixFor({ kind: "repair", item: "gym" })).toEqual({ gymKit: 2, beam: 1 });
    expect(mixFor({ kind: "stand" })).toEqual({ slab: 3, beam: 2, seat: 4 });
    expect(mixFor({ kind: "comfort" })).toEqual({ seat: 3, slab: 1 });
    const training = mixFor({ kind: "training" });
    expect(training.turfPanel).toBe(1);
    expect(training.medKit).toBe(2);
  });
  test("recipe value is close to the cost and never empty", () => {
    const cost = 600_000;
    const r = recipeFor({ kind: "repair", item: "gym" }, cost, R);
    expect(r.gymKit).toBeGreaterThan(0);
    expect(Math.abs(recipeValue(r, R) - cost) / cost).toBeLessThan(0.2);
    const tiny = recipeFor({ kind: "repair", item: "gym" }, 1, R);
    expect(tiny).toEqual({ gymKit: 2, beam: 1 });
  });

  test("physical counts: one seat per seat, whole pitch, repair share (12.49)", () => {
    const f = { stands: [{ id: "north", seats: 10_000 }, { id: "south", seats: 10_000 }, { id: "east", seats: 20_000 }, { id: "west", seats: 20_000 }],
      items: { stadiumPitch: { level: 6, wear: 0.7071 } } } as unknown as Parameters<typeof physicalCounts>[1];
    expect(physicalCounts({ kind: "stand", seats: 2000 }, f)).toEqual({ seat: 2000 });
    expect(physicalCounts({ kind: "comfort" }, f)).toEqual({ seat: 60_000 });
    expect(physicalCounts({ kind: "turf" }, f)).toEqual({ turfPanel: CRAFT.ITEM_UNITS.stadiumPitch!.turfPanel });
    expect(physicalCounts({ kind: "repair", item: "stadiumPitch", to: 100 }, f)).toEqual({ turfPanel: Math.round(72 * 0.5 * 0.6) });
    expect(physicalCounts({ kind: "workshop" }, f)).toEqual({});
  });
  test("stand: exactly the seats added, structure fills the cost, whatever the revenue", () => {
    const f = { stands: [], items: {} } as unknown as Parameters<typeof worksRecipe>[3];
    for (const rev of [3_000_000, 20_000_000, 200_000_000]) {
      const cost = 2000 * 3000;
      const r = worksRecipe({ kind: "stand", seats: 2000 }, cost, rev, f);
      expect(r.seat).toBe(2000);
      expect(r.slab! + r.beam!).toBeGreaterThan(0);
      expect(Math.abs(recipeValue(r, rev) - cost) / cost).toBeLessThan(0.05);
    }
  });
});
