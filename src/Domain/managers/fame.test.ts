import { describe, expect, test } from "bun:test";
import { careerFamePoints, managerFameBand, managerFamePoints } from "@/Domain/managers/fame";
import { FAME } from "@/Domain/managers/assets";

describe("manager fame", () => {
  test("no career and no belongings = no fame", () => {
    expect(managerFamePoints({})).toBe(0);
    expect(managerFameBand({})).toBe(0);
  });

  test("titles and the world award make a star without belongings", () => {
    const career = {
      titles: [{ points: 150 }, { points: 100 }, { points: 100 }, { points: 50 }],
      awards: [{ kind: "world_manager" as const }, { kind: "best_manager" as const }],
    };
    expect(careerFamePoints(career)).toBe(590);
    expect(managerFameBand(career)).toBeGreaterThanOrEqual(3);
  });

  test("one promotion is low fame; belongings add on top, capped", () => {
    expect(managerFameBand({ titles: [{ points: 20 }] })).toBe(0);
    const big = managerFamePoints({ titles: [{ points: 3000 }] }, { home: 5, car: 5 });
    expect(big).toBe(FAME.MAX_REPUTATION);
  });
});
