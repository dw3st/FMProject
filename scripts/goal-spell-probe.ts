/**
 * Report f5cbdc8a: seconds of play between a side winning the ball and scoring, and how far back the goal's highlight
 * window starts. `bun scripts/goal-spell-probe.ts [matches=12] [league=premier_league]`
 */
import { simulateMatch } from "@/GameEngine/Domain/SimulateMatch";
import { aiMatchFormation, autoLineupForFormationWithFitness } from "@/Domain/advanceDay/matchSimulationLineups";
import { loadLeagueAt88, pairAt } from "@/../scripts/ai-formation-goals-shared";
import { gameBus } from "@/GameEngine/Infrastructure/EventBus";

const matches = Number(process.argv[2] ?? "12");
const squads = loadLeagueAt88(process.argv[3] ?? "premier_league");
let t = 0, team: string | null = null, since = 0, lastDefHalf = false;
const spells: number[] = [], fromOwnHalf: boolean[] = [];
gameBus.on("simStep", ({ state, dt }) => {
  t += dt;
  const h = state.players.find((p) => p.id === state.ballHolderId);
  const tm = state.looseBall ? null : h?.team ?? null;
  if (tm && tm !== team) { team = tm; since = t; lastDefHalf = h ? (h.attackDir > 0 ? h.x < 57.5 : h.x > 57.5) : false; }
});
gameBus.on("goalScored", (e: any) => { if (e.team === team) { spells.push(t - since); fromOwnHalf.push(lastDefHalf); } });
for (let m = 0; m < matches; m++) {
  t = 0; team = null;
  const { home, away, date } = pairAt(squads, m);
  const fH = aiMatchFormation(home, away, date).formation, fA = aiMatchFormation(away, home, date).formation;
  simulateMatch(home, away, fH, fA, autoLineupForFormationWithFitness(home, fH, date), autoLineupForFormationWithFitness(away, fA, date),
    { seed: 9000 + m, tactics: { A: { style: "balanced" }, B: { style: "balanced" } } });
}
const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]?.toFixed(1); };
console.log(`goals ${spells.length}; spell before goal p25 ${q(spells, .25)} p50 ${q(spells, .5)} p75 ${q(spells, .75)} p90 ${q(spells, .9)}`);
console.log("own-half spells", spells.filter((s, i) => fromOwnHalf[i]).map((s) => s.toFixed(0)).join(" "));
console.log(`spells > 10 s: ${spells.filter((s) => s > 10).length}; from own half: ${fromOwnHalf.filter(Boolean).length}, of those > 10 s: ${spells.filter((s, i) => fromOwnHalf[i] && s > 10).length}`);
