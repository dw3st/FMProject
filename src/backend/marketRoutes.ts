import { managerDemandCtx } from "@/backend/managerDemand";
import { loanedInFrom } from "@/Domain/negotiation/loans";
import { answerRenewalProposal, managerWeeklyWage as renewalWage, renewalLimits, MANAGER_CONTRACT } from "@/Domain/managers/managerContract";
import { applyOverPayroll, applyRenewalOverreach } from "@/Domain/boardFans/boardFans";
import { saveService } from "@/backend/SaveService";
import { starLimitResponse } from "@/backend/starLimitWorld";
import { requireSeat } from "@/backend/auth/middleware";
import { withSaveLock } from "@/backend/saveLock";
import { loadWindowContext, seatWindowRef } from "@/backend/marketWindowWorld";
import { getLeagueData, type LeagueDataEntry } from "@/backend/advanceDay";
import { emptyMarket, humanRosterSize, isOtherSeatClub, seasonEndOf } from "@/backend/negotiationWorld";
import { prestigeOf } from "@/backend/rivalWorld";
import { reputationOf } from "@/backend/jobWorld";
import { emitInboxMessage, buildBoardMessage, buildTransferNegotiationMessage } from "@/Domain/inbox/inboxEvents";
import { answerPreContract } from "@/Domain/negotiation/preContract";
import { freeSigningContext } from "@/backend/freeSigningWorld";
import { HUMAN_MAX_SQUAD } from "@/Domain/contracts/freeAgents";
import { addYearsIso } from "@/Domain/contracts/contracts";
import { renewedContract } from "@/Domain/managers/managerContract";
import { clubWage, wageFactorOf, wageRevenueBasisOf } from "@/Domain/finance/wages";
import { payrollCapRefusal } from "@/Domain/contracts/payrollCap";
import type { MarketState } from "@/types/transferMarketTypes";
import { rebuyBlockedUntil } from "@/Domain/transfer/formerClub";

type Req = Request & { params: Record<string, string> };
const json = (body: unknown, status = 200) => Response.json(body, { status });

/**
 * Etapa 25 routes (`.claude/rules/game/transfer-windows.md`, `negotiation.md`, `jobs.md`): the
 * transfer windows, pre-contracts and the human manager's contract.
 */
