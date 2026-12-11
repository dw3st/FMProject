import { describe, expect, test } from "bun:test";
import type { RosterPlayer } from "@/types/playerTypes";
import { LINEUP_PRESET_KEYS, MATCH_PRESET_KEYS, matchPresetKeys, isUnlockablePreset, copyPreset, exportPreset, firstFreeSlot, importPreset, isMatchPreset, rememberedLineup } from "@/Domain/tactics/lineupPresets";
import type { LineupPreset } from "@/types/tacticsTypes";
import {
  applyLineupPreset, buildLineupPreset, cleanPresetName, parseLineupPresets, PRESET_NAME_MAX, presetDisplayName, type PresetReplacement,
  presetsForNewClub, renamePreset,
} from "@/Domain/tactics/lineupPresets";
import { formationForTactics } from "@/Domain/matchFormations";
import { CUSTOM_FORMATION_ID, snapToZones } from "@/Domain/formation/zones";

const DATE = "2027-03-10";

function player(id: string, position: string, level = 6): RosterPlayer {
  const stats = Object.fromEntries(
    ["passing", "vision", "finishing", "dribbling", "speed", "acceleration", "tackling", "pressing",
      "stamina", "heading", "strength", "reflex", "jump"].map((k) => [k, level]),
  ) as unknown as RosterPlayer["stats"];
  return {
    id, name: `Player ${id}`, positions: [position], age: 26, squadId: "s1", preferredFoot: "right",
    stats, profile: { summary: "", archetype: "test" },
  };
}

const f433 = formationForTactics({ formation: "4-3-3" });
const roles = f433.attacking.map((s) => s.role);
/** Starters: one per 4-3-3 slot (ids s0..s10), plus a bench covering every line. */
const starters = roles.map((role, i) => player(`s${i}`, role, 7));
const bench = [
  player("bGK", "GK", 5), player("bCB", "CB", 5), player("bLB", "LB", 5), player("bCM", "CM", 5),
  player("bST", "ST", 5), player("bRW", "RW", 4),
];
const squad = [...starters, ...bench];
const xi = starters.map((p) => p.id);

describe("presetsForNewClub", () => {
  const preset = {
    formation: "4-3-3", lineup: ["a", "b"], savedOn: "2027-03-01", tacticalStyle: "possession" as const,
    axesOverride: { width: "wide" as const }, slotInstructions: [null, { press: "more" as const }],
  };

  test("keeps the tactic, drops the XI, remembers the first club", () => {
    const moved = presetsForNewClub({ A: preset }, "Arsenal")!;
    expect(moved.A).toEqual({ ...preset, lineup: [], fromClub: "Arsenal" });
    expect(presetsForNewClub(moved, "Chelsea")!.A!.fromClub).toBe("Arsenal");
    expect(presetsForNewClub(undefined, "Arsenal")).toBeUndefined();
    expect(presetsForNewClub({}, "Arsenal")).toBeUndefined();
  });

  test("a moved preset passes validation and keeps style and axes through the PUT", () => {
    const parsed = parseLineupPresets(presetsForNewClub({ A: preset }, "Arsenal"));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value.A).toMatchObject({ tacticalStyle: "possession", axesOverride: { width: "wide" }, fromClub: "Arsenal", lineup: [] });
    expect(parseLineupPresets({ A: { ...preset, tacticalStyle: "nope" } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...preset, fromClub: 5 } }).ok).toBe(false);
  });
});

