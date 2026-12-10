/**
 * Pure generator of the Série D world data (`.claude/rules/game/serie-d.md`): a curated club becomes a
 * squad file of the base world, 26 Brazilian players generated deterministically from the club id, at the
 * line levels one step below the Série C (`lineLevelsD`), with the finances of a tier-4 newcomer
 * (`serieDFinances`). No I/O: `applySerieD.ts` reads the world and writes the files.
 */
import { statsFor } from "@/Domain/youth/youth";
import { mentalStatsFor } from "@/Domain/mental/mental";
import { getMainRole, type MainRole } from "@/Domain/roles";
import { mulberry32, seedFrom } from "@/Domain/rng";
import { clamp } from "@/Domain/math";
import { tierIncomeRatio } from "@/Domain/advanceDay/tierFinances";
import type { PlayerStatsRecord } from "@/types/playerTypes";

export interface SerieDClub {
  id: string;
  name: string;
  shortName: string;
  city: string;
  state: string;
  colors: [string, string];
  venue?: { name: string; capacity: number };
}

export type LineLevels = Record<MainRole, number>;

export interface MoneyFields {
  broadcasting: number;
  commercial: number;
  budget: number;
  followers: number;
  score: number;
}

export interface SerieDFinances extends MoneyFields {
  total: number;
}

/** A player as the base world's squad files store him (no contract: careers add them). */
export interface WorldPlayer {
  id: string;
  name: string;
  fullName: string;
  age: number;
  squadId: string;
  preferredFoot: "left" | "right";
  positions: string[];
  stats: PlayerStatsRecord;
  profile: { summary: string; archetype: string };
  naturalPosition: string;
  nationality: string;
}

export interface WorldSquad {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  colors: [string, string];
  code: string;
  country: string;
  venue: { name: string; city: string; capacity: number; surface: string };
  coach: { id: string; name: string; age: number; nationality: string; points: number };
  players: WorldPlayer[];
  finances: SerieDFinances;
}

export interface SerieDContext {
  levels: LineLevels;
  finances: SerieDFinances | MoneyFields;
  /** "I. Surname" for a seed (deterministic). */
  nameOf: (seed: string) => string;
}

/** The 26 specific roles of a Série D squad, in file order. */
export const POSITIONS_D: readonly string[] = [
  "GK", "GK", "GK",
  "CB", "CB", "CB", "CB", "LB", "LB", "RB", "RB",
  "CDM", "CDM", "CM", "CM", "CM", "CAM", "LM", "RM",
  "ST", "ST", "ST", "LW", "LW", "RW", "RW",
];

const LINES: MainRole[] = ["GK", "Defender", "Midfielder", "Forward"];
const LEFT_ROLES = new Set(["LB", "LM", "LW"]);
const LEVEL_SPREAD = 0.35;
/** Per player, never below this (the weakest Série C players sit near 0.2). */
const LEVEL_MIN = 0.3;
/**
 * A Série D line never sits below this share of the Série C line. The base world's Série C is far weaker than its
 * Série B (lines ~1.6 against ~3.0), so the plain C − (B − C) step lands near 0; this floor keeps the Série D about
 * as far below C as C is below B in ratio (C/B ≈ 0.55).
 */
export const LEVEL_FLOOR_SHARE = 0.6;
const LEVEL_MAX = 8;
/** Money of a new Série D club: this share of the Série C minimum, then the tier-4 / tier-3 income ratio. */
const NEWCOMER_SHARE = 0.8;

const round2 = (v: number) => Math.round(v * 100) / 100;

/** Per line, the Série C level minus the B–C step (2·c − b), never below `LEVEL_FLOOR_SHARE` × c. */
export function lineLevelsD(b: LineLevels, c: LineLevels): LineLevels {
  const out = {} as LineLevels;
  for (const line of LINES) out[line] = round2(Math.max(2 * c[line] - b[line], LEVEL_FLOOR_SHARE * c[line]));
  return out;
}

/** Each money field (and followers) = round(0.8 × Série C minimum × tier-4/tier-3 income ratio). */
export function serieDFinances(minC: MoneyFields): SerieDFinances {
  const f = NEWCOMER_SHARE * tierIncomeRatio(3, 4);
  const broadcasting = Math.round(minC.broadcasting * f);
  const commercial = Math.round(minC.commercial * f);
  return {
    score: minC.score,
    broadcasting,
    commercial,
    total: broadcasting + commercial,
    budget: Math.round(minC.budget * f),
    followers: Math.round(minC.followers * f),
  };
}

function gaussian(rng: () => number): number {
  const u = Math.max(1e-9, rng());
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const surnameOf = (name: string) => name.trim().split(/\s+/).at(-1)?.toLowerCase() ?? "";

/** A name whose surname is not yet at the club (drawn again with a salt, up to 20 times). */
function uniqueName(nameOf: (seed: string) => string, seed: string, surnames: Set<string>): string {
  let name = nameOf(seed);
  for (let k = 1; k <= 20 && surnames.has(surnameOf(name)); k++) name = nameOf(`${seed}#${k}`);
  surnames.add(surnameOf(name));
  return name;
}

export function buildSerieDSquad(club: SerieDClub, ctx: SerieDContext): WorldSquad {
  const surnames = new Set<string>();
  const players: WorldPlayer[] = POSITIONS_D.map((specific, i) => {
    const id = `${club.id}_p${i + 1}`;
    const line = getMainRole(specific);
    const rng = mulberry32(seedFrom(id));
    const age = 18 + Math.floor(rng() * 17);
    const level = clamp(ctx.levels[line] + LEVEL_SPREAD * gaussian(rng), LEVEL_MIN, LEVEL_MAX);
    const stats = mentalStatsFor(statsFor(id, specific, round2(level)), age, id);
    const leftShare = LEFT_ROLES.has(specific) ? 0.7 : 0.25;
    const preferredFoot: "left" | "right" = rng() < leftShare ? "left" : "right";
    const name = uniqueName(ctx.nameOf, id, surnames);
    return {
      id,
      name,
      fullName: name,
      age,
      squadId: club.id,
      preferredFoot,
      positions: [line],
      stats,
      profile: { summary: "", archetype: "" },
      naturalPosition: specific,
      nationality: "Brazil",
    };
  });
  const clubRng = mulberry32(seedFrom(`${club.id}:club`));
  const fallbackCapacity = 5000 + 500 * Math.floor(clubRng() * 21);
  const venue = club.venue
    ? { name: club.venue.name, city: club.city, capacity: club.venue.capacity, surface: "grass" }
    : { name: `Estádio Municipal de ${club.city}`, city: club.city, capacity: fallbackCapacity, surface: "grass" };
  const coach = {
    id: `${club.id}_coach`,
    name: ctx.nameOf(`${club.id}:coach`),
    age: 40 + Math.floor(clubRng() * 21),
    nationality: "Brazil",
    points: 0,
  };
  const m = ctx.finances;
  const finances: SerieDFinances = {
    score: m.score,
    broadcasting: m.broadcasting,
    commercial: m.commercial,
    total: m.broadcasting + m.commercial,
    budget: m.budget,
    followers: m.followers,
  };
  return {
    id: club.id,
    slug: club.id,
    name: club.name,
    shortName: club.shortName,
    colors: club.colors,
    code: club.shortName,
    country: "Brazil",
    venue,
    coach,
    players,
    finances,
  };
}
