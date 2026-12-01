import type { PlayerNews } from "@/Domain/morale/morale";
import { randomUUID } from "crypto";
import type { StaffContractNews } from "@/Domain/staff/staffContracts";
import { attrDisplay } from "@/Domain/attributes";
import type { PressKind, PressTrigger } from "@/types/pressTypes";
import type { ContinentalSlug, ContinentalStageName, IccMatchName } from "@/types/calendarTypes";
import type { RetiredPlayer } from "@/types/playerTypes";
import type {
  BoardInboxMessage,
  ContinentalInboxMessage,
  CupInboxMessage,
  DevelopmentInboxChange,
  DevelopmentInboxMessage,
  InboxMessage,
  InjuryInboxMessage,
  ContractInboxMessage,
  SeasonInboxMessage,
  TransferInInboxMessage,
  TransferOutInboxMessage,
  YouthInboxMessage,
  RetirementInboxMessage,
  JobInboxMessage,
  TransferInboxMessage,
  PlayerInboxMessage,
} from "@/types/inboxTypes";
import type { JobOffer } from "@/types/jobTypes";
import type { ManagerNewsInboxMessage, PressInboxMessage, RescheduledGame, FriendlyInboxMessage, ScheduleInboxMessage } from "@/types/inboxTypes";
import { formatEurosText } from "@/Domain/money";

/** Where inbox messages are written (the backend's `SaveService`). */
export interface InboxSink {
  appendInbox(saveId: string, message: InboxMessage, seatId: string): Promise<void>;
}

/**
 * Append a message to a seat's inbox. Pass the unit of work's service (e.g. the buffered day service in
 * advanceOneDay) so the message is persisted — or not — together with the rest of that unit of work.
 */
export async function emitInboxMessage(
  saveId: string,
  message: InboxMessage,
  service: InboxSink,
  seatId: string,
): Promise<void> {
  await service.appendInbox(saveId, message, seatId);
}

export function buildDevelopmentMessage(args: {
  date:       string;
  playerId:   string;
  playerName: string;
  changes:    DevelopmentInboxChange[];
}): DevelopmentInboxMessage {
  const { date, playerId, playerName, changes } = args;
  const upCount   = changes.filter((c) => c.to > c.from).length;
  const downCount = changes.filter((c) => c.to < c.from).length;

  let subject: string;
  if (upCount > 0 && downCount === 0) {
    subject = `${playerName} leveled up`;
  } else if (downCount > 0 && upCount === 0) {
    subject = `${playerName} regressed`;
  } else {
    subject = `${playerName} development update`;
  }

  const preview = changes
    .map((c) => `${c.attribute} ${attrDisplay(c.from)}→${attrDisplay(c.to)}`)
    .join(", ")
    .slice(0, 120);

  return {
    id:         `development-${date}-${playerId}-${randomUUID()}`,
    date,
    createdAt:  date,
    read:       false,
    category:   "development",
    subject,
    preview,
    playerId,
    playerName,
    changes,
  };
}

export function buildTransferInMessage(args: {
  date:       string;
  transferId: string;
  playerId:   string;
  playerName: string;
  fromClub:   string;
  feeEuros:   number;
}): TransferInInboxMessage {
  const { date, transferId, playerId, playerName, fromClub, feeEuros } = args;
  const feeText = formatEurosText(feeEuros);
  return {
    id:         `transfer_in-${date}-${playerId}-${randomUUID()}`,
    date,
    createdAt:  date,
    read:       false,
    category:   "transfer_in",
    subject:    `Signed ${playerName}`,
    preview:    `From ${fromClub} for ${feeText}`.slice(0, 120),
    transferId,
    playerId,
    playerName,
    fromClub,
    feeEuros,
  };
}

