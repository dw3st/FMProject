import { rivalsRoutes } from "@/backend/rivals/rivalsRoutes";
import { changelog, upcoming } from "@/Domain/changelog/changelogData";
import { GAME_VERSION } from "@/Domain/saveVersion";
import { handleClientError } from "@/backend/clientErrors";
import { matchSetupFor } from "@/backend/matchSetup";
import { withJsonErrors } from "@/backend/routeErrors";
import { withLobbyGuard } from "@/backend/worlds/worldLobbyGuard";
import { fileURLToPath } from "node:url";
import { saveRoutes } from "@/backend/saves";
import { advanceDayRoutes } from "@/backend/advanceDay";
import { advanceUntilRoutes } from "@/backend/advanceUntil";
import { transferRoutes } from "@/backend/transfers";
import { contractRoutes } from "@/backend/contractRoutes";
import { staffRoutes } from "@/backend/staffRoutes";
import { responsibilityRoutes } from "@/backend/responsibilityRoutes";
import { achievementRoutes } from "@/backend/achievementRoutes";
import { scoutingRoutes } from "@/backend/scoutingRoutes";
import { navBadgeRoutes } from "@/backend/navBadgeRoutes";
import { moraleRoutes } from "@/backend/moraleRoutes";
import { youthRoutes } from "@/backend/youthRoutes";
import { youthTrialRoutes } from "@/backend/youthTrialRoutes";
import { youthCompRoutes } from "@/backend/youthCompRoutes";
import { estaduaisRoutes } from "@/backend/estaduaisRoutes";
import { nationalRoutes } from "@/backend/nationalRoutes";
import { refereeRoutes } from "@/backend/refereeRoutes";
import { registrationRoutes } from "@/backend/registrationRoutes";
import { facilityRoutes } from "@/backend/facilityRoutes";
import { craftRoutes } from "@/backend/craftRoutes";
import { bankLoanRoutes } from "@/backend/bankLoanRoutes";
import { membersRoutes } from "@/backend/membersRoutes";
import { managerAssetRoutes } from "@/backend/managerAssetRoutes";
import { seatFriendlyRoutes } from "@/backend/seatFriendlyRoutes";
import { betRoutes } from "@/backend/betRoutes";
import { casinoRoutes } from "@/backend/casinoRoutes";
import { casinoGamesRoutes } from "@/backend/casinoGamesRoutes";
import { casinoPokerRoutes } from "@/backend/casinoPokerRoutes";
import { rebornRoutes } from "@/backend/rebornRoutes";
import { managerRoutes } from "@/backend/managerRoutes";
import { fanbaseRoutes } from "@/backend/fanbaseRoutes";
import { sponsorRoutes } from "@/backend/sponsorRoutes";
import { awardsRoutes } from "@/backend/awardsRoutes";
import { jobRoutes } from "@/backend/jobRoutes";
import { ownClubRoutes } from "@/backend/ownClubRoutes";
import { presidentRoutes } from "@/backend/presidentRoutes";
import { naturalizationRoutes } from "@/backend/naturalizationRoutes";
import { negotiationRoutes } from "@/backend/negotiationRoutes";
import { partnershipRoutes } from "@/backend/partnershipRoutes";
import { seatOfferRoutes } from "@/backend/seatOfferRoutes";
import { marketRoutes } from "@/backend/marketRoutes";
import { clubHistoryRoutes } from "@/backend/clubHistoryRoutes";
import { seasonSummaryRoutes } from "@/backend/seasonSummaryRoutes";
import { clubListRoutes } from "@/backend/clubListRoutes";
import { championRoutes } from "@/backend/championRoutes";
import { loadViewer, obscureSquadForViewer } from "@/backend/scoutingWorld";
import { inboxRoutes } from "@/backend/inbox";
import { pressRoutes } from "@/backend/pressRoutes";
import { newsRoutes } from "@/backend/newsRoutes";
import { socialRoutes } from "@/backend/social/socialRoutes";
import { accountRoutes } from "@/backend/account/accountRoutes";
import { worldRoutes } from "@/backend/worlds/worldRoutes";
import { groupAdvanceRoutes } from "@/backend/groupAdvanceRoutes";
import { saveService } from "@/backend/SaveService";
import type { SeatMeta } from "@/backend/SaveService";
import { readdir } from "fs/promises";
import type { Squad } from "@/types/playerTypes";
import { emptySeasonLog } from "@/types/playerTypes";
import { Player } from "@/Domain/Player";
import { isSquadInSave, resolveSquadRoute } from "@/backend/squadRouteResolve";
import { clubLineRating, clubProfileStem, reputationStars } from "@/backend/clubProfile";
import { popularityOf } from "@/Domain/aiFinance/aiClubFinance";
import { squadWeeklyWages, wageFactorOf } from "@/Domain/finance/wages";
import { authRoutes } from "@/backend/auth/routes";
import { reportRoutes } from "@/backend/reports";
import { presenceRoutes } from "@/backend/presence";
import { faceRoutes } from "@/backend/faces";
import { staticAssetRoutes } from "@/backend/staticAssets";
import { artAssetRoutes } from "@/backend/artAssets";
import { requireAuth, requireSeat } from "@/backend/auth/middleware";
import { listUserSaveIds, memberOf } from "@/backend/auth/saveOwnership";
import { parseScoutQuery, parseScoutRowIds, scoutRows, searchScout } from "@/backend/scoutSearch";
import { getStarPlayers } from "@/backend/starsIndex";
import { getCompetitionRankings } from "@/backend/statsRankings";
import { buildClubFinanceRows } from "@/Domain/aiFinance/financeRows";
import { totalsByKind, weeklyNet } from "@/Domain/finance/ledger";
import { getClubBudget } from "@/backend/FinancialService";
import { continentalClubIds, isContinentalSlug } from "@/Domain/continental/competitions";
import { intercontinentalView } from "@/backend/intercontinentalWorld";
import { groupsKnockoutView } from "@/backend/groupsKnockoutWorld";
import { groupTable } from "@/Domain/continental/groupTable";
import { leaguePhaseTable } from "@/Domain/continental/leaguePhase";
import { fillSquadMentalInPlace } from "@/Domain/mental/mental";

