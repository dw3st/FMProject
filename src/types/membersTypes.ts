/** Club members of a human club (`src/Domain/members/members.ts`). */
export type MemberDiscount = 0.25 | 0.5 | 0.75;

export interface ClubMembers {
  count: number;
  /** Monthly fee per member (€). */
  fee: number;
  discount: MemberDiscount;
  /** League season label of the last campaign (one per season). */
  campaignSeason?: string;
  /** Month already ticked (YYYY-MM), so a redone day does not pay twice. */
  lastMonth?: string;
  history?: { month: string; count: number }[];
}
