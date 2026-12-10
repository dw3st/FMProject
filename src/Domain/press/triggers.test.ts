import { describe, expect, test } from "bun:test";
import { isKnockoutFixture, runInApplies, pickTrigger, preMatchTriggers, postMatchTriggers, isRunIn, nextWinless, zoneBoundaries } from "@/Domain/press/triggers";

describe("pré-jogo", () => {
  test("clássico, mata-mata, ultimato", () => {
    expect(preMatchTriggers({ derby: true, knockout: false, runIn: false, ultimatum: false })).toEqual(["derby"]);
    expect(preMatchTriggers({ derby: true, knockout: true, runIn: true, ultimatum: true }).sort())
      .toEqual(["derby", "knockout", "run_in", "ultimatum"]);
  });
});

describe("pós-jogo", () => {
  test("goleada sofrida e zebra", () => {
    expect(postMatchTriggers({ goalsFor: 0, goalsAgainst: 3, eliminated: false, title: false, expectation: 0.6, winless: 1 }))
      .toEqual(expect.arrayContaining(["heavy_defeat", "upset_loss"]));
    expect(postMatchTriggers({ goalsFor: 2, goalsAgainst: 1, eliminated: false, title: false, expectation: -0.5, winless: 0 }))
      .toEqual(["upset_win"]);
  });
  test("sequência sem vitória só no múltiplo de 5", () => {
    const base = { goalsFor: 1, goalsAgainst: 1, eliminated: false, title: false, expectation: 0 };
    expect(postMatchTriggers({ ...base, winless: 4 })).toEqual([]);
    expect(postMatchTriggers({ ...base, winless: 5 })).toEqual(["winless"]);
    expect(postMatchTriggers({ ...base, winless: 10 })).toEqual(["winless"]);
  });
  test("título e eliminação", () => {
    expect(postMatchTriggers({ goalsFor: 1, goalsAgainst: 0, eliminated: false, title: true, expectation: 0, winless: 0 })).toEqual(["title"]);
    expect(postMatchTriggers({ goalsFor: 0, goalsAgainst: 1, eliminated: true, title: false, expectation: 0, winless: 1 })).toEqual(["eliminated"]);
  });
  test("nextWinless", () => {
    expect(nextWinless(3, "D")).toBe(4);
    expect(nextWinless(3, "W")).toBe(0);
  });
});

describe("reta final", () => {
  const table = [30, 29, 27, 20, 18, 17, 10, 9].map((points, i) => ({ squadId: `c${i}`, points }));
  test("perto do título", () => {
    expect(isRunIn({ table, myId: "c1", roundsLeft: 3, boundaries: [1] })).toBe(true);
  });
  test("longe de toda fronteira", () => {
    expect(isRunIn({ table, myId: "c3", roundsLeft: 3, boundaries: [1, 6] })).toBe(false);
  });
  test("perto do rebaixamento (fronteira 6: 6º fica, 7º cai)", () => {
    expect(isRunIn({ table, myId: "c6", roundsLeft: 2, boundaries: [6] })).toBe(false); // 10 × 17 = 7 pontos
    expect(isRunIn({ table, myId: "c5", roundsLeft: 2, boundaries: [6] })).toBe(false); // ele está dentro e 17 × 10
    const tight = table.map((r) => (r.squadId === "c6" ? { ...r, points: 15 } : r));
    expect(isRunIn({ table: tight, myId: "c6", roundsLeft: 2, boundaries: [6] })).toBe(true);
  });
  test("fora das últimas rodadas", () => {
    expect(isRunIn({ table, myId: "c1", roundsLeft: 4, boundaries: [1] })).toBe(false);
  });
});

describe("pickTrigger", () => {
  test("prioridade", () => {
    expect(pickTrigger(["derby", "heavy_defeat", "knockout"], { today: "2027-03-10" })).toBe("knockout");
  });
  test("limite de 7 dias, título fura", () => {
    const st = { today: "2027-03-10", lastDate: "2027-03-05" };
    expect(pickTrigger(["derby"], st)).toBeNull();
    expect(pickTrigger(["title", "derby"], st)).toBe("title");
    expect(pickTrigger(["derby"], { today: "2027-03-12", lastDate: "2027-03-05" })).toBe("derby");
  });
  test("pendente bloqueia, salvo título", () => {
    expect(pickTrigger(["derby"], { today: "2027-03-20", pending: true })).toBeNull();
    expect(pickTrigger(["title"], { today: "2027-03-20", pending: true })).toBe("title");
  });
  test("vazio", () => expect(pickTrigger([], { today: "2027-03-20" })).toBeNull());
});

describe("zoneBoundaries", () => {
  test("título, vagas continentais e a última posição a salvo", () => {
    const zones = [
      { id: "ucl", from: 1, to: 4 }, { id: "uel", from: 5, to: 5 }, { id: "uecl", from: 6, to: 6 }, { id: "rel", fromEnd: 3 },
    ];
    expect(zoneBoundaries(zones, 20)).toEqual([1, 4, 5, 6, 17]);
  });
  test("acesso e rebaixamento com from; liga sem zonas só tem o título", () => {
    expect(zoneBoundaries([{ id: "prom", from: 1, to: 3 }, { id: "rel", from: 22 }], 24)).toEqual([1, 3, 21]);
    expect(zoneBoundaries([], 10)).toEqual([1]);
  });
});

describe("liga com mata-mata (Série D)", () => {
  test("jogo com tieId numa liga dispara knockout e nunca run_in", () => {
    const f = { competition: "brazil_serie_d", tieId: "r64_3", knockout: true as const };
    expect(isKnockoutFixture(f, undefined)).toBe(true);
    expect(runInApplies(f, true)).toBe(false);
    expect(runInApplies({}, true)).toBe(false);
  });
  test("liga comum: sem knockout, run_in vale", () => {
    expect(isKnockoutFixture({ competition: "premier_league" }, undefined)).toBe(false);
    expect(runInApplies({}, false)).toBe(true);
  });
  test("copa só das quartas, continental sempre no mata-mata", () => {
    expect(isKnockoutFixture({ competition: "cup_england", knockout: true }, "r16")).toBe(false);
    expect(isKnockoutFixture({ competition: "cup_england", knockout: true }, "qf")).toBe(true);
    expect(isKnockoutFixture({ competition: "ucl", knockout: true, tieId: "r16_1" }, "r16")).toBe(true);
    expect(isKnockoutFixture({ competition: "ucl" }, "group")).toBe(false);
  });
});
