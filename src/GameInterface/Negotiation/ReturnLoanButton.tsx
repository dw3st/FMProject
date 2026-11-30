import { useState } from "react";
import { DialogTitle } from "@headlessui/react";
import { useTranslation } from "react-i18next";
import { Button } from "@/GameInterface/ui/Button";
import { Icon } from "@/GameInterface/Icons";
import { ConfirmDialog } from "@/GameInterface/Components/ConfirmDialog";
import { Modal } from "@/GameInterface/Components/Modal";
import { formatDay } from "@/GameInterface/Dashboard/HomeCards";
import { windowClosedText } from "@/GameInterface/Transfers/transferWindow";

const KNOWN_ERRORS = ["windowClosed", "seatLoan", "notLoanedIn", "lobby"];

/**
 * Sends a player on loan at the manager's club back to his own club (12.39): the loan ends today. Full button on the
 * player page, a small blue icon on the squad row (user request, 12.44.2). With the manager's transfer window closed
 * (`windowOpensOn`), the button opens a notice with the opening date instead of the confirmation (user request, 12.47.2).
 */
export function ReturnLoanButton({ saveId, playerId, playerName, fromClubName, onReturned, compact = false, windowOpensOn = null }: {
  saveId: string;
  playerId: string;
  playerName: string;
  fromClubName: string;
  onReturned: () => void;
  compact?: boolean;
  /** Opening day of the manager's window when it is closed (`useTransferWindows`); null = open or unknown. */
  windowOpensOn?: string | null;
}) {
  const { t, i18n } = useTranslation();
  const [asking, setAsking] = useState(false);
  const [notice, setNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendBack = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/saves/${encodeURIComponent(saveId)}/loans/${encodeURIComponent(playerId)}/return`, { method: "POST" });
      const body = (await res.json().catch(() => ({}))) as { error?: string; opensOn?: string };
      if (!res.ok) {
        // The dialog stays open with the reason: on the squad row the icon has no room for it (user report).
        const known = KNOWN_ERRORS.includes(body.error ?? "") ? body.error! : "generic";
        setError(known === "windowClosed" && body.opensOn
          ? windowClosedText(t, i18n.language, body.opensOn)
          : t(`loanedIn.returnErrors.${known}`));
        return;
      }
      setAsking(false);
      onReturned();
    } finally {
      setBusy(false);
    }
  };
  const label = t("loanedIn.returnButton", { club: fromClubName });
  const closed = windowOpensOn !== null;
  const closedText = closed
    ? t("loanedIn.windowClosedBody", { date: windowOpensOn ? formatDay(windowOpensOn, i18n.language, "year") : "—" })
    : null;
  const ask = () => {
    setError(null);
    if (closed) setNotice(true);
    else setAsking(true);
  };

  return (
    <>
      {compact ? (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); ask(); }}
          disabled={busy}
          title={error ?? closedText ?? label}
          aria-label={label}
          className={`flex items-center justify-center w-9 h-8 border rounded-lg transition-all cursor-pointer disabled:opacity-50 ${
            closed
              ? "bg-card text-muted-foreground border-border hover:text-foreground"
              : "bg-primary/20 text-primary border-primary/40 hover:bg-primary hover:text-primary-foreground"
          }`}
        >
          <Icon name="arrow-left" className="w-4 h-4" />
        </button>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={ask} disabled={busy}>
            <Icon name="arrow-left" size={16} />
            {label}
          </Button>
          {error && !asking && <span role="alert" className="text-sm text-destructive">{error}</span>}
          {closed && !error && <span className="text-sm text-muted-foreground">{t("loanedIn.windowClosedTitle")}</span>}
        </div>
      )}
      <ConfirmDialog
        open={asking}
        title={t("loanedIn.returnTitle", { name: playerName })}
        body={t("loanedIn.returnBody", { name: playerName, club: fromClubName })}
        confirmLabel={t("loanedIn.returnConfirm")}
        onConfirm={() => void sendBack()}
        onClose={() => setAsking(false)}
        busy={busy}
        error={error}
      />
      <Modal open={notice} onClose={() => setNotice(false)} size="sm">
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="shrink-0 p-2 rounded-lg bg-secondary/40 text-muted-foreground">
              <Icon name="clock" size={20} />
            </span>
            <DialogTitle as="h2" className="text-lg font-bold font-display text-foreground m-0">
              {t("loanedIn.windowClosedTitle")}
            </DialogTitle>
          </div>
          <p className="text-sm text-muted-foreground m-0">{closedText}</p>
          <div className="flex justify-end mt-2">
            <Button onClick={() => setNotice(false)}>{t("loanedIn.windowClosedOk")}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
