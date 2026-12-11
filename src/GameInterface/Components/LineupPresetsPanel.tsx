import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { LineupPresetKey, LineupPresets } from "@/types/tacticsTypes";
import { LINEUP_PRESET_KEYS, PRESET_CODE_MAX, PRESET_NAME_MAX, exportPreset, firstFreeSlot, isMatchPreset, isUnlockablePreset, PRESET_UNLOCK_PRICE, presetDisplayName } from "@/Domain/tactics/lineupPresets";
import { CUSTOM_FORMATION_ID, customShape } from "@/Domain/formation/zones";
import { Button } from "@/GameInterface/ui/Button";
import { TextField } from "@/GameInterface/ui/TextField";
import { Icon } from "@/GameInterface/Icons";
import { AccountTacticsLibrary, useAccountTactics } from "@/GameInterface/Components/AccountTacticsLibrary";

/** One swap made when a preset was used, already resolved to names. */
export interface PresetSwapLine {
  outName: string;
  /** "" = nobody could replace him. */
  inName: string;
  reason: "injured" | "suspended" | "left";
}

type PendingAction = "overwrite" | "delete" | "use";
type Pending = { key: LineupPresetKey; action: PendingAction } | null;

const CONFIRM_TEXT: Record<PendingAction, string> = {
  overwrite: "formations.presets.confirmOverwrite",
  delete: "formations.presets.confirmDelete",
  use: "formations.presets.confirmUse",
};

/**
 * "Saved lineups" block of the formation screen (#84): three slots (A, B, C). Dumb — the screen
 * owns the presets and the requests; this only renders and asks for confirmation before
 * overwriting or deleting a slot. A saved slot can be given a name (tester report), shown here and in the match.
 */
