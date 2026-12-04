import { useTranslation } from "react-i18next";
import { SHOW_MENTAL } from "@/Domain/mental/mentalConfig";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { capitalizeSeverity } from "@/GameInterface/playerHelpers";
import type { PlayerStatsRecord } from "@/types/playerTypes";
import { attrDisplay } from "@/Domain/attributes";
import { useAttributeText } from "@/GameInterface/attributeText";
import { getMainRole } from "@/Domain/roles";
import { MAIN_ROLE_BADGE_CLASSES, positionLabel } from "@/GameInterface/positionHelpers";
import { StatHoverPopover } from "@/GameInterface/Components/StatHoverPopover";
import { PositionPitch } from "@/GameInterface/Components/PositionPitch";
import { StarBadge } from "@/GameInterface/Components/StarBadge";
import { RebornBadge } from "@/GameInterface/Components/RebornBadge";
import { CreatedStar, isCreatedPlayer } from "@/GameInterface/Components/CreatedStar";
import { LEGEND_NAME_CLASS, LegendLaurel } from "@/GameInterface/Components/LegendLaurel";
import { SuspendedBadge } from "@/GameInterface/Components/SuspendedBadge";
import { LoanBadge } from "@/GameInterface/Components/LoanBadge";
import { SettlingBadge } from "@/GameInterface/Components/SettlingBadge";
import { LoadIndicator } from "@/GameInterface/Components/LoadIndicator";
import { PlayerFace } from "@/GameInterface/Components/PlayerFace";
import { attributeBarClass, attributeTextClass, ratingRingStrokeHex10, ratingTextClass10 } from "@/GameInterface/scoreColors";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { useStarPlayers } from "@/GameInterface/useStarPlayers";
import { valueText } from "@/GameInterface/Scouting/KnowledgeBar";
import { seenAttributeRange } from "@/Domain/scouting/seen";
import { FactCard, type IdentityFact } from "@/GameInterface/Components/FactCard";
import { Flag } from "@/GameInterface/Components/Flag";
import { nationalityFlagCode } from "@/Domain/world/nationalityFlag";
import { formatGameDate } from "@/GameInterface/formatDate";
import { formatEuros, monthlyFromWeekly } from "@/Domain/money";
import { formatBirthDate } from "@/GameInterface/playerIdentity";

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
  wide,
  noise = 0,
  hidden = false,
}: {
  statKey: keyof PlayerStatsRecord;
  value: number;
  wide?: boolean;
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
      {wide ? (
        // The player screen shows the whole name (tester report c5067e34); the narrow dashboard card keeps the short one.
        <span className="text-sm text-muted-foreground shrink-0 w-28 truncate cursor-default">{attr.name}</span>
      ) : (
        <span className="font-black text-muted-foreground uppercase font-display tracking-[0.08em] shrink-0 cursor-default text-sm w-7">
          {STAT_ABBR[statKey]}
        </span>
      )}
      <div className={`flex-1 bg-muted/30 rounded-full overflow-hidden ${wide ? "h-2" : "h-1.5"}`}>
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
  layout = "narrow",
  clubColors,
  nameBadge,
  identityFacts,
}: {
  player: DisplayPlayer;
  layout?: "narrow" | "wide";
  /** Wide layout: an extra badge after the name (the personality summary on the player screen). */
  nameBadge?: React.ReactNode;
  /** Wide layout: extra identity facts; `kind` places height after the foot and birth date after the age (#117). */
  identityFacts?: IdentityFact[];
  /** Jersey colours of the player's club; defaults to the user's club (dashboard card). */
  clubColors?: readonly string[];
}) {
  const { t, i18n } = useTranslation();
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

  if (layout === "wide") {
    const heightFact = identityFacts?.find((f) => f.kind === "height");
    const birthFact = identityFacts?.find((f) => f.kind === "birthDate");
    const otherFacts = identityFacts?.filter((f) => !f.kind) ?? [];
    const monthly = player.wageRange
      ? `${formatEuros(monthlyFromWeekly(player.wageRange[0]))}–${formatEuros(monthlyFromWeekly(player.wageRange[1]))}`
      : formatEuros(monthlyFromWeekly(player.wage));
    const contractEnd = player.contractEnd ? formatBirthDate(player.contractEnd, i18n.language) : null;
    const tileLabel = "text-[13px] text-muted-foreground uppercase tracking-[0.08em] mb-1 m-0 font-display font-bold";
    const tileValue = "text-lg md:text-xl font-black font-display m-0 tabular-nums";
    return (
      <div className="card-arcade rounded-md overflow-hidden">
        {/* Hero — uses horizontal space */}
        <div
          className="relative px-6 py-8 md:px-10 md:py-10 flex flex-col sm:flex-row items-center gap-6 md:gap-10 rounded-t-md overflow-hidden"
        >
          <PlayerFace
            playerId={player.id}
            nationality={player.nationality}
            clubColors={jerseyColors}
            size={96}
            fallback={player.name.charAt(0)}
          />

          <div className="flex-1 min-w-0 text-center sm:text-left">
            <h2 className="font-display font-black uppercase text-xl leading-none m-0 inline-flex items-center gap-2">
              <span className={player.reborn ? LEGEND_NAME_CLASS : undefined}>{player.name}</span>
              {player.reborn && <LegendLaurel size={28} />}
              {isCreatedPlayer(player.id) && <CreatedStar />}
              {starKind && <StarBadge kind={starKind} className="mt-0.5" />}
              {player.reborn && <RebornBadge className="mt-0.5" />}
              {player.loan && <LoanBadge from={player.loan.fromClubName} until={player.loan.until} className="mt-0.5" />}
              {player.settling && <SettlingBadge games={player.settling.games} need={player.settling.need} className="mt-0.5" />}
              {nameBadge}
            </h2>
            <p className="text-sm text-muted-foreground mt-1 m-0">{player.club}</p>
            {player.naturalizationUntil && (
              <p className="text-sm text-muted-foreground mt-1 m-0">
                {t("naturalization.inProgress", { date: formatGameDate(player.naturalizationUntil, i18n.language) })}
              </p>
            )}
            <div className="flex flex-wrap items-stretch justify-center sm:justify-start gap-2 mt-3">
              {player.ownNationality && (
                <FactCard
                  label={t("playerScreen.facts.nationality")}
                  title={player.secondNationality ? `${player.ownNationality} · ${player.secondNationality}` : player.ownNationality}
                >
                  {nationalityFlagCode(player.ownNationality) && <Flag code={nationalityFlagCode(player.ownNationality)!} />}
                  {player.secondNationality && nationalityFlagCode(player.secondNationality) && <Flag code={nationalityFlagCode(player.secondNationality)!} />}
                  <span className="truncate max-w-[160px]">{player.ownNationality}</span>
                </FactCard>
              )}
              <FactCard label={t("playerScreen.facts.position")} tone={posColor}>
                {positionLabel(t, player.natural, player.pos)}
              </FactCard>
              <FactCard label={t("playerScreen.facts.foot")}>
                {player.preferredFoot === "right" ? t("dashboard.playerCard.rightFoot") : t("dashboard.playerCard.leftFoot")}
              </FactCard>
              {heightFact && <FactCard label={heightFact.label}>{heightFact.value}</FactCard>}
              <FactCard label={t("playerScreen.facts.age")}>{player.age}</FactCard>
              {birthFact && <FactCard label={birthFact.label}>{birthFact.value}</FactCard>}
              {otherFacts.map((f) => (
                <FactCard key={f.label} label={f.label}>{f.value}</FactCard>
              ))}
            </div>
            {player.injury && (
              <p className="text-sm font-bold text-destructive mt-2 m-0">
                {t(`dashboard.playerCard.sev${capitalizeSeverity(player.injury.severity)}` as never)}{" · "}
                {player.injury.daysLeft > 0
                  ? t("dashboard.playerCard.injuredDays", { days: player.injury.daysLeft })
                  : t("dashboard.playerCard.injuredToday")}
              </p>
            )}
            {player.status === "suspended" && <SuspendedBadge matches={player.suspendedMatches} className="mt-2" />}
          </div>

          <div className="flex flex-col items-center gap-1" title={t("hints.ovr")}>
            <AvgRing value={player.avg} size="lg" />
            {player.avgRange && (
              <span className="text-sm text-muted-foreground tabular-nums" title={t("scouting.rangeTitle")}>
                {Math.round(player.avgRange[0] * 10)}–{Math.round(player.avgRange[1] * 10)}
              </span>
            )}
          </div>
        </div>

        {/* Two columns: story | stats grid */}
        <div className="grid lg:grid-cols-2 border-t border-border/50">
          <div className="p-6 md:p-8 space-y-6 border-b lg:border-b-0 lg:border-r border-border/50">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="card-arcade rounded-md p-4 text-center border border-border/50">
                <p className={tileLabel} title={t("hints.value")}>{t("dashboard.playerCard.marketValue")}</p>
                <p className={`${tileValue} ${ratingTextClass10(player.avg)}`}>{valueText(player.value, player.valueRange)}</p>
              </div>
              <div className="card-arcade rounded-md p-4 text-center border border-border/50">
                <p className={tileLabel} title={t("hints.monthlySalary")}>{t("dashboard.playerCard.monthlySalary")}</p>
                <p className={`${tileValue} text-foreground`}>{monthly}</p>
              </div>
              <div className="card-arcade rounded-md p-4 text-center border border-border/50">
                <p className={tileLabel} title={t("hints.contractEnd")}>{t("dashboard.playerCard.contractEnd")}</p>
                <p className={`${tileValue} text-foreground`}>{contractEnd ?? "—"}</p>
              </div>
              <div className="card-arcade rounded-md p-4 text-center border border-border/50">
                <p className={`${tileLabel} inline-flex items-center gap-1 justify-center w-full`} title={t("hints.fitness")}>
                  {t("dashboard.playerCard.energy")}
                  <LoadIndicator load={player.load} size={16} />
                </p>
                <p className={`${tileValue} text-foreground`}>{player.energy}%</p>
              </div>
            </div>
            {player.aptitudes && <PositionPitch aptitudes={player.aptitudes} />}
          </div>

          <div className="p-6 md:p-8">
            <p className="text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] mb-4 font-display">{t("dashboard.playerCard.attributes")}</p>
            <div className="grid sm:grid-cols-2 gap-x-8 gap-y-6">
              {statGroups.map((group) => (
                <div key={group.label}>
                  <p className="text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] mb-2 font-display">
                    {group.label}
                  </p>
                  <div className="space-y-2">
                    {group.keys.map((key) => (
                      <StatBar key={key} statKey={key} value={player.stats[key]} wide noise={player.statNoise} hidden={player.hiddenAttrs} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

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
