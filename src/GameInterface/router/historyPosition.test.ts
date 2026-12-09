import { describe, expect, test } from "bun:test";
import { afterPop, afterPush, canGoBack, canGoForward, stateIndex } from "@/GameInterface/router/historyPosition";

describe("history position", () => {
  test("push moves forward and cuts what was ahead", () => {
    let p = { index: 0, max: 0 };
    expect(canGoBack(p)).toBe(false);
    p = afterPush(afterPush(p));
    expect(p).toEqual({ index: 2, max: 2 });
    p = afterPop(p, { fmIdx: 0 });
    expect(canGoBack(p)).toBe(false);
    expect(canGoForward(p)).toBe(true);
    p = afterPush(p);
    expect(p).toEqual({ index: 1, max: 1 });
    expect(canGoForward(p)).toBe(false);
  });

  test("a foreign or missing state keeps the position", () => {
    const p = { index: 3, max: 4 };
    expect(afterPop(p, null)).toBe(p);
    expect(afterPop(p, { other: 1 })).toBe(p);
    expect(stateIndex({ fmIdx: -1 })).toBe(null);
    expect(stateIndex({ fmIdx: 2 })).toBe(2);
  });
});
