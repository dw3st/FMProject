# Ficha do jogador (redesenho) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a ficha do jogador (`/player/...`) pela ficha aprovada no mock: faixa do topo, quatro abas, atributos em três colunas, temporada e funções com estrelas.

**Architecture:** Uma função pura nova (`roleStars`, `src/Domain/positions/roleStars.ts`) dá as estrelas por função contra os titulares do clube do técnico. A tela é dividida em quatro componentes em `src/GameInterface/Player/` (topo, atributos, temporada, funções); o `PlayerScreen` só carrega os dados e monta as abas, reaproveitando os painéis que já existem (contrato, moral, personalidade, carreira…). Spec: `docs/superpowers/specs/2026-12-04-player-profile-design.md`.

**Tech Stack:** React 19 + TypeScript, Tailwind v4, i18next (en, pt-BR), bun test.

---

## Mapa de arquivos

| Arquivo | Papel |
|---|---|
| Create `src/Domain/positions/roleStars.ts` (+ `roleStars.test.ts`) | Estrelas por função (puro) |
| Create `src/Domain/positions/playerAttributeGroups.ts` (+ teste) | Colunas de atributos (técnico/mental/físico, goleiro) e atributos-chave da posição |
| Create `src/GameInterface/Player/PlayerHeader.tsx` | Faixa do topo |
| Create `src/GameInterface/Player/PlayerAttributes.tsx` | Três colunas de atributos |
| Create `src/GameInterface/Player/PlayerSeason.tsx` | Bloco da temporada |
| Create `src/GameInterface/Player/PlayerRoles.tsx` | Funções com estrelas + campinho |
| Create `src/GameInterface/Player/playerTabs.ts` (+ teste) | `?tab=` / `?action=` → aba |
| Modify `src/GameInterface/PlayerScreen.tsx` | Monta topo + abas |
| Modify `src/GameInterface/Dashboard/PlayerCard.tsx` | Tira o `layout="wide"` se `FreeAgentQuickView` deixar de usar (ver Task 9) |
| Modify `src/GameInterface/Components/PositionPitch.tsx` | Prop `size` (largura máxima) |
| Modify `src/i18n/locales/en.json`, `pt-BR.json` | `playerScreen.tabs.*`, `.roles.*`, `.season.*`, `.attrGroups.*`, `.keyAttrs` |
| Modify `src/Domain/changelog/changelogData.ts`, `package.json` | 12.56 |

---

### Task 1: `roleStars` (estrelas por função)

**Files:**
- Create: `src/Domain/positions/roleStars.ts`
- Test: `src/Domain/positions/roleStars.test.ts`

- [ ] **Step 1: Escrever o teste**

```ts
import { describe, expect, test } from "bun:test";
import type { PlayerStatsRecord, RosterPlayer } from "@/types/playerTypes";
import { roleStars, ROLE_STARS } from "@/Domain/positions/roleStars";
import { slotValue } from "@/Domain/positions/positionAptitude";

const BASE = {
  passing: 5, vision: 5, finishing: 5, dribbling: 5, speed: 5, acceleration: 5, tackling: 5,
  pressing: 5, stamina: 5, heading: 5, strength: 5, reflex: 0, jump: 0,
  decisions: 3, composure: 3, flair: 3, anticipation: 3,
} as PlayerStatsRecord;

function mk(id: string, over: Partial<PlayerStatsRecord> = {}): RosterPlayer {
  return {
    id, name: id, age: 25, squadId: "s", preferredFoot: "right", positions: ["Defender"],
    stats: { ...BASE, tackling: 8, heading: 8, strength: 8, ...over } as PlayerStatsRecord,
    profile: {} as RosterPlayer["profile"],
  };
}

describe("roleStars", () => {
  test("igual ao melhor do elenco = 3 estrelas", () => {
    const a = mk("a");
    const b = mk("b");
    expect(roleStars(a, [a, b], "CB")).toEqual({ low: 3, high: 3 });
  });
  test("um passo acima = 4 estrelas", () => {
    const ref = mk("r");
    const v = slotValue(ref, "CB");
    // acha um jogador com slotValue ≈ v + STEP subindo os atributos da posição
    let p = mk("p");
    for (let d = 0; d < 3; d += 0.05) {
      p = mk("p", { tackling: 8 + d, heading: 8 + d, strength: 8 + d, pressing: 5 + d });
      if (slotValue(p, "CB") >= v + ROLE_STARS.STEP) break;
    }
    expect(roleStars(p, [p, ref], "CB").low).toBe(4);
  });
  test("limites 0,5 e 5", () => {
    const top = mk("t", { tackling: 10, heading: 10, strength: 10, pressing: 10 });
    const bad = mk("b", { tackling: 0, heading: 0, strength: 0, pressing: 0 });
    expect(roleStars(top, [top, bad], "CB").low).toBe(5);
    expect(roleStars(bad, [top, bad], "CB").high).toBe(0.5);
  });
  test("não se compara consigo mesmo", () => {
    const a = mk("a");
    expect(roleStars(a, [a], "CB").low).toBe(5); // sem referência e natural na CB
  });
  test("ruído do olheiro vira faixa", () => {
    const a = mk("a");
    const b = mk("b");
    const r = roleStars(a, [a, b], "CB", { noise: 1 });
    expect(r.low).toBeLessThan(3);
    expect(r.high).toBeGreaterThan(3);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `bun test src/Domain/positions/roleStars.test.ts`
Expected: FAIL ("Cannot find module").

- [ ] **Step 3: Implementar**

```ts
import type { PlayerStatsRecord, RosterPlayer } from "@/types/playerTypes";
import { aptitudeFor, slotValue } from "@/Domain/positions/positionAptitude";

