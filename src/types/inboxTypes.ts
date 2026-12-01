import type { StaffRole } from "@/types/staffTypes";
import type { ComponentCounts, CraftQuality } from "@/types/craftTypes";
import type { ContinentalSlug, ContinentalStageName, IccMatchName } from "@/types/calendarTypes";
import type { BoardMessageKind, SackReason, SeasonObjective } from "@/types/boardTypes";
import type { JobOffer } from "@/types/jobTypes";
import type { ClubRecordBroken } from "@/types/clubHistoryTypes";
import type { BoardRefusal, FacilityItemId, FacilityKind, StandId, TurfType } from "@/types/facilityTypes";
import type { ScoutGrade, ScoutTarget, ShortlistReason } from "@/types/scoutingTypes";
import type { LeagueSeasonAwards, WorldAwards } from "@/types/awardTypes";
import type { RegCounts, RegistrationNotice } from "@/types/registrationTypes";
import type { SponsorSlot } from "@/types/sponsorTypes";

export type InboxCategory =
  | "bets"
  | "development"
  | "transfer_in"
  | "transfer_out"
  | "season"
  | "cup"
  | "continental"
  | "injury"
  | "contract"
  | "youth"
  | "retirement"
  | "board"
  | "job"
  | "club_record"
  | "transfer"
  | "player"
  | "facilities"
  | "manager_news"
  | "scouting"
  | "awards"
  | "registration"
  | "schedule"
  | "friendly"
  | "discipline"
  | "national"
  | "national_coach"
  | "achievement"
  | "press"
  | "sponsor"
  | "world";

interface InboxMessageBase {
  id:        string;
  date:      string;
  createdAt: string;
  read:      boolean;
  category:  InboxCategory;
  subject:   string;
  preview:   string;
}

export interface DevelopmentInboxChange {
  attribute: string;
  from:      number;
  to:        number;
}

export interface DevelopmentInboxMessage extends InboxMessageBase {
  category:   "development";
  playerId:   string;
  playerName: string;
  changes:    DevelopmentInboxChange[];
}

export interface TransferInInboxMessage extends InboxMessageBase {
  category:   "transfer_in";
  transferId: string;
  playerId:   string;
  playerName: string;
  fromClub:   string;
  feeEuros:   number;
}

export interface TransferOutInboxMessage extends InboxMessageBase {
  category:   "transfer_out";
  transferId: string;
  playerId:   string;
  playerName: string;
  toClub:     string;
  feeEuros:   number;
}

/**
 * End-of-season news for the human club: promotion, relegation, a league title, the fan base
 * change, the league merit prize (`league_prize` — ALWAYS fires once per rollover the club has a
 * final table position, independent of champion/promoted/relegated/followers, so a mid-table
 * finish still gets prize news; never doubles up with those — see `.claude/rules/game/finances.md`),
 * or (`negative_balance`, not tied to a season end — any day the ledger tips it below zero) the
 * cash extract going negative.
 */
export interface SeasonInboxMessage extends InboxMessageBase {
  category:   "season";
  kind:       "promoted" | "relegated" | "champion" | "followers" | "negative_balance" | "league_prize";
  /** Followers before / after the season reaction (kind "followers" only). */
  followersBefore?: number;
  followersAfter?:  number;
  /** League the message is about: the new league for promoted/relegated, the won league for champion. */
  leagueSlug: string;
  leagueName: string;
  /** League the club left (promoted/relegated only). */
  fromLeagueSlug?: string;
  /** Season year that just ended (or, for negative_balance, the ledger's current season). */
  seasonYear: number;
  /** Club budget on the day it crossed negative (kind "negative_balance" only). */
  balance?: number;
  /** League prize paid at this rollover (kind "league_prize" only), euros. */
  prize?: number;
}

/** National-cup news for the human club. */
export interface CupInboxMessage extends InboxMessageBase {
  category:  "cup";
  kind:      "draw" | "eliminated" | "champion";
  cupSlug:   string;
  cupName:   string;
  /** Stage key (CupStageName) of the draw / elimination / final. */
  stage:     string;
  /** Opponent (draw: next opponent; eliminated: who knocked us out). */
  opponentName?: string;
  /** Draw only: the tie's date and whether we are at home ("neutral" for the final). */
  tieDate?:  string;
  venue?:    "home" | "away" | "neutral";
  /** Prize paid THIS DAY for this event (champion, or the runner-up prize on a final loss), euros. */
  prize?:    number;
}

