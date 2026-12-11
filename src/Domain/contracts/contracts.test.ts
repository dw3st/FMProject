import { describe, expect, test } from "bun:test";
import {
  addYearsIso, aiShouldRenew, contractDemand, demandBreakdown, evaluateContractOffer,
  contractRenewalDue, maxOfferYears, initialContract, isExpired, renewalContract,
} from "@/Domain/contracts/contracts";
import { renewalBreakouts, stepWage } from "@/Domain/contracts/contracts";
import { currentWage, squadWeeklyWages } from "@/Domain/finance/wages";
import { initialFacilities } from "@/Domain/facilities/facilities";
import { itemsOfGroup, wearFor } from "@/Domain/facilities/facilityItems";
import type { RosterPlayer, Squad } from "@/types/playerTypes";

function player(id: string, age: number, level = 5): RosterPlayer {
  const v = level;
  return {
    id, name: id, age, squadId: "c1", preferredFoot: "right", positions: ["CM"],
    stats: {
      passing: v, vision: v, finishing: v, dribbling: v, speed: v, acceleration: v,
      tackling: v, pressing: v, stamina: v, heading: v, strength: v, reflex: v, jump: v, decisions: v, composure: v, flair: v, anticipation: v,
    },
    profile: { summary: "" } as RosterPlayer["profile"],
    // Neutral personality: the contract rules on their own (personality effects tested below).
    personality: { ambition: 10.5, loyalty: 10.5, professionalism: 10.5, temperament: 10.5 },
  };
}

function squad(players: RosterPlayer[]): Squad {
  return {
    id: "c1", name: "Test FC", colors: ["#000", "#fff"], money: 0, players,
    finances: { broadcasting: 10_000_000, commercial: 5_000_000, total: 15_000_000, budget: 0, followers: 0 },
    venue: { name: "A", city: "C", capacity: 40_000, surface: "grass" },
    wageFactor: 1,
  };
}

const END = "2027-05-31";

describe("initialContract", () => {
  test("deterministic and within the age bands", () => {
    for (const [age, lo, hi] of [[20, 3, 5], [26, 2, 4], [33, 1, 2]] as const) {
      for (let i = 0; i < 30; i++) {
        const p = player(`p${i}`, age);
        const c = initialContract(p, squad([p]), END);
        expect(c).toEqual(initialContract(p, squad([p]), END));
        const years = Number(c.until.slice(0, 4)) - 2027 + 1;
        expect(years).toBeGreaterThanOrEqual(lo);
        expect(years).toBeLessThanOrEqual(hi);
        expect(c.until.slice(4)).toBe("-05-31");
      }
    }
  });

  test("wage is the curve at the club factor", () => {
    const p = player("a", 25);
    expect(initialContract(p, squad([p]), END).wage).toBeGreaterThan(0);
  });
});

describe("evaluateContractOffer", () => {
  const p = player("a", 25);
  const s = squad([p, player("b", 25), player("c", 25)]);

  test("accepts at the demand", () => {
    const demand = contractDemand(p, s, "2027-01-01");
    expect(evaluateContractOffer({ wage: demand, years: 3 }, p, s, "2027-01-01").accepted).toBe(true);
  });
  test("refuses a low wage and reports the demand", () => {
    const r = evaluateContractOffer({ wage: 1, years: 3 }, p, s, "2027-01-01");
    expect(r).toMatchObject({ accepted: false, reason: "lowWage" });
    expect(r.demand).toBeGreaterThan(1);
  });
  test("refuses too many years past 36", () => {
    const old = player("o", 34);
    const r = evaluateContractOffer({ wage: 1e9, years: 3 }, old, squad([old]), "2027-01-01");
    expect(r.reason).toBe("tooManyYears");
  });
  test("a single season is always on, even past 36 (tester report)", () => {
    const old = player("o", 37);
    expect(evaluateContractOffer({ wage: 1e9, years: 1 }, old, squad([old]), "2027-01-01").accepted).toBe(true);
    expect(evaluateContractOffer({ wage: 1e9, years: 2 }, old, squad([old]), "2027-01-01").reason).toBe("tooManyYears");
    expect(maxOfferYears(35)).toBe(1);
    expect(maxOfferYears(34)).toBe(2);
    expect(maxOfferYears(20)).toBe(5);
    expect(maxOfferYears(40)).toBe(1);
  });
  test("refuses invalid years", () => {
    expect(evaluateContractOffer({ wage: 1e9, years: 0 }, p, s, "d").reason).toBe("invalidYears");
    expect(evaluateContractOffer({ wage: 1e9, years: 6 }, p, s, "d").reason).toBe("invalidYears");
  });
  test("a star above the average asks more than an average player", () => {
    const star = player("s", 28, 8);
    const sq = squad([star, player("b", 28), player("c", 28)]);
    const plain = player("b", 28);
    const starBase = initialContract(star, sq, END).wage;
    expect(contractDemand(star, sq, "d")).toBeGreaterThan(starBase);
    expect(contractDemand(plain, sq, "d")).toBeLessThanOrEqual(initialContract(plain, sq, END).wage * 1.01);
  });
});

