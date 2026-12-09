import { managerFameShare } from "@/Domain/managers/fame";
import { saveService } from "@/backend/SaveService";

/**
 * What the human manager brings to a wage demand: his Negotiation attribute (`.claude/rules/game/achievements.md`) and
 * his fame (`managerFameShare`: titles, awards and belongings).
 */
export async function managerDemandCtx(saveId: string, seatId: string): Promise<{ negotiation: number; fame: number }> {
  const [achievements, seat, managers] = await Promise.all([
    saveService.getAchievements(saveId, seatId),
    saveService.getSeat(saveId, seatId),
    saveService.getManagers(saveId).catch(() => []),
  ]);
  const me = managers.find((m) => m.seatId === seatId) ?? {};
  return { negotiation: achievements.attributes.negotiation, fame: managerFameShare(me, seat?.managerAssets, seat?.managerDecor) };
}
