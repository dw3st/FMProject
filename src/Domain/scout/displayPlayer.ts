import { personalityViewOf } from "@/Domain/personality/personality";
import type { PersonalityView } from "@/types/personalityTypes";
import type { ScoutInterest } from "@/Domain/scout/scoutInterest";
import { positionAptitudes, preferredRole, type Aptitude, type DetailedRole } from "@/Domain/positions/positionAptitude";
import type { RosterPlayer, PlayerStatsRecord } from "@/types/playerTypes";
import { Player, type StatusLevel } from "@/Domain/Player";
import { awardValueMult, playerValueModel } from "@/Domain/awards/awardValue";
import { isInjured } from "@/Domain/injury/injury";
import { isSuspended } from "@/Domain/discipline/discipline";
import { daysBetween } from "@/Domain/dates";
import { formatWageShort } from "@/Domain/money";
import { weeklyWage } from "@/Domain/finance/wages";
import { attributesHidden } from "@/Domain/scouting/knowledge";
import type { ScoutGrade } from "@/types/scoutingTypes";
import { STAFF } from "@/Domain/staff/staffConfig";
import { rangeMid, seenOverallRange, seenValueRange, seenWageRange, wageRangeLabel } from "@/Domain/scouting/seen";
import { potentialBand } from "@/Domain/youth/potential";

/** A player row as the squad, scout and player screens show it (built on the server for the scout search). */
export interface DisplayPlayer {
  id: string;
  /** Personality as the screens see it (exact for the own club, the scout's view otherwise). */
  personality?: PersonalityView;
  /** Reborn academy star (own badge). */
  reborn?: boolean;
  /** The world's star of him (gold top 25, blue great form, green prodigy): public, set by the scout search. */
  star?: "gold" | "blue" | "green";
  /** Has a season award on a history row (`.claude/rules/game/awards.md`): public, any knowledge. */
  awarded?: boolean;
  /** On loan here (`.claude/rules/game/negotiation.md`): parent club name and return date. */
  loan?: { fromClubId: string; fromClubName: string; until: string };
  /** New signing settling in (`.claude/rules/game/settling.md`). */
  settling?: { games: number; need: number };
  squadId?: string;
  /** Primary position (first in list), used for sorting. */
  pos: string;
  /** Natural detailed role (aptitude model, `src/Domain/positions`). */
  natural?: DetailedRole;
  /** Aptitude per detailed role. */
  aptitudes?: Record<DetailedRole, Aptitude>;
  /** All positions the player can play, in preference order. */
  positions: string[];
  name: string;
  age: number;
  avg: number;
  energy: number;
  /** Minutes-equivalent accumulated fatigue (`seasonLog.load`, absent = 0). See `FITNESS.LOAD_HIGH`. */
  load: number;
  salary: string;
  /** Weekly wage in EUR behind `salary` (for sorting; the label is text). */
  wage: number;
  /** Scout only: a free agent (no club). */
  free?: boolean;
  /** Year the contract ends ("—" when none). */
  contractUntil?: string;
  /** Last day of the contract (pre-contract eligibility, Etapa 25). */
  contractEnd?: string;
  value: string;
  /** Matches played this season, every competition (`seasonLog.appearances`). */
  appearances: number;
  goals: number;
  assists: number;
  avgRating: number;
  phase: StatusLevel;
  training: StatusLevel;
  moral: StatusLevel;
  status: "fit" | "injured" | "suspended";
  club: string;
  stats: PlayerStatsRecord;
  preferredFoot: "left" | "right";
  /** When set (e.g. scout), used for `/player/:leagueSlug/:clubSlug/:id`. */
  leagueSlug?: string;
  clubSlug?: string;
  /** Market value in millions of € (same basis as `value` label). */
  valueMillions: number;
  /** Nationality label for lists / filters; may be inferred from club country. */
  nationality: string;
  /** The player's own nationality only (no club-country fallback); "" when unknown. */
  ownNationality?: string;
  /** A second nationality won by naturalization (`.claude/rules/game/naturalization.md`). */
  secondNationality?: string;
  /** Last day of a naturalization in progress. */
  naturalizationUntil?: string;
  /**
   * Scout rows of players outside the user's own squad: the overall shown as a range when the
   * chief scout's uncertainty is large (`seenOverallRange`, `src/Domain/scouting/seen.ts`). Absent = exact.
   */
  avgRange?: [number, number];
  /**
   * Scouting (`.claude/rules/game/scouting.md`): what the user knows of a player outside his squad.
   * Absent = exact (own squad, or a screen that does not blur).
   */
  knowledge?: number;
  /** Attributes hidden ("?"): knowledge below `SCOUTING.HIDDEN_BELOW`. */
  hiddenAttrs?: boolean;
  /** ± points of uncertainty on every attribute. */
  statNoise?: number;
  /** Last observation day of the player (absent: never observed). */
  seen?: string;
  /** Weekly wage range (whole €), shown instead of the wage when the uncertainty is large. */
  wageRange?: [number, number];
  /** Market value range (millions of €), shown instead of `value` when the uncertainty is large. */
  valueRange?: [number, number];
  /** Potential range (≤ 23), widened by the uncertainty. */
  potentialRange?: [number, number];
  /** Active injury details, when `status === "injured"` and `currentDate` was supplied. */
  injury?: { severity: "light" | "medium" | "severe"; returnDate: string; daysLeft: number };
  /** Matches of a ban still to serve, when `status === "suspended"`. */
  suspendedMatches?: number;
  /** With his national team (`national-teams.md`): the last day of the duty (only with `currentDate`). */
  nationalDutyUntil?: string;
  /** Scout search (#123): how keen he looks on joining the user's club (`scoutInterest`). */
  interest?: ScoutInterest;
  /** Scout search (#123): estimated fee and asking wage fit the user's club (`fitsScoutBudget`). */
  affordable?: boolean;
  /** Can sign a pre-contract with the user's club now (set on the server). */
  preContract?: boolean;
  /** Free agent with AI clubs after him this week (12.50). */
  disputed?: boolean;
  /** His AI club would loan him out (`loanAvailability`, scout search only). */
  loanable?: boolean;
  /** The least share of the wage (0..1) his club lends him for with no fee; above 1 = only with a fee. */
  loanShare?: number;
  /** Grade of the user's scout's latest report on him (set on the server). */
  grade?: ScoutGrade;
  /** What the club asks to sell him, EUR (listed players only, scout search). */
  askingPrice?: number;
}

