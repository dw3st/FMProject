import type { LedgerEntry } from "@/Domain/finance/ledger";
import { isContinentalSlug } from "@/Domain/continental/competitions";
import { isCupSlug } from "@/Domain/cups/cupIds";

/**
 * Language-free description of a ledger line: an i18n key (under `financesScreen.ledgerText`)
 * plus the raw pieces the UI turns into names. `null` means "not enough data, show `entry.label`".
 */
export interface LedgerDescription {
  key: string;
  competition?: string;
  /** Stage name; translate with `cups.stage.*` (scope "cup") or `continental.stage.*` ("continental"). */
  stage?: string;
  stageScope?: "cup" | "continental";
  position?: number;
  club?: string;
  /** Sell-on / loan lines: the player's name. */
  player?: string;
  /** Facilities lines: the project kind (`facilities.kind.*`). */
  facility?: string;
  /** Item projects (repair, rebuild, upgrade): the facility item (`facilities.item.*`). */
  item?: string;
}

const ITEM_KEY: Record<string, string> = { repair: "facilityRepair", rebuild: "facilityRebuild", upgrade: "facilityUpgrade" };

export function describeLedgerEntry(entry: Pick<LedgerEntry, "kind" | "ref">): LedgerDescription | null {
  const ref = entry.ref;
  switch (entry.kind) {
    case "wages":
      // A friendly termination of a player's contract (tester suggestion).
      // A productivity contract's bonus (12.32): per match played and per goal.
      if (ref?.stage === "productivity") return { key: "productivityBonus", player: ref.playerName ?? "" };
      return { key: ref?.stage === "termination" ? "playerTermination" : ref?.stage === "bonus" ? "playerBonus" : "wages" };
    case "commercial":
      // Sponsors (`.claude/rules/game/sponsors.md`): the weekly income of the contracts, or a bonus at the rollover.
      if (ref?.stage === "sponsor_bonus") return { key: "sponsorBonus", club: ref.clubName ?? "" };
      return { key: ref?.stage === "sponsors" ? "sponsors" : "commercial" };
    case "broadcasting":
      return { key: entry.kind };
    case "operational":
      return { key: ref?.stage === "members_campaign" ? "membersCampaign" : entry.kind };
    case "staff":
      // Coaching staff (`.claude/rules/game/staff.md`): wages, or the severance of a dismissal.
      return { key: ref?.stage === "severance" ? "staffSeverance" : "staff" };
    case "gate":
      if (ref?.stage === "members") return { key: "members" };
      return ref?.competition ? { key: "gate", competition: ref.competition } : null;
    case "transfer_in":
    case "transfer_out":
      // Etapa 21 (`.claude/rules/game/negotiation.md`): sell-on clauses and loan fees.
      if (ref?.stage === "sell_on" && ref.clubName) {
        return { key: entry.kind === "transfer_in" ? "sellOnIn" : "sellOnOut", club: ref.clubName, ...(ref.playerName ? { player: ref.playerName } : {}) };
      }
      if (ref?.stage === "legend" && entry.kind === "transfer_out") return { key: "legendHire", player: ref.playerName ?? "" };
      if (ref?.stage === "signing_bonus") return { key: "signingBonus", player: ref.playerName ?? "" };
      // A transfer agreed with the window closed that fell through: the fee came back.
      if (ref?.stage === "deferred_refund") return { key: "deferredRefund", player: ref.playerName ?? "" };
      if (ref?.stage === "loan_fee" && ref.clubName) {
        return { key: entry.kind === "transfer_in" ? "loanFeeIn" : "loanFeeOut", club: ref.clubName, ...(ref.playerName ? { player: ref.playerName } : {}) };
      }
      return ref?.clubName
        ? { key: entry.kind === "transfer_in" ? "transferIn" : "transferOut", club: ref.clubName }
        : null;
    case "facilities":
    case "board_funding":
      // Materials bought for the club workshop (craft): one line, no project kind.
      if (ref?.facility === "materials") return { key: "craftMaterials" };
      // `.claude/rules/game/facilities.md`: the project kind (and stand) of an instalment; item
      // projects name the item (a small repair is one line paid at once).
      if (ref?.facility && ref.item && ITEM_KEY[ref.facility]) {
        return {
          key: entry.kind === "facilities" ? ITEM_KEY[ref.facility]! : "boardFundingItem",
          facility: ref.facility, item: ref.item,
        };
      }
      return ref?.facility ? { key: entry.kind === "facilities" ? "facilityInstalment" : "boardFunding", facility: ref.facility } : null;
    case "facilities_upkeep":
      return { key: "facilitiesUpkeep" };
    case "loan_in":
      return { key: "bankLoanIn" };
    case "loan_payment":
      return { key: "bankLoanPayment" };
    case "scouting":
      // `.claude/rules/game/scouting.md`: the mission's region (country / league slug / continent) or player.
      if (ref?.stage === "prospect") return { key: "prospectFee", player: ref.playerName ?? "" };
      if (ref?.stage === "trial") return { key: "youthTrial" };
      return ref?.playerName ? { key: "scoutingTravelPlayer", player: ref.playerName } : { key: "scoutingTravel", ...(ref?.competition ? { competition: ref.competition } : {}) };
    case "manager":
      return { key: ref?.stage === "severance" ? "managerSeverance" : ref?.stage === "compensation" ? "managerCompensation" : "managerWage" };
    case "club_change":
      if (ref?.stage === "deposit") return { key: "presidentDeposit" };
      return ref?.clubName ? { key: ref.stage === "leave" ? "clubLeave" : "clubArrive", club: ref.clubName } : null;
    case "prize": {
      // End-of-season board bonus (`.claude/rules/game/board-fans.md`): no competition.
      if (ref?.stage === "board_bonus") return { key: "boardBonus" };
      if (ref?.stage === "national_release") return { key: "nationalRelease" };
      const competition = ref?.competition;
      if (!competition) return null;
      if (ref.position !== undefined) return { key: "leaguePrize", competition, position: ref.position };
      const stage = ref.stage;
      if (!stage) return null;
      if (isCupSlug(competition)) {
        return stage === "runner_up"
          ? { key: "cupRunnerUp", competition }
          : { key: "cupStage", competition, stage, stageScope: "cup" };
      }
      if (isContinentalSlug(competition)) {
        if (stage === "participation") return { key: "contParticipation", competition };
        if (stage === "group_draw") return { key: "contGroupDraw", competition };
        if (stage === "group_win") return { key: "contGroupWin", competition };
        if (stage === "title") return { key: "contTitle", competition };
        return { key: "contStage", competition, stage, stageScope: "continental" };
      }
      return null;
    }
  }
}