/** Continental-competition (UCL/UEL/Lib/Sud) news for the human club. */
export interface ContinentalInboxMessage extends InboxMessageBase {
  category:    "continental";
  /** "group" with stage "league" = the league-phase opponents; "top8" = finished in the top 8 of the league phase. */
  kind:        "qualified" | "group" | "draw" | "eliminated" | "champion" | "top8";
  /** A continental competition, or `icc` (Intercontinental Cup: stage = its match name). */
  competition: ContinentalSlug | "icc";
  /** English fallback name, shown only until the league catalog loads (mirrors CupInboxMessage.cupName). */
  competitionName: string;
  /** Stage key of the draw / elimination / final. "group" for qualified/group. */
  stage:       ContinentalStageName | IccMatchName;
  /** Qualified / group only: the group letter. */
  group?:      string;
  /** Group only: the other clubs in the group, for the message body. */
  opponentNames?: string[];
  /** Draw / eliminated only: the opponent (eliminated: absent for a group-stage 3rd/4th finish). */
  opponentName?: string;
  /** Draw only: the tie's first-leg date. */
  firstLegDate?: string;
  /** Draw only: whether we are at home ("neutral" for the final). */
  venue?:      "home" | "away" | "neutral";
  /** League phase: the final position (top8, eliminated in the league phase). */
  position?:   number;
  /**
   * Prize paid THIS DAY for this event: champion (title), or reaching the round of 16 (the
   * "draw" message for stage "r16"). Never set on "eliminated" — the design table has no
   * continental runner-up/elimination payout (unlike cups' `cupRunnerUpPrize`); a final loss
   * earns nothing beyond the "final" prize already paid the day it reached the final.
   */
  prize?:      number;
}

/**
 * Injury news for the human club (`docs/superpowers/specs/2026-09-28-injuries-design.md` §1):
 * a player got injured (in a match or heavy training), or a previously injured player returned.
 * `suspended` (Etapa 12, `.claude/rules/game/discipline.md`): a player was banned by his cards.
 */
export interface InjuryInboxMessage extends InboxMessageBase {
  category:   "injury";
  kind:       "injured" | "returned" | "suspended";
  playerId:   string;
  playerName: string;
  /** Injured only. */
  severity?:   "light" | "medium" | "severe";
  /** Injured only: expected return date (ISO). */
  returnDate?: string;
  /** Suspended only: matches still to serve. */
  matches?: number;
}

/**
 * Contract news for the human club (`docs/superpowers/specs/2026-09-30-contracts-design.md` §2):
 * contracts about to end (90 days before the season's end), a renewal, or players who left free.
 * `director_summary`: the director's contract decisions of a Monday
 * (`docs/superpowers/specs/2026-10-07-responsibilities-inbox-design.md` §1).
 */
export interface ContractInboxMessage extends InboxMessageBase {
  category: "contract";
  kind:     "expiring" | "renewed" | "released" | "director_summary"
    /** Coaching-staff contracts (`.claude/rules/game/staff.md`); `players` is empty, `staff` lists them. */
    | "staff_expiring" | "staff_renewed" | "staff_leaving" | "staff_left" | "staff_retired" | "staff_course_done";
  /** Everyone the message is about (director_summary: every decided player). */
  players:  { id: string; name: string }[];
  /** Renewed only: new contract end (ISO). */
  until?:   string;
  /** director_summary: renewed (years, weekly wage), leaving at the end of the contract, refused. */
  renewed?: { id: string; name: string; years: number; wage: number }[];
  leaving?: { id: string; name: string }[];
  refused?: { id: string; name: string }[];
  /** Staff kinds: the professionals concerned. */
  staff?:   { id: string; name: string; role: StaffRole }[];
}

/**
 * Academy news for the human club (`.claude/rules/game/youth.md`): the new intake at the rollover,
 * or players released for reaching the age limit.
 */
