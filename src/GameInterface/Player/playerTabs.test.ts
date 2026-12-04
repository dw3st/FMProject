import { describe, expect, test } from "bun:test";
import { playerTabFrom } from "@/GameInterface/Player/playerTabs";

describe("playerTabFrom", () => {
  test("padrão = visão geral", () => expect(playerTabFrom("")).toBe("overview"));
  test("aba conhecida", () => expect(playerTabFrom("?tab=history")).toBe("history"));
  test("aba desconhecida = visão geral", () => expect(playerTabFrom("?tab=xx")).toBe("overview"));
  test("renovar e conversar abrem contrato", () => {
    expect(playerTabFrom("?action=renew")).toBe("contract");
    expect(playerTabFrom("?action=talk")).toBe("contract");
  });
});
