import { describe, expect, test } from "bun:test";
import { hintPosition } from "@/GameInterface/ui/hintPosition";

describe("hintPosition", () => {
  test("above the element, centred", () => {
    expect(hintPosition({ left: 400, right: 500, top: 300, bottom: 320 }, 1600, 900)).toEqual({ x: 450, y: 294, below: false });
  });
  test("below when the element is at the top bar", () => {
    expect(hintPosition({ left: 400, right: 500, top: 10, bottom: 40 }, 1600, 900)).toEqual({ x: 450, y: 46, below: true });
  });
  test("kept on screen at the edges", () => {
    expect(hintPosition({ left: 0, right: 20, top: 300, bottom: 320 }, 1600, 900).x).toBe(164);
    expect(hintPosition({ left: 1580, right: 1600, top: 300, bottom: 320 }, 1600, 900).x).toBe(1436);
  });
});