describe("aiShouldRenew / renewalContract / isExpired", () => {
  const s = squad([player("a", 25), player("b", 25), player("weak", 25, 2), player("old", 35)]);
  test("renews a fitting player under the cap", () => {
    expect(aiShouldRenew(s.players[0]!, s, 100, 1000, 2000)).toBe(true);
  });
  test("does not renew when over the cap, too old, or too weak", () => {
    expect(aiShouldRenew(s.players[0]!, s, 100, 1950, 2000)).toBe(false);
    expect(aiShouldRenew(s.players[3]!, s, 100, 0, 2000)).toBe(false);
    expect(aiShouldRenew(s.players[2]!, s, 100, 0, 2000)).toBe(false);
  });
  test("renewalContract counts the coming season as year one", () => {
    expect(renewalContract(s.players[0]!, s, "2028-05-31", 3).until).toBe("2030-05-31");
    expect(renewalContract(s.players[0]!, s, "2028-05-31", 1).until).toBe("2028-05-31");
  });
  test("isExpired is inclusive and honours grace", () => {
    expect(isExpired({ until: "2027-05-31", wage: 1 }, "2027-05-31")).toBe(true);
    expect(isExpired({ until: "2027-05-31", wage: 1 }, "2027-05-30")).toBe(false);
    expect(isExpired({ until: "2027-05-31", wage: 1 }, "2027-04-15", 60)).toBe(true);
    expect(isExpired(undefined, "2027-05-31")).toBe(false);
  });
  test("addYearsIso clamps Feb 29", () => expect(addYearsIso("2028-02-29", 1)).toBe("2029-02-28"));
});

describe("currentWage", () => {
  test("uses the contract wage and sums it", () => {
    const a = { ...player("a", 25), contract: { until: END, wage: 1234 } };
    const b = player("b", 25);
    expect(currentWage(a, 1)).toBe(1234);
    expect(squadWeeklyWages([a], 1)).toBe(1234);
    expect(currentWage(b, 1)).toBeGreaterThan(0);
  });
});

