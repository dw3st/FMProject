import { describe, expect, test } from "bun:test";
import {
  aiMembersEstimate, campaignOf, defaultMemberFee, feeRange, gateWithMembers, initialMembers, isMemberDiscount,
  memberTarget, MEMBERS, membersAfterSeason, membersPage, monthlyMembers, type MembersClub,
} from "@/Domain/members/members";

const base = { capacity: 40000, tier: "MEDIUM" as const, fee: defaultMemberFee(), discount: 0.5 };

describe("members", () => {
  test("the default fee pays back the ticket discount over a season, with a margin", () => {
    expect(defaultMemberFee()).toBe(Math.round((25 * 0.5 * 22 * 1.1) / 12));
    expect(defaultMemberFee(2)).toBeGreaterThan(defaultMemberFee());
    const r = feeRange();
    expect(r.min).toBeLessThan(r.default);
    expect(r.max).toBeGreaterThan(r.default);
  });

  test("the target follows the tier, the fans, the fee and the discount, never past the cap", () => {
    const t = memberTarget(base);
    expect(t).toBe(Math.round(40000 * 0.25));
    expect(memberTarget({ ...base, tier: "ELITE" })).toBeGreaterThan(t);
    expect(memberTarget({ ...base, fans: 90 })).toBeGreaterThan(t);
    expect(memberTarget({ ...base, fans: 20 })).toBeLessThan(t);
    expect(memberTarget({ ...base, fee: base.fee * 2 })).toBeLessThan(t);
    expect(memberTarget({ ...base, discount: 0.75 })).toBeGreaterThan(t);
    expect(memberTarget({ ...base, tier: "ELITE", fans: 100, fee: 1, discount: 0.75 })).toBe(Math.floor(40000 * MEMBERS.MAX_SHARE));
  });

  test("a month moves part of the way to the target, pays the fees once", () => {
    const m = { ...initialMembers(40000, "MEDIUM"), count: 5000 };
    const r = monthlyMembers(m, "2027-03", { ...base, fans: 60 });
    expect(r.members.count).toBe(Math.round(5000 + MEMBERS.MONTHLY_PULL * (10000 - 5000)));
    expect(r.fees).toBe(Math.round(r.members.count * m.fee));
    const again = monthlyMembers(r.members, "2027-03", base);
    expect(again.fees).toBe(0);
    expect(again.changed).toBe(false);
  });

  test("members pay a discounted ticket, the public the full price", () => {
    expect(gateWithMembers(30000, 10000, 0.5, 25)).toBe(20000 * 25 + 10000 * 12.5);
    expect(gateWithMembers(8000, 10000, 0.5, 25)).toBe(8000 * 12.5);
    expect(gateWithMembers(30000, 0, 0.5, 25)).toBe(30000 * 25);
  });

  test("a campaign adds members and costs a share of the revenue", () => {
    const c = campaignOf(initialMembers(40000, "MEDIUM"), base, 100_000_000);
    expect(c.gain).toBe(Math.round(10000 * MEMBERS.CAMPAIGN_GAIN));
    expect(c.cost).toBe(100_000);
  });

  test("the season moves members with titles, promotions and relegations", () => {
    const m = { ...initialMembers(40000, "MEDIUM"), count: 10000 };
    expect(membersAfterSeason(m, { champion: true, move: null }, 40000).count).toBe(11000);
    expect(membersAfterSeason(m, { champion: false, move: "relegated" }, 40000).count).toBe(9000);
    expect(membersAfterSeason(m, { champion: false, move: null }, 40000)).toBe(m);
  });

  test("discount options, AI estimate and ranking", () => {
    expect(isMemberDiscount(0.5)).toBe(true);
    expect(isMemberDiscount(1)).toBe(false);
    expect(aiMembersEstimate(40000, "ELITE", 100)).toBeGreaterThan(aiMembersEstimate(40000, "ELITE", 0));
    const club = (id: string, members: number, league: string): MembersClub =>
      ({ squadId: id, name: id, leagueSlug: league, country: "X", members, capacity: 1, human: false, real: false });
    const page = membersPage([club("a", 5, "l1"), club("b", 9, "l1"), club("c", 7, "l2")], { scope: "league", myClubId: "a", offset: 0, limit: 10 });
    expect(page.items.map((r) => r.squadId)).toEqual(["b", "a"]);
    expect(page.mine?.rank).toBe(2);
  });
});
