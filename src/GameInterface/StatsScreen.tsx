import { MAIN_ROLE_ABBR } from "@/GameInterface/positionHelpers";
import { ClubLink } from "@/GameInterface/Components/EntityLinks";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTableSort } from "@/GameInterface/ui/tableSort";
import { useTranslation } from "react-i18next";
import { ScreenTitle } from "@/GameInterface/ui/ScreenTitle";
import { ChampionsTab } from "@/GameInterface/Champions/ChampionsTab";
import { MembersTab } from "@/GameInterface/Members/MembersTab";
import { FanbaseTab } from "@/GameInterface/Fanbase/FanbaseTab";
import { ScreenContainer } from "@/GameInterface/ui/ScreenContainer";
import { SelectCombobox } from "@/GameInterface/Components/SelectCombobox";
import {
  ClubCell, CrestCell, LoadMoreButton, NameCell, NumberCell, RankCell, StatsCell, StatsDetailRow, StatsHead, StatsRow, StatsTable,
} from "@/GameInterface/Components/StatsTable";
import { StarBadge } from "@/GameInterface/Components/StarBadge";
import { SegmentedTabs } from "@/GameInterface/ui/SegmentedTabs";
import { useGameSave } from "@/GameInterface/GameSaveProvider";
import { useStarPlayers } from "@/GameInterface/useStarPlayers";
import { ALL_COMPETITIONS, type CompetitionRankings, type RankingRow } from "@/Domain/stats/rankings";
import { statsCompetitionOptions } from "@/GameInterface/statsCompetitionOptions";
import type { LeagueData, RetiredPlayer } from "@/types/playerTypes";
import { RetiredProfile } from "@/GameInterface/Components/RetiredProfile";
import { Flag } from "@/GameInterface/Components/Flag";
import { nationalityFlagCode } from "@/Domain/world/nationalityFlag";
import { ManagerRanking } from "@/GameInterface/Components/ManagerRanking";
import { JobPosts } from "@/GameInterface/Components/JobPosts";
import type { CountryEntry } from "@/types/worldTypes";
import countriesRaw from "@/Data/countries.json";
import { OptionChips } from "@/GameInterface/ui/OptionChips";
import { AwardsView } from "@/GameInterface/Awards/AwardsView";
import { RefereesTab } from "@/GameInterface/Referees/RefereesTab";
import { Chip } from "@/GameInterface/ui/Chip";
import { nationalityDisplayName } from "@/Domain/world/labels";
import { Icon } from "@/GameInterface/Icons";
import { Button } from "@/GameInterface/ui/Button";
import { Notice } from "@/GameInterface/ui/Notice";
import { formatEuros } from "@/Domain/money";
import { useFavoriteCompetitions } from "@/GameInterface/useFavoriteCompetitions";
import { navigate } from "@/GameInterface/router/navigation";

const COUNTRY_BY_NAME = new Map(Object.values(countriesRaw as Record<string, CountryEntry>).map((c) => [c.name, c]));

type Tab = "rankings" | "team" | "retired" | "managers" | "awards" | "referees" | "champions" | "fanbase" | "members";
const TABS: Tab[] = ["rankings", "team", "retired", "managers", "awards", "referees", "champions", "fanbase", "members"];
type TableKey = keyof CompetitionRankings;
const TABLES: TableKey[] = ["scorers", "assists", "ratings", "appearances"];
/** Column label of each ranking table's value. */
const VALUE_LABEL: Record<TableKey, string> = {
  scorers: "statsScreen.goals", assists: "statsScreen.assists", ratings: "statsScreen.rating", appearances: "statsScreen.games",
};
type Stars = ReturnType<typeof useStarPlayers>;

function playerHref(leagueSlug: string, squadId: string, playerId: string) {
  return `/player/${encodeURIComponent(leagueSlug)}/${encodeURIComponent(squadId)}/${encodeURIComponent(playerId)}`;
}