export const marketRoutes = {
  /**
   * `GET` - the human club's window (`{ country, open, until?, opensOn? }`) and every country's current
   * and next window (the player's country and the followed leagues' countries first).
   */
  "/api/saves/:saveId/transfer-windows": async (req: Req) => {
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    if (req.method !== "GET") return json({ error: "method not allowed" }, 405);
    const meta = await saveService.getSeatMeta(saveId, auth.seatId);
    if (!meta) return json({ error: "save not found" }, 404);
    const windows = await loadWindowContext(meta, await saveService.getSquadIndex(saveId), undefined, [seatWindowRef(meta)]);
    const mine = windows.seat(auth.seatId).country || windows.countryOfLeague(meta.leagueSlug);
    const followed = new Set((meta.followedLeagues ?? []).map((l) => windows.countryOfLeague(l)));
    const human = windows.seat(auth.seatId).today;
    const catalog = (await getLeagueData()) as (LeagueDataEntry & { iso2?: string })[];
    const iso2Of = (country: string) => catalog.find((l) => l.country === country && l.iso2)?.iso2;
    const countries = windows.countries()
      .map((c) => ({
        country: c.country,
        ...(iso2Of(c.country) ? { iso2: iso2Of(c.country) } : {}),
        ...(c.status.current ? { current: c.status.current } : {}),
        ...(c.status.next ? { next: c.status.next } : {}),
        rank: c.country === mine ? 0 : followed.has(c.country) ? 1 : 2,
      }))
      .sort((a, b) => a.rank - b.rank || a.country.localeCompare(b.country))
      .map(({ rank: _r, ...c }) => c);
    return json({
      player: { country: mine, ...(iso2Of(mine) ? { iso2: iso2Of(mine) } : {}), open: human.open, ...(human.until ? { until: human.until } : {}), ...(human.opensOn ? { opensOn: human.opensOn } : {}) },
      countries,
    });
  },

  /**
   * `POST { playerId, fromSquadId, wage, years }` - pre-contract (D2) with an AI player whose contract
   * ends within 183 days: no fee, no window. `{ accepted, preference }`; 400 `notEligible` and the
   * contract refusals; 409 `squadFull`/`noClub`/`alreadySigned`.
   */
  "/api/saves/:saveId/pre-contracts": async (req: Req) => {
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    if (req.method === "GET") {
      return json((await saveService.getMarket(saveId, auth.seatId))?.preContracts ?? []);
    }
    if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const { playerId, fromSquadId, wage, years, bonus } = body ?? {};
    if (typeof playerId !== "string" || !playerId || typeof fromSquadId !== "string" || !fromSquadId
      || typeof wage !== "number" || !Number.isFinite(wage) || wage <= 0 || typeof years !== "number"
      || (bonus !== undefined && (typeof bonus !== "number" || !Number.isFinite(bonus) || bonus < 0 || bonus > 2_000_000_000))) {
      return json({ error: "missing or invalid fields" }, 400);
    }
    return withSaveLock(saveId, async () => {
      const meta = await saveService.getSeatMeta(saveId, auth.seatId);
      if (!meta?.currentDate) return json({ error: "save not found" }, 404);
      if (meta.unemployed || !meta.clubId) return json({ error: "noClub" }, 409);
      const date = meta.currentDate;
      const human = await saveService.getSquadById(saveId, meta.clubId);
      const current = await saveService.getSquadById(saveId, fromSquadId);
      if (!human || !current) return json({ error: "squad not found" }, 404);
      if (current.id === human.id) return json({ error: "notEligible" }, 400);
      // Another seat's player is never let go by the AI rule (`.claude/rules/game/multiplayer.md`).
      if (await isOtherSeatClub(saveService, saveId, current.id, human.id)) return json({ error: "notFound" }, 404);
      // On loan at the human club from `current` (9.8): a pre-contract with his own club.
      const loanedIn = loanedInFrom(human, playerId, current.id);
      const player = current.players.find((p) => p.id === playerId) ?? (loanedIn ? { ...loanedIn, loan: undefined } : undefined);
      if (!player) return json({ error: "player not found" }, 404);
      // Already sold to a human club, joining when its window opens (`DeferredTransfer`).
      if (player.deferredTo) return json({ error: player.deferredTo === human.id ? "alreadyDeferred" : "committed" }, 409);
      const blockedUntil = rebuyBlockedUntil(player, human.id, date);
      if (blockedUntil) return json({ error: "recentlySold", until: blockedUntil }, 409);
      const market: MarketState = (await saveService.getMarket(saveId, auth.seatId)) ?? emptyMarket();
      const signed = market.preContracts ?? [];
      if (signed.some((p) => p.playerId === playerId)) return json({ error: "alreadySigned" }, 409);
      // The human club's limit; only this club's pending pre-contracts count.
      const mine = signed.filter((p) => p.toClubId === human.id).length;
      const roster = await humanRosterSize(saveService, saveId, auth.seatId, human);
      // The pre-contracts already signed keep their places (tester report, 4.47.23: the answer says so).
      if (!loanedIn && roster + mine >= HUMAN_MAX_SQUAD) return json({ error: "squadFull", roster, preContracts: mine, max: HUMAN_MAX_SQUAD }, 409);
      const starLimit = loanedIn ? null : await starLimitResponse(saveId, human, playerId);
      if (starLimit) return starLimit;
      const prestige = await prestigeOf(saveService, saveId, date, [human.id, current.id]);
      // Signing bonus and the AI clubs after him (4.47.9).
      const free = await freeSigningContext(saveService, saveId, { player, kind: "pre", from: current, date });
      const offered = typeof bonus === "number" ? Math.round(bonus) : 0;
      // The bonus is paid on arrival: the balance must cover it on top of the bonuses already promised (code review 8.8.9).
      const promised = signed.filter((p) => p.toClubId === human.id).reduce((sum, p) => sum + (p.bonus ?? 0), 0);
      if (offered > 0 && (human.finances?.budget ?? 0) < promised + offered) {
        return json({ error: "noMoney", bonusAsk: free.ask }, 409);
      }
      const answer = answerPreContract({
        offer: { wage, years, bonus: offered }, bonusAsk: free.ask, rivals: free.rivals, player, human, current, date,
        humanPrestige: prestige.get(human.id) ?? 0.5, currentPrestige: prestige.get(current.id) ?? 0.5,
        nextSeasonEnd: addYearsIso(seasonEndOf(meta.activeLeagues, current.leagueSlug, date), 1),
        ...(await managerDemandCtx(saveId, auth.seatId)),
      });
      if (!answer.accepted) {
        if (answer.reason === "prefersRival") {
          return json({ accepted: false, reason: "prefersRival", rival: { clubName: answer.rival.clubName }, demand: answer.demand, bonusAsk: free.ask });
        }
        const status = answer.reason === "prefersCurrent" ? 200 : 400;
        return json(status === 200
          ? { accepted: false, reason: answer.reason, preference: answer.preference, demand: answer.demand, bonusAsk: free.ask }
          : { error: answer.reason, demand: answer.demand, bonusAsk: free.ask }, status);
      }
      // The wage bill ceiling (`finances.md` → "Teto da folha", 12.54.1): today's bill plus the pre-contracts already
      // signed. Past it the pre-contract goes through and the board loses confidence.
      let overPayroll = false;
      {
        const factor = wageFactorOf(human);
        const leaving = loanedIn ? clubWage(loanedIn, factor) : 0;
        const pending = signed.filter((p) => p.toClubId === human.id).reduce((sum, p) => sum + p.wage, 0);
        overPayroll = !!payrollCapRefusal(human, wage, { leaving, pending });
      }
      await saveService.saveMarket(saveId, {
        ...market,
        preContracts: [...signed, {
          playerId, playerName: player.name, fromClubId: current.id, fromClubName: current.name, toClubId: human.id,
          wage, years, date, ...(offered > 0 ? { bonus: offered } : {}),
        }],
      }, auth.seatId);
      await emitInboxMessage(saveId, buildTransferNegotiationMessage({
        date, kind: "pre_contract", playerId, playerName: player.name, clubName: current.name, wage, years,
      }), saveService, auth.seatId);
      if (overPayroll && meta.board) await saveService.updateSeat(saveId, auth.seatId, { board: applyOverPayroll(meta.board) });
      return json({ accepted: true, preference: answer.preference });
    });
  },

  /**
   * `GET` - the manager's contract, career earnings and the pending renewal. `POST { accept }` -
   * answer the board's renewal; 409 `offerClosed` without one.
   */
  "/api/saves/:saveId/manager-contract": async (req: Req) => {
    const saveId = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    if (req.method === "GET") {
      const meta = await saveService.getSeatMeta(saveId, auth.seatId);
      if (!meta) return json({ error: "save not found" }, 404);
      const squad = meta.clubId ? await saveService.getSquadById(saveId, meta.clubId) : null;
      const contract = meta.managerContract ?? null;
      return json({
        contract,
        earnings: meta.managerEarnings ?? 0,
        renewal: meta.managerRenewal && meta.managerRenewal.expires >= (meta.currentDate ?? "") ? meta.managerRenewal : null,
        revenueShare: contract && squad ? (contract.wage * 52) / Math.max(1, wageRevenueBasisOf(squad)) : null,
        reputation: await reputationOf(saveService, saveId, meta),
      });
    }
    if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
    const body = (await req.json().catch(() => null)) as { accept?: unknown; wage?: unknown; seasons?: unknown } | null;
    const proposing = !!body && body.wage !== undefined;
    if (!body || (!proposing && typeof body.accept !== "boolean")) return json({ error: "accept required" }, 400);
    return withSaveLock(saveId, async () => {
      const meta = await saveService.getSeatMeta(saveId, auth.seatId);
      if (!meta?.currentDate) return json({ error: "save not found" }, 404);
      const offer = meta.managerRenewal;
      if (!offer || !meta.managerContract || offer.expires < meta.currentDate) return json({ error: "offerClosed" }, 409);
      if (proposing) {
        const squad = meta.clubId ? await saveService.getSquadById(saveId, meta.clubId) : null;
        const limits = renewalLimits({
          board: meta.board?.board ?? 60,
          currentWage: meta.managerContract.wage,
          reputationWage: renewalWage(squad ? wageRevenueBasisOf(squad) : 0, await reputationOf(saveService, saveId, meta)),
        });
        const answer = answerRenewalProposal(offer, { wage: body.wage, seasons: body.seasons }, limits);
        if (answer.kind === "invalid") return json({ error: "invalidProposal" }, 400);
        if (answer.kind === "noRounds") return json({ error: "noRounds", offer }, 409);
        if (answer.kind === "countered") {
          await saveService.updateSeat(saveId, auth.seatId, {
            managerRenewal: answer.offer,
            ...(meta.board ? { board: applyRenewalOverreach(meta.board, MANAGER_CONTRACT.COUNTER_BOARD) } : {}),
          });
          return json({ ok: true, status: "countered", offer: answer.offer, roundsLeft: MANAGER_CONTRACT.COUNTER_ROUNDS - (answer.offer.rounds ?? 0) });
        }
        const signed = renewedContract(meta.managerContract, { wage: answer.wage, seasons: answer.seasons }, meta.currentDate);
        await saveService.updateSeat(saveId, auth.seatId, { managerContract: signed, managerRenewal: undefined });
        await emitInboxMessage(saveId, buildBoardMessage({
          date: meta.currentDate, kind: "contract_renewed",
          contract: { wage: signed.wage, seasons: answer.seasons, until: signed.until },
        }), saveService, auth.seatId);
        return json({ ok: true, status: "renewed", contract: signed });
      }
      if (!body.accept) {
        await saveService.updateSeat(saveId, auth.seatId, { managerRenewal: undefined });
        return json({ ok: true, status: "declined" });
      }
      const contract = renewedContract(meta.managerContract, offer, meta.currentDate);
      await saveService.updateSeat(saveId, auth.seatId, { managerContract: contract, managerRenewal: undefined });
      await emitInboxMessage(saveId, buildBoardMessage({
        date: meta.currentDate, kind: "contract_renewed",
        contract: { wage: contract.wage, seasons: offer.seasons, until: contract.until },
      }), saveService, auth.seatId);
      return json({ ok: true, status: "renewed", contract });
    });
  },
};
