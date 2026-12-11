import { describe, expect, test } from "bun:test";
import { estadualDates } from "@/Domain/estaduais/dates";
import { daysBetween } from "@/Domain/dates";

const dow = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();

describe("estadualDates", () => {
  test("11 ascending dates inside the window, gaps ≥ 3, weekend days", () => {
    const d = estadualDates(2027, new Set(), new Set())!;
    expect(d).toHaveLength(11);
    expect(d[0]! >= "2027-01-10" && d[10]! <= "2027-03-07").toBe(true);
    for (let i = 1; i < d.length; i++) expect(daysBetween(d[i - 1]!, d[i]!)).toBeGreaterThanOrEqual(3);
    expect(d.filter((x) => dow(x) === 0 || dow(x) === 6).length).toBeGreaterThanOrEqual(9);
  });
  test("avoids busy and blocked days", () => {
    const base = estadualDates(2027, new Set(), new Set())!;
    const busy = new Set(base.slice(0, 5));
    const blocked = new Set(base.slice(5, 8));
    const d = estadualDates(2027, busy, blocked)!;
    expect(d).toHaveLength(11);
    for (const x of d) { expect(busy.has(x)).toBe(false); expect(blocked.has(x)).toBe(false); }
    expect(d.every((x) => x >= "2027-01-10" && x <= "2027-03-07")).toBe(true);
  });
});
