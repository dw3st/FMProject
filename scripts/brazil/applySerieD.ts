/**
 * Writes the Brasileirão Série D (`.claude/rules/game/serie-d.md`) into the base world: 96 squads generated from
 * `data_process/curated/brazilSerieD.json`, the league entry, its schedule (`format: "groups_knockout"`), tier 4 of
 * the Brazilian pyramid (Série C relegates 4, the Série D promotes 4) with the matching prom/rel zones, the database
 * counts and `clubStates.json`. Last step of the world chain (`.claude/rules/data/espn-import.md` → "Regenerar"),
 * after `applyMentalAttributes`. Idempotent: a second run writes the same bytes.
 *
 *   bun scripts/brazil/applySerieD.ts
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSerieDSquad, lineLevelsD, serieDFinances, type LineLevels, type MoneyFields, type SerieDClub } from "@/../scripts/brazil/serieD";
import { formatSchedules } from "@/../scripts/openfootball/leagues";
import { checkWorldIntegrity } from "@/../scripts/world/integrity";
import type { LeagueEntry, SquadFile } from "@/../scripts/world/types";
import { STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";
import { lineAverage } from "@/Domain/youth/youth";
import { buildStaffNameBook } from "@/Domain/staff/staffOrigin";
import { mulberry32, seedFrom } from "@/Domain/rng";
import type { MainRole } from "@/Domain/roles";
import type { LeagueScheduleConfig } from "@/Domain/season/leagueScheduleConfig";
import type { Pyramids } from "@/types/pyramidTypes";
import type { Squad } from "@/types/playerTypes";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DATA = join(ROOT, "src", "example_data");
const SQUADS = join(DATA, "squads");
const SLUG = "brazil_serie_d";
const OUT_DIR = join(SQUADS, SLUG);
const CLUBS = 96;
const LINES: MainRole[] = ["GK", "Defender", "Midfielder", "Forward"];
const MONEY: (keyof MoneyFields)[] = ["broadcasting", "commercial", "budget", "followers", "score"];

if (/(^|[\\/])src[\\/]Data([\\/]|$)/.test(DATA)) throw new Error("applySerieD: refusing to write the runtime copy (src/Data)");

// ── Files with their own line endings (git may check them out as CRLF) ──────
const readText = (p: string) => readFileSync(p, "utf-8");
const eolOf = (text: string) => (text.includes("\r\n") ? "\r\n" : "\n");
const withEol = (text: string, eol: string) => (eol === "\n" ? text : text.replace(/\r?\n/g, eol));
function writeLike(path: string, body: string, eol: string): void {
  const out = withEol(body, eol);
  if (existsSync(path) && readFileSync(path, "utf-8") === out) return;
  writeFileSync(path, out);
}
const readJson = <T>(p: string) => JSON.parse(readText(p)) as T;

// ── Curated clubs ───────────────────────────────────────────────────────────
const curated = readJson<{ season: string; clubs: SerieDClub[] }>(join(ROOT, "data_process", "curated", "brazilSerieD.json"));
const clubs = curated.clubs;
if (clubs.length !== CLUBS) throw new Error(`applySerieD: ${clubs.length} clubs, expected ${CLUBS}`);
const COLOR = /^#[0-9a-fA-F]{6}$/;
const ids = new Set<string>();
for (const c of clubs) {
  if (!/^br_[a-z0-9_]+$/.test(c.id)) throw new Error(`applySerieD: bad id ${c.id}`);
  if (ids.has(c.id)) throw new Error(`applySerieD: duplicate id ${c.id}`);
  ids.add(c.id);
  if (!STATE_ORDER.includes(c.state)) throw new Error(`applySerieD: ${c.id} unknown state ${c.state}`);
  if (!Array.isArray(c.colors) || c.colors.length !== 2 || !c.colors.every((x) => COLOR.test(x)))
    throw new Error(`applySerieD: ${c.id} invalid colors`);
  if (!c.name?.trim() || !c.shortName?.trim() || !c.city?.trim()) throw new Error(`applySerieD: ${c.id} missing name/shortName/city`);
}

// ── The rest of the world ───────────────────────────────────────────────────
const leagueDirs = readdirSync(SQUADS, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== SLUG).map((d) => d.name).sort();
const otherSquads: { league: string; squad: SquadFile }[] = [];
for (const league of leagueDirs)
  for (const f of readdirSync(join(SQUADS, league)).filter((f) => f.endsWith(".json")).sort())
    otherSquads.push({ league, squad: readJson<SquadFile>(join(SQUADS, league, f)) });
for (const { league, squad } of otherSquads)
  if (ids.has(squad.id)) throw new Error(`applySerieD: ${squad.id} already exists in ${league}`);

const leagueData = readJson<LeagueEntry[]>(join(DATA, "leagueData.json"));
const leagueCountry = new Map(leagueData.map((l) => [l.slug, l.country] as const));

// ── Line levels: a step below the Série C, the size of the B–C step ─────────
function lineMeans(league: string): LineLevels {
  const squads = otherSquads.filter((s) => s.league === league).map((s) => s.squad as unknown as Squad);
  if (squads.length === 0) throw new Error(`applySerieD: no squads in ${league}`);
  const out = {} as LineLevels;
  for (const line of LINES)
    out[line] = squads.reduce((s, sq) => s + lineAverage(structuredClone(sq), line), 0) / squads.length;
  return out;
}
const levelsB = lineMeans("brazil_serie_b");
const levelsC = lineMeans("brazil_serie_c");
const levels = lineLevelsD(levelsB, levelsC);

// ── Finances: 0.8 × the Série C minimum × tier 4 / tier 3 ───────────────────
const serieC = otherSquads.filter((s) => s.league === "brazil_serie_c");
const minC = {} as MoneyFields;
for (const k of MONEY) {
  const values = serieC.map((s) => (s.squad.finances as unknown as Record<string, number> | undefined)?.[k]).filter((v): v is number => typeof v === "number");
  if (values.length === 0) throw new Error(`applySerieD: Série C has no ${k}`);
  minC[k] = Math.min(...values);
}
const finances = serieDFinances(minC);

// ── Names: the Brazilian name book of the world (without the Série D itself) ─
const book = buildStaffNameBook(otherSquads.map((s) => ({ country: leagueCountry.get(s.league) ?? "", players: s.squad.players.map((p) => ({ name: p.name, fullName: p.fullName, nationality: p.nationality ?? undefined })) })));
const br = book["Brazil"];
if (!br || br.first.length === 0 || br.last.length === 0) throw new Error("applySerieD: no Brazilian name book");
const nameOf = (seed: string) => {
  const rng = mulberry32(seedFrom(`seried-name:${seed}`));
  const first = br.first[Math.floor(rng() * br.first.length)]!;
  const last = br.last[Math.floor(rng() * br.last.length)]!;
  return `${first[0]}. ${last}`;
};

// ── Squads ──────────────────────────────────────────────────────────────────
const squadEol = eolOf(readText(join(SQUADS, serieC[0]!.league, readdirSync(join(SQUADS, serieC[0]!.league)).sort()[0]!)));
const built = clubs.map((c) => buildSerieDSquad(c, { levels, finances, nameOf }));
rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });
for (const s of built) writeFileSync(join(OUT_DIR, `${s.id}.json`), withEol(`${JSON.stringify(s, null, 2)}\n`, squadEol));

// ── leagueData.json ─────────────────────────────────────────────────────────
const ldPath = join(DATA, "leagueData.json");
const ldEol = eolOf(readText(ldPath));
const serieA = leagueData.find((l) => l.slug === "brazil_serie_a");
const relZone = serieA?.zones?.find((z) => (z as { id: string }).id === "rel");
if (!relZone) throw new Error("applySerieD: brazil_serie_a has no rel zone to copy");
const cIdx = leagueData.findIndex((l) => l.slug === "brazil_serie_c");
if (cIdx < 0) throw new Error("applySerieD: brazil_serie_c missing from leagueData");
const cEntry = leagueData[cIdx]!;
const cProm = (cEntry.zones ?? []).filter((z) => (z as { id: string }).id === "prom");
cEntry.zones = [...cProm, { ...relZone, fromEnd: 4 }] as LeagueEntry["zones"];
const dEntry: LeagueEntry = {
  slug: SLUG,
  name: "Brasileirão Série D",
  country: "Brazil",
  iso2: "BR",
  season: "2027",
  zones: [{ id: "prom", label: "Promotion", color: "green", from: 1, to: 4 }] as LeagueEntry["zones"],
  standings: built.map((s) => ({ squadId: s.id, slug: s.slug, name: s.name, colors: s.colors, country: "Brazil" })),
};
const withoutD = leagueData.filter((l) => l.slug !== SLUG);
withoutD.splice(withoutD.findIndex((l) => l.slug === "brazil_serie_c") + 1, 0, dEntry);
writeLike(ldPath, `${JSON.stringify(withoutD, null, 2)}\n`, ldEol);

// ── leagueSchedules.json ────────────────────────────────────────────────────
const lsPath = join(DATA, "leagueSchedules.json");
const lsEol = eolOf(readText(lsPath));
const schedules = readJson<LeagueScheduleConfig[]>(lsPath).filter((s) => s.slug !== SLUG);
const dSchedule = {
  slug: SLUG, seasonStartMMDD: "04-04", seasonEndMMDD: "09-12", crossYear: false, matchDays: [3, 6, 0], baseWeekOffset: 3,
  format: "groups_knockout",
} as LeagueScheduleConfig;
const cSched = schedules.findIndex((s) => s.slug === "brazil_serie_c");
if (cSched < 0) throw new Error("applySerieD: brazil_serie_c missing from leagueSchedules");
schedules.splice(cSched + 1, 0, dSchedule);
writeLike(lsPath, formatSchedules(schedules), lsEol);

// ── pyramids.json ───────────────────────────────────────────────────────────
const pyPath = join(DATA, "pyramids.json");
const pyEol = eolOf(readText(pyPath));
const pyramids = readJson<Pyramids>(pyPath);
const brazil = pyramids["Brazil"];
if (!brazil) throw new Error("applySerieD: no Brazilian pyramid");
brazil.levels = brazil.levels.filter((lv) => !lv.groups.some((g) => g.leagueSlug === SLUG));
const tierC = brazil.levels.find((lv) => lv.groups.some((g) => g.leagueSlug === "brazil_serie_c"));
if (!tierC) throw new Error("applySerieD: Série C not in the pyramid");
// Levels below the Série D (the estaduais pool) are rewritten by applyEstaduais, which runs after this script.
brazil.levels = brazil.levels.filter((lv) => lv.tier <= tierC.tier);
for (const g of tierC.groups) if (g.leagueSlug === "brazil_serie_c") g.relegate = 4;
brazil.levels.push({ tier: tierC.tier + 1, groups: [{ leagueSlug: SLUG, promote: 4, relegate: 0 }] });
writeLike(pyPath, `${JSON.stringify(pyramids, null, 2)}\n`, pyEol);

// ── clubStates.json ─────────────────────────────────────────────────────────
const csPath = join(DATA, "clubStates.json");
const csEol = existsSync(csPath) ? eolOf(readText(csPath)) : "\n";
const states: Record<string, string> = { ...readJson<Record<string, string>>(join(ROOT, "data_process", "curated", "brazilClubStates.json")) };
for (const c of clubs) states[c.id] = c.state;
const sortedStates = Object.fromEntries(Object.entries(states).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
writeLike(csPath, `${JSON.stringify(sortedStates, null, 2)}\n`, csEol);

// ── Integrity and databases.json ────────────────────────────────────────────
const countries = readJson<Record<string, Record<string, unknown>>>(join(DATA, "countries.json"));
const totals = checkWorldIntegrity({
  leagueData: withoutD, schedules, countries, pyramids, squadsDir: SQUADS,
  mayHaveHandZones: (l) => l.source !== "open-football",
});
const dbPath = join(DATA, "databases.json");
const dbEol = eolOf(readText(dbPath));
const databases = readJson<Array<Record<string, unknown>>>(dbPath);
const official = databases.find((d) => d.id === "official-2024");
if (!official) throw new Error("applySerieD: databases.json official-2024 missing");
Object.assign(official, {
  leagues: withoutD.length,
  playableLeagues: withoutD.filter((l) => schedules.some((s) => s.slug === l.slug)).length,
  players: totals.players,
});
writeLike(dbPath, `${JSON.stringify(databases, null, 2)}\n`, dbEol);

// ── Report ──────────────────────────────────────────────────────────────────
const fmt = (l: LineLevels) => LINES.map((k) => `${k} ${l[k].toFixed(2)}`).join(" · ");
console.log(`Série B lines: ${fmt(levelsB)}`);
console.log(`Série C lines: ${fmt(levelsC)}`);
console.log(`Série D lines: ${fmt(levels)}`);
console.log(`Série C minimum: ${JSON.stringify(minC)}`);
console.log(`Série D finances: ${JSON.stringify(finances)}`);
console.log(`world: ${withoutD.length} leagues, ${totals.squads} squads, ${totals.players} players; Série D ${built.length} clubs`);
