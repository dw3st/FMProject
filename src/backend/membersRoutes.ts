import { requireSeat } from "@/backend/auth/middleware";
import { BufferingSaveDAL } from "@/backend/dal/BufferingSaveDAL";
import { FileSystemDAL } from "@/backend/dal/FileSystemDAL";
import { recordMoney } from "@/backend/FinancialService";
import { withSaveLock } from "@/backend/saveLock";
import { SaveService, saveService } from "@/backend/SaveService";
import { ledgerSeason } from "@/backend/staffRoutes";
import { fanbaseClubs } from "@/backend/fanbaseRoutes";
import { naturalFinancialTier, popularityFromFollowers } from "@/Domain/aiFinance/aiClubFinance";
import { comfortPriceMult } from "@/Domain/facilities/facilities";
import { wageRevenueBasisOf } from "@/Domain/finance/wages";
import { GATE } from "@/Domain/finance/gate";
import {
  aiMembersEstimate, campaignOf, feeRange, initialMembers, isMemberDiscount, memberTarget, MEMBERS, MEMBERS_SCOPES,
  membersPage, type ClubMembers, type MembersClub, type MembersScope,
} from "@/Domain/members/members";
import type { Squad } from "@/types/playerTypes";

type Req = Request & { params: Record<string, string> };

const priceMultOf = (squad: Squad): number =>
  (squad.facilities?.items ? comfortPriceMult(squad.facilities) : 1) * (squad.ticketPriceMult ?? 1);

/** The view of the own club's members (`.claude/rules/game/members.md`). */
export interface ClubMembersView {
  members: ClubMembers;
  capacity: number;
  target: number;
  monthlyFees: number;
  fee: { min: number; max: number; default: number };
  discounts: readonly number[];
  ticketPrice: number;
  campaign: { available: boolean; gain: number; cost: number };
  /** The last home games: crowd and members in it. */
  games: { date: string; competition: string; attendance: number; members: number }[];
}

async function seatClub(service: SaveService, saveId: string, seatId: string) {
  const meta = await service.getSeatMeta(saveId, seatId);
  if (!meta?.clubId || meta.unemployed) return null;
  const ref = await service.resolveSquadId(saveId, meta.clubId);
  const squad = ref ? await service.getSquad(saveId, ref.leagueSlug, ref.clubSlug) : null;
  if (!ref || !squad) return null;
  const season = String(await ledgerSeason(service, saveId, ref.leagueSlug, meta.currentDate ?? ""));
  return { meta, ref, squad, season };
}

function viewOf(squad: Squad, members: ClubMembers, fans: number | undefined, season: string): ClubMembersView {
  const capacity = squad.venue?.capacity ?? 0;
  const priceMult = priceMultOf(squad);
  const input = { capacity, tier: naturalFinancialTier(squad.finances), priceMult, fee: members.fee, discount: members.discount, ...(fans !== undefined ? { fans } : {}) };
  const campaign = campaignOf(members, input, wageRevenueBasisOf(squad));
  return {
    members, capacity,
    target: memberTarget(input),
    monthlyFees: Math.round(members.count * members.fee),
    fee: feeRange(priceMult),
    discounts: MEMBERS.DISCOUNTS,
    ticketPrice: Math.round(GATE.TICKET_PRICE * priceMult),
    campaign: { available: members.campaignSeason !== season && campaign.gain > 0, gain: campaign.gain, cost: campaign.cost },
    games: (squad.facilities?.attendance ?? []).slice(-10).map((a) => ({
      date: a.date, competition: a.competition, attendance: a.attendance, members: a.members ?? 0,
    })),
  };
}

const membersOf = (squad: Squad): ClubMembers | null => {
  const capacity = squad.venue?.capacity ?? 0;
  return squad.members ?? (capacity > 0 ? initialMembers(capacity, naturalFinancialTier(squad.finances), priceMultOf(squad)) : null);
};

