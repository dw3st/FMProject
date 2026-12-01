import { describe, expect, test } from "bun:test";
import { addMaterials } from "@/Domain/craft/stock";
import { advanceQueue, benchCount, cancelJob, enqueue, jobDays, maxOrderQty, moveJob, newCraft, rollQuality } from "@/Domain/craft/workshop";
import { CRAFT as CRAFT_MAX } from "@/Domain/craft/craftConfig";

const ctx = { saveId: "s1", clubId: "c1", foremanStars: 3, foremanSpeed: 1 };
function withSteel(n: number) {
  const c = newCraft();
  return { ...c, stock: addMaterials(addMaterials(c.stock, "standard", { steel: n * 3 }), "standard", { concrete: n }) };
}

describe("workshop", () => {
  test("benches and lot days", () => {
    expect(benchCount(1)).toBe(2);
    expect(benchCount(5)).toBe(6);
    expect(jobDays("beam", 5, 1, 1)).toBe(2);
    expect(jobDays("beam", 5, 5, 1)).toBe(2); // 2 × 0.6 = 1.2 → 2
    expect(jobDays("beam", 10, 1, 1)).toBe(4);
  });
  test("enqueue takes materials; refuses short or locked", () => {
    const c = withSteel(5);
    expect(enqueue(c, { component: "beam", qty: 6 }, ctx)).toEqual({ error: "missingMaterials" });
    expect(enqueue(c, { component: "gymKit", qty: 1 }, ctx)).toEqual({ error: "locked" });
    expect(enqueue(c, { component: "beam", qty: 1, goodShare: 2 }, ctx)).toEqual({ error: "invalidQty" });
    const r = enqueue(c, { component: "beam", qty: 5 }, ctx);
    if ("error" in r) throw new Error(r.error);
    expect(r.craft.stock.materials.steel.standard).toBe(0);
    expect(r.craft.queue).toHaveLength(1);
  });
  test("a day starts jobs on free benches and finishes them", () => {
    let c = withSteel(5);
    const r = enqueue(c, { component: "beam", qty: 5 }, ctx);
    if ("error" in r) throw new Error(r.error);
    c = r.craft;
    const d1 = advanceQueue(c, "2027-03-01", ctx);
    expect(d1.craft.queue[0]!.startedOn).toBe("2027-03-01");
    expect(d1.craft.queue[0]!.doneOn).toBe("2027-03-03");
    const d3 = advanceQueue(d1.craft, "2027-03-03", ctx);
    expect(d3.craft.queue).toHaveLength(0);
    expect(d3.done.beam).toBe(5);
    const c3 = d3.craft.stock.components.beam;
    expect(c3.common + c3.good + c3.excellent).toBe(5);
  });
  test("cancel and move", () => {
    let c = withSteel(10);
    for (const qty of [5, 5]) { const r = enqueue(c, { component: "beam", qty }, ctx); if ("error" in r) throw new Error(); c = r.craft; }
    const [a, b] = c.queue;
    const moved = moveJob(c, b!.id, "up")!;
    expect(moved.queue[0]!.id).toBe(b!.id);
    const cancelled = cancelJob(c, a!.id)!;
    expect(cancelled.queue).toHaveLength(1);
    expect(cancelled.stock.materials.steel.standard).toBe(15);
  });
  test("cancel returns exactly the good units taken", () => {
    let s = addMaterials(newCraft().stock, "good", { steel: 2 });
    s = addMaterials(s, "standard", { steel: 1, concrete: 1 });
    const r = enqueue({ ...newCraft(), stock: s }, { component: "beam", qty: 1 }, ctx);
    if ("error" in r) throw new Error(r.error);
    const back = cancelJob(r.craft, r.craft.queue[0]!.id)!;
    expect(back.stock.materials.steel).toEqual({ standard: 1, good: 2 });
    expect(back.stock.materials.concrete).toEqual({ standard: 1, good: 0 });
    const started = advanceQueue(r.craft, "2027-03-01", ctx).craft;
    const half = cancelJob(started, started.queue[0]!.id)!;
    expect(half.stock.materials.steel.good).toBeLessThanOrEqual(2);
    expect(half.stock.materials.steel.good + half.stock.materials.steel.standard).toBe(1);
  });
  test("quality draw is deterministic and gets better with the foreman", () => {
    const q1 = rollQuality(`s1:j1`, 0, { foremanStars: 3, level: 1 });
    expect(q1).toEqual(rollQuality(`s1:j1`, 0, { foremanStars: 3, level: 1 }));
    let exc3 = 0, exc5 = 0;
    for (let i = 0; i < 400; i++) {
      if (rollQuality(`k${i}`, 0, { foremanStars: 3, level: 1 }) === "excellent") exc3++;
      if (rollQuality(`k${i}`, 1, { foremanStars: 5, level: 5 }) === "excellent") exc5++;
    }
    expect(exc5).toBeGreaterThan(exc3);
  });
});


describe("maxOrderQty", () => {
  test("the scarcest material decides, by supplier", () => {
    const [m, n] = (Object.entries(CRAFT_MAX.RECIPES.seat.materials) as [string, number][])[0]!;
    const materials: Record<string, { standard: number; good: number }> = {};
    for (const [k, per] of Object.entries(CRAFT_MAX.RECIPES.seat.materials)) materials[k] = { standard: per * 50, good: per * 50 };
    materials[m] = { standard: n * 3, good: n * 4 };
    expect(maxOrderQty("seat", { materials }, "auto", 500)).toBe(7);
    expect(maxOrderQty("seat", { materials }, "standard", 500)).toBe(3);
    expect(maxOrderQty("seat", { materials }, "good", 500)).toBe(4);
    expect(maxOrderQty("seat", { materials }, "auto", 5)).toBe(5);
    expect(maxOrderQty("seat", { materials: {} }, "auto", 500)).toBe(0);
  });
});
