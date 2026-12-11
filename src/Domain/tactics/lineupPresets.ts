import type { RosterPlayer } from "@/types/playerTypes";
import type {
  CustomFormation,
  LineupPreset,
  LineupPresetKey,
  LineupPresets,
  SlotInstruction,
  TacticalAxes,
  TacticalStyle,
} from "@/types/tacticsTypes";
import { getFormationSlots } from "@/types/formationSlots";
import type { FormationShape } from "@/types/formationSlots";
import { CUSTOM_FORMATION_ID, parseAxesOverride, parseCustomFormation } from "@/Domain/formation/zones";
import { FORMATION_IDS, formationForTactics } from "@/Domain/matchFormations";
import { parseSlotInstructions, sanitizeSlotInstructions } from "@/Domain/tactics/slotInstructions";
import { remapLineupToFormation } from "@/Domain/lineupHelpers";
import { isRealIsoDate } from "@/Domain/dates";

/** The saved-lineup slots of the formation screen (#84). */
export const LINEUP_PRESET_KEYS: readonly LineupPresetKey[] = ["A", "B", "C", "D", "E", "F"];
/** The slots always offered during a match (the shortcuts under the pitch, "Minhas formações"). */
export const MATCH_PRESET_KEYS: readonly LineupPresetKey[] = ["A", "B", "C", "D"];
/** Slots the manager unlocks for the match with achievement points (tester report, 12.61), once per career. */
export const PRESET_UNLOCK_PRICE: Readonly<Partial<Record<LineupPresetKey, number>>> = { E: 300, F: 600 };

/** True for a slot that can be unlocked with points (E, F). */
export function isUnlockablePreset(key: unknown): key is LineupPresetKey {
  return typeof key === "string" && Object.prototype.hasOwnProperty.call(PRESET_UNLOCK_PRICE, key);
}

/** The slots offered in the match: A to D, then the unlocked ones, in slot order. */
export function matchPresetKeys(unlocked?: readonly LineupPresetKey[]): LineupPresetKey[] {
  return LINEUP_PRESET_KEYS.filter((k) => MATCH_PRESET_KEYS.includes(k) || (isUnlockablePreset(k) && (unlocked ?? []).includes(k)));
}

export function isMatchPreset(key: LineupPresetKey, unlocked?: readonly LineupPresetKey[]): boolean {
  return matchPresetKeys(unlocked).includes(key);
}

/** The first empty slot, or null with all six taken. */
export function firstFreeSlot(presets: LineupPresets): LineupPresetKey | null {
  return LINEUP_PRESET_KEYS.find((k) => !presets[k]) ?? null;
}

/** A copy of a saved line-up in another slot (same name, XI and instructions); nothing changes without the source. */
export function copyPreset(presets: LineupPresets, from: LineupPresetKey, to: LineupPresetKey): LineupPresets {
  const source = presets[from];
  if (!source || from === to) return presets;
  return { ...presets, [to]: structuredClone(source) };
}

const EXPORT_PREFIX = "FMT1:";
/** Longest code accepted on import (a free formation with every instruction is ~1.5 KB). */
export const PRESET_CODE_MAX = 6000;

/**
 * A saved line-up as a code to paste in another save: formation, style, axes, instructions and name. The XI stays
 * out: the players of another save are other people.
 */
export function exportPreset(preset: LineupPreset): string {
  const { lineup: _lineup, savedOn: _savedOn, fromClub: _fromClub, ...rest } = preset;
  const bytes = new TextEncoder().encode(JSON.stringify(rest));
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return EXPORT_PREFIX + btoa(bin);
}

/** The line-up of a pasted code, saved today without an XI; null for anything that is not a valid code. */
export function importPreset(code: string, savedOn: string): LineupPreset | null {
  const text = code.trim();
  if (!text.startsWith(EXPORT_PREFIX) || text.length > PRESET_CODE_MAX) return null;
  try {
    const bin = atob(text.slice(EXPORT_PREFIX.length));
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as unknown;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const parsed = parseLineupPresets({ A: { ...(raw as Record<string, unknown>), lineup: [], savedOn } });
    return parsed.ok ? parsed.value.A ?? null : null;
  } catch {
    return null;
  }
}