export const membersRoutes = {
  /** Members ranking of the world, the viewer's country or league. AI clubs: an estimate. */
  "/api/saves/:saveId/members": async (req: Req) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    const url = new URL(req.url);
    const scope = (url.searchParams.get("scope") ?? "world") as MembersScope;
    if (!MEMBERS_SCOPES.includes(scope)) return Response.json({ error: "invalidScope" }, { status: 400 });
    const offset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number(url.searchParams.get("limit") ?? 50);
    if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return Response.json({ error: "invalidPage" }, { status: 400 });
    }
    const clubs = await fanbaseClubs(saveId);
    if (!clubs) return Response.json({ error: "save not found" }, { status: 404 });
    const list: MembersClub[] = clubs.map((c) => ({
      squadId: c.squadId, name: c.name, leagueSlug: c.leagueSlug, country: c.country, human: c.human,
      capacity: c.capacity ?? 0,
      members: c.members ?? aiMembersEstimate(c.capacity ?? 0, c.tier, popularityFromFollowers(c.followers)),
      real: c.members !== undefined,
    }));
    const seat = await saveService.getSeatMeta(saveId, auth.seatId);
    return Response.json(membersPage(list, { scope, myClubId: seat?.clubId || null, offset, limit }));
  },

  /** The own club's members: GET the view, PUT `{ fee, discount }`. */
  "/api/saves/:saveId/club-members": async (req: Req) => {
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    if (req.method === "GET") {
      const club = await seatClub(saveService, saveId, auth.seatId);
      if (!club) return Response.json({ error: "noClub" }, { status: 409 });
      const members = membersOf(club.squad);
      if (!members) return Response.json({ error: "noStadium" }, { status: 409 });
      return Response.json(viewOf(club.squad, members, club.meta.board?.fans, club.season));
    }
    if (req.method !== "PUT") return Response.json({ error: "method not allowed" }, { status: 405 });
    const body = await req.json().catch(() => null) as { fee?: unknown; discount?: unknown } | null;
    if (!body) return Response.json({ error: "invalidBody" }, { status: 400 });
    return withSaveLock(saveId, async () => {
      const club = await seatClub(saveService, saveId, auth.seatId);
      if (!club) return Response.json({ error: "noClub" }, { status: 409 });
      const members = membersOf(club.squad);
      if (!members) return Response.json({ error: "noStadium" }, { status: 409 });
      const range = feeRange(priceMultOf(club.squad));
      const fee = body.fee ?? members.fee;
      const discount = body.discount ?? members.discount;
      if (typeof fee !== "number" || !Number.isInteger(fee) || fee < range.min || fee > range.max) {
        return Response.json({ error: "invalidFee", min: range.min, max: range.max }, { status: 400 });
      }
      if (!isMemberDiscount(discount)) return Response.json({ error: "invalidDiscount" }, { status: 400 });
      const next: ClubMembers = { ...members, fee, discount };
      await saveService.saveSquad(saveId, club.ref.leagueSlug, club.ref.clubSlug, { ...club.squad, members: next });
      return Response.json(viewOf({ ...club.squad, members: next }, next, club.meta.board?.fans, club.season));
    });
  },

  /** A members campaign: once a season, paid from the club's balance. */
  "/api/saves/:saveId/club-members/campaign": async (req: Req) => {
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    if (req.method !== "POST") return Response.json({ error: "method not allowed" }, { status: 405 });
    return withSaveLock(saveId, async () => {
      const buffer = new BufferingSaveDAL(new FileSystemDAL());
      const service = new SaveService(buffer);
      const club = await seatClub(service, saveId, auth.seatId);
      if (!club) return Response.json({ error: "noClub" }, { status: 409 });
      const members = membersOf(club.squad);
      if (!members) return Response.json({ error: "noStadium" }, { status: 409 });
      if (members.campaignSeason === club.season) return Response.json({ error: "alreadyDone" }, { status: 409 });
      const capacity = club.squad.venue?.capacity ?? 0;
      const input = {
        capacity, tier: naturalFinancialTier(club.squad.finances), priceMult: priceMultOf(club.squad),
        fee: members.fee, discount: members.discount, ...(club.meta.board ? { fans: club.meta.board.fans } : {}),
      };
      const { gain, cost } = campaignOf(members, input, wageRevenueBasisOf(club.squad));
      if (gain <= 0) return Response.json({ error: "full" }, { status: 409 });
      if ((club.squad.finances?.budget ?? 0) < cost) return Response.json({ error: "noMoney", cost }, { status: 409 });
      const next: ClubMembers = { ...members, count: members.count + gain, campaignSeason: club.season };
      await service.saveSquad(saveId, club.ref.leagueSlug, club.ref.clubSlug, { ...club.squad, members: next });
      const date = club.meta.currentDate ?? "";
      await recordMoney(service, saveId, Number(club.season), club.ref, {
        date, kind: "operational", amount: -cost, label: "Members campaign", ref: { stage: "members_campaign" },
      }, auth.seatId);
      await buffer.flush();
      const squad = await saveService.getSquad(saveId, club.ref.leagueSlug, club.ref.clubSlug);
      return Response.json({ gain, cost, view: viewOf(squad ?? club.squad, next, club.meta.board?.fans, club.season) });
    });
  },
};