// fileURLToPath (not `.pathname`) so this resolves correctly on Windows, where a bare
// `.pathname` leaves a leading slash before the drive letter (e.g. "/C:/...") and every
// Bun.file() read under DATA_DIR silently reports not-found.
const DATA_DIR       = fileURLToPath(new URL("../Data",            import.meta.url));
const FORMATIONS_DIR = fileURLToPath(new URL("../Data/formations", import.meta.url));

type ClubProfileLeagueEntry = {
  slug: string;
  standings?: Array<{ squadId: string; slug?: string }>;
};

let _clubProfileLeagueDataCache: ClubProfileLeagueEntry[] | null = null;

/** Cached leagueData.json read — /api/club-profile is hit repeatedly while the wizard is open. */
async function loadClubProfileLeagueData(): Promise<ClubProfileLeagueEntry[]> {
  if (_clubProfileLeagueDataCache) return _clubProfileLeagueDataCache;
  const file = Bun.file(`${DATA_DIR}/leagueData.json`);
  if (!(await file.exists())) return [];
  _clubProfileLeagueDataCache = (await file.json()) as ClubProfileLeagueEntry[];
  return _clubProfileLeagueDataCache;
}

export const apiRoutes = withJsonErrors(withLobbyGuard({
  ...authRoutes,
  ...reportRoutes,
  ...presenceRoutes,
  ...faceRoutes,
  ...staticAssetRoutes,
  ...artAssetRoutes,
  ...saveRoutes,
  ...advanceDayRoutes,
  ...advanceUntilRoutes,
  ...transferRoutes,
  ...contractRoutes,
  ...staffRoutes,
  ...responsibilityRoutes,
  ...achievementRoutes,
  ...scoutingRoutes,
  ...navBadgeRoutes,
  ...moraleRoutes,
  ...youthRoutes,
  ...youthTrialRoutes,
  ...youthCompRoutes,
  ...estaduaisRoutes,
  ...nationalRoutes,
  ...refereeRoutes,
  ...registrationRoutes,
  ...facilityRoutes,
  ...craftRoutes,
  ...bankLoanRoutes,
  ...membersRoutes,
  ...managerAssetRoutes,
  ...seatFriendlyRoutes,
  ...betRoutes,
  ...casinoRoutes,
  ...casinoGamesRoutes,
  ...casinoPokerRoutes,
  ...rebornRoutes,
  ...managerRoutes,
  ...fanbaseRoutes,
  ...sponsorRoutes,
  ...awardsRoutes,
  ...jobRoutes,
  ...ownClubRoutes,
  ...presidentRoutes,
  ...naturalizationRoutes,
  ...negotiationRoutes,
  ...partnershipRoutes,
  ...seatOfferRoutes,
  ...marketRoutes,
  ...clubHistoryRoutes,
  ...seasonSummaryRoutes,
  ...clubListRoutes,
  ...championRoutes,
  ...inboxRoutes,
  ...pressRoutes,
  ...newsRoutes,
  ...socialRoutes,
  ...accountRoutes,
  ...worldRoutes,
  ...groupAdvanceRoutes,
  ...rivalsRoutes,

  // Public runtime config for the frontend. PostHog is only enabled when
  // POSTHOG_KEY is set — the project key is a public client token.
  "/api/config": () => {
    const key = process.env.POSTHOG_KEY?.trim();
    const host = process.env.POSTHOG_HOST?.trim() || "https://us.i.posthog.com";
    return Response.json({ posthog: key ? { key, host } : null });
  },

  // "What's new" text, fetched by the modal (kept out of the page bundles, perf audit 4.41.29). Public, cached briefly.
  // The running server's version: an open tab compares it with its own bundle and offers a reload (8.8.8).
  "/api/version": () => Response.json({ version: GAME_VERSION }, { headers: { "Cache-Control": "no-store" } }),

  // A page that crashed while rendering reports it here (12.53.3), see clientErrors.ts.
  "/api/client-error": (req: Request, server: { requestIP(r: Request): { address: string } | null }) =>
    handleClientError(req, req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? server?.requestIP?.(req)?.address ?? "?"),

  "/api/changelog": () => Response.json({ changelog, upcoming }, { headers: { "Cache-Control": "public, max-age=300" } }),

  "/api/logos/:league/:club": async (req: Request & { params: { league: string; club: string } }) => {
    // `{league}/{club}` is a `logoIndex.json` entry: the crest file's folder and stem.
    const { league, club } = req.params;

    const svg = Bun.file(`${DATA_DIR}/logos/${league}/${club}.svg`);
    if (await svg.exists())
      return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
    const png = Bun.file(`${DATA_DIR}/logos/${league}/${club}.png`);
    if (await png.exists())
      return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" } });

    return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=3600" } });
  },

  "/api/formations": async () => {
    const glob = new Bun.Glob("*.json");
    const list: { id: string }[] = [];
    for await (const path of glob.scan(FORMATIONS_DIR)) {
      const file = Bun.file(`${FORMATIONS_DIR}/${path}`);
      const data = (await file.json()) as { id: string };
      if (data.id) list.push({ id: data.id });
    }
    list.sort((a, b) => a.id.localeCompare(b.id));
    return Response.json(list);
  },

  "/api/formations/:id": async (req: Request & { params: Record<string, string> }) => {
    const { id } = req.params;
    const file = Bun.file(`${FORMATIONS_DIR}/${id}.json`);
    if (!(await file.exists()))
      return Response.json({ error: "formation not found" }, { status: 404 });
    return new Response(file, { headers: { "content-type": "application/json" } });
  },

  "/api/leagues": async () => {
    const file = Bun.file(`${DATA_DIR}/leagueData.json`);
    if (!(await file.exists()))
      return new Response("[]", { headers: { "content-type": "application/json" } });
    return new Response(file, { headers: { "content-type": "application/json" } });
  },

  "/api/squad/:league/:club": async () => {
    return Response.json({ error: "use /api/saves/:saveId/squad/:league/:club" }, { status: 410 });
  },

  /**
   * Pre-save read-only club profile, used by the new-game wizard.
   * Resolves the source squad JSON in `Data/squads/{league}/{club}.json`,
   * accepts either the squad slug or the numeric squadId.
   */
  "/api/club-profile/:league/:club": async (
    req: Request & { params: Record<string, string> },
  ) => {
    const league = req.params.league!;
    const clubParam = req.params.club!;

    // Resolve squadId or slug to the on-disk squad file stem (squad files are named by squadId).
    const leagues = await loadClubProfileLeagueData();
    const standings = leagues.find((l) => l.slug === league)?.standings;
    const stem = clubProfileStem(standings, clubParam);
    if (!stem) {
      return Response.json({ error: "club not found" }, { status: 404 });
    }

    const file = Bun.file(`${DATA_DIR}/squads/${league}/${stem}.json`);
    if (!(await file.exists())) {
      return Response.json({ error: "club not found" }, { status: 404 });
    }

    const squad = (await file.json()) as Squad & {
      founded?: number;
      venue?: { name?: string; city?: string; capacity?: number };
    };

    const sortedPlayers = [...squad.players].sort(
      (a, b) => Player.overallAvg(b) - Player.overallAvg(a),
    );
    const keyPlayers = sortedPlayers.slice(0, 4).map((p) => ({
      id:       p.id,
      name:     p.name,
      position: p.positions[0] ?? "—",
      age:      p.age,
      ovr:      Math.round(Player.overallAvg(p) * 10),
    }));

    const reputation = reputationStars(popularityOf(squad));
    const reputationLabels = [
      "Local Outfit",
      "Regional Side",
      "National Power",
      "Continental Force",
      "World Elite",
    ] as const;

    return Response.json({
      squadId:    squad.id,
      slug:       squad.slug,
      name:       squad.name,
      colors:     squad.colors,
      founded:    squad.founded ?? null,
      stadium:    squad.venue?.name ?? null,
      city:       squad.venue?.city ?? null,
      attack:     clubLineRating(squad.players, "Forward"),
      midfield:   clubLineRating(squad.players, "Midfielder"),
      defense:    clubLineRating(squad.players, "Defender"),
      keyPlayers,
      annualRevenue: (squad.finances?.broadcasting ?? 0) + (squad.finances?.commercial ?? 0),
      weeklyWages:   squadWeeklyWages(squad.players, wageFactorOf(squad)),
      reputation,
      reputationLabel: reputationLabels[reputation - 1],
    });
  },

  "/api/saves/:saveId/squad/:league/:club": async (
    req: Request & { params: Record<string, string> },
  ) => {
    const { saveId, league, club } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    // The club param is resolved inside :league first, then as a squadId anywhere in
    // the save (a club that moved leagues keeps answering on its id).
    const loc = resolveSquadRoute(await saveService.getSquadIndex(saveId!), league!, club!);
    const found = loc ? await saveService.getSquad(saveId!, loc.leagueSlug, loc.stem) : null;
    if (!loc || !found) return Response.json({ error: "save squad not found" }, { status: 404 });
    let squad: Squad = { ...found, leagueSlug: loc.leagueSlug };
    // `?scouted=1`: the view of a club's players on the screens (squad, player sheet). Anyone
    // outside the user's own club is blurred by how well he knows each player
    // (`.claude/rules/game/scouting.md`); the engine paths (match setup, advance day) never pass it
    // and always get exact values.
    if (new URL(req.url).searchParams.get("scouted") === "1") {
      const viewer = await loadViewer(saveService, saveId!, auth.seatId);
      if (viewer && viewer.ownClubId !== squad.id) squad = obscureSquadForViewer(viewer, squad);
    }
    if (req.method === "PUT") {
      // `finances` is never accepted from the client here — every money movement for the
      // player's club goes through the ledger (`FinancialService.recordMoney`), never a raw
      // squad PUT (design spec §2, "Brecha"). The body is otherwise unused today, and re-writing
      // the squad we just read back to disk achieved nothing but risk (no lock — a concurrent
      // advance-day or transfer write to this same squad could be clobbered by this stale copy).
      // So this is a no-op PUT: parse-and-discard the body, write nothing, echo the current squad.
      await req.json().catch(() => null);
    }
    return Response.json(squad);
  },

  "/api/saves/:saveId/all-squads/:league": async (
    req: Request & { params: Record<string, string> },
  ) => {
    const { saveId, league } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const squads = await saveService.getSquadsInLeague(saveId!, league!);
    if (squads.length === 0)
      return Response.json({ error: "save squads not found" }, { status: 404 });
    return Response.json(squads);
  },

  "/api/saves/:saveId/all-squads": async (
    req: Request & { params: Record<string, string> },
  ) => {
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const squads = await saveService.getAllSquads(saveId!);
    if (squads.length === 0)
      return Response.json({ error: "save squads not found" }, { status: 404 });
    return Response.json(squads);
  },

  /** Scout database: filter / sort / paginate every squad's players server-side (body: ScoutQuery). */
  "/api/saves/:saveId/scout-search": async (
    req: Request & { params: Record<string, string> },
  ) => {
    if (req.method !== "POST")
      return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "invalid json" }, { status: 400 });
    }
    const result = await searchScout(saveId!, auth.seatId, parseScoutQuery(body));
    if (!result) return Response.json({ error: "save not found" }, { status: 404 });
    return Response.json(result);
  },

  "/api/saves/:saveId/scout-rows": async (
    req: Request & { params: Record<string, string> },
  ) => {
    if (req.method !== "GET")
      return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const ids = parseScoutRowIds(new URL(req.url).searchParams.get("ids"));
    if (ids.length === 0) return Response.json({ rows: [] });
    const rows = await scoutRows(saveId!, auth.seatId, ids);
    if (!rows) return Response.json({ error: "save not found" }, { status: 404 });
    return Response.json({ rows });
  },

  "/api/saves/:saveId/import-squads": async (
    req: Request & { params: Record<string, string> },
  ) => {
    if (req.method !== "POST")
      return Response.json({ error: "method not allowed" }, { status: 405 });

    const saveId        = req.params.saveId!;
    const auth = requireSeat(req, saveId);
    if (auth instanceof Response) return auth;
    // Changes the world's clubs: the owner's (`.claude/rules/game/multiplayer.md`).
    if (auth.role !== "owner") return Response.json({ error: "only the owner imports squads" }, { status: 403 });
    const squadsRootSrc = `${DATA_DIR}/squads`;
    const leagues = (await readdir(squadsRootSrc, { withFileTypes: true }))
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    const squadGlob = new Bun.Glob("*.json");
    // Skip any catalogue squad whose id already lives ANYWHERE in the save — a club
    // that moved leagues must not be resurrected in its old folder. addNewSquads
    // re-checks each candidate and drops the index once, not once per file.
    const index = await saveService.getSquadIndex(saveId);
    const candidates: Array<{ leagueSlug: string; stem: string; squad: Squad }> = [];

    for (const league of leagues) {
      const srcDir = `${squadsRootSrc}/${league}`;
      for await (const p of squadGlob.scan(srcDir)) {
        const clubSlug = p.replace(".json", "");
        // File stems are squadIds: skip without reading when the stem is already known.
        if (isSquadInSave(index, league, clubSlug, clubSlug)) continue;

        const raw   = (await Bun.file(`${srcDir}/${p}`).json()) as Squad;
        fillSquadMentalInPlace(raw);
        if (isSquadInSave(index, league, clubSlug, raw.id)) continue;
        const squad: Squad = {
          ...raw,
          players: raw.players.map((pl) => ({
            ...pl,
            seasonLog: pl.seasonLog ?? emptySeasonLog(),
          })),
        };
        candidates.push({ leagueSlug: league, stem: clubSlug, squad });
      }
    }

    const copied = await saveService.addNewSquads(saveId, candidates);
    return Response.json({ ok: true, copied });
  },

  /**
   * Returns everything the match screen needs to start a live game.
   * With `?saveId=…`, the opponent is the club from today’s **calendar fixture** (same as match preview),
   * not an arbitrary standings row. The user's club must have tactics on disk with a full 11-player lineup
   * and a valid formation file — otherwise 400/404. Without `saveId`, falls back to the latest save
   * and may synthesize tactics defaults (legacy).
   */
  "/api/match-setup": async (req: Request) => {
    const auth = requireAuth(req);
    if (auth instanceof Response) return auth;

    const url = new URL(req.url);
    const saveIdParam = url.searchParams.get("saveId");
    let save: SeatMeta | null = null;
    if (saveIdParam) {
      const owned = requireSeat(req, saveIdParam);
      if (owned instanceof Response) return owned;
      save = await saveService.getSeatMeta(saveIdParam, owned.seatId);
      if (!save) return Response.json({ error: "save not found" }, { status: 404 });
    } else {
      // Legacy: the user's latest world, in his seat.
      const userIds = listUserSaveIds(auth.userId);
      const metas = (await Promise.all(userIds.map((id) => {
        const member = memberOf(id, auth.userId);
        return member ? saveService.getSeatMeta(id, member.seatId) : null;
      })))
        .filter((m): m is SeatMeta => !!m);
      save = metas[0] ?? null;
      if (!save) return Response.json({ error: "no save found" }, { status: 404 });
    }

    const r = await matchSetupFor(save, {
      live: url.searchParams.get("live") === "1",
      // The live match between two managers (part 7): its page asks with `h2h=1`.
      h2h: url.searchParams.get("h2h") === "1",
      legacy: !saveIdParam,
    });
    return Response.json(r.body, { status: r.ok ? 200 : r.status });
  },

  "/api/all-squads/:league": async () => {
    return Response.json({ error: "use /api/saves/:saveId/all-squads/:league" }, { status: 410 });
  },

  "/api/saves/:saveId/leagues/:leagueSlug/standings": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, leagueSlug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const standings = await saveService.getLeagueStandings(saveId!, leagueSlug!);
    if (!standings) return Response.json({ error: "standings not found" }, { status: 404 });
    return Response.json(standings);
  },

  /** A league with groups and a knockout (Série D): group tables, every fixture, names. 404 for a flat league. */
  "/api/saves/:saveId/leagues/:leagueSlug/groups-knockout": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, leagueSlug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    if (!/^[a-z0-9_]{1,80}$/.test(leagueSlug!)) return Response.json({ error: "invalid league" }, { status: 400 });
    const view = await groupsKnockoutView(saveService, saveId!, leagueSlug!);
    if (!view) return Response.json({ error: "not a groups-knockout league" }, { status: 404 });
    return Response.json(view);
  },

  // League "Finances" view: AI club tier / budgets / wages, computed server-side (one small row per club).
  "/api/saves/:saveId/leagues/:leagueSlug/ai-finances": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, leagueSlug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const meta = await saveService.getSeatMeta(saveId!, auth.seatId);
    if (!meta) return Response.json({ error: "save not found" }, { status: 404 });
    const squads = await saveService.getSquadsInLeague(saveId!, leagueSlug!);
    // Every seat's club runs the full financial system: none of them shows AI budgets.
    return Response.json(buildClubFinanceRows(squads, meta.clubId, await saveService.humanClubIds(saveId!)));
  },

  "/api/saves/:saveId/leagues/:leagueSlug/fixtures": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, leagueSlug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const fixtures = await saveService.getAllFixturesForLeague(saveId!, leagueSlug!);
    return Response.json(fixtures);
  },

  /** National cup: meta (stages, champion), every fixture, and club names. */
  "/api/saves/:saveId/cups/:cupSlug": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, cupSlug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    if (!/^cup_[a-z0-9_]+$/.test(cupSlug!)) return Response.json({ error: "not a cup" }, { status: 400 });
    const meta = await saveService.getLeagueMeta(saveId!, cupSlug!);
    if (!meta?.cup) return Response.json({ error: "cup not found" }, { status: 404 });
    const fixtures = await saveService.getAllFixturesForLeague(saveId!, cupSlug!);
    const index = await saveService.getSquadIndex(saveId!);
    const ids = new Set(fixtures.flatMap((f) => [f.home, f.away]));
    if (meta.cup.championId) ids.add(meta.cup.championId);
    const names = Object.fromEntries([...ids].map((id) => [id, index.byId(id)?.name ?? id]));
    return Response.json({ meta, fixtures, names });
  },

  /**
   * Continental competition (UCL/UEL/Libertadores/Sudamericana): meta (groups, stages, champion),
   * every fixture, club names, and group tables (`groupTable` over each group's own round-1..6
   * fixtures). Mirrors the national-cup route above. League format (UCL/UEL since 12.13): `table`, the one
   * league-phase table of 36 (`leaguePhaseTable` over the 8 league rounds), and `groups` empty.
   */
  "/api/saves/:saveId/continental/:slug": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId, slug } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    if (!isContinentalSlug(slug!)) {
      return Response.json({ error: "not a continental competition" }, { status: 400 });
    }
    const meta = await saveService.getLeagueMeta(saveId!, slug!);
    if (!meta?.continental) return Response.json({ error: "continental competition not found" }, { status: 404 });
    const fixtures = await saveService.getAllFixturesForLeague(saveId!, slug!);
    const index = await saveService.getSquadIndex(saveId!);
    const ids = new Set(continentalClubIds(meta.continental));
    for (const f of fixtures) { ids.add(f.home); ids.add(f.away); }
    if (meta.continental.championId) ids.add(meta.continental.championId);
    const names = Object.fromEntries([...ids].map((id) => [id, index.byId(id)?.name ?? id]));
    const groupRounds = meta.continental.stages.find((s) => s.name === "group")?.rounds ?? [];
    const groupFixtures = fixtures.filter((f) => groupRounds.includes(f.round));
    const groups = meta.continental.groups.map((g) => ({ name: g.name, rows: groupTable(g.clubs, groupFixtures) }));
    if (meta.continental.format === "league") {
      const leagueRounds = meta.continental.stages.find((s) => s.name === "league")?.rounds ?? [];
      const table = leaguePhaseTable(continentalClubIds(meta.continental), fixtures.filter((f) => leagueRounds.includes(f.round)));
      return Response.json({ meta, fixtures, names, groups, table });
    }
    return Response.json({ meta, fixtures, names, groups });
  },

  /**
   * Intercontinental Cup (`.claude/rules/game/intercontinental.md`): one edition (`?year=`, default the current one) —
   * `IntercontinentalView` (`src/backend/intercontinentalWorld.ts`). 404 before the first edition or for an unknown year.
   */
  "/api/saves/:saveId/intercontinental": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const raw = new URL(req.url).searchParams.get("year");
    if (raw !== null && !/^\d{4}$/.test(raw)) return Response.json({ error: "invalid year" }, { status: 400 });
    const view = await intercontinentalView(saveService, saveId!, await saveService.getSquadIndex(saveId!), raw === null ? undefined : Number(raw));
    if (!view) return Response.json({ error: "intercontinental cup not found" }, { status: 404 });
    return Response.json(view);
  },

  /** Top-20 player rankings of one competition (`?competition=<league|cup_x|ucl...>`). */
  "/api/saves/:saveId/stats": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const competition = new URL(req.url).searchParams.get("competition") ?? "";
    if (!/^[a-z0-9_]{1,80}$/.test(competition)) return Response.json({ error: "invalid competition" }, { status: 400 });
    const result = await getCompetitionRankings(saveId!, competition);
    if (result === null) return Response.json({ error: "save not found" }, { status: 404 });
    if (result === "not_found") return Response.json({ error: "competition not found" }, { status: 404 });
    return Response.json(result);
  },

  /** Star kind (gold/blue/green) per player id — badges next to player names. */
  "/api/saves/:saveId/stars": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const stars = await getStarPlayers(saveId!);
    if (!stars) return Response.json({ error: "save not found" }, { status: 404 });
    return Response.json({ stars });
  },

  /**
   * The player's club cash extract for one season: entries, per-kind totals, weekly net, the
   * seasons that have a ledger file, and the current balance. `?season=YYYY` picks a past season;
   * omitted defaults to the player's league's current year. 404 when that season has no ledger
   * file yet (see design spec §2 "Extrato" and §4).
   */
  "/api/saves/:saveId/ledger": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const meta = await saveService.getSeatMeta(saveId!, auth.seatId);
    if (!meta) return Response.json({ error: "save not found" }, { status: 404 });

    const seasons = await saveService.listLedgerSeasons(saveId!, auth.seatId);
    const url = new URL(req.url);
    const seasonParam = url.searchParams.get("season");
    let season: number;
    if (seasonParam !== null) {
      season = Number(seasonParam);
      if (!Number.isInteger(season)) return Response.json({ error: "invalid season" }, { status: 400 });
    } else {
      const leagueMeta = await saveService.getLeagueMeta(saveId!, meta.leagueSlug);
      season = leagueMeta?.year ?? NaN;
    }
    if (!Number.isInteger(season) || !seasons.includes(season)) {
      return Response.json({ error: "ledger not found" }, { status: 404 });
    }

    const entries = await saveService.getLedger(saveId!, season, auth.seatId);
    const squad = await saveService.getSquadById(saveId!, meta.clubId);
    const balance = squad ? getClubBudget(squad) : 0;
    // A season that changed club (`.claude/rules/game/jobs.md`): totals and the weekly chart are the
    // current club's only, from the last arrival on; the entries list stays complete.
    const lastArrival = entries.findLastIndex((e) => e.kind === "club_change" && e.ref?.stage === "arrive");
    // The ledger sums to the balance, so the season's opening is the balance minus this season and the later ones.
    let fromThisSeason = entries.reduce((sum, e) => sum + e.amount, 0);
    for (const later of seasons.filter((s) => s > season)) {
      fromThisSeason += (await saveService.getLedger(saveId!, later, auth.seatId)).reduce((sum, e) => sum + e.amount, 0);
    }
    const atCurrentClub = lastArrival >= 0 ? entries.slice(lastArrival) : entries;

    return Response.json({
      season,
      seasons,
      entries,
      totals: totalsByKind(atCurrentClub),
      weekly: weeklyNet(atCurrentClub.filter((e) => e.kind !== "club_change")),
      balance,
      opening: balance - fromThisSeason,
    });
  },

  "/api/saves/:saveId/leagues": async (req: Request & { params: Record<string, string> }) => {
    if (req.method !== "GET") return Response.json({ error: "method not allowed" }, { status: 405 });
    const { saveId } = req.params;
    const auth = requireSeat(req, saveId!);
    if (auth instanceof Response) return auth;
    const meta = await saveService.getMeta(saveId!);
    if (!meta) return Response.json({ error: "save not found" }, { status: 404 });
    return Response.json(meta.activeLeagues ?? []);
  },
} as const));