/** Stars of a player in a role, against the best other player of the squad in that role (spec 2026-12-04). */
export const ROLE_STARS = {
  /** Slot value per star (one star = this much better or worse than the reference). */
  STEP: 0.4,
  /** The reference player has 3 stars. */
  MID: 3,
  MIN: 0.5,
  MAX: 5,
  /** Hidden attributes (knowledge < 20) count as the middle of the scale. */
  HIDDEN_VALUE: 5,
} as const;

export interface RoleStarsRange { low: number; high: number }

const roundHalf = (x: number) => Math.round(x * 2) / 2;
const clampStars = (x: number) => Math.max(ROLE_STARS.MIN, Math.min(ROLE_STARS.MAX, roundHalf(x)));

function shifted(player: RosterPlayer, delta: number, hidden: boolean): RosterPlayer {
  const stats: Record<string, number> = { ...(player.stats as unknown as Record<string, number>) };
  for (const k of Object.keys(stats)) {
    const v = hidden ? ROLE_STARS.HIDDEN_VALUE : stats[k]!;
    stats[k] = Math.max(0, Math.min(10, v + delta));
  }
  return { ...player, stats: stats as unknown as PlayerStatsRecord };
}

/**
 * Stars of `player` in `role`: 3 + (his slot value − the best other squad player's) / STEP, in half
 * stars, 0.5..5. No reference (alone in the squad): 5 at his natural role, else the formula against 0.
 * With the scout's noise (≥ 0.5) or hidden attributes: a range over the attributes ∓ noise.
 */
export function roleStars(
  player: RosterPlayer,
  squadPlayers: RosterPlayer[],
  role: string,
  opts: { noise?: number; hidden?: boolean } = {},
): RoleStarsRange {
  const others = squadPlayers.filter((p) => p.id !== player.id);
  const ref = others.length ? Math.max(...others.map((p) => slotValue(p, role))) : null;
  const starsOf = (p: RosterPlayer) => {
    if (ref === null) return aptitudeFor(p, role) === "natural" ? ROLE_STARS.MAX : clampStars(ROLE_STARS.MID + slotValue(p, role) / ROLE_STARS.STEP);
    return clampStars(ROLE_STARS.MID + (slotValue(p, role) - ref) / ROLE_STARS.STEP);
  };
  const noise = opts.noise ?? 0;
  if (!opts.hidden && noise < 0.5) {
    const s = starsOf(player);
    return { low: s, high: s };
  }
  const width = opts.hidden ? 2 : noise;
  return { low: starsOf(shifted(player, -width, !!opts.hidden)), high: starsOf(shifted(player, width, !!opts.hidden)) };
}
```

Nota: `slotValue` memoiza por `stats`; os jogadores deslocados são objetos novos, então são recalculados (é o esperado).

- [ ] **Step 4: Rodar e ver passar**

Run: `bun test src/Domain/positions/roleStars.test.ts`
Expected: PASS (5 testes). Se o teste "um passo acima" não achar o jogador no laço, ajustar o laço (subir só os atributos com peso da CB em `roles.json`), nunca a constante.

- [ ] **Step 5: Commit**

```bash
git add src/Domain/positions/roleStars.ts src/Domain/positions/roleStars.test.ts
git commit -m "feat: role stars against the squad (player profile)"
```

---

### Task 2: colunas de atributos e atributos-chave

**Files:**
- Create: `src/Domain/positions/playerAttributeGroups.ts`
- Test: `src/Domain/positions/playerAttributeGroups.test.ts`

- [ ] **Step 1: Escrever o teste**

```ts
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
```

- [ ] **Step 2: Rodar e ver falhar** — `bun test src/Domain/positions/playerAttributeGroups.test.ts` → FAIL.

- [ ] **Step 3: Implementar**

```ts
import ROLES from "@/Data/roles.json";
import type { PlayerStatsRecord } from "@/types/playerTypes";