function RankingTable({
  title, valueLabel, rows, myClubId, decimals, leagueSlug, stars,
}: {
  title: string;
  valueLabel: string;
  rows: RankingRow[];
  myClubId: string;
  decimals?: boolean;
  leagueSlug: string;
  stars: Stars;
}) {
  const { t } = useTranslation();
  const ranked = useMemo(() => rows.map((r, i) => ({ ...r, rank: i + 1 })), [rows]);
  const { sorted, head } = useTableSort(ranked, {
    rank: (r) => -r.rank, name: (r) => r.name, club: (r) => r.clubName, value: (r) => r.value,
  });
  return (
    <section className="min-w-0">
      <h2 className="font-display font-black uppercase text-xl leading-none m-0 mb-3">{title}</h2>
      <StatsTable
        head={<>
          <StatsHead align="center" sort={head("rank")}>#</StatsHead>
          <StatsHead />
          <StatsHead sort={head("name")}>{t("statsScreen.player")}</StatsHead>
          <StatsHead sort={head("club")}>{t("statsScreen.club")}</StatsHead>
          <StatsHead align="center" sort={head("value")}>{valueLabel}</StatsHead>
        </>}
      >
        {sorted.map((r) => {
          const kind = stars.get(r.playerId);
          return (
            <StatsRow key={r.playerId} highlight={r.squadId === myClubId}>
              <RankCell rank={r.rank} />
              <CrestCell squadId={r.squadId} />
              <NameCell href={playerHref(leagueSlug, r.squadId, r.playerId)}>
                <span className="truncate">{r.name}</span>
                {kind && <StarBadge kind={kind} />}
              </NameCell>
              <ClubCell><ClubLink id={r.squadId}>{r.clubName}</ClubLink></ClubCell>
              <NumberCell strong>{decimals ? r.value.toFixed(2) : r.value}</NumberCell>
            </StatsRow>
          );
        })}
      </StatsTable>
    </section>
  );
}

function TeamTable({ stars }: { stars: Stars }) {
  const { t } = useTranslation();
  const { squad, session } = useGameSave();
  const list = useMemo(() => (squad?.players ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    games: p.seasonLog?.appearances ?? 0,
    goals: p.seasonLog?.goals ?? 0,
    assists: p.seasonLog?.assists ?? 0,
    rating: p.seasonLog?.appearances ? p.seasonLog.avgRating ?? 0 : null,
  })), [squad]);
  const { sorted: rows, head, sort: sortState } = useTableSort(list, {
    name: (r) => r.name, games: (r) => r.games, goals: (r) => r.goals, assists: (r) => r.assists, rating: (r) => r.rating,
  }, { key: "games", dir: "desc" });
  const sort = sortState?.key;
  const header = (key: string, label: string, align: "left" | "center" = "center") => (
    <StatsHead align={align} sort={head(key)}>{label}</StatsHead>
  );

  const clubId = squad?.id ?? session?.clubId ?? "";
  return (
    <StatsTable
      className="max-w-3xl"
      head={<>
        <StatsHead />
        {header("name", t("statsScreen.player"), "left")}
        {header("games", t("statsScreen.games"))}
        {header("goals", t("statsScreen.goals"))}
        {header("assists", t("statsScreen.assists"))}
        {header("rating", t("statsScreen.rating"))}
      </>}
    >
      {rows.map((r) => {
        const kind = stars.get(r.id);
        return (
          <StatsRow key={r.id}>
            <CrestCell squadId={clubId} />
            <NameCell href={playerHref(session?.leagueSlug ?? "", session?.clubId ?? "", r.id)}>
              <span className="truncate">{r.name}</span>
              {kind && <StarBadge kind={kind} />}
            </NameCell>
            <NumberCell strong={sort === "games"}>{r.games}</NumberCell>
            <NumberCell strong={sort === "goals"}>{r.goals}</NumberCell>
            <NumberCell strong={sort === "assists"}>{r.assists}</NumberCell>
            <NumberCell strong={sort === "rating"}>{r.rating !== null ? r.rating.toFixed(2) : "-"}</NumberCell>
          </StatsRow>
        );
      })}
    </StatsTable>
  );
}

type RetiredRow = RetiredPlayer & {
  clubName: string | null;
  /** A legend (world class at retirement): the fee to bring him back, or who already did. */
  legend: {
    fee: number | null;
    back: { via: "points" | "money" | "reborn"; mine: boolean; manager: string | null; on: string | null } | null;
  } | null;
  /** Starred by this manager (tester report). */
  favorite?: boolean;
};
type RetiredFilter = "mine" | "legends" | "favorites" | "all";

const RETIRED_PAGE = 50;
const NO_RETIRED: RetiredRow[] = [];

