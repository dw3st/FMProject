# Feature: Match Flow and Clock Control

> Stage 2 of the engine rebuild: the engine now plays the 90 minutes in real physics; the 7-minute compressed clock below
> is the live match's provisional clock (`LEGACY_CLOCK_SCALE`). See "Clock and time constants" at the end.

## Business Rules

• The match must last approximately **7 minutes of real time**.

• The match must display a **full football timeline**.

• The first half must display **0–45 minutes**.

• The second half must display **45–90 minutes**.

• Each half may include **stoppage time between 0 and 5 minutes**.

• Stoppage time must be determined **at the start of each half**.

• The match clock must advance faster than real time so that the full timeline fits within the shortened match.

• The displayed match time must behave exactly like a real football clock.

• At **half-time**, teams must **switch sides of the field**.

• Player positions must be mirrored relative to the center line when sides switch.

• The ball must reset to the **center spot** at the start of each half.

• The match must include **presentation states** for key moments of the game.

• These presentation states must include:

• Match Start
• Goal Scored
• Half Time
• Match End

• During these moments the simulation may pause while the animation plays.

• The simulation must resume automatically after the presentation sequence finishes.

• Match presentation must not modify the underlying simulation state beyond the necessary resets.

---

# Implementation Guidelines

## Match States

Introduce a simple match flow state machine.

Example states:

```ts
MatchState =
  "preMatch"
  "firstHalf"
  "halfTime"
  "secondHalf"
  "matchEnd"
```

The match progresses in this order:

```
preMatch
→ firstHalf
→ halfTime
→ secondHalf
→ matchEnd
```

## Clock Scaling

Real match duration:

```
totalRealMatchTime ≈ 7 minutes
```

Half duration:

```
realHalfDuration ≈ 210 seconds
```

Game half duration:

```
gameHalfDuration = 2700 seconds
```

Time scale:

```
timeScale = gameHalfDuration / realHalfDuration
≈ 12.86
```

Clock update each tick:

```
gameTime += deltaRealTime * timeScale
```

## Stoppage Time

At the start of each half:

```
extraTime = random(0, 5)
```

Half ends when:

```
displayMinute >= 45 + extraTime
```

## Side Switching

At half-time:

• swap attacking directions
• mirror player starting positions across the field center
• reset ball to kickoff position

Example concept:

```
teamA.attackDirection = -teamA.attackDirection
teamB.attackDirection = -teamB.attackDirection
```

Player spawn positions can be mirrored:

```
player.x = fieldWidth - player.x
```

## Kickoff Reset

Kickoff occurs at:

• match start
• start of second half
• after goals

Required reset:

```
ball.position = centerSpot
possession = kickoffTeam
```

## Match Presentation Events

Emit events on the game bus so the UI layer can trigger animations.

Example events:

```ts
gameBus.emit("matchStart", {...})
gameBus.emit("halfTime", {...})
gameBus.emit("matchEnd", {...})
```

## Animation Handling

Animations should run **outside the simulation engine**.

Example flow:

```
Engine emits event
↓
UI receives event
↓
UI plays animation
↓
UI notifies engine to resume
```

Example animation triggers:

Match Start

```
• show team names
• show score 0–0
• kickoff camera focus
```

Half Time

```
• display half-time overlay
• show current score
• short pause
```

Goal

```
• goal celebration
• scoreboard update
```

Match End

```
• final score display
• match statistics
```

## Simulation Pause

During presentation sequences the simulation should pause.

Example flag:

```
simulationPaused = true
```

Resume when animation finishes.

## Advantages of This Structure

• clean separation between **simulation** and **presentation**

• realistic **football broadcast flow**

• easy to add new presentation events

• deterministic match state transitions

• flexible clock scaling without affecting gameplay logic

---

# Knockout Matches (Extra Time and Penalties) — Current Implementation

A knockout match (`GameState.knockout === true`) can never end level. A league match
(`knockout` absent/false) is unaffected — it ends at full time exactly as above, draws included.

## Phase sequence

```
preMatch → firstHalf → halfTime → secondHalf
  → (level after 90'?) extraTimeBreak → extraTimeFirst → extraTimeSecond
       → (still level?) penalties
  → matchEnd
```

`MatchPhase` (`types.ts`) has four extra members: `extraTimeBreak`, `extraTimeFirst`,
`extraTimeSecond`, `penalties`. `isLivePhase(phase)` (`gameState.ts`) is `true` for the four
periods where the ball can be in play — `firstHalf`, `secondHalf`, `extraTimeFirst`,
`extraTimeSecond` — and gates things like stamina drain (`shouldDrainStamina`) exactly the same
way for extra time as for the first 90 minutes. The phase gating at the top of `tickState` treats
`extraTimeBreak` and `penalties` as dead-ball phases (no ball, no movement), like `halfTime`.