const TACTICAL_STYLES: readonly TacticalStyle[] = ["counter_attack", "high_press", "possession", "balanced", "direct_play"];
const MAX_CLUB_NAME = 80;
/** Longest name a saved line-up takes. */
export const PRESET_NAME_MAX = 20;

/** A typed name made safe to store: control characters out, spaces collapsed, cut to the limit; "" = no name. */
export function cleanPresetName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  return raw.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, PRESET_NAME_MAX).trim();
}

/** What a slot is called on screen: the manager's name for it, else its letter. */
export function presetDisplayName(key: LineupPresetKey, preset: Pick<LineupPreset, "name"> | undefined): string {
  return preset?.name || key;
}

/** The presets with one slot renamed ("" clears the name); an empty slot is left alone. */
export function renamePreset(presets: LineupPresets, key: LineupPresetKey, rawName: string): LineupPresets {
  const preset = presets[key];
  if (!preset) return presets;
  const name = cleanPresetName(rawName);
  const { name: _old, ...rest } = preset;
  return { ...presets, [key]: name ? { name, ...rest } : rest };
}

/**
 * The manager's saved tactics follow him to a new club (tester report): formation, instructions, style and axes stay,
 * the XI goes (those players stayed behind; using the preset fills it from the new squad).
 */
export function presetsForNewClub(presets: LineupPresets | undefined, fromClub: string): LineupPresets | undefined {
  const entries = Object.entries(presets ?? {}) as [LineupPresetKey, LineupPreset][];
  if (entries.length === 0) return undefined;
  const out: LineupPresets = {};
  for (const [key, preset] of entries) out[key] = { ...preset, lineup: [], fromClub: (preset.fromClub ?? fromClub).slice(0, MAX_CLUB_NAME) };
  return out;
}

/** What the formation screen holds when the manager saves a preset. */
export interface LineupPresetSource {
  formation: string;
  customFormation?: CustomFormation | null;
  lineup: string[];
  slotInstructions?: (SlotInstruction | null)[];
  tacticalStyle?: TacticalStyle;
  axesOverride?: Partial<TacticalAxes>;
  /** The name the slot already had: saving over it keeps the name. */
  name?: string;
}

/**
 * Builds a preset from the screen state: the formation (the free formation when active), the XI
 * (padded / cut to 11) and the per-slot instructions sanitized for that formation.
 */
export function buildLineupPreset(source: LineupPresetSource, savedOn: string): LineupPreset {
  const custom = source.formation === CUSTOM_FORMATION_ID ? source.customFormation ?? undefined : undefined;
  const formation = formationForTactics({ formation: source.formation, customFormation: custom });
  const lineup = source.lineup.slice(0, 11).map((id) => id ?? "");
  while (lineup.length < 11) lineup.push("");
  const slotInstructions = sanitizeSlotInstructions(formation, source.slotInstructions);
  const name = source.name ? cleanPresetName(source.name) : "";
  return {
    ...(name ? { name } : {}),
    formation: source.formation,
    ...(custom ? { customFormation: custom } : {}),
    lineup,
    ...(slotInstructions.length > 0 ? { slotInstructions } : {}),
    savedOn,
    ...(source.tacticalStyle ? { tacticalStyle: source.tacticalStyle } : {}),
    ...(source.axesOverride && Object.keys(source.axesOverride).length > 0 ? { axesOverride: source.axesOverride } : {}),
  };
}

/**
 * Validates `TacticsSave.lineupPresets` from a PUT body: an object keyed by A/B/C, each entry a
 * preset or `null` (= empty slot). The formation must be a ready-made id or "custom" with a valid
 * free formation; the lineup up to 11 player ids (strings, "" = empty); the instructions are checked
 * against the preset's own formation. `null` clears every preset.
 */
