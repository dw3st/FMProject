import { attrDisplay } from "@/Domain/attributes";
import { useState, useEffect, useMemo, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { TABLE_CELL, TABLE_STYLE } from "@/GameInterface/ui/leagueTableStyle";
import { useTranslation } from "react-i18next";
import { ScreenTitle } from "@/GameInterface/ui/ScreenTitle";
import { ScreenContainer } from "@/GameInterface/ui/ScreenContainer";
import { updateSaveFormation, updateSaveTacticalStyle, saveFormationAndTactics } from "@/GameInterface/gameSession";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { getFormationSlots } from "@/types/formationSlots";
import type { FormationSlot, FormationShape } from "@/types/formationSlots";
import { PITCH_LENGTH, PITCH_WIDTH } from "@/GameEngine/Domain/pitch";
import { useDragDrop, DragGhost } from "@/GameInterface/Components/useDragDrop";
import type { DragSource, DropTarget } from "@/GameInterface/Components/useDragDrop";
import { dropOnLineup } from "@/Domain/formation/lineupDrop";
import {
  CUSTOM_FORMATION_ID,
  ZONE_COLS,
  ZONE_ROWS,
  customShape,
  customToFormation,
  slotForZone,
  snapToZones,
  validateCustomFormation,
  zoneCenter,
  zoneRole,
} from "@/Domain/formation/zones";
import { FORMATION_IDS, formationForTactics } from "@/Domain/matchFormations";
import {
  TACTICAL_STYLE_OPTIONS,
  DEFAULT_TACTICAL_STYLE,
  getTacticalStyleMeta,
  hasAxesOverride,
} from "@/types/tacticsTypes";
import type { TacticalStyle, TacticsSave, TacticalAxes, CustomFormation, CustomFormationSlot, SlotInstruction, LineupPresetKey, LineupPresets } from "@/types/tacticsTypes";
import { applyLineupPreset, buildLineupPreset, renamePreset, copyPreset, importPreset, rememberedLineup } from "@/Domain/tactics/lineupPresets";
import { lastLineupFor } from "@/Domain/tactics/lastLineups";
import { LineupPresetsPanel, type PresetSwapLine } from "@/GameInterface/Components/LineupPresetsPanel";
import type { LeagueData, RosterPlayer, Squad } from "@/types/playerTypes";
import { getDetailedPositionColor, positionLabel, positionLabelColor } from "@/GameInterface/positionHelpers";
import { PlayerFace, playerInitials } from "@/GameInterface/Components/PlayerFace";
import { ClubLogo, squadLogoUrl } from "@/GameInterface/Components/ClubLogo";
import { aptitudeFor, preferredRole, slotValue, type Aptitude } from "@/Domain/positions/positionAptitude";
import { sortBenchByPosition } from "@/Domain/positions/positionLineup";

/** Aptitudes that deserve a warning on the formation screen. */
const isPoorFit = (apt: Aptitude) => apt === "training" || apt === "unsuitable";

const APT_DOT: Record<Aptitude, string> = {
  natural: "bg-chart-2",
  apt: "bg-chart-2",
  training: "bg-chart-4",
  unsuitable: "bg-destructive",
};
import { ratingTextClass10 } from "@/GameInterface/scoreColors";
import { LoadIndicator } from "@/GameInterface/Components/LoadIndicator";
import {
  autoFillLineupWithFitness,
  withoutUnregisteredStarters,
  buildSlotAlignedLineup,
  remapLineupToFormation,
  ROTATION_FITNESS_OPTIONS,
} from "@/Domain/lineupHelpers";
import { isSuspended, isUnavailable } from "@/Domain/discipline/discipline";
import { Icon } from "@/GameInterface/Icons";
import { Chip } from "@/GameInterface/ui/Chip";
import { OptionChips } from "@/GameInterface/ui/OptionChips";
import { SetPieceTakersPanel } from "@/GameInterface/Components/SetPieceTakersPanel";
import { FamiliarityBars } from "@/GameInterface/Components/FamiliarityBars";
import { predictability } from "@/Domain/study/study";
import { SlotInstructionChips, useInstructionShort } from "@/GameInterface/Components/SlotInstructionChips";
import { fetchRegistration } from "@/GameInterface/Squad/registrationApi";
import { competitionName, nationalityDisplayName } from "@/Domain/world/labels";
import { nationalityFlagCode, nationalTeamFlagCode } from "@/Domain/world/nationalityFlag";
import { Flag } from "@/GameInterface/Components/Flag";
import { energyBarClass } from "@/GameInterface/Components/SubsPitchView";
import { getEnergyColor, PlayerTipBody, ROW_TIP_H, ROW_TIP_W } from "@/GameInterface/Components/PlayerTipBody";
import { spreadMarkers } from "@/Domain/formation/pitchMarkers";
import { gameArtUrl, newVisualOn } from "@/Domain/art/paintedFaces";
import { navigate, useRoute } from "@/GameInterface/router/navigation";
import { SegmentedTabs } from "@/GameInterface/ui/SegmentedTabs";
import { TeamInstructionsPanel, type InstructionsValue } from "@/GameInterface/Tactics/TeamInstructionsPanel";

/** Painted pitch behind the formation board (data_process/assets/formation_art.py, FLUX-refined). */
const PITCH_BOARD = "formation/pitch-board.webp";

interface FormationOption {
  id: string;
}

const DEFAULT_FORMATION = "4-3-3";

/** English fallback. UI prefers the i18n key `formations.blurbs.<id>` when available. */
const FORMATION_BLURBS: Record<string, string> = {
  "4-3-3": "Three forwards up top with midfield control and defensive stability.",
  "4-4-2": "Paired strikers backed by a balanced flat four across midfield.",
  "3-5-2": "Five midfielders dominate possession with wing-backs providing width.",
};


const APT_RANK: Record<Aptitude, number> = { natural: 3, apt: 2, training: 1, unsuitable: 0 };

/** Where the national Formation screen's players come from (`nationalTacticsSquad`). */
type NationalSquadSource = "active" | "next" | "last";

/**
 * The Formation screen. A manager who also coaches a national team gets the switch "Clube | Seleção" on top
 * (`?team=national` opens the national side): the same board over the national squad and the national tactics.
 */
export function FormationScreen() {
  const { save } = useGameSave();
  const route = useRoute();
  const nationalTeamId = save?.season?.nationalTeamId ?? null;
  const national = !!nationalTeamId && new URLSearchParams(route.search).get("team") === "national";
  // One board per side: every piece of state (XI, draft, selection) starts again on a switch.
  return <FormationBoard key={national ? "national" : "club"} national={national} nationalTeamId={nationalTeamId} />;
}

function FormationBoard({ national, nationalTeamId }: { national: boolean; nationalTeamId: string | null }) {
  const { t, i18n } = useTranslation();
  const { session, squad: clubSquad, save, loading: saveLoading, mergeSession, currentDate, fixtures } = useGameSave();
  // National side (12.2): the squad of the call-up and the stored formation / style come from the national routes;
  // the club side keeps reading the session, as always.
  const [natSquad, setNatSquad] = useState<{ squad: Squad; source: NationalSquadSource; nation: string } | null>(null);
  const [natCurrent, setNatCurrent] = useState<{ formation: string; tactical_style: TacticalStyle } | null>(null);
  const squad = national ? natSquad?.squad ?? null : clubSquad;
  const tacticsUrl = session
    ? national ? `/api/saves/${session.saveId}/national/coach/tactics` : `/api/saves/${session.saveId}/tactics`
    : "";
  useEffect(() => {
    if (!national || !session?.saveId) return;
    let live = true;
    fetch(`/api/saves/${session.saveId}/national/coach/squad`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { squad: Squad; source: NationalSquadSource; nation: string }) => { if (live) setNatSquad(d); })
      // No national team any more (sacked, resigned): back to the club's board.
      .catch(() => { if (live) navigate("/formation", { replace: true }); });
    return () => { live = false; };
  }, [national, session?.saveId]);

  /** PUT to the national tactics; the stored formation and style follow the answer. */
  async function putNational(body: Partial<TacticsSave>): Promise<TacticsSave> {
    const res = await fetch(tacticsUrl, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error("Failed to save");
    const saved = (await res.json()) as TacticsSave;
    setNatCurrent({ formation: saved.formation, tactical_style: saved.tactical_style });
    return saved;
  }
  /** Formation + style + XI (and what comes with them) to the side on screen. */
  async function storeTactics(config: Parameters<typeof saveFormationAndTactics>[1]) {
    if (national) await putNational(config);
    else mergeSession(await saveFormationAndTactics(session!.saveId, config));
  }
  // Registration (`.claude/rules/game/registration.md`): a player not registered for the competition of the next
  // match is no option: out of the bench list and the auto-fill. A saved starter stays with a badge (the XI is shared
  // by every competition) and the match-day swap replaces him, with a warning.
  const nextCompetition = useMemo(() => {
    const clubId = clubSquad?.id;
    if (!clubId || national) return null;
    return fixtures
      .filter((f) => !f.played && f.date >= (currentDate ?? "") && (f.home === clubId || f.away === clubId))
      .sort((a, b) => a.date.localeCompare(b.date))[0]?.competition ?? null;
  }, [fixtures, currentDate, clubSquad?.id, national]);
  const [unregistered, setUnregistered] = useState<{ competition: string; ids: Set<string>; foreign: Set<string>; maxForeign: number | null } | null>(null);
  const [regLeagues, setRegLeagues] = useState<LeagueData[]>([]);
  useEffect(() => {
    if (!session?.saveId || !nextCompetition) {
      setUnregistered(null);
      return;
    }
    let live = true;
    fetchRegistration(session.saveId)
      .then((d) => {
        const comp = d.competitions.find((c) => c.slug === nextCompetition);
        if (live) setUnregistered(comp ? {
          competition: comp.slug,
          ids: new Set(comp.rows.filter((r) => !r.registered).map((r) => r.id)),
          foreign: new Set(comp.rows.filter((r) => r.registered && r.foreign).map((r) => r.id)),
          maxForeign: comp.rule.maxForeignMatchday ?? null,
        } : null);
      })
      .catch(() => { if (live) setUnregistered(null); });
    void fetch("/api/leagues")
      .then((r) => (r.ok ? r.json() : []))
      .then((d: LeagueData[]) => { if (live) setRegLeagues(Array.isArray(d) ? d : []); })
      .catch(() => {});
    return () => { live = false; };
  }, [session?.saveId, nextCompetition]);
  const registeredOnly = (players: RosterPlayer[]) => (unregistered ? players.filter((p) => !unregistered.ids.has(p.id)) : players);
  // Today's man-marking (chosen in the match preview): the marker slots show a target icon.
  const markedSlots = new Set(
    !national && save?.matchMarking && save.matchMarking.date === currentDate ? save.matchMarking.marks.map((m) => m.slot) : [],
  );
  const [formations, setFormations] = useState<FormationOption[]>([]);
  const [baseSlots, setSlots] = useState<FormationSlot[]>([]);
  const [attacking, setAttacking] = useState<{ role: string; x: number; y: number }[]>([]);
  const [savedLineup, setSavedLineup] = useState<string[]>([]);
  /** The XI as stored in tactics.json (or auto-filled on first load): `savedLineup` differs once edited. */
  const [persistedLineup, setPersistedLineup] = useState<string[]>([]);
  const [customFormation, setCustomFormation] = useState<CustomFormation | null>(null);
  const [axesOverride, setAxesOverride] = useState<Partial<TacticalAxes> | undefined>(undefined);
  /** Team instructions and the saved mentality (stage 20). */
  const [instructions, setInstructions] = useState<InstructionsValue>({});
  /** The pitch shows the shape with the ball or without it (stage 20). */
  const [pitchPhase, setPitchPhase] = useState<"in" | "out">("in");
  const [defending, setDefending] = useState<{ role: string; x: number; y: number }[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<{ slot: CustomFormationSlot; playerId: string }[] | null>(null);
  const [assistantRotation, setAssistantRotation] = useState(false);
  const [rotationFitness, setRotationFitness] = useState(75);
  const [updating, setUpdating] = useState(false);
  const [tacticsUpdating, setTacticsUpdating] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [sideTab, setSideTab] = useState<"players" | "instructions">("players");
  const [lineupReady, setLineupReady] = useState(false);
  /** Per-slot player instructions (role variant / pressing), index = slot. */
  const [slotInstructions, setSlotInstructions] = useState<(SlotInstruction | null)[]>([]);
  const [instructionError, setInstructionError] = useState(false);
  const instructionShort = useInstructionShort();
  /** Saved lineups (#84). */
  const [lineupPresets, setLineupPresets] = useState<LineupPresets>({});
  const [presetBusy, setPresetBusy] = useState(false);
  // E and F slots for the match, unlocked with achievement points (report cb533464).
  const [presetSlots, setPresetSlots] = useState<{ unlocked: LineupPresetKey[]; points: number | null }>({ unlocked: [], points: null });
  useEffect(() => {
    if (!session) return;
    fetch(`/api/saves/${session.saveId}/preset-slots`)
      .then((r) => (r.ok ? (r.json() as Promise<{ unlocked: LineupPresetKey[]; points: number }>) : null))
      .then((d) => { if (d) setPresetSlots({ unlocked: d.unlocked, points: d.points }); })
      .catch(() => undefined);
  }, [session?.saveId]);
  async function handleUnlockPreset(key: LineupPresetKey) {
    if (!session) return;
    setPresetBusy(true);
    try {
      const res = await fetch(`/api/saves/${session.saveId}/preset-slots`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (res.ok) {
        const d = (await res.json()) as { unlocked: LineupPresetKey[]; points: number };
        setPresetSlots({ unlocked: d.unlocked, points: d.points });
      }
    } finally {
      setPresetBusy(false);
    }
  }
  const [presetError, setPresetError] = useState(false);
  const [presetSwaps, setPresetSwaps] = useState<{ key: LineupPresetKey; lines: PresetSwapLine[] } | null>(null);

  const formationId = (national ? natCurrent?.formation : session?.formation) ?? DEFAULT_FORMATION;

  // While editing the formation the pitch and the lineup come from the draft.
  const draftSlots = useMemo(
    () =>
      draft
        ? getFormationSlots({ id: "draft", attacking: draft.map((d) => d.slot) } as FormationShape)
        : null,
    [draft],
  );
  const slots = editing && draftSlots ? draftSlots : baseSlots;
  // Without the ball (stage 20): the same slots, drawn where the formation defends.
  const pitchSlots = useMemo(() => {
    if (editing || pitchPhase === "in" || !defending || defending.length !== baseSlots.length) return slots;
    return getFormationSlots({ id: formationId, attacking: defending } as FormationShape);
  }, [editing, pitchPhase, defending, baseSlots.length, slots, formationId]);
  // A starter not registered for the next match is not shown in the XI: the match day would replace him anyway.
  // The stored XI only changes when the manager saves, since it also serves the competitions he is registered for.
  const shownLineup = useMemo(
    () => squad && unregistered ? withoutUnregisteredStarters(baseSlots, savedLineup, squad.players, currentDate, unregistered.ids) : savedLineup,
    [baseSlots, savedLineup, squad, currentDate, unregistered],
  );
  const lineup = editing && draft ? draft.map((d) => d.playerId) : shownLineup;
  const validation = editing && draft ? validateCustomFormation(draft.map((d) => d.slot)) : null;

  /** A lineup that is now the stored one (loaded, saved, or applied from a preset). */
  function commitLineup(ids: string[]) {
    setSavedLineup(ids);
    setPersistedLineup(ids);
  }

  const pad11 = (ids: string[]) => Array.from({ length: 11 }, (_, i) => ids[i] ?? "");
  const lineupDirty = pad11(editing && draft ? lineup : savedLineup).join("|") !== pad11(persistedLineup).join("|");

  function setLineup(next: string[]) {
    if (editing && draft) setDraft(draft.map((d, i) => ({ ...d, playerId: next[i] ?? "" })));
    else setSavedLineup(next);
  }

  const { drag, dragProps, consumeClick } = useDragDrop(handleDrop);

  useEffect(() => {
    if (!saveLoading && !session) {
      navigate("/new-game");
    }
  }, [saveLoading, session]);

  useEffect(() => {
    if (!session) return;
    fetch(tacticsUrl)
      .then((r) => r.json())
      .then((t: TacticsSave) => {
        if (t.lineup?.length) commitLineup(t.lineup);
        setCustomFormation(t.customFormation ?? null);
        setAxesOverride(t.axesOverride);
        setInstructions({ teamInstructions: t.teamInstructions, mentality: t.mentality });
        setAssistantRotation(t.assistantRotation === true);
        setRotationFitness(t.assistantRotationFitness ?? 75);
        setLineupPresets(t.lineupPresets ?? {});
        if (national) setNatCurrent({ formation: t.formation, tactical_style: t.tactical_style });
        else mergeSession({
          formation: t.formation,
          tactical_style: t.tactical_style,
        });
        setLineupReady(true);
      })
      .catch(() => { setLineupReady(true); });
  }, [session?.saveId, mergeSession, tacticsUrl]);

  // Slot instructions follow the formation: the server sanitizes them when the formation changes.
  useEffect(() => {
    if (!session) return;
    let alive = true;
    fetch(tacticsUrl)
      .then((r) => r.json())
      .then((t: TacticsSave | null) => { if (alive) setSlotInstructions(t?.slotInstructions ?? []); })
      .catch(() => {});
    return () => { alive = false; };
  }, [session?.saveId, formationId, customFormation, tacticsUrl]);

  async function handleInstruction(slot: number, next: SlotInstruction | null) {
    if (!session) return;
    const prev = slotInstructions;
    const list = [...prev];
    while (list.length <= slot) list.push(null);
    list[slot] = next;
    setSlotInstructions(list);
    setInstructionError(false);
    try {
      const res = await fetch(tacticsUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotInstructions: list }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const saved = (await res.json()) as TacticsSave;
      setSlotInstructions(saved.slotInstructions ?? []);
    } catch {
      setSlotInstructions(prev);
      setInstructionError(true);
    }
  }

  // ── Saved lineups (#84) ─────────────────────────────────────────────────────

  async function putPresets(next: LineupPresets) {
    if (!session) return;
    setPresetBusy(true);
    setPresetError(false);
    try {
      const res = await fetch(tacticsUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lineupPresets: next }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const saved = (await res.json()) as TacticsSave;
      setLineupPresets(saved.lineupPresets ?? {});
    } catch {
      setPresetError(true);
    } finally {
      setPresetBusy(false);
    }
  }

  function handleSavePreset(key: LineupPresetKey) {
    if (editing) return;
    const preset = buildLineupPreset(
      { formation: formationId, customFormation, lineup: editing && draft ? lineup : savedLineup, slotInstructions, tacticalStyle: activeStyle, axesOverride, name: lineupPresets[key]?.name },
      currentDate,
    );
    void putPresets({ ...lineupPresets, [key]: preset });
  }

  function handleRenamePreset(key: LineupPresetKey, name: string) {
    const next = renamePreset(lineupPresets, key, name);
    if (next !== lineupPresets) void putPresets(next);
  }

  function handleCopyPreset(from: LineupPresetKey, to: LineupPresetKey) {
    const next = copyPreset(lineupPresets, from, to);
    if (next !== lineupPresets) void putPresets(next);
  }

  /** A pasted code into a slot; false when the code is not a saved line-up. */
  function handleImportPreset(key: LineupPresetKey, code: string): boolean {
    const preset = importPreset(code, currentDate);
    if (!preset) return false;
    void putPresets({ ...lineupPresets, [key]: preset });
    return true;
  }

  function handleDeletePreset(key: LineupPresetKey) {
    const next: LineupPresets = { ...lineupPresets };
    delete next[key];
    void putPresets(next);
  }

  /** Uses a preset: formation, XI and instructions are saved at once; a saved starter who cannot play leaves his slot empty. */
  async function handleUsePreset(key: LineupPresetKey) {
    const preset = lineupPresets[key];
    if (!session || !squad || !preset || editing || updating || saveStatus === "saving") return;
    setPresetBusy(true);
    setPresetError(false);
    try {
      // A preset with no starters comes back with the last XI used in its formation (report 2026-11-16).
      const stored = preset.lineup.some(Boolean) ? null : ((await (await fetch(tacticsUrl)).json()) as TacticsSave | null);
      const applied = applyLineupPreset(preset, squad.players, currentDate, savedLineup, lastLineupFor(stored?.lastLineups, preset.formation, preset.customFormation));
      await storeTactics({
        formation: applied.formation,
        tactical_style: applied.tacticalStyle ?? activeStyle,
        lineup: applied.lineup,
        slotInstructions: applied.slotInstructions,
        // A preset that remembers its style brings its axes too ({} clears the ones on screen).
        ...(applied.tacticalStyle ? { axesOverride: applied.axesOverride ?? {} } : {}),
        ...(applied.customFormation ? { customFormation: applied.customFormation } : {}),
      });
      if (applied.customFormation) setCustomFormation(applied.customFormation);
      if (applied.tacticalStyle) setAxesOverride(applied.axesOverride);
      // Slots of the applied formation first, so the new XI never shows on the old shape.
      const appliedFormation = formationForTactics(applied);
      setAttacking(appliedFormation.attacking);
      setSlots(getFormationSlots(appliedFormation as unknown as FormationShape));
      commitLineup(applied.lineup);
      setSlotInstructions(applied.slotInstructions);
      setSelectedSlotIdx(null);
      const nameOf = (id: string) => squad.players.find((p) => p.id === id)?.name;
      setPresetSwaps({
        key,
        lines: applied.replaced.map((r) => ({
          outName: nameOf(r.out) ?? t("formations.presets.unknownPlayer"),
          inName: r.in ? nameOf(r.in) ?? "—" : "",
          reason: r.reason,
        })),
      });
    } catch {
      setPresetError(true);
    } finally {
      setPresetBusy(false);
    }
  }

  // Auto-fill lineup when no saved lineup exists and both slots and squad are available.
  useEffect(() => {
    if (!lineupReady || !squad || baseSlots.length === 0 || savedLineup.length > 0) return;
    commitLineup(autoFillLineupWithFitness(baseSlots, registeredOnly(squad.players), currentDate));
  }, [lineupReady, baseSlots, squad, savedLineup.length, currentDate]);

  useEffect(() => {
    fetch("/api/formations")
      .then((r) => r.json())
      .then((data: FormationOption[]) => setFormations(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!formationId) return;
    if (formationId === CUSTOM_FORMATION_ID) {
      if (!customFormation) return;
      const f = customToFormation(customFormation);
      setAttacking(f.attacking);
      setDefending(f.defending ?? null);
      setSlots(getFormationSlots(f as unknown as FormationShape));
      return;
    }
    fetch(`/api/formations/${formationId}`)
      .then((r) => r.json())
      .then((data: { id: string; attacking: { role: string; x: number; y: number }[]; defending?: { role: string; x: number; y: number }[] }) => {
        setAttacking(data.attacking);
        setDefending(data.defending ?? null);
        setSlots(getFormationSlots(data));
      })
      .catch(() => setSlots([]));
  }, [formationId, customFormation]);

  useEffect(() => {
    if (selectedSlotIdx === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setSelectedSlotIdx(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedSlotIdx]);

  async function handleSelectFormation(id: string) {
    if (!session || id === formationId || updating) return;
    setPresetSwaps(null);
    setUpdating(true);
    try {
      // Resolve the target slots so the current XI follows its best-fit slots in the new shape.
      let nextSlots: FormationSlot[] | null = null;
      try {
        if (id === CUSTOM_FORMATION_ID) {
          if (customFormation) nextSlots = getFormationSlots(customToFormation(customFormation) as unknown as FormationShape);
        } else {
          const data = (await (await fetch(`/api/formations/${id}`)).json()) as { id: string; attacking: { role: string; x: number; y: number }[] };
          nextSlots = getFormationSlots(data);
        }
      } catch {
        nextSlots = null;
      }
      if (nextSlots && squad && savedLineup.length > 0) {
        // A formation used before comes back with its own XI, as it was (report 2026-11-17); a new one takes the XI on
        // screen, each player in his best-fit slot.
        let remembered: string[] | undefined;
        if (!national) {
          try {
            remembered = lastLineupFor(
              ((await (await fetch(tacticsUrl)).json()) as TacticsSave | null)?.lastLineups,
              id,
              id === CUSTOM_FORMATION_ID ? customFormation : null,
            );
          } catch {
            remembered = undefined;
          }
        }
        const remapped = rememberedLineup(remembered, nextSlots.length, squad.players)
          ?? remapLineupToFormation(savedLineup, nextSlots, squad.players, currentDate);
        await storeTactics({
          formation: id,
          tactical_style: activeStyle,
          lineup: remapped,
          ...(id === CUSTOM_FORMATION_ID && customFormation ? { customFormation } : {}),
        });
        commitLineup(remapped);
      } else if (national) {
        await putNational({ formation: id });
      } else {
        const updated = await updateSaveFormation(session.saveId, id);
        mergeSession(updated);
      }
    } finally {
      setUpdating(false);
    }
  }

  async function handleStyleChange(style: TacticalStyle) {
    if (!session || tacticsUpdating) return;
    if (activeStyle === style && !hasAxesOverride(style, axesOverride) && !instructions.teamInstructions) return;
    setTacticsUpdating(true);
    try {
      if (national) {
        // Picking a style fills the four axes again, as in the club.
        await putNational({ tactical_style: style, axesOverride: {}, teamInstructions: null as never });
        setAxesOverride(undefined);
        setInstructions((v) => ({ mentality: v.mentality }));
      } else {
        const updated = await updateSaveTacticalStyle(session.saveId, style);
        setAxesOverride(undefined);
        setInstructions((v) => ({ mentality: v.mentality }));
        mergeSession(updated);
      }
    } finally {
      setTacticsUpdating(false);
    }
  }

  /**
   * Team instructions and the saved mentality (stage 20): the panel sends only what differs from the style's
   * template; the old axes edits are folded into the instructions on the first change.
   */
  async function handleInstructions(next: InstructionsValue) {
    if (!session) return;
    const prev = { instructions, axesOverride };
    setInstructions(next);
    setAxesOverride(undefined);
    try {
      const res = await fetch(tacticsUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamInstructions: next.teamInstructions ?? null, mentality: next.mentality ?? 0, axesOverride: {} }),
      });
      if (!res.ok) { setInstructions(prev.instructions); setAxesOverride(prev.axesOverride); }
    } catch {
      setInstructions(prev.instructions);
      setAxesOverride(prev.axesOverride);
    }
  }

  // ── Formation editor (zone grid) ───────────────────────────────────────────

  function startEditing() {
    if (!squad) return;
    const base: CustomFormationSlot[] =
      formationId === CUSTOM_FORMATION_ID && customFormation ? customFormation.slots : snapToZones(attacking);
    if (base.length !== 11) return;
    setPresetSwaps(null);
    setDraft(base.map((slot, i) => ({ slot, playerId: shownLineup[i] ?? "" })));
    setEditing(true);
    setSelectedSlotIdx(null);
  }

  function cancelEditing() {
    setEditing(false);
    setDraft(null);
    setSelectedSlotIdx(null);
  }

  function moveDraftSlot(index: number, row: number, col: number) {
    if (!draft) return;
    const target = slotForZone(row, col);
    if (!target || index < 0 || index >= draft.length) return;
    const taken = draft.some((d, i) => i !== index && d.slot.x === target.x && d.slot.y === target.y);
    if (taken) return;
    setDraft(draft.map((d, i) => (i === index ? { ...d, slot: target } : d)));
  }

  async function applyEditing() {
    if (!draft || !session || validation?.ok !== true || saveStatus === "saving") return;
    // Canonical slot order (goalkeeper first, then depth, then left to right); the lineup follows.
    const sorted = [...draft].sort((a, b) => a.slot.x - b.slot.x || a.slot.y - b.slot.y);
    const custom: CustomFormation = { slots: sorted.map((d) => d.slot) };
    const ids = sorted.map((d) => d.playerId);
    setSaveStatus("saving");
    try {
      await storeTactics({
        formation: CUSTOM_FORMATION_ID,
        tactical_style: activeStyle,
        lineup: ids,
        customFormation: custom,
      });
      setCustomFormation(custom);
      commitLineup(ids);
      setEditing(false);
      setDraft(null);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch {
      setSaveStatus("idle");
    }
  }

  // ── Drag and drop ──────────────────────────────────────────────────────────

  function handleDrop(source: DragSource, target: DropTarget) {
    if (target.kind === "zone") {
      if (editing && source.kind === "slot") moveDraftSlot(Number(source.key), target.row, target.col);
      return;
    }
    if (target.kind === "empty") return;
    const from = source.kind === "slot" ? { kind: "slot" as const, index: Number(source.key) } : { kind: "bench" as const, playerId: source.key };
    const to = target.kind === "slot" ? { kind: "slot" as const, index: target.index } : { kind: "bench" as const, playerId: target.playerId };
    const next = dropOnLineup(lineup, from, to, (id) => {
      const p = squad?.players.find((x) => x.id === id);
      return p ? isUnavailable(p, currentDate) : false;
    });
    if (next) {
      setLineup(next);
      setSelectedSlotIdx(null);
    }
  }

  async function handleAssistantRotation(next: boolean) {
    if (!session) return;
    setAssistantRotation(next);
    try {
      const res = await fetch(tacticsUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assistantRotation: next }),
      });
      if (!res.ok) setAssistantRotation(!next);
    } catch {
      setAssistantRotation(!next);
    }
  }

  async function handleRotationFitness(next: number) {
    if (!session) return;
    const before = rotationFitness;
    setRotationFitness(next);
    try {
      const res = await fetch(tacticsUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assistantRotationFitness: next }),
      });
      if (!res.ok) setRotationFitness(before);
    } catch {
      setRotationFitness(before);
    }
  }

  function handleAutoFill() {
    if (!squad || slots.length === 0 || editing) return;
    setPresetSwaps(null);
    setLineup(autoFillLineupWithFitness(slots, registeredOnly(squad.players), currentDate));
    setSelectedSlotIdx(null);
  }

  async function handleSave() {
    if (!session || saveStatus === "saving" || !squad) return;
    setPresetSwaps(null);
    setSaveStatus("saving");
    try {
      const starting11Ids = [...lineup];
      while (starting11Ids.length < 11) starting11Ids.push("");
      const toSave = starting11Ids.slice(0, 11);
      await storeTactics({
        formation:      formationId,
        tactical_style: activeStyle,
        lineup:         toSave,
      });
      commitLineup(toSave);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    } catch {
      setSaveStatus("idle");
    }
  }

  function handleSlotClick(slotIdx: number) {
    if (consumeClick()) return;
    if (selectedSlotIdx === null) {
      setSelectedSlotIdx(slotIdx);
    } else if (selectedSlotIdx === slotIdx) {
      setSelectedSlotIdx(null);
    } else {
      // Another slot: move the selection there (its instructions open). Swapping is by dragging.
      setSelectedSlotIdx(slotIdx);
    }
  }

  function handleAssignPlayer(player: RosterPlayer) {
    if (consumeClick()) return;
    if (selectedSlotIdx === null) return;
    if (isUnavailable(player, currentDate)) return;
    const newLineup = [...lineup];
    while (newLineup.length <= selectedSlotIdx) newLineup.push("");
    // If player is already in lineup, swap positions
    const existingIdx = newLineup.indexOf(player.id);
    if (existingIdx !== -1) {
      newLineup[existingIdx] = newLineup[selectedSlotIdx] ?? "";
    }
    newLineup[selectedSlotIdx] = player.id;
    setLineup(newLineup);
    setSelectedSlotIdx(null);
  }

  const activeStyle: TacticalStyle = (national ? natCurrent?.tactical_style : session?.tactical_style) ?? DEFAULT_TACTICAL_STYLE;

  const shapeLabel =
    editing && draft
      ? customShape(draft.map((d) => d.slot))
      : formationId === CUSTOM_FORMATION_ID && customFormation
        ? customShape(customFormation.slots)
        : formationId;
  const parts = shapeLabel.split("-").map(Number);
  const defenders = parts[0] ?? 0;
  const forwards = parts[parts.length - 1] ?? 0;
  const midfielders = parts.slice(1, -1).reduce((a, b) => a + b, 0);
  const dropHover = drag?.over ?? null;
  const occupiedZones = new Set(
    (draft ?? []).map((d) => {
      for (let r = 0; r < ZONE_ROWS; r++)
        for (let c = 0; c < ZONE_COLS; c++) {
          const z = zoneCenter(r, c);
          if (z.x === d.slot.x && z.y === d.slot.y) return `${r}:${c}`;
        }
      return "";
    }),
  );

  const startingBySlot = squad ? buildSlotAlignedLineup(squad.players, lineup) : Array<RosterPlayer | undefined>(11).fill(undefined);
  const usedInXi = new Set(
    startingBySlot.filter((p): p is RosterPlayer => p !== undefined).map((p) => p.id),
  );
  const notInXi = squad ? squad.players.filter((p) => !usedInXi.has(p.id)) : [];
  const bench = sortBenchByPosition(registeredOnly(notInXi));
  const hiddenFromBench = notInXi.length - bench.length;
  // Per-match foreign limit (Brazil: 9 in the XI and the bench): how many foreigners of the bench stay out on match day.
  const foreignInXI = unregistered?.maxForeign != null ? lineup.filter((id) => id && unregistered.foreign.has(id)).length : 0;
  const foreignBench = unregistered?.maxForeign != null ? bench.filter((p) => unregistered.foreign.has(p.id) && !isUnavailable(p, currentDate)).length : 0;
  const foreignRoom = unregistered?.maxForeign != null ? Math.max(0, unregistered.maxForeign - foreignInXI) : 0;
  const foreignOut = Math.max(0, foreignBench - foreignRoom);

  const targetSlotRole =
    selectedSlotIdx !== null && slots[selectedSlotIdx] ? slots[selectedSlotIdx]!.role : undefined;

  const benchOrderedForSlot =
    targetSlotRole && bench.length > 0
      ? [...bench].sort((a, b) => {
          // Who suits the position first (natural, then adapted), then the rating there (tester report, 4.47.23).
          const fit = APT_RANK[aptitudeFor(b, targetSlotRole)] - APT_RANK[aptitudeFor(a, targetSlotRole)];
          if (fit !== 0) return fit;
          return (
            slotValue(b, targetSlotRole) - slotValue(a, targetSlotRole)
          );
        })
      : bench;

  if (saveLoading || !session || (national && !natSquad)) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground text-sm">{t("common.loading")}</p>
      </div>
    );
  }

  return (
    <ScreenContainer>
          <ScreenTitle
            subtitle={national && natSquad ? t(`formations.national.source.${natSquad.source}` as never) : t("formations.subtitleHelp")}
            accent={t("screenTitles.formation.accent")}
            trailing={
              <div className="flex items-center gap-2">
                {/* Club | national team (12.2): the same board over the other squad and tactics. */}
                {nationalTeamId && (
                  <SegmentedTabs
                    aria-label={t("formations.national.switch")}
                    active={national ? "national" : "club"}
                    onChange={(key) => navigate(key === "national" ? "/formation?team=national" : "/formation", { replace: true })}
                    tabs={[
                      { key: "club", label: <ClubTabLabel clubId={session?.clubId} name={session?.clubName} colors={squad?.colors} /> },
                      { key: "national", label: <NationalTabLabel teamId={nationalTeamId} name={save?.season?.teamNames?.[nationalTeamId]} /> },
                    ]}
                  />
                )}
                <button
                  type="button"
                  onClick={handleAutoFill}
                  disabled={!squad || slots.length === 0 || editing}
                  className="flex items-center gap-2 py-3 px-4 rounded-md bg-secondary text-foreground font-bold text-sm uppercase tracking-[0.08em] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-transform border border-border/50 hover:border-primary/40 hover:bg-primary/10 font-display"
                >
                  <Icon name="staff" className="w-4 h-4" />
                  {t("formations.autoPosition")}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saveStatus === "saving" || !session || editing}
                  className="flex items-center gap-2 h-10 px-6 rounded bg-primary text-primary-foreground font-semibold text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
                >
                  <Icon name="save" className="w-4 h-4" />
                  {saveStatus === "saving" ? t("formations.saving") : saveStatus === "saved" ? t("formations.saved") : t("common.save")}
                </button>
              </div>
            }
          >
            {t("screenTitles.formation.main")}
          </ScreenTitle>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Formation Selector — absolute inside cell so pitch dictates row height */}
            <div className="lg:col-span-2 lg:relative">
              <div className="card-arcade rounded-md p-4 lg:absolute lg:inset-0 overflow-y-auto">
                <h3 className="font-display font-black uppercase text-xl leading-none m-0 mb-4">
                  {t("formations.selectFormation")}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {formations.map((f) => {
                    const supported = FORMATION_IDS.includes(f.id);
                    const isActive = f.id === formationId;
                    return (
                      <div key={f.id} className="relative group">
                        <Chip
                          selected={isActive}
                          onClick={() => supported ? handleSelectFormation(f.id) : undefined}
                          disabled={updating || !supported}
                          className="w-full py-2.5 tabular-nums"
                        >
                          {f.id}
                        </Chip>
                        {!supported && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 rounded-md bg-card border border-border text-sm text-muted-foreground whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                            {t("common.comingSoon")}
                            <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-card border-r border-b border-border rotate-45 -mt-1" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {formations.length === 0 && (
                  <p className="text-muted-foreground text-sm py-4 text-center m-0">{t("formations.noFormations")}</p>
                )}
                {customFormation && (
                  <Chip
                    selected={formationId === CUSTOM_FORMATION_ID}
                    onClick={() => handleSelectFormation(CUSTOM_FORMATION_ID)}
                    disabled={updating || editing}
                    className="mt-2 w-full tabular-nums"
                  >
                    {t("formations.custom")} {customShape(customFormation.slots)}
                  </Chip>
                )}
                <Chip
                  selected={editing}
                  onClick={editing ? cancelEditing : startEditing}
                  disabled={!squad || attacking.length === 0}
                  className="mt-3 w-full"
                >
                  <Icon name="formation" className="w-4 h-4" />
                  {editing ? t("formations.editor.cancel") : t("formations.editor.edit")}
                </Chip>

                <div className="mt-6 pt-4 border-t border-border/30">
                  <h4 className="text-[13px] text-muted-foreground uppercase tracking-[0.08em] mb-2 font-display font-bold">{t("formations.formationInfo")}</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("formations.title")}</span>
                      <span className="font-bold text-foreground">{shapeLabel}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("roles.groups.Defender")}</span>
                      <span className="font-bold text-foreground">{defenders}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("roles.groups.Midfielder")}</span>
                      <span className="font-bold text-foreground">{midfielders}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t("roles.groups.Forward")}</span>
                      <span className="font-bold text-foreground">{forwards}</span>
                    </div>
                  </div>
                  {(t(`formations.blurbs.${formationId}`, { defaultValue: FORMATION_BLURBS[formationId] ?? "" }) as string) && (
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed m-0">
                      {t(`formations.blurbs.${formationId}`, { defaultValue: FORMATION_BLURBS[formationId] ?? "" })}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Pitch Preview */}
            <div className="lg:col-span-5">
              {editing && (
                <div className="mb-3 rounded-md border border-primary/50 p-3 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-48">
                    <p className="font-display font-black uppercase text-base leading-none m-0">
                      {t("formations.editor.title")} · {shapeLabel}
                    </p>
                    <p className={`text-sm m-0 mt-1 ${validation && !validation.ok ? "text-destructive" : "text-muted-foreground"}`}>
                      {validation && !validation.ok
                        ? t(`formations.editor.invalid.${validation.reason}` as never)
                        : t("formations.editor.hint")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={cancelEditing}
                    className="text-sm text-muted-foreground hover:text-foreground cursor-pointer bg-transparent border-0"
                  >
                    {t("formations.editor.cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={applyEditing}
                    disabled={validation?.ok !== true || saveStatus === "saving"}
                    title={validation && !validation.ok ? t(`formations.editor.invalid.${validation.reason}` as never) : undefined}
                    className="flex items-center gap-2 h-10 px-5 rounded bg-primary text-primary-foreground font-semibold text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
                  >
                    <Icon name="save" className="w-4 h-4" />
                    {t("formations.editor.apply")}
                  </button>
                </div>
              )}
              {!editing && defending && (
                <div className="mb-3">
                  <SegmentedTabs
                    compact
                    aria-label={t("tactics.instr.shapeSwitch")}
                    active={pitchPhase}
                    onChange={(k) => setPitchPhase(k as "in" | "out")}
                    tabs={[
                      { key: "in", label: t("tactics.instr.groups.inPossession") },
                      { key: "out", label: t("tactics.instr.groups.outOfPossession") },
                    ]}
                  />
                </div>
              )}
              <FormationPitch
                slots={pitchSlots}
                formationId={formationId === CUSTOM_FORMATION_ID ? `${t("formations.custom")} ${shapeLabel}` : formationId}
                editing={editing}
                occupiedZones={occupiedZones}
                dragProps={dragProps}
                dropHover={dropHover}
                dragging={drag !== null}
                players={startingBySlot}
                selectedSlotIdx={selectedSlotIdx}
                onSlotClick={handleSlotClick}
                getOutOfPosition={(player, slotRole) => isPoorFit(aptitudeFor(player, slotRole))}
                clubColors={squad?.colors}
                instructionTag={editing ? undefined : (i) => instructionShort(slotInstructions[i])}
                marked={editing ? undefined : (i) => markedSlots.has(i)}
              />
            </div>

            {/* Squad Panel — absolute inside cell so pitch dictates row height. Starters and bench side by side
                (tester report): drag one onto the other to swap, one line per player. */}
            <div className="lg:col-span-5 lg:relative">
              <div className="card-arcade rounded-md p-4 flex flex-col lg:absolute lg:inset-0 overflow-hidden">
                {/* Players or the clicked slot's instructions (report 6497ecb4). */}
                {!editing && (
                  <div className="mb-3 shrink-0">
                    <SegmentedTabs
                      compact
                      fill
                      aria-label={t("formations.sidePanel")}
                      active={sideTab}
                      onChange={(k) => setSideTab(k as "players" | "instructions")}
                      tabs={[
                        { key: "players", label: t("formations.sidePlayers") },
                        { key: "instructions", label: t("instructions.title") },
                      ]}
                    />
                  </div>
                )}
                {sideTab === "instructions" && !editing ? (
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <h3 className="font-display font-black uppercase text-xl leading-none m-0 mb-3 shrink-0">
                      {t("instructions.title")}
                      {selectedSlotIdx !== null && slots[selectedSlotIdx] && (
                        <span className={`ml-2 ${getDetailedPositionColor(slots[selectedSlotIdx]!.role)}`}>
                          {slots[selectedSlotIdx]!.role}
                        </span>
                      )}
                    </h3>
                    {selectedSlotIdx !== null && slots[selectedSlotIdx] ? (
                      <SlotInstructionChips
                        role={slots[selectedSlotIdx]!.role}
                        instruction={slotInstructions[selectedSlotIdx]}
                        onChange={(next) => handleInstruction(selectedSlotIdx, next)}
                      />
                    ) : (
                      <p className="text-sm text-muted-foreground m-0">{t("instructions.pickSlot")}</p>
                    )}
                    {instructionError && (
                      <p className="text-sm text-destructive m-0 mt-2">{t("instructions.errors.saveFailed")}</p>
                    )}
                  </div>
                ) : (<>
                {selectedSlotIdx !== null ? (
                  <p className="text-sm text-primary mb-3 px-2 py-1.5 bg-primary/10 rounded-lg border border-primary/30 m-0 shrink-0">
                    {t("formations.selectPlayerForSlot")} <span className="font-bold">{slots[selectedSlotIdx]?.role ?? selectedSlotIdx + 1}</span>
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground mb-3 m-0 shrink-0">{t("formations.swapHint")}</p>
                )}

                <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col min-h-0">
                    <SquadListHeader title={t("formations.starting11")} count={startingBySlot.filter(Boolean).length} />
                    <div className="flex-1 overflow-y-auto space-y-1 min-h-0">
                      {startingBySlot.map((player, idx) =>
                        player ? (
                          <SquadPlayerRow
                            key={player.id}
                            player={player}
                            slotLabel={slots[idx]?.role}
                            ratingRole={slots[idx]?.role}
                            showSlot
                            rowProps={{
                              "data-drop": `slot:${idx}`,
                              ...dragProps({ kind: "slot", key: String(idx) }, player.name),
                            }}
                            dropHover={dropHover === `slot:${idx}`}
                            selected={selectedSlotIdx === idx}
                            outOfPosition={slots[idx] ? isPoorFit(aptitudeFor(player, slots[idx]!.role)) : false}
                            aptitude={slots[idx] ? aptitudeFor(player, slots[idx]!.role) : undefined}
                            onClick={() => handleSlotClick(idx)}
                            injured={isUnavailable(player, currentDate)}
                          />
                        ) : (
                          <button
                            key={`empty-slot-${idx}`}
                            type="button"
                            data-drop={`slot:${idx}`}
                            onClick={() => handleSlotClick(idx)}
                            className={`flex w-full items-center gap-2 h-9 px-2 rounded-md border text-left transition-colors cursor-pointer border-dashed ${
                              dropHover === `slot:${idx}`
                                ? "bg-primary/20 border-primary"
                                : selectedSlotIdx === idx
                                ? "bg-primary/20 border-primary/50"
                                : "bg-muted/20 border-border/50 hover:bg-muted/40"
                            }`}
                          >
                            <span className="text-[13px] font-bold uppercase tracking-[0.08em] text-muted-foreground w-9 shrink-0 font-display">
                              {slots[idx]?.role ?? "—"}
                            </span>
                            <span className="text-sm text-muted-foreground truncate">{t("formations.emptySlotTapToFill")}</span>
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col min-h-0">
                    <SquadListHeader title={t("formations.bench")} count={bench.length} />
                    {foreignOut > 0 && unregistered?.maxForeign != null && (
                      <p className="text-sm text-chart-4 m-0 mb-1">
                        {t("formations.foreignLimit", { max: unregistered.maxForeign, inXI: foreignInXI, count: foreignOut })}
                      </p>
                    )}
                    {hiddenFromBench > 0 && unregistered && (
                      <p className="text-sm text-muted-foreground m-0 mb-1">
                        {t("formations.unregisteredHidden", { count: hiddenFromBench, competition: competitionName(unregistered.competition, regLeagues, i18n.language) })}
                      </p>
                    )}
                    <div className="flex-1 overflow-y-auto space-y-1 min-h-0">
                      {bench.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4 m-0">{t("formations.noBenchPlayers")}</p>
                      ) : (
                        benchOrderedForSlot.map((player) => {
                          const injured = isUnavailable(player, currentDate);
                          return (
                            <SquadPlayerRow
                              key={player.id}
                              player={player}
                              ratingRole={targetSlotRole}
                              rowProps={{
                                "data-drop": `bench:${player.id}`,
                                ...(injured ? {} : dragProps({ kind: "bench", key: player.id }, player.name)),
                              }}
                              dropHover={dropHover === `bench:${player.id}`}
                              onClick={selectedSlotIdx !== null && !injured ? () => handleAssignPlayer(player) : undefined}
                              highlight={selectedSlotIdx !== null && !injured}
                              injured={injured}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
                </>)}
              </div>
            </div>
          </div>

          <LineupPresetsPanel
            presets={lineupPresets}
            busy={presetBusy}
            disabled={editing || !squad || updating || saveStatus === "saving"}
            swaps={presetSwaps}
            error={presetError}
            confirmUse={lineupDirty}
            onSave={handleSavePreset}
            onUse={handleUsePreset}
            onDelete={handleDeletePreset}
            onRename={handleRenamePreset}
            onCopy={handleCopyPreset}
            onImport={handleImportPreset}
            unlocked={presetSlots.unlocked}
            points={presetSlots.points}
            onUnlock={(key) => void handleUnlockPreset(key)}
          />

          {/* Assistant rotation (club only) */}
          {!national && <div className="card-arcade rounded-md p-5 flex flex-col gap-4">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span>
              <span className="block font-display font-bold text-sm uppercase tracking-[0.08em] text-primary">
                {t("tactics.assistantRotation")}
              </span>
              <span className="block text-sm text-muted-foreground mt-1">{t("tactics.assistantRotationHint")}</span>
            </span>
            <input
              type="checkbox"
              className="w-5 h-5 accent-primary cursor-pointer"
              checked={assistantRotation}
              onChange={(e) => handleAssistantRotation(e.target.checked)}
            />
          </label>
          <div className="flex flex-col gap-2">
            <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">{t("tactics.rotationFitness")}</span>
            <OptionChips
              options={ROTATION_FITNESS_OPTIONS.map((v) => ({ key: String(v), label: `${v}%` }))}
              value={String(rotationFitness)}
              onChange={(k) => void handleRotationFitness(Number(k))}
            />
            <span className="text-sm text-muted-foreground">{t("tactics.rotationFitnessHint", { value: rotationFitness })}</span>
          </div>
          </div>}

          {session && squad && <SetPieceTakersPanel saveId={session.saveId} players={squad.players} url={tacticsUrl} />}

          {/* Tactical Style */}
          <div className="card-arcade rounded-md p-5">
            <h3 className="font-display font-black uppercase text-xl leading-none m-0 mb-4">
              {t("tactics.tacticalStyle")}
            </h3>
            {/* One row per style (report 308dad50, option 1B): strengths and weaknesses, description on hover. */}
            <table className={`${TABLE_STYLE.shell} w-full`}>
              <thead className={TABLE_STYLE.head}>
                <tr>
                  <th className={`${TABLE_CELL.head} text-left`}>{t("tactics.styleColumn")}</th>
                  <th className={`${TABLE_CELL.head} text-left`}>{t("tactics.strengthsColumn")}</th>
                  <th className={`${TABLE_CELL.head} text-left`}>{t("tactics.weaknessesColumn")}</th>
                </tr>
              </thead>
              <tbody className={TABLE_STYLE.body}>
                {TACTICAL_STYLE_OPTIONS.map((opt) => {
                  const isActive = activeStyle === opt.value;
                  const meta = getTacticalStyleMeta(opt.value, t as never);
                  const pick = () => { if (!tacticsUpdating) handleStyleChange(opt.value); };
                  return (
                    <tr
                      key={opt.value}
                      title={meta.description}
                      tabIndex={0}
                      aria-selected={isActive}
                      onClick={pick}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } }}
                      className={`${TABLE_STYLE.row} ${TABLE_STYLE.rowClickable} ${isActive ? TABLE_STYLE.rowHighlight : ""} ${tacticsUpdating ? "opacity-50" : ""}`}
                    >
                      <td className={`${TABLE_CELL.body} whitespace-nowrap`}>
                        <span className={`font-display font-bold uppercase tracking-[0.08em] text-sm ${isActive ? "text-primary" : "text-foreground"}`}>{meta.label}</span>
                        {isActive && <span className="ml-2 text-sm text-primary">{t("common.active")}</span>}
                      </td>
                      <td className={`${TABLE_CELL.body} text-sm text-chart-2`}>{meta.strengths.join(" · ")}</td>
                      <td className={`${TABLE_CELL.body} text-sm text-destructive`}>{meta.weaknesses.join(" · ")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!national && <FamiliarityBars familiarity={squad?.styleFamiliarity} current={activeStyle} />}

          {/* How predictable the plan is to AI opponents (`.claude/rules/game/study.md`) */}
          {!national && squad && (
            <div className="rounded-md border border-border px-5 py-4">
              <p className="text-sm font-semibold text-foreground m-0">
                {t("study.predictability", { level: t(`study.level.${predictability(save?.tacticLog, squad)}`) })}
              </p>
              <p className="text-sm text-muted-foreground m-0 mt-1">{t("study.predictabilityHelp")}</p>
            </div>
          )}

          {/* Team instructions (stage 20): mentality and the three groups, five levels each */}
          <div className="rounded-md border border-border p-5">
            <TeamInstructionsPanel
              style={activeStyle}
              axesOverride={axesOverride}
              value={instructions}
              onChange={handleInstructions}
              onReset={() => handleInstructions({ mentality: instructions.mentality })}
              disabled={tacticsUpdating}
            />
          </div>
        <DragGhost drag={drag} />
    </ScreenContainer>
  );
}

/** "Clube" tab of the switch (report 2026-11-17): the crest and the name of his club. */
function ClubTabLabel({ clubId, name, colors }: { clubId?: string; name?: string; colors?: readonly string[] }) {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-2">
      {clubId && (
        <ClubLogo
          logoUrl={squadLogoUrl(clubId)}
          primaryColor={colors?.[0]}
          secondaryColor={colors?.[1]}
          className="w-5 h-5 shrink-0"
          imgClassName="w-full h-full object-contain"
        />
      )}
      <span className="max-w-[10rem] truncate">{name ?? t("formations.national.club")}</span>
    </span>
  );
}

/** "Seleção" tab of the switch: the flag and the name of the nation he coaches. */
function NationalTabLabel({ teamId, name }: { teamId: string; name?: string }) {
  const { t, i18n } = useTranslation();
  const code = nationalTeamFlagCode(teamId);
  return (
    <span className="inline-flex items-center gap-2">
      {code && <Flag code={code} className="w-5 h-[15px] shrink-0 rounded-[2px]" />}
      {name ? nationalityDisplayName(name, i18n.language, t) : t("formations.national.team")}
    </span>
  );
}


/** Column labels of a squad list: position, player (with the count), rating, fitness. */
function SquadListHeader({ title, count }: { title: string; count: number }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-2 px-2 pb-1.5 mb-1 border-b border-border/50 shrink-0 font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">
      <span className="w-9 shrink-0">{t("formations.cols.pos")}</span>
      <span className="flex-1 min-w-0 truncate text-foreground">
        {title} <span className="tabular-nums text-muted-foreground">{count}</span>
      </span>
      <span className="w-9 text-right shrink-0">{t("formations.cols.ovr")}</span>
      <span className="w-14 text-right shrink-0">{t("formations.cols.fitness")}</span>
    </div>
  );
}

/** "Natural: ZAG · Apto: LE, LD · Precisa treinar: VOL" (the hover of a player on the formation screen). */
function SquadPlayerRow({
  player,
  slotLabel,
  ratingRole,
  showSlot,
  selected,
  highlight,
  outOfPosition,
  aptitude,
  onClick,
  injured,
  rowProps,
  dropHover,
}: {
  rowProps?: Record<string, unknown>;
  /** A dragged item is hovering over this row. */
  dropHover?: boolean;
  player: RosterPlayer;
  slotLabel?: string;
  /** Role used for weighted rating (formation slot). Falls back to slotLabel then primary position. */
  ratingRole?: string;
  showSlot?: boolean;
  selected?: boolean;
  highlight?: boolean;
  outOfPosition?: boolean;
  /** Aptitude of the player for the slot's role (coloured dot). */
  aptitude?: Aptitude;
  onClick?: () => void;
  injured?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const flagCode = player.nationality ? nationalityFlagCode(player.nationality) : null;
  const [tip, setTip] = useState<{ left: number; top: number } | null>(null);
  useEffect(() => {
    if (!tip) return;
    const hide = () => setTip(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [tip]);
  const showTip = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.buttons !== 0) return; // dragging
    const r = e.currentTarget.getBoundingClientRect();
    const left = r.left >= ROW_TIP_W + 16 ? r.left - ROW_TIP_W - 8 : r.right + 8;
    setTip({ left, top: Math.max(64, Math.min(r.top, window.innerHeight - ROW_TIP_H - 48)) });
  };
  // Without a slot: the rating at his natural position, the same number as on the pitch there and in the squad table.
  const natural = preferredRole(player);
  const scorePos = ratingRole ?? slotLabel ?? natural;
  const avg = slotValue(player, scorePos);
  const ratingTitle = scorePos === natural
    ? undefined
    : t("formations.ratingAtSlot", { value: attrDisplay(avg), natural: attrDisplay(slotValue(player, natural)), role: t(`roles.detailedAbbr.${natural}` as never) });
  const energy = player.seasonLog?.fitness ?? 100;
  const settlingLeft = player.settling ? Math.max(0, player.settling.need - player.settling.games) : 0;
  // Slot rows show the slot's detailed role; bench rows show the player's natural one (#40).
  const badgeRole = showSlot && slotLabel ? slotLabel : preferredRole(player);
  const badgeLabel = positionLabel(t, badgeRole, badgeRole);
  const textColor = positionLabelColor(badgeRole, badgeRole);
  // Why he cannot play: one red mark with the reason in its title (one line per player).
  const unavailableTitle = injured && player.injury
    ? `${t(`formations.injurySeverity.${player.injury.severity}` as never)} · ${t("formations.injuredUntil", { date: player.injury.returnDate })}`
    : injured && isSuspended(player)
    ? t("formations.suspendedMatches", { count: player.suspension!.matches })
    : null;

  return (
    <div
      className={`flex items-center gap-2 h-9 px-2 rounded-md border select-none transition-colors ${
        onClick ? "cursor-pointer" : injured ? "opacity-60 cursor-not-allowed" : ""
      } ${
        dropHover
          ? "bg-primary/20 border-primary"
          : highlight
          ? "bg-primary/10 border-primary/40 hover:bg-primary/20"
          : selected
          ? "bg-primary/20 border-primary/50"
          : outOfPosition
          ? "bg-chart-4/10 border-chart-4/40"
          : "bg-secondary/30 border-border/30"
      }`}
      onClick={onClick}
      onMouseEnter={showTip}
      onMouseLeave={() => setTip(null)}
      onMouseDown={() => setTip(null)}
      {...rowProps}
    >
      {tip && createPortal(
        <div
          className={`fixed z-[100] w-60 p-3 rounded-md bg-card border pointer-events-none ${outOfPosition ? "border-chart-4/40" : "border-border"}`}
          style={{ left: tip.left, top: tip.top }}
        >
          <PlayerTipBody player={player} role={scorePos} avg={avg} energy={energy} oop={outOfPosition} note={ratingTitle} />
        </div>,
        document.body,
      )}
      <span className={`w-9 shrink-0 touch-none text-[13px] font-black uppercase font-display tracking-[0.08em] ${textColor}`} data-drag-handle>
        {badgeLabel}
      </span>
      <span className="flex-1 min-w-0 flex items-center gap-1.5">
        {flagCode && (
          <span title={nationalityDisplayName(player.nationality ?? "", i18n.language, t)} className="shrink-0 inline-flex">
            <Flag code={flagCode} className="w-[18px] h-[13px]" />
          </span>
        )}
        <span className="font-semibold text-sm text-foreground truncate">{player.name}</span>
        {aptitude && (
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${APT_DOT[aptitude]}`}
            title={t("roles.atSlot", { aptitude: t(`roles.aptitude.${aptitude}` as never), role: t(`roles.detailed.${ratingRole ?? slotLabel}` as never) })}
          />
        )}
        {outOfPosition && (
          <span title={t("formations.outOfPosition")} className="shrink-0 inline-flex">
            <Icon name="alert" size={16} className="text-chart-4" aria-hidden />
          </span>
        )}
        {/* A new signing: the games he still needs to settle (tester report). */}
        {settlingLeft > 0 && (
          <span
            title={t("settling.left", { count: settlingLeft })}
            className="shrink-0 rounded bg-chart-4/20 px-1 text-sm font-semibold leading-5 tabular-nums text-chart-4"
          >
            {settlingLeft}
          </span>
        )}
        {unavailableTitle && (
          <span role="img" aria-label={unavailableTitle} title={unavailableTitle} className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
        )}
      </span>
      <span className={`w-9 text-right shrink-0 text-sm font-bold tabular-nums ${ratingTextClass10(avg)}`}>{attrDisplay(avg)}</span>
      <span className="w-14 shrink-0 flex items-center justify-end gap-1 text-sm tabular-nums text-muted-foreground">
        <LoadIndicator load={player.seasonLog?.load ?? 0} size={11} />
        <span className={`w-1.5 h-4 rounded-sm ${getEnergyColor(energy)}`} aria-hidden />
        {Math.round(energy)}
      </span>
    </div>
  );
}

function FormationPitch({
  slots,
  formationId,
  players,
  selectedSlotIdx,
  onSlotClick,
  getOutOfPosition,
  editing,
  occupiedZones,
  dragProps,
  dropHover,
  dragging,
  clubColors,
  instructionTag,
  marked,
}: {
  /** The slot man-marks an opponent in today's match (player instructions). */
  marked?: (slotIdx: number) => boolean;
  /** Short tag of the slot's role variant (player instructions); undefined = none. */
  instructionTag?: (slotIdx: number) => string | undefined;
  /** A drag is in progress: hover cards stay hidden. */
  dragging?: boolean;
  /** Kit colours of the club, used for the generated faces on the markers. */
  clubColors?: readonly string[];
  editing?: boolean;
  /** "row:col" of the zones already used by a position (edit mode). */
  occupiedZones?: Set<string>;
  dragProps: (source: DragSource, label: string) => Record<string, unknown>;
  dropHover?: string | null;
  slots: FormationSlot[];
  formationId: string;
  /** One entry per slot index; undefined = empty slot. */
  players: (RosterPlayer | undefined)[];
  selectedSlotIdx: number | null;
  onSlotClick: (slotIdx: number) => void;
  getOutOfPosition?: (player: RosterPlayer, slotRole: string) => boolean;
}) {
  const { t } = useTranslation();
  const shownSlots = spreadMarkers(slots);

  return (
    <div className="card-arcade rounded-md p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-black uppercase text-xl leading-none m-0">
          {t("formations.preview")} — {formationId}
        </h3>
        <span className="text-sm text-muted-foreground">
          {t("formations.clickPositionHint")}
        </span>
      </div>

      {/* Field layer is clipped; markers sit outside so hover cards are not cut off. The width is capped so the
          whole pitch fits the window height (report: no scrolling to change a player). */}
      <div className="relative w-full mx-auto max-w-[max(22rem,calc((100vh-17rem)*0.75))] aspect-[3/4] rounded-md border border-chart-2/50">
        <div className="absolute inset-0 rounded-md overflow-hidden">
          {newVisualOn() && (
            <img src={gameArtUrl(PITCH_BOARD)} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
          )}
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect x="5" y="5" width="90" height="90" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
            <line x1="5" y1="50" x2="95" y2="50" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
            <circle cx="50" cy="50" r="12" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
            <circle cx="50" cy="50" r="0.8" fill="rgba(255,255,255,0.3)" />
            <rect x="25" y="5" width="50" height="18" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
            <rect x="35" y="5" width="30" height="8" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
            <rect x="25" y="77" width="50" height="18" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
            <rect x="35" y="87" width="30" height="8" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.3" />
          </svg>
        </div>

        {editing &&
          Array.from({ length: ZONE_ROWS }).flatMap((_, row) =>
            Array.from({ length: ZONE_COLS }).map((__, col) => {
              const role = zoneRole(row, col);
              if (!role || occupiedZones?.has(`${row}:${col}`)) return null;
              const c = zoneCenter(row, col);
              const key = `zone:${row}:${col}`;
              return (
                <div
                  key={key}
                  data-drop={key}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full border border-dashed flex items-center justify-center text-sm font-semibold ${
                    dropHover === key ? "border-primary bg-primary/30 text-primary" : "border-white/40 text-white/60"
                  }`}
                  style={{ left: `${(c.y / PITCH_WIDTH) * 100}%`, top: `${100 - (c.x / PITCH_LENGTH) * 100}%` }}
                >
                  {role}
                </div>
              );
            }),
          )}

        {slots.map((slot, i) => {
          const pos = shownSlots[i] ?? slot;
          // slot.y is already a top offset with the attack end at the top (see getFormationSlots).
          // Inverting it drew the keeper at the top, so the team attacked downward and its left
          // side (LB/LWB/LW) appeared on the screen's right.
          const player = players[i];
          const isSelected = selectedSlotIdx === i;
          const oop = player && getOutOfPosition ? getOutOfPosition(player, slot.role) : false;
          const avg = player ? slotValue(player, slot.role ?? player.positions[0] ?? "CM") : 0;
          const energy = player?.seasonLog?.fitness ?? 100;
          const tipAlign =
            slot.x < 38 ? "left" : slot.x > 62 ? "right" : "center";
          const tipPanelPos =
            tipAlign === "left"
              ? "left-0 translate-x-0"
              : tipAlign === "right"
                ? "right-0 left-auto translate-x-0"
                : "left-1/2 -translate-x-1/2";
          const tipArrowPos =
            tipAlign === "left"
              ? "left-6 -translate-x-1/2"
              : tipAlign === "right"
                ? "right-6 -translate-x-1/2"
                : "left-1/2 -translate-x-1/2";

          return (
            <div
              key={`${slot.role}-${i}`}
              data-drop={`slot:${i}`}
              data-pitch-marker
              {...dragProps({ kind: "slot", key: String(i) }, player ? player.name : slot.role)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-200 group select-none touch-none ${
                isSelected ? " z-20" : " z-10 hover:z-[100]"
              }`}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            >
              <button
                type="button"
                onClick={() => onSlotClick(i)}
                className={`relative w-12 h-12 rounded-full flex flex-col items-center justify-center transition-all duration-200 cursor-pointer select-none touch-none border-0 p-0 ${
                  dropHover === `slot:${i}` || isSelected
                    ? `${player ? "bg-transparent" : "bg-primary"} ring-2 ring-primary ring-offset-2 ring-offset-background`
                    : player
                    ? "bg-transparent hover:brightness-110"
                    : "bg-primary/80 hover:bg-primary border-2 border-primary/50"
                }`}
              >
                {player ? (
                  <>
                    <PlayerFace
                      playerId={player.id}
                      nationality={player.nationality}
                      clubColors={clubColors}
                      size={48}
                      fallback={playerInitials(player.name)}
                      ringClassName={`border-2 border-current ${getDetailedPositionColor(slot.role)}`}
                    />
                    <span
                      className={`absolute -top-2 -left-3 min-w-7 rounded border border-current bg-background/95 px-1 text-center text-[13px] font-bold uppercase font-display leading-tight pointer-events-none ${getDetailedPositionColor(slot.role)}`}
                    >
                      {slot.role.length <= 3 ? slot.role : slot.role.slice(0, 2)}
                    </span>
                  </>
                ) : (
                  <span className="text-[13px] font-bold text-primary-foreground uppercase font-display">
                    {slot.role.length <= 3 ? slot.role : slot.role.slice(0, 2)}
                  </span>
                )}
              </button>

              {instructionTag?.(i) && (
                <span className="absolute -top-2 -right-4 rounded bg-primary px-1 text-[13px] font-bold uppercase font-display leading-tight text-primary-foreground pointer-events-none">
                  {instructionTag(i)}
                </span>
              )}

              {marked?.(i) && (
                <span className="absolute -bottom-1 -right-3 rounded-full bg-background p-0.5 text-primary pointer-events-none">
                  <Icon name="target" size={16} />
                </span>
              )}

              {oop && !isSelected && (
                <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-chart-4 flex items-center justify-center pointer-events-none">
                  <Icon name="alert" className="w-2.5 h-2.5 text-chart-4" />
                </div>
              )}

              {player && (
                <>
                  <div
                    onClick={() => onSlotClick(i)}
                    className={`absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-sm font-semibold px-2 py-0.5 rounded cursor-pointer ${
                    isSelected
                      ? "bg-primary text-primary-foreground"
                      : oop
                      ? "bg-chart-4/20 text-chart-4"
                      : "bg-background/80 text-foreground"
                  }`}>
                    {player.name.split(" ").pop()}
                  </div>
                  {/* Fitness under the name (tester report): swap tired starters without opening the list. */}
                  <div
                    className="absolute -bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded bg-background/80 px-1.5 py-0.5 pointer-events-none"
                    title={t("formations.fitness", { value: Math.round(energy) })}
                  >
                    <span className="block w-16 h-1.5 rounded-full bg-border overflow-hidden">
                      <span className={`block h-full rounded-full ${energyBarClass(energy)}`} style={{ width: `${Math.max(0, Math.min(100, energy))}%` }} />
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-foreground leading-none">{Math.round(energy)}</span>
                    {/* A new signing: games left to settle (tester report). */}
                    {player.settling && player.settling.need > player.settling.games && (
                      <span className="ml-1 flex items-center gap-0.5 text-sm font-semibold tabular-nums leading-none text-chart-4">
                        <Icon name="handshake" size={14} aria-hidden />
                        {player.settling.need - player.settling.games}
                      </span>
                    )}
                  </div>

                  <div className={`opacity-0 ${dragging ? "" : "group-hover:opacity-100"} transition-opacity duration-200 pointer-events-none`}>
                    <div
                      className={`absolute z-[100] bottom-full mb-2 w-60 p-3 rounded-md bg-card border  ${oop ? "border-chart-4/40" : "border-border"} ${tipPanelPos}`}
                    >
                      <PlayerTipBody player={player} role={slot.role ?? player.positions[0] ?? "CM"} avg={avg} energy={energy} oop={oop} />
                      <div
                        className={`absolute -bottom-2 w-4 h-4 bg-card border-r border-b rotate-45 ${oop ? "border-chart-4/40" : "border-border"} ${tipArrowPos}`}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
