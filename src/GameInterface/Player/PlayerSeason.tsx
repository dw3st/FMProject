import { useTranslation } from "react-i18next";
import type { PlayerSeasonLog } from "@/types/playerTypes";
import { ratingTextClass10 } from "@/GameInterface/scoreColors";

const LABEL = "text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display m-0";
const NUMBER = "text-lg font-black font-display tabular-nums m-0";

/** Season block of the player profile: apps, goals, assists, average rating and the last 5 ratings. */
export function PlayerSeason({ log }: { log?: PlayerSeasonLog }) {
  const { t } = useTranslation();
  const apps = log?.appearances ?? 0;
  return (
    <div className="mt-6">
      <p className={`${LABEL} mb-2`}>{t("playerScreen.season.title")}</p>
      {!log || apps === 0 ? (
        <p className="text-sm text-muted-foreground m-0">{t("playerScreen.season.none")}</p>
      ) : (
        <div className="flex flex-wrap items-end gap-8">
          <div><p className={LABEL}>{t("playerScreen.season.apps")}</p><p className={NUMBER}>{apps}</p></div>
          <div><p className={LABEL}>{t("playerScreen.season.goals")}</p><p className={NUMBER}>{log.goals}</p></div>
          <div><p className={LABEL}>{t("playerScreen.season.assists")}</p><p className={NUMBER}>{log.assists}</p></div>
          <div><p className={LABEL}>{t("playerScreen.season.mvps")}</p><p className={NUMBER}>{log.mvps ?? 0}</p></div>
          <div>
            <p className={LABEL}>{t("playerScreen.season.rating")}</p>
            <p className={`${NUMBER} tabular-nums ${ratingTextClass10(log.avgRating)}`}>{log.avgRating.toFixed(1)}</p>
          </div>
          <div>
            <p className={LABEL}>{t("playerScreen.season.last5")}</p>
            <p className="flex gap-2 m-0">
              {log.recentRatings.slice(-5).map((r, i) => (
                <span key={i} className={`text-sm font-bold tabular-nums ${ratingTextClass10(r)}`}>{r.toFixed(1)}</span>
              ))}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