export interface YouthInboxMessage extends InboxMessageBase {
  category: "youth";
  kind:     "intake" | "released" | "graduating" | "goal" | "trial" | "trial_revealed";
  /** Trial only: youngsters seen and gems among them (seen). */
  trial?:   { count: number; gems: number; expires: string };
  /** Trial revealed only. */
  revealed?: { id: string; name: string; kind: import("@/types/youthTrialTypes").TrialReveal; clubName: string; squadId: string };
  /** Goal only: development goals that ended this week (`src/Domain/youth/youthGoals.ts`). */
  goals?:   { id: string; name: string; level: number; outcome: "reached" | "missed" }[];
  /** Intake only. */
  year?:    number;
  count?:   number;
  /** Intake only: the standout of the class. */
  best?:    { id: string; name: string; position: string };
  /** Released / graduating only. */
  players?: { id: string; name: string }[];
  /** Graduating only: the last day to decide. */
  until?:   string;
}

/**
 * Retirement news for the human club (`.claude/rules/game/retirement.md`): a player retired at the
 * rollover, or a world-class retiree offers to be reborn in the academy (`kind: "reborn"`, answered
 * through `POST /api/saves/:id/reborn/:retiredId`).
 */
export interface RetirementInboxMessage extends InboxMessageBase {
  category:     "retirement";
  kind:         "retired" | "reborn";
  /** Id of the retired player (the reborn route key). */
  retiredId:    string;
  playerName:   string;
  position:     string;
  age:          number;
  appearances:  number;
  goals:        number;
}

/**
 * Board news for the human club (`.claude/rules/game/board-fans.md`): the season objective, a
 * warning, an ultimatum (and meeting it), praise, the end-of-season bonus, the sacking.
 */
export interface BoardInboxMessage extends InboxMessageBase {
  category: "board";
  kind: BoardMessageKind;
  /** objective */
  objective?: SeasonObjective;
  /** League name (English fallback; the screen uses `competitionName`). */
  leagueName?: string;
  /** Board confidence on the day (0..100). */
  board?: number;
  /** ultimatum: points demanded over the next league matches. */
  ultimatum?: { matches: number; points: number };
  /** bonus: euros credited to the budget. */
  bonus?: number;
  /** sacked */
  reason?: SackReason;
  /** contract_offer / contract_renewed: the terms (`.claude/rules/game/jobs.md` → "Contrato do técnico"). */
  contract?: { wage: number; seasons: number; until?: string };
}

/**
 * Job news for the human manager (`.claude/rules/game/jobs.md`): a club's offer (answered through
 * `POST /api/saves/:id/jobs/:offerId` while it is still in `SaveMeta.jobOffers`), or the
 * confirmation that he took over a club.
 */
export interface JobInboxMessage extends InboxMessageBase {
  category: "job";
  kind: "offer" | "hired" | "application_refused" | "founded";
  squadId: string;
  clubName: string;
  leagueSlug: string;
  /** English fallback; the screen uses `competitionName`. */
  leagueName: string;
  /** offer: the offer as it arrived. */
  offer?: JobOffer;
}

/** A record of the human club fell (`.claude/rules/game/club-history.md`). */
export interface ClubRecordInboxMessage extends InboxMessageBase {
  category: "club_record";
  record: ClubRecordBroken;
}

/**
 * Negotiation news (`.claude/rules/game/negotiation.md`): an AI bid for one of the human's players
 * (`bid`, `loan_bid` — answered through `POST /api/saves/:id/bids/:bidId` while the bid is still
 * pending), a loan that ended (`loan_back`: a borrowed player went back; `loan_home`: one of yours
 * came back), or sell-on money received (`sell_on`).
 */
