import { estadualStateOf, isEstadualSlug } from "@/Domain/estaduais/ids";

/** Traditional names of the 27 state championships (the same in pt-BR and en). */
export const STATE_NAMES: Record<string, string> = {
  AC: "Campeonato Acreano",
  AL: "Campeonato Alagoano",
  AM: "Campeonato Amazonense",
  AP: "Campeonato Amapaense",
  BA: "Campeonato Baiano",
  CE: "Campeonato Cearense",
  DF: "Campeonato Brasiliense",
  ES: "Campeonato Capixaba",
  GO: "Campeonato Goiano",
  MA: "Campeonato Maranhense",
  MG: "Campeonato Mineiro",
  MS: "Campeonato Sul-Mato-Grossense",
  MT: "Campeonato Mato-Grossense",
  PA: "Campeonato Paraense",
  PB: "Campeonato Paraibano",
  PE: "Campeonato Pernambucano",
  PI: "Campeonato Piauiense",
  PR: "Campeonato Paranaense",
  RJ: "Campeonato Carioca",
  RN: "Campeonato Potiguar",
  RO: "Campeonato Rondoniense",
  RR: "Campeonato Roraimense",
  RS: "Campeonato Gaúcho",
  SC: "Campeonato Catarinense",
  SE: "Campeonato Sergipano",
  SP: "Campeonato Paulista",
  TO: "Campeonato Tocantinense",
};

/** "Campeonato Paulista" for `est_sp`; "Estadual (UF)" for an unknown state; null when the slug is not an estadual. */
export function estadualName(slug: string): string | null {
  if (!isEstadualSlug(slug)) return null;
  const uf = estadualStateOf(slug);
  return STATE_NAMES[uf] ?? `Estadual (${uf})`;
}
