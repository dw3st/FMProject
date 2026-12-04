export const PLAYER_TABS = ["overview", "contract", "development", "history"] as const;
export type PlayerTab = (typeof PLAYER_TABS)[number];

/** Tab of the player profile from the URL query: `?action=renew|talk` opens the contract tab. */
export function playerTabFrom(search: string): PlayerTab {
  const q = new URLSearchParams(search);
  const action = q.get("action");
  if (action === "renew" || action === "talk") return "contract";
  const tab = q.get("tab");
  return (PLAYER_TABS as readonly string[]).includes(tab ?? "") ? (tab as PlayerTab) : "overview";
}