describe("buildLineupPreset", () => {
  test("keeps formation, XI (padded to 11) and sanitized instructions", () => {
    const lb = roles.indexOf("LB");
    const instructions = Array(11).fill(null);
    instructions[lb] = { variant: "fb_inverted" };
    instructions[0] = { variant: "st_target" }; // GK slot: dropped
    const preset = buildLineupPreset({ formation: "4-3-3", lineup: xi.slice(0, 9), slotInstructions: instructions }, DATE);
    expect(preset.formation).toBe("4-3-3");
    expect(preset.lineup).toHaveLength(11);
    expect(preset.lineup[10]).toBe("");
    expect(preset.slotInstructions?.[lb]).toEqual({ variant: "fb_inverted" });
    expect(preset.slotInstructions?.[0] ?? null).toBeNull();
    expect(preset.customFormation).toBeUndefined();
    expect(preset.savedOn).toBe(DATE);
  });

  test("carries the free formation", () => {
    const custom = { slots: snapToZones(f433.attacking) };
    const preset = buildLineupPreset({ formation: CUSTOM_FORMATION_ID, customFormation: custom, lineup: xi }, DATE);
    expect(preset.customFormation).toEqual(custom);
    // A ready-made formation never keeps a stale free formation.
    expect(buildLineupPreset({ formation: "4-4-2", customFormation: custom, lineup: xi }, DATE).customFormation).toBeUndefined();
  });
});

describe("parseLineupPresets", () => {
  const good = buildLineupPreset({ formation: "4-3-3", lineup: xi }, DATE);

  test("accepts valid presets and null slots", () => {
    const r = parseLineupPresets({ A: good, B: null });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual({ A: good });
    expect(parseLineupPresets(null)).toEqual({ ok: true, value: {} });
  });

  test("rejects bad shapes", () => {
    expect(parseLineupPresets([]).ok).toBe(false);
    expect(parseLineupPresets({ G: good }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, formation: "9-0-1" } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, lineup: [...xi, "extra"] } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, lineup: [1, 2] } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, lineup: ["s1", "s1"] } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, savedOn: "ontem" } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, savedOn: "2027-02-30" } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, lineup: ["x".repeat(65)] } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, extra: 1 } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, formation: CUSTOM_FORMATION_ID } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...good, slotInstructions: [{ variant: "nope" }] } }).ok).toBe(false);
  });

  test("validates the free formation and instructions against the preset's own formation", () => {
    const custom = { slots: snapToZones(f433.attacking) };
    const r = parseLineupPresets({ C: { formation: CUSTOM_FORMATION_ID, customFormation: custom, lineup: xi, savedOn: DATE } });
    expect(r.ok).toBe(true);
    const st = roles.indexOf("ST");
    const list = Array(11).fill(null);
    list[st] = { variant: "fb_inverted" }; // a full-back variant on the striker slot
    expect(parseLineupPresets({ A: { ...good, slotInstructions: list } }).ok).toBe(false);
  });
});

