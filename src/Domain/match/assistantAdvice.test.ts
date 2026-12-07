import { describe, expect, test } from "bun:test";
import { assistantAdvice } from "@/Domain/match/assistantAdvice";
import type { GameState } from "@/GameEngine/types";

const stats = { withBall: { speed: 0.5, passingSkill: 0.5 }, withoutBall: { tackleChance: 0.5 } };
const pl = (id: number, team: "A" | "B", role: string, energy = 90, name = `P${id}`) => ({ id, team, role, energy, name, slotIndex: id, x: 50, y: 37, baseStats: stats });
const state = (over: Partial<Record<string, unknown>> = {}) => ({
  matchPhase: "secondHalf", score: { A: 0, B: 0 }, subsRemainingA: 3, subsRemainingB: 3,
  benchA: [pl(50, "A", "CM")], benchB: [], pendingSubsA: [], pendingSubsB: [], cards: [], manMarks: {},
  players: [pl(1, "A", "GK", 40), pl(2, "A", "CB", 60, "Tired CB"), pl(3, "A", "ST", 80), pl(11, "B", "ST"), pl(12, "B", "CM")],
  ...over,
}) as unknown as GameState;
const none = () => ({ shots: 0, goals: 0 });
/** Two reserves, a tired CB and a booked LB. */
const two = {
  benchA: [pl(50, "A", "CM"), pl(51, "A", "LB"), pl(52, "A", "ST")],
  players: [pl(1, "A", "GK", 40), pl(2, "A", "CB", 60, "Tired CB"), pl(3, "A", "ST", 80), pl(4, "A", "LB", 85), pl(11, "B", "ST"), pl(12, "B", "CM")],
  cards: [{ team: "A", playerId: 4, card: "yellow" }],
};

describe("assistant advice", () => {
  test("nothing before kick-off or at half time", () => {
    expect(assistantAdvice(state({ matchPhase: "halfTime" }), "A", 60, "balanced", none)).toEqual([]);
  });
  test("chasing late asks for attack, protecting a one-goal lead asks for defence", () => {
    expect(assistantAdvice(state({ score: { A: 0, B: 1 } }), "A", 75, "balanced", none).map((t) => t.kind)).toContain("attack");
    expect(assistantAdvice(state({ score: { A: 0, B: 1 } }), "A", 75, "attacking", none).map((t) => t.kind)).not.toContain("attack");
    expect(assistantAdvice(state({ score: { A: 1, B: 0 } }), "A", 85, "balanced", none).map((t) => t.kind)).toContain("protect");
  });
  test("the most tired outfield starter, never the keeper, only with subs left", () => {
    const tips = assistantAdvice(state(), "A", 65, "balanced", none);
    expect(tips.find((t) => t.kind === "tired")).toMatchObject({ playerId: 2, energy: 60 });
    expect(assistantAdvice(state({ subsRemainingA: 0 }), "A", 65, "balanced", none).some((t) => t.kind === "tired")).toBe(false);
  });
  test("booked defender and the dangerous opponent to man-mark", () => {
    const tips = assistantAdvice(state(two), "A", 70, "balanced",
      (id) => (id === 11 ? { shots: 2, goals: 1 } : { shots: 0, goals: 0 }));
    expect(tips.map((t) => t.kind)).toEqual(["tired", "booked", "mark"]);
    expect(tips[2]).toMatchObject({ playerId: 11 });
  });
  test("each tip carries what 'apply' does (report be8dd622)", () => {
    const tips = assistantAdvice(state(two), "A", 70, "balanced",
      (id) => (id === 11 ? { shots: 2, goals: 1 } : { shots: 0, goals: 0 }));
    expect(tips[0]).toMatchObject({ kind: "tired", sub: { inId: 51 } });
    expect(tips[1]).toMatchObject({ kind: "booked", playerId: 4 });
    // Two tips never bring on the same reserve.
    expect((tips[1] as { sub?: { inId: number } }).sub?.inId).not.toBe(51);
    expect(tips[2]).toMatchObject({ kind: "mark", marker: { name: "Tired CB" } });
  });
  test("a state from the server (no baseStats) still gets its tips (two-manager match)", () => {
    const wire = (p: ReturnType<typeof pl>) => { const { baseStats, ...rest } = p; return { ...rest, runtimeStats: baseStats }; };
    const s = state({ benchA: two.benchA.map(wire), players: two.players.map(wire), cards: two.cards });
    const tips = assistantAdvice(s, "A", 70, "balanced", none);
    expect(tips[0]).toMatchObject({ kind: "tired", sub: { inId: 51 } });
  });
  test("never more change tips than free changes (queued and injury vacancies count)", () => {
    const kinds = (over: Record<string, unknown>) => assistantAdvice(state({ ...two, ...over }), "A", 70, "balanced", none)
      .filter((t) => t.kind === "tired" || t.kind === "booked").length;
    expect(kinds({})).toBe(2);
    expect(kinds({ subsRemainingA: 1 })).toBe(1);
    expect(kinds({ subsRemainingA: 2, pendingSubsA: [{ outId: 3, inId: 52 }] })).toBe(1);
    expect(kinds({ subsRemainingA: 1, pendingSubsA: [{ outId: 3, inId: 52 }] })).toBe(0);
    expect(kinds({ subsRemainingA: 2, injuryVacancies: { A: [{}] } })).toBe(1);
    // A reserve already queued to come on is not offered again.
    expect(kinds({ benchA: [pl(50, "A", "CM")], pendingSubsA: [{ outId: 3, inId: 50 }] })).toBe(0);
  });
});