export function buildTransferOutMessage(args: {
  date:       string;
  transferId: string;
  playerId:   string;
  playerName: string;
  toClub:     string;
  feeEuros:   number;
}): TransferOutInboxMessage {
  const { date, transferId, playerId, playerName, toClub, feeEuros } = args;
  const feeText = formatEurosText(feeEuros);
  return {
    id:         `transfer_out-${date}-${playerId}-${randomUUID()}`,
    date,
    createdAt:  date,
    read:       false,
    category:   "transfer_out",
    subject:    `Sold ${playerName}`,
    preview:    `To ${toClub} for ${feeText}`.slice(0, 120),
    transferId,
    playerId,
    playerName,
    toClub,
    feeEuros,
  };
}

/**
 * Season news for the human club. `promoted`/`relegated` name the NEW league (and carry the one
 * left); `champion` names the league just won.
 */
export function buildSeasonMessage(args: {
  date:            string;
  kind:            SeasonInboxMessage["kind"];
  leagueSlug:      string;
  leagueName:      string;
  fromLeagueSlug?: string;
  seasonYear:      number;
  followersBefore?: number;
  followersAfter?:  number;
  /** Club budget on the day it crossed negative (kind "negative_balance" only). */
  balance?: number;
  /** League prize paid at this rollover (kind "league_prize" only), euros. */
  prize?: number;
}): SeasonInboxMessage {
  const { date, kind, leagueSlug, leagueName, fromLeagueSlug, seasonYear, followersBefore, followersAfter, balance, prize } = args;
  const fb = followersBefore ?? 0;
  const fa = followersAfter ?? 0;
  const pct = fb > 0 ? Math.round(((fa - fb) / fb) * 100) : 0;
  const bal = balance ?? 0;
  const prizeAmount = prize ?? 0;
  const subject =
    kind === "champion" ? `Champion of ${leagueName}` :
    kind === "promoted" ? `Promoted to ${leagueName}` :
    kind === "relegated" ? `Relegated to ${leagueName}` :
    kind === "followers" ? (fa >= fb ? "Fan base grew" : "Fan base shrank") :
    kind === "negative_balance" ? "Club is in the red" :
    `League prize: ${leagueName}`;
  const preview =
    kind === "champion" ? `The club won the ${leagueName} ${seasonYear} title.` :
    kind === "promoted" ? `Next season the club plays in ${leagueName}.` :
    kind === "relegated" ? `Next season the club drops to ${leagueName}.` :
    kind === "followers" ? `After the ${seasonYear} season the club has ${formatCount(fa)} followers (${pct >= 0 ? "+" : ""}${pct}%).` :
    kind === "negative_balance" ? `The club balance has gone negative: ${formatEurosText(bal)}.` :
    `The club earned ${formatEurosText(prizeAmount)} in prize money for its ${seasonYear} finish in ${leagueName}.`;
  return {
    id:        `season-${date}-${kind}-${leagueSlug}-${randomUUID()}`,
    date,
    createdAt: date,
    read:      false,
    category:  "season",
    subject,
    preview:   preview.slice(0, 120),
    kind,
    leagueSlug,
    leagueName,
    ...(fromLeagueSlug ? { fromLeagueSlug } : {}),
    seasonYear,
    ...(kind === "followers" ? { followersBefore: fb, followersAfter: fa } : {}),
    ...(kind === "negative_balance" ? { balance: bal } : {}),
    ...(prize ? { prize } : {}),
  };
}

/**
 * National-cup news for the human club: a draw for the next tie, elimination, or the title.
 * `date` is the message date (day the news is posted); the tie's own date is `tieDate`.
 */
