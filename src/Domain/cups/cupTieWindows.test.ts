import { describe, expect, test } from "bun:test";
import { cupTieWindows } from "@/Domain/cups/cupDates";

describe("cupTieWindows", () => {
  test("up to two days before the next stage; the final up to the end of the cup", () => {
    const w = cupTieWindows([{ round: 2, date: "2031-04-23" }, { round: 1, date: "2031-02-05" }, { round: 3, date: "2031-05-14" }], "2030-08-01", "2031-05-30");
    expect(w[1]).toEqual({ start: "2030-08-01", end: "2031-04-21" });
    expect(w[2]).toEqual({ start: "2030-08-01", end: "2031-05-12" });
    expect(w[3]).toEqual({ start: "2030-08-01", end: "2031-05-30" });
  });

  test("a two-leg stage has a window per leg (Copa do Brasil)", () => {
    const w = cupTieWindows([
      { round: 4, date: "2031-04-02" },
      { round: 5, date: "2031-04-23", rounds: [5, 6], dates: ["2031-04-23", "2031-05-14"] },
      { round: 7, date: "2031-07-30", rounds: [7, 8], dates: ["2031-07-30", "2031-08-06"] },
      { round: 13, date: "2031-12-05" },
    ], "2031-02-05", "2031-12-05");
    expect(w[4]).toEqual({ start: "2031-02-05", end: "2031-04-21" });
    expect(w[5]).toEqual({ start: "2031-02-05", end: "2031-05-12" });
    expect(w[6]).toEqual({ start: "2031-04-26", end: "2031-07-28" });
    expect(w[7]).toEqual({ start: "2031-02-05", end: "2031-08-04" });
    expect(w[8]).toEqual({ start: "2031-08-02", end: "2031-12-03" });
    expect(w[13]).toEqual({ start: "2031-02-05", end: "2031-12-05" });
  });
});
