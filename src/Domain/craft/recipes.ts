// src/Domain/craft/recipes.ts
import { CRAFT } from "@/Domain/craft/craftConfig";
import { FACILITIES } from "@/Domain/facilities/facilityConfig";
import { conditionOf, itemsOfGroup } from "@/Domain/facilities/facilityItems";
import type { ComponentCounts, ComponentId, MaterialId } from "@/types/craftTypes";
import type { ClubFacilities, FacilityItemId, FacilityKind } from "@/types/facilityTypes";

/** Base price of one unit of a material (EUR): fixed, or a share of the annual revenue. */
export function materialBasePrice(m: MaterialId, revenue: number): number {
  const fixed = CRAFT.FIXED_PRICE[m];
  return fixed !== undefined ? fixed : Math.max(0, revenue) * CRAFT.MATERIAL_SHARE[m];
}

/** Value of one component at the base prices (EUR). */
export function componentValue(id: ComponentId, revenue: number): number {
  const mats = CRAFT.RECIPES[id].materials;
  let v = 0;
  for (const [m, n] of Object.entries(mats) as [MaterialId, number][]) v += n * materialBasePrice(m, revenue);
  return Math.round(v);
}

export function recipeValue(r: ComponentCounts, revenue: number): number {
  return (Object.entries(r) as [ComponentId, number][]).reduce((s, [id, n]) => s + n * componentValue(id, revenue), 0);
}

function sumMix(...mixes: ComponentCounts[]): ComponentCounts {
  const out: ComponentCounts = {};
  for (const m of mixes) for (const [id, n] of Object.entries(m) as [ComponentId, number][]) out[id] = (out[id] ?? 0) + n;
  return out;
}

export interface WorksShape { kind: FacilityKind | "workshop"; item?: FacilityItemId; seats?: number; to?: number }

/** Relative mix of a works (spec §2). */
export function mixFor(w: { kind: FacilityKind | "workshop"; item?: FacilityItemId }): ComponentCounts {
  if (w.kind === "stand") return { ...CRAFT.STAND_MIX };
  if (w.kind === "workshop") return { ...CRAFT.WORKSHOP_MIX };
  if (w.kind === "comfort") return { ...CRAFT.ITEM_MIX.seats };
  if (w.kind === "turf") return { ...CRAFT.ITEM_MIX.stadiumPitch };
  if (w.kind === "training" || w.kind === "academy") return sumMix(...itemsOfGroup(w.kind).map((id) => CRAFT.ITEM_MIX[id]));
  return w.item ? { ...CRAFT.ITEM_MIX[w.item] } : {};
}

const seatsOf = (f: Pick<ClubFacilities, "stands">) => f.stands.reduce((s, x) => s + x.seats, 0);

function itemUnits(item: FacilityItemId, f: Pick<ClubFacilities, "stands">): ComponentCounts {
  return item === "seats" ? { seat: seatsOf(f) } : { ...(CRAFT.ITEM_UNITS[item] ?? {}) };
}

/**
 * Countable parts a works asks whole (12.49): one seat per seat added or replaced, the turf panels of a pitch, the
 * floodlights, the gym and medical devices, the furniture. A repair asks the share of them it restores.
 */
export function physicalCounts(w: WorksShape, f: Pick<ClubFacilities, "stands" | "items">): ComponentCounts {
  let units: ComponentCounts = {};
  if (w.kind === "stand") units = { seat: Math.max(0, w.seats ?? 0) };
  else if (w.kind === "comfort") units = { seat: seatsOf(f) };
  else if (w.kind === "turf") units = itemUnits("stadiumPitch", f);
  else if (w.kind === "training" || w.kind === "academy") units = sumMix(...itemsOfGroup(w.kind).map((id) => itemUnits(id, f)));
  else if (w.item && (w.kind === "repair" || w.kind === "rebuild" || w.kind === "upgrade")) {
    units = itemUnits(w.item, f);
    // A repair replaces the worn share (priced at `REPAIR.COST_SHARE` of the value), an upgrade part of the kit.
    let share = w.kind === "rebuild" ? 1 : FACILITIES.REPAIR.COST_SHARE;
    if (w.kind === "repair") {
      const it = f.items[w.item];
      share *= it ? Math.max(0, ((w.to ?? 100) - conditionOf(it)) / 100) : 1;
    }
    for (const id of Object.keys(units) as ComponentId[]) units[id] = Math.max(1, Math.round(units[id]! * share));
  }
  for (const id of Object.keys(units) as ComponentId[]) if (!(units[id]! > 0)) delete units[id];
  return units;
}

/**
 * Components a works of `cost` EUR asks. Without `fixed`: the mix scaled to the cost, at least one of each. With
 * `fixed` (the physical counts): those whole, and the mix's other components fill what is left of the cost.
 */
export function recipeFor(w: { kind: FacilityKind | "workshop"; item?: FacilityItemId }, cost: number, revenue: number, fixed: ComponentCounts = {}): ComponentCounts {
  const mix = mixFor(w);
  if (Object.keys(fixed).length === 0) {
    const unit = recipeValue(mix, revenue);
    // Exact (not rounded) number of mixes, each component rounded on its own: closer to the cost than whole mixes.
    const units = unit > 0 ? Math.max(1, cost / unit) : 1;
    const out: ComponentCounts = {};
    for (const [id, n] of Object.entries(mix) as [ComponentId, number][]) out[id] = Math.max(1, Math.round(n * units));
    return out;
  }
  const out: ComponentCounts = { ...fixed };
  const filler = (Object.entries(mix) as [ComponentId, number][]).filter(([id]) => !(id in fixed));
  const unit = filler.reduce((s, [id, n]) => s + n * componentValue(id, revenue), 0);
  const rest = cost - recipeValue(fixed, revenue);
  if (unit > 0 && rest > 0) {
    const units = rest / unit;
    for (const [id, n] of filler) {
      const k = Math.round(n * units);
      if (k > 0) out[id] = k;
    }
  }
  return out;
}

/** The recipe of a works quote on this club: physical counts plus the filler. */
export function worksRecipe(w: WorksShape, cost: number, revenue: number, f: Pick<ClubFacilities, "stands" | "items">): ComponentCounts {
  return recipeFor(w, cost, revenue, w.kind === "workshop" ? {} : physicalCounts(w, f));
}