export function buildCupMessage(args: {
  date: string; kind: CupInboxMessage["kind"]; cupSlug: string; cupName: string; stage: string;
  opponentName?: string; tieDate?: string; venue?: CupInboxMessage["venue"];
  /** Prize paid THIS DAY for this event (champion, or the runner-up prize on a final loss), euros. */
  prize?: number;
}): CupInboxMessage {
  const { date, kind, cupSlug, cupName, stage, opponentName, tieDate, venue, prize } = args;
  const subject =
    kind === "draw" ? `${cupName} draw` :
    kind === "eliminated" ? `Out of the ${cupName}` :
    `${cupName} winners!`;
  const preview =
    kind === "draw" ? `Next: ${opponentName ?? "?"} (${venue ?? "?"}) on ${tieDate ?? "?"}.` :
    kind === "eliminated" ? `Knocked out by ${opponentName ?? "?"}.` :
    `The club won the ${cupName}.`;
  return {
    id: `cup-${date}-${kind}-${cupSlug}-${randomUUID()}`,
    date, createdAt: date, read: false, category: "cup",
    subject, preview: preview.slice(0, 120),
    kind, cupSlug, cupName, stage,
    ...(opponentName ? { opponentName } : {}),
    ...(tieDate ? { tieDate } : {}),
    ...(venue ? { venue } : {}),
    ...(prize ? { prize } : {}),
  } as CupInboxMessage;
}

/**
 * Continental-competition (UCL/UEL/Lib/Sud) news for the human club: qualification + group draw at
 * season start, a knockout-stage draw, elimination, or the title. Mirrors `buildCupMessage`.
 * `opponentNames` (group only) builds the preview text but is also kept on the returned message so
 * the inbox UI can render a localized list — see `ContinentalInboxMessage`.
 */
export function buildContinentalMessage(args: {
  date: string; kind: ContinentalInboxMessage["kind"]; competition: ContinentalSlug | "icc"; competitionName: string;
  stage: ContinentalStageName | IccMatchName; group?: string; opponentName?: string; opponentNames?: string[];
  firstLegDate?: string; venue?: ContinentalInboxMessage["venue"];
  /** League phase: the final position. */
  position?: number;
  /**
   * Prize paid THIS DAY for this event: champion (title), or reaching the round of 16 (the
   * "draw" message for stage "r16"). Never pass one for "eliminated" — continental has no
   * runner-up/elimination payout, unlike `buildCupMessage`'s final-loss `cupRunnerUpPrize`.
   */
  prize?: number;
}): ContinentalInboxMessage {
  const { date, kind, competition, competitionName, stage, group, opponentName, opponentNames, firstLegDate, venue, prize, position } = args;
  const subject =
    kind === "qualified"  ? `Qualified for the ${competitionName}` :
    kind === "group"      ? `${competitionName} group draw` :
    kind === "draw"       ? `${competitionName} draw` :
    kind === "eliminated" ? `Out of the ${competitionName}` :
    kind === "top8"       ? `${competitionName}: straight to the round of 16` :
    `${competitionName} champions!`;
  const preview =
    kind === "qualified"  ? `The club qualified for the ${competitionName}.` :
    kind === "group"      ? `${group ? `Group ${group}` : "League phase"}: ${opponentNames && opponentNames.length > 0 ? opponentNames.join(", ") : "?"}.` :
    kind === "top8"       ? `Finished ${position ?? "?"} in the league phase.` :
    kind === "draw"       ? `Next: ${opponentName ?? "?"} (${venue ?? "?"}) on ${firstLegDate ?? "?"}.` :
    kind === "eliminated" ? (opponentName ? `Knocked out by ${opponentName}.` : `Eliminated from the ${competitionName} ${stage === "league" ? "league phase" : "group stage"}.`) :
    `The club won the ${competitionName}.`;
  return {
    id: `continental-${date}-${kind}-${competition}-${randomUUID()}`,
    date, createdAt: date, read: false, category: "continental",
    subject, preview: preview.slice(0, 120),
    kind, competition, competitionName, stage,
    ...(group ? { group } : {}),
    ...(opponentNames && opponentNames.length > 0 ? { opponentNames } : {}),
    ...(opponentName ? { opponentName } : {}),
    ...(firstLegDate ? { firstLegDate } : {}),
    ...(venue ? { venue } : {}),
    ...(prize ? { prize } : {}),
    ...(position ? { position } : {}),
  } as ContinentalInboxMessage;
}

/**
 * Injury news for the human club (`docs/superpowers/specs/2026-09-28-injuries-design.md` §1):
 * fired both when a player gets injured (match or heavy training) and when they return.
 */