describe("contractEndFor / renewalWithinLimits", () => {
  test("a renewal's years count from now, never shorter than the current contract", async () => {
    const { renewalUntil } = await import("@/Domain/contracts/contracts");
    const young = { age: 19, contract: { until: "2028-05-31", wage: 1 } } as never;
    expect(renewalUntil(young, "2027-01-10", "2027-05-31", 5)).toBe("2031-05-31");
    expect(renewalUntil(young, "2027-01-10", "2027-05-31", 1)).toBe("2028-05-31");
  });
  test("in-season signing counts the current season as year one", async () => {
    const { contractEndFor } = await import("@/Domain/contracts/contracts");
    expect(contractEndFor("2027-03-01", "2027-05-31", 2)).toBe("2028-05-31");
  });
  test("off-season signing (date past the season end) is based on the next season", async () => {
    const { contractEndFor } = await import("@/Domain/contracts/contracts");
    expect(contractEndFor("2027-06-20", "2027-05-31", 1)).toBe("2028-05-31");
    expect(contractEndFor("2027-06-20", "2027-05-31", 3)).toBe("2030-05-31");
  });
  test("renewal is capped by total remaining years and by age", async () => {
    const { renewalWithinLimits } = await import("@/Domain/contracts/contracts");
    const p = { age: 25, contract: { until: "2029-05-31", wage: 1 } } as never;
    // remaining 3 seasons (2027, 2028, 2029) + 2 = 5 ok; + 3 = 6 refused
    expect(renewalWithinLimits(p, "2027-01-10", "2027-05-31", 2)).toBe(true);
    expect(renewalWithinLimits(p, "2027-01-10", "2027-05-31", 3)).toBe(false);
    const old = { age: 34, contract: { until: "2027-05-31", wage: 1 } } as never;
    expect(renewalWithinLimits(old, "2027-01-10", "2027-05-31", 3)).toBe(false);
  });
});

describe("personality (`personality.md`)", () => {
  const withP = (p: RosterPlayer, traits: Partial<NonNullable<RosterPlayer["personality"]>>): RosterPlayer =>
    ({ ...p, personality: { ...p.personality!, ...traits } });
  const finances = (income: number) => ({ broadcasting: income, commercial: 0, total: income, budget: 0, followers: 0 });

  test("ambition shifts every demand by up to ±8%", () => {
    const base = player("a", 26);
    const sq = squad([player("x", 26)]);
    const plain = contractDemand(base, sq, "d");
    expect(contractDemand(withP(base, { ambition: 20 }), sq, "d")).toBe(Math.round(demandBreakdown(base, sq, "d").base * 1.08));
    expect(contractDemand(withP(base, { ambition: 1 }), sq, "d")).toBeLessThan(plain);
  });

  test("loyalty discounts the renewal by seasons at the club; compatriot discount on a signing", () => {
    const loyal = withP({ ...player("l", 26), history: [
      { season: "2024-25", squadId: "c1" }, { season: "2025-26", squadId: "c1" }, { season: "2026-27", squadId: "c1" },
    ] as never, seasonLog: { appearances: 5, trainingSessions: 20 } as never }, { loyalty: 20 });
    const own = squad([loyal]);
    const b = demandBreakdown(loyal, own, "d");
    expect(b.loyalty).toBeCloseTo(0.9);
    expect(b.compatriot).toBe(1);
    // A player of the club out on loan (not in its squad list): an explicit renewal, same parts.
    const away = squad([player("x", 26)]);
    const lent = demandBreakdown(loyal, away, "d", { renewal: true, fromSquad: { finances: { broadcasting: 900_000_000, commercial: 0, total: 0, budget: 0, followers: 0 } } });
    expect(lent.loyalty).toBeCloseTo(0.9);
    expect(lent.smallerClub).toBe(1);
    expect(lent.refuses).toBe(false);
    const foreign = { ...withP(player("n", 26), { loyalty: 20 }), nationality: "Brazil" };
    const brazil = { ...squad([player("x", 26)]), country: "Brazil" };
    expect(demandBreakdown(foreign, brazil, "d").compatriot).toBeCloseTo(0.95);
  });

  test("ambition and a smaller club: premium, refusal from two tiers down", () => {
    const amb = withP(player("s", 26), { ambition: 18 });
    const elite = { finances: finances(300_000_000) };
    const small = { ...squad([player("x", 26)]), finances: finances(5_000_000) };
    const b = demandBreakdown(amb, small, "d", { fromSquad: elite });
    expect(b.refuses).toBe(true);
    expect(evaluateContractOffer({ wage: 10_000_000, years: 2 }, amb, small, "d", { fromSquad: elite }).reason).toBe("smallerClub");
    const mid = { ...squad([player("x", 26)]), finances: finances(100_000_000) };
    const one = demandBreakdown(amb, mid, "d", { fromSquad: elite });
    expect(one.refuses).toBe(false);
    expect(one.smallerClub).toBeGreaterThan(1);
  });
});

