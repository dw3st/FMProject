import { useEffect, useRef, useState } from "react";
import { AvailabilityChips } from "@/GameInterface/Scout/AvailabilityChips";
import { useTranslation } from "react-i18next";
import { HOVER_CARD_WIDTH, ScoutHoverCard } from "@/GameInterface/Scout/ScoutHoverCard";
import { Icon } from "@/GameInterface/Icons";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import type { StatusLevel } from "@/Domain/Player";
import { positionLabel, positionLabelColor } from "@/GameInterface/positionHelpers";
import { AvgBadge } from "@/GameInterface/Components/AvgBadge";
import { StarBadge } from "@/GameInterface/Components/StarBadge";
import { ratingTextClass10 } from "@/GameInterface/scoreColors";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { useStarPlayers } from "@/GameInterface/useStarPlayers";
import { KnowledgeBar, valueText } from "@/GameInterface/Scouting/KnowledgeBar";
import { ShortlistStar } from "@/GameInterface/Scouting/ShortlistStar";
import { Flag } from "@/GameInterface/Components/Flag";
import { ClubLogo, squadLogoUrl } from "@/GameInterface/Components/ClubLogo";
import { nationalityFlagCode } from "@/Domain/world/nationalityFlag";
import { InterestBadge } from "@/GameInterface/Scout/InterestBadge";
import { formatFee } from "@/Domain/money";

/**
 * Columns (labels: `scout.table.columns.<key>`). #154: the old Train/Moral badges were dropped: the training
 * counter saturates and AI clubs have no morale, so they showed the same badge for everyone.
 */
const columns: { key: string; width: string; sortable?: false }[] = [
  { key: "pos", width: "4rem" },
  { key: "name", width: "minmax(11rem,1fr)" },
  { key: "age", width: "4.5rem" },
  { key: "club", width: "11rem" },
  { key: "interest", width: "10rem", sortable: false },
  { key: "avg", width: "6.5rem" },
  { key: "knowledge", width: "8.5rem" },
  { key: "phase", width: "5.5rem" },
  { key: "salary", width: "7rem" },
  { key: "valueMillions", width: "6rem" },
];
// One grid template shared by the header and every row keeps labels over their values.
const GRID_COLUMNS = [...columns.map((c) => c.width), "5rem"].join(" ");

interface Props {
  /** Current page of already filtered + sorted rows (server-side scout search). */
  rows: DisplayPlayer[];
  total: number;
  /** 0-based page index. */
  page: number;
  pageSize: number;
  sortKey: string;
  sortDir: "asc" | "desc";
  onSort: (key: string) => void;
  onPageChange: (page: number) => void;
  loading: boolean;
  filtering?: boolean;
  mySquadId?: string;
  onOffer?: (player: DisplayPlayer) => void;
  /** A free agent has no player page: his name opens a quick view of what the scouts know (tester report). */
  onView?: (player: DisplayPlayer) => void;
  /**
   * Transfer window closed (Etapa 25): the reason a fee offer cannot be made, or null. A free agent
   * or a player whose contract is about to end (pre-contract) stays clickable.
   */
  offerBlocked?: (player: DisplayPlayer) => string | null;
  /** Sell-listed ids among `rows`. */
  sellListedIds?: Set<string>;
  /** True when the last search request failed (server error, network error, non-OK response). */
  error?: boolean;
  /** Called when the user clicks the retry button in the error state. */
  onRetry?: () => void;
  /** Shortlisted ids among `rows` (`scouting.md`) and the star toggle. */
  shortlistIds?: Set<string>;
  onShortlistChange?: (playerId: string, on: boolean) => void;
}