export function buildInjuryMessage(args: {
  date:        string;
  kind:        InjuryInboxMessage["kind"];
  playerId:    string;
  playerName:  string;
  severity?:   "light" | "medium" | "severe";
  returnDate?: string;
  matches?:    number;
}): InjuryInboxMessage {
  const { date, kind, playerId, playerName, severity, returnDate: retDate, matches } = args;
  const subject = kind === "injured" ? `${playerName} injured`
    : kind === "suspended" ? `${playerName} suspended` : `${playerName} is back`;
  const preview =
    kind === "injured"
      ? `${severity ?? "light"} injury — expected back ${retDate ?? "?"}.`
      : kind === "suspended"
        ? `Suspended for the next ${matches ?? 1} match(es).`
        : `${playerName} has recovered and is available again.`;
  return {
    id:        `injury-${date}-${kind}-${playerId}-${randomUUID()}`,
    date,
    createdAt: date,
    read:      false,
    category:  "injury",
    subject,
    preview:   preview.slice(0, 120),
    kind,
    playerId,
    playerName,
    ...(kind === "injured" ? { severity, returnDate: retDate } : {}),
    ...(kind === "suspended" ? { matches: matches ?? 1 } : {}),
  } as InjuryInboxMessage;
}

/** Contract news for the human club: expiring soon, renewed, or released at the rollover. */
export function buildContractMessage(args: {
  date:    string;
  kind:    ContractInboxMessage["kind"];
  players: { id: string; name: string }[];
  until?:  string;
}): ContractInboxMessage {
  const { date, kind, players, until } = args;
  const names = players.map((p) => p.name).join(", ");
  const subject = kind === "expiring" ? "Contracts ending soon"
    : kind === "renewed" ? "Contract renewed" : "Players left on a free transfer";
  return {
    id:        `contract-${date}-${kind}-${players.map((p) => p.id).join("_")}-${randomUUID()}`,
    date,
    createdAt: date,
    read:      false,
    category:  "contract",
    subject,
    preview:   names.slice(0, 120),
    kind,
    players,
    ...(until ? { until } : {}),
  };
}

/** The director's contract decisions of the day (renewed, leaving, refused) in one message. */
export function buildDirectorSummaryMessage(args: {
  date: string;
  outcomes: { playerId: string; name: string; outcome: "renewed" | "leaving" | "refused"; years?: number; wage?: number }[];
}): ContractInboxMessage {
  const { date, outcomes } = args;
  const renewed = outcomes.filter((o) => o.outcome === "renewed")
    .map((o) => ({ id: o.playerId, name: o.name, years: o.years ?? 1, wage: o.wage ?? 0 }));
  const leaving = outcomes.filter((o) => o.outcome === "leaving").map((o) => ({ id: o.playerId, name: o.name }));
  const refused = outcomes.filter((o) => o.outcome === "refused").map((o) => ({ id: o.playerId, name: o.name }));
  const players = outcomes.map((o) => ({ id: o.playerId, name: o.name }));
  return {
    id:        `contract-${date}-director_summary-${randomUUID()}`,
    date,
    createdAt: date,
    read:      false,
    category:  "contract",
    subject:   "Contract decisions of the director",
    preview:   players.map((p) => p.name).join(", ").slice(0, 120),
    kind:      "director_summary",
    players,
    renewed,
    leaving,
    refused,
  };
}

const STAFF_CONTRACT_SUBJECT: Record<StaffContractNews["kind"], string> = {
  staff_expiring: "Staff contracts ending soon",
  staff_renewed:  "Staff contracts renewed",
  staff_leaving:  "Staff leaving at the end of the contract",
  staff_left:     "Staff contracts ended",
  staff_retired:  "Staff retired",
  staff_course_done: "Staff back from a course",
};

/**
 * Coaching-staff contract news of a day (`.claude/rules/game/staff.md`): one message per kind,
 * naming every professional concerned. English fallback; the screen translates.
 */
