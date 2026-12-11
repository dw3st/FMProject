import { expect, test } from "bun:test";
import { estadualSlugOf, estadualStateOf, isEstadualSlug } from "@/Domain/estaduais/ids";

test("estadual slugs", () => {
  expect(estadualSlugOf("SP")).toBe("est_sp");
  expect(isEstadualSlug("est_sp")).toBe(true);
  expect(isEstadualSlug("cup_brazil")).toBe(false);
  expect(isEstadualSlug("est_spx")).toBe(false);
  expect(estadualStateOf("est_rj")).toBe("RJ");
});