export function parseLineupPresets(raw: unknown): { ok: true; value: LineupPresets } | { ok: false; error: string } {
  if (raw === null) return { ok: true, value: {} };
  if (typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "invalid lineup presets" };
  const out: LineupPresets = {};
  for (const [key, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!LINEUP_PRESET_KEYS.includes(key as LineupPresetKey)) return { ok: false, error: "unknown lineup preset slot" };
    if (entry === null || entry === undefined) continue;
    const parsed = parsePreset(entry);
    if (!parsed.ok) return parsed;
    out[key as LineupPresetKey] = parsed.value;
  }
  return { ok: true, value: out };
}

function parsePreset(raw: unknown): { ok: true; value: LineupPreset } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { ok: false, error: "invalid lineup preset" };
  const src = raw as Record<string, unknown>;
  for (const key of Object.keys(src)) {
    if (!["formation", "customFormation", "lineup", "slotInstructions", "savedOn", "tacticalStyle", "axesOverride", "fromClub", "name"].includes(key)) {
      return { ok: false, error: "invalid lineup preset" };
    }
  }
  const { formation, lineup, savedOn } = src;
  if (typeof formation !== "string") return { ok: false, error: "invalid preset formation" };
  let customFormation: CustomFormation | undefined;
  if (formation === CUSTOM_FORMATION_ID) {
    const parsed = parseCustomFormation(src.customFormation);
    if (!parsed) return { ok: false, error: "invalid preset custom formation" };
    customFormation = parsed;
  } else if (!FORMATION_IDS.includes(formation)) {
    return { ok: false, error: "unknown preset formation" };
  }
  if (!Array.isArray(lineup) || lineup.length > 11 || lineup.some((id) => typeof id !== "string" || id.length > 64)) {
    return { ok: false, error: "invalid preset lineup" };
  }
  const ids = (lineup as string[]).filter(Boolean);
  if (new Set(ids).size !== ids.length) return { ok: false, error: "duplicate player in preset" };
  if (typeof savedOn !== "string" || !isRealIsoDate(savedOn)) return { ok: false, error: "invalid preset date" };
  if (src.tacticalStyle !== undefined && !TACTICAL_STYLES.includes(src.tacticalStyle as TacticalStyle)) {
    return { ok: false, error: "invalid preset style" };
  }
  const axesOverride = src.axesOverride === undefined ? {} : parseAxesOverride(src.axesOverride);
  if (!axesOverride) return { ok: false, error: "invalid preset axes" };
  if (src.fromClub !== undefined && (typeof src.fromClub !== "string" || src.fromClub.length > MAX_CLUB_NAME)) {
    return { ok: false, error: "invalid preset club" };
  }
  if (src.name !== undefined && (typeof src.name !== "string" || src.name.length > PRESET_NAME_MAX || cleanPresetName(src.name) !== src.name || src.name === "")) {
    return { ok: false, error: "invalid preset name" };
  }
  const playFormation = formationForTactics({ formation, customFormation });
  let slotInstructions: (SlotInstruction | null)[] = [];
  if (src.slotInstructions !== undefined) {
    const parsed = parseSlotInstructions(src.slotInstructions, playFormation);
    if (!parsed.ok) return parsed;
    slotInstructions = parsed.value;
  }
  return {
    ok: true,
    value: {
      ...(src.name !== undefined ? { name: src.name as string } : {}),
      formation,
      ...(customFormation ? { customFormation } : {}),
      lineup: [...(lineup as string[])],
      ...(slotInstructions.length > 0 ? { slotInstructions } : {}),
      savedOn,
      ...(src.tacticalStyle !== undefined ? { tacticalStyle: src.tacticalStyle as TacticalStyle } : {}),
      ...(Object.keys(axesOverride).length > 0 ? { axesOverride } : {}),
      ...(src.fromClub !== undefined ? { fromClub: src.fromClub as string } : {}),
    },
  };
}

