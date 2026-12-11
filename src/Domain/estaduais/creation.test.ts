import { describe, expect, test } from "bun:test";
import { estaduaisCreationWindow, estaduaisCreationYear } from "@/Domain/estaduais/creation";

describe("estaduaisCreationYear", () => {
  const base = { brazilYears: [2028, 2028], existingYear: 2027, cupYear: 2028 };
  test("any December day after the rollover once the new cup exists", () => {
    expect(estaduaisCreationYear({ ...base, currentDate: "2027-12-06" })).toBe(2028);
    expect(estaduaisCreationYear({ ...base, currentDate: "2027-12-29" })).toBe(2028);
  });
  test("waits for the new cup in December, not in January", () => {
    expect(estaduaisCreationYear({ ...base, cupYear: 2027, currentDate: "2027-12-20" })).toBeNull();
    expect(estaduaisCreationYear({ ...base, cupYear: 2027, currentDate: "2028-01-01" })).toBe(2028);
    expect(estaduaisCreationYear({ ...base, cupYear: null, currentDate: "2028-01-09" })).toBe(2028);
  });
  test("never on or after the first date, never twice, never before the Brazil rollover", () => {
    expect(estaduaisCreationYear({ ...base, currentDate: "2028-01-10" })).toBeNull();
    expect(estaduaisCreationYear({ ...base, existingYear: 2028, currentDate: "2027-12-06" })).toBeNull();
    expect(estaduaisCreationYear({ ...base, brazilYears: [2027, 2028], currentDate: "2027-12-01" })).toBeNull();
    expect(estaduaisCreationYear({ ...base, existingYear: null, currentDate: "2027-12-06" })).toBe(2028);
    expect(estaduaisCreationYear({ ...base, brazilYears: [], currentDate: "2027-12-06" })).toBeNull();
  });
  test("window: December and January only", () => {
    expect(estaduaisCreationWindow("2027-12-06")).toBe(true);
    expect(estaduaisCreationWindow("2028-01-09")).toBe(true);
    expect(estaduaisCreationWindow("2028-02-01")).toBe(false);
    expect(estaduaisCreationWindow("2027-11-30")).toBe(false);
  });
});