type Key = keyof PlayerStatsRecord;
export type AttributeColumnId = "technical" | "goalkeeping" | "mental" | "physical";
export interface AttributeColumn { id: AttributeColumnId; keys: Key[] }

/** A key attribute weighs at least this share of the heaviest attribute of the natural role. */
export const KEY_ATTR_SHARE = 0.8;

/** The three attribute columns of the player profile (spec 2026-12-04). */
export function attributeColumns(isKeeper: boolean, showMental: boolean): AttributeColumn[] {
  const first: AttributeColumn = isKeeper
    ? { id: "goalkeeping", keys: ["reflex", "jump", "passing"] }
    : { id: "technical", keys: ["finishing", "dribbling", "passing", "tackling", "heading"] };
  const mental: Key[] = ["vision", "pressing", ...(showMental ? (["decisions", "composure", "flair", "anticipation"] as Key[]) : [])];
  const physical: Key[] = isKeeper ? ["speed", "acceleration", "strength", "stamina"] : ["speed", "acceleration", "strength", "stamina", "jump"];
  return [first, { id: "mental", keys: mental }, { id: "physical", keys: physical }];
}

/** Attributes that matter most for `role` (`roles.json` attrWeights ≥ 80% of the heaviest). */
export function keyAttributes(role: string): Set<string> {
  const w = (ROLES as Record<string, { attrWeights?: Record<string, number> }>)[role]?.attrWeights;
  if (!w) return new Set();
  const max = Math.max(...Object.values(w));
  return new Set(Object.entries(w).filter(([, v]) => v >= max * KEY_ATTR_SHARE).map(([k]) => k));
}
```

- [ ] **Step 4: Rodar e ver passar** — mesmo comando → PASS. Se o teste da CB falhar porque os pesos não são esses, conferir `src/Data/roles.json` → `CB.attrWeights` e trocar o atributo do teste por um que de fato esteja no topo (o teste é sobre a regra, não sobre os números).

- [ ] **Step 5: Commit**

```bash
git add src/Domain/positions/playerAttributeGroups.ts src/Domain/positions/playerAttributeGroups.test.ts
git commit -m "feat: attribute columns and key attributes of the player profile"
```

---

### Task 3: abas da ficha (`?tab=` e `?action=`)

**Files:**
- Create: `src/GameInterface/Player/playerTabs.ts`
- Test: `src/GameInterface/Player/playerTabs.test.ts`

- [ ] **Step 1: Teste**

```ts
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
```

- [ ] **Step 2:** `bun test src/GameInterface/Player/playerTabs.test.ts` → FAIL.

- [ ] **Step 3: Implementar**

```ts
export const PLAYER_TABS = ["overview", "contract", "development", "history"] as const;
export type PlayerTab = (typeof PLAYER_TABS)[number];