export function LineupPresetsPanel({
  presets,
  busy,
  disabled,
  swaps,
  error,
  confirmUse,
  onSave,
  onUse,
  onDelete,
  onRename,
  onCopy,
  onImport,
  unlocked,
  points,
  onUnlock,
}: {
  presets: LineupPresets;
  busy: boolean;
  /** True while editing the formation: saving or using a preset waits. */
  disabled: boolean;
  /** Swaps of the last preset used (shown under the slots); null = nothing used yet. */
  swaps: { key: LineupPresetKey; lines: PresetSwapLine[] } | null;
  error: boolean;
  /** True when the XI on screen differs from the saved one: "Usar" asks before replacing it. */
  confirmUse: boolean;
  onSave: (key: LineupPresetKey) => void;
  onUse: (key: LineupPresetKey) => void;
  onDelete: (key: LineupPresetKey) => void;
  /** The typed name of a slot ("" clears it). */
  onRename: (key: LineupPresetKey, name: string) => void;
  /** Copies a saved slot into another one. */
  onCopy: (from: LineupPresetKey, to: LineupPresetKey) => void;
  /** Saves a pasted code into a slot; false when the code is not valid. */
  onImport: (key: LineupPresetKey, code: string) => boolean;
  /** E and F slots unlocked for the match with achievement points. */
  unlocked: readonly LineupPresetKey[];
  /** Achievement points to spend; null = unknown (no unlock offered). */
  points: number | null;
  onUnlock: (key: LineupPresetKey) => void;
}) {
  const { t, i18n } = useTranslation();
  const [pending, setPending] = useState<Pending>(null);
  const [renaming, setRenaming] = useState<{ key: LineupPresetKey; value: string } | null>(null);
  const [copied, setCopied] = useState<LineupPresetKey | null>(null);
  const [importing, setImporting] = useState<{ code: string; failed: boolean } | null>(null);
  const free = firstFreeSlot(presets);
  const library = useAccountTactics();
  const [kept, setKept] = useState<{ key: LineupPresetKey; error: string | null } | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  async function keepInAccount(key: LineupPresetKey) {
    const preset = presets[key];
    if (!preset) return;
    const error = await library.keep(preset.name || t("formations.presets.account.defaultName", { key }), exportPreset(preset));
    setKept({ key, error });
  }

  async function copyCode(key: LineupPresetKey) {
    const preset = presets[key];
    if (!preset) return;
    try {
      await navigator.clipboard.writeText(exportPreset(preset));
      setCopied(key);
    } catch {
      setCopied(null);
    }
  }

  function importCode() {
    if (!importing || !free) return;
    if (onImport(free, importing.code)) setImporting(null);
    else setImporting({ ...importing, failed: true });
  }
  const fmtDate = (iso: string) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(i18n.language, { day: "2-digit", month: "2-digit", year: "numeric" });

  function confirm() {
    if (!pending) return;
    if (pending.action === "overwrite") onSave(pending.key);
    else if (pending.action === "use") onUse(pending.key);
    else onDelete(pending.key);
    setPending(null);
  }

  return (
    <div className="card-arcade rounded-md p-5">
      <h3 className="font-display font-black uppercase text-xl leading-none m-0">{t("formations.presets.title")}</h3>
      <p className="text-sm text-muted-foreground mt-2 mb-4">{t("formations.presets.hint")}</p>
      {/* The account library stays closed until asked for (report cb533464, mock 3). */}
      <button
        type="button"
        aria-expanded={libraryOpen}
        onClick={() => setLibraryOpen((v) => !v)}
        className="mb-3 flex w-full items-center gap-2 rounded-md border border-border px-3 py-2 text-left cursor-pointer hover:bg-secondary/30"
      >
        <Icon name="cloud" size={16} className="text-primary shrink-0" />
        <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground flex-1">{t("formations.presets.account.title")}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{t("formations.presets.account.count", { count: library.tactics?.length ?? 0, max: library.max })}</span>
        <Icon name={libraryOpen ? "chevron-up" : "chevron-down"} size={16} className="text-muted-foreground" />
      </button>
      {libraryOpen && (
        <AccountTacticsLibrary
          tactics={library.tactics}
          max={library.max}
          busy={busy}
          freeSlot={free}
          onUse={(x) => { if (free) onImport(free, x.code); }}
          onRemove={(x) => void library.remove(x.id)}
          bare
        />
      )}
      {kept && (
        <p role="status" className={`m-0 mb-3 text-sm ${kept.error ? "text-destructive" : "text-foreground"}`}>
          {kept.error ? t(kept.error === "full" ? "formations.presets.account.full" : "formations.presets.account.failed") : t("formations.presets.account.kept")}
        </p>
      )}
      <div className="mb-4 flex flex-col gap-2">
        {importing ? (
          <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); importCode(); }}>
            <label htmlFor="preset-import" className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">
              {t("formations.presets.importLabel")}
            </label>
            <textarea
              id="preset-import"
              className="h-20 w-full rounded border border-border bg-transparent px-3 py-2 text-sm"
              value={importing.code}
              maxLength={PRESET_CODE_MAX}
              autoFocus
              onChange={(e) => setImporting({ code: e.target.value, failed: false })}
            />
            {importing.failed && <p className="m-0 text-sm text-destructive">{t("formations.presets.importFailed")}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={busy || !free || importing.code.trim() === ""}>{t("formations.presets.importSave", { key: free ?? "" })}</Button>
              <Button variant="secondary" onClick={() => setImporting(null)}>{t("common.cancel")}</Button>
            </div>
          </form>
        ) : (
          <Button
            variant="secondary"
            className="self-start border border-border"
            disabled={busy || !free}
            title={free ? undefined : t("formations.presets.noFreeSlot")}
            onClick={() => setImporting({ code: "", failed: false })}
          >
            <Icon name="download" size={16} />
            {t("formations.presets.import")}
          </Button>
        )}
      </div>
      {/* One row per slot (report cb533464, mock 3). */}
      <div className="flex flex-col divide-y divide-border/50 rounded-md border border-border">
        {LINEUP_PRESET_KEYS.map((key) => {
          const preset = presets[key];
          const starters = preset?.lineup.filter(Boolean).length ?? 0;
          const shape = preset
            ? preset.formation === CUSTOM_FORMATION_ID && preset.customFormation
              ? `${customShape(preset.customFormation.slots)} · ${t("formations.custom")}`
              : preset.formation
            : "";
          const asking = pending?.key === key;
          const naming = renaming?.key === key ? renaming : null;
          const shown = presetDisplayName(key, preset);
          const inMatch = isMatchPreset(key, unlocked);
          const locked = isUnlockablePreset(key) && !inMatch;
          const price = isUnlockablePreset(key) ? PRESET_UNLOCK_PRICE[key] ?? 0 : 0;
          return (
            <div key={key} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
              <span className={`w-6 shrink-0 font-display font-bold text-2xl leading-none ${inMatch ? "text-primary" : "text-muted-foreground"}`}>{key}</span>
              <div className="min-w-0 flex-1">
                {preset ? (
                  <div className="flex min-w-0 items-baseline gap-2">
                    {preset.name && (
                      <span className="font-display font-bold uppercase tracking-[0.08em] text-sm text-foreground truncate" title={preset.name}>{preset.name}</span>
                    )}
                    <span className="text-sm font-semibold tabular-nums whitespace-nowrap">
                      {preset.fromClub && starters === 0 ? shape : <>{shape} · {t("formations.presets.starters", { count: starters })}</>}
                    </span>
                    <span className="text-sm text-muted-foreground tabular-nums truncate" title={preset.fromClub}>
                      {preset.fromClub && starters === 0
                        ? t("formations.presets.fromClub", { club: preset.fromClub })
                        : t("formations.presets.savedOn", { date: fmtDate(preset.savedOn) })}
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">{t("formations.presets.empty")}</span>
                )}
              </div>
              {locked ? (
                <Button
                  variant="secondary"
                  className="border border-border"
                  disabled={busy || points === null || points < price}
                  title={t("formations.presets.unlockHint", { points: price, have: points ?? 0 })}
                  onClick={() => onUnlock(key)}
                >
                  <Icon name="lock" size={16} />
                  {t("formations.presets.unlock", { points: price })}
                </Button>
              ) : (
                <span className="text-sm text-muted-foreground whitespace-nowrap">
                  {t(inMatch ? "formations.presets.inMatch" : "formations.presets.testOnly")}
                </span>
              )}
              {naming ? (
                <form
                  className="basis-full flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    onRename(key, naming.value);
                    setRenaming(null);
                  }}
                >
                  <TextField
                    id={`preset-name-${key}`}
                    variant="box"
                    label={t("formations.presets.nameLabel", { key })}
                    value={naming.value}
                    maxLength={PRESET_NAME_MAX}
                    placeholder={t("formations.presets.namePlaceholder")}
                    autoFocus
                    onChange={(e) => setRenaming({ key, value: e.target.value })}
                  />
                  <p className="m-0 text-sm text-muted-foreground">{t("formations.presets.nameHint", { n: PRESET_NAME_MAX })}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button type="submit" disabled={busy}>{t("formations.presets.nameSave")}</Button>
                    <Button variant="secondary" onClick={() => setRenaming(null)}>{t("common.cancel")}</Button>
                  </div>
                </form>
              ) : asking ? (
                <div className="basis-full flex flex-wrap items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    {t(CONFIRM_TEXT[pending!.action], { key: shown })}
                  </span>
                  <Button variant={pending!.action === "delete" ? "danger" : "primary"} onClick={confirm} disabled={busy || (pending!.action !== "delete" && disabled)}>
                    {t("formations.presets.confirm")}
                  </Button>
                  <Button variant="secondary" onClick={() => setPending(null)}>
                    {t("common.cancel")}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1">
                  {preset && (
                    <Button onClick={() => (confirmUse ? setPending({ key, action: "use" }) : onUse(key))} disabled={busy || disabled}>
                      <Icon name="check" size={16} />
                      {t("formations.presets.use")}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => (preset ? setPending({ key, action: "overwrite" }) : onSave(key))}
                    disabled={busy || disabled}
                  >
                    <Icon name="save" size={16} />
                    {t(preset ? "formations.presets.overwrite" : "formations.presets.save")}
                  </Button>
                  {preset && (
                    <Button
                      variant="secondary"
                      onClick={() => setRenaming({ key, value: preset.name ?? "" })}
                      disabled={busy}
                      aria-label={t("formations.presets.rename", { key: shown })}
                      title={t("formations.presets.rename", { key: shown })}
                      className="!px-2"
                    >
                      <Icon name="pencil" size={16} />
                    </Button>
                  )}
                  {preset && (
                    <Button
                      variant="secondary"
                      onClick={() => free && onCopy(key, free)}
                      disabled={busy || !free}
                      aria-label={t("formations.presets.duplicate", { key: shown })}
                      title={free ? t("formations.presets.duplicateTo", { key: shown, to: free }) : t("formations.presets.noFreeSlot")}
                      className="!px-2"
                    >
                      <Icon name="copy" size={16} />
                    </Button>
                  )}
                  {preset && (
                    <Button
                      variant="secondary"
                      onClick={() => void copyCode(key)}
                      disabled={busy}
                      aria-label={t("formations.presets.export", { key: shown })}
                      title={t(copied === key ? "formations.presets.exported" : "formations.presets.export", { key: shown })}
                      className={`!px-2 ${copied === key ? "!text-primary" : ""}`}
                    >
                      <Icon name={copied === key ? "check" : "upload"} size={16} />
                    </Button>
                  )}
                  {preset && (
                    <Button
                      variant="secondary"
                      onClick={() => void keepInAccount(key)}
                      disabled={busy}
                      aria-label={t("formations.presets.account.keep", { key: shown })}
                      title={t(kept?.key === key && !kept.error ? "formations.presets.account.kept" : "formations.presets.account.keep", { key: shown })}
                      className={`!px-2 ${kept?.key === key && !kept.error ? "!text-primary" : ""}`}
                    >
                      <Icon name={kept?.key === key && !kept.error ? "check" : "cloud"} size={16} />
                    </Button>
                  )}
                  {preset && (
                    <Button
                      variant="danger"
                      onClick={() => setPending({ key, action: "delete" })}
                      disabled={busy}
                      aria-label={t("formations.presets.delete", { key: shown })}
                      title={t("formations.presets.delete", { key: shown })}
                      className="!px-2"
                    >
                      <Icon name="trash2" size={16} />
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="text-sm text-destructive mt-3">{t("formations.presets.error")}</p>}
      {swaps && (
        <div className="mt-4 text-sm" role="status">
          {swaps.lines.length === 0 ? (
            <p className="text-muted-foreground">{t("formations.presets.applied", { key: presetDisplayName(swaps.key, presets[swaps.key]) })}</p>
          ) : (
            <>
              <p className="text-chart-4 font-semibold">{t("formations.presets.appliedWithSwaps", { key: presetDisplayName(swaps.key, presets[swaps.key]) })}</p>
              <ul className="mt-1 space-y-0.5">
                {swaps.lines.map((s, i) => (
                  <li key={i} className="text-muted-foreground">
                    {s.inName
                      ? t(`formations.presets.swap.${s.reason}`, { out: s.outName, in: s.inName })
                      : t(`formations.presets.noReplacement.${s.reason}`, { out: s.outName })}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
