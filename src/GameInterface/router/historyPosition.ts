// Where the frame is in the browser history, for the back and forward buttons of the top bar (tester report). Every
// in-frame push stores its position in `history.state`; a page load starts at what the state says (0 if absent).

export interface HistoryPosition {
  index: number;
  /** The furthest position reached: forward works while `index` is below it. */
  max: number;
}

/** The position stored in a `history.state` (absent or foreign state = null). */
export function stateIndex(state: unknown): number | null {
  if (!state || typeof state !== "object") return null;
  const v = (state as { fmIdx?: unknown }).fmIdx;
  return typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null;
}

/** A new entry pushed: everything after the current one is gone, as in the browser. */
export function afterPush(p: HistoryPosition): HistoryPosition {
  return { index: p.index + 1, max: p.index + 1 };
}

/** Back or forward to an entry: its stored position (unknown = stay). */
export function afterPop(p: HistoryPosition, state: unknown): HistoryPosition {
  const i = stateIndex(state);
  if (i === null) return p;
  return { index: i, max: Math.max(p.max, i) };
}

export function canGoBack(p: HistoryPosition): boolean {
  return p.index > 0;
}

export function canGoForward(p: HistoryPosition): boolean {
  return p.index < p.max;
}