/** One starter of a preset swapped on use. */
export interface PresetReplacement {
  /** Saved player id (may no longer be in the squad when `reason === "left"`). */
  out: string;
  /** Replacement id; "" when nobody was available (the saved player stays, or the slot is empty). */
  in: string;
  slot: number;
  reason: "injured" | "suspended" | "left";
}

/** Result of using a preset: everything the tactics save takes, plus the swaps made. */
export interface AppliedLineupPreset {
  formation: string;
  customFormation?: CustomFormation;
  lineup: string[];
  slotInstructions: (SlotInstruction | null)[];
  tacticalStyle?: TacticalStyle;
  axesOverride?: Partial<TacticalAxes>;
  replaced: PresetReplacement[];
}

/**
 * Applies a preset to today's squad, keeping exactly the saved starters in their slots (reports 2026-11-16/17): only a
 * saved player who left the squad (sold, loaned out, released) leaves his slot empty (reported with `in: ""`; the match
 * day fills an empty slot). Injured, suspended and called-up starters stay; the match day swaps them. A preset with no starters at all (brought from another club)
 * comes back with `remembered`, the last XI used in its formation, as it was; without one it takes `current` (the
 * XI on screen) into its formation, each player in his best-fit slot, nobody swapped.
 */
export function applyLineupPreset(
  preset: LineupPreset, players: RosterPlayer[], date: string, current: string[] = [], remembered?: string[],
): AppliedLineupPreset {
  const formation = formationForTactics(preset);
  const slots = getFormationSlots(formation as unknown as FormationShape);
  const byId = new Map(players.map((p) => [p.id, p]));
  const replaced: PresetReplacement[] = [];
  const saved = preset.lineup.some(Boolean);
  // No starters saved: the last XI used in this formation, as it was (`TacticsSave.lastLineups`); without one, the XI
  // on screen in this formation.
  const fromMemory = !saved && !!remembered?.some(Boolean);
  const lineup = saved || fromMemory
    ? slots.map((_, i) => (saved ? preset.lineup[i] : remembered![i]) ?? "")
    : remapLineupToFormation(current, slots, players, date).slice(0, slots.length);
  while (lineup.length < slots.length) lineup.push("");

  for (let slot = 0; slot < slots.length; slot++) {
    const id = lineup[slot]!;
    if (!id) continue;
    // Only a player who left the squad leaves his slot (report 2026-11-17: the World Cup call-ups emptied half the XI).
    // An injured, suspended or called-up starter stays: the match day swaps him if he still cannot play.
    if (byId.has(id)) continue;
    lineup[slot] = "";
    if (!saved) continue;
    replaced.push({ out: id, in: "", slot, reason: "left" });
  }
  replaced.sort((a, b) => a.slot - b.slot);

  return {
    formation: preset.formation,
    ...(preset.customFormation ? { customFormation: preset.customFormation } : {}),
    lineup,
    slotInstructions: sanitizeSlotInstructions(formation, preset.slotInstructions),
    ...(preset.tacticalStyle ? { tacticalStyle: preset.tacticalStyle } : {}),
    ...(preset.axesOverride ? { axesOverride: preset.axesOverride } : {}),
    replaced,
  };
}

/**
 * The XI last used in a formation (`TacticsSave.lastLineups`), as it was, for a formation picked again on the formation
 * screen (report 2026-11-17: switching away and back moved the striker to the wing). A player who left the squad
 * leaves his slot empty. Null when the formation has no remembered XI.
 */
export function rememberedLineup(remembered: string[] | undefined, slotCount: number, players: RosterPlayer[]): string[] | null {
  if (!remembered?.some(Boolean)) return null;
  const ids = new Set(players.map((p) => p.id));
  return Array.from({ length: slotCount }, (_, i) => {
    const id = remembered[i] ?? "";
    return id && ids.has(id) ? id : "";
  });
}
