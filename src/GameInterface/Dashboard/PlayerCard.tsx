import { useTranslation } from "react-i18next";
import { SHOW_MENTAL } from "@/Domain/mental/mentalConfig";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import type { PlayerStatsRecord } from "@/types/playerTypes";
import { attrDisplay } from "@/Domain/attributes";
import { useAttributeText } from "@/GameInterface/attributeText";
import { getMainRole } from "@/Domain/roles";
import { MAIN_ROLE_BADGE_CLASSES, positionLabel } from "@/GameInterface/positionHelpers";
import { StatHoverPopover } from "@/GameInterface/Components/StatHoverPopover";
import { StarBadge } from "@/GameInterface/Components/StarBadge";
import { RebornBadge } from "@/GameInterface/Components/RebornBadge";
import { LEGEND_NAME_CLASS, LegendLaurel } from "@/GameInterface/Components/LegendLaurel";
import { LoadIndicator } from "@/GameInterface/Components/LoadIndicator";
import { PlayerFace } from "@/GameInterface/Components/PlayerFace";
import { attributeBarClass, attributeTextClass, ratingRingStrokeHex10, ratingTextClass10 } from "@/GameInterface/scoreColors";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { useStarPlayers } from "@/GameInterface/useStarPlayers";
import { seenAttributeRange } from "@/Domain/scouting/seen";

const STAT_ABBR: Partial<Record<keyof PlayerStatsRecord, string>> = {
  finishing:    "FIN",
  strength:     "STR",
  dribbling:    "DRB",
  speed:        "SPD",
  acceleration: "ACC",
  stamina:      "STA",
  passing:      "PAS",
  vision:       "VIS",
  pressing:     "PRS",
  tackling:     "TAC",
  reflex:       "REF",
  jump:         "JMP",
  decisions:    "DEC",
  composure:    "COM",
  flair:        "FLA",
  anticipation: "ANT",
};

function StatBar({
  statKey,
  value,
  noise = 0,
  hidden = false,
}: {
  statKey: keyof PlayerStatsRecord;
  value: number;
  /** Scouting uncertainty (`scouting.md`): ± points, shown as a range from 0.5. */
  noise?: number;
  /** Knowledge too low: the attribute is unknown ("?"). */
  hidden?: boolean;
}) {
  const display = attrDisplay(value);
  const pct = hidden ? 0 : display;
  const color = attributeBarClass(display);
  const range = seenAttributeRange(value, noise);
  const shown = hidden ? "?" : range ? `${attrDisplay(range[0])}–${attrDisplay(range[1])}` : `${display}`;
  const attr = useAttributeText()(statKey);
  return (
    <div className="relative flex items-center gap-2 group/stat">
      <span className="font-black text-muted-foreground uppercase font-display tracking-[0.08em] shrink-0 cursor-default text-sm w-7">
        {STAT_ABBR[statKey]}
      </span>
      <div className={`flex-1 bg-muted/30 rounded-full overflow-hidden h-1.5`}>
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`font-black text-right text-sm tabular-nums ${hidden ? "w-6 text-muted-foreground" : range ? "w-14" : "w-6"} ${hidden ? "" : attributeTextClass(display)}`}>{shown}</span>

      <StatHoverPopover label={attr.name} description={attr.description} />
    </div>
  );
}