describe("applyLineupPreset", () => {
  test("a fit XI comes back unchanged", () => {
    const preset = buildLineupPreset({ formation: "4-3-3", lineup: xi }, DATE);
    const applied = applyLineupPreset(preset, squad, DATE);
    expect(applied.lineup).toEqual(xi);
    expect(applied.replaced).toEqual([]);
  });

  test("saved starters stay: only departed ones leave their slots; injured, suspended and called-up stay", () => {
    const st = roles.indexOf("ST");
    const cb = roles.indexOf("CB");
    const gk = roles.indexOf("GK");
    const lb = roles.indexOf("LB");
    const injured = { ...starters[st]!, injury: { severity: "light" as const, returnDate: "2027-03-20" } };
    const suspended = { ...starters[cb]!, suspension: { matches: 1 } };
    const calledUp = { ...starters[lb]!, nationalDuty: { nation: "Spain", from: "2027-03-01", until: "2027-03-30" } };
    const changed = new Map([injured, suspended, calledUp].map((p) => [p.id, p]));
    const today = squad
      .filter((p) => p.id !== `s${gk}`) // the goalkeeper left the club
      .map((p) => changed.get(p.id) ?? p);
    const applied = applyLineupPreset(buildLineupPreset({ formation: "4-3-3", lineup: xi }, DATE), today, DATE);

    expect(applied.lineup[gk]).toBe("");
    expect(applied.lineup.filter((_, i) => i !== gk)).toEqual(xi.filter((_, i) => i !== gk));
    const expected: PresetReplacement[] = [{ out: `s${gk}`, in: "", slot: gk, reason: "left" }];
    expect(applied.replaced).toEqual(expected);
  });

  test("a preset with no starters (brought from another club) keeps the XI on screen", () => {
    const applied = applyLineupPreset(buildLineupPreset({ formation: "4-3-3", lineup: [] }, DATE), squad, DATE, xi);
    expect([...applied.lineup].sort()).toEqual([...xi].sort());
    expect(applied.replaced).toEqual([]);
  });

  test("brings back formation, free formation and instructions", () => {
    const custom = { slots: snapToZones(f433.attacking) };
    const lb = roles.indexOf("LB");
    const list = Array(11).fill(null);
    list[lb] = { press: "more" };
    const preset = buildLineupPreset({ formation: CUSTOM_FORMATION_ID, customFormation: custom, lineup: xi, slotInstructions: list }, DATE);
    const applied = applyLineupPreset(preset, squad, DATE);
    expect(applied.formation).toBe(CUSTOM_FORMATION_ID);
    expect(applied.customFormation).toEqual(custom);
    expect(applied.slotInstructions.filter(Boolean)).toEqual([{ press: "more" }]);
  });

  test("an empty slot of the preset stays empty, without a notice", () => {
    const st = roles.indexOf("ST");
    const lineup = [...xi];
    lineup[st] = "";
    const applied = applyLineupPreset(buildLineupPreset({ formation: "4-3-3", lineup }, DATE), squad, DATE);
    expect(applied.lineup[st]).toBe("");
    expect(applied.replaced).toEqual([]);
  });

  test("a preset with no starters comes back with the last XI of its formation, as it was", () => {
    const swapped = [...xi];
    const st = roles.indexOf("ST");
    const gk = roles.indexOf("GK");
    [swapped[st], swapped[gk]] = [swapped[gk]!, swapped[st]!]; // an odd but chosen arrangement
    const applied = applyLineupPreset(buildLineupPreset({ formation: "4-3-3", lineup: [] }, DATE), squad, DATE, [], swapped);
    expect(applied.lineup).toEqual(swapped);
    expect(applied.replaced).toEqual([]);
  });

  test("a starter loaned out (no longer in the squad) leaves his slot empty", () => {
    const lb = roles.indexOf("LB");
    const today = squad.filter((p) => p.id !== `s${lb}`);
    const applied = applyLineupPreset(buildLineupPreset({ formation: "4-3-3", lineup: xi }, DATE), today, DATE);
    expect(applied.lineup[lb]).toBe("");
    expect(applied.replaced).toEqual([{ out: `s${lb}`, in: "", slot: lb, reason: "left" }]);
  });

  test("an injured starter keeps his slot", () => {
    const gk = roles.indexOf("GK");
    const injuredGk = { ...starters[gk]!, injury: { severity: "medium" as const, returnDate: "2027-04-01" } };
    const today = starters.map((p) => (p.id === injuredGk.id ? injuredGk : p));
    const applied = applyLineupPreset(buildLineupPreset({ formation: "4-3-3", lineup: xi }, DATE), today, DATE);
    expect(applied.lineup[gk]).toBe(injuredGk.id);
    expect(applied.replaced).toEqual([]);
  });
});

describe("rememberedLineup", () => {
  test("gives the XI back as it was, with an empty slot for a player who left", () => {
    const remembered = [...xi];
    const today = squad.filter((p) => p.id !== xi[3]);
    const out = rememberedLineup(remembered, 11, today)!;
    expect(out[3]).toBe("");
    expect(out.filter((_, i) => i !== 3)).toEqual(xi.filter((_, i) => i !== 3));
  });
  test("nothing remembered gives null", () => {
    expect(rememberedLineup(undefined, 11, squad)).toBeNull();
    expect(rememberedLineup(Array(11).fill(""), 11, squad)).toBeNull();
  });
});