/** The retired players; `legendsOnly` shows just the legends, without the filter chips (the manager's shop, 8.9.36). */
export function RetiredList({ saveId, leagues, legendsOnly = false }: { saveId: string; leagues: LeagueData[]; legendsOnly?: boolean }) {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState<RetiredFilter>(legendsOnly ? "legends" : "mine");
  const mine = filter === "mine";
  const legends = filter === "legends";
  // Name search (debounced), nationality and "highlights only", on by default (tester reports).
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [nation, setNation] = useState("");
  const [notable, setNotable] = useState(true);
  const [nations, setNations] = useState<string[]>([]);
  const [year, setYear] = useState("");
  const [line, setLine] = useState("");
  const [years, setYears] = useState<number[]>([]);
  useEffect(() => {
    const id = setTimeout(() => setSearch(searchText.trim()), 300);
    return () => clearTimeout(id);
  }, [searchText]);
  const [hiredThisSeason, setHiredThisSeason] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [hiring, setHiring] = useState(false);
  const [hireMsg, setHireMsg] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const [reload, setReload] = useState(0);
  const [rows, setRows] = useState<RetiredRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const careerOf = (r: RetiredRow) => (r.history ?? []).reduce((acc, h) => ({ apps: acc.apps + h.apps, goals: acc.goals + h.goals }), { apps: 0, goals: 0 });
  const { sorted: sortedRetired, head: retiredHead } = useTableSort(rows ?? NO_RETIRED, {
    name: (r) => r.name, age: (r) => r.age, club: (r) => r.clubName, apps: (r) => careerOf(r).apps, goals: (r) => careerOf(r).goals,
  });
  // Bumped on every filter change, so a "load more" answer for the old filter is dropped.
  const generation = useRef(0);

  const fetchPage = (offset: number) =>
    fetch(`/api/saves/${saveId}/retired?offset=${offset}&limit=${RETIRED_PAGE}${mine ? "&mine=1" : ""}${legends ? "&legends=1" : ""}${filter === "favorites" ? "&favorites=1" : ""}`
      + `${notable && !legends ? "&notable=1" : ""}${search ? `&q=${encodeURIComponent(search)}` : ""}${nation ? `&nation=${encodeURIComponent(nation)}` : ""}${year ? `&year=${year}` : ""}${line ? `&line=${line}` : ""}`)
      .then((r) => (r.ok
        ? (r.json() as Promise<{ total: number; items: RetiredRow[]; nations: string[]; years?: number[]; legendHire: { thisSeason: boolean } }>)
        : Promise.reject(new Error(String(r.status)))));

  useEffect(() => {
    let cancelled = false;
    generation.current++;
    setRows(null);
    setError(false);
    setOpen(null);
    setLoadingMore(false);
    setMoreFailed(false);
    fetchPage(0)
      .then((d) => { if (!cancelled) { setRows(d.items); setTotal(d.total); setNations(d.nations ?? []); setYears(d.years ?? []); setHiredThisSeason(d.legendHire.thisSeason); } })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveId, filter, reload, notable, search, nation, year, line]);

  const toggleFavorite = async (id: string, on: boolean) => {
    const res = await fetch(`/api/saves/${saveId}/retired/${encodeURIComponent(id)}/favorite`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ on }),
    }).catch(() => null);
    if (!res?.ok) {
      const body = (await res?.json().catch(() => null)) as { error?: string } | null;
      setHireMsg({ kind: "error", text: t(body?.error === "favoritesFull" ? "statsScreen.retired.favoritesFull" : "warnings.errors.loadFailed") });
      return;
    }
    setRows((prev) => {
      if (!prev) return prev;
      // In the Favourites list an unstarred player leaves it.
      if (!on && filter === "favorites") return prev.filter((r) => r.id !== id);
      return prev.map((r) => (r.id === id ? { ...r, favorite: on } : r));
    });
  };

  const hire = async (r: RetiredRow) => {
    setHiring(true);
    setHireMsg(null);
    const res = await fetch(`/api/saves/${saveId}/legends/${encodeURIComponent(r.id)}/hire`, { method: "POST" }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { error?: string } | null;
    setHiring(false);
    setConfirming(null);
    if (res?.ok) {
      setHireMsg({ kind: "info", text: t("statsScreen.retired.legend.hired", { name: r.name }) });
      setReload((n) => n + 1);
    } else {
      setHireMsg({ kind: "error", text: t(`statsScreen.retired.legend.errors.${body?.error ?? "generic"}`, { defaultValue: t("statsScreen.retired.legend.errors.generic") }) });
    }
  };

  const loadMore = () => {
    if (!rows || loadingMore) return;
    const gen = generation.current;
    setLoadingMore(true);
    setMoreFailed(false);
    fetchPage(rows.length)
      .then((d) => { if (gen === generation.current) { setRows([...rows, ...d.items]); setTotal(d.total); } })
      .catch(() => { if (gen === generation.current) setMoreFailed(true); })
      .finally(() => { if (gen === generation.current) setLoadingMore(false); });
  };

  const nationOptions = [
    { value: "", label: t("statsScreen.retired.allNations") },
    ...nations
      .map((n) => ({ value: n, label: nationalityDisplayName(n, i18n.language, t) }))
      .sort((a, b) => a.label.localeCompare(b.label, i18n.language)),
  ];
  const filters = (
    <div className="mb-3 flex flex-col gap-3">
      {!legendsOnly && <div className="flex flex-wrap items-center gap-3">
        <OptionChips
          options={[
            { key: "mine", label: t("statsScreen.retired.mine") },
            { key: "legends", label: t("statsScreen.retired.legends") },
            { key: "favorites", label: t("statsScreen.retired.favorites") },
            { key: "all", label: t("statsScreen.retired.all") },
          ]}
          value={filter}
          onChange={(k) => { setFilter(k); setHireMsg(null); setConfirming(null); }}
        />
        {!legends && (
          <Chip selected={notable} onClick={() => setNotable((v) => !v)} title={t("statsScreen.retired.notableHint")}>
            {t("statsScreen.retired.notable")}
          </Chip>
        )}
      </div>}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">{t("statsScreen.retired.searchLabel")}</span>
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t("statsScreen.retired.searchPlaceholder")}
            maxLength={60}
            className="h-10 w-64 rounded border border-border bg-transparent px-3 text-sm text-foreground focus:border-primary focus:outline-none"
          />
        </label>
        <SelectCombobox
          label={t("statsScreen.retired.nation")}
          labelId="retired-nation"
          value={nation}
          onChange={setNation}
          options={nationOptions}
          placeholder={t("statsScreen.retired.searchPlaceholder")}
          className="w-64"
        />
        <SelectCombobox
          label={t("statsScreen.retired.year")}
          labelId="retired-year"
          value={year}
          onChange={setYear}
          options={[{ value: "", label: t("statsScreen.retired.allYears") }, ...years.map((y) => ({ value: String(y), label: String(y) }))]}
          placeholder={t("statsScreen.retired.searchPlaceholder")}
          className="w-44"
        />
      </div>
      <OptionChips
        options={[
          { key: "", label: t("statsScreen.retired.allLines") },
          { key: "GK", label: MAIN_ROLE_ABBR.GK },
          { key: "Defender", label: MAIN_ROLE_ABBR.Defender },
          { key: "Midfielder", label: MAIN_ROLE_ABBR.Midfielder },
          { key: "Forward", label: MAIN_ROLE_ABBR.Forward },
        ]}
        value={line}
        onChange={setLine}
      />
    </div>
  );

  const legendCell = (r: RetiredRow) => {
    if (!r.legend) return null;
    const back = r.legend.back;
    if (back) {
      const who = back.mine ? t("statsScreen.retired.legend.byYou") : back.manager ?? t("statsScreen.retired.legend.byOther");
      return (
        <span className="text-sm text-muted-foreground">
          {t(`statsScreen.retired.legend.back.${back.via}`, { who })}
          {back.on && <span className="tabular-nums"> · {new Date(`${back.on}T00:00:00`).toLocaleDateString(i18n.language)}</span>}
        </span>
      );
    }
    if (r.legend.fee === null) return <span className="text-sm text-muted-foreground">{t("statsScreen.retired.legend.notThisSeason")}</span>;
    const fee = formatEuros(r.legend.fee);
    if (hiredThisSeason) return <span className="text-sm text-muted-foreground">{t("statsScreen.retired.legend.oncePerSeason")}</span>;
    return confirming === r.id ? (
      <span className="flex items-center gap-3">
        <Button disabled={hiring} onClick={() => void hire(r)}>{t("statsScreen.retired.legend.confirm", { fee })}</Button>
        <Button variant="secondary" disabled={hiring} onClick={() => setConfirming(null)}>{t("common.cancel")}</Button>
      </span>
    ) : (
      <Button variant="secondary" onClick={() => setConfirming(r.id)}>{t("statsScreen.retired.legend.hire", { fee })}</Button>
    );
  };

  if (error) return <>{filters}<p className="text-sm text-muted-foreground">{t("statsScreen.loadFailed")}</p></>;
  if (!rows) return <>{filters}<p className="text-sm text-muted-foreground">{t("statsScreen.loading")}</p></>;
  if (rows.length === 0) {
    return <>{filters}<p className="text-sm text-muted-foreground">{t(search || nation || year ? "statsScreen.retired.emptyFiltered" : mine ? "statsScreen.retired.emptyMine" : legends ? "statsScreen.retired.emptyLegends" : filter === "favorites" ? "statsScreen.retired.emptyFavorites" : "statsScreen.retired.empty")}</p></>;
  }
  return (
    <div className={legends ? "max-w-6xl" : "max-w-4xl"}>
      {filters}
      {legends && <p className="text-sm text-muted-foreground mt-0 mb-3">{t("statsScreen.retired.legend.about")}</p>}
      {hireMsg && <div className="mb-3"><Notice kind={hireMsg.kind}>{hireMsg.text}</Notice></div>}
      <StatsTable
        head={<>
          <StatsHead />
          <StatsHead sort={retiredHead("name")}>{t("statsScreen.player")}</StatsHead>
          <StatsHead align="center" sort={retiredHead("age")}>{t("statsScreen.retired.age")}</StatsHead>
          <StatsHead sort={retiredHead("club")}>{t("statsScreen.retired.lastClub")}</StatsHead>
          <StatsHead align="center" sort={retiredHead("apps")}>{t("career.apps")}</StatsHead>
          <StatsHead align="center" sort={retiredHead("goals")}>{t("career.goals")}</StatsHead>
          {legends && <StatsHead>{t("statsScreen.retired.legend.status")}</StatsHead>}
          <StatsHead />
        </>}
      >
        {sortedRetired.map((r) => {
          const hist = r.history ?? [];
          const apps = hist.reduce((a, h) => a + h.apps, 0);
          const goals = hist.reduce((a, h) => a + h.goals, 0);
          const isOpen = open === r.id;
          return [
            <StatsRow key={r.id}>
              <CrestCell squadId={r.squadId} />
              <NameCell>
                <button
                  type="button"
                  onClick={() => void toggleFavorite(r.id, !r.favorite)}
                  aria-pressed={!!r.favorite}
                  aria-label={t(r.favorite ? "statsScreen.retired.unfavorite" : "statsScreen.retired.favorite")}
                  title={t(r.favorite ? "statsScreen.retired.unfavorite" : "statsScreen.retired.favorite")}
                  className={`shrink-0 inline-flex items-center justify-center w-8 h-8 bg-transparent border-0 p-0 cursor-pointer ${r.favorite ? "text-chart-4" : "text-muted-foreground hover:text-foreground"}`}
                >
                  <Icon name={r.favorite ? "star-filled" : "star"} size={16} />
                </button>
                {r.nationality && nationalityFlagCode(r.nationality) && (
                  <span title={nationalityDisplayName(r.nationality, i18n.language, t)} className="shrink-0 inline-flex">
                    <Flag code={nationalityFlagCode(r.nationality)!} />
                  </span>
                )}
                <span className="truncate">{r.name}</span>
              </NameCell>
              <NumberCell>{r.age}</NumberCell>
              <ClubCell>{r.clubName ? <ClubLink id={r.squadId ?? ""}>{r.clubName}</ClubLink> : "-"}</ClubCell>
              <NumberCell>{apps}</NumberCell>
              <NumberCell>{goals}</NumberCell>
              {legends && <StatsCell>{legendCell(r)}</StatsCell>}
              <StatsCell align="right">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : r.id)}
                  className="min-h-8 bg-transparent border-0 p-0 text-sm text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {isOpen ? t("statsScreen.retired.hide") : t("statsScreen.retired.show")}
                </button>
              </StatsCell>
            </StatsRow>,
            isOpen && (
              <StatsDetailRow key={`${r.id}-career`} colSpan={legends ? 8 : 7}>
                <RetiredProfile saveId={saveId} retiredId={r.id} leagues={leagues} />
              </StatsDetailRow>
            ),
          ];
        })}
      </StatsTable>
      {rows.length < total && (
        <LoadMoreButton
          onClick={loadMore}
          loading={loadingMore}
          failed={moreFailed}
          label={t("statsScreen.retired.loadMore")}
          loadingLabel={t("statsScreen.loading")}
          failedLabel={t("statsScreen.loadFailed")}
        />
      )}
    </div>
  );
}

