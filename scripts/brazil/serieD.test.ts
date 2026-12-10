import { describe, expect, test } from "bun:test";
import { buildSerieDSquad, lineLevelsD, serieDFinances } from "@/../scripts/brazil/serieD";
import { overallAvg } from "@/Domain/playerRating";
import type { RosterPlayer } from "@/types/playerTypes";

const club = { id: "br_test", name: "Teste FC", shortName: "TES", city: "Cidade", state: "SP", colors: ["#112233", "#ffffff"] as [string, string] };
const SURNAMES = ["Silva", "Souza", "Lima", "Costa", "Rocha", "Alves", "Gomes", "Dias", "Melo", "Nunes", "Pires", "Reis", "Ramos", "Moura", "Cunha", "Prado", "Viana", "Leite", "Braga", "Lopes", "Matos", "Sales", "Paiva", "Neves", "Mota", "Teles", "Fraga", "Farias", "Vidal", "Borges"];
const ctx = {
  levels: { GK: 3.2, Defender: 3.4, Midfielder: 3.3, Forward: 3.3 },
  finances: { broadcasting: 100000, commercial: 50000, budget: 20000, followers: 5000, score: 10 },
  nameOf: (seed: string) => `A. ${SURNAMES[Math.abs([...seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % SURNAMES.length]}`,
};

describe("buildSerieDSquad", () => {
  const squad = buildSerieDSquad(club, ctx);
  test("26 players: GK 3, DEF 8, MID 8, FWD 7, ages 18–34, Brazilian", () => {
    expect(squad.players).toHaveLength(26);
    const count = (r: string) => squad.players.filter((p) => p.positions[0] === r).length;
    expect([count("GK"), count("Defender"), count("Midfielder"), count("Forward")]).toEqual([3, 8, 8, 7]);
    expect(squad.players.every((p) => p.age >= 18 && p.age <= 34 && p.nationality === "Brazil")).toBe(true);
    expect(new Set(squad.players.map((p) => p.id)).size).toBe(26);
  });
  test("mental attributes present; overall near the line level", () => {
    expect(squad.players.every((p) => typeof p.stats.decisions === "number")).toBe(true);
    const line = (r: string) => squad.players.filter((p) => p.positions[0] === r);
    for (const [r, lv] of Object.entries(ctx.levels)) {
      const ps = line(r);
      const mean = ps.reduce((s, p) => s + overallAvg(structuredClone(p) as unknown as RosterPlayer), 0) / ps.length;
      expect(Math.abs(mean - lv)).toBeLessThan(0.6);
    }
  });
  test("no surname twice in the club", () => {
    const last = squad.players.map((p) => p.name.split(" ").at(-1));
    expect(new Set(last).size).toBe(last.length);
  });
  test("deterministic", () => {
    expect(buildSerieDSquad(club, ctx)).toEqual(squad);
  });
  test("venue fallback, coach, finances", () => {
    expect(squad.venue.capacity).toBeGreaterThanOrEqual(5000);
    expect(squad.venue.capacity).toBeLessThanOrEqual(15000);
    expect(squad.coach.nationality).toBe("Brazil");
    expect(squad.finances.total).toBe(150000);
  });
  test("curated venue kept", () => {
    const s = buildSerieDSquad({ ...club, venue: { name: "Estádio X", capacity: 3000 } }, ctx);
    expect(s.venue).toEqual({ name: "Estádio X", city: "Cidade", capacity: 3000, surface: "grass" });
  });
});

describe("lineLevelsD", () => {
  test("C minus the B–C step", () => {
    expect(lineLevelsD({ GK: 4, Defender: 4, Midfielder: 4, Forward: 4 }, { GK: 3.5, Defender: 3.6, Midfielder: 3.5, Forward: 3.4 }))
      .toEqual({ GK: 3, Defender: 3.2, Midfielder: 3, Forward: 2.8 });
  });
  test("never below 0.6 × the Série C line (a C far below B)", () => {
    expect(lineLevelsD({ GK: 2.7, Defender: 3.2, Midfielder: 3, Forward: 3 }, { GK: 1.5, Defender: 1.7, Midfielder: 1.6, Forward: 1.6 }))
      .toEqual({ GK: 0.9, Defender: 1.02, Midfielder: 0.96, Forward: 0.96 });
  });
});

describe("serieDFinances", () => {
  test("0.8 × the Série C minimum × tier 4 / tier 3", () => {
    const f = serieDFinances({ broadcasting: 1200, commercial: 600, budget: 300, followers: 12000, score: 7 });
    expect(f.broadcasting).toBe(Math.round(0.8 * 1200 * 0.05 / 0.12));
    expect(f.total).toBe(f.broadcasting + f.commercial);
  });
});