export interface TransferInboxMessage extends InboxMessageBase {
  category: "transfer";
  kind:
    | "bid" | "loan_bid" | "loan_back" | "loan_home" | "sell_on"
    // Etapa 25 (`.claude/rules/game/transfer-windows.md`, `negotiation.md`)
    | "window_open" | "window_closing" | "window_closed"
    | "rival_bid" | "lost_to_rival" | "pre_contract" | "pre_contract_joined" | "pre_contract_failed"
    // A fee transfer agreed with the window closed joined, or fell through (fee refunded)
    | "deferred_joined" | "deferred_cancelled"
    // Offers between two human seats (multiplayer part 4, `.claude/rules/game/multiplayer.md`)
    | "seat_offer"
    // Renewing a loan for one more season (12.29): the parent of a player on loan here / the borrower of one of ours
    | "loan_renewal_in" | "loan_renewal_out"
    // Club partnerships (report 648035a3): signed by the AI club, or ended (by either side, or the levels no longer fit)
    | "partnership_signed" | "partnership_ended" | "partnership_offer";
  /** "" for the window news. */
  playerId: string;
  playerName: string;
  /** The other club (bidder, parent, borrower or the buying club). */
  clubName: string;
  bidId?: string;
  /** bid: fee offered; sell_on: amount received; loan_bid: loan fee. EUR. */
  fee?: number;
  sellOnPct?: number;
  /** loan_bid: share of the wage the borrower pays (0..1) and the return date. */
  wageShare?: number;
  until?: string;
  /** bid / loan_bid: last day to answer; rival_bid: the human's deadline. */
  expires?: string;
  /** window_*: the country, the window's last day / the next opening. */
  country?: string;
  opensOn?: string;
  /** pre_contract: weekly wage and seasons agreed. */
  wage?: number;
  years?: number;
  /** seat_offer: the offer, what just happened, its kind and whose turn it is now. loan_renewal_*: the offer id. */
  offerId?: string;
  offerAction?: "offer" | "counter" | "accept" | "reject" | "withdraw" | "expired" | "closed";
  offerKind?: "transfer" | "loan";
  myTurn?: boolean;
  /** partnership_*: which partner (the other club is our satellite or our parent) and why it ended. */
  partnerKind?: "satellite" | "parent";
  partnerEnd?: "human" | "other" | "level";
}

/**
 * Manager news of the player's league (`.claude/rules/game/managers.md`, Etapa 25): sackings and
 * hirings of the day, grouped in one message.
 */
export interface ManagerNewsInboxMessage extends InboxMessageBase {
  category: "manager_news";
  items: { kind: "sacked" | "hired"; squadId: string; clubName: string; managerName: string; interim?: boolean }[];
}

/**
 * Player talks and promises (`.claude/rules/game/morale.md`): a talk request (`talk`, answered
 * through `POST /api/saves/:id/talks/:playerId` while it is still open in `Squad.moraleClub.talks`),
 * a promise kept or broken, a transfer request.
 */
export interface PlayerInboxMessage extends InboxMessageBase {
  category: "player";
  kind: "talk" | "promise_kept" | "promise_broken" | "transfer_request" | "mentality" | "naturalization" | "naturalized";
  playerId: string;
  playerName: string;
  /** talk: why he asked. */
  reason?: "minutes" | "contract" | "wants_move" | "chance";
  talkId?: string;
  /** promise_kept / promise_broken. */
  promiseKind?: "minutes" | "sale" | "renewal" | "challenge";
  /** wants_move: the club that bid for him. */
  clubName?: string;
  /** mentality: the trait, its band now and whether the work is over. */
  mentality?: { trait: "professionalism" | "temperament"; band: string; finished: boolean };
  /** naturalization (asks for the club's country, answer until `expires`) / naturalized (got it). */
  naturalization?: { country: string; expires?: string };
}

/**
 * Sponsors (`.claude/rules/game/sponsors.md`): new offers on the table (`offers`), contracts the director signed when
 * the offers expired unanswered (`auto_signed`), and the season's review at the rollover (`season_review`: bonuses
 * paid, companies offering to renew, companies that left). The screen translates; subject and preview are fallbacks.
 */
