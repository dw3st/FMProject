import { describe, expect, test } from "bun:test";
import { promotedPoolClubs, type PoolClubResult } from "@/Domain/estaduais/promotion";

const UFS = ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"];

function pool(sizes: Record<string, number>): PoolClubResult[] {
  return Object.entries(sizes).flatMap(([state, n]) =>
    Array.from({ length: n }, (_, i) => ({ id: `${state}${i + 1}`, state, rank: i + 1 })));
}

describe("promotedPoolClubs", () => {
  test("27 states: the best of each, then one extra to the 5 largest", () => {
    const sizes = Object.fromEntries(UFS.map((u) => [u, 2]));
    Object.assign(sizes, { SP: 6, RJ: 5, MG: 5, RS: 4, PR: 3 });
    const out = promotedPoolClubs(pool(sizes));
    expect(out).toHaveLength(32);
    expect(out.slice(0, 27)).toEqual(UFS.map((u) => `${u}1`));
    expect(out.slice(27)).toEqual(["SP2", "MG2", "RJ2", "RS2", "PR2"]);
  });

  test("20 states: a second round and then a third", () => {
    const sizes = Object.fromEntries(UFS.slice(0, 20).map((u, i) => [u, i < 3 ? 4 : 2]));
    const out = promotedPoolClubs(pool(sizes));
    expect(out).toHaveLength(32);
    expect(new Set(out).size).toBe(32);
    // round 1 extras: all 20 states have a second club, so 12 seconds (3 largest first)
    expect(out.slice(20, 23)).toEqual(["AC2", "AL2", "AM2"]);
    expect(out.filter((id) => id.endsWith("3"))).toHaveLength(0);
  });

  test("third round reached when the extras run out", () => {
    const out = promotedPoolClubs(pool({ SP: 10, RJ: 1 }), 6);
    expect(out).toEqual(["RJ1", "SP1", "SP2", "SP3", "SP4", "SP5"]);
  });

  test("fewer pool clubs than slots: all of them", () => {
    const clubs = pool({ SP: 3, RJ: 2, BA: 1 });
    const out = promotedPoolClubs(clubs);
    expect(out).toHaveLength(6);
    expect(new Set(out)).toEqual(new Set(clubs.map((c) => c.id)));
  });
});
