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
  test("the cap only limits the pool", () => {
    expect(estadualParticipants(mk("RJ", 18, 3, "s")).get("RJ")).toHaveLength(18);
  });
  test("a state with 3 clubs has no championship", () => {
    expect(estadualParticipants(mk("AC", 3, 5, "p")).has("AC")).toBe(false);
  });
});