export function ScoutTable({
  rows, total, page, pageSize, sortKey, sortDir, onSort, onPageChange,
  loading, filtering, mySquadId, onOffer, onView, offerBlocked, sellListedIds = new Set(), error, onRetry,
  shortlistIds, onShortlistChange,
}: Props) {
  const { t } = useTranslation();
  // Floating card on the player's name (tester report): shown after a short pause, beside the pointer, inside the window.
  const [hover, setHover] = useState<{ player: DisplayPlayer; x: number; y: number } | null>(null);
  const hoverTimer = useRef<number | null>(null);
  const clearHover = () => { if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current); hoverTimer.current = null; setHover(null); };
  useEffect(() => () => { if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current); }, []);
  const hoverProps = (player: DisplayPlayer) => ({
    onMouseEnter: (e: React.MouseEvent) => {
      const { clientX, clientY } = e;
      if (hoverTimer.current !== null) window.clearTimeout(hoverTimer.current);
      hoverTimer.current = window.setTimeout(() => {
        const x = clientX + 18 + HOVER_CARD_WIDTH > window.innerWidth ? Math.max(8, clientX - 18 - HOVER_CARD_WIDTH) : clientX + 18;
        const y = Math.max(64, Math.min(clientY - 40, window.innerHeight - 520));
        setHover({ player, x, y });
      }, 280);
    },
    onMouseLeave: clearHover,
  });
  const { session, currentDate } = useGameSave();
  const starIds = useStarPlayers(session?.saveId, currentDate);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  if (loading) {
    return (
      <div className="flex-1 card-arcade rounded-md flex items-center justify-center p-12">
        <p className="text-muted-foreground text-sm m-0">{t("scout.table.loadingPlayers")}</p>
      </div>
    );
  }

  const showUpdating = filtering && rows.length > 0;

  return (
    <div className="flex-1 card-arcade rounded-md overflow-hidden flex flex-col">
      <div className="px-4 py-3 bg-muted/20 border-b border-border flex items-center justify-between">
        <span className="text-[13px] text-muted-foreground font-bold uppercase tracking-[0.08em] font-display">
          {t("scout.table.foundPlayers", { count: total })}
        </span>
        {showUpdating && (
          <span
            className="flex items-center gap-1.5 text-[13px] text-muted-foreground font-bold uppercase tracking-[0.08em] font-display"
            title={t("scout.table.applyingFilters")}
          >
            <span className="w-3 h-3 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            {t("scout.table.applyingFilters")}
          </span>
        )}
      </div>

      <div style={{ gridTemplateColumns: GRID_COLUMNS }} className="grid items-center bg-muted/30 border-b border-border text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display overflow-y-hidden [scrollbar-gutter:stable]">
        {columns.map((col) => col.sortable === false ? (
          <div key={col.key} className="px-3 py-3 text-left" title={scoutHint(col.key, t)}>{t(`scout.table.${col.key}`)}</div>
        ) : (
          <button
            key={col.key}
            onClick={() => onSort(col.key)}
            title={scoutHint(col.key, t)}
            className={`px-3 py-3 text-left hover:text-primary transition-colors flex items-center gap-1 cursor-pointer bg-transparent border-0 uppercase font-display font-bold tracking-[0.08em] text-[13px] ${sortKey === col.key ? "text-primary" : "text-muted-foreground"}`}
          >
            {col.key === "knowledge" ? t("scouting.knowledge") : t(`scout.table.columns.${col.key}`)}
            {sortKey === col.key &&
              (sortDir === "asc" ? (
                <Icon name="chevron-up" className="w-3 h-3 text-primary" />
              ) : (
                <Icon name="chevron-down" className="w-3 h-3 text-primary" />
              ))}
          </button>
        ))}
        <div className="px-3 py-3 text-center">{t("scout.table.action")}</div>
      </div>

      {/* Header and body reserve the same scrollbar gutter, so the columns line up when the body scrolls. */}
      <div className={`flex-1 overflow-y-auto [scrollbar-gutter:stable] transition-opacity ${showUpdating ? "opacity-50 pointer-events-none" : ""}`}>
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 gap-3 text-muted-foreground text-sm font-medium">
            {error ? (
              <>
                <span>{t("scout.table.loadError")}</span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.08em] border rounded-lg transition-all bg-muted/20 text-muted-foreground border-border hover:text-primary hover:border-primary/40 cursor-pointer font-display"
                >
                  {t("scout.table.retry")}
                </button>
              </>
            ) : (
              !filtering && t("scout.table.noPlayersFound")
            )}
          </div>
        ) : (
          rows.map((player, index) => (
            <div
              key={player.id}
              style={{ gridTemplateColumns: GRID_COLUMNS }}
              className={`grid items-center text-sm tabular-nums border-b border-border/30 transition-all ${
                index % 2 === 0
                  ? "bg-transparent hover:bg-muted/20"
                  : "bg-muted/5 hover:bg-muted/20"
              }`}
            >
              {/** Disable offer for your own squad */ }
              {/** (we still show your players in the scout DB) */ }
              <div className={`px-3 py-2.5 font-black ${positionLabelColor(player.natural, player.pos)}`}>
                {positionLabel(t, player.natural, player.pos)}
              </div>
              <div className="px-3 py-2.5 min-w-0 font-semibold truncate flex items-center gap-1.5">
                {shortlistIds && session && player.squadId !== mySquadId && (
                  <ShortlistStar
                    saveId={session.saveId}
                    playerId={player.id}
                    squadId={player.squadId}
                    on={shortlistIds.has(player.id)}
                    onChange={(on) => onShortlistChange?.(player.id, on)}
                  />
                )}
                {nationalityFlagCode(player.ownNationality) && (
                  <span title={player.ownNationality} className="shrink-0 inline-flex">
                    <Flag code={nationalityFlagCode(player.ownNationality)!} />
                  </span>
                )}
                {player.secondNationality && nationalityFlagCode(player.secondNationality) && (
                  <span title={player.secondNationality} className="shrink-0 inline-flex">
                    <Flag code={nationalityFlagCode(player.secondNationality)!} />
                  </span>
                )}
                {player.leagueSlug && player.clubSlug ? (
                  <a
                    href={`/player/${encodeURIComponent(player.leagueSlug)}/${encodeURIComponent(player.clubSlug)}/${encodeURIComponent(player.id)}`}
                    className="text-foreground hover:text-primary hover:underline no-underline truncate shrink-0 max-w-[11rem]"
                    {...hoverProps(player)}
                  >
                    {player.name}
                  </a>
                ) : onView ? (
                  <button
                    type="button"
                    onClick={() => onView(player)}
                    {...hoverProps(player)}
                    className="shrink-0 max-w-[11rem] truncate text-left text-foreground hover:text-primary hover:underline bg-transparent border-0 p-0 cursor-pointer font-[inherit]"
                  >
                    {player.name}
                  </button>
                ) : (
                  <span className="text-foreground truncate shrink-0 max-w-[11rem]">{player.name}</span>
                )}
                {starIds.get(player.id) && <StarBadge kind={starIds.get(player.id)} />}
                {player.squadId !== mySquadId && (
                  <AvailabilityChips
                    inline
                    value={{
                      ...(player.free ? { free: true as const } : {}),
                      ...(player.disputed ? { disputed: true as const } : {}),
                      ...(sellListedIds.has(player.id) ? { sale: true as const } : {}),
                      ...(player.loanable ? { loan: true as const } : {}),
                      ...(player.preContract ? { preContract: true as const } : {}),
                    }}
                  />
                )}
              </div>
              <div className="px-3 py-2.5 text-muted-foreground font-medium">{player.age}</div>
              <div className="px-3 py-2.5 min-w-0 font-medium flex items-center gap-2">
                {player.squadId && (
                  <ClubLogo logoUrl={squadLogoUrl(player.squadId)} className="w-8 h-8" imgClassName="w-full h-full object-contain" />
                )}
                <span className="truncate min-w-0">
                {player.leagueSlug && player.clubSlug ? (
                  <a
                    href={`/squad/${encodeURIComponent(player.leagueSlug)}/${encodeURIComponent(player.clubSlug)}`}
                    className="text-foreground hover:text-primary hover:underline no-underline"
                  >
                    {player.club}
                  </a>
                ) : (
                  <span className="text-muted-foreground">{player.club || t("scout.table.noClub")}</span>
                )}
                </span>
              </div>
              <div className="px-3 py-2.5">
                {player.interest ? <InterestBadge interest={player.interest} /> : <span className="text-sm text-muted-foreground">—</span>}
              </div>
              <div className="px-3 py-2.5">
                <AvgBadge value={player.avg} range={player.avgRange} />
              </div>
              <div className="px-3 py-2.5">
                {player.knowledge !== undefined ? <KnowledgeBar value={player.knowledge} /> : <span className="text-sm text-muted-foreground">—</span>}
              </div>
              <div className="px-3 py-2.5" title={t("scout.formHint")}>
                <StatusBadge level={player.phase} label={t(`scout.form.${player.phase}`)} />
              </div>
              <div className="px-3 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground font-medium">
                {player.salary}
              </div>
              <div className={`px-3 py-2.5 font-bold tabular-nums ${ratingTextClass10(player.avg)}`}>
                {valueText(player.value, player.valueRange)}
                {player.askingPrice !== undefined && (
                  <span className="block text-sm font-semibold text-primary whitespace-nowrap" title={t("scout.table.askingHint")}>
                    {t("scout.table.asking", { price: formatFee(player.askingPrice) })}
                  </span>
                )}
              </div>
              <div className="px-3 py-2.5 flex justify-center">
                <button
                  type="button"
                  disabled={(!!mySquadId && player.squadId === mySquadId) || (!player.free && !!offerBlocked?.(player))}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOffer?.(player);
                  }}
                  title={!!mySquadId && player.squadId === mySquadId ? t("scout.table.yourPlayer") : player.free ? t("scout.table.signFree") : (offerBlocked?.(player) ?? t("scout.table.makeAnOffer"))}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-bold uppercase font-display tracking-[0.08em] border rounded-lg transition-all ${
                    (!!mySquadId && player.squadId === mySquadId) || (!player.free && !!offerBlocked?.(player))
                      ? "bg-muted/30 text-muted-foreground border-border cursor-not-allowed opacity-60"
                      : "bg-primary/20 text-primary border-primary/40 hover:bg-primary hover:text-primary-foreground cursor-pointer"
                  }`}
                >
                  <Icon name="user-plus" className="w-3 h-3" />
                  {player.free ? t("scout.table.sign") : t("scout.table.offer")}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="px-4 py-2.5 bg-muted/20 border-t border-border flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
          className="flex items-center gap-1 px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.08em] border rounded-lg transition-all bg-muted/20 text-muted-foreground border-border enabled:hover:text-primary enabled:hover:border-primary/40 enabled:cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-display"
        >
          <Icon name="chevron-left" size={12} />
          {t("scout.table.previousPage")}
        </button>
        <span className="text-sm text-muted-foreground font-semibold">
          {t("scout.table.pageOf", { page: page + 1, pages: pageCount })}
        </span>
        <button
          type="button"
          disabled={page + 1 >= pageCount}
          onClick={() => onPageChange(page + 1)}
          className="flex items-center gap-1 px-3 py-1.5 text-[13px] font-bold uppercase tracking-[0.08em] border rounded-lg transition-all bg-muted/20 text-muted-foreground border-border enabled:hover:text-primary enabled:hover:border-primary/40 enabled:cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-display"
        >
          {t("scout.table.nextPage")}
          <Icon name="chevron-right" size={12} />
        </button>
      </div>
      {hover && <ScoutHoverCard player={hover.player} x={hover.x} y={hover.y} />}
    </div>
  );
}

const statusColors: Record<StatusLevel, string> = {
  1: "bg-destructive/20 text-destructive border-destructive/40",
  2: "bg-chart-4/20 text-chart-4 border-chart-4/40",
  3: "bg-chart-4/20 text-chart-4 border-chart-4/40",
  4: "bg-chart-3/20 text-chart-3 border-chart-3/40",
  5: "bg-primary/20 text-primary border-primary/40",
};

const SCOUT_HINTS: Record<string, string> = {
  age: "age", club: "club", interest: "interest", avg: "ovrRange", knowledge: "knowledge", phase: "phase",
  salary: "salary", valueMillions: "value",
};
function scoutHint(key: string, t: (k: string) => string): string | undefined {
  return SCOUT_HINTS[key] ? t(`hints.${SCOUT_HINTS[key]}`) : undefined;
}

function StatusBadge({ level, label }: { level: StatusLevel; label: string }) {
  return (
    <span className={`inline-flex items-center justify-center w-full px-2 py-0.5 rounded text-sm border ${statusColors[level]}`}>
      {label}
    </span>
  );
}

