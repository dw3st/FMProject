# Tactics & Role System

## Two-tier role model

Player roles operate at two levels. The UI always uses the right level for context.

### Main roles (display everywhere)

| Main Role  | Abbr | Tailwind colour  |
|------------|------|-----------------|
| GK         | GK   | `text-chart-4`  |
| Defender   | DEF  | `text-blue-400` |
| Midfielder | MID  | `text-primary`  |
| Forward    | FWD  | `text-destructive` |

Used in: squad table, dashboard player card, scout table, squad screen, development screen, dashboard club card.

### Detailed roles (formation selection only)

Sub-genres of the main roles. Used only when a user is selecting a formation or viewing the formation pitch.

| Detailed role | Main role  |
|---------------|-----------|
| GK            | GK        |
| CB, LB, RB, LWB, RWB | Defender  |
| CDM, DM, CM, CAM, AM, LM, RM | Midfielder |
| LW, RW, ST, CF | Forward  |

The engine (`FormationSlots.ts`, `TeamLineup.ts`) always works with detailed roles internally.

### Source of truth

- `src/Data/roles.json` — each entry has `mainRole`, `dpWeights`, `attrWeights`, formation `position`
  and the engine tuning (`engine`: bounds, biases, intent weights).
- `src/Domain/roles.ts` — `MainRole`, `getMainRole()` (pure; used by Domain, backend and UI).
- `src/GameInterface/positionHelpers.ts` — display only: `getPositionColor()`,
  `getDetailedPositionColor()`, `MAIN_ROLE_ABBR`, `MAIN_ROLE_BADGE_CLASSES`, `positionLabel()`.

**Never duplicate** role mapping or colour logic in components. Import from `@/Domain/roles` / `positionHelpers`.

---

## Tactics save (`tactics.json`)

Stored at `Data/saves/{saveId}/tactics.json`. Separate from the light `SaveMeta`.

```ts
interface TacticsSave {
  tactical_style:   TacticalStyle;           // drives the axes and the team intents
  formation:        string;                  // ready-made id ("4-3-3") or "custom"
  customFormation?: CustomFormation;         // zone grid, when formation === "custom"
  axesOverride?:    Partial<TacticalAxes>;   // axes edited on top of the style
  lineup:           string[];                // ordered playerIds — index = formation slot index
  assistantRotation?: boolean;               // rest tired starters automatically
  setPieceTakers?:  { corners?: string[]; freeKicks?: string[]; penalties?: string[] }; // up to 3 ids each, in order; absent = automatic
  slotInstructions?: ({ variant?: RoleVariantId; press?: "less" | "normal" | "more" } | null)[]; // index = slot
  lineupPresets?:   Partial<Record<"A" | "B" | "C", LineupPreset>>; // saved lineups (#84)
}

interface LineupPreset {
  formation:        string;                  // ready-made id or "custom"
  customFormation?: CustomFormation;         // when formation === "custom"
  lineup:           string[];                // up to 11 player ids, slot order ("" = empty)
  slotInstructions?: (SlotInstruction | null)[];
  savedOn:          string;                  // game date, YYYY-MM-DD
}
```

