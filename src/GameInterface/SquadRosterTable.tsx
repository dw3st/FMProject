import { followLinkOnly } from "@/GameInterface/router/navigation";
import { addDays } from "@/Domain/dates";
import { MORALE } from "@/Domain/morale/moraleConfig";
import { ATTENTION_BUTTON, AVAILABILITY_DOT, availabilityOf } from "@/GameInterface/statusColors";
import { contractRenewalDue, renewalAvailableOn } from "@/Domain/contracts/contracts";
import { CONTRACT_CONFIG } from "@/Domain/contracts/contractConfig";
import { formatGameDate } from "@/GameInterface/formatDate";
import { useState, useMemo, useEffect, useRef } from "react";
import { HOVER_CARD_WIDTH, ScoutHoverCard } from "@/GameInterface/Scout/ScoutHoverCard";
import { COMPARE_CARD_WIDTH, SquadCompareCard } from "@/GameInterface/Squad/SquadCompareCard";
import { canCompare } from "@/Domain/squad/comparePlayers";
import { matchesCountryQuery } from "@/Domain/world/labels";
import { AskingPriceModal } from "@/GameInterface/Negotiation/AskingPriceModal";
import { ContractOfferModal } from "@/GameInterface/Contracts/ContractOfferModal";
import type { SellCandidate } from "@/types/transferMarketTypes";
import { formatFee } from "@/Domain/money";
import { SuspendedBadge } from "@/GameInterface/Components/SuspendedBadge";
import { LoanBadge } from "@/GameInterface/Components/LoanBadge";
import { SettlingBadge } from "@/GameInterface/Components/SettlingBadge";
import { NationalDutyBadge } from "@/GameInterface/National/NationalDutyBadge";
import { useTranslation } from "react-i18next";
import type { Squad } from "@/types/playerTypes";
import { compareSquadPositions } from "@/Domain/positions/positionSort";
import { toDisplayPlayer } from "@/Domain/scout/displayPlayer";
import { capitalizeSeverity } from "@/GameInterface/playerHelpers";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { positionLabel, positionLabelColor } from "@/GameInterface/positionHelpers";
import { wageFactorOf } from "@/Domain/finance/wages";
import { AvgBadge } from "@/GameInterface/Components/AvgBadge";
import { ratingTextClass10 } from "@/GameInterface/scoreColors";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { Icon } from "@/GameInterface/Icons";
import { MoraleBadge } from "@/GameInterface/Components/MoraleBadge";
import { Chip } from "@/GameInterface/ui/Chip";
import { moraleBand, moraleOf } from "@/Domain/morale/morale";
import { StarBadge, StarLegend } from "@/GameInterface/Components/StarBadge";
import { LEGEND_NAME_CLASS, LegendLaurel } from "@/GameInterface/Components/LegendLaurel";
import { CreatedStar, isCreatedPlayer } from "@/GameInterface/Components/CreatedStar";
import { Flag } from "@/GameInterface/Components/Flag";
import { nationalityFlagCode } from "@/Domain/world/nationalityFlag";
import { useStarPlayers } from "@/GameInterface/useStarPlayers";
import { TalkModal } from "@/GameInterface/Morale/TalkModal";
import { navigate } from "@/GameInterface/router/navigation";
import { TerminateButton } from "@/GameInterface/Contracts/TerminateButton";
import { ReturnLoanButton } from "@/GameInterface/Negotiation/ReturnLoanButton";
import { useTransferWindows } from "@/GameInterface/Transfers/transferWindow";

type RosterRow = DisplayPlayer & { morale: number; flagCode?: string; flagCode2?: string; renewDue: boolean; renewBlock: RenewBlock | null };
/** Why the renew slot is dimmed on a row of the own squad (tester report: every row shows the same slots). */
type RenewBlock = "loanedIn" | "tooOld" | "cooldown" | "notDue";

/** A slot of the action column that does not apply to this player: same size as the button, dimmed, not clickable. */
function UnavailableAction({ icon, reason }: { icon: "tag" | "close" | "file-signature"; reason: string }) {
  return (
    <span
      title={reason}
      aria-label={reason}
      aria-disabled="true"
      onClick={(e) => e.stopPropagation()}
      className="flex items-center justify-center w-9 h-8 border border-border rounded-lg text-muted-foreground bg-transparent opacity-30 cursor-not-allowed"
    >
      <Icon name={icon} className="w-4 h-4" />
    </span>
  );
}

