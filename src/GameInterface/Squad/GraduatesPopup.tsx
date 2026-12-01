import { useState } from "react";
import { DialogTitle } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { Modal } from "@/GameInterface/Components/Modal";
import { Button } from "@/GameInterface/ui/Button";
import { PlayerFace, playerInitials } from "@/GameInterface/Components/PlayerFace";
import { formatGameDate } from "@/GameInterface/formatDate";
import { getDetailedPositionColor } from "@/GameInterface/positionHelpers";
import { overallAvg } from "@/Domain/playerRating";
import { attrDisplay } from "@/Domain/attributes";
import type { GraduateAction } from "@/Domain/youth/graduates";
import type { RosterPlayer, Squad } from "@/types/playerTypes";

const SEEN_KEY = "fm.graduatesPopup.seen";

const seenIds = (): string => {
  try { return sessionStorage.getItem(SEEN_KEY) ?? ""; } catch { return ""; }
};

const ACTIONS: { action: GraduateAction; variant: "primary" | "secondary" }[] = [
  { action: "promote", variant: "primary" },
  { action: "sell", variant: "secondary" },
  { action: "loan", variant: "secondary" },
  { action: "release", variant: "secondary" },
];

/**
 * Academy graduates (`youth.md` → "Formandos"): who reached the age limit at the rollover pops up on the dashboard,
 * once per set of players and browser session, with promote / sell / loan / release. "Decide later" closes it; the
 * academy tab and the inbox keep them until the last day.
 */
export function GraduatesPopup({ saveId, squad, onDone }: { saveId: string; squad: Squad; onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const [answered, setAnswered] = useState<Record<string, GraduateAction>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const graduates = (squad.youth ?? []).filter((p) => p.graduating);
  const key = graduates.map((p) => p.id).sort().join(",");
  if (graduates.length === 0 || closed || seenIds() === key) return null;
  const close = () => {
    try { sessionStorage.setItem(SEEN_KEY, key); } catch { /* shows again next time */ }
    setClosed(true);
    if (Object.keys(answered).length > 0) onDone();
  };
  const decide = async (p: RosterPlayer, action: GraduateAction) => {
    setBusy(p.id);
    setError(null);
    try {
      const res = await fetch(`/api/saves/${saveId}/youth/${encodeURIComponent(p.id)}/graduate`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }),
      });
      if (res.ok) setAnswered((a) => ({ ...a, [p.id]: action }));
      else {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error === "squadFull" ? t("graduates.squadFull") : t("graduates.error"));
      }
    } catch {
      setError(t("graduates.error"));
    } finally {
      setBusy(null);
    }
  };
  const allDone = graduates.every((p) => answered[p.id]);
  return (
    <Modal open onClose={close} size="lg">
      <div className="p-6 flex flex-col gap-4">
        <DialogTitle className="font-display font-black uppercase text-xl leading-none m-0">{t("graduates.title")}</DialogTitle>
        <p className="text-sm text-muted-foreground m-0">
          {t("graduates.body", { date: formatGameDate(graduates[0]!.graduating!.until, i18n.language) })}
        </p>
        <ul className="m-0 p-0 list-none flex flex-col divide-y divide-border/50">
          {graduates.map((p) => {
            const done = answered[p.id];
            const pos = p.naturalPosition ?? p.positions[0] ?? "";
            return (
              <li key={p.id} className="py-3 flex flex-wrap items-center gap-3">
                <PlayerFace playerId={p.id} nationality={p.nationality} clubColors={squad.colors} size={32} fallback={playerInitials(p.name)} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-foreground truncate">{p.name}</div>
                  <div className="text-sm text-muted-foreground tabular-nums">
                    <span className={getDetailedPositionColor(pos)}>{t(`roles.detailedAbbr.${pos}`, { defaultValue: pos })}</span>
                    {" · "}{t("graduates.age", { age: p.age })}{" · "}OVR {attrDisplay(overallAvg(p))}
                  </div>
                </div>
                {done ? (
                  <span className="text-sm text-muted-foreground">{t(`graduates.done.${done}`)}</span>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {ACTIONS.map(({ action, variant }) => (
                      <Button key={action} variant={variant} disabled={busy !== null} onClick={() => void decide(p, action)}>
                        {t(`graduates.action.${action}`)}
                      </Button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {error && <p className="text-sm text-destructive m-0">{error}</p>}
        <div className="flex justify-end">
          <Button variant={allDone ? "primary" : "secondary"} onClick={close}>{allDone ? t("common.close") : t("graduates.later")}</Button>
        </div>
      </div>
    </Modal>
  );
}