export interface SponsorInboxMessage extends InboxMessageBase {
  category: "sponsor";
  kind: "offers" | "auto_signed" | "season_review";
  /** offers: how many came for each slot, and the last day to answer. */
  offers?: { slot: SponsorSlot; count: number }[];
  expires?: string;
  /** auto_signed: what the director closed. */
  signed?: { slot: SponsorSlot; company: string; annual: number; years: number; companyId?: string }[];
  /** season_review: bonuses paid for goals met. */
  bonuses?: { slot: SponsorSlot; company: string; amount: number; companyId?: string }[];
  /** season_review: companies whose contract ended and offer to stay (the offer is on the table). */
  renewals?: { slot: SponsorSlot; company: string; annual: number; companyId?: string }[];
  /** season_review: companies that left (the club went down, or the goal was missed). */
  /** `companyId` (12.1, absent in older messages): the name links to the company's page. */
  left?: { slot: SponsorSlot; company: string; reason: "relegated" | "missed"; companyId?: string }[];
}

/**
 * Facilities news (`.claude/rules/game/facilities.md`): the board's answer to a project request
 * (`approved` / `refused`), a project finished (`completed`), a new home attendance record.
 */
export interface FacilityInboxMessage extends InboxMessageBase {
  category: "facilities";
  kind: "approved" | "refused" | "completed" | "attendance_record" | "worn" | "condemned" | "repaired" | "turf_changed" | "craft_allowance" | "craft_done" | "built";
  facility?: FacilityKind;
  stand?: StandId;
  seats?: number;
  level?: number;
  cost?: number;
  /** approved: share of the cost the board pays. */
  boardShare?: number;
  /** approved: completion date. */
  end?: string;
  reason?: BoardRefusal;
  /** attendance_record */
  attendance?: number;
  previous?: number;
  competition?: string;
  /** worn / condemned / repaired (and item projects): the item. */
  item?: FacilityItemId;
  /** worn / condemned: condition when crossing; repaired: condition reached. */
  condition?: number;
  /** turf_changed: the grass laid. */
  turf?: TurfType;
  /** craft_done: the components the workshop finished. */
  components?: ComponentCounts;
  /** built: the quality the works will deliver. */
  quality?: CraftQuality;
}

/**
 * Scouting news (`.claude/rules/game/scouting.md`): a mission's weekly report, a finished mission,
 * a gem, the chief's monthly recommendation, a shortlist alert, a new prospect, a signed prospect.
 */
export interface ScoutingInboxMessage extends InboxMessageBase {
  category: "scouting";
  kind: "report" | "mission_done" | "gem" | "recommendation" | "shortlist" | "prospect" | "prospect_signed" | "chief_missions";
  /** report / mission_done: the mission's target. */
  target?: ScoutTarget;
  /** report: players observed this week; mission_done: in total. */
  count?: number;
  /** report: best grades of the week; recommendation: the picks. */
  players?: { playerId: string; name: string; grade: ScoutGrade; gem?: boolean; club?: string; squadId?: string; league?: string; reportId?: string }[];
  /** gem / shortlist / prospect / prospect_signed: the player. */
  playerId?: string;
  playerName?: string;
  clubName?: string;
  grade?: ScoutGrade;
  reportId?: string;
  /** shortlist: what changed. */
  reason?: ShortlistReason;
  /** prospect / prospect_signed: training compensation; prospect: offer deadline. */
  fee?: number;
  expires?: string;
  /** chief_missions: the missions the chief scout created today. */
  missions?: { scoutName: string; target: ScoutTarget; weeks: number; line?: string }[];
}

/** Season awards (`.claude/rules/game/awards.md`): the player's league, or the world ceremony. */
export interface AwardsInboxMessage extends InboxMessageBase {
  category: "awards";
  kind: "league" | "world";
  /** league: the league's awards. */
  awards?: LeagueSeasonAwards;
  leagueName?: string;
  /** league: the player's club (highlighted). */
  myClubId?: string;
  /** world: the ceremony. */
  world?: WorldAwards;
}

/**
 * Competition registration of the human club (`.claude/rules/game/registration.md`): the automatic list was made,
 * an arrival did not fit or waits for the deadline, the deadline closes in 3 days, the list needed the 18 floor.
 */
export interface RegistrationInboxMessage extends InboxMessageBase {
  category: "registration";
  kind: RegistrationNotice["kind"];
  competition: string;
  /** English fallback; the screen translates by slug. */
  competitionName: string;
  season: string;
  players?: { id: string; name: string }[];
  opensOn?: string;
  until?: string;
  counts?: RegCounts;
}

