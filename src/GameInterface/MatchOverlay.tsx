import { useTranslation } from "react-i18next";
import { DEFAULT_TEAM_KIT_HEX, readableOnDark } from "@/GameInterface/matchTeamColors";

interface Props {
  kind: "halfTime" | "extraTime" | "matchEnd" | null;
  score: { A: number; B: number };
  /** Resolved kit colours for overlays — same as pitch / placar */
  kitColorA?: string;
  kitColorB?: string;
  /** Final shootout score — shown as the full-time subtitle when the match ended on penalties. */
  penaltiesScore?: { A: number; B: number };
  /**
   * Fraction of the presentation pause already elapsed, 0..1. `0` right when the overlay
   * appears, `1` right before it's dismissed. Omit to render without a progress bar.
   * Callers derive this from whatever "remaining time" signal drives the actual dismissal
   * (the engine's `presentationCountdown` for half-time/extra-time, a speed-scaled real-time
   * timer for full-time) so the bar always finishes exactly when the overlay disappears,
   * at every match speed.
   */
  progress?: number;
}

export function MatchOverlay({ kind, score, kitColorA, kitColorB, penaltiesScore, progress }: Props) {
  const { t } = useTranslation();
  if (!kind) return null;

  const a = readableOnDark(kitColorA ?? DEFAULT_TEAM_KIT_HEX.A);
  const b = readableOnDark(kitColorB ?? DEFAULT_TEAM_KIT_HEX.B);

  const title =
    kind === "halfTime" ? t("matchOverlay.halfTime")
    : kind === "extraTime" ? t("matchOverlay.extraTime")
    : t("matchOverlay.fullTime");
  const subtitle =
    kind === "halfTime" ? t("matchOverlay.secondHalfStarting")
    : kind === "extraTime" ? t("matchOverlay.extraTimeStarting")
    : penaltiesScore ? t("matchOverlay.afterPenalties")
    : t("matchOverlay.matchOver");

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
      <div className="absolute inset-0 bg-background/60 backdrop-blur-[3px]" />

      <div
        className="relative max-w-lg w-[min(100%,28rem)] mx-4 rounded-md overflow-hidden border border-border/60 bg-card/90 backdrop-blur-md"
        style={{
          animation: "goal-pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both",
        }}
      >
        {/* TeamCard-style side accents — solid strips, no blend */}
        <div className="absolute inset-y-0 left-0 w-[2px] z-10" style={{ backgroundColor: a }} aria-hidden />
        <div className="absolute inset-y-0 right-0 w-[2px] z-10" style={{ backgroundColor: b }} aria-hidden />

        {/* Split wash: two flat halves, hard edge (no gradient) */}
        <div className="absolute inset-0 flex pointer-events-none" aria-hidden>
          <div className="w-1/2 h-full" style={{ backgroundColor: `color-mix(in srgb, ${a} 12%, transparent)` }} />
          <div className="w-1/2 h-full" style={{ backgroundColor: `color-mix(in srgb, ${b} 12%, transparent)` }} />
        </div>

        <div className="relative flex flex-col items-center gap-3 px-10 py-10 sm:px-14 sm:py-11">
          <h2 className="font-display font-black uppercase tracking-tight text-3xl md:text-4xl leading-none m-0">
            {title}
          </h2>

          <div className="flex items-center gap-5 my-1">
            <span
              className="text-5xl font-black tabular-nums font-display"
              style={{
                color: a,
                textShadow: `0 0 24px ${a}55`,
              }}
            >
              {score.A}
            </span>
            <span className="text-3xl font-bold font-display text-muted-foreground/40">–</span>
            <span
              className="text-5xl font-black tabular-nums font-display"
              style={{
                color: b,
                textShadow: `0 0 24px ${b}55`,
              }}
            >
              {score.B}
            </span>
          </div>

          {kind === "matchEnd" && penaltiesScore && (
            <div className="flex flex-col items-center gap-1">
              <span className="font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground">
                {t("matchOverlay.penaltiesLabel")}
              </span>
              <div className="flex items-center gap-4 font-display font-black tabular-nums text-3xl leading-none">
                <span style={{ color: a }}>{penaltiesScore.A}</span>
                <span className="text-xl font-bold text-muted-foreground/40">–</span>
                <span style={{ color: b }}>{penaltiesScore.B}</span>
              </div>
            </div>
          )}

          <p className="text-[13px] sm:text-sm font-bold tracking-[0.08em] text-muted-foreground uppercase m-0 text-center max-w-sm leading-relaxed font-display">
            {subtitle}
          </p>
          {kind === "matchEnd" && (
            <p className="text-sm text-muted-foreground m-0 text-center animate-pulse">
              {t("common.loadingMatchResult")}
            </p>
          )}
        </div>

        {progress != null && (
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-foreground/10" aria-hidden>
            <div
              className="h-full bg-primary/70"
              style={{ width: `${Math.max(0, Math.min(1, progress)) * 100}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
