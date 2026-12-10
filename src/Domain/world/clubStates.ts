import states from "@/Data/clubStates.json";

const STATES = states as Record<string, string>;

/** Brazilian state (UF) of a club; "" when unknown. */
export function clubStateOf(id: string): string {
  return STATES[id] ?? "";
}