/** One league game of the human club moved to another date (`.claude/rules/game/rescheduling.md`). */
export interface RescheduledGame {
  competition:  string;
  /** English fallback name, shown until the league catalog loads. */
  competitionName: string;
  opponentId:   string;
  opponentName: string;
  home:         boolean;
  from:         string;
  to:           string;
}

export interface FriendlyPlayer {
  playerId: string;
  name: string;
  goals: number;
  rating: number;
  /** Fitness after the game. */
  fitness: number;
  /** Came on as a substitute. */
  sub?: true;
  /** Adaptation of a new signing after this game (`games` = `need` when it finished). */
  settling?: { games: number; need: number };
  changes: { attribute: string; from: number; to: number }[];
}

/** A friendly the director arranged (`.claude/rules/game/responsibilities.md` → "Amistosos"). */
export interface FriendlyInboxMessage extends InboxMessageBase {
  category: "friendly";
  kind: "result";
  clubName: string;
  opponentId: string;
  opponentName: string;
  goalsFor: number;
  goalsAgainst: number;
  players: FriendlyPlayer[];
}

/** League games of the human club moved off a clash with a cup / continental game (one message per day). */
export interface ScheduleInboxMessage extends InboxMessageBase {
  category: "schedule";
  kind:     "rescheduled";
  games:    RescheduledGame[];
}

/** Press conference invite (Etapa 42, `.claude/rules/game/press.md`): the answer is given in a modal. */
export interface PressInboxMessage extends InboxMessageBase {
  category:   "press";
  kind:       "invite";
  pressId:    string;
  trigger:    import("@/types/pressTypes").PressTrigger;
  pressKind:  import("@/types/pressTypes").PressKind;
  opponent?:  string;
  expires:    string;
}

export type InboxMessage =
  | PressInboxMessage
  | DevelopmentInboxMessage
  | TransferInInboxMessage
  | TransferOutInboxMessage
  | SeasonInboxMessage
  | CupInboxMessage
  | ContinentalInboxMessage
  | InjuryInboxMessage
  | ContractInboxMessage
  | YouthInboxMessage
  | RetirementInboxMessage
  | BoardInboxMessage
  | JobInboxMessage
  | ClubRecordInboxMessage
  | TransferInboxMessage
  | PlayerInboxMessage
  | FacilityInboxMessage
  | SponsorInboxMessage
  | ManagerNewsInboxMessage
  | ScoutingInboxMessage
  | AwardsInboxMessage
  | RegistrationInboxMessage
  | ScheduleInboxMessage
  | FriendlyInboxMessage
  | DisciplineInboxMessage
  | NationalInboxMessage
  | NationalCoachInboxMessage
  | AchievementInboxMessage
  | BetsInboxMessage
  | WorldInboxMessage
  | WorldAdvanceInboxMessage
  | WorldLiveRefusedInboxMessage
  | WorldSeasonClosedInboxMessage
  | WorldInactiveInboxMessage
  | WorldH2HInboxMessage
  | WorldFriendlyInboxMessage;

/** Group advance (part 3): the deadline passed and the assistant moved the seat on. */
export interface WorldAdvanceInboxMessage extends InboxMessageBase {
  category:  "world";
  kind:      "auto_advanced";
  /** His new stop date. */
  until:     string;
  /** The game the assistant simulated for him, or null. */
  simulated: string | null;
}

/** Why the day refused a seat's live recording (`liveRefusedReason`). */
export type LiveRefusedReason = "unregistered" | "knockout" | "two_seats" | "other";

/** Group advance (part 3): the day refused his live recording, so his game was simulated. */
export interface WorldLiveRefusedInboxMessage extends InboxMessageBase {
  category: "world";
  kind:     "live_refused";
  /** The game's date. */
  match:    string;
  reason:   LiveRefusedReason;
}

/** Public world (part 5b): 5 days without opening the world; 2 more and the club goes back to the AI. */
export interface WorldInactiveInboxMessage extends InboxMessageBase {
  category: "world";
  kind:     "inactive_warning";
  /** Real ISO day the seat will be removed. */
  removeOn: string;
}