export function buildStaffContractMessages(date: string, news: StaffContractNews[]): ContractInboxMessage[] {
  const kinds = [...new Set(news.map((x) => x.kind))];
  return kinds.map((kind) => {
    const items = news.filter((x) => x.kind === kind);
    const untils = new Set(items.map((x) => x.until).filter(Boolean));
    const until = untils.size === 1 ? [...untils][0] : undefined;
    return {
      id:        `contract-${date}-${kind}-${items.map((x) => x.member.id).join("_")}-${randomUUID()}`,
      date,
      createdAt: date,
      read:      false,
      category:  "contract" as const,
      subject:   STAFF_CONTRACT_SUBJECT[kind],
      preview:   items.map((x) => x.member.name).join(", ").slice(0, 120),
      kind,
      players:   [],
      staff:     items.map((x) => x.member),
      ...(until ? { until } : {}),
    };
  });
}

/** Academy news for the human club: the new intake, or players released at the age limit. */
export function buildYouthMessage(args: {
  date:     string;
  kind:     YouthInboxMessage["kind"];
  year?:    number;
  count?:   number;
  best?:    YouthInboxMessage["best"];
  players?: { id: string; name: string }[];
  goals?:   YouthInboxMessage["goals"];
  trial?:   YouthInboxMessage["trial"];
  revealed?: YouthInboxMessage["revealed"];
  until?:   string;
}): YouthInboxMessage {
  const { date, kind, year, count, best, players, goals, trial, revealed, until } = args;
  if (kind === "graduating") {
    return {
      id: `youth-${date}-graduating-${randomUUID()}`, date, createdAt: date, read: false, category: "youth",
      subject: "Academy players finished their time", preview: (players ?? []).map((p) => p.name).join(", ").slice(0, 120),
      kind, players: players ?? [], ...(until ? { until } : {}),
    };
  }
  if (kind === "trial" && trial) {
    return {
      id: `youth-${date}-trial-${randomUUID()}`, date, createdAt: date, read: false, category: "youth",
      subject: `Youth trial: ${trial.count} youngsters seen`, preview: trial.gems > 0 ? "A possible gem among them" : "", kind, trial,
    };
  }
  if (kind === "trial_revealed" && revealed) {
    return {
      id: `youth-${date}-revealed-${revealed.id}`, date, createdAt: date, read: false, category: "youth",
      subject: `${revealed.name}, found at your trial, made it`, preview: revealed.clubName, kind, revealed,
    };
  }
  if (kind === "goal") {
    return {
      id: `youth-${date}-goal-${randomUUID()}`, date, createdAt: date, read: false, category: "youth",
      subject: "Academy development goals", preview: (goals ?? []).map((g) => g.name).join(", ").slice(0, 120), kind, goals: goals ?? [],
    };
  }
  const subject = kind === "intake" ? `Academy intake ${year}: ${count} youngsters` : "Academy players released";
  const preview = kind === "intake" ? (best ? `Standout: ${best.name}` : "") : (players ?? []).map((p) => p.name).join(", ");
  return {
    id:        `youth-${date}-${kind}-${randomUUID()}`,
    date,
    createdAt: date,
    read:      false,
    category:  "youth",
    subject,
    preview:   preview.slice(0, 120),
    kind,
    ...(kind === "intake" ? { year, count, best } : { players }),
  };
}

/** Retirement news for the human club; `reborn` is the world-class retiree offering a second life. */
export function buildRetirementMessage(args: {
  date: string;
  kind: RetirementInboxMessage["kind"];
  retired: RetiredPlayer;
}): RetirementInboxMessage {
  const { date, kind, retired } = args;
  return {
    id:          `retirement-${date}-${kind}-${retired.id}`,
    date,
    createdAt:   date,
    read:        false,
    category:    "retirement",
    subject:     kind === "reborn" ? `${retired.name} retires, a legend` : `${retired.name} retires`,
    preview:     `${retired.name} (${retired.age}) hung up his boots`,
    kind,
    retiredId:   retired.id,
    playerName:  retired.name,
    position:    retired.positions[0] ?? "",
    age:         retired.age,
    appearances: retired.appearances,
    goals:       retired.goals,
  };
}

