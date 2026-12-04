import { useTranslation } from "react-i18next";
import type { RosterPlayer } from "@/types/playerTypes";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { DETAILED_ROLES, positionAptitudes, preferredRole } from "@/Domain/positions/positionAptitude";
import { roleStars, type RoleStarsRange } from "@/Domain/positions/roleStars";
import { PositionPitch } from "@/GameInterface/Components/PositionPitch";
import { StaffStars } from "@/GameInterface/Staff/StaffStars";

const MAX_ROLES = 6;
const PITCH_MAX_WIDTH = 190;
const LABEL = "text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display m-0";

const fmt = (n: number) => String(n).replace(".", ",");

/** Natural and suited roles of the player, with stars against `squadPlayers` (the manager's squad), and the little pitch. */
export function PlayerRoles({ roster, display, squadPlayers }: {
  roster: RosterPlayer;
  display: DisplayPlayer;
  /** The manager's own squad; empty when unemployed (no stars). */
  squadPlayers: RosterPlayer[];
}) {
  const { t } = useTranslation();
  const apt = positionAptitudes(roster);
  const natural = preferredRole(roster);
  const opts = { noise: display.statNoise, hidden: display.hiddenAttrs };
  const rows: { role: (typeof DETAILED_ROLES)[number]; stars: RoleStarsRange | null }[] = DETAILED_ROLES
    .filter((r) => apt[r] === "natural" || apt[r] === "apt")
    .map((r) => ({ role: r, stars: squadPlayers.length ? roleStars(roster, squadPlayers, r, opts) : null }))
    .sort((a, b) => (a.role === natural ? -1 : b.role === natural ? 1 : (b.stars?.high ?? 0) - (a.stars?.high ?? 0)))
    .slice(0, MAX_ROLES);
  return (
    <div className="space-y-4">
      <p className={LABEL}>{t("playerScreen.roles.title")}</p>
      <div className="divide-y divide-border/40">
        {rows.map(({ role, stars }) => {
          const label = stars ? (stars.low === stars.high ? fmt(stars.low) : `${fmt(stars.low)}–${fmt(stars.high)}`) : "";
          return (
            <div key={role} className="flex items-center justify-between min-h-[48px] py-1">
              <div>
                <p className="text-sm font-semibold m-0">{t(`roles.detailed.${role}` as never)}</p>
                <p className="text-sm text-muted-foreground m-0 mb-4">{t(`roles.aptitude.${apt[role]}` as never)}</p>
              </div>
              {stars && (
                <span className="inline-flex items-center gap-2" title={t("playerScreen.roles.starsTitle", { stars: label })}>
                  <StaffStars stars={stars.low} showNumber={false} />
                  <span className="text-sm font-semibold tabular-nums min-w-[3ch] text-left">{label}</span>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground m-0 mb-4">
        {squadPlayers.length ? t("playerScreen.roles.compared") : t("playerScreen.roles.noClub")}
      </p>
      <PositionPitch aptitudes={apt} maxWidth={PITCH_MAX_WIDTH} />
    </div>
  );
}