## `endCurrentPeriod` — the one function that ends a period

`endCurrentPeriod(state, newMatchTime?)` (exported from `gameState.ts`) is the single place a
running period ends. The normal match clock calls it automatically once `matchTime` reaches the
period's length (`HALF_DURATION` + stoppage for the two normal halves, `ET_HALF_DURATION` +
stoppage for each extra-time half); `/test` calls it directly via the `endPeriod` test command so
a tester can step through a knockout match without waiting for the clock. Both call sites get
identical behaviour because there is only one implementation:

| From phase | To phase | Condition |
|---|---|---|
| `firstHalf` | `halfTime` | always |
| `secondHalf` | `extraTimeBreak` | `knockout && isLevelForKnockout(state)` |
| `secondHalf` | `matchEnd` | otherwise (league match, or knockout already decided) |
| `extraTimeFirst` | `extraTimeSecond` | always (sides switch, no draw check — ET always plays both halves) |
| `extraTimeSecond` | `penalties` | still level (`isLevelForKnockout`) |
| `extraTimeSecond` | `matchEnd` | decided |

Entering `extraTimeBreak` snapshots `scoreAtRegulation` (the 90'-plus-stoppage score) and draws
the two extra-time stoppage allowances, `etStoppageFirst`/`etStoppageSecond`, independently —
each `Math.floor(Math.random() * 3) * 60`, i.e. 0, 1 or 2 minutes of added time per ET half. It
also emits `extraTimeStart({ score })`.

## Extra time

`ET_HALF_DURATION = 900` game-seconds (15 minutes), same `TIME_SCALE` as normal play. The break
before extra time drains for `PRESENTATION_DURATION` real seconds (same constant as half-time),
then calls the same `switchSides` used at half-time — parameterised (see below) so it kicks off
`extraTimeFirst` for team A at `ET_BREAK_RECOVERY_SCALE = 0.5` energy-recovery scale (half the
recovery a normal half-time break grants, reflecting the short turnaround). `switchSides` at the
end of `extraTimeFirst` kicks off `extraTimeSecond` for team B with recovery scale `0` (no
recovery between ET halves, only the side/attack-direction swap and re-positioning).

`switchSides(state, nextPhase = 'secondHalf', kickoffTeam = 'B', recoveryScale = 1)` is the
generalised half-time function: any of the three params can be overridden, so the same function
serves half-time (`nextPhase='secondHalf', kickoffTeam='B', recoveryScale=1`, the defaults),
the extra-time break (`'extraTimeFirst', 'A', 0.5`) and the ET1→ET2 turn
(`'extraTimeSecond', 'B', 0`).

AI substitutions, previously gated to `secondHalf` only, are now allowed during `extraTimeFirst`
and `extraTimeSecond` too (`AiSubstitution.ts` and the in-`tickState` substitution-window check).

## Penalties

`startPenalties(state)` builds one `PenaltySide<number>` per team from the 11 players currently on
the pitch (`penaltySide`): every on-pitch player is a taker (`accuracy` = their
`runtimeStats.withBall.shootAccuracy`), the `GK` on the pitch is the keeper
(`gkReflex`/`gkDiving`). It calls `resolvePenaltyShootout` (see
`.claude/rules/game-engine/shot-and-save.md` → "Penalty shootout") **once**, up front, with
`Math.random` — the whole shootout outcome is decided immediately, then *presented* kick by kick.

`GameState.shootout: ShootoutState` holds the full kick list (`kicks`), the score of kicks
presented so far (`score`), the final score (`finalScore`), the `winner`, and how many kicks have
been shown (`shown`). While `matchPhase === 'penalties'`, `tickState` counts down
`presentationCountdown` (reset to `PENALTY_KICK_INTERVAL = 1.5` real seconds after each kick); when
it drains, the next kick in `shootout.kicks` is revealed — `shootout.score` is updated, a
`penaltyKick` event is emitted, and `shown` increments. Once every kick has been shown, the match
ends (`finishMatch`).

## Ending the match

`finishMatch(state)` sets `matchPhase: 'matchEnd'`, clears `pass`/`shot`/`looseBall`, emits
`shootoutEnd({ winner, score })` first if a shootout happened, then always emits
`matchEnd({ score, decider })`.

`knockoutDecider(state): KnockoutDecider | null` (exported from `gameState.ts`) is the single
source of truth for "how was this knockout match decided": `null` for a league match or a
knockout match that never went level (`scoreAtRegulation` absent). Otherwise:

```ts
{
  extraTime: { A: score.A - scoreAtRegulation.A, B: score.B - scoreAtRegulation.B },
  penalties: shootout ? { ...shootout.finalScore } : null,
  winner: shootout ? shootout.winner : (score.A + agg.A > score.B + agg.B ? 'A' : 'B'),
}
```

## `matchMinute` — displayed minute, all phases

`matchMinute(state)` (exported from `gameState.ts`) is `Math.floor(matchTime / 60)` plus a
per-phase offset (`MINUTE_OFFSET`): `firstHalf` 0, `secondHalf`/`extraTimeBreak` 45,
`extraTimeFirst` 90, `extraTimeSecond`/`penalties` 105. It replaced an inline calculation
previously duplicated wherever a minute needed to be shown (e.g. `performSubstitution`'s
substitution record), so extra time reports 90'+ and 105'+ instead of restarting from 0.

## Events (additions to the table above)

| Event | Payload | Emitted when |
|---|---|---|
| `extraTimeStart` | `{ score }` | `secondHalf` ends level in a knockout match |
| `penaltyKick` | `{ team, takerId, keeperId, scored, chance, score }` | Each presented shootout kick |
| `shootoutEnd` | `{ winner, score }` | Right before `matchEnd`, only when a shootout decided the match |
| `matchEnd` | `{ score, decider }` | Now always carries `decider: KnockoutDecider \| null` |

## Two-legged ties (`aggregate`)

The second leg of a two-legged tie (continental knockout rounds) carries
`GameState.aggregate?: { A: number; B: number }` — the first-leg goals of each side of the
**current** match. "Level" in every knockout check is `isLevelForKnockout(state)`
(`gameState.ts`): `score.A + agg.A === score.B + agg.B` (absent aggregate = `{A:0,B:0}`, so a
single-leg tie is unchanged). There is no away-goals rule. Consequences:

- The second leg goes to extra time only when the **aggregate** is level at 90' — a 1–0 second
  leg after a 0–1 first leg goes to extra time; a 1–1 second leg after a 1–0 first leg ends at 90'.
- Penalties only when the aggregate is still level after extra time; `knockoutDecider` picks the
  no-shootout winner by score + aggregate. `extraTime`/`penalties` in the decider stay per-leg.
- Entry points: `simulateMatch(..., { knockout: true, aggregate })`; `quickSimMatch` takes
  `input.aggregate: { home, away }` with the same rule. `Fixture.aggregate` (`calendarTypes.ts`,
  home/away of that fixture, plus `tieId`/`leg`) is mapped by `buildMatchEvent` (A = home) and
  `buildQuickMatchEvent`; `MatchScreen` flips it when the player is away (player = A).
- `advanceDay` rejects a knockout recording that is level on score + aggregate without deciding
  penalties (400 `knockout recording without a winner`).

## quickSim and `/lab`

The headless path (`quickSim`, `/lab`) does not run the phase machine at all — it computes extra
time and a shootout directly from xG. See `.claude/rules/non-player-games.md` → "quickSim
(ligas não seguidas)" for that path, and `.claude/rules/game-engine/shot-and-save.md` for the
shootout resolver shared by both paths.

---

# Home side on the left (live match presentation, #98)

The user's club is always engine team A. The live match (`MatchScreen`) shows the **home side on
the left**, like a TV broadcast: one flag, `awayView = isAwayView(fixture, mySquadId)`
(`src/GameInterface/matchSides.ts`) — true when the user is the away side of a fixture with a home
side; a neutral venue (`fixture.neutral`) keeps the user on the left. With it:

- scoreboard, goal / half-time / full-time overlays, aggregate and penalty scores, shootout strip
  rows and the "Resumo" panel get their A/B pairs through `toDisplayPair` / `displayTeam`
  (display slot A = left); the "Resumo" header shows the two crests (`ClubLogo` 32px, name in `title` and
  `sr-only`, #128) instead of the names;
- the pitch is drawn turned 180° (x and y, `PixiPitch` `mirror`, `GraficsEngine/pitchMirror.ts`; #142);
- the left team list still opens on the user's own team (#51), flip to see the opponent;
- the result screen (`MatchResultScreen`) already lists the fixture's home side on the left.

The Stats and Debug buttons of the match header (and `StatsPanel`, `DebugPanel`, engine debug mode)
exist only outside production (#97).

---

# Live heat map and live tactics (Etapa 35, #108, 4.9)

Spec: `docs/superpowers/specs/2026-10-08-live-tactics-design.md`.

- **Possession heat map** (`src/Domain/match/possessionHeatmap.ts`, card `Components/PossessionHeatmap.tsx`,
  at the bottom of the "Resumo" panel, below the event feed, collapsible (#127: the feed scrolls on its own with a
  minimum height so the map never squeezes it out; open/closed kept per viewer in `localStorage`)): where the ball was while each team had it (holder, or the passer while a pass
  is in the air), 12 × 8 grid, "Meu time"/"Adversário" × "Últimos 10 min"/"Jogo todo". Sampled in the
  `stateChanged` handler (the same one that accumulates possession, so it keeps counting with the tab
  hidden), weighted by the game-seconds since the previous emission, live phases only; fixed arrays (whole
  match + a ring of 10 one-minute buckets of played time — its own continuous clock, since the displayed
  minute repeats after half-time stoppage). Stored with team A attacking +x (the half-time switch undone);
  drawn turned 180° when the user plays away, like the pitch, with an arrow for the shown team's attack.
  The card re-reads once a second (never per tick); the accumulator lives in a ref and goes into the resume
  snapshot (`ui.heatmap`). Drawing only: no `GameState` field, no engine read. `/test`: "Heatmap" button.
- **Live tactics:** "Tática" tab of the substitution panel (`Components/LiveTacticsPanel.tsx`): tactical
  style and the four axes for this match (`src/Domain/tactics/liveTactics.ts` → `applyTeamTacticsConfig` /
  `applyTeamAttackConfig` on team A only, with the current mentality on top and the club's familiarity
  record, whose value for the chosen style drives the weights). Never `PUT /tactics`; "Voltar à tática
  salva" restores the saved one; the resume snapshot keeps the live and the saved tactics. The AI (team B)
  never reacts. Limitation: the familiarity *execution* (attributes × 1 ± 0,02) is baked into the players at
  kickoff, so a live style change moves the tactical weights, not those attributes.

---

# Substitution panel: mini pitch and position swaps (#115, 5.3)

The "Troca de jogador" tab of the live substitution panel (`SubstitutionPanel` → `Components/SubsPitchView.tsx`)
shows the XI on a mini pitch (each starter in his slot of the current formation, attacking to the right: position
in `getDetailedPositionColor`, rating, energy, yellow card / injury / "going off" marks) and the bench sorted by
position (`compareSquadPositions`). Below `md` the pitch and the bench stack.

- Tap flow (`GameInterface/subsSelection.ts`, `tapSubsPlayer`, pure + tested): starter then substitute (or the other
  way) queues a substitution in `pendingSubsA` (limit and the "already going off" rule unchanged, flushed at the next
  stoppage); two outfield starters **swap positions** at once, without using a substitution; tapping the selected
  player again clears. Dragging works the same (substitute onto starter, starter onto starter).
- Engine: `swapPlayerPositions(state, team, aId, bId)` (`gameState.ts`): each player takes the other's slot index,
  role, anchor and bounds (as on a formation change), the slot keeps its instruction and man-marking, energy and
  pitch position stay, and the engine stats are rebuilt for the new role from `fit` (the out-of-position factor, as
  for a substitute). Goalkeepers, the same player, another team or a player off the pitch: state unchanged. Emits
  `positionsSwapped` and a debug line (`instruction`). Test: `SwapPositions.engine.test.ts`.
- `/test`: button "Subs A" opens the same panel for team A (test commands `queueSub` and `swapPositions`; the
  Formation / Instructions tabs stay in `/test`'s own controls). No new statistic, nothing in `/lab`: a swap only
  moves players between existing slots.

The "queued changes" block of the panel is always there, one line high (8.1.53, report): queueing a change never moves
the mini pitch; more changes than fit scroll sideways.

# Stadium, officials and managers (Etapa 38, #107/#99, 5.2)

Spec: `docs/superpowers/specs/2026-10-08-match-visual-design.md`. Drawing only (`src/GraficsEngine`, see
`graphics-engine.md`): nothing enters the `GameState`, the engine, the quickSim or `/lab`.

- `POST /api/match-setup` (with `saveId`) returns `crowd` (`attendance`, `capacity`, `neutral`, `importance`,
  `known`) and `managers` (`mine`: id `player`, saved avatar, nationality; `opponent`: the club's `managers.json`
  record or null) — `src/backend/matchCrowd.ts`. A home game of the human club uses `attendanceOf` with the
  season phase, the date and the big-match multiplier (the number the gate of the day charges); away = the AI
  rule (home capacity × `GATE.FILL_RATE`); neutral venue = `known: false`. The preview shows the same number.
- `MatchScreen` passes `stadium = { fill: attendance / capacity (or 0.65), homeTeam, neutral, seed: fixture.id }`
  — `homeTeam` is the engine team of the fixture's home side (A when the human is at home or on a neutral venue).
  With #98 the home side is drawn on the left, so the home fans fill most of the stand and the away block sits
  in the right end stand. `officials` on, `coaches` per team (face `managerFaceUrl` in the kit colours; no record
  = a disc in the colour). The `key` of the pitch only changes with the size (and the stadium appearing once).
- Changing the mentality plays the human manager's gesture (`coachCue`: attack / defend / balanced, a new `seq`
  each time); a goal makes the scoring team's manager celebrate. The AI never changes mentality.
- `/test`: chips Stadium, Officials, the crowd (0/25/50/Default 65/75/100%) and Neutral; off by default.

# Referee of the match (Etapa 38b, 5.7)

`POST /api/match-setup` returns `referee` (the appointment the day advance will use, `.claude/rules/game/referees.md`).
`MatchScreen` puts `{ id, name, country, strictness }` on `GameState.referee` (fouls and cards scale with the rigor),
shows him in the "Resumo" panel and draws the referee and the assistants with their faces. The day advance logs the
same referee (`MatchEvent.referee`, never taken from the client's recording).

# Match screen layout (#148, #149, 5.9)

- Under the scoreboard: the stadium of the home side (`venue.name`) and the crowd of `match-setup` (`crowd.attendance`,
  only when known); a neutral venue shows "Campo neutro".
- Team list beside the pitch (`TeamPanel`, 288 px): columns position, name, rating, fitness (number in the band colour),
  goals and assists (empty instead of 0, `countCell`); a booked player's row is tinted yellow / red (`cardRowClass`)
  with the card marks next to the name; players who left show an icon (sent off, injured, subbed off) in the fitness
  column.
- "Resumo" events: a button opens them in a floating window (`MatchFeedWindow`, portal, dragged by its header, Escape or
  the button closes); open state and position per viewer in `localStorage` (`fm.match.feedWindow`, `feedWindow.ts`,
  clamped to the viewport). While open the panel keeps one line and the heat map gets the room.
- Heat map: two `SegmentedTabs` (my team / opponent; last 10' / whole match), each with its two options side by side.

# Luz da partida (6.9)

`POST /api/match-setup` devolve `conditions` (`kickoff`, `weather`, `sunset`) e `sunSide`; o `MatchScreen` os passa ao `PixiPitch` como `lighting`. Só desenho. Ver `.claude/rules/graphics-engine.md` → "Luz e sombra".

# Live match between two managers (multiplayer part 7, 7.6)

A live match against another seat (`/match?h2h=1`) is run by the server, not the browser: one Bun Worker per match
(`src/backend/h2h/h2hWorker.ts` → `createH2HMatch`) steps `advanceSim` every 50 ms at a fixed 1× (the same phase
machine, clock and presentation countdowns as above; no speed buttons) from the same `buildLiveMatchState` the solo
match uses. `MatchScreen` takes `mySide` from the room (`A` = home, `B` = away): the team list, the substitution and
tactics panels, the mentality and the manual injury subs act on that side and are sent as `h2h_cmd`; the pitch is
still drawn home on the left (turned when he is away). The `h2h_event`s are re-emitted on the local `gameBus`, so the
summary, notices, heat map and stats work unchanged. Each manager has 3 pauses of up to 30 s; only who paused resumes
early. A manager without a socket is replaced by the assistant (`autoSubs`) until he is back. At full time both go to
`/match-result?pending=1`. See `.claude/rules/game/multiplayer.md` → "Parte 7".

# Live match step (7.6)

The live match (`PixiPitch` → `advanceSim`) and the H2H worker run `tickState` in whole steps of `SIM_STEP` = 0.2 real
seconds, the same step as `simulateMatch` (`DECISION_REF_DT`); the drawing interpolates between the last two steps
(`renderInterp.ts`). Until 7.5 the live step was 1/60 s, and the engine's logic, calibrated sampled every 0.2 s,
behaved differently: ~13% more goals and ~15% more shots than the simulated match with the same teams. Main
mechanism: the holder re-decided 12 times as often and picked the dribble against the front defender before he reached
tackle range (the dribble target is left out of the tackle check), so front tackles halved and the remaining ones came
from behind with almost no chance. Tick-counted timers (`COMMIT_TICKS`, `justReceivedTicks`, the through-ball cache)
also count time now (`dt / DECISION_REF_DT`), identical at 0.2 s. Measured with `scripts/step-goals.ts`,
`scripts/step-diag.ts` (every event and stat by step) and `scripts/step-duels.ts` (tackles and dribbles by angle).

# Kit clash (8.1.20)

`resolveMatchKits` (`src/Domain/matchday/matchKits.ts`): the home side keeps its first colour; when the away shirt is
closer than `KIT_CLASH_DISTANCE` (250, redmean distance) the away side wears the first of its other club colours that
does not clash, else the change kit (`CHANGE_KITS`) farthest from the home shirt. `resolveMatchTeamKitColors(A, B, home)`
(`matchTeamColors.ts`) wraps it for the preview, the result and the live match; the live match passes the home engine
team (`isAwayView`), so the user's club changes kit when he is the away side. The watch broadcast reuses these colours.

# Formation change preview (8.2.20)

Tester report. The Formation tab of the live panel no longer applies a formation on click: the chip shows it on a mini pitch (`Components/FormationPreview.tsx`) with the current XI, each player in his slot with the role he would take (`formationPreview`, the same slot rule as `changeFormation`; out-of-position players in amber, counted below), and "Usar <formação>" applies it.

# Formation change reorganises the team (8.2.21)

Tester report. `changeFormation` no longer keeps each player in his slot number: `reorganizedSlots` (`Domain/formation/reorganize.ts`, Hungarian assignment over aptitudes, then the distance from where he plays) puts each one in the slot that suits him, the keeper in goal, and leaves an injury vacancy empty. Engine stats are rebuilt with the out-of-position factor, as on a position swap. A man-marker keeps his target. Reads only what the wire state carries, so the preview is right in a two-manager match too.

# A man down: moving a starter to the empty slot (8.2.28)

Tester report. `moveToEmptySlot` (`gameState.ts`): an outfield starter takes a slot nobody holds (a sent-off player's, or an injury's, whose vacancy moves to the slot he left), with the same rebuild as a position swap and no substitution used. The substitutions mini pitch (`SubsPitchView`) draws every empty slot; a starter goes there by tap or drag. Between two managers it is the `move` command; in `/test` the `moveToSlot` command.

# Match inside the frame (8.8)

The live match page is served at `/match-live`; `/match`, `/match-preview` and `/match-result` are routes of the game
frame (`frontend.md` → Pages). The frame opens the match in an iframe (`MatchFrame.tsx`, `allow="autoplay; fullscreen"`)
without the bars; the match page's `navigate` goes to the frame (result, dashboard), and removing the iframe (back
button) fires `pagehide`, which writes the resume snapshot. With "Partida dentro do jogo" off (`fm.match.inFrame`) the
frame sends the browser to `/match-live`, as before.

## Formações do técnico na partida (8.9.37)

Report de tester. A aba Formação do painel ao vivo lista "Minhas formações": a formação livre salva (`user:free`) e a de cada escalação salva (`user:A|B|C`, `userFormationsOf`, `src/GameInterface/userFormations.ts`). Só a formação muda (a reorganização de sempre); desde a 12.9 também no jogo entre técnicos: a formação livre vai no comando `formation` com as vagas (`custom`, id `user:free` ou `user:A`–`F`, `h2hFormationCommand`), e o servidor confere com `parseCustomFormation`, a mesma regra da tela de Formação; uma escalação salva numa formação pronta vai pelo id dela. Os atalhos de tática embaixo do campo também trocam para a formação livre. As bolas paradas dessas formações são geradas das vagas.

# Live match polish (10.1)

User request after a measured audit (60 FPS at 1x and 4x, no long task). The feed also lists shots saved and off target (`shotSaved`, `shotWide`, from `shotResolved`); the summary and the HUD count passes of every kind (short + through + cross + long ball completed); `MatchHud` keeps the last player dimmed after the linger instead of an empty band; `SegmentedTabs` labels never wrap (`fill` + `compact` uses `px-2`).

# The whistle waits for an attack (10.7)

Tester report (periods ended with a player through on goal). `attackHoldsPeriod` (`gameState.ts`, next to
`restartHoldsPeriod`): a period does not end while the ball is with the attacking side (held, passed, or loose from its
own pass) within `ATTACK_HOLD_DIST` (30) yards of the goal line that side attacks, for at most `ATTACK_HOLD_MAX` (45)
game-seconds past the period's end (~3.5 real s). It stops holding as soon as the ball is lost, leaves the zone or a
restart is given (restarts keep their own rule). Both teams, every live period. Test: `AttackHold.engine.test.ts`.

# Side rails tried and removed (10.9 to 10.9.3)

10.9 moved the team list and the summary of the live match to floating rails over a bigger, cropped pitch. The user
rejected the result in the real game: the cropped stadium (10.9.1), then the rails themselves (10.9.3). The match
screen is back to the layout of 10.8: team list on the left, summary on the right, the 124:80 canvas between them.
Lesson: a change to the match layout goes to the user as a real render of the dev build before it is published; a
painted mock is not enough.

# Tactic shortcuts under the pitch (11.0)

Tester reports. The band under the pitch no longer shows the player on the ball (unreadable at 4x): `MatchTacticsBar`
lists the manager's three saved line-ups (A, B, C, by their names) as one-click tactic changes, and a button that opens
or closes the heat map (`PossessionHeatmap` `open` / `onToggle`, the same `fm.match.heatmapOpen`). The band keeps its
92 px, so the pitch does not move. Using a shortcut (`handleTacticShortcut`, `MatchScreen`): the line-up's formation
(`changeFormation`, reorganised as always), its eleven slot instructions (the others cleared, `shortcutInstructions`),
and its style and axes when it has them (`setMyLiveTactics`); the players on the pitch stay and nothing is saved. One
change every `TACTIC_SHORTCUTS.COOLDOWN_MIN` (10) game minutes in the same period, a new period frees it
(`shortcutReadyMinute`, `src/Domain/match/tacticShortcuts.ts`, tested); the band shows the minute of the next change. A
change made by hand in the substitutions panel is never limited and clears the "in use" mark. Manager sent off or
suspended: no shortcut. Between two managers the formation goes only when it is a ready-made one, the wait is kept by the
browser (the server does not enforce it). `MatchHud.tsx` was removed; `hudAttributes` stays for the player tooltip.

The same change fixed the manager's own formations in the solo match ("Minhas formações", 8.9.37): they were loaded
only in the two-manager branch, where they are not offered, so the list was always empty.

The shortcut also puts each starter in his saved slot (12.8.2, user report: line-ups A and B, both 4-2-3-1 with the full-backs swapped, changed nothing on the pitch). `savedSlotMoves` (`tacticShortcuts.ts`, tested) plans swaps and moves for the players on the pitch who are in the saved XI, never a keeper, never a substitution; solo they run through `swapPlayerPositions` / `moveToEmptySlot` after the formation change, between two managers they go as `swap` / `move` commands when the shape stays the same (another shape is reorganised by the server).

# Substitutions panel layout (12.8.2)

User report, option A of the mock (`data_process/assets/subs_panel_mock.py`). Every tab of the panel puts the mini pitch on the left and its controls on the right (`PanelColumns`, `SubstitutionPanel.tsx`; stacked below `md`): Player swap keeps its pitch with the bench beside it, Formation shows the preview (`FormationPreview`, height `PANEL_PITCH_HEIGHT`) with "my formations" and the ready ones in a grid of 6, Tactics shows the current XI beside the style and axes, Instructions picks the player by clicking him on the pitch (`FormationPreview` `onPick` / `selectedSlot`) instead of the chip grid. `/test` now also opens the Formation and Instructions tabs (test commands `changeFormation`, `setInstruction`).

# Substitutions screen redone (12.12)

Tester report, approved by the user from real screenshots. `SubstitutionPanel` is a wide `Modal`; every tab is `PanelColumns` (`Components/SubsPanelLayout.tsx`): the upright mini pitch on the left (`PANEL_PITCH_HEIGHT`), the tab's controls on the right, the main button at the bottom. Out of position on the formation preview uses the aptitude (needs training or worse), like the player-change tab.

# Clock and time constants (engine rebuild stage 2)

The engine plays the 90 minutes in real physics: `GameState.clockScale` (game-seconds per physical second) is absent
= 1, so a match is ~93 game minutes of 0.2 s ticks (~28 000 ticks). `LEGACY_CLOCK_SCALE` (18) is the compressed
clock of before (45 game minutes in 150 s of physics); `withClockScale(state, scale)` sets it on a fresh state. The
`FULL_DURATION` switch is gone. Who uses which clock:

| Path | Clock |
|---|---|
| `simulateMatch` (day advance, worker pool, `/lab`, scripts, tests) | 1 (`options.clockScale` only for comparison runs) |
| `/test` | 1; chip **Clock ×18** for comparison; chip **90' match** (mode A: periods end, speeds up to 32×) |
| Solo live match (`MatchScreen`, stage 19) | 1; mode A runs the pitch at speed × 13, mode B plays only the highlights (`game-engine/live-modes.md`) |
| Broadcast, match between two managers (`buildLiveMatchState` default, stage 22) | 1; the H2H worker runs mode A at speed × 13 or mode B (`live-modes.md`) |

Presentation pauses (`presentationCountdown` of the kick-off show, half time, the extra-time break, the shootout,
and a VAR check) are real seconds: `PixiPitch` feeds them the real elapsed time, never × the match speed.
`simulateMatch` skips them.

Every constant that counts time, by what it means in football (game-s = match clock, phys-s = physical step):

| Constant | Before (compressed) | Now | Why |
|---|---|---|---|
| Restart dead time: free kick / corner / box FK / direct FK / penalty | 0.4 / 1.2 / 1.0 / 1.5 / 2.0 phys-s (= 7.2 / 21.6 / 18 / 27 / 36 game-s) | the same game-s (`FOUL_CONFIG.*_COUNTDOWN`, `SET_PIECE_CONFIG.*_COUNTDOWN`); freeze = game-s / clockScale (`restartFreeze`) | a restart takes the game time it already took; FM27: goal kick ~19 s, offside ~24 s of dead ball |
| Kick-off, goal kick, throw-in, corner out of play, offside FK | 2 / 1 / 1.5 / 2 / 2 phys-s | 36 / 18 / 27 / 36 / 36 game-s (`RESTART_DEAD_S`) | same rule |
| Set-piece phase (`SET_PIECE_PHASE_SECONDS`) | 45 game-s (~2.5 s of play) | 10 game-s | the delivery and the second ball; still closes when the other side has the ball |
| Whistle waits for an attack (`ATTACK_HOLD_MAX`) | 45 game-s (~2.5 s of play) | 10 game-s | an attack in the last 30 yards ends within ~10 s |
| Whistle waits for a restart (`RESTART_HOLD_MAX`) | 60 game-s | 60 game-s | holds a penalty's 36 s plus the kick |
| Team intent re-evaluation (`INTENT_REEVAL_INTERVAL`) | 3 game-s (every tick) | 3 game-s (15 ticks) | 3 s of play, as written |
| VAR: goal after a missed offside (`GOAL_CHAIN_SECONDS`) | 15 game-s (~4 ticks) | 15 game-s | the attacking phase of the goal |
| VAR check (`REVIEW_SECONDS`), complaint window | 3 / 6 real s | same | presentation; no game time passes |
| AI substitution check (`AI_SUB_CHECK_INTERVAL`), stoppage time, injury risk per minute, energy per second (`consumeEnergy`), form window (`formWindow`) | game-s / game-min | same | already the match clock |
| Possession push-up / pressing patience (`POSSESSION_PUSH_UP`, `POSSESSION_PATIENCE`), `possessionTime` | phys-s | same | seconds of possession |
| Tackle cooldown, duel recovery, `COMMIT_TICKS`, holder action timing, through-ball cache, loose-ball watchdog, kinematics | phys-s / ticks of 0.2 s | same | physical durations |
| Contact injuries, cards per foul, VAR per call, half-time recovery | per event | same | per event: the count follows the events (measured, not calibrated) |

## Cost per tick

`bun scripts/engine-cost.ts [matches] [league] [--seed 9000] [--clock 1] [--out f] [--check f]`: seeded matches, ms
and CPU ms per tick, and a fingerprint of each match (score, team stats, ratings, final positions); `--check` fails
on any difference with a previous `--out`. The optimisations of stage 2 left every fingerprint identical (12 matches
on the legacy clock, 3 on the full clock):

- through-ball cells: chasers precomputed once per enumeration, ETA skipped when the cell is beyond the best ETA even at
  top speed, the goal-threat score of every cell in a table, the lane risk with squared distances first;
- off-ball cells: the synthetic receiver, the holder's pressure and pass config, the block shift and the slot built
  once per evaluation (`passCfgFor`, `scorePassToReceiverBreakdown(..., passCfg)`);
- mark assignment: the defender × opponent cost matrix computed once for the greedy pass and the swap-improve;
- crowd grid: rows copied from a zero row.

## Atalhos de tática D, E e F (12.61)

Os atalhos embaixo do campo listam A, B, C e D, mais E e F quando liberadas com pontos de conquista (`match-setup` → `presetSlots`). Ver `.claude/rules/tatics.md`.