`lineupPresets` (#84): block "Escalações salvas" of the formation screen (`LineupPresetsPanel`), three
slots A/B/C. "Salvar" stores the screen's formation (free formation included), XI and slot instructions
(`buildLineupPreset`); "Usar" applies one through `applyLineupPreset` and saves formation, lineup and
instructions in one `PUT` — a saved player who left the squad, is injured or suspended is swapped for the
best available player of the slot (`fitnessAdjustedValue`; `replaceUnavailableStarters` for the last two)
and the screen lists the swaps — a starter nobody can replace stays and is listed "sem reserva" (`in: ""`).
Overwrite and delete ask for confirmation, and so does "Usar" over an unsaved XI. The tactics `PUT` runs
under `withSaveLock`. The `PUT` takes the whole object (`null` slot = delete,
`null` = clear all) and validates each preset with `parseLineupPresets` (`src/Domain/tactics/lineupPresets.ts`:
known formation or a valid free formation, ≤ 11 unique string ids (≤ 64 chars), a real date (`isRealIsoDate`), instructions checked against the
preset's own formation); 400 on any error. Presets are never read by a match. Since 8.2.3 they keep the style and axes on screen and follow the
manager to a new club (`presetsForNewClub`, tester report): the XI goes, `fromClub` labels them, and using one fills the XI from the new squad.

`setPieceTakers` (Etapa 14; up to 3 per duty since 5.3, #116): three ordered selectors per duty on the
tactics screen (`SetPieceTakersPanel`), "Automatic" when empty; the match uses the first one on the pitch,
none = automatic; validated by `parseSetPieceTakers` on `PUT /api/saves/:id/tactics`; reaches the engine as
`GameState.setPieceTakers` (simulated matches and the live match). The AI never sets it. See
`.claude/rules/game-engine/set-pieces-play.md` → "Cobradores".

`slotInstructions` (Etapa 27): per-slot role variant (18 variants, e.g. inverted full-back, target man)
and individual pressing; validated per slot by `parseSlotInstructions` on `PUT /api/saves/:id/tactics`
(misfit variant → 400), sanitized on a formation change (`sanitizeSlotInstructions`). Man-marking is
per match (`SaveMeta.matchMarking`, `POST /api/saves/:id/match-marking`). The AI never sets either. See
`.claude/rules/game/player-instructions.md`.

API: `GET /api/saves/:id/tactics` · `PUT /api/saves/:id/tactics`. The file is written on the
first `PUT`; until then the save's `formation`/`tactical_style` (`SaveMeta`) and an empty lineup
stand in, and the lineup is filled automatically — the live match too (`match-setup` never refuses a
missing or short saved lineup since 7.4.1; it used to send the manager to Formation first).

---

## Tactical axes (`TacticalAxes`)

The style (`axesFor(style)`), the live mentality and `axesOverride` resolve into four axes
(`game-engine/tactical-config.md` has the weight tables):

| Axis             | Options                              | Effect in engine |
|------------------|--------------------------------------|-----------------|
| `pressing_style` | `low_block` / `mid_block` / `high_press` | pressing range, press intensity, tackle aggression |
| `defensive_line` | `deep` / `normal` / `high`           | block height     |
| `width`          | `narrow` / `normal` / `wide`         | horizontal spread, off-ball width |
| `build_up`       | `direct` / `balanced` / `possession` | pass and carry weights, long-ball weight |

---

## dpWeights (development points distribution)

Each detailed role in `roles.json` defines how development points (match, training, youth) are
split across five categories, each feeding attributes (`PlayerDevelopment.ts` → `CATEGORY_STATS`):

```
shooting → finishing, heading     passing → passing, vision     defending → tackling, pressing
technical → dribbling             physical → speed, acceleration
```

Weights sum to 1.0 and reflect role identity: a CB grows defending, a ST grows shooting.
`Domain/advanceDay/matches.ts`, `dailyTraining.ts` and `youth.ts` read `dpWeights` keyed by
`player.positions[0]` (fallback `DEFAULT_DP_WEIGHTS`).

---

## Lineup

`lineup` is an ordered array of playerIds (up to 11), where `lineup[i]` maps to formation slot `i`.

- Formation screen lets users drag/click to assign players to slots.
- `buildTeam()` in `gameState.ts` uses the lineup first; falls back to `pickForRole()` if a slot is unset or the player is unavailable.
- Match-setup endpoint returns `myLineup` to the frontend.

---

## Formação livre e eixos (C2, versão 2.1)

Spec: `docs/superpowers/specs/2026-10-01-formation-tactics-design.md`.

- `TacticsSave.customFormation?: { slots: { x, y, role }[] }` + `formation: "custom"`; `TacticsSave.axesOverride?: Partial<TacticalAxes>`.
- `src/Domain/formation/zones.ts`: grade de 5 faixas x 6 profundidades, tabela fixa zona -> posição, `validateCustomFormation` (1 GK, 10 de linha, >= 3 defensores, >= 1 atacante, uma vaga por zona), `customToFormation` (vira um `Formation` comum; ordem dos slots = ordem do `lineup`), `parseCustomFormation`/`parseAxesOverride` (PUT), `CUSTOM_PRESETS` (/lab e /test).
- `formationForTactics(tactics)` (`matchFormations.ts`) substitui `formationForSimId` onde há tactics do jogador (partida simulada, `match-setup`, rotação).
- Eixos efetivos: `effectiveAxes(style, override)`; `axesWithMentality(style, mentality, override?)`, `applyTeamTacticsConfig/applyTeamAttackConfig(team, style, mentality, override?)`. O **estilo** continua dirigindo as intenções.
- UI: `FormationScreen` (arrastar via `useDragDrop`/`lineupDrop.ts`, botão "Editar formação", painel "Instruções da equipe"). `/lab`: `Variant.customFormation`/`axesOverride`; `/test`: formações `free:<preset>` e seletores de eixos.
- quickSim e jogos simulados do jogador só usam a formação (papéis dos slots); os eixos só valem no motor completo, como antes.

---

## Formações prontas e escolha da IA (Etapa 18, #59)

Detalhes e números: `.claude/rules/game/formations.md`.

- 17 formações prontas (`FORMATION_IDS`, `src/Domain/matchFormations.ts`): 3-4-1-2, 3-4-2-1, 3-4-3,
  3-5-2, 4-1-2-1-2, 4-1-4-1, 4-2-2-2, 4-2-3-1, 4-3-1-2, 4-3-2-1, 4-3-3, 4-4-1-1, 4-4-2, 4-5-1, 5-2-3,
  5-3-2, 5-4-1. Todas escolhíveis na tela de Formação, na troca ao vivo (`SubstitutionPanel`), no
  `/test` e no `/lab`; bolas paradas feitas à mão só para 4-3-3, 4-4-2 e 3-5-2, as demais geradas
  das vagas (`generateSetPieces`).
- Equilíbrio contra o 4-3-3 com o mesmo clube dos dois lados (Premier, 400–800 jogos): as antigas
  vão de −8,3 (3-4-3) a +18,1 p.p. (4-2-2-2) de vantagem V−D; as novas de +1,0 (5-2-3) a +22,5
  (4-3-2-1). Tabela completa em `formations.md`.
- **A IA não joga mais sempre 4-3-3:** cada clube escolhe por temporada (`chooseAiFormation`) pelo
  encaixe do elenco, popularidade, estilo e volume de gols, guardado em `Squad.aiFormation`; contra um
  adversário bem mais forte usa a forma defensiva. O clube do jogador usa `TacticsSave.formation`.

---

## Táticas ao vivo (Etapa 35, 4.9)

Na partida ao vivo, a aba "Tática" do painel de substituições muda o estilo e os quatro eixos só para o
jogo (time A, com a mentalidade por cima e a familiaridade do clube); nunca grava `tactics.json`. Ver
`.claude/rules/match-flow.md` → "Live heat map and live tactics".

## Nome das escalações salvas (11.0)

Report de tester. `LineupPreset.name` (até `PRESET_NAME_MAX` 20 letras; `cleanPresetName` tira caracteres de controle e espaços repetidos): o lápis de cada escalação salva abre o campo do nome (`renamePreset`; vazio volta à letra). Salvar por cima mantém o nome e ele segue o técnico na troca de clube. O `PUT` recusa nome vazio, longo ou que não esteja limpo (400 `invalid preset name`). Na partida, "Minhas formações" lista a escalação pelo nome (`substitutionPanel.presetNamed`); sem nome, "Escalação A" como antes (`presetDisplayName`).

## Jogadas ensaiadas e escalações de teste (11.2)

`setPieceTakers.routines` guarda até 3 jogadas ensaiadas por escanteio e por falta cruzada (alvo e quantos sobem); ver `.claude/rules/game-engine/set-pieces-play.md` → "Jogadas ensaiadas". As escalações salvas passaram a seis (`LINEUP_PRESET_KEYS` A–F): A, B e C aparecem na partida (`MATCH_PRESET_KEYS`), D, E e F são só para testar (até a 12.60; ver "Vagas D, E e F (12.61)"). Cada uma pode ser duplicada para a primeira vaga livre (`copyPreset`) e exportada ou importada por um código de texto (`exportPreset` / `importPreset`, prefixo `FMT1:`, sem os jogadores: só formação, instruções, estilo e eixos).

## Tática da seleção (12.2)

A validação do `PUT /tactics` mora em `mergeTacticsBody` (`src/Domain/tactics/tacticsBody.ts`), usada pelo clube e pela seleção. A tela de Formação serve as duas (seletor Clube | Seleção, `?team=national`); a tática da seleção fica em `NationalState.human[seatId].tactics`. Ver `.claude/rules/game/national-teams.md` → "Tática completa da seleção (12.2)".

## Escalação salva fica como foi salva (12.6.1)

Reports do usuário. `applyLineupPreset(preset, players, date, current)` mantém exatamente os titulares salvos nas vagas: quem saiu do elenco, está lesionado ou suspenso deixa a vaga vazia (aviso com `in: ""`; o dia do jogo completa a vaga vazia), e uma vaga salva vazia fica vazia. Uma escalação sem nenhum titular salvo (trazida de outro clube) leva o XI da tela para a formação dela (`remapLineupToFormation`), sem trocar ninguém. "Salvar" grava o XI montado (`savedLineup`), não o exibido com os não inscritos trocados. Até a 12.5 os que saíram, os lesionados e os suspensos eram trocados na hora, e a escalação sem titulares montava um time novo.

## Último time de cada formação (12.6.2)

Report do usuário (ao ir para uma escalação salva e voltar, o centroavante virou ponta). `TacticsSave.lastLineups` (formação → XI; "custom" para a livre) é gravado pelo servidor a cada `PUT /tactics` com titulares (`mergeTacticsBody`; o cliente não escreve o mapa). Uma escalação salva sem titulares volta com o último XI usado na formação dela, exatamente como estava (`applyLineupPreset(..., remembered)`, quem não pode jogar deixa a vaga vazia); sem memória, o XI da tela reorganizado na formação.

## Escalação exata (12.8.3)

Report do usuário (Copa do Mundo de 2038: os convocados sumiam da escalação). `applyLineupPreset` só esvazia a vaga de quem saiu do elenco; lesionado, suspenso ou convocado fica (a partida troca no dia, `replaceUnavailableStarters`). Escolher uma formação na tela de Formação traz a escalação lembrada dela (`rememberedLineup` sobre `TacticsSave.lastLineups`), exatamente como estava; sem lembrança, o XI da tela vai às vagas que lhe servem (`remapLineupToFormation`, que agora mantém no XI quem não pode jogar hoje).

## Escalação da formação livre (12.12)

Report de tester. A última escalação de cada formação (`lastLineupKey`, `src/Domain/tactics/lastLineups.ts`) separa as formações livres pelo desenho (`custom:` + assinatura das vagas).

## Táticas da conta (12.18)

Report do usuário. A tabela `account_tactics` (SQLite, por usuário, até `MAX_ACCOUNT_TACTICS` 30) guarda o código de uma escalação salva (`exportPreset`: formação, instruções, estilo, eixos e nome, sem jogadores). Rotas (`accountRoutes.ts`): `GET /api/account/tactics`, `POST { name, code }` (201; 400 `invalidTactic` para código que `importPreset` não aceita, nome vazio; 409 `full`; 413), `DELETE /api/account/tactics/:id` (404 de outro usuário). Tela (`AccountTacticsLibrary`, no topo de "Escalações salvas"): o botão de nuvem de cada escalação guarda na conta; cada tática da lista tem Usar (põe na primeira vaga livre pelo mesmo caminho da importação) e Tirar, com confirmação.

## Team instructions, duty and role out of possession (stage 20 of the engine rebuild)

`TacticsSave.teamInstructions` and `TacticsSave.mentality` (five levels each) replace the four axes on the Formation
screen (`Tactics/TeamInstructionsPanel.tsx`): the mentality, then three cards (with the ball, transition, without the
ball); "Voltar ao modelo" goes back to the style's template. The pitch has a "with / without the ball" switch (the
defending slots). Per slot (`SlotInstruction`): `duty` (defend / support / attack), `oop` (ten roles out of possession,
`OOP_ROLES` in `RoleVariantConfig.ts`) and the player's own `shooting`, `dribbling`, `crossing`, `positioning` on the
same scales. The live Tactics tab shows the same panel for the match only. Engine side:
`game-engine/tactical-config.md` → "Stage 20".

## Dupla central da formação livre (12.60.1)

Report do usuário (buraco entre os zagueiros). Na formação livre, uma linha com jogadores nas faixas 2 e 4 e a faixa do meio vazia (a dupla de zagueiros de uma linha de quatro, a dupla de volantes) jogava em y 22 e 52, a 30 jardas um do outro, e a coesão da linha nunca agia (o lateral fica a 14). `customToFormation` fecha essa dupla para y 28 e 46 (`CENTRAL_PAIR_Y`, as formações prontas), no ataque e na defesa; as vagas salvas continuam no centro da zona (a validação não muda), e o quadro da Formação mostra a posição fechada. Medido (formação livre 4-2-3-1 contra o 4-2-3-1 pronto, Premier, 36 jogos semeados por lado): sem a correção 22 gols feitos, 31 sofridos, 318 chutes contra; com ela 26, 40, 321. Dentro do ruído do motor de 90 minutos.

## Vagas D, E e F e a tela compacta (12.61)

Reports de tester. A escalação D também aparece nos atalhos da partida; E (300) e F (600) entram nos atalhos quando o técnico as libera com pontos de conquista (`PRESET_UNLOCK_PRICE`, `isMatchPreset(key, unlocked)`, `isUnlockablePreset`, `src/Domain/tactics/lineupPresets.ts`). Rota `GET/POST /api/saves/:saveId/preset-slots` (`{ unlocked, matchKeys, points, prices }`; POST `{ key }`, 400 `invalidSlot`, 409 `alreadyUnlocked` / `notEnoughPoints`), gasto contado na loja das conquistas; `match-setup` devolve `presetSlots`. Tela de Formação: estilos de jogo numa tabela (estilo, pontos fortes, fracos), cada jogada ensaiada numa linha, cada escalação salva numa linha (vaga trancada com "Liberar · N pts"), táticas da conta recolhidas, e o painel ao lado do campo com as abas Jogadores e Instruções (as instruções do jogador clicado; o bloco abaixo do campo saiu).
