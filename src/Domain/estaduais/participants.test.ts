import { describe, expect, test } from "bun:test";
import { estadualParticipants, type EstadualClub } from "@/Domain/estaduais/participants";

const mk = (state: string, n: number, tier: number, prefix: string): EstadualClub[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, state, tier, level: 10 - i * 0.1 }));

describe("estadualParticipants", () => {
  test("keeps all series clubs and the strongest pool clubs up to the cap", () => {
    const m = estadualParticipants([...mk("SP", 3, 2, "s"), ...mk("SP", 20, 5, "p")]);
    const ids = m.get("SP")!;
    expect(ids).toHaveLength(16);
    expect(ids.slice(0, 3)).toEqual(["s0", "s1", "s2"]);
    expect(ids.slice(3)).toEqual(Array.from({ length: 13 }, (_, i) => `p${i}`));
  });
  test("over the cap, the highest series stay and the lowest drop", () => {
    const ids = estadualParticipants([...mk("SP", 6, 4, "d"), ...mk("SP", 13, 1, "a"), ...mk("SP", 5, 5, "p")]).get("SP")!;
    expect(ids).toHaveLength(16);
    expect(ids.filter((id) => id.startsWith("a"))).toHaveLength(13);
    expect(ids.filter((id) => id.startsWith("d"))).toEqual(["d0", "d1", "d2"]);
    expect(ids.some((id) => id.startsWith("p"))).toBe(false);
  });
  test("a state with 3 clubs has no championship", () => {
    expect(estadualParticipants(mk("AC", 3, 5, "p")).has("AC")).toBe(false);
  });
});