const BOARD_SUBJECT: Record<BoardInboxMessage["kind"], string> = {
  objective:     "The board sets the season objective",
  warning:       "The board is unhappy",
  ultimatum:     "Board ultimatum",
  ultimatum_met: "The board is satisfied with the response",
  praise:        "The board praises your work",
  bonus:         "Board bonus for the season",
  sacked:        "You have been sacked",
  contract_offer:   "The board offers you a new contract",
  contract_renewed: "Contract renewed",
  contract_ending:  "Your contract is ending",
  contract_ended:   "Your contract has ended",
};

/** Board news for the human club (`.claude/rules/game/board-fans.md`); the screen translates it. */
export function buildBoardMessage(args: {
  date: string;
  kind: BoardInboxMessage["kind"];
  contract?: BoardInboxMessage["contract"];
  objective?: BoardInboxMessage["objective"];
  leagueName?: string;
  board?: number;
  ultimatum?: BoardInboxMessage["ultimatum"];
  bonus?: number;
  reason?: BoardInboxMessage["reason"];
}): BoardInboxMessage {
  const { date, kind, ...rest } = args;
  const preview =
    kind === "ultimatum" && rest.ultimatum
      ? `${rest.ultimatum.points} points in the next ${rest.ultimatum.matches} league games`
      : kind === "bonus" && rest.bonus !== undefined
        ? formatEurosText(rest.bonus)
        : kind === "objective" && rest.objective
          ? `${rest.leagueName ?? rest.objective.leagueSlug}: finish ${rest.objective.target} or better`
          : "";
  return {
    id:        `board-${date}-${kind}-${randomUUID()}`,
    date,
    createdAt: date,
    read:      false,
    category:  "board",
    subject:   BOARD_SUBJECT[kind],
    preview,
    kind,
    ...Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)),
  };
}

/** Manager news of the player's league, grouped per day (`.claude/rules/game/managers.md`). */
export function buildManagerNewsMessage(date: string, items: ManagerNewsInboxMessage["items"]): ManagerNewsInboxMessage {
  const first = items[0];
  const subject = !first ? "Manager news"
    : first.kind === "sacked" ? `${first.clubName} sacked ${first.managerName}${items.length > 1 ? ` (+${items.length - 1})` : ""}`
    : `${first.clubName} appointed ${first.managerName}${items.length > 1 ? ` (+${items.length - 1})` : ""}`;
  return {
    id: `manager_news-${date}`,
    date,
    createdAt: date,
    read: false,
    category: "manager_news",
    subject,
    preview: items.map((i) => i.clubName).join(", "),
    items,
  };
}

/**
 * League games of the human club moved off a clash (`.claude/rules/game/rescheduling.md`): one message per day.
 * English fallback subject/preview; the screen translates.
 */
export function buildMentalityMessage(date: string, n: { playerId: string; playerName: string; trait: "professionalism" | "temperament"; band: string; finished: boolean }): PlayerInboxMessage {
  return {
    id: `mentality-${date}-${n.playerId}`,
    date,
    createdAt: date,
    read: false,
    category: "player",
    kind: "mentality",
    subject: `${n.playerName}'s mentality improved`,
    preview: n.playerName,
    playerId: n.playerId,
    playerName: n.playerName,
    mentality: { trait: n.trait, band: n.band, finished: n.finished },
  };
}

/** A player asks for the club country's nationality, or got it (`.claude/rules/game/naturalization.md`). */
export function buildNaturalizationMessage(date: string, n: { kind: "naturalization" | "naturalized"; playerId: string; playerName: string; country: string; expires?: string }): PlayerInboxMessage {
  return {
    id: `${n.kind}-${n.playerId}-${n.kind === "naturalization" ? date.slice(0, 4) : date}`,
    date,
    createdAt: date,
    read: false,
    category: "player",
    kind: n.kind,
    subject: n.kind === "naturalization" ? `${n.playerName} wants to become a ${n.country} citizen` : `${n.playerName} is now a ${n.country} citizen`,
    preview: n.playerName,
    playerId: n.playerId,
    playerName: n.playerName,
    naturalization: { country: n.country, ...(n.expires ? { expires: n.expires } : {}) },
  };
}

