import { describe, expect, test } from "bun:test";
import { careerStartFor } from "@/Domain/season/careerStart";

describe("careerStartFor", () => {
  test("calendar-year leagues start the career on 06/01", () => {
    expect(careerStartFor("2027-01-27", false)).toBe("2027-01-06");
    expect(careerStartFor("2027-02-05", false)).toBe("2027-01-06");
  });
  test("cross-year leagues keep their own start", () => {
    expect(careerStartFor("2026-08-15", true)).toBe("2026-08-15");
  });
  test("a calendar-year league starting before 06/01 keeps its start", () => {
    expect(careerStartFor("2027-01-03", false)).toBe("2027-01-03");
  });
});
