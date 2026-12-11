import { saveService } from "@/backend/SaveService";
import { requireSeat } from "@/backend/auth/middleware";

type Req = Request & { params: Record<string, string> };
type Handler = (req: Req) => Response | Promise<Response>;

/** Game routes that write: refused (409 `lobby`) while the world is still in the lobby, even by a direct call. */
export const LOBBY_GUARDED_PATHS = [
  "/api/saves/:saveId/found-club",
  "/api/saves/:saveId/naturalization/:playerId",
  "/api/saves/:saveId/ticket-price",
  "/api/saves/:saveId/club-deposit",
  "/api/saves/:saveId/manager-wage",
  "/api/saves/:saveId/transfers",
  "/api/saves/:saveId/sell-list",
  "/api/saves/:saveId/sell-listed-players",
  "/api/saves/:saveId/bids/:bidId",
  "/api/saves/:saveId/loan-renewals/:offerId",
  "/api/saves/:saveId/loans",
  "/api/saves/:saveId/partnerships",
  "/api/saves/:saveId/partnerships/:kind",
  "/api/saves/:saveId/partnerships/satellite/loan",
  "/api/saves/:saveId/partnerships/parent/offer",
  "/api/saves/:saveId/loans/:playerId/recall",
  "/api/saves/:saveId/loans/:playerId/return",
  "/api/saves/:saveId/seat-offers",
  "/api/saves/:saveId/seat-offers/:offerId",
  "/api/saves/:saveId/loan-list",
  "/api/saves/:saveId/pre-contracts",
  "/api/saves/:saveId/talks/:playerId",
  "/api/saves/:saveId/players/:playerId/renew",
  "/api/saves/:saveId/players/:playerId/terminate",
  "/api/saves/:saveId/free-agents/:playerId/sign",
  "/api/saves/:saveId/staff/hire",
  "/api/saves/:saveId/staff/fire",
  "/api/saves/:saveId/staff/renew",
  "/api/saves/:saveId/staff/trusted",
  "/api/saves/:saveId/staff/course",
  "/api/saves/:saveId/staff/slot-request",
  "/api/saves/:saveId/facilities/request",
  "/api/saves/:saveId/facilities/cancel",
  "/api/saves/:saveId/craft/buy",
  "/api/saves/:saveId/craft/queue",
  "/api/saves/:saveId/craft/queue/:jobId",
  "/api/saves/:saveId/craft/workshop",
  "/api/saves/:saveId/craft/recycle",
  "/api/saves/:saveId/bank-loan",
  "/api/saves/:saveId/club-members",
  "/api/saves/:saveId/club-members/campaign",
  "/api/saves/:saveId/sponsors/offers/:offerId",
  "/api/saves/:saveId/players/:playerId/mentoring",
  "/api/saves/:saveId/manager-assets",
  "/api/saves/:saveId/manager-decor",
  "/api/saves/:saveId/manager-course",
  "/api/saves/:saveId/bets",
  "/api/saves/:saveId/casino/slot",
  "/api/saves/:saveId/casino/crash/bet",
  "/api/saves/:saveId/casino/crash/cashout",
  "/api/saves/:saveId/casino/race/bet",
  "/api/saves/:saveId/casino/bingo/play",
  "/api/saves/:saveId/casino/blackjack/deal",
  "/api/saves/:saveId/casino/blackjack/action",
  "/api/saves/:saveId/casino/poker/sit",
  "/api/saves/:saveId/casino/poker/action",
  "/api/saves/:saveId/casino/poker/leave",
  "/api/saves/:saveId/scouting/missions",
  "/api/saves/:saveId/scouting/missions/:missionId",
  "/api/saves/:saveId/scouting/prospects/:prospectId/sign",
  "/api/saves/:saveId/youth/:playerId/promote",
  "/api/saves/:saveId/youth/:playerId/release",
  "/api/saves/:saveId/youth/:playerId/graduate",
  "/api/saves/:saveId/youth/promote-many",
  "/api/saves/:saveId/youth/release-many",
  "/api/saves/:saveId/youth/trials",
  "/api/saves/:saveId/youth/trials/:trialId",
  "/api/saves/:saveId/youth/trials/sign",
  "/api/saves/:saveId/achievements/shop/created",
  "/api/saves/:saveId/preset-slots",
  "/api/saves/:saveId/achievements/shop/legend",
  "/api/saves/:saveId/legends/:retiredId/hire",
] as const;

/** 409 `{ error: "lobby" }` when the world has not started, else null. */
export async function worldLobbyGuard(saveId: string): Promise<Response | null> {
  const meta = await saveService.getMeta(saveId);
  return meta?.world?.phase === "lobby" ? Response.json({ error: "lobby" }, { status: 409 }) : null;
}

function guarded(handler: Handler, method?: string): Handler {
  return async (req) => {
    if (method === undefined && (req.method === "GET" || req.method === "HEAD")) return handler(req);
    const saveId = req.params?.saveId;
    if (saveId) {
      // Same order as the routes: session and membership first (a stranger still sees a 404).
      const auth = requireSeat(req, saveId);
      if (auth instanceof Response) return auth;
      const refused = await worldLobbyGuard(saveId);
      if (refused) return refused;
    }
    return handler(req);
  };
}

/** The route map with the lobby guard in front of the writing methods of `LOBBY_GUARDED_PATHS`. */
export function withLobbyGuard<T extends Record<string, unknown>>(routes: T): T {
  const out: Record<string, unknown> = { ...routes };
  for (const path of LOBBY_GUARDED_PATHS) {
    const entry = out[path];
    if (typeof entry === "function") out[path] = guarded(entry as Handler);
    else if (entry && typeof entry === "object") {
      out[path] = Object.fromEntries(
        Object.entries(entry).map(([m, h]) => [m, m === "GET" || m === "HEAD" ? h : guarded(h as Handler, m)]),
      );
    }
  }
  return out as T;
}