export function buildFriendlyMessage(input: {
  date: string;
  clubName: string;
  opponentId: string;
  opponentName: string;
  goalsFor: number;
  goalsAgainst: number;
  players: FriendlyInboxMessage["players"];
}): FriendlyInboxMessage {
  return {
    ...input,
    id: `friendly-${input.date}`,
    createdAt: input.date,
    read: false,
    category: "friendly",
    kind: "result",
    subject: `Friendly against ${input.opponentName}`,
    preview: `${input.clubName} ${input.goalsFor}-${input.goalsAgainst} ${input.opponentName}`,
  };
}

export function buildScheduleMessage(date: string, games: RescheduledGame[]): ScheduleInboxMessage {
  const sorted = [...games].sort((a, b) => a.to.localeCompare(b.to));
  const first = sorted[0];
  return {
    id:        `schedule-${date}`,
    date,
    createdAt: date,
    read:      false,
    category:  "schedule",
    kind:      "rescheduled",
    subject:   sorted.length === 1 ? "Match rescheduled" : `${sorted.length} matches rescheduled`,
    preview:   first ? `${first.opponentName}: ${first.from} → ${first.to}` : "",
    games:     sorted,
  };
}

/** Press conference invite (`.claude/rules/game/press.md`). The screen translates it. */
export function buildPressInviteMessage(date: string, p: {
  pressId: string; trigger: PressTrigger; kind: PressKind; opponent?: string; expires: string;
}): PressInboxMessage {
  return {
    id:        p.pressId.startsWith("press-") ? p.pressId : `press-${p.pressId}`,
    date,
    createdAt: date,
    read:      false,
    category:  "press",
    kind:      "invite",
    pressId:   p.pressId,
    trigger:   p.trigger,
    pressKind: p.kind,
    ...(p.opponent ? { opponent: p.opponent } : {}),
    expires:   p.expires,
    subject:   "Press conference",
    preview:   p.opponent ?? "",
  };
}

/** Job news (`.claude/rules/game/jobs.md`): an offer, or the takeover of a new club. The screen translates it. */
export function buildJobMessage(args:
  | { date: string; kind: "offer"; offer: JobOffer }
  | { date: string; kind: "hired" | "application_refused" | "founded"; squadId: string; clubName: string; leagueSlug: string; leagueName: string },
): JobInboxMessage {
  const club = args.kind === "offer"
    ? { squadId: args.offer.squadId, clubName: args.offer.clubName, leagueSlug: args.offer.leagueSlug, leagueName: args.offer.leagueName }
    : { squadId: args.squadId, clubName: args.clubName, leagueSlug: args.leagueSlug, leagueName: args.leagueName };
  return {
    id:        args.kind === "offer" ? `job-offer-${args.offer.id}` : `job-${args.kind}-${args.date}-${randomUUID()}`,
    date:      args.date,
    createdAt: args.date,
    read:      false,
    category:  "job",
    subject:   args.kind === "offer" ? `Job offer from ${club.clubName}`
      : args.kind === "application_refused" ? `${club.clubName} turned down your application`
      : args.kind === "founded" ? `You founded ${club.clubName}`
      : `You are the new manager of ${club.clubName}`,
    preview:   club.leagueName,
    kind:      args.kind,
    ...club,
    ...(args.kind === "offer" ? { offer: args.offer } : {}),
  };
}