/** Column key → the row field it sorts by (a text label sorts by the number behind it). */
const SORT_FIELD: Record<string, string> = {
  salary: "wage", contract: "contractUntil", value: "valueMillions", apps: "appearances", rating: "avgRating",
};

export function SquadRosterTable({
  squad,
  leagueSlug,
  clubSlug,
  mySquadId,
  onOffer,
}: {
  squad: Squad;
  leagueSlug: string;
  clubSlug: string;
  mySquadId: string;
  onOffer: (player: DisplayPlayer) => void;
}) {
  const { t, i18n } = useTranslation();
  const { currentDate, session, refresh } = useGameSave();
  const windows = useTransferWindows();
  const loanWindowOpensOn = windows && !windows.player.open ? windows.player.opensOn ?? "" : null;
  const [talkWith, setTalkWith] = useState<DisplayPlayer | null>(null);
  const [selling, setSelling] = useState<DisplayPlayer | null>(null);
  // Renewal opened right here (tester report, 8.8.9): no trip to the player page.
  const [renewing, setRenewing] = useState<DisplayPlayer | null>(null);
  const [sellList, setSellList] = useState<SellCandidate[]>([]);
  const saleOf = (id: string) => sellList.find((c) => c.playerId === id);
  // Same star index as the player profile (`useStarPlayers`) — the list used to show none.
  const stars = useStarPlayers(session?.saveId, currentDate);
  const [sortKey, setSortKey] = useState<string>("pos");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  // Morale (`.claude/rules/game/morale.md`) exists only for the human club's own squad.
  const showMorale = !!mySquadId && squad.id === mySquadId;
  useEffect(() => {
    if (!showMorale || !session) return;
    let alive = true;
    fetch(`/api/saves/${session.saveId}/sell-list`).then((r) => (r.ok ? r.json() : [])).then((l: SellCandidate[]) => { if (alive) setSellList(l); }).catch(() => {});
    return () => { alive = false; };
  }, [showMorale, session?.saveId]);
  const [onlyUnhappy, setOnlyUnhappy] = useState(false);
  // Floating card on the name (user request, 12.57): the attributes, or the comparison with the pinned player.
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const hoverTimer = useRef<number | null>(null);
  useEffect(() => () => { if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current); }, []);
  const hoverProps = (id: string) => ({
    onMouseEnter: (e: React.MouseEvent) => {
      const { clientX, clientY } = e;
      if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
      hoverTimer.current = window.setTimeout(() => {
        const w = Math.max(HOVER_CARD_WIDTH, COMPARE_CARD_WIDTH);
        const x = clientX + 18 + w > window.innerWidth ? Math.max(8, clientX - 18 - w) : clientX + 18;
        const y = Math.max(64, Math.min(clientY - 40, window.innerHeight - 560));
        setHover({ id, x, y });
      }, 280);
    },
    onMouseLeave: () => {
      if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
      setHover(null);
    },
  });
  const [search, setSearch] = useState("");

  // One grid template shared by the header and every row, so each label sits over its values.
  // Every header has its full name in `title` (#146): the short labels (OVR, J, G, A) are explained there and in
  // the legend under the table.
  const col = (key: string, width: string, align: "left" | "center") => ({
    key, width, align,
    label: t(`dashboard.squadRosterTable.${key}`),
    title: t(`dashboard.squadRosterTable.titles.${key}`),
  });
  const columns: { key: string; label: string; title: string; width: string; align: "left" | "center" }[] = [
    col("pos", "4.5rem", "left"),
    col("name", "minmax(8rem,1fr)", "left"),
    col("age", "4rem", "center"),
    col("avg", "4rem", "center"),
    col("salary", "5rem", "center"),
    col("contract", "5rem", "center"),
    col("value", "5rem", "center"),
    col("apps", "3rem", "center"),
    col("goals", "3rem", "center"),
    col("assists", "3rem", "center"),
    col("rating", "4rem", "center"),
    ...(showMorale ? [{ key: "morale", label: t("morale.column"), title: t("dashboard.squadRosterTable.titles.morale"), width: "4.5rem", align: "center" as const }] : []),
  ];
  // Own squad: Talk (or Answer, with an open request) beside Renew, icon buttons so the table fits without a
  // sideways scroll (tester report, 4.47.10); the label is in `title` and `aria-label`.
  // Own squad: four fixed slots (sale, talk, release, renew) in the same order on every row, so the icons line up.
  const gridTemplateColumns = [...columns.map((c) => c.width), "4rem", showMorale ? "11.75rem" : "7rem"].join(" ");
  const talkOf = (id: string) => squad.moraleClub?.talks.find((x) => x.playerId === id) ?? null;
  // Already talked (praise / demand works once per `PRAISE_EVERY_DAYS`): the button rests until then (user request, 4.47.11).
  const talkedRest = (id: string): { on: string; until: string } | null => {
    const on = squad.players.find((p) => p.id === id)?.moraleLog?.talkedOn;
    if (!on || !currentDate || talkOf(id)) return null;
    const until = addDays(on, MORALE.PRAISE_EVERY_DAYS);
    return currentDate < until ? { on, until } : null;
  };

  const allPlayers = useMemo<RosterRow[]>(() => {
    const wageFactor = wageFactorOf(squad);
    return squad.players.map((p) => ({
      ...toDisplayPlayer(p, squad.name, { squadCountry: squad.country, wageFactor, currentDate }),
      leagueSlug,
      clubSlug,
      morale: moraleOf(p),
      flagCode: nationalityFlagCode(p.nationality),
      flagCode2: p.secondNationality ? nationalityFlagCode(p.secondNationality) : undefined,
      renewDue: showMorale && !!currentDate && contractRenewalDue(p, currentDate),
      renewBlock: !showMorale || !currentDate || contractRenewalDue(p, currentDate) ? null
        : p.loan ? "loanedIn"
        : p.contract && renewalAvailableOn(p.contract, currentDate) ? "cooldown"
        : p.age + 1 > CONTRACT_CONFIG.MAX_CONTRACT_AGE ? "tooOld"
        : "notDue",
    }));
  }, [squad, leagueSlug, clubSlug, currentDate, showMorale]);
  const players = useMemo(
    () => {
      const byMorale = showMorale && onlyUnhappy
        ? allPlayers.filter((p) => { const b = moraleBand(p.morale); return b === "unhappy" || b === "furious"; })
        : allPlayers;
      return byMorale.filter((p) => matchesCountryQuery(search, [p.name]));
    },
    [allPlayers, showMorale, onlyUnhappy, search],
  );

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const sortedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (sortKey === "pos") return compareSquadPositions(a, b, sortDir);
      // Text columns that are really numbers sort by the number behind the label.
      const key = (SORT_FIELD[sortKey] ?? sortKey) as keyof RosterRow;
      const aVal = a[key];
      const bVal = b[key];
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDir === "asc" ? aVal - bVal : bVal - aVal;
      }
      return 0;
    });
  }, [players, sortKey, sortDir]);

  if (allPlayers.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-12">
        <p className="text-muted-foreground text-sm m-0">{t("dashboard.squadRosterTable.noPlayers")}</p>
      </div>
    );
  }

  function playerDetailHref(player: DisplayPlayer) {
    return `/player/${encodeURIComponent(leagueSlug)}/${encodeURIComponent(clubSlug)}/${encodeURIComponent(player.id)}`;
  }

  return (
    <div className="flex-1 card-arcade rounded-md overflow-hidden flex flex-col">
      {(() => {
        const shown = hover ? allPlayers.find((p) => p.id === hover.id) : undefined;
        const pinned = pinnedId ? allPlayers.find((p) => p.id === pinnedId) : undefined;
        if (!hover || !shown) return null;
        return pinned && canCompare(pinned, shown)
          ? <SquadCompareCard pinned={pinned} other={shown} x={hover.x} y={hover.y} />
          : <ScoutHoverCard player={shown} x={hover.x} y={hover.y} />;
      })()}
      <div className="px-4 py-3 bg-muted/20 border-b border-border flex items-center justify-between gap-4">
        <span className="text-[13px] text-muted-foreground font-bold uppercase tracking-[0.08em] font-display whitespace-nowrap">
          <span className="text-primary font-black font-display">{players.length}</span> {t("dashboard.squadRosterTable.players")}
        </span>
        <div className="flex items-center gap-3 min-w-0">
          <label className="flex items-center gap-2 h-9 w-64 max-w-full rounded border border-border bg-transparent px-3 text-muted-foreground focus-within:border-primary">
            <Icon name="search" size={16} className="shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("dashboard.squadRosterTable.searchPlaceholder")}
              aria-label={t("dashboard.squadRosterTable.searchPlaceholder")}
              className="w-full min-w-0 bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground"
            />
          </label>
          {showMorale && (
            <Chip selected={onlyUnhappy} onClick={() => setOnlyUnhappy((v) => !v)}>
              <Icon name="face-unhappy" size={16} />
              {t("morale.onlyUnhappy")}
            </Chip>
          )}
        </div>
      </div>

      {pinnedId && allPlayers.some((p) => p.id === pinnedId) && (
        <div className="px-4 py-2 border-b border-border flex items-center gap-3 text-sm bg-primary/10">
          <Icon name="pin" size={16} className="text-primary shrink-0" />
          <span className="min-w-0 truncate">{t("squadCompare.pinned", { name: allPlayers.find((p) => p.id === pinnedId)!.name })}</span>
          <button type="button" onClick={() => setPinnedId(null)} className="ml-auto h-8 px-3 rounded text-muted-foreground hover:text-foreground font-semibold">
            {t("squadCompare.release")}
          </button>
        </div>
      )}
      <div className="overflow-x-auto flex-1 flex flex-col">
      {/* A fixed minimum, not min-w-max: with max-content the name column grew to the longest name and its badges
          and pushed the actions off the screen (tester report 2026-11-18); now the name truncates instead. */}
      <div className={showMorale ? "min-w-[73rem]" : "min-w-[60rem]"}>
      <div
        className="grid items-center bg-muted/30 border-b border-border text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display overflow-y-hidden [scrollbar-gutter:stable]"
        style={{ gridTemplateColumns }}
      >
        {columns.map((col) => (
          <button
            key={col.key}
            type="button"
            title={col.title}
            onClick={() => handleSort(col.key)}
            className={`px-3 py-3 hover:text-primary transition-colors flex items-center gap-1 cursor-pointer bg-transparent border-0 uppercase font-display font-bold tracking-[0.08em] text-[13px] ${
              col.align === "center" ? "justify-center" : "justify-start"
            } ${sortKey === col.key ? "text-primary" : "text-muted-foreground"}`}
          >
            {/* The sort arrow hangs off the label so a centred label stays over its column. */}
            <span className="relative">
              {col.label}
              {sortKey === col.key && (
                <Icon
                  name={sortDir === "asc" ? "chevron-up" : "chevron-down"}
                  className="w-3 h-3 text-primary absolute left-full top-1/2 -translate-y-1/2 ml-1"
                />
              )}
            </span>
          </button>
        ))}
        <div className="px-3 py-3 text-center" title={t("dashboard.squadRosterTable.titles.status")}>{t("dashboard.squadRosterTable.status")}</div>
        <div className="px-3 py-3 text-center">{t("dashboard.squadRosterTable.action")}</div>
      </div>

      {/* Header and body reserve the same scrollbar gutter, so the columns line up when the body scrolls. */}
      <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] max-h-[calc(100vh-280px)]">
        {sortedPlayers.map((player, index) => (
          <div
            key={player.id}
            onClick={() => {
              navigate(playerDetailHref(player));
            }}
            style={{ gridTemplateColumns }}
            className={`group grid items-center text-sm tabular-nums border-b border-border/30 cursor-pointer transition-all ${
              pinnedId === player.id ? "bg-primary/10" : index % 2 === 0
                ? "bg-transparent hover:bg-muted/20"
                : "bg-muted/5 hover:bg-muted/20"
            }`}
          >
            <div
              className={`px-3 py-2.5 font-black text-sm ${positionLabelColor(player.natural, player.pos)}`}
              title={player.positions.join(", ")}
            >
              {positionLabel(t, player.natural, player.pos)}
            </div>
            <div className="px-3 py-2.5 min-w-0 font-semibold text-foreground truncate">
              {player.flagCode && (
                <span title={player.ownNationality} aria-label={player.ownNationality} role="img" className="mr-2 inline-flex align-middle">
                  <Flag code={player.flagCode} />
                </span>
              )}
              {player.flagCode2 && (
                <span title={player.secondNationality} aria-label={player.secondNationality} role="img" className="mr-2 inline-flex align-middle">
                  <Flag code={player.flagCode2} />
                </span>
              )}
              <a
                href={playerDetailHref(player)}
                {...hoverProps(player.id)}
                className={`${player.reborn ? LEGEND_NAME_CLASS : "text-foreground"} hover:text-primary hover:underline no-underline`}
                onClick={followLinkOnly}
              >
                {player.name}
              </a>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setPinnedId((cur) => (cur === player.id ? null : player.id)); }}
                title={pinnedId === player.id ? t("squadCompare.unpin") : t("squadCompare.pin")}
                aria-label={pinnedId === player.id ? t("squadCompare.unpin") : t("squadCompare.pin")}
                aria-pressed={pinnedId === player.id}
                className={`ml-1 inline-flex h-8 w-8 items-center justify-center rounded align-middle transition-opacity hover:text-primary ${
                  pinnedId === player.id ? "text-primary opacity-100" : "text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                }`}
              >
                <Icon name="pin" size={16} />
              </button>
              {player.reborn && <LegendLaurel className="ml-1.5" />}
              {isCreatedPlayer(player.id) && <CreatedStar className="ml-1.5 align-middle" />}
              {stars.get(player.id) && <StarBadge kind={stars.get(player.id)} className="ml-1.5 align-middle" />}
              {player.status === "suspended" && <SuspendedBadge matches={player.suspendedMatches} className="ml-1.5" />}
              {player.loan && <LoanBadge from={player.loan.fromClubName} until={player.loan.until} className="ml-1.5" />}
              {player.settling && <SettlingBadge games={player.settling.games} need={player.settling.need} className="ml-1.5" />}
              {player.nationalDutyUntil && <NationalDutyBadge until={player.nationalDutyUntil} className="ml-1.5" />}
            </div>
            <div className="px-3 py-2.5 text-center text-muted-foreground font-medium">{player.age}</div>
            <div className="px-3 py-2.5 flex justify-center">
              <AvgBadge value={player.avg} />
            </div>
            <div className="px-3 py-2.5 text-center text-muted-foreground font-medium">{player.salary}</div>
            <div className="px-3 py-2.5 text-center text-muted-foreground font-medium">{player.contractUntil ?? "—"}</div>
            <div className={`px-3 py-2.5 text-center font-bold ${ratingTextClass10(player.avg)}`}>{player.value}</div>
            <div className="px-3 py-2.5 text-center text-muted-foreground font-medium">{player.appearances}</div>
            <div className="px-3 py-2.5 text-center text-foreground font-bold">{player.goals}</div>
            <div className="px-3 py-2.5 text-center text-foreground font-bold">{player.assists}</div>
            <div className="px-3 py-2.5 flex justify-center">
              <RatingBadge value={player.avgRating} />
            </div>
            {showMorale && (
              <div className="px-3 py-2.5 flex justify-center">
                <MoraleBadge morale={player.morale} iconOnly />
              </div>
            )}
            <div className="px-3 py-2.5 flex justify-center">
              <FitStatusIcon status={player.status} energy={player.energy} injury={player.injury} suspendedMatches={player.suspendedMatches} {...(player.nationalDutyUntil ? { nationalDutyUntil: player.nationalDutyUntil } : {})} />
            </div>
            <div className={`px-3 py-2.5 flex justify-center ${showMorale ? "gap-1.5" : "gap-2"}`}>
              {/* Put him up for sale without leaving the squad (tester report, 8.8.7) */}
              {showMorale && (!session || player.loan) && (
                <UnavailableAction icon="tag" reason={t("dashboard.squadRosterTable.unavailable.loanedIn")} />
              )}
              {showMorale && session && !player.loan && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setSelling(player); }}
                  title={saleOf(player.id) ? t("negotiation.lists.askingShort", { price: formatFee(saleOf(player.id)!.askingPrice ?? player.valueMillions * 1_000_000) }) : t("negotiation.lists.listSale")}
                  aria-label={t("negotiation.lists.listSale")}
                  className={`flex items-center justify-center w-9 h-8 border rounded-lg transition-all cursor-pointer ${
                    saleOf(player.id) ? "bg-chart-4/20 text-chart-4 border-chart-4/50 hover:bg-chart-4 hover:text-background" : "bg-transparent text-muted-foreground border-border hover:text-foreground hover:border-primary"
                  }`}
                >
                  <Icon name="tag" className="w-4 h-4" />
                </button>
              )}
              {showMorale && talkedRest(player.id) && (
                <span
                  title={t("morale.talk.talkedRest", {
                    on: formatGameDate(talkedRest(player.id)!.on, i18n.language),
                    until: formatGameDate(talkedRest(player.id)!.until, i18n.language),
                  })}
                  aria-label={t("morale.talk.talked")}
                  className="relative flex items-center justify-center w-9 h-8 border border-border rounded-lg text-muted-foreground/60 bg-transparent cursor-not-allowed"
                >
                  <Icon name="talk" className="w-4 h-4" />
                  <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 rounded-full bg-chart-2 text-background">
                    <Icon name="check" size={12} />
                  </span>
                </span>
              )}
              {showMorale && !talkedRest(player.id) && (
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setTalkWith(player); }}
                  title={talkOf(player.id) ? `${t("morale.talk.answerRequest")}: ${t(`morale.reason.${talkOf(player.id)!.reason}`, { club: talkOf(player.id)!.clubName ?? "" })}` : t("morale.talk.open")}
                  aria-label={talkOf(player.id) ? t("morale.talk.answerRequest") : t("morale.talk.open")}
                  className={`flex items-center justify-center w-9 h-8 border rounded-lg transition-all cursor-pointer ${
                    talkOf(player.id) ? ATTENTION_BUTTON : "bg-primary/20 text-primary border-primary/40 hover:bg-primary hover:text-primary-foreground"
                  }`}
                >
                  <Icon name="talk" className="w-4 h-4" />
                </button>
              )}
              {/* Release a player without leaving the squad (report 12.18) */}
              {showMorale && !session && player.loan && (
                <UnavailableAction icon="close" reason={t("dashboard.squadRosterTable.unavailable.loanedIn")} />
              )}
              {showMorale && session && player.loan && (
                <ReturnLoanButton compact saveId={session.saveId} playerId={player.id} playerName={player.name} fromClubName={player.loan.fromClubName} windowOpensOn={loanWindowOpensOn} onReturned={() => void refresh({ background: true })} />
              )}
              {showMorale && !session && !player.loan && (
                <UnavailableAction icon="close" reason={t("dashboard.squadRosterTable.unavailable.loanedIn")} />
              )}
              {showMorale && session && !player.loan && (
                <TerminateButton compact saveId={session.saveId} playerId={player.id} playerName={player.name} onDone={() => void refresh({ background: true })} />
              )}
              {player.renewDue ? (
                <button
                  type="button"
                  title={t("dashboard.squadRosterTable.renewDue", { date: player.contractEnd ? formatGameDate(player.contractEnd, i18n.language) : "" })}
                  onClick={(e) => { e.stopPropagation(); setRenewing(player); }}
                  aria-label={t("contracts.renew")}
                  className={`flex items-center justify-center w-9 h-8 border rounded-lg cursor-pointer transition-all ${ATTENTION_BUTTON}`}
                >
                  <Icon name="file-signature" className="w-4 h-4" />
                </button>
              ) : showMorale ? (
                <UnavailableAction icon="file-signature" reason={t(`dashboard.squadRosterTable.unavailable.${player.renewBlock ?? "notDue"}`)} />
              ) : (
              <button
                type="button"
                disabled={!!mySquadId && player.squadId === mySquadId}
                onClick={(e) => {
                  e.stopPropagation();
                  onOffer(player);
                }}
                title={!!mySquadId && player.squadId === mySquadId ? t("dashboard.squadRosterTable.yourPlayer") : t("dashboard.squadRosterTable.makeOffer")}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-bold uppercase font-display tracking-[0.08em] border rounded-lg transition-all ${
                  !!mySquadId && player.squadId === mySquadId
                    ? "bg-muted/30 text-muted-foreground border-border cursor-not-allowed opacity-60"
                    : "bg-primary/20 text-primary border-primary/40 hover:bg-primary hover:text-primary-foreground cursor-pointer"
                }`}
              >
                <Icon name="user-plus" className="w-3 h-3" />
                {t("dashboard.squadRosterTable.offer")}
              </button>
              )}
            </div>
          </div>
        ))}
      </div>
      </div>
      </div>
      <div className="m-0 px-4 py-2.5 border-t border-border text-sm text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>{t("dashboard.squadRosterTable.legend")}</span>
        <StarLegend />
      </div>
      {selling && session && (
        <AskingPriceModal
          saveId={session.saveId}
          playerId={selling.id}
          playerName={selling.name}
          value={selling.valueMillions * 1_000_000}
          {...(saleOf(selling.id)?.askingPrice !== undefined ? { current: saleOf(selling.id)!.askingPrice! } : {})}
          listed={!!saleOf(selling.id)}
          onClose={() => setSelling(null)}
          onSaved={(list) => setSellList(list)}
        />
      )}
      <ContractOfferModal
        mode="renew"
        player={renewing ? {
          id: renewing.id, name: renewing.name, age: renewing.age, squadId: squad.id,
          contractUntil: renewing.contractEnd?.slice(0, 4),
          nationality: renewing.ownNationality || null, clubColors: squad.colors,
        } : null}
        onClose={() => setRenewing(null)}
        onDone={() => void refresh({ background: true })}
        onListForSale={() => { const p = renewing; setRenewing(null); if (p) setSelling(p); }}
      />
      {talkWith && session && (
        <TalkModal
          saveId={session.saveId}
          player={{ id: talkWith.id, name: talkWith.name }}
          reason={talkOf(talkWith.id)?.reason ?? null}
          clubName={talkOf(talkWith.id)?.clubName}
          onClose={() => setTalkWith(null)}
          onDone={(r) => {
            void refresh({ background: true });
            if (r.openRenewal) {
              const target = talkWith;
              setTalkWith(null);
              setRenewing(target);
            }
          }}
        />
      )}
    </div>
  );
}

function RatingBadge({ value }: { value: number }) {
  if (value === 0) {
    return <span className="text-sm text-muted-foreground/40 font-medium">—</span>;
  }
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-black tabular-nums ${ratingTextClass10(value)}`}>
      {value.toFixed(1)}
    </span>
  );
}