describe("preset names", () => {
  const base = { formation: "4-3-3", lineup: [], savedOn: "2027-03-01" };
  test("a typed name is cleaned and cut", () => {
    expect(cleanPresetName("  Ataque   total \n")).toBe("Ataque total");
    expect(cleanPresetName("x".repeat(40))).toHaveLength(PRESET_NAME_MAX);
    expect(cleanPresetName(" ‮ ")).toBe("");
  });
  test("renaming sets, replaces and clears the name; an empty slot stays empty", () => {
    const named = renamePreset({ A: base }, "A", " Posse ");
    expect(named.A!.name).toBe("Posse");
    expect(renamePreset(named, "A", "").A).toEqual(base);
    const none = {};
    expect(renamePreset(none, "B", "x")).toBe(none);
  });
  test("the slot is shown by its name, else its letter", () => {
    expect(presetDisplayName("A", { name: "Posse" })).toBe("Posse");
    expect(presetDisplayName("B", {})).toBe("B");
    expect(presetDisplayName("C", undefined)).toBe("C");
  });
  test("saving over a slot keeps its name", () => {
    expect(buildLineupPreset({ formation: "4-4-2", lineup: [], name: "Posse" }, "2027-03-02").name).toBe("Posse");
    expect(buildLineupPreset({ formation: "4-4-2", lineup: [] }, "2027-03-02").name).toBeUndefined();
  });
  test("the route takes a clean name and refuses a dirty or long one", () => {
    const ok = parseLineupPresets({ A: { ...base, name: "Posse" } });
    expect(ok.ok && ok.value.A!.name).toBe("Posse");
    expect(parseLineupPresets({ A: { ...base, name: " Posse" } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...base, name: "" } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...base, name: "x".repeat(PRESET_NAME_MAX + 1) } }).ok).toBe(false);
    expect(parseLineupPresets({ A: { ...base, name: 3 } }).ok).toBe(false);
  });
  test("the name follows the manager to a new club", () => {
    expect(presetsForNewClub({ A: { ...base, name: "Posse" } }, "Arsenal")!.A!.name).toBe("Posse");
  });
});

describe("spare slots, copies and codes (11.2)", () => {
  const base: LineupPreset = { formation: "4-4-2", lineup: ["p1", "p2"], savedOn: "2027-03-01", name: "Ataque total", tacticalStyle: "possession" };

  test("six slots, three of them offered in a match; the first free one", () => {
    expect(LINEUP_PRESET_KEYS).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(MATCH_PRESET_KEYS).toEqual(["A", "B", "C", "D"]);
    expect(isMatchPreset("D")).toBe(true);
    expect(isMatchPreset("E")).toBe(false);
    expect(isMatchPreset("E", ["E"])).toBe(true);
    expect(matchPresetKeys(["F"])).toEqual(["A", "B", "C", "D", "F"]);
    expect(matchPresetKeys(["F", "E", "A" as never])).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(isUnlockablePreset("E")).toBe(true);
    expect(isUnlockablePreset("D")).toBe(false);
    expect(isUnlockablePreset("toString")).toBe(false);
    expect(firstFreeSlot({ A: base, B: base })).toBe("C");
    expect(firstFreeSlot({ A: base, B: base, C: base, D: base, E: base, F: base })).toBeNull();
    expect(parseLineupPresets({ F: base }).ok).toBe(true);
    expect(parseLineupPresets({ G: base }).ok).toBe(false);
  });

  test("a copy is a separate line-up in the other slot", () => {
    const next = copyPreset({ A: base }, "A", "D");
    expect(next.D).toEqual(base);
    expect(next.D).not.toBe(base);
    expect(copyPreset({ A: base }, "B", "D")).toEqual({ A: base });
  });

  test("a code carries the tactic without the XI and comes back valid; junk is refused", () => {
    const code = exportPreset(base);
    expect(code.startsWith("FMT1:")).toBe(true);
    expect(importPreset(code, "2030-01-05")).toEqual({ formation: "4-4-2", lineup: [], savedOn: "2030-01-05", name: "Ataque total", tacticalStyle: "possession" });
    expect(importPreset("hello", "2030-01-05")).toBeNull();
    expect(importPreset("FMT1:!!!", "2030-01-05")).toBeNull();
    expect(importPreset("FMT1:" + btoa(JSON.stringify({ formation: "9-9-9" })), "2030-01-05")).toBeNull();
    expect(importPreset("FMT1:" + btoa(JSON.stringify({ formation: "4-4-2", evil: 1 })), "2030-01-05")).toBeNull();
  });
});
