import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { saveService } from "@/backend/SaveService";
import { runBufferedDay } from "@/backend/advanceDay";
import { estadualSlugOf } from "@/Domain/estaduais/ids";
import { playerEstadualSlug } from "@/backend/estaduaisWorld";
import type { CupInboxMessage } from "@/types/inboxTypes";
import type { LeagueSeasonMeta } from "@/types/calendarTypes";

// A Brazilian career created on 06/01 has the estaduais (01-10..03-07); advancing to 03-08 plays every game and
// crowns a champion in each, credited as a pending cup title (`.claude/rules/game/estaduais.md`).
describe("estaduais in a Brazilian career", () => {
  let saveId = "";
  let seatId = "";
  let year = 0;
  const sp = estadualSlugOf("SP");
  const rj = estadualSlugOf("RJ");

  beforeAll(async () => {
    const meta = await saveService.createSave({
      leagueSlug: "brazil_serie_a", leagueName: "Brasileirão Série A",
      clubId: "127", clubName: "Club", clubColors: ["#c8102e", "#000000"],
    });
    saveId = meta.id;
    seatId = meta.seatId;
  }, 300_000);

  afterAll(async () => {
    if (saveId) await saveService.deleteSave(saveId);
  });

  test("created with the career, dates inside 01-10..03-07", async () => {
    for (const slug of [sp, rj]) {
      const meta = (await saveService.getLeagueMeta(saveId, slug)) as LeagueSeasonMeta;
      expect(meta?.kind).toBe("state");
      expect(meta.state).toBeDefined();
      year = meta.year;
      const dates = meta.state!.stages.flatMap((s) => s.dates);
      expect(dates.length).toBeGreaterThan(0);
      for (const d of dates) {
        expect(d >= `${meta.year}-01-10`).toBe(true);
        expect(d <= `${meta.year}-03-07`).toBe(true);
      }
    }
  });

  test("advancing to 03-08 plays every game and crowns a champion", async () => {
    for (;;) {
      const save = await saveService.getMeta(saveId);
      if (!save?.currentDate || save.currentDate >= `${year}-03-08`) break;
      const out = await runBufferedDay(saveId);
      expect(out.ok).toBe(true);
    }

    const world = await saveService.getMeta(saveId);
    for (const slug of [sp, rj]) {
      const meta = (await saveService.getLeagueMeta(saveId, slug)) as LeagueSeasonMeta;
      const championId = meta.state!.championId;
      expect(championId).toBeTruthy();
      expect(world?.pendingTitles?.[championId!] ?? []).toContain(`cup:${slug}`);
      const index = (await saveService.getDateIndex(saveId, slug)) ?? {};
      const rounds = [...new Set(Object.values(index).flat())];
      for (const r of rounds) {
        const round = await saveService.getRound(saveId, slug, r);
        expect(round!.fixtures.every((f) => f.played)).toBe(true);
      }
    }

    // No club with two games on one day (estadual × Série A midweek, × Copa do Brasil, × continental).
    const seen = new Set<string>();
    const clashes: string[] = [];
    for (const slug of await saveService.listCompetitionSlugs(saveId)) {
      if (/^u(19|21)_/.test(slug)) continue; // youth games are moved off first-team days on the day
      const index = (await saveService.getDateIndex(saveId, slug)) ?? {};
      const rounds = [...new Set(Object.values(index).flat())];
      for (const r of rounds) {
        const round = await saveService.getRound(saveId, slug, r);
        for (const f of round?.fixtures ?? []) {
          if (f.date < `${year}-01-06` || f.date > `${year}-03-08`) continue;
          for (const club of [f.home, f.away]) {
            const key = `${f.date}:${club}`;
            if (seen.has(key)) clashes.push(`${key} (${slug})`);
            seen.add(key);
          }
        }
      }
    }
    expect(clashes).toEqual([]);

    // Inbox of the seat: a draw message for each knockout stage its club reached, the title when it won.
    const own = await playerEstadualSlug(saveService, saveId, "127");
    if (own) {
      const st = ((await saveService.getLeagueMeta(saveId, own)) as LeagueSeasonMeta).state!;
      const cupMsgs = (await saveService.getInbox(saveId, seatId))
        .filter((m): m is CupInboxMessage => m.category === "cup" && (m as CupInboxMessage).cupSlug === own);
      const draws = cupMsgs.filter((m) => m.kind === "draw").map((m) => m.stage);
      expect(draws.includes("sf")).toBe(st.semifinalists.includes("127"));
      expect(draws.includes("final")).toBe(st.finalists.includes("127"));
      for (const m of cupMsgs.filter((x) => x.kind === "draw")) {
        expect(m.opponentName).toBeTruthy();
        expect(m.tieDate).toBeTruthy();
      }
      expect(cupMsgs.some((m) => m.kind === "champion")).toBe(st.championId === "127");
    }
  }, 3_600_000);
});
