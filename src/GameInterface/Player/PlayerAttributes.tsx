import { useTranslation } from "react-i18next";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { attributeColumns, keyAttributes } from "@/Domain/positions/playerAttributeGroups";
import { seenAttributeRange } from "@/Domain/scouting/seen";
import { attrDisplay } from "@/Domain/attributes";
import { attributeTextClass } from "@/GameInterface/scoreColors";
import { useAttributeText } from "@/GameInterface/attributeText";
import { SHOW_MENTAL } from "@/Domain/mental/mentalConfig";
import { getMainRole } from "@/Domain/roles";

const LABEL = "text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display m-0 mb-2";

/** Three attribute columns (technical / mental / physical, goalkeeping for keepers); the key ones of his role highlighted. */
export function PlayerAttributes({ player }: { player: DisplayPlayer }) {
  const { t } = useTranslation();
  const text = useAttributeText();
  const keys = keyAttributes(player.natural ?? player.pos);
  const columns = attributeColumns(getMainRole(player.pos) === "GK", SHOW_MENTAL);
  return (
    <div>
      <div className="grid md:grid-cols-3 gap-6">
        {columns.map((col) => (
          <div key={col.id}>
            <p className={LABEL}>{t(`playerScreen.attrGroups.${col.id}` as never)}</p>
            <div className="divide-y divide-border/40">
              {col.keys.map((k) => {
                const value = player.stats[k] ?? 0;
                const range = player.hiddenAttrs ? null : seenAttributeRange(value, player.statNoise);
                const display = attrDisplay(value);
                const shown = player.hiddenAttrs ? "?" : range ? `${attrDisplay(range[0])}–${attrDisplay(range[1])}` : String(display);
                const info = text(k);
                return (
                  <div
                    key={k}
                    title={info.description}
                    className={`flex items-center justify-between h-[34px] px-2 rounded-sm ${keys.has(k) ? "bg-primary/10 font-bold" : ""}`}
                  >
                    <span className="text-sm">{info.name}</span>
                    <span className={`text-sm tabular-nums font-display font-bold ${player.hiddenAttrs || range ? "text-muted-foreground" : attributeTextClass(display)}`}>
                      {shown}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground mt-3 m-0">{t("playerScreen.keyAttrs")}</p>
    </div>
  );
}
