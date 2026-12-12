import { describe, expect, test } from "bun:test";
import { iccPendingClubDates } from "@/Domain/intercontinental/pendingDates";
import type { IntercontinentalMetaData } from "@/types/calendarTypes";

const entrant = (clubId: string | null) => ({ clubId, source: null });
const meta = (matches: IntercontinentalMetaData["matches"]): IntercontinentalMetaData => ({
  year: 2038,
  entrants: { UEFA: entrant("inter"), CONMEBOL: entrant("ferro"), AFC: entrant("sep"), CAF: entrant("ahly"), CONCACAF: entrant("nyrb"), OFC: entrant(null) },
  matches, countryOf: {}, championId: null, pastYears: [],
});

describe("iccPendingClubDates", () => {
  test("before any game, every club that may reach a later game is busy on its date", () => {
    const m = meta([
      { n: 1, name: "afc_ofc", round: 1, date: "2038-12-03", home: null, away: "sep", done: true, winner: "sep", bye: true },
      { n: 3, name: "americas", round: 3, date: "2038-12-03", home: "nyrb", away: "ferro", done: false, winner: null },
      { n: 2, name: "apac", round: 2, date: "2038-12-06", home: "sep", away: "ahly", done: false, winner: null },
      { n: 4, name: "challenger", round: 4, date: "2038-12-08", done: false, winner: null },
      { n: 5, name: "final", round: 5, date: "2038-12-10", done: false, winner: null },
    ]);
    const r = iccPendingClubDates(m);
    const on = (d: string) => r.filter((x) => x.date === d).map((x) => x.club).sort();
    expect(on("2038-12-08")).toEqual(["ahly", "ferro", "nyrb", "sep"]);
    expect(on("2038-12-10")).toEqual(["ahly", "ferro", "inter", "nyrb", "sep"]);
    expect(on("2038-12-03")).toEqual([]);
  });

  test("a decided game narrows the clubs", () => {
    const m = meta([
      { n: 3, name: "americas", round: 3, date: "2038-12-03", home: "nyrb", away: "ferro", done: true, winner: "ferro" },
      { n: 2, name: "apac", round: 2, date: "2038-12-06", home: "sep", away: "ahly", done: true, winner: "ahly" },
      { n: 4, name: "challenger", round: 4, date: "2038-12-08", home: "ahly", away: "ferro", done: false, winner: null },
      { n: 5, name: "final", round: 5, date: "2038-12-10", done: false, winner: null },
    ]);
    expect(iccPendingClubDates(m).map((x) => x.club).sort()).toEqual(["ahly", "ferro", "inter"]);
  });
});
