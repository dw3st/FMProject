import { useTranslation } from "react-i18next";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { comparePlayers } from "@/Domain/squad/comparePlayers";
import { PlayerFace } from "@/GameInterface/Components/PlayerFace";
import { AvgBadge } from "@/GameInterface/Components/AvgBadge";
import { attributeTextClass } from "@/GameInterface/scoreColors";
import { positionLabel, positionLabelColor } from "@/GameInterface/positionHelpers";

export const COMPARE_CARD_WIDTH = 420;

function Head({ player }: { player: DisplayPlayer }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 min-w-0">
      <PlayerFace playerId={player.id} nationality={player.ownNationality} size={40} fallback={player.name.slice(0, 1)} />
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="font-semibold text-foreground truncate">{player.name}</span>
        <span className="text-sm text-muted-foreground truncate">
          <span className={`font-bold ${positionLabelColor(player.natural, player.pos)}`}>{positionLabel(t, player.natural, player.pos)}</span>
          {" · "}{t("scout.hover.age", { age: player.age })}
        </span>
      </div>
      <div className="ml-auto shrink-0"><AvgBadge value={player.avg} range={player.avgRange} /></div>
    </div>
  );
}

/**
 * Squad screen: the pinned player against the one under the pointer, attribute by attribute (user request, 12.57).
 * The last column is the pinned player's value minus the other's, green where the pinned one is better.
 */
export function SquadCompareCard({ pinned, other, x, y }: { pinned: DisplayPlayer; other: DisplayPlayer; x: number; y: number }) {
  const { t } = useTranslation();
  const groups = comparePlayers(pinned, other);
  const cell = (v: number | null) => (v === null ? "?" : String(v));
  return (
    <div
      role="tooltip"
      style={{ left: x, top: y, width: COMPARE_CARD_WIDTH }}
      className="fixed z-50 pointer-events-none rounded-md border border-border bg-card shadow-2xl p-4 flex flex-col gap-3"
    >
      <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">{t("squadCompare.title")}</span>
      <div className="grid grid-cols-2 gap-3">
        <Head player={pinned} />
        <Head player={other} />
      </div>
      {groups.map((g) => (
        <div key={g.id} className="flex flex-col gap-0.5">
          <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">
            {t(`scout.attributeFilters.groups.${g.id}`)}
          </span>
          {g.rows.map((r) => (
            <div key={r.id} className="grid grid-cols-[1fr_3rem_3rem_3rem] items-center gap-2 text-sm tabular-nums">
              <span className="text-muted-foreground truncate">{t(`attributeNames.${r.id}`)}</span>
              <span className={`font-bold text-right ${r.a === null ? "text-muted-foreground" : attributeTextClass(r.a)}`}>{cell(r.a)}</span>
              <span className={`font-bold text-right ${r.b === null ? "text-muted-foreground" : attributeTextClass(r.b)}`}>{cell(r.b)}</span>
              <span className={`font-bold text-right ${r.diff === null || r.diff === 0 ? "text-muted-foreground" : r.diff > 0 ? "text-star-green" : "text-destructive"}`}>
                {r.diff === null ? "" : r.diff > 0 ? `+${r.diff}` : r.diff === 0 ? "0" : String(r.diff)}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
