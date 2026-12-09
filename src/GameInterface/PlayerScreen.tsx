import { useState, useEffect, useMemo, useRef } from "react";
import { STAR_LIMIT } from "@/Domain/squad/starLimit";
import { useTranslation } from "react-i18next";
import { formatBirthDate, heightCmOf } from "@/GameInterface/playerIdentity";
import { ScreenTitle } from "@/GameInterface/ui/ScreenTitle";
import { ScreenContainer } from "@/GameInterface/ui/ScreenContainer";
import type { Squad, RosterPlayer } from "@/types/playerTypes";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { toDisplayPlayer } from "@/Domain/scout/displayPlayer";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { SegmentedTabs } from "@/GameInterface/ui/SegmentedTabs";
import { PlayerHeader } from "@/GameInterface/Player/PlayerHeader";
import { PlayerAttributes } from "@/GameInterface/Player/PlayerAttributes";
import { PlayerSeason } from "@/GameInterface/Player/PlayerSeason";
import { PlayerRoles } from "@/GameInterface/Player/PlayerRoles";
import { playerTabFrom, PLAYER_TABS, type PlayerTab } from "@/GameInterface/Player/playerTabs";
import { PlayerOfferModal } from "@/GameInterface/Components/PlayerOfferModal";
import type { TransferRecord } from "@/types/transferTypes";
import { sessionMatchesClubRoute } from "@/GameInterface/sessionClubMatch";
import { wageFactorOf } from "@/Domain/finance/wages";
import { ContractOfferModal } from "@/GameInterface/Contracts/ContractOfferModal";
import { TerminateButton } from "@/GameInterface/Contracts/TerminateButton";
import { Icon } from "@/GameInterface/Icons";
import { CareerTable } from "@/GameInterface/Components/CareerTable";
import { StandingPanel } from "@/GameInterface/Components/StandingPanel";
import { YouthSeasonLine } from "@/GameInterface/Components/YouthSeasonLine";
import { NationalCareerLine } from "@/GameInterface/National/NationalCareerLine";
import { PlayerAwards } from "@/GameInterface/Awards/PlayerAwards";
import { ListToggles } from "@/GameInterface/Negotiation/ListToggles";
import { ForeignCheckLine } from "@/GameInterface/Squad/ForeignCheckLine";
import { StarLimitLine, useStarLimit } from "@/GameInterface/Squad/StarLimitLine";
import { PlayerMoralePanel } from "@/GameInterface/Morale/PlayerMoralePanel";
import { MentoringPanel } from "@/GameInterface/Morale/MentoringPanel";
import { PersonalityPanel, PersonalitySummaryBadge } from "@/GameInterface/Components/PersonalityPanel";
import { personalityViewOf } from "@/Domain/personality/personality";
import { historyRowFromLog, withArrival } from "@/Domain/history/history";
import { addDays } from "@/Domain/dates";
import { useTransferWindows, windowClosedText } from "@/GameInterface/Transfers/transferWindow";
import type { LeagueData } from "@/types/playerTypes";
import { PlayerKnowledgePanel } from "@/GameInterface/Scouting/PlayerKnowledgePanel";
import { playerMarketValue } from "@/Domain/negotiation/askingPrice";
import type { IdentityFact } from "@/GameInterface/Components/FactCard";
import { navigate } from "@/GameInterface/router/navigation";
import { LoanedInCard } from "@/GameInterface/Negotiation/LoanedInCard";

