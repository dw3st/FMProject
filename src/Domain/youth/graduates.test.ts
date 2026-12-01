import { describe, expect, test } from "bun:test";
import { dueGraduates, isGraduateAction, markGraduating, withoutGraduating } from "@/Domain/youth/graduates";
import type { RosterPlayer } from "@/types/playerTypes";

const p = (id: string, extra: Partial<RosterPlayer> = {}) => ({ id, name: id, age: 19, positions: ["CM"], ...extra }) as unknown as RosterPlayer;

describe("academy graduates", () => {
  test("marked for 30 days, an old mark is kept", () => {
    const [a, b] = markGraduating([p("a"), p("b", { graduating: { until: "2030-01-05" } })], "2030-06-01");
    expect(a!.graduating).toEqual({ until: "2030-07-01" });
    expect(b!.graduating).toEqual({ until: "2030-01-05" });
  });
  test("due only after the last day", () => {
    const youth = [p("a", { graduating: { until: "2030-07-01" } }), p("b")];
    expect(dueGraduates(youth, "2030-07-01").due).toHaveLength(0);
    const r = dueGraduates(youth, "2030-07-02");
    expect(r.due.map((x) => x.id)).toEqual(["a"]);
    expect(r.kept.map((x) => x.id)).toEqual(["b"]);
  });
  test("mark off and actions", () => {
    expect(withoutGraduating(p("a", { graduating: { until: "x" } })).graduating).toBeUndefined();
    expect(isGraduateAction("loan")).toBe(true);
    expect(isGraduateAction("keep")).toBe(false);
  });
});