/**
 * The scouting fields of a blurred player (`player.scoutView`), from his blurred overall. With a
 * range on screen, `avg`, `valueMillions` and `wage` become the middle of the shown range (the
 * search sorts and filters by them) and the labels show the range: the row never carries a finer
 * value than the screen (`.claude/rules/game/scouting.md`).
 */
function scoutFields(player: RosterPlayer, avg: number, wageFactor: number): Partial<DisplayPlayer> {
  const view = player.scoutView;
  if (!view) return {};
  const noise = view.noise;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  // Rounded for the screen, but never across the range threshold: the attribute bars (ranges from
  // `statNoise` ≥ 0.5) and the overall range must agree — 0.46 used to show as 0.5.
  const T = STAFF.RANGE_THRESHOLD;
  const out: Partial<DisplayPlayer> = {
    knowledge: view.knowledge,
    statNoise: noise >= T ? Math.max(T, r1(noise)) : Math.min(r1(noise), T - 0.01),
    ...(view.seen ? { seen: view.seen } : {}),
    ...(attributesHidden(view.knowledge) ? { hiddenAttrs: true } : {}),
  };
  const range = seenOverallRange(avg, noise);
  if (range) {
    out.avgRange = range;
    out.avg = rangeMid(range);
    out.valueRange = seenValueRange(range, player.age, awardValueMult(player));
    out.valueMillions = rangeMid(out.valueRange);
    out.value = out.valueMillions >= 100 ? `${Math.round(out.valueMillions)}M` : `${out.valueMillions.toFixed(1)}M`;
    out.wageRange = seenWageRange(range, wageFactor);
    out.wage = Math.round(rangeMid(out.wageRange));
    out.salary = wageRangeLabel(out.wageRange);
  }
  if (player.age <= 23) {
    const [pl, ph] = potentialBand({ ...player, overallAvg: undefined });
    out.potentialRange = [r1(Math.max(0, pl - noise)), r1(Math.min(10, ph + noise))];
  }
  return out;
}

