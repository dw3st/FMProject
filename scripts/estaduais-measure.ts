/**
 * Estaduais pool (`brazil_estaduais`): the full engine (`simulateMatch`) against the quickSim on the same XIs.
 * Pool-vs-pool games (random pairs of the 120 pool clubs), 4-3-3 both sides, XI by `autoLineupDefaultFormation`,
 * fitness 88. Each pair is played once in the engine (seeded) and QS_REPEATS times in the quickSim.
 * Prints goals per game and home / draw / away. Record only: nothing is tuned here.
 *
 * Run:  bun scripts/estaduais-measure.ts [games=40] [quickRepeats=50]
 */
import { readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { simulateMatch } from "@/GameEngine/Domain/SimulateMatch";
import { quickSimMatch, teamLevel, teamStrength } from "@/Domain/advanceDay/quickSim";
import { autoLineupDefaultFormation, slotRoles } from "@/Domain/advanceDay/matchSimulationLineups";
import { formationForSimId, DEFAULT_SIM_FORMATION_ID } from "@/Domain/matchFormations";
import { emptySeasonLog, type Squad } from "@/types/playerTypes";
import { mulberry32 } from "@/Domain/rng";

const GAMES = Number(process.argv[2] ?? 40);
const QS_REPEATS = Number(process.argv[3] ?? 50);
const FITNESS = 88;
const dir = fileURLToPath(new URL("../src/example_data/squads/brazil_estaduais/", import.meta.url));

const files = (await readdir(dir)).filter((f) => f.endsWith(".json")).sort();
const squads: Squad[] = await Promise.all(files.map(async (f) => {
  const s = (await Bun.file(`${dir}${f}`).json()) as Squad;
  return { ...s, players: s.players.map((p) => ({ ...p, seasonLog: { ...emptySeasonLog(), fitness: FITNESS } })) };
}));
console.log(`brazil_estaduais: ${squads.length} clubs, ${GAMES} games, quickSim × ${QS_REPEATS}, fitness ${FITNESS}\n`);

type Acc = { n: number; goals: number; home: number; draw: number; away: number; ms: number };
const acc = (): Acc => ({ n: 0, goals: 0, home: 0, draw: 0, away: 0, ms: 0 });
const add = (a: Acc, h: number, w: number, ms: number) => {
  a.n++; a.goals += h + w; a.ms += ms;
  if (h > w) a.home++; else if (h === w) a.draw++; else a.away++;
};

const formation = formationForSimId(DEFAULT_SIM_FORMATION_ID);
const roles = slotRoles(formation);
const pickRng = mulberry32(2027);
const qsRng = mulberry32(11);
const engine = acc();
const quick = acc();
let levelSum = 0;
const t0 = performance.now();

for (let i = 0; i < GAMES; i++) {
  const home = squads[Math.floor(pickRng() * squads.length)]!;
  let away = squads[Math.floor(pickRng() * squads.length)]!;
  if (away.id === home.id) away = squads[(squads.indexOf(home) + 1) % squads.length]!;
  const hl = autoLineupDefaultFormation(home);
  const al = autoLineupDefaultFormation(away);
  const level = (squad: Squad, lineup: string[]) => {
    const byId = new Map(squad.players.map((p) => [p.id, p]));
    const idx = lineup.map((id, k) => [byId.get(id), k] as const).filter(([p]) => p);
    return teamLevel(teamStrength(idx.map(([p]) => p!), idx.map(([, k]) => roles[k]!)));
  };
  levelSum += (level(home, hl) + level(away, al)) / 2;

  const t = performance.now();
  const f = simulateMatch(home, away, formation, formation, hl, al, { seed: 9000 + i });
  add(engine, f.score.A, f.score.B, performance.now() - t);
  for (let k = 0; k < QS_REPEATS; k++) {
    const tq = performance.now();
    const q = quickSimMatch({ fixtureId: `m${i}`, home, away, homeLineup: hl, awayLineup: al, homeRoles: roles, awayRoles: roles }, qsRng);
    add(quick, q.recording.score.home, q.recording.score.away, performance.now() - tq);
  }
  console.log(`  ${String(i + 1).padStart(2)} ${home.name} ${f.score.A}-${f.score.B} ${away.name} (${((performance.now() - t) / 1000).toFixed(1)} s)`);
}

const row = (a: Acc) => ({
  games: a.n,
  "goals/game": +(a.goals / a.n).toFixed(2),
  "home %": +((a.home / a.n) * 100).toFixed(1),
  "draw %": +((a.draw / a.n) * 100).toFixed(1),
  "away %": +((a.away / a.n) * 100).toFixed(1),
  "ms/game": +(a.ms / a.n).toFixed(2),
});
console.log(`\nMean XI level ${(levelSum / GAMES).toFixed(3)}; ${((performance.now() - t0) / 1000).toFixed(0)} s in all`);
console.table({ engine: row(engine), quickSim: row(quick) });
const e = engine.goals / engine.n;
const q = quick.goals / quick.n;
console.log(`quickSim vs engine goals: ${(((q - e) / e) * 100).toFixed(1)}%`);
