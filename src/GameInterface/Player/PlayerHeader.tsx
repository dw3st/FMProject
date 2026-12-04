import { useTranslation } from "react-i18next";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { capitalizeSeverity } from "@/GameInterface/playerHelpers";
import { getMainRole } from "@/Domain/roles";
import { MAIN_ROLE_BADGE_CLASSES, positionLabel } from "@/GameInterface/positionHelpers";
import { StarBadge } from "@/GameInterface/Components/StarBadge";
import { RebornBadge } from "@/GameInterface/Components/RebornBadge";
import { CreatedStar, isCreatedPlayer } from "@/GameInterface/Components/CreatedStar";
import { LEGEND_NAME_CLASS, LegendLaurel } from "@/GameInterface/Components/LegendLaurel";
import { SuspendedBadge } from "@/GameInterface/Components/SuspendedBadge";
import { LoanBadge } from "@/GameInterface/Components/LoanBadge";
import { SettlingBadge } from "@/GameInterface/Components/SettlingBadge";
import { LoadIndicator } from "@/GameInterface/Components/LoadIndicator";
import { PlayerFace } from "@/GameInterface/Components/PlayerFace";
import { ratingTextClass10 } from "@/GameInterface/scoreColors";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { useStarPlayers } from "@/GameInterface/useStarPlayers";
import { valueText } from "@/GameInterface/Scouting/KnowledgeBar";
import { FactCard, type IdentityFact } from "@/GameInterface/Components/FactCard";
import { Flag } from "@/GameInterface/Components/Flag";
import { nationalityFlagCode } from "@/Domain/world/nationalityFlag";
import { nationalityDisplayName } from "@/Domain/world/labels";
import { formatGameDate } from "@/GameInterface/formatDate";
import { formatEuros, monthlyFromWeekly } from "@/Domain/money";
import { formatBirthDate } from "@/GameInterface/playerIdentity";
import { AvgRing } from "@/GameInterface/Dashboard/PlayerCard";

const TILE_LABEL = "text-[13px] text-muted-foreground uppercase tracking-[0.08em] mb-1 m-0 font-display font-bold";
const TILE_VALUE = "text-lg font-black font-display m-0 tabular-nums";

/**
 * Top strip of the player profile (spec 2026-12-04): face, name with its badges, club, identity facts,
 * injury / suspension, the four numbers (value, monthly wage, contract end, fitness) and the OVR ring.
 */
export function PlayerHeader({ player, clubColors, clubHref, nameBadge, identityFacts }: {
  player: DisplayPlayer;
  /** Jersey colours of the player's club; defaults to the user's club. */
  clubColors?: readonly string[];
  /** Link of the club name (`/squad/<league>/<club>`); absent = plain text. */
  clubHref?: string;
  /** Extra badge after the name (the personality summary). */
  nameBadge?: React.ReactNode;
  /** Extra identity facts; `kind` places height after the foot and birth date after the age. */
  identityFacts?: IdentityFact[];
}) {
  const { t, i18n } = useTranslation();
  const { session, currentDate, squad } = useGameSave();
  const starKind = useStarPlayers(session?.saveId, currentDate).get(player.id);
  const posColor = MAIN_ROLE_BADGE_CLASSES[getMainRole(player.pos)] ?? "bg-muted/20 text-muted-foreground border-border";
  const heightFact = identityFacts?.find((f) => f.kind === "height");
  const birthFact = identityFacts?.find((f) => f.kind === "birthDate");
  const otherFacts = identityFacts?.filter((f) => !f.kind) ?? [];
  const monthly = player.wageRange
    ? `${formatEuros(monthlyFromWeekly(player.wageRange[0]))}–${formatEuros(monthlyFromWeekly(player.wageRange[1]))}`
    : formatEuros(monthlyFromWeekly(player.wage));
  const contractEnd = player.contractEnd ? formatBirthDate(player.contractEnd, i18n.language) : null;
  return (
    <div className="card-arcade rounded-md px-6 py-5 flex flex-wrap items-center gap-x-8 gap-y-4">
      <PlayerFace
        playerId={player.id}
        nationality={player.nationality}
        clubColors={clubColors ?? squad?.colors}
        size={64}
        fallback={player.name.charAt(0)}
      />
      <div className="flex-1 min-w-[300px]">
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
        <p className="text-sm text-muted-foreground mt-1 m-0">
          {clubHref ? <a href={clubHref} className="text-muted-foreground hover:text-foreground">{player.club}</a> : player.club}
        </p>
        {player.naturalizationUntil && (
          <p className="text-sm text-muted-foreground mt-1 m-0">
            {t("naturalization.inProgress", { date: formatGameDate(player.naturalizationUntil, i18n.language) })}
          </p>
        )}
        <div className="flex flex-wrap items-stretch gap-2 mt-3">
          {player.ownNationality && (
            <FactCard
              label={t("playerScreen.facts.nationality")}
              title={player.secondNationality ? `${nationalityDisplayName(player.ownNationality, i18n.language, t)} · ${nationalityDisplayName(player.secondNationality, i18n.language, t)}` : nationalityDisplayName(player.ownNationality, i18n.language, t)}
            >
              {nationalityFlagCode(player.ownNationality) && <Flag code={nationalityFlagCode(player.ownNationality)!} />}
              {player.secondNationality && nationalityFlagCode(player.secondNationality) && <Flag code={nationalityFlagCode(player.secondNationality)!} />}
              <span className="truncate max-w-[160px]">{nationalityDisplayName(player.ownNationality, i18n.language, t)}</span>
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

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-x-8 gap-y-3">
        <div>
          <p className={TILE_LABEL} title={t("hints.value")}>{t("dashboard.playerCard.marketValue")}</p>
          <p className={`${TILE_VALUE} ${ratingTextClass10(player.avg)}`}>{valueText(player.value, player.valueRange)}</p>
        </div>
        <div>
          <p className={TILE_LABEL} title={t("hints.monthlySalary")}>{t("dashboard.playerCard.monthlySalary")}</p>
          <p className={`${TILE_VALUE} text-foreground`}>{monthly}</p>
        </div>
        <div>
          <p className={TILE_LABEL} title={t("hints.contractEnd")}>{t("dashboard.playerCard.contractEnd")}</p>
          <p className={`${TILE_VALUE} text-foreground`}>{contractEnd ?? "—"}</p>
        </div>
        <div>
          <p className={`${TILE_LABEL} inline-flex items-center gap-1`} title={t("hints.fitness")}>
            {t("dashboard.playerCard.energy")}
            <LoadIndicator load={player.load} size={16} />
          </p>
          <p className={`${TILE_VALUE} text-foreground`}>{player.energy}%</p>
        </div>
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
  );
}