export function StatsScreen() {
  const { t, i18n } = useTranslation();
  const { session, currentDate, loading: saveLoading } = useGameSave();
  const stars = useStarPlayers(session?.saveId, currentDate);

  const [leagues, setLeagues] = useState<LeagueData[]>([]);
  const [tab, setTab] = useState<Tab>(() => {
    const q = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tab") : null;
    return TABS.includes(q as Tab) ? (q as Tab) : "rankings";
  });
  const [competition, setCompetition] = useState<string | null>(null);
  const [data, setData] = useState<CompetitionRankings | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!saveLoading && !session) navigate("/new-game");
  }, [saveLoading, session]);

  useEffect(() => {
    void fetch("/api/leagues").then((r) => (r.ok ? r.json() : [])).then(setLeagues).catch(() => setLeagues([]));
  }, []);

  const ownLeague = session?.leagueSlug ?? "";
  const active = competition ?? ALL_COMPETITIONS;

  const options = useMemo(
    () => (leagues.length > 0 ? statsCompetitionOptions(leagues, COUNTRY_BY_NAME, i18n.language, t) : []),
    [leagues, i18n.language, t],
  );

  const { favorites, toggle: toggleFavorite } = useFavoriteCompetitions();
  const favoriteOptions = useMemo(
    () => favorites.map((slug) => options.find((o) => o.value === slug)).filter((o) => o !== undefined),
    [favorites, options],
  );
  const isFavorite = favorites.includes(active);

  useEffect(() => {
    if (!session?.saveId || !active || tab !== "rankings") return;
    let cancelled = false;
    setData(null);
    setError(false);
    fetch(`/api/saves/${session.saveId}/stats?competition=${encodeURIComponent(active)}`)
      .then((r) => (r.ok ? (r.json() as Promise<CompetitionRankings>) : Promise.reject(new Error(String(r.status)))))
      .then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [session?.saveId, active, tab, currentDate]);

  return (
    <ScreenContainer>
        <ScreenTitle accent={t("screenTitles.stats.accent")}>
          {t("screenTitles.stats.main")}
        </ScreenTitle>

        <SegmentedTabs
          tabs={[
            { key: "rankings" as const, label: t("statsScreen.rankings") },
            { key: "team" as const, label: t("statsScreen.myTeam") },
            { key: "retired" as const, label: t("statsScreen.retired.tab") },
            { key: "managers" as const, label: t("statsScreen.managers.tab") },
            { key: "awards" as const, label: t("statsScreen.awards.tab") },
            { key: "referees" as const, label: t("statsScreen.referees.tab") },
            { key: "champions" as const, label: t("champions.tab") },
            { key: "fanbase" as const, label: t("fanbase.tab") },
            { key: "members" as const, label: t("clubMembers.ranking.tab") },
          ]}
          active={tab}
          onChange={setTab}
        />

        {tab === "rankings" && options.length > 0 && (
          <div className="flex flex-wrap items-end gap-3">
            <SelectCombobox
              label={t("statsScreen.competition")}
              labelId="stats-competition"
              value={active}
              onChange={setCompetition}
              options={options}
              placeholder={t("leagues.searchLeaguesPlaceholder")}
              className="w-full max-w-sm"
            />
            <button
              type="button"
              onClick={() => toggleFavorite(active)}
              aria-pressed={isFavorite}
              aria-label={t(isFavorite ? "statsScreen.favorites.remove" : "statsScreen.favorites.add")}
              title={t(isFavorite ? "statsScreen.favorites.remove" : "statsScreen.favorites.add")}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-card transition-colors ${isFavorite ? "text-chart-4" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon name={isFavorite ? "star-filled" : "star"} size={18} />
            </button>
            {favoriteOptions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("statsScreen.favorites.label")}>
                {favoriteOptions.map((o) => (
                  <Chip key={o.value} selected={o.value === active} onClick={() => setCompetition(o.value)}>
                    {o.label}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "team" ? (
          <TeamTable stars={stars} />
        ) : tab === "retired" ? (
          session?.saveId ? <RetiredList saveId={session.saveId} leagues={leagues} /> : null
        ) : tab === "managers" ? (
          session?.saveId ? <ManagersTab saveId={session.saveId} leagues={leagues} refreshKey={currentDate ?? undefined} defaultLeague={session.leagueSlug ?? leagues[0]?.slug ?? ""} /> : null
        ) : tab === "champions" ? (
          session?.saveId ? <ChampionsTab saveId={session.saveId} leagues={leagues} countryByName={COUNTRY_BY_NAME} myClubId={session.clubId ?? ""} refreshKey={currentDate ?? undefined} /> : null
        ) : tab === "members" ? (
          session?.saveId ? <MembersTab saveId={session.saveId} leagues={leagues} refreshKey={currentDate ?? undefined} /> : null
        ) : tab === "fanbase" ? (
          session?.saveId ? <FanbaseTab saveId={session.saveId} leagues={leagues} refreshKey={currentDate ?? undefined} /> : null
        ) : tab === "referees" ? (
          session?.saveId ? <RefereesTab saveId={session.saveId} leagues={leagues} countryByName={COUNTRY_BY_NAME} refreshKey={currentDate ?? undefined} /> : null
        ) : tab === "awards" ? (
          session?.saveId ? (
            <AwardsView
              saveId={session.saveId}
              leagues={leagues}
              countryByName={COUNTRY_BY_NAME}
              myClubId={session.clubId ?? ""}
              ownLeague={ownLeague}
              currentDate={currentDate ?? ""}
            />
          ) : null
        ) : error ? (
          <p className="text-sm text-muted-foreground">{t("statsScreen.loadFailed")}</p>
        ) : !data ? (
          <p className="text-sm text-muted-foreground">{t("statsScreen.loading")}</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {TABLES.filter((k) => k !== "ratings" || data.ratings.length > 0).map((k) => (
              <RankingTable
                key={k}
                title={t(`statsScreen.${k}`)}
                valueLabel={t(VALUE_LABEL[k])}
                rows={data[k]}
                myClubId={session?.clubId ?? ""}
                decimals={k === "ratings"}
                leagueSlug={ownLeague}
                stars={stars}
              />
            ))}
          </div>
        )}

        {tab !== "champions" && tab !== "fanbase" && tab !== "members" && (
          <p className="text-sm text-muted-foreground m-0 flex flex-wrap items-center gap-x-4 gap-y-1">
            {(["gold", "blue", "green"] as const).map((k) => (
              <span key={k} className="inline-flex items-center gap-1">
                <StarBadge kind={k} /> {t(`players.star.${k}`)}
              </span>
            ))}
          </p>
        )}
    </ScreenContainer>
  );
}

/** Stats → Managers: the ranking, or the job security of every club with the applications (8.9.29). */
function ManagersTab({ saveId, leagues, refreshKey, defaultLeague }: {
  saveId: string; leagues: LeagueData[]; refreshKey?: string; defaultLeague: string;
}) {
  const { t } = useTranslation();
  const params = new URLSearchParams(window.location.search);
  const [view, setView] = useState<"ranking" | "posts">(params.get("view") === "posts" ? "posts" : "ranking");
  return (
    <div className="flex flex-col gap-4">
      <SegmentedTabs
        compact
        aria-label={t("jobPosts.views")}
        tabs={[{ key: "ranking", label: t("jobPosts.ranking") }, { key: "posts", label: t("jobPosts.posts") }]}
        active={view}
        onChange={setView}
      />
      {view === "ranking" ? (
        <ManagerRanking saveId={saveId} leagues={leagues} refreshKey={refreshKey} openMe={params.get("open") === "me"} />
      ) : (
        <JobPosts saveId={saveId} leagues={leagues} countryByName={COUNTRY_BY_NAME} defaultLeague={defaultLeague} refreshKey={refreshKey} />
      )}
    </div>
  );
}
