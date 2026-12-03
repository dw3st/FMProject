/**
 * Members against the old gate over a season (`.claude/rules/game/members.md`), pure functions only.
 * bun scripts/members-measure.ts
 */
import { defaultMemberFee, gateWithMembers, memberTarget, MEMBERS } from "@/Domain/members/members";
import type { FinancialTier } from "@/types/playerTypes";

const HOME = 22;
const cases: { name: string; capacity: number; tier: FinancialTier; fill: number; fans: number; fee?: number; discount?: number }[] = [
  { name: "LOW, 12k, cheio 55%", capacity: 12000, tier: "LOW", fill: 0.55, fans: 60 },
  { name: "MEDIUM, 40k, 65%", capacity: 40000, tier: "MEDIUM", fill: 0.65, fans: 60 },
  { name: "HIGH, 55k, 80%", capacity: 55000, tier: "HIGH", fill: 0.8, fans: 60 },
  { name: "ELITE, 75k, 95%", capacity: 75000, tier: "ELITE", fill: 0.95, fans: 60 },
  { name: "MEDIUM, torcida 85", capacity: 40000, tier: "MEDIUM", fill: 0.75, fans: 85 },
  { name: "MEDIUM, torcida 85, desconto 75%", capacity: 40000, tier: "MEDIUM", fill: 0.75, fans: 85, discount: 0.75 },
  { name: "MEDIUM, torcida 85, mensalidade ×1,5", capacity: 40000, tier: "MEDIUM", fill: 0.75, fans: 85, fee: Math.round(defaultMemberFee() * 1.5) },
  { name: "MEDIUM, torcida 30", capacity: 40000, tier: "MEDIUM", fill: 0.5, fans: 30 },
];
for (const c of cases) {
  const fee = c.fee ?? defaultMemberFee();
  const discount = c.discount ?? MEMBERS.DEFAULT_DISCOUNT;
  const members = memberTarget({ capacity: c.capacity, tier: c.tier, fans: c.fans, fee, discount });
  const demand = Math.round(c.capacity * c.fill);
  const attendance = Math.min(c.capacity, Math.max(demand, members));
  const old = demand * 25 * HOME;
  const now = gateWithMembers(attendance, members, discount, 25) * HOME + members * fee * 12;
  console.log(`${c.name.padEnd(42)} sócios ${String(members).padStart(6)}  antes €${(old / 1e6).toFixed(2)}M  depois €${(now / 1e6).toFixed(2)}M  ${((now / old - 1) * 100).toFixed(1)}%`);
}
