import { ESTADUAIS } from "@/Domain/estaduais/config";
import { estadualFormat } from "@/Domain/estaduais/format";
import { estadualSlugOf } from "@/Domain/estaduais/ids";
import { firstLegPairings } from "@/Domain/season/generateCalendar";
import { mulberry32, seedFrom, shuffle } from "@/Domain/rng";
import type {
  EstadualStage, Fixture, LeagueCalendarResult, LeagueDateIndex, LeagueSeasonMeta, RoundFixtures,
} from "@/types/calendarTypes";

export interface GenerateEstadualInput {
  state:      string;
  year:       number;
  /** Strongest first. */
  clubIds:    string[];
  /** ESTADUAIS.DATES ascending dates. */
  dates:      string[];
  shuffleKey: string;
}

const GROUP_NAMES = "ABCDEFGH";

/** Meta + first-phase rounds (single round robin per group, home team alternating) + empty sf/final rounds. */
export function generateEstadual(input: GenerateEstadualInput): LeagueCalendarResult {
  const { state, year, dates } = input;
  const slug = estadualSlugOf(state);
  const fmt = estadualFormat(input.clubIds);
  const F = fmt.firstRounds;
  if (F > ESTADUAIS.FIRST_PHASE_DATES) {
    throw new Error(`generateEstadual: ${state} needs ${F} first-phase rounds, only ${ESTADUAIS.FIRST_PHASE_DATES} dates`);
  }
  if (dates.length < F + 4) throw new Error(`generateEstadual: ${dates.length} dates, need at least ${F + 4}`);
  const totalRounds = F + 4;
  const ko = dates.slice(-4);

  const rng = mulberry32(seedFrom(`estadual:${input.shuffleKey}`));
  const byRound = new Map<number, Fixture[]>();
  let seq = 0;
  for (const group of fmt.groups) {
    const pairings = firstLegPairings(shuffle(group, rng));
    pairings.forEach((pairs, i) => {
      const round = i + 1;
      const list = byRound.get(round) ?? [];
      for (const [home, away] of pairs) {
        seq++;
        list.push({
          id: `fix_${String(seq).padStart(4, "0")}`, date: dates[i]!, competition: slug, round,
          home, away, played: false, result: null,
        });
      }
      byRound.set(round, list);
    });
  }

  const rounds: RoundFixtures[] = [];
  for (let r = 1; r <= totalRounds; r++) rounds.push({ leagueSlug: slug, round: r, fixtures: byRound.get(r) ?? [] });

  const dateIndex: LeagueDateIndex = {};
  for (let i = 0; i < F; i++) (dateIndex[dates[i]!] ??= []).push(i + 1);

  const stages: EstadualStage[] = [
    { name: "first", rounds: Array.from({ length: F }, (_, i) => i + 1), dates: dates.slice(0, F), drawn: true },
    { name: "sf", rounds: [F + 1, F + 2], dates: [ko[0]!, ko[1]!], drawn: false },
    { name: "final", rounds: [F + 3, F + 4], dates: [ko[2]!, ko[3]!], drawn: false },
  ];

  const meta: LeagueSeasonMeta = {
    leagueSlug: slug, year, start: dates[0]!, end: dates.at(-1)!, totalRounds, kind: "state",
    state: {
      state, format: fmt.format,
      groups: fmt.groups.map((clubs, i) => ({ name: GROUP_NAMES[i]!, clubs: [...clubs] })),
      stages, semifinalists: [], finalists: [], championId: null,
    },
  };
  return { meta, rounds, dateIndex };
}
