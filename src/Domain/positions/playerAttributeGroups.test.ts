import { describe, expect, test } from "bun:test";
import { attributeColumns, keyAttributes } from "@/Domain/positions/playerAttributeGroups";

describe("attributeColumns", () => {
  test("jogador de linha: técnico, mental, físico", () => {
    const c = attributeColumns(false, true);
    expect(c.map((g) => g.id)).toEqual(["technical", "mental", "physical"]);
    expect(c[0]!.keys).toEqual(["finishing", "dribbling", "passing", "tackling", "heading"]);
    expect(c[1]!.keys).toEqual(["vision", "pressing", "decisions", "composure", "flair", "anticipation"]);
    expect(c[2]!.keys).toEqual(["speed", "acceleration", "strength", "stamina", "jump"]);
  });
  test("goleiro: goleiro no lugar de técnico, salto sai do físico", () => {
    const c = attributeColumns(true, true);
    expect(c[0]).toEqual({ id: "goalkeeping", keys: ["reflex", "jump", "passing"] });
    expect(c[2]!.keys).not.toContain("jump");
  });
  test("sem mental: só vision e pressing na coluna do meio", () => {
    expect(attributeColumns(false, false)[1]!.keys).toEqual(["vision", "pressing"]);
  });
});

describe("keyAttributes", () => {
  test("CB: tackling e heading entre os chave, finishing não", () => {
    const k = keyAttributes("CB");
    expect(k.has("tackling")).toBe(true);
    expect(k.has("finishing")).toBe(false);
  });
  test("papel desconhecido: vazio", () => {
    expect(keyAttributes("XX").size).toBe(0);
  });
});