export function toDisplayPlayer(
  player: RosterPlayer,
  clubName: string,
  options?: { squadCountry?: string | null; wageFactor?: number; currentDate?: string },
): DisplayPlayer {
  const avg = Player.overallAvg(player);
  const domain = playerValueModel(player, avg);
  const log = player.seasonLog;
  const nat =
    (player.nationality && String(player.nationality).trim()) ||
    (options?.squadCountry && String(options.squadCountry).trim()) ||
    "";
  const injured = options?.currentDate ? isInjured(player, options.currentDate) : false;
  const injuryInfo =
    injured && player.injury && options?.currentDate
      ? {
          severity: player.injury.severity,
          returnDate: player.injury.returnDate,
          daysLeft: Math.max(0, daysBetween(options.currentDate, player.injury.returnDate)),
        }
      : undefined;
  return {
    id: player.id,
    squadId: player.squadId,
    pos: player.positions[0] ?? "—",
    ...(player.stats ? { natural: preferredRole(player), aptitudes: positionAptitudes(player) } : {}),
    positions: player.positions.length > 0 ? player.positions : ["—"],
    name: player.name,
    age: player.age,
    avg: Math.round(avg * 10) / 10,
    energy: log ? Math.round(log.fitness) : 100,
    load: log?.load ?? 0,
    salary: player.contract ? formatWageShort(player.contract.wage) : domain.salaryLabel(options?.wageFactor),
    wage: player.contract?.wage ?? weeklyWage(domain.overallRating) * (options?.wageFactor ?? 1),
    contractUntil: player.contract ? player.contract.until.slice(0, 4) : "—",
    ...(player.contract ? { contractEnd: player.contract.until } : {}),
    value: domain.priceLabel,
    valueMillions: domain.valueMillions,
    nationality: nat,
    ownNationality: (player.nationality && String(player.nationality).trim()) || "",
    ...(player.secondNationality ? { secondNationality: player.secondNationality } : {}),
    ...(player.naturalization ? { naturalizationUntil: player.naturalization.until } : {}),
    appearances: log?.appearances ?? 0,
    goals: log?.goals ?? 0,
    assists: log?.assists ?? 0,
    avgRating: log ? Math.round((log.avgRating ?? 0) * 10) / 10 : 0,
    phase: formStatus(log?.recentRatings ?? []),
    training: log ? Player.trainingToStatus(log.trainingSessions) : (3 as StatusLevel),
    moral: log ? Player.moraleToStatus(log.morale) : (3 as StatusLevel),
    status: injured ? "injured" : isSuspended(player) ? "suspended" : "fit",
    ...(!injured && isSuspended(player) ? { suspendedMatches: player.suspension!.matches } : {}),
    ...(player.nationalDuty && options?.currentDate && options.currentDate >= player.nationalDuty.from && options.currentDate <= player.nationalDuty.until
      ? { nationalDutyUntil: player.nationalDuty.until } : {}),
    club: clubName,
    stats: player.stats,
    preferredFoot: player.preferredFoot,
    injury: injuryInfo,
    ...(player.reborn ? { reborn: true } : {}),
    ...(player.history?.some((r) => r.awards?.length) ? { awarded: true } : {}),
    personality: personalityViewOf(player),
    ...(player.settling ? { settling: player.settling } : {}),
    ...(player.loan ? { loan: { fromClubId: player.loan.fromClubId, fromClubName: player.loan.fromClubName, until: player.loan.until } } : {}),
    ...scoutFields(player, avg, options?.wageFactor ?? 1),
  };
}

/**
 * Form band shown by the scout table (#154): average of the last 5 ratings around the world average (~6.2), so
 * a regular player reads "OK". No matches yet = "OK". (`Player.formToStatus` is the engine buff, untouched.)
 */
export function formStatus(recentRatings: number[]): StatusLevel {
  if (recentRatings.length === 0) return 3;
  const avg = recentRatings.reduce((a, b) => a + b, 0) / recentRatings.length;
  if (avg >= 7.3) return 5;
  if (avg >= 6.75) return 4;
  if (avg >= 6.0) return 3;
  if (avg >= 5.6) return 2;
  return 1;
}
