import { mulberry32, seedFrom } from "@/Domain/rng";

/** Brazilian states (UF) along a north → south path; neighbours sit next to each other. */
export const STATE_ORDER: readonly string[] = [
  "AM", "RR", "AP", "PA", "AC", "RO", "TO", "MA", "PI", "CE", "RN", "PB", "PE", "AL", "SE", "BA",
  "MT", "MS", "GO", "DF", "MG", "ES", "RJ", "SP", "PR", "SC", "RS",
];

const GROUP_NAMES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Regional groups: clubs sorted by state along `STATE_ORDER` (unknown states last), then by a draw of
 * `seedKey` + id inside the state, cut into groups of `size`. Deterministic per `seedKey`.
 */
export function drawRegionalGroups(
  clubIds: readonly string[],
  stateOf: (id: string) => string,
  size: number,
  seedKey: string,
): { name: string; clubs: string[] }[] {
  if (clubIds.length % size !== 0) {
    throw new Error(`drawRegionalGroups: ${clubIds.length} clubs is not a multiple of ${size}`);
  }
  const rank = (id: string) => {
    const i = STATE_ORDER.indexOf(stateOf(id));
    return i < 0 ? STATE_ORDER.length : i;
  };
  const draw = new Map(clubIds.map((id) => [id, mulberry32(seedFrom(`${seedKey}:${id}`))()]));
  const sorted = [...clubIds].sort(
    (a, b) => rank(a) - rank(b) || draw.get(a)! - draw.get(b)! || a.localeCompare(b),
  );
  const groups: { name: string; clubs: string[] }[] = [];
  for (let g = 0; g * size < sorted.length; g++) {
    groups.push({ name: GROUP_NAMES[g] ?? `G${g + 1}`, clubs: sorted.slice(g * size, (g + 1) * size) });
  }
  return groups;
}