describe("facilities (`facilities.md` → contratação)", () => {
  const withP = (p: RosterPlayer, ambition: number): RosterPlayer => ({ ...p, personality: { ...p.personality!, ambition } });
  /** A human club whose training ground (and academy) items sit at a condition. */
  const human = (training: number, academy = 90): Squad => {
    const sq = squad([player("x", 26)]);
    const f = initialFacilities(sq, 1);
    const items = { ...f.items };
    for (const id of itemsOfGroup("training")) items[id] = { ...items[id], wear: wearFor(training) };
    for (const id of itemsOfGroup("academy")) items[id] = { ...items[id], wear: wearFor(academy) };
    return { ...sq, facilities: { ...f, items } };
  };

  test("a signing asks more at a club with a poor training ground; never on a renewal or at an AI club", () => {
    const p = player("s", 26);
    const b = demandBreakdown(p, human(25), "d");
    expect(b.facilities).toBeCloseTo(1.05, 10);
    expect(b.demand).toBe(Math.round(b.base * b.ambition * b.loyalty * b.compatriot * b.smallerClub * 1.05));
    expect(demandBreakdown(p, human(60), "d").facilities).toBe(1);
    expect(demandBreakdown(p, squad([player("x", 26)]), "d").facilities).toBe(1);
    const own = human(25);
    const member = own.players[0]!;
    expect(demandBreakdown(member, own, "d").facilities).toBe(1);
    expect(demandBreakdown(p, own, "d", { renewal: true }).facilities).toBe(1);
  });

  test("a young player also looks at the academy", () => {
    const young = player("y", 19);
    expect(demandBreakdown(young, human(20, 80), "d").facilities).toBeCloseTo(1, 10); // appeal 50
    expect(demandBreakdown(young, human(20, 20), "d").facilities).toBeCloseTo(1.06, 10); // appeal 20
  });

  test("refusal only with ambition ≥ 17 and the training ground below 25%", () => {
    const offer = { wage: 10_000_000, years: 2 };
    expect(evaluateContractOffer(offer, withP(player("a", 26), 17), human(20), "d").reason).toBe("poorFacilities");
    expect(evaluateContractOffer(offer, withP(player("b", 26), 16), human(20), "d").accepted).toBe(true);
    expect(evaluateContractOffer(offer, withP(player("c", 26), 20), human(30), "d").accepted).toBe(true);
  });

  test("what the AI pays (renewalContract) does not change", () => {
    const p = player("r", 26);
    expect(renewalContract(p, human(0), END, 2).wage).toBe(renewalContract(p, squad([player("x", 26)]), END, 2).wage);
  });
});

describe("stepWage", () => {
  test("lands on round numbers, in steps that grow with the wage", () => {
    expect(stepWage(156_000, 1)).toBe(160_000);
    expect(stepWage(156_000, -1)).toBe(155_000);
    expect(stepWage(160_000, 1)).toBe(165_000);
    expect(stepWage(12_300, 1)).toBe(12_500);
    expect(stepWage(1_250, -1)).toBe(1_200);
  });
  test("contractRenewalDue: the last season, not on loan, not too old, not just renewed", () => {
    const date = "2031-10-19";
    const withContract = (age: number, until: string, extra: Partial<RosterPlayer> = {}) =>
      ({ ...player("p", age), contract: { until, wage: 1000 }, ...extra });
    expect(contractRenewalDue(withContract(25, "2032-05-20"), date)).toBe(true);
    expect(contractRenewalDue(withContract(25, "2033-05-20"), date)).toBe(false);
    expect(contractRenewalDue(player("p", 25), date)).toBe(false);
    expect(contractRenewalDue(withContract(36, "2032-05-20"), date)).toBe(false);
    expect(contractRenewalDue(withContract(25, "2032-05-20", {
      loan: { fromClubId: "x", fromClubName: "X", until: "2032-05-20", wageShare: 1 },
    }), date)).toBe(false);
    expect(contractRenewalDue({ ...player("p", 25), contract: { until: "2032-05-20", wage: 1000, renewedOn: "2031-09-01" } }, date)).toBe(false);
  });

  test("never goes below zero", () => {
    expect(stepWage(0, -1)).toBe(0);
    expect(stepWage(50, -1)).toBe(0);
  });
});

