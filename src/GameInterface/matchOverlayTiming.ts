/**
 * Real-time delay (ms) before the app navigates to the match-result screen after full time.
 *
 * `matchEnd` freezes the engine entirely (`tickState` no-ops forever in that phase), so the
 * full-time overlay and the navigation away from it are timed against this real-time delay
 * (see `MatchScreen.tsx`'s `matchEnd` handler). It does not shrink with the match speed: the
 * final score must stay readable at 4x too. A match decided on penalties holds it longer.
 */
export const FULL_TIME_MS = 5000;
export const FULL_TIME_PENALTIES_MS = 8000;

export function fullTimeDelayMs(decidedOnPenalties: boolean): number {
  return decidedOnPenalties ? FULL_TIME_PENALTIES_MS : FULL_TIME_MS;
}
