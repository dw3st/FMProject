import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { formatEuros } from "@/Domain/money";
import { formatGameDate } from "@/GameInterface/formatDate";
import { Button } from "@/GameInterface/ui/Button";
import { Label } from "@/GameInterface/ui/Label";
import { OptionChips } from "@/GameInterface/ui/OptionChips";
import { StepperField } from "@/GameInterface/ui/StepperField";
import { fetchClubMembers, runMembersCampaign, setClubMembers, type ClubMembersView } from "@/GameInterface/Members/membersApi";

const ERRORS = ["invalidFee", "invalidDiscount", "alreadyDone", "full", "noMoney", "noClub", "noStadium", "lobby"];

/** Club members of the manager's club (`.claude/rules/game/members.md`): count, monthly fee, ticket discount, campaign. */
export function MembersPanel({ saveId }: { saveId: string }) {
  const { t, i18n } = useTranslation();
  const [view, setView] = useState<ClubMembersView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    let alive = true;
    void fetchClubMembers(saveId).then((r) => { if (alive && r.ok) setView(r.data); });
    return () => { alive = false; };
  }, [saveId]);

  if (!view) return null;
  const nf = (n: number) => Math.round(n).toLocaleString(i18n.language);
  const errorText = (code: string) => t(`clubMembers.errors.${ERRORS.includes(code) ? code : "generic"}`);

  const save = (body: { fee?: number; discount?: number }) => {
    setError(null);
    setNotice(null);
    setView({ ...view, members: { ...view.members, ...body } as ClubMembersView["members"] });
    const n = ++seq.current;
    void setClubMembers(saveId, body).then((r) => {
      if (n !== seq.current) return;
      if (r.ok) setView(r.data);
      else setError(errorText(r.error));
    });
  };
  const campaign = () => {
    setBusy(true);
    setError(null);
    void runMembersCampaign(saveId).then((r) => {
      setBusy(false);
      if (r.ok) {
        setView(r.data.view);
        setNotice(t("clubMembers.campaign.done", { gain: nf(r.data.gain), cost: formatEuros(r.data.cost) }));
      } else setError(errorText(r.error));
    });
  };

  const m = view.members;
  const share = view.capacity > 0 ? Math.round((m.count / view.capacity) * 100) : 0;
  const memberTicket = Math.round(view.ticketPrice * (1 - m.discount) * 10) / 10;
  const games = [...view.games].reverse().slice(0, 5);
  const trend = m.history && m.history.length >= 2 ? m.history.at(-1)!.count - m.history.at(-2)!.count : null;

  return (
    <section className="card-arcade rounded-md p-4 flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="font-display font-black uppercase text-xl leading-none m-0">{t("clubMembers.title")}</h3>
        <p className="text-sm text-muted-foreground m-0">{t("clubMembers.subtitle")}</p>
      </div>

      <div className="flex flex-wrap gap-x-8 gap-y-3 tabular-nums">
        <Figure label={t("clubMembers.count")}>
          {nf(m.count)}
          <span className="text-sm text-muted-foreground font-sans font-normal"> · {t("clubMembers.ofStadium", { pct: share })}</span>
        </Figure>
        <Figure label={t("clubMembers.target")} title={t("clubMembers.targetHint")}>{nf(view.target)}</Figure>
        <Figure label={t("clubMembers.monthly")}><span className="text-primary">{formatEuros(view.monthlyFees)}</span></Figure>
        {trend !== null && (
          <Figure label={t("clubMembers.lastMonth")}>
            <span className={trend > 0 ? "text-star-green" : trend < 0 ? "text-destructive" : ""}>{trend > 0 ? "+" : ""}{nf(trend)}</span>
          </Figure>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-6">
        <div className="flex flex-col gap-2">
          <Label>{t("clubMembers.fee")}</Label>
          <StepperField
            value={m.fee}
            onChange={(v) => save({ fee: Math.round(v) })}
            step={(v, dir) => v + dir}
            min={view.fee.min}
            max={view.fee.max}
            format={(v) => formatEuros(v)}
            parse={(s) => { const n = Number.parseInt(s.replace(/[^\d]/g, ""), 10); return Number.isFinite(n) ? n : null; }}
            downLabel={t("clubMembers.feeDown")}
            upLabel={t("clubMembers.feeUp")}
            ariaLabel={t("clubMembers.fee")}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>{t("clubMembers.discount")}</Label>
          <OptionChips
            aria-label={t("clubMembers.discount")}
            options={view.discounts.map((d) => ({ key: String(d), label: `${Math.round(d * 100)}%` }))}
            value={String(m.discount)}
            onChange={(k) => save({ discount: Number(k) })}
          />
        </div>
        {m.fee !== view.fee.default && (
          <Button variant="secondary" flush className="tabular-nums" onClick={() => save({ fee: view.fee.default })}>
            {t("clubMembers.feeDefault", { fee: formatEuros(view.fee.default) })}
          </Button>
        )}
      </div>
      <p className="text-sm text-muted-foreground m-0 tabular-nums">
        {t("clubMembers.ticketLine", { full: formatEuros(view.ticketPrice), member: formatEuros(memberTicket) })}
      </p>

      <div className="flex flex-wrap items-center gap-4">
        <Button className="tabular-nums" disabled={busy || !view.campaign.available} onClick={campaign}>
          {t("clubMembers.campaign.button", { cost: formatEuros(view.campaign.cost) })}
        </Button>
        <span className="text-sm text-muted-foreground">
          {view.campaign.available
            ? t("clubMembers.campaign.hint", { gain: nf(view.campaign.gain) })
            : t("clubMembers.campaign.used")}
        </span>
      </div>

      {games.length > 0 && (
        <div className="flex flex-col gap-1">
          <Label>{t("clubMembers.games")}</Label>
          {games.map((g) => (
            <div key={g.date + g.competition} className="flex items-center gap-3 text-sm tabular-nums">
              <span className="text-muted-foreground w-24 shrink-0">{formatGameDate(g.date, i18n.language)}</span>
              <span>{t("clubMembers.gameLine", { attendance: nf(g.attendance), members: nf(g.members) })}</span>
            </div>
          ))}
        </div>
      )}

      {(error || notice) && <p className={`text-sm m-0 ${error ? "text-destructive" : "text-star-green"}`}>{error ?? notice}</p>}
    </section>
  );
}

function Figure({ label, title, children }: { label: string; title?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1" title={title}>
      <Label>{label}</Label>
      <span className="font-display font-bold text-xl leading-none">{children}</span>
    </div>
  );
}