/** A manager joined or left the world of friends (multiplayer part 2). */
export interface WorldInboxMessage extends InboxMessageBase {
  category:    "world";
  kind:        "member_joined" | "member_left" | "member_removed";
  managerName: string;
  clubName:    string;
}

/**
 * Live match between two managers (multiplayer part 7): `h2h_invite` = the other manager opened the match room;
 * `h2h_lost` = the server restarted during the live match (nothing was recorded, the game is to decide again).
 * `managerName` / `clubName` are the other manager and his club.
 */
/**
 * Friendly between two managers (9.5): `friendly_invite` (Accept / Decline while pending), `friendly_accepted`,
 * `friendly_declined`, `friendly_cancelled`. `managerName` / `clubName` are the other manager and his club.
 */
export interface WorldFriendlyInboxMessage extends InboxMessageBase {
  category:    "world";
  kind:        "friendly_invite" | "friendly_accepted" | "friendly_declined" | "friendly_cancelled";
  managerName: string;
  clubName:    string;
  friendlyId:  string;
  /** The friendly's day. */
  match:       string;
}

export interface WorldH2HInboxMessage extends InboxMessageBase {
  category:    "world";
  kind:        "h2h_invite" | "h2h_lost";
  managerName: string;
  clubName:    string;
  /** The game's date and fixture. */
  match:       string;
  fixtureId:   string;
}

/** Friends' league standings (part 5a): a manager's season closed; every seat of the day gets it. */
export interface WorldSeasonClosedInboxMessage extends InboxMessageBase {
  category:    "world";
  kind:        "season_closed";
  managerName: string;
  clubName:    string;
  /** Season label of the closed row ("2026-27" / "2027"). */
  season:      string;
  /** The row's points. */
  points:      number;
  /** His place in the standings after the close, of `of` managers. */
  rank:        number;
  of:          number;
}

/** Players of the human club called up by / back from their national teams (`.claude/rules/game/national-teams.md`). */
export interface NationalInboxMessage extends InboxMessageBase {
  category: "national";
  kind: "called_up" | "returned";
  players: { id: string; name: string; nation: string; from?: string; until?: string; apps?: number; goals?: number; injured?: boolean }[];
}

/**
 * The human manager at a national team (Etapa 41b, `.claude/rules/game/national-teams.md`): a job offer (answered
 * through `POST /api/saves/:id/national/coach/offers/:offerId` while it is still in `NationalState.offers`), the
 * hiring, the call-up notice, the objective of a finished competition, the sacking and the resignation.
 */
export interface NationalCoachInboxMessage extends InboxMessageBase {
  category: "national_coach";
  kind: "offer" | "hired" | "callup_soon" | "result" | "sacked" | "resigned";
  teamId: string;
  nation: string;
  offer?: import("@/types/nationalTypes").NationalCoachOffer;
  /** callup_soon: the call-up date. */
  callUpDate?: string;
  /** result / sacked: the competition and whether the objective was met. */
  competition?: string;
  met?: boolean;
}

/** Achievements unlocked today (`.claude/rules/game/achievements.md`): one message per day. */
/** The manager's bets resolved today. */
export interface BetsInboxMessage extends InboxMessageBase {
  category: "bets";
  kind: "settled";
  bets: import("@/types/betTypes").Bet[];
  net: number;
}

export interface AchievementInboxMessage extends InboxMessageBase {
  category: "achievement";
  kind: "unlocked";
  keys: import("@/types/achievementTypes").AchievementKey[];
  /** Points earned by these unlocks. */
  points: number;
}

/** The human manager was sent off for complaining and is banned from the touchline (`.claude/rules/game/var.md` §4). */
export interface DisciplineInboxMessage extends InboxMessageBase {
  category: "discipline";
  /** `press_punished` (10.8): fined and / or banned for attacking the press at a conference. */
  kind: "manager_banned" | "press_punished";
  /** Official matches of the ban (0: only the fine). */
  matches: number;
  /** `press_punished`: EUR taken from the manager's own wallet. */
  fine?: number;
}
