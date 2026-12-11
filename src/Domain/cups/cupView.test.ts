import { describe, expect, test } from "bun:test";
import type { CupMetaData, CupStage } from "@/types/calendarTypes";
import { cupStageDates, cupStageEntryTier, cupStageRounds, isTwoLegStage } from "@/Domain/cups/cupView";

const single: CupStage = { round: 2, name: "phase2", date: "2027-02-10", entrants: [], drawn: false };
const twoLeg: CupStage = {
  round: 5, name: "r32", date: "2027-02-24", entrants: [], drawn: false,
  rounds: [5, 6], dates: ["2027-02-24", "2027-03-10"],
};

describe("cupView", () => {
  test("dates and rounds of a single and a two-leg stage", () => {
    expect(cupStageDates(single)).toEqual(["2027-02-10"]);
    expect(cupStageRounds(single)).toEqual([2]);
    expect(isTwoLegStage(single)).toBe(false);
    expect(cupStageDates(twoLeg)).toEqual(["2027-02-24", "2027-03-10"]);
    expect(cupStageRounds(twoLeg)).toEqual([5, 6]);
    expect(isTwoLegStage(twoLeg)).toBe(true);
  });

  test("entry tier is the highest tier joining at the stage", () => {
    const cup: CupMetaData = {
      country: "Brazil", stages: [single, twoLeg], byes: [], championId: null,
      tiers: { c1: 3, c2: 3, inv: 4, a1: 1 },
      entries: { 2: ["inv", "c1", "c2"], 5: ["a1"] },
    };
    expect(cupStageEntryTier(cup, single)).toBe(3);
    expect(cupStageEntryTier(cup, twoLeg)).toBe(1);
    expect(cupStageEntryTier({ ...cup, entries: undefined }, single)).toBeNull();
    expect(cupStageEntryTier(cup, { ...single, round: 1 })).toBeNull();
  });
});