describe("own-club renewal starts from the current wage (12.28.5)", () => {
  const withWage = (wage: number): RosterPlayer => ({ ...player("r", 25, 6), contract: { until: END, wage } });
  const club = (income: number, players: RosterPlayer[]): Squad => ({
    ...squad(players), finances: { broadcasting: income, commercial: 0, total: income, budget: 0, followers: 0 },
  });
  const mates = [player("m1", 25, 4), player("m2", 25, 4)];

  test("capped at current × (1 + tier cap): LOW 15%, MEDIUM 25%, HIGH/ELITE 40%", () => {
    for (const [income, cap] of [[5_000_000, 0.15], [30_000_000, 0.25], [120_000_000, 0.4], [300_000_000, 0.4]] as const) {
      const p = withWage(2_000);
      const s = club(income, [p, ...mates]);
      const b = demandBreakdown(p, s, END, { renewal: true });
      expect(b.renewalCap).toBe(cap);
      expect(b.demand).toBe(Math.round(2_000 * (1 + cap)));
    }
  });

  test("a breakout lifts the cap to +50% and is reported (0a3f6cd5)", () => {
    const p = withWage(2_000);
    const s = club(5_000_000, [p, ...mates]);
    const b = demandBreakdown(p, s, END, { renewal: true, breakout: ["prodigy"] });
    expect(b.renewalCap).toBe(0.5);
    expect(b.renewalBreakout).toEqual(["prodigy"]);
    expect(b.demand).toBeLessThanOrEqual(3_000);
    expect(b.demand).toBeGreaterThan(Math.round(2_000 * 1.15));
    expect(demandBreakdown(p, s, END, { renewal: true, breakout: [] }).renewalCap).toBe(0.15);
  });

  test("breakouts come from the star and a running award", () => {
    expect(renewalBreakouts({}, "gold")).toEqual(["top25"]);
    expect(renewalBreakouts({}, "blue")).toEqual(["form"]);
    expect(renewalBreakouts({ awardBoost: { season: "2027", league: "x", mult: 1.12 } }, "green")).toEqual(["prodigy", "award"]);
    expect(renewalBreakouts({ awardBoost: { season: "2027", league: "x", mult: 1.1 } })).toEqual([]);
    expect(renewalBreakouts({})).toEqual([]);
  });

  test("never below current × 0.9, even when his market wage fell", () => {
    const p = withWage(10_000_000);
    const s = club(30_000_000, [p, ...mates]);
    expect(contractDemand(p, s, END, { renewal: true })).toBe(9_000_000);
  });

  test("inside the band the demand of today stands; a signing is unchanged", () => {
    const p0 = withWage(1);
    const s = club(30_000_000, [p0, ...mates]);
    const today = contractDemand({ ...p0, contract: undefined }, s, END, { renewal: true });
    const p = withWage(today);
    expect(contractDemand(p, s, END, { renewal: true })).toBe(today);
    // No contract = the rule of before; not a renewal = no clamp.
    expect(contractDemand({ ...p0, contract: undefined }, s, END, { renewal: true })).toBe(today);
    expect(demandBreakdown(p0, s, END).renewalCap).toBeUndefined();
    expect(contractDemand(p0, s, END)).toBe(today);
  });

  test("an unhappy player still asks more, within the cap", () => {
    const p = { ...withWage(2_000), morale: 30 };
    const s = club(5_000_000, [p, ...mates]);
    expect(contractDemand(p, s, END, { renewal: true })).toBe(2_300);
  });

  test("the AI renewal is unchanged", () => {
    const p = withWage(2_000);
    const s = club(5_000_000, [p, ...mates]);
    expect(renewalContract(p, s, END, 2).wage).toBeGreaterThan(2_300);
  });
});