/** Negotiation news (`.claude/rules/game/negotiation.md`). English fallback text; the screen translates it. */
export function buildTransferNegotiationMessage(args: {
  date: string;
  kind: TransferInboxMessage["kind"];
  playerId: string;
  playerName: string;
  clubName: string;
  bidId?: string;
  fee?: number;
  sellOnPct?: number;
  wageShare?: number;
  until?: string;
  expires?: string;
  country?: string;
  opensOn?: string;
  wage?: number;
  years?: number;
  /** seat_offer (multiplayer part 4). `historyLength` makes the id unique per event of the offer. */
  offerId?: string;
  offerAction?: TransferInboxMessage["offerAction"];
  offerKind?: TransferInboxMessage["offerKind"];
  myTurn?: boolean;
  historyLength?: number;
  partnerKind?: TransferInboxMessage["partnerKind"];
  partnerEnd?: TransferInboxMessage["partnerEnd"];
}): TransferInboxMessage {
  const { historyLength, ...fields } = args;
  const { date, kind, playerName, clubName } = fields;
  const subject =
    kind === "seat_offer" ? `Offer from ${clubName} for ${playerName}`
    : kind === "window_open" ? `Transfer window open until ${args.until ?? ""}`
    : kind === "window_closing" ? `Transfer window closes on ${args.until ?? ""}`
    : kind === "window_closed" ? `Transfer window closed${args.opensOn ? ` — opens on ${args.opensOn}` : ""}`
    : kind === "rival_bid" ? `${clubName} bid for ${playerName}`
    : kind === "lost_to_rival" ? `${playerName} joined ${clubName}`
    : kind === "pre_contract" ? `Pre-contract: ${playerName}`
    : kind === "pre_contract_joined" ? `${playerName} joined on his pre-contract`
    : kind === "pre_contract_failed" ? `Pre-contract fell through: ${playerName}`
    : kind === "deferred_joined" ? `${playerName} joined from ${clubName}`
    : kind === "deferred_cancelled" ? `Transfer fell through: ${playerName}`
    : kind === "bid" ? `${clubName} bid for ${playerName}`
    : kind === "loan_bid" ? `${clubName} want ${playerName} on loan`
    : kind === "loan_renewal_in" ? `${clubName} offer to extend ${playerName}'s loan`
    : kind === "loan_renewal_out" ? `${clubName} want to keep ${playerName} on loan`
    : kind === "partnership_signed" ? `Partnership with ${clubName}`
    : kind === "partnership_ended" ? `Partnership with ${clubName} ended`
    : kind === "partnership_offer" ? `${clubName} offer ${playerName} on loan`
    : kind === "loan_back" ? `${playerName} returned to ${clubName}`
    : kind === "loan_home" ? `${playerName} is back from ${clubName}`
    : `Sell-on clause: ${playerName}`;
  return {
    ...fields,
    id: kind === "seat_offer" ? `transfer-seat_offer-${args.offerId}-${args.offerAction}-${historyLength ?? 0}`
      : kind === "bid" || kind === "loan_bid" ? `transfer-${kind}-${args.bidId}`
      : kind === "loan_renewal_in" || kind === "loan_renewal_out" || kind === "partnership_offer" ? `transfer-${kind}-${args.offerId}`
      : kind.startsWith("window_") ? `transfer-${date}-${kind}-${args.country ?? ""}`
      : `transfer-${date}-${kind}-${args.playerId}-${randomUUID()}`,
    createdAt: date,
    read: false,
    category: "transfer",
    subject,
    preview: args.fee ? `€${formatCount(args.fee)}` : clubName,
  };
}

/** Player talk / promise news (`.claude/rules/game/morale.md`). Subject in English (fallback; the screen translates). */
export function buildPlayerMessage(args: PlayerNews): PlayerInboxMessage {
  const { date, kind, playerName } = args;
  const subject =
    kind === "talk" ? `${playerName} wants to talk`
    : kind === "promise_kept" ? `Promise kept: ${playerName}`
    : kind === "promise_broken" ? `Promise broken: ${playerName}`
    : `${playerName} asked for a transfer`;
  return {
    ...args,
    id: kind === "talk" && args.talkId ? `player-talk-${args.talkId}` : `player-${date}-${kind}-${args.playerId}-${randomUUID()}`,
    createdAt: date,
    read: false,
    category: "player",
    subject,
    preview: playerName,
  };
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `${Math.round(n / 1_000)}k`;
  return `${n}`;
}