export function PlayerScreen({
  playerId,
  league,
  club,
}: {
  playerId: string;
  league: string;
  club: string;
}) {
  const { t, i18n } = useTranslation();
  const { session, squad: mySquad, loading: saveLoading, refresh } = useGameSave();
  const [player, setPlayer] = useState<RosterPlayer | null>(null);
  const starLimit = useStarLimit(player?.id ?? null);
  const [squadId, setSquadId] = useState("");
  const [squadName, setSquadName] = useState("");
  const [squadColors, setSquadColors] = useState<[string, string]>(["#555", "#888"]);
  const [squadWageFactor, setSquadWageFactor] = useState(1);
  const [loading, setLoading] = useState(true);
  const [offerTarget, setOfferTarget] = useState<DisplayPlayer | null>(null);
  // Transfer window of the human club (Etapa 25): closed = no offer, but a pre-contract when eligible.
  const windowsData = useTransferWindows();
  const [renewOpen, setRenewOpen] = useState(false);
  const [priceRequest, setPriceRequest] = useState(0);
  // `?action=renew|talk` (dashboard Attention buttons): open the renewal or the conversation straight away.
  const [action, setAction] = useState(() => new URLSearchParams(window.location.search).get("action"));
  const actionDone = useRef(false);
  const [tab, setTab] = useState<PlayerTab>(() => playerTabFrom(window.location.search));
  const changeTab = (next: PlayerTab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    url.searchParams.delete("action");
    setAction(null);
    window.history.replaceState(window.history.state, "", url.toString());
  };
  const lastTransferResult = useRef<TransferRecord | null>(null);
  const [leagues, setLeagues] = useState<LeagueData[]>([]);

  useEffect(() => {
    void fetch("/api/leagues").then((r) => (r.ok ? r.json() : [])).then(setLeagues).catch(() => setLeagues([]));
  }, []);

  useEffect(() => {
    if (saveLoading) return;
    if (!session) {
      navigate("/new-game");
      return;
    }
    const isMyClub = sessionMatchesClubRoute(session, league, club, mySquad);
    if (isMyClub && mySquad) {
      const found = mySquad.players.find((p) => p.id === playerId) ?? mySquad.youth?.find((p) => p.id === playerId) ?? null;
      setPlayer(found);
      setSquadId(mySquad.id);
      setSquadName(mySquad.name);
      setSquadColors(mySquad.colors);
      setSquadWageFactor(wageFactorOf(mySquad));
      setLoading(false);
      return;
    }
    // A player who moved since the link was made (stats, history, inbox): open him at his current club (tester report, 8.9.30).
    const relocate = async (): Promise<boolean> => {
      const res = await fetch(`/api/saves/${session.saveId}/players/${encodeURIComponent(playerId)}/where`).catch(() => null);
      if (!res?.ok) return false;
      const at = (await res.json()) as { league: string; squadId: string };
      if (at.squadId === club && at.league === league) return false;
      navigate(`/player/${encodeURIComponent(at.league)}/${encodeURIComponent(at.squadId)}/${encodeURIComponent(playerId)}`, { replace: true });
      return true;
    };
    fetch(`/api/saves/${session.saveId}/squad/${league}/${club}?scouted=1`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(async (data: Squad) => {
        const found = data.players.find((p) => p.id === playerId) ?? null;
        if (!found && await relocate()) return;
        setPlayer(found);
        setSquadId(data.id);
        setSquadName(data.name);
        setSquadColors(data.colors);
        setSquadWageFactor(wageFactorOf(data));
        setLoading(false);
      })
      .catch(async () => { if (!(await relocate())) setLoading(false); });
  }, [league, club, playerId, session, mySquad, saveLoading]);

  const displayPlayer = useMemo((): DisplayPlayer | null => {
    if (!player || !squadName) return null;
    const dp = toDisplayPlayer(player, squadName, { wageFactor: squadWageFactor, currentDate: session?.currentDate });
    return { ...dp, leagueSlug: league, clubSlug: club };
  }, [player, squadName, squadWageFactor, league, club, session?.currentDate]);

  const identityFacts = useMemo((): IdentityFact[] => {
    if (!player) return [];
    const facts: IdentityFact[] = [];
    const born = player.birthDate ? formatBirthDate(player.birthDate, i18n.language) : null;
    if (born) facts.push({ kind: "birthDate", label: t("playerScreen.facts.birthDate"), value: born });
    const cm = heightCmOf(player.heightCm);
    if (cm !== null) facts.push({ kind: "height", label: t("playerScreen.facts.height"), value: t("playerScreen.height", { cm }) });
    return facts;
  }, [player, i18n.language, t]);

  const mySquadId = mySquad?.id ?? session?.clubId ?? "";
  const isOwnPlayer = !!player && !!mySquadId && player.squadId === mySquadId;

  useEffect(() => {
    if (action !== "renew" || actionDone.current || !isOwnPlayer || player?.loan) return;
    actionDone.current = true;
    setRenewOpen(true);
  }, [action, isOwnPlayer, player?.loan]);

  const backTo = `/squad/${league}/${club}`;
  const today = session?.currentDate ?? "";
  const canPreContract = !!player?.contract && !!today && player.contract.until >= today && player.contract.until <= addDays(today, 183);
  const offerState: "open" | "closed" | "precontract" =
    !windowsData || windowsData.player.open ? "open" : canPreContract ? "precontract" : "closed";

  // Window closed (tester report 0a35192c): the offer still goes; he joins when it opens.
  const deferredTitle = windowsData?.player.opensOn
    ? t("negotiation.deferred.closedLine", { date: new Date(`${windowsData.player.opensOn}T12:00:00`).toLocaleDateString(i18n.language, { day: "numeric", month: "long", year: "numeric" }) })
    : windowClosedText(t, i18n.language, windowsData?.player.opensOn);

  function handleTransferComplete(record: TransferRecord) {
    lastTransferResult.current = record;
  }

  function handleOfferClose() {
    const result = lastTransferResult.current;
    lastTransferResult.current = null;
    setOfferTarget(null);
    if (result?.status === "accepted") {
      void refresh();
      navigate("/dashboard");
    }
  }

  if (saveLoading || loading) {
    return (
      <ScreenContainer>
        <p className="text-muted-foreground text-sm m-0">{t("playerScreen.loadingPlayer")}</p>
      </ScreenContainer>
    );
  }

  if (!player || !displayPlayer) {
    return (
      <ScreenContainer>
        <p className="text-muted-foreground text-sm m-0">{t("playerScreen.playerNotFound")}</p>
      </ScreenContainer>
    );
  }

  return (
    <>
    <ScreenContainer>
        <ScreenTitle
          accent={t("screenTitles.player.accent")}
          trailing={
            !isOwnPlayer && !player.loan ? (
              <button
                type="button"
                disabled={starLimit.full}
                onClick={() => setOfferTarget(displayPlayer)}
                title={offerState === "closed" ? deferredTitle : starLimit.full ? t("starLimit.refused", { max: starLimit.max, top: STAR_LIMIT.TOP }) : undefined}
                className="flex items-center gap-2 px-5 h-10 rounded bg-primary text-primary-foreground text-sm font-semibold cursor-pointer border-0 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon name="user-plus" className="w-4 h-4" />
                {offerState === "precontract" ? t("negotiation.preContract.tab") : t("playerScreen.makeOffer")}
              </button>
            ) : isOwnPlayer && player.loan ? (
              // On loan here (9.8): his own club can still sell him, or he can sign a pre-contract.
              <button
                type="button"
                disabled={offerState === "closed"}
                onClick={() => setOfferTarget({ ...displayPlayer, squadId: player.loan!.fromClubId, club: player.loan!.fromClubName })}
                title={offerState === "closed" ? windowClosedText(t, i18n.language, windowsData?.player.opensOn) : undefined}
                className="flex items-center gap-2 px-5 h-10 rounded bg-primary text-primary-foreground text-sm font-semibold cursor-pointer border-0 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon name="user-plus" className="w-4 h-4" />
                {offerState === "closed"
                  ? windowClosedText(t, i18n.language, windowsData?.player.opensOn)
                  : offerState === "precontract" ? t("negotiation.preContract.tab") : t("loanedIn.offer", { club: player.loan.fromClubName })}
              </button>
            ) : undefined
          }
        >
          {t("screenTitles.player.main")}
        </ScreenTitle>

        {isOwnPlayer && player.loan && <LoanedInCard player={player} canPreContract={canPreContract} saveId={session?.saveId} onReturned={() => { void refresh(); navigate(backTo); }} />}

        <PlayerHeader
          player={displayPlayer}
          clubColors={squadColors}
          clubHref={backTo}
          nameBadge={<PersonalitySummaryBadge view={personalityViewOf(player)} className="mt-0.5" />}
          identityFacts={identityFacts}
        />

        <SegmentedTabs
          tabs={PLAYER_TABS.map((k) => ({ key: k, label: t(`playerScreen.tabs.${k}` as never) }))}
          active={tab}
          onChange={changeTab}
        />

        {tab === "overview" && (
          <div className="grid xl:grid-cols-[1fr_420px] gap-6">
            <div className="card-arcade rounded-md p-6 space-y-6">
              <PlayerAttributes player={displayPlayer} />
              <PlayerSeason log={player.seasonLog} />
            </div>
            <div className="card-arcade rounded-md p-6 space-y-6">
              <PlayerRoles roster={player} display={displayPlayer} squadPlayers={mySquad?.players ?? []} />
              {!isOwnPlayer && session && (
                <PlayerKnowledgePanel saveId={session.saveId} playerId={player.id} squadId={squadId} />
              )}
            </div>
          </div>
        )}

        {tab === "contract" && (
          <>
            {isOwnPlayer && !player.loan && (
              <div className="flex flex-wrap items-center gap-2">
                {session && <ListToggles saveId={session.saveId} playerId={player.id} playerName={player.name} value={playerMarketValue(player)} priceRequest={priceRequest} />}
                {session && player.contract && (
                  <TerminateButton saveId={session.saveId} playerId={player.id} playerName={player.name} onDone={() => { navigate(backTo); }} />
                )}
                <button
                  type="button"
                  onClick={() => setRenewOpen(true)}
                  className="flex items-center gap-2 px-5 h-10 rounded bg-primary text-primary-foreground text-sm font-semibold cursor-pointer border-0 shrink-0"
                >
                  <Icon name="file-signature" className="w-4 h-4" />
                  {t("contracts.renew")}
                </button>
              </div>
            )}
            {!isOwnPlayer && <ForeignCheckLine playerId={player.id} fromSquadId={squadId} />}
            {!isOwnPlayer && <StarLimitLine playerId={player.id} />}
            {isOwnPlayer && session && (
              <PlayerMoralePanel
                saveId={session.saveId}
                playerId={player.id}
                playerName={player.name}
                onRenew={() => setRenewOpen(true)}
                onChanged={() => void refresh({ background: true })}
                openTalk={action === "talk"}
              />
            )}
          </>
        )}

        {tab === "development" && (
          <>
            <PersonalityPanel player={player} />
            {isOwnPlayer && !player.loan && session && <MentoringPanel key={player.id} saveId={session.saveId} player={player} />}
            <StandingPanel player={player} />
            <YouthSeasonLine log={player.seasonLog} />
          </>
        )}

        {tab === "history" && (
          <>
            <section className="space-y-2">
              <h2 className="font-display font-black uppercase text-xl leading-none m-0">{t("career.title")}</h2>
              <CareerTable
                rows={player.history ?? []}
                current={(() => {
                  const row = withArrival(historyRowFromLog(player.seasonLog, { squadId, clubName: squadName, league }, "", [], player.history), player);
                  return row && player.loan ? { ...row, loan: true as const } : row;
                })()}
                leagues={leagues}
              />
              {player.trialOf && (
                <p className="text-sm text-muted-foreground m-0">
                  {t("youthTrials.foundAt", { club: player.trialOf.clubName, date: new Date(`${player.trialOf.date}T12:00:00`).toLocaleDateString(i18n.language) })}
                </p>
              )}
              <NationalCareerLine player={player} today={today || undefined} />
            </section>
            <PlayerAwards history={player.history} leagues={leagues} />
          </>
        )}
    </ScreenContainer>

      <ContractOfferModal
        mode="renew"
        player={renewOpen ? {
          id: player.id, name: player.name, age: player.age, squadId: player.squadId,
          contractUntil: player.contract?.until.slice(0, 4),
          nationality: player.nationality, clubColors: squadColors,
        } : null}
        onClose={() => setRenewOpen(false)}
        onDone={() => void refresh()}
        onListForSale={!player.loan ? () => { setRenewOpen(false); setPriceRequest((n) => n + 1); } : undefined}
      />

      <PlayerOfferModal
        player={offerTarget}
        onClose={handleOfferClose}
        onTransferComplete={handleTransferComplete}
      />
    </>
  );
}
