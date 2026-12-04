import { describe, expect, test } from "bun:test";
import type { PlayerStatsRecord, RosterPlayer } from "@/types/playerTypes";
import { roleStars, ROLE_STARS } from "@/Domain/positions/roleStars";
import { slotValue } from "@/Domain/positions/positionAptitude";

const BASE = {
  passing: 5, vision: 5, finishing: 5, dribbling: 5, speed: 5, acceleration: 5, tackling: 5,
  pressing: 5, stamina: 5, heading: 5, strength: 5, reflex: 0, jump: 0,
  decisions: 3, composure: 3, flair: 3, anticipation: 3,
} as PlayerStatsRecord;

function mk(id: string, over: Partial<PlayerStatsRecord> = {}): RosterPlayer {
  return {
    id, name: id, age: 25, squadId: "s", preferredFoot: "right", positions: ["Defender"],
    stats: { ...BASE, tackling: 8, heading: 8, strength: 8, ...over } as PlayerStatsRecord,
    profile: {} as RosterPlayer["profile"],
  } as unknown as RosterPlayer;
}

describe("roleStars", () => {
  test("igual ao melhor do elenco = 3 estrelas", () => {
    const a = mk("a");
    const b = mk("b");
    expect(roleStars(a, [a, b], "CB")).toEqual({ low: 3, high: 3 });
  });
  test("um passo acima = 4 estrelas", () => {
    const ref = mk("r");
    const v = slotValue(ref, "CB");
    let p = mk("p");
    for (let d = 0; d < 2; d += 0.05) {
      p = mk("p", { tackling: 8 + d, heading: 8 + d, strength: 8 + d, pressing: 5 + d });
      if (slotValue(p, "CB") >= v + ROLE_STARS.STEP) break;
    }
    expect(roleStars(p, [p, ref], "CB").low).toBe(4);
  });
  test("limites 0,5 e 5", () => {
    const top = mk("t", { tackling: 10, heading: 10, strength: 10, pressing: 10 });
    const bad = mk("b", { tackling: 0, heading: 0, strength: 0, pressing: 0 });
    expect(roleStars(top, [top, bad], "CB").low).toBe(5);
    expect(roleStars(bad, [top, bad], "CB").high).toBe(0.5);
  });
  test("não se compara consigo mesmo", () => {
    const a = mk("a");
    expect(roleStars(a, [a], "CB").low).toBe(5);
  });
  test("ruído do olheiro vira faixa", () => {
    const a = mk("a");
    const b = mk("b");
    const r = roleStars(a, [a, b], "CB", { noise: 1 });
    expect(r.low).toBeLessThan(3);
    expect(r.high).toBeGreaterThan(3);
  });
});