function FitStatusIcon({
  status,
  energy,
  injury,
  suspendedMatches,
  nationalDutyUntil,
}: {
  status: "fit" | "injured" | "suspended";
  energy: number;
  injury?: { severity: "light" | "medium" | "severe"; daysLeft: number };
  suspendedMatches?: number;
  nationalDutyUntil?: string;
}) {
  const { t } = useTranslation();
  const state = availabilityOf({ status, energy, ...(nationalDutyUntil ? { nationalDutyUntil } : {}) });
  let title: string;
  if (status === "injured") {
    const severity = injury ? t(`dashboard.squadRosterTable.sev${capitalizeSeverity(injury.severity)}` as never) : "";
    title = injury
      ? injury.daysLeft > 0
        ? t("dashboard.squadRosterTable.injuredDays", { severity, days: injury.daysLeft })
        : t("dashboard.squadRosterTable.injuredToday", { severity })
      : t("dashboard.squadRosterTable.injured");
  } else if (status === "suspended") {
    title = t("dashboard.squadRosterTable.suspendedMatches", { count: suspendedMatches ?? 1 });
  } else if (nationalDutyUntil) {
    title = t("dashboard.squadRosterTable.nationalDuty");
  } else if (state === "rhythm") {
    title = t("dashboard.squadRosterTable.needsRhythm", { fitness: energy });
  } else {
    title = t("dashboard.squadRosterTable.fit");
  }
  return <div role="img" aria-label={title} className={`w-3 h-3 rounded-full ${AVAILABILITY_DOT[state]}`} title={title} />;
}
