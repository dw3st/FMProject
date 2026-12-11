import { describe, expect, test } from "bun:test";
import en from "@/i18n/locales/en.json";
import pt from "@/i18n/locales/pt-BR.json";

const KEYS = [
  "tab", "state", "champion", "firstPhase", "group", "qualifyLeague", "qualifyGroups",
  "notDrawn", "none", "noneAtAll", "loading", "rescheduled",
] as const;
const STAGES = ["first", "sf", "final"] as const;
type Block = { stage?: Record<string, string> } & Record<string, unknown>;

describe("estaduais keys", () => {
  test("en and pt-BR have every text", () => {
    for (const locale of [en, pt]) {
      const block = (locale as { estaduais?: Block }).estaduais;
      for (const k of KEYS) expect(block?.[k]).toBeTruthy();
      for (const s of STAGES) expect(block?.stage?.[s]).toBeTruthy();
    }
  });
});