/** Tab of the player profile from the URL query: `?action=renew|talk` opens the contract tab. */
export function playerTabFrom(search: string): PlayerTab {
  const q = new URLSearchParams(search);
  const action = q.get("action");
  if (action === "renew" || action === "talk") return "contract";
  const tab = q.get("tab");
  return (PLAYER_TABS as readonly string[]).includes(tab ?? "") ? (tab as PlayerTab) : "overview";
}
```

- [ ] **Step 4:** mesmo comando → PASS.
- [ ] **Step 5:** `git add src/GameInterface/Player/playerTabs.ts src/GameInterface/Player/playerTabs.test.ts && git commit -m "feat: player profile tabs from the URL"`

---

### Task 4: textos (i18n)

**Files:** Modify `src/i18n/locales/pt-BR.json` e `en.json`, dentro de `"playerScreen": { ... }` (pt-BR linha ~648).

- [ ] **Step 1: Acrescentar as chaves em pt-BR** (depois de `"makeOffer"`):

```json
"tabs": { "overview": "Visão geral", "contract": "Contrato", "development": "Desenvolvimento", "history": "Histórico" },
"attrGroups": { "technical": "Técnico", "goalkeeping": "Goleiro", "mental": "Mental", "physical": "Físico" },
"keyAttrs": "Em destaque: os atributos que mais pesam na posição dele.",
"roles": {
  "title": "Funções",
  "compared": "Comparado aos seus titulares",
  "starsTitle": "{{stars}} de 5 estrelas",
  "noClub": "Sem clube: as estrelas comparam com o seu elenco."
},
"season": {
  "title": "Temporada",
  "apps": "Jogos",
  "goals": "Gols",
  "assists": "Assistências",
  "rating": "Nota média",
  "last5": "Últimos 5 jogos",
  "none": "Ainda não jogou nesta temporada"
}
```

- [ ] **Step 2: Em en:**

```json
"tabs": { "overview": "Overview", "contract": "Contract", "development": "Development", "history": "History" },
"attrGroups": { "technical": "Technical", "goalkeeping": "Goalkeeping", "mental": "Mental", "physical": "Physical" },
"keyAttrs": "Highlighted: the attributes that matter most in his position.",
"roles": {
  "title": "Roles",
  "compared": "Compared to your starters",
  "starsTitle": "{{stars}} of 5 stars",
  "noClub": "Without a club: the stars compare with your squad."
},
"season": {
  "title": "Season",
  "apps": "Apps",
  "goals": "Goals",
  "assists": "Assists",
  "rating": "Average rating",
  "last5": "Last 5 games",
  "none": "Hasn't played this season yet"
}
```

- [ ] **Step 3:** `bun test src/i18n` → PASS (os testes de chaves comparam en e pt-BR).
- [ ] **Step 4:** `git commit -am "i18n: player profile tabs, roles and season"`

---

### Task 5: `PlayerHeader`

**Files:** Create `src/GameInterface/Player/PlayerHeader.tsx`.

Conteúdo tirado do bloco `layout === "wide"` do `PlayerCard.tsx` (linhas ~164–300): rosto, nome com os selos, clube (link `/squad/<liga>/<clube>`), fatos (bandeiras, posição, pé, idade + nascimento, altura), lesão/suspensão, os quatro números (valor, salário mensal, fim do contrato, fôlego com `LoadIndicator`) e o anel de OVR (`AvgRing` — exportar de `PlayerCard.tsx`).

- [ ] **Step 1: Exportar `AvgRing`** em `src/GameInterface/Dashboard/PlayerCard.tsx`: trocar `function AvgRing(` por `export function AvgRing(`.

- [ ] **Step 2: Criar o componente**

```tsx
import { useTranslation } from "react-i18next";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import type { IdentityFact } from "@/GameInterface/Dashboard/PlayerCard";
import { AvgRing } from "@/GameInterface/Dashboard/PlayerCard";
import { PlayerFace } from "@/GameInterface/Components/PlayerFace";
import { Flag } from "@/GameInterface/Components/Flag";
import { nationalityFlagCode } from "@/Domain/world/nationalityFlag";
import { formatEuros, monthlyFromWeekly } from "@/Domain/money";
import { formatBirthDate } from "@/Domain/dates";
import { valueText } from "@/GameInterface/Scouting/KnowledgeBar";
import { ratingTextClass10 } from "@/GameInterface/scoreColors";
import { positionLabel, MAIN_ROLE_BADGE_CLASSES } from "@/GameInterface/positionHelpers";
import { getMainRole } from "@/Domain/roles";
import { LoadIndicator } from "@/GameInterface/Components/LoadIndicator";

const LABEL = "text-[13px] text-muted-foreground uppercase tracking-[0.08em] font-display font-bold m-0";
const VALUE = "text-lg font-black font-display tabular-nums m-0";

export function PlayerHeader({ player, clubColors, clubHref, nameBadges, identityFacts }: {
  player: DisplayPlayer;
  clubColors?: readonly string[];
  clubHref?: string;
  /** Badges after the name (star, laurel, loan, settling, personality…): the same set as the old card. */
  nameBadges: React.ReactNode;
  identityFacts: IdentityFact[];
}) {
  const { t, i18n } = useTranslation();
  const posColor = MAIN_ROLE_BADGE_CLASSES[getMainRole(player.pos)] ?? "text-muted-foreground";
  const monthly = player.wageRange
    ? `${formatEuros(monthlyFromWeekly(player.wageRange[0]))}–${formatEuros(monthlyFromWeekly(player.wageRange[1]))}`
    : formatEuros(monthlyFromWeekly(player.wage));
  const birth = identityFacts.find((f) => f.kind === "birthDate");
  const height = identityFacts.find((f) => f.kind === "height");
  const flags = [player.ownNationality, player.secondNationality].filter(Boolean) as string[];
  return (
    <div className="card-arcade rounded-md px-6 py-5 flex flex-wrap items-center gap-6">
      <PlayerFace playerId={player.id} nationality={player.nationality} clubColors={clubColors} size={80} fallback={player.name.charAt(0)} />
      <div className="flex-1 min-w-[260px]">
        <h2 className="font-display font-black uppercase text-xl leading-none m-0 inline-flex items-center gap-2">{nameBadges}</h2>
        <p className="text-sm text-muted-foreground mt-1 m-0">
          {clubHref ? <a href={clubHref} className="text-muted-foreground hover:text-foreground">{player.club}</a> : player.club}
        </p>
        <p className="text-sm mt-2 m-0 flex flex-wrap items-center gap-x-3 gap-y-1">
          {flags.map((n) => nationalityFlagCode(n) && <span key={n} className="inline-flex items-center gap-1" title={n}><Flag code={nationalityFlagCode(n)!} />{n}</span>)}
          <span className={`font-bold ${posColor.split(" ").find((c) => c.startsWith("text-")) ?? ""}`}>{positionLabel(t, player.natural, player.pos)}</span>
          <span>{player.preferredFoot === "right" ? t("dashboard.playerCard.rightFoot") : t("dashboard.playerCard.leftFoot")}</span>
          <span className="tabular-nums">{t("common.ageYears", { age: player.age })}{birth ? ` · ${birth.value}` : ""}</span>
          {height && <span className="tabular-nums">{height.value}</span>}
        </p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-3">
        <div><p className={LABEL} title={t("hints.value")}>{t("dashboard.playerCard.marketValue")}</p><p className={`${VALUE} ${ratingTextClass10(player.avg)}`}>{valueText(player.value, player.valueRange)}</p></div>
        <div><p className={LABEL} title={t("hints.monthlySalary")}>{t("dashboard.playerCard.monthlySalary")}</p><p className={VALUE}>{monthly}</p></div>
        <div><p className={LABEL} title={t("hints.contractEnd")}>{t("dashboard.playerCard.contractEnd")}</p><p className={VALUE}>{player.contractEnd ? formatBirthDate(player.contractEnd, i18n.language) : "—"}</p></div>
        <div><p className={`${LABEL} inline-flex items-center gap-1`} title={t("hints.fitness")}>{t("dashboard.playerCard.energy")}<LoadIndicator load={player.load} size={16} /></p><p className={VALUE}>{player.energy}%</p></div>
      </div>
      <div className="flex flex-col items-center gap-1" title={t("hints.ovr")}>
        <AvgRing value={player.avg} size="lg" />
        {player.avgRange && <span className="text-sm text-muted-foreground tabular-nums">{Math.round(player.avgRange[0] * 10)}–{Math.round(player.avgRange[1] * 10)}</span>}
      </div>
    </div>
  );
}
```

Os caminhos dos imports (`formatBirthDate`, `LoadIndicator`, `Flag`, `IdentityFact`) devem ser os que `PlayerCard.tsx` já usa: copiar o bloco de imports de lá e apagar os que sobrarem. A linha de lesão/suspensão/naturalização do cartão antigo vai abaixo dos fatos, igual ao `PlayerCard` (copiar as três condicionais).

- [ ] **Step 3:** `bun run typecheck` → 0 erros.
- [ ] **Step 4:** `git add -A src/GameInterface/Player src/GameInterface/Dashboard/PlayerCard.tsx && git commit -m "feat: player profile header"`

---

### Task 6: `PlayerAttributes` e `PlayerSeason`

**Files:** Create `src/GameInterface/Player/PlayerAttributes.tsx`, `src/GameInterface/Player/PlayerSeason.tsx`.

- [ ] **Step 1: `PlayerAttributes`**

```tsx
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
                const range = seenAttributeRange(value, player.statNoise);
                const display = attrDisplay(value);
                const shown = player.hiddenAttrs ? "?" : range ? `${attrDisplay(range[0])}–${attrDisplay(range[1])}` : String(display);
                const key = keys.has(k);
                const info = text(k);
                return (
                  <div key={k} title={info.description} className={`flex items-center justify-between h-[34px] px-2 rounded-sm ${key ? "bg-primary/12 font-semibold" : ""}`}>
                    <span className="text-sm">{info.name}</span>
                    <span className={`text-sm tabular-nums font-display font-bold ${player.hiddenAttrs || range ? "text-muted-foreground" : attributeTextClass(display)}`}>{shown}</span>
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
```

(Conferir o caminho real de `SHOW_MENTAL` e `attrDisplay` com `grep -rn "export const SHOW_MENTAL\|export function attrDisplay" src` e corrigir o import.)

- [ ] **Step 2: `PlayerSeason`**

```tsx
import { useTranslation } from "react-i18next";
import type { PlayerSeasonLog } from "@/types/playerTypes";
import { ratingTextClass10 } from "@/GameInterface/scoreColors";

const LABEL = "text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display m-0";

export function PlayerSeason({ log }: { log?: PlayerSeasonLog }) {
  const { t } = useTranslation();
  const apps = log?.appearances ?? 0;
  return (
    <div className="mt-6">
      <p className={`${LABEL} mb-2`}>{t("playerScreen.season.title")}</p>
      {apps === 0 ? (
        <p className="text-sm text-muted-foreground m-0">{t("playerScreen.season.none")}</p>
      ) : (
        <div className="flex flex-wrap items-end gap-8">
          {[
            ["apps", String(apps)],
            ["goals", String(log!.goals)],
            ["assists", String(log!.assists)],
          ].map(([k, v]) => (
            <div key={k}><p className={LABEL}>{t(`playerScreen.season.${k}` as never)}</p><p className="text-lg font-black font-display tabular-nums m-0">{v}</p></div>
          ))}
          <div><p className={LABEL}>{t("playerScreen.season.rating")}</p><p className={`text-lg font-black font-display tabular-nums m-0 ${ratingTextClass10(log!.avgRating)}`}>{log!.avgRating.toFixed(1)}</p></div>
          <div>
            <p className={LABEL}>{t("playerScreen.season.last5")}</p>
            <p className="flex gap-2 m-0">
              {log!.recentRatings.slice(-5).map((r, i) => (
                <span key={i} className={`text-sm font-bold tabular-nums ${ratingTextClass10(r)}`}>{r.toFixed(1)}</span>
              ))}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3:** `bun run typecheck` → 0 erros.
- [ ] **Step 4:** `git add src/GameInterface/Player && git commit -m "feat: player profile attributes and season block"`

---

### Task 7: `PlayerRoles` (funções com estrelas)

**Files:** Create `src/GameInterface/Player/PlayerRoles.tsx`; Modify `src/GameInterface/Components/PositionPitch.tsx`.

- [ ] **Step 1: `PositionPitch` com tamanho** — trocar a assinatura por `({ aptitudes, maxWidth = 320 }: { aptitudes: Record<DetailedRole, Aptitude>; maxWidth?: number })` e a classe `max-w-[320px]` por `style={{ maxWidth }}` no `<svg>` (dimensão do componente, permitido por `frontend.md`).

- [ ] **Step 2: Componente**

```tsx
import { useTranslation } from "react-i18next";
import type { RosterPlayer } from "@/types/playerTypes";
import type { DisplayPlayer } from "@/Domain/scout/displayPlayer";
import { DETAILED_ROLES, positionAptitudes, preferredRole } from "@/Domain/positions/positionAptitude";
import { roleStars, type RoleStarsRange } from "@/Domain/positions/roleStars";
import { PositionPitch } from "@/GameInterface/Components/PositionPitch";
import { StaffStars } from "@/GameInterface/Staff/StaffStars";

const MAX_ROLES = 6;
const LABEL = "text-[13px] font-bold text-muted-foreground uppercase tracking-[0.08em] font-display m-0";

/** Natural and apt roles of the player, with stars against `squadPlayers` (the manager's squad). */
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
  const rows: { role: string; stars: RoleStarsRange | null }[] = DETAILED_ROLES
    .filter((r) => apt[r] === "natural" || apt[r] === "apt")
    .map((r) => ({ role: r, stars: squadPlayers.length ? roleStars(roster, squadPlayers, r, opts) : null }))
    .sort((a, b) => (a.role === natural ? -1 : b.role === natural ? 1 : (b.stars?.high ?? 0) - (a.stars?.high ?? 0)))
    .slice(0, MAX_ROLES);
  return (
    <div className="space-y-4">
      <p className={LABEL}>{t("playerScreen.roles.title")}</p>
      <div className="divide-y divide-border/40">
        {rows.map(({ role, stars }) => (
          <div key={role} className="flex items-center justify-between h-10">
            <div>
              <p className="text-sm font-semibold m-0">{t(`roles.detailed.${role}` as never)}</p>
              <p className="text-sm text-muted-foreground m-0">{t(`roles.aptitude.${apt[role as keyof typeof apt]}` as never)}</p>
            </div>
            {stars && (
              <span title={t("playerScreen.roles.starsTitle", { stars: stars.low === stars.high ? stars.low : `${stars.low}–${stars.high}` })}>
                <StaffStars stars={stars.high} />
              </span>
            )}
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground m-0">{squadPlayers.length ? t("playerScreen.roles.compared") : t("playerScreen.roles.noClub")}</p>
      <PositionPitch aptitudes={apt} maxWidth={190} />
    </div>
  );
}
```

Conferir a prop real do `StaffStars` (`grep -n "export function StaffStars" -A5 src/GameInterface/Staff/StaffStars.tsx`); com faixa (low ≠ high), mostrar `stars.low` e o `title` com a faixa. Se `StaffStars` já desenha o número ao lado e isso destoar, usar a prop que esconde o número, se houver; senão deixar.

- [ ] **Step 3:** `bun run typecheck` → 0 erros.
- [ ] **Step 4:** `git add src/GameInterface/Player src/GameInterface/Components/PositionPitch.tsx && git commit -m "feat: player profile roles with stars"`

---

### Task 8: montar a ficha no `PlayerScreen`

**Files:** Modify `src/GameInterface/PlayerScreen.tsx`.

- [ ] **Step 1: Estado da aba** perto do `action` (linha ~66):

```tsx
const [tab, setTab] = useState<PlayerTab>(() => playerTabFrom(window.location.search));
const changeTab = (next: PlayerTab) => {
  setTab(next);
  const url = new URL(window.location.href);
  url.searchParams.set("tab", next);
  url.searchParams.delete("action");
  window.history.replaceState(null, "", url.toString());
};
```

Imports: `import { playerTabFrom, PLAYER_TABS, type PlayerTab } from "@/GameInterface/Player/playerTabs";`, `SegmentedTabs`, `PlayerHeader`, `PlayerAttributes`, `PlayerSeason`, `PlayerRoles`.

- [ ] **Step 2: Trocar o `<PlayerCard layout="wide" .../>` e os painéis abaixo dele** por:

```tsx
<PlayerHeader
  player={displayPlayer}
  clubColors={squadColors}
  clubHref={clubHref}
  nameBadges={nameBadges}
  identityFacts={identityFacts}
/>
<SegmentedTabs
  tabs={PLAYER_TABS.map((k) => ({ key: k, label: t(`playerScreen.tabs.${k}` as never) }))}
  active={tab}
  onChange={changeTab}
/>
{tab === "overview" && (
  <div className="grid xl:grid-cols-[1fr_420px] gap-6">
    <div className="card-arcade rounded-md p-6">
      <PlayerAttributes player={displayPlayer} />
      <PlayerSeason log={player.seasonLog} />
    </div>
    <div className="card-arcade rounded-md p-6 space-y-6">
      <PlayerRoles roster={player} display={displayPlayer} squadPlayers={mySquad?.players ?? []} />
      {!isOwn && <PlayerKnowledgePanel ... /* as mesmas props de hoje */ />}
    </div>
  </div>
)}
{tab === "contract" && (/* hoje: ListToggles/Terminate/Renew (que estavam no título), oferta, PlayerMoralePanel (openTalk={action === "talk"}), papel no elenco, ForeignCheckLine, StarLimitLine */)}
{tab === "development" && (/* PersonalityPanel, MentoringPanel, StandingPanel, YouthSeasonLine */)}
{tab === "history" && (/* CareerTable (current = ...), NationalCareerLine, PlayerAwards, linha trialOf */)}
```

Regras ao mover:
- **Mover, não reescrever**: cada painel vai inteiro, com as mesmas props e condições (`isOwn`, `!player.loan`, etc.) que tem hoje.
- `nameBadges` = o mesmo conjunto do cartão antigo (nome com `LEGEND_NAME_CLASS`, `LegendLaurel`, `CreatedStar`, `StarBadge` de `useStarPlayers`, `RebornBadge`, `LoanBadge`, `SettlingBadge`, `PersonalitySummaryBadge`), montado num `const` antes do `return`.
- `clubHref` = o link do cartão "Clube atual" que existe hoje (o cartão some: o clube vira link no topo).
- `LoanedInCard` fica acima do `PlayerHeader`.
- Os botões do `ScreenTitle` (oferta, oferta ao dono) continuam no título; Renovar, Rescindir e `ListToggles` vão para a aba Contrato.
- O `useEffect` que abre a renovação com `?action=renew` continua igual (a aba já abre em Contrato).
- `squadPlayers` vazio quando desempregado (`mySquad` ausente) → sem estrelas.

- [ ] **Step 3:** `bun run typecheck` → 0 erros. `bun run ui:audit --hard` → 0 duras; `bun run ui:audit` sem leves novas nos arquivos de `src/GameInterface/Player/`.
- [ ] **Step 4:** `git add -A src/GameInterface && git commit -m "feat: player profile with tabs"`

---

### Task 9: limpar o `PlayerCard`

**Files:** `src/GameInterface/Scout/FreeAgentQuickView.tsx`, `src/GameInterface/Dashboard/PlayerCard.tsx`.

- [ ] **Step 1:** `FreeAgentQuickView` usa `layout="wide"`. Trocar por `<PlayerHeader .../>` + `<PlayerAttributes .../>` (sem abas, sem estrelas: é um livre na lista do olheiro), com `nameBadges={<span>{player.name}</span>}` e `identityFacts={[]}`.
- [ ] **Step 2:** Apagar o ramo `layout === "wide"` do `PlayerCard`, a prop `layout`, `nameBadge` e `identityFacts`, e o que só ele usava (`FactCard`, `PositionPitch`, …). Manter `export type IdentityFact` (movê-lo para `src/GameInterface/Player/PlayerHeader.tsx` e importar de lá no `PlayerScreen`).
- [ ] **Step 3:** `bun run typecheck` e `bun test src/GameInterface` → PASS.
- [ ] **Step 4:** `git commit -am "refactor: player card keeps only the dashboard layout"`

---

### Task 10: conferir no navegador (dev real)

- [ ] **Step 1:** Servidor de dev já em `localhost:3000` (senão: `$env:DEV_AUTO_LOGIN = "1"; Start-Process bun -ArgumentList "run","dev" -WorkingDirectory "C:\Projects\FMProject"`), logar por `/api/auth/dev-login`.
- [ ] **Step 2:** Capturas (Chrome sem janela, 1586×906) de: um jogador do próprio elenco (as 4 abas), um de outro clube com o olheiro incerto (faixas e "?"), um goleiro. Salvar em `C:\Users\Administrator\Desktop\fm-ficha\` e abrir a pasta.
- [ ] **Step 3:** Conferir: nenhum texto abaixo de 13px, números alinhados, estrelas da função natural primeiro, `?action=renew` abre a renovação na aba Contrato, `?action=talk` abre a conversa.
- [ ] **Step 4:** Mostrar as capturas ao usuário e **esperar o ok antes de publicar** (regra: mudança de tela vai com captura real).

---

### Task 11: changelog, versão, regras

- [ ] **Step 1:** `src/Domain/changelog/changelogData.ts`: entrada nova no topo, `version: "12.56"`, data 2026-12-04, item `tab: "squad"`: pt "Ficha do jogador nova: atributos em três colunas com os mais importantes da posição em destaque, a temporada, as funções com estrelas comparadas aos seus titulares e abas para contrato, desenvolvimento e histórico.", en "New player profile: attributes in three columns with the key ones for his position highlighted, the season, his roles with stars against your starters and tabs for contract, development and history." Tirar de `upcoming` se houver item da ficha.
- [ ] **Step 2:** `package.json` `"version": "12.56"`.
- [ ] **Step 3:** `.claude/rules/game/positions.md`: seção curta "Ficha do jogador (12.56)" com a regra das estrelas (`roleStars`, `ROLE_STARS.STEP` 0,4, referência = o melhor outro do elenco do técnico, faixa com o ruído do olheiro) e os atributos-chave (`KEY_ATTR_SHARE` 0,8).
- [ ] **Step 4:** `bun test src/GameInterface/changelog src/Domain/positions src/GameInterface/Player` e `bun run typecheck` → PASS.
- [ ] **Step 5:** `git add -A && git commit -m "feat: new player profile (12.56)"`. Publicar só depois do ok do usuário (Task 10).
