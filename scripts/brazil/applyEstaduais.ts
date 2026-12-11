/**
 * Writes the estaduais pool (`.claude/rules/game/estaduais.md`) into the base world: the real clubs of the 2026 state
 * first divisions that are in none of the four national series (`data_process/curated/brazilEstaduais.json`), as
 * squads of the tier-5 pool league `brazil_estaduais` (format "pool": no games of its own); the league entry (no
 * zones), its schedule, tier 5 of the Brazilian pyramid (the Série D relegates 32 with the matching rel zone, the pool
 * promotes 32), the database counts and `clubStates.json`. Runs right after `applySerieD.ts` (which rewrites the
 * Série D, its zones, the pyramid below the Série C and `clubStates.json`). Idempotent: a second run writes the same
 * bytes.
 *
 *   bun scripts/brazil/applyEstaduais.ts
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSerieDSquad, type LineLevels, type MoneyFields, type SerieDClub } from "@/../scripts/brazil/serieD";
import { lineLevelsPool, poolFinances } from "@/../scripts/brazil/estaduais";
import { formatSchedules } from "@/../scripts/openfootball/leagues";
import { checkWorldIntegrity } from "@/../scripts/world/integrity";
import type { LeagueEntry, SquadFile } from "@/../scripts/world/types";
import { STATE_ORDER } from "@/Domain/groupsKnockout/groupsDraw";
import { ESTADUAIS } from "@/Domain/estaduais/config";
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
const SLUG = ESTADUAIS.POOL_SLUG;
const D_SLUG = ESTADUAIS.SERIE_D_SLUG;
const SERIES = ["brazil_serie_a", "brazil_serie_b", "brazil_serie_c", D_SLUG];
const OUT_DIR = join(SQUADS, SLUG);
const EXCHANGE = ESTADUAIS.EXCHANGE;
const LINES: MainRole[] = ["GK", "Defender", "Midfielder", "Forward"];
const MONEY: (keyof MoneyFields)[] = ["broadcasting", "commercial", "budget", "followers", "score"];

if (/(^|[\\/])src[\\/]Data([\\/]|$)/.test(DATA)) throw new Error("applyEstaduais: refusing to write the runtime copy (src/Data)");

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
const curated = readJson<{ season: string; clubs: SerieDClub[] }>(join(ROOT, "data_process", "curated", "brazilEstaduais.json"));
const clubs = curated.clubs;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const ids = new Set<string>();
for (const c of clubs) {
  if (!/^br_[a-z0-9_]+$/.test(c.id)) throw new Error(`applyEstaduais: bad id ${c.id}`);
  if (ids.has(c.id)) throw new Error(`applyEstaduais: duplicate id ${c.id}`);
  ids.add(c.id);
  if (!STATE_ORDER.includes(c.state)) throw new Error(`applyEstaduais: ${c.id} unknown state ${c.state}`);
  if (!Array.isArray(c.colors) || c.colors.length !== 2 || !c.colors.every((x) => COLOR.test(x)))
    throw new Error(`applyEstaduais: ${c.id} invalid colors`);
  if (!c.name?.trim() || !/^[A-Z]{3}$/.test(c.shortName ?? "") || !c.city?.trim()) throw new Error(`applyEstaduais: ${c.id} missing name/shortName/city`);
  if (c.venue && (!c.venue.name?.trim() || !Number.isInteger(c.venue.capacity) || c.venue.capacity < 500))
    throw new Error(`applyEstaduais: ${c.id} invalid venue`);
}
if (clubs.length < EXCHANGE) throw new Error(`applyEstaduais: ${clubs.length} pool clubs, fewer than the ${EXCHANGE} promoted each year`);

// ── The rest of the world ───────────────────────────────────────────────────
const leagueDirs = readdirSync(SQUADS, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== SLUG).map((d) => d.name).sort();
const otherSquads: { league: string; squad: SquadFile }[] = [];
for (const league of leagueDirs)
  for (const f of readdirSync(join(SQUADS, league)).filter((f) => f.endsWith(".json")).sort())
    otherSquads.push({ league, squad: readJson<SquadFile>(join(SQUADS, league, f)) });
for (const { league, squad } of otherSquads)
  if (ids.has(squad.id)) throw new Error(`applyEstaduais: ${squad.id} already exists in ${league}`);
const normName = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const seriesNames = new Map(otherSquads.filter((s) => SERIES.includes(s.league)).map((s) => [normName(s.squad.name), s.squad.id] as const));
for (const c of clubs)
  if (seriesNames.has(normName(c.name))) throw new Error(`applyEstaduais: ${c.id} "${c.name}" has the name of ${seriesNames.get(normName(c.name))}`);

const leagueData = readJson<LeagueEntry[]>(join(DATA, "leagueData.json"));
const leagueCountry = new Map(leagueData.map((l) => [l.slug, l.country] as const));

// ── Line levels: a share of the Série D ─────────────────────────────────────
const serieD = otherSquads.filter((s) => s.league === D_SLUG);
if (serieD.length === 0) throw new Error("applyEstaduais: no Série D squads (run applySerieD first)");
const levelsD = {} as LineLevels;
for (const line of LINES)
  levelsD[line] = serieD.reduce((s, sq) => s + lineAverage(structuredClone(sq.squad as unknown as Squad), line), 0) / serieD.length;
const levels = lineLevelsPool(levelsD);

// ── Finances: 0.8 × the Série D minimum × tier 5 / tier 4 ───────────────────
const minD = {} as MoneyFields;
for (const k of MONEY) {
  const values = serieD.map((s) => (s.squad.finances as unknown as Record<string, number> | undefined)?.[k]).filter((v): v is number => typeof v === "number");
  if (values.length === 0) throw new Error(`applyEstaduais: Série D has no ${k}`);
  minD[k] = Math.min(...values);
}
const finances = poolFinances(minD);

// ── Names: the Brazilian name book of the world (without the pool itself) ───
const book = buildStaffNameBook(otherSquads.map((s) => ({ country: leagueCountry.get(s.league) ?? "", players: s.squad.players.map((p) => ({ name: p.name, fullName: p.fullName, nationality: p.nationality ?? undefined })) })));
const br = book["Brazil"];
if (!br || br.first.length === 0 || br.last.length === 0) throw new Error("applyEstaduais: no Brazilian name book");
const nameOf = (seed: string) => {
  const rng = mulberry32(seedFrom(`estaduais-name:${seed}`));
  const first = br.first[Math.floor(rng() * br.first.length)]!;
  const last = br.last[Math.floor(rng() * br.last.length)]!;
  return `${first[0]}. ${last}`;
};

// ── Squads ──────────────────────────────────────────────────────────────────
const squadEol = eolOf(readText(join(SQUADS, D_SLUG, readdirSync(join(SQUADS, D_SLUG)).sort()[0]!)));
const built = clubs.map((c) => buildSerieDSquad(c, { levels, finances, nameOf }));
rmSync(OUT_DIR, { recursive: true, force: true });
mkdirSync(OUT_DIR, { recursive: true });
for (const s of built) writeFileSync(join(OUT_DIR, `${s.id}.json`), withEol(`${JSON.stringify(s, null, 2)}\n`, squadEol));

// ── leagueData.json: the pool (no zones) and the Série D rel zone ───────────
const ldPath = join(DATA, "leagueData.json");
const ldEol = eolOf(readText(ldPath));
const relZone = leagueData.find((l) => l.slug === "brazil_serie_a")?.zones?.find((z) => (z as { id: string }).id === "rel");
if (!relZone) throw new Error("applyEstaduais: brazil_serie_a has no rel zone to copy");
const dEntry = leagueData.find((l) => l.slug === D_SLUG);
if (!dEntry) throw new Error("applyEstaduais: brazil_serie_d missing from leagueData");
dEntry.zones = [...(dEntry.zones ?? []).filter((z) => (z as { id: string }).id !== "rel"), { ...relZone, fromEnd: EXCHANGE }] as LeagueEntry["zones"];
const poolEntry: LeagueEntry = {
  slug: SLUG,
  name: "Estaduais",
  country: "Brazil",
  iso2: "BR",
  season: dEntry.season,
  standings: built.map((s) => ({ squadId: s.id, slug: s.slug, name: s.name, colors: s.colors, country: "Brazil" })),
};
const withoutPool = leagueData.filter((l) => l.slug !== SLUG);
withoutPool.splice(withoutPool.findIndex((l) => l.slug === D_SLUG) + 1, 0, poolEntry);
writeLike(ldPath, `${JSON.stringify(withoutPool, null, 2)}\n`, ldEol);

// ── leagueSchedules.json ────────────────────────────────────────────────────
const lsPath = join(DATA, "leagueSchedules.json");
const lsEol = eolOf(readText(lsPath));
const schedules = readJson<LeagueScheduleConfig[]>(lsPath).filter((s) => s.slug !== SLUG);
const poolSchedule: LeagueScheduleConfig = {
  slug: SLUG, seasonStartMMDD: "01-10", seasonEndMMDD: "12-01", crossYear: false, matchDays: [6, 0], baseWeekOffset: 0,
  format: "pool",
};
const dSched = schedules.findIndex((s) => s.slug === D_SLUG);
if (dSched < 0) throw new Error("applyEstaduais: brazil_serie_d missing from leagueSchedules");
schedules.splice(dSched + 1, 0, poolSchedule);
writeLike(lsPath, formatSchedules(schedules), lsEol);

// ── pyramids.json ───────────────────────────────────────────────────────────
const pyPath = join(DATA, "pyramids.json");
const pyEol = eolOf(readText(pyPath));
const pyramids = readJson<Pyramids>(pyPath);
const brazil = pyramids["Brazil"];
if (!brazil) throw new Error("applyEstaduais: no Brazilian pyramid");
const tierD = brazil.levels.find((lv) => lv.groups.some((g) => g.leagueSlug === D_SLUG));
if (!tierD) throw new Error("applyEstaduais: Série D not in the pyramid");
brazil.levels = brazil.levels.filter((lv) => lv.tier <= tierD.tier);
for (const g of tierD.groups) if (g.leagueSlug === D_SLUG) g.relegate = EXCHANGE;
brazil.levels.push({ tier: tierD.tier + 1, groups: [{ leagueSlug: SLUG, promote: EXCHANGE, relegate: 0 }] });
writeLike(pyPath, `${JSON.stringify(pyramids, null, 2)}\n`, pyEol);

// ── clubStates.json ─────────────────────────────────────────────────────────
const csPath = join(DATA, "clubStates.json");
const csEol = eolOf(readText(csPath));
const states: Record<string, string> = readJson<Record<string, string>>(csPath);
for (const c of clubs) states[c.id] = c.state;
const sortedStates = Object.fromEntries(Object.entries(states).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
writeLike(csPath, `${JSON.stringify(sortedStates, null, 2)}\n`, csEol);

// ── Integrity and databases.json ────────────────────────────────────────────
const countries = readJson<Record<string, Record<string, unknown>>>(join(DATA, "countries.json"));
const totals = checkWorldIntegrity({
  leagueData: withoutPool, schedules, countries, pyramids, squadsDir: SQUADS,
  mayHaveHandZones: (l) => l.source !== "open-football",
});
const dbPath = join(DATA, "databases.json");
const dbEol = eolOf(readText(dbPath));
const databases = readJson<Array<Record<string, unknown>>>(dbPath);
const official = databases.find((d) => d.id === "official-2024");
if (!official) throw new Error("applyEstaduais: databases.json official-2024 missing");
Object.assign(official, {
  leagues: withoutPool.length,
  playableLeagues: withoutPool.filter((l) => schedules.some((s) => s.slug === l.slug)).length,
  players: totals.players,
});
writeLike(dbPath, `${JSON.stringify(databases, null, 2)}\n`, dbEol);

// ── Report ──────────────────────────────────────────────────────────────────
const fmt = (l: LineLevels) => LINES.map((k) => `${k} ${l[k].toFixed(2)}`).join(" · ");
console.log(`Série D lines: ${fmt(levelsD)}`);
console.log(`pool lines:    ${fmt(levels)}`);
console.log(`Série D minimum: ${JSON.stringify(minD)}`);
console.log(`pool finances: ${JSON.stringify(finances)}`);
const seriesIds = new Set(otherSquads.filter((s) => SERIES.includes(s.league)).map((s) => s.squad.id));
for (const uf of STATE_ORDER) {
  const series = Object.entries(states).filter(([id, st]) => st === uf && seriesIds.has(id)).length;
  const pool = clubs.filter((c) => c.state === uf).length;
  console.log(`${uf}: series ${series} + pool ${pool} = ${series + pool}${series + pool > ESTADUAIS.MAX_CLUBS ? " (capped at 16)" : ""}`);
}
console.log(`world: ${withoutPool.length} leagues, ${totals.squads} squads, ${totals.players} players; pool ${built.length} clubs`);
