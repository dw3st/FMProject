import { useTranslation } from "react-i18next";
import type { Fixture } from "@/types/calendarTypes";
import { tieWinner } from "@/Domain/continental/knockout";

/** Groups a stage's fixtures into legs of the same tie, sorted leg 1 then leg 2. Final has no tieId. */
export function legsByTie(fixtures: Fixture[], rounds: number[]): Fixture[][] {
  const inStage = fixtures.filter((f) => rounds.includes(f.round));
  const byTie = new Map<string, Fixture[]>();
  for (const f of inStage) {
    if (!f.tieId) continue;
    byTie.set(f.tieId, [...(byTie.get(f.tieId) ?? []), f]);
  }
  return [...byTie.values()].map((legs) => [...legs].sort((a, b) => (a.leg ?? 0) - (b.leg ?? 0)));
}

/** Aggregate totals in leg1's home/away order (so "agg. 3–2" always reads the same two clubs). */
export function tieAggregate(leg1: Fixture, leg2: Fixture): { home: number; away: number } | null {
  if (!leg1.result || !leg2.result) return null;
  const goalsBy = (team: string, f: Fixture) => (f.home === team ? f.result!.home : f.result!.away);
  return {
    home: goalsBy(leg1.home, leg1) + goalsBy(leg1.home, leg2),
    away: goalsBy(leg1.away, leg1) + goalsBy(leg1.away, leg2),
  };
}

export function LegScore({
  f,
  winner,
  name,
  vsLabel,
}: {
  f: Fixture;
  winner: string | null;
  name: (id: string) => string;
  vsLabel: string;
}) {
  const played = f.played && !!f.result;
  return (
    <span className="whitespace-nowrap tabular-nums">
      <span className={winner === f.home ? "font-bold text-white" : ""}>{name(f.home)}</span>{" "}
      <span className="text-foreground">{played ? `${f.result!.home}–${f.result!.away}` : vsLabel}</span>{" "}
      <span className={winner === f.away ? "font-bold text-white" : ""}>{name(f.away)}</span>
    </span>
  );
}

/** The two-legged ties of one knockout stage: both legs, the aggregate with names, extra time or penalties. */
export function KnockoutTieList({ ties, myClubId, name, vsLabel }: {
  ties: Fixture[][];
  myClubId: string;
  name: (id: string) => string;
  vsLabel: string;
}) {
  const { t } = useTranslation();
  return (
    <ul className="divide-y divide-border">
      {ties.map((legs) => {
        const leg1 = legs[0]!;
        const leg2 = legs[1];
        const mine = legs.some((f) => f.home === myClubId || f.away === myClubId);
        const winner = leg2 ? tieWinner(leg1, leg2) : null;
        const agg = leg2 ? tieAggregate(leg1, leg2) : null;
        const decider = leg2?.decider;
        return (
          <li key={leg1.tieId} className={`px-4 py-2 text-sm ${mine ? "bg-primary/10" : ""}`}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <LegScore f={leg1} winner={winner} name={name} vsLabel={vsLabel} />
              {leg2 && (
                <>
                  <span className="text-muted-foreground">·</span>
                  <LegScore f={leg2} winner={winner} name={name} vsLabel={vsLabel} />
                </>
              )}
              {agg && (
                <>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-muted-foreground">
                    {t("continental.aggregateNamed", {
                      homeName: name(leg1.home), home: agg.home,
                      away: agg.away, awayName: name(leg1.away),
                    })}
                  </span>
                </>
              )}
            </div>
            {decider && (
              <div className="text-sm text-muted-foreground mt-0.5">
                {decider.penalties
                  ? t("continental.pensNamed", {
                      homeName: name(leg2!.home), home: decider.penalties.home,
                      away: decider.penalties.away, awayName: name(leg2!.away),
                    })
                  : t("cups.aet")}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
