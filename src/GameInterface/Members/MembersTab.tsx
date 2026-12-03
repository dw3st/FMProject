import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { OptionChips } from "@/GameInterface/ui/OptionChips";
import { ClubCell, CrestCell, LoadMoreButton, NameCell, NumberCell, RankCell, StatsHead, StatsRow, StatsTable } from "@/GameInterface/Components/StatsTable";
import { fetchMembersRanking } from "@/GameInterface/Members/membersApi";
import { competitionName } from "@/Domain/world/labels";
import type { MembersPageView, MembersRow, MembersScope } from "@/Domain/members/members";
import type { LeagueData } from "@/types/playerTypes";

const PAGE = 50;

/** "Sócios" tab of the Stats screen (`.claude/rules/game/members.md`): clubs by members. */
export function MembersTab({ saveId, leagues, refreshKey }: { saveId: string; leagues: LeagueData[]; refreshKey?: string }) {
  const { t, i18n } = useTranslation();
  const [scope, setScope] = useState<MembersScope>("league");
  const [view, setView] = useState<MembersPageView | undefined>(undefined);
  const [rows, setRows] = useState<MembersRow[]>([]);
  const [error, setError] = useState(false);
  const [more, setMore] = useState<"idle" | "loading" | "failed">("idle");

  useEffect(() => {
    let cancelled = false;
    setView(undefined);
    setRows([]);
    setError(false);
    setMore("idle");
    fetchMembersRanking(saveId, scope, 0, PAGE)
      .then((v) => { if (!cancelled) { setView(v); setRows(v.items); } })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [saveId, scope, refreshKey]);

  const loadMore = () => {
    setMore("loading");
    fetchMembersRanking(saveId, scope, rows.length, PAGE)
      .then((v) => { setRows((r) => [...r, ...v.items]); setMore("idle"); })
      .catch(() => setMore("failed"));
  };

  const nf = (n: number) => Math.round(n).toLocaleString(i18n.language);
  const mine = view?.mine ?? null;
  return (
    <div className="flex flex-col gap-4">
      <OptionChips
        aria-label={t("clubMembers.ranking.scopeLabel")}
        options={[
          { key: "league" as const, label: t("fanbase.scope.league") },
          { key: "country" as const, label: t("fanbase.scope.country") },
          { key: "world" as const, label: t("fanbase.scope.world") },
        ]}
        value={scope}
        onChange={setScope}
      />

      {mine && (
        <div className="card-arcade rounded-md px-4 py-3 flex flex-wrap items-center gap-x-8 gap-y-2">
          <Figure label={t("fanbase.mine.rank")}>{t("fanbase.mine.rankValue", { rank: mine.rank, total: view!.total })}</Figure>
          <Figure label={t("clubMembers.count")}>{nf(mine.members)}</Figure>
          <Figure label={t("clubMembers.ranking.share")}>{mine.capacity > 0 ? `${Math.round((mine.members / mine.capacity) * 100)}%` : "–"}</Figure>
        </div>
      )}

      {error ? (
        <p className="text-sm text-muted-foreground">{t("statsScreen.loadFailed")}</p>
      ) : view === undefined ? (
        <p className="text-sm text-muted-foreground">{t("statsScreen.loading")}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("fanbase.empty")}</p>
      ) : (
        <>
          <StatsTable
            head={
              <>
                <StatsHead align="center">#</StatsHead>
                <StatsHead className="w-12"><span className="sr-only">{t("fanbase.crest")}</span></StatsHead>
                <StatsHead>{t("fanbase.club")}</StatsHead>
                <StatsHead>{t("fanbase.league")}</StatsHead>
                <StatsHead align="center">{t("clubMembers.count")}</StatsHead>
                <StatsHead align="center" title={t("clubMembers.ranking.shareLong")}>{t("clubMembers.ranking.share")}</StatsHead>
              </>
            }
          >
            {rows.map((r) => {
              const own = r.squadId === mine?.squadId;
              return (
                <StatsRow key={r.squadId} highlight={own}>
                  <RankCell rank={r.rank} />
                  <CrestCell squadId={r.squadId} />
                  <NameCell highlight={own} href={`/squad/${r.leagueSlug}/${r.squadId}`}><span className="truncate">{r.name}</span></NameCell>
                  <ClubCell>{competitionName(r.leagueSlug, leagues, i18n.language)}</ClubCell>
                  <NumberCell strong>{r.real ? nf(r.members) : `~${nf(r.members)}`}</NumberCell>
                  <NumberCell>{r.capacity > 0 ? `${Math.round((r.members / r.capacity) * 100)}%` : "–"}</NumberCell>
                </StatsRow>
              );
            })}
          </StatsTable>
          {rows.length < view.total && (
            <LoadMoreButton
              onClick={loadMore}
              loading={more === "loading"}
              failed={more === "failed"}
              label={t("fanbase.loadMore")}
              loadingLabel={t("statsScreen.loading")}
              failedLabel={t("statsScreen.loadFailed")}
            />
          )}
        </>
      )}
      <p className="m-0 text-sm text-muted-foreground">{t("clubMembers.ranking.note")}</p>
    </div>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">{label}</span>
      <span className="font-display font-bold tabular-nums text-xl leading-none">{children}</span>
    </div>
  );
}