export function AvgRing({ value, size = "sm" }: { value: number; size?: "sm" | "lg" }) {
  const dim = size === "lg" ? 96 : 56;
  const r = size === "lg" ? 40 : 22;
  const cx = dim / 2;
  const cy = dim / 2;
  const circ = 2 * Math.PI * r;
  const fill = (value / 10) * circ;
  const color = ratingRingStrokeHex10(value);
  const fs = size === "lg" ? 22 : 13;
  const ty = size === "lg" ? cy + 8 : cy + 5;
  return (
    <svg width={dim} height={dim} className="shrink-0">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={size === "lg" ? 5 : 4} />
      <circle
        cx={cx} cy={cy} r={r} fill="none"
        stroke={color} strokeWidth={size === "lg" ? 5 : 4}
        strokeDasharray={`${fill} ${circ - fill}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
      />
      <text x={cx} y={ty} textAnchor="middle" fontSize={fs} fontWeight="900" fill={color}>
        {Math.round(value * 10)}
      </text>
    </svg>
  );
}

export function PlayerCard({
  player,
  clubColors,
}: {
  player: DisplayPlayer;
  /** Jersey colours of the player's club; defaults to the user's club (dashboard card). */
  clubColors?: readonly string[];
}) {
  const { t } = useTranslation();
  const { session, currentDate, squad } = useGameSave();
  const jerseyColors = clubColors ?? squad?.colors;
  const starIds = useStarPlayers(session?.saveId, currentDate);
  const starKind = starIds.get(player.id);
  const mainRole = getMainRole(player.pos);
  const posColor = MAIN_ROLE_BADGE_CLASSES[mainRole] ?? "bg-muted/20 text-muted-foreground border-border";

  const STAT_GROUPS: { label: string; keys: (keyof PlayerStatsRecord)[] }[] = [
    { label: t("dashboard.playerCard.attack"),  keys: ["finishing", "strength", "dribbling"] },
    { label: t("dashboard.playerCard.speed"),   keys: ["speed", "acceleration", "stamina"] },
    { label: t("dashboard.playerCard.passing"), keys: ["passing", "vision"] },
    { label: t("dashboard.playerCard.defense"), keys: ["pressing", "tackling"] },
  ];

  const GK_STAT_GROUPS: { label: string; keys: (keyof PlayerStatsRecord)[] }[] = [
    { label: t("dashboard.playerCard.goalkeeping"), keys: ["reflex", "jump", "passing"] },
  ];

  // Mental block (`.claude/rules/game/mental.md`): only with `SHOW_MENTAL`, until the engine reads it.
  const MENTAL_GROUP = { label: t("dashboard.playerCard.mental"), keys: ["decisions", "composure", "flair", "anticipation"] as (keyof PlayerStatsRecord)[] };
  const statGroups = [...(mainRole === "GK" ? GK_STAT_GROUPS : STAT_GROUPS), ...(SHOW_MENTAL ? [MENTAL_GROUP] : [])];

  return (
    <div className="card-arcade rounded-md">
      {/* Header */}
      <div
        className="relative p-4 flex items-center gap-3 rounded-t-md overflow-hidden"
      >
        {/* Avatar */}
        <PlayerFace
          playerId={player.id}
          nationality={player.nationality}
          clubColors={jerseyColors}
          size={64}
          fallback={player.name.charAt(0)}
        />

        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-foreground truncate leading-tight flex items-center gap-1.5">
            <span className={`truncate ${player.reborn ? LEGEND_NAME_CLASS : ""}`}>{player.name}</span>
            {player.reborn && <LegendLaurel size={20} />}
            {starKind && <StarBadge kind={starKind} />}
            {player.reborn && <RebornBadge />}
          </p>
          <p className="text-sm text-muted-foreground truncate">{player.club}</p>
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`text-sm font-bold px-2 py-0.5 rounded border ${posColor}`}>
              {positionLabel(t, player.natural, player.pos)}
            </span>
            <span className="text-sm text-muted-foreground">
              {player.preferredFoot === "right" ? t("dashboard.playerCard.rightFoot") : t("dashboard.playerCard.leftFoot")} · {t("common.ageYears", { age: player.age })}
            </span>
          </div>
          {player.injury && (
            <p className="text-sm font-bold text-destructive mt-1 m-0">
              {player.injury.daysLeft > 0
                ? t("dashboard.playerCard.injuredDays", { days: player.injury.daysLeft })
                : t("dashboard.playerCard.injuredToday")}
            </p>
          )}
        </div>

        <AvgRing value={player.avg} />

      </div>

      {/* Stats */}
      <div className="px-4 pb-3 space-y-3 border-t border-border/50 pt-3">
        {statGroups.map(group => (
          <div key={group.label}>
            <p className="text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] mb-1.5 font-display">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.keys.map(key => (
                <StatBar
                  key={key}
                  statKey={key}
                  value={player.stats[key]}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Footer: value / salary / energy */}
      <div className="px-4 pb-4 border-t border-border/50 pt-3 grid grid-cols-3 gap-2">
        <div className="text-center">
          <p className="text-[13px] text-muted-foreground uppercase tracking-[0.08em] mb-0.5 font-display font-bold">{t("dashboard.playerCard.value")}</p>
          <p className={`text-sm font-black font-display ${ratingTextClass10(player.avg)}`}>{player.value}</p>
        </div>
        <div className="text-center">
          <p className="text-[13px] text-muted-foreground uppercase tracking-[0.08em] mb-0.5 font-display font-bold">{t("dashboard.playerCard.salary")}</p>
          <p className="text-sm font-black text-foreground font-display">{player.salary}</p>
        </div>
        <div className="text-center">
          <p className="text-[13px] text-muted-foreground uppercase tracking-[0.08em] mb-0.5 inline-flex items-center gap-1 justify-center w-full font-display font-bold">
            {t("dashboard.playerCard.energy")}
            <LoadIndicator load={player.load} size={16} />
          </p>
          <p className="text-sm font-black text-foreground font-display">{player.energy}%</p>
        </div>
      </div>
    </div>
  );
}
