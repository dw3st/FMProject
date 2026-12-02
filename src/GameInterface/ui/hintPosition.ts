/** Where the hint box goes: centred over the element, above it unless there is no room, kept on screen. */
export function hintPosition(
  r: { left: number; right: number; top: number; bottom: number },
  vw: number,
  vh: number,
): { x: number; y: number; below: boolean } {
  const HALF = 160;
  const GAP = 6;
  const x = Math.min(Math.max((r.left + r.right) / 2, HALF + 4), Math.max(HALF + 4, vw - HALF - 4));
  const below = r.top < 64 && r.bottom + GAP < vh - 40;
  return { x, y: below ? r.bottom + GAP : r.top - GAP, below };
}
