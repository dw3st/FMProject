---
description: Rules for the GraficsEngine module — Pixi.js rendering layer.
globs: "src/GraficsEngine/**"
alwaysApply: false
---

## Responsibilities
- Renders `GameState` to the canvas — reads game state, never owns it
- Converts game-space yards → canvas pixels with `toPixel(x, y)` (built from `buildMetrics`)
- Idle/visual motion is pixel-space only and does not affect `GameState`
- Pitch effects listen to gameBus events (shotResolved, goalScored, foul, card, offsideCalled) inside PixiPitch and are skipped while the tab is hidden; spec docs/superpowers/specs/2026-10-06-match-pitch-visual-design.md

## Pixi conventions
- Use Pixi v8 (`Application`, `Graphics`, `Container` from `pixi.js`)
- Init is async: `await app.init({...})`
- Always destroy the app and remove canvas on React cleanup
- Add player graphics to a `Container` (`world`), not directly to `app.stage`

## Coordinate conversion
- `buildMetrics(canvasW, canvasH)` (`PixiPitch.tsx`) sizes the pitch to the canvas the component gets
- `scale = Math.min(canvasW / (115 + 2 × net depth), canvasH / 74)` — uniform pixels-per-yard; `toPixel` adds the margins

## Files
- `PixiPitch.tsx` — React component wrapping the Pixi canvas
- `simClock.ts` + `pump.ts` — keep the match ticking while the tab is hidden (Worker pulse, shared real-time pump)
- `matchStateSync.ts` — stops a React state echo from rewinding the pitch's simulation
- `playerFaces.ts` — face SVGs rasterised once into circular sprites
- `pitchStyle.ts` — every visual constant of the live pitch (stripes, shadows, stamina bar, ball, effects)
- `markerInfo.ts` — stamina bar colour/fill, booked players (card badge)
- `ballHeight.ts` — illustrative ball height for high balls and shots (raised ball + ground shadow)
- `pitchEffects.ts` — pure effect queue (shot, goal, foul, card, offside) and ball trail, on a real-time clock frozen while paused
- `effectsRender.ts` — Pixi drawing of the effects and the trail
- `renderInterp.ts` — drawing between sim steps: players and ball are drawn at `lerp(prev, cur, carry / step)`; the engine never sees these positions. The step is `SIM_STEP` = 0.2 real s (7.6, the same step as `simulateMatch`), so the drawing at 60 FPS always runs one step behind the engine. A jump bigger than `TELEPORT_YDS` (4, players; they move at most ~1.5 yd per step) or `BALL_TELEPORT_YDS` (30, ball; passes ~9 yd, shots up to ~27 yd per step) is drawn at once
- `ballSpin.ts` — pure seam-spin angle of the ball (distance rolled / radius; none paused or on a jump)
- `GameInterface/uiStateThrottle.ts` — throttles React state echoes of the match so a fast simulation does not re-render every step
- `pitchMirror.ts` — `mirrorX` / `mirrorY`: the live match draws the pitch turned 180° (x and y; a reflection on x alone would draw every left winger on his team's right, #142) when the user (engine team A) plays away (#98, `PixiPitch` `mirror` prop), so the home side attacks the way it is listed. Drawing only: `toPixel` and the click inverse go through it; nothing derived from yards may assume "x = 0 is drawn on the left" (the goal-net bulge reads the drawn side). The `GameState` never changes
- `setPieceTransition.ts` — a restart that repositions the teams (corner, free kick, throw-in, goal kick, offside free kick, penalty; never a kickoff) is drawn as an eased walk from the last drawn positions to the layout instead of a jump (`TELEPORT_YDS`): `min(0.8 s, 80% of the real time left on the countdown)` (skipped under 0.12 s), so it always ends before the kick; clock frozen while paused, none with the tab hidden, cut by a /test state swap. Drawing only (debug overlays still read the engine positions); the engine, `CORNER_COUNTDOWN` and the layouts are unchanged
- `pitchMetrics.ts` — pitch geometry in px (`buildMetrics(w, h, { stadium })`); with the stadium the pitch is drawn ×0.85 (`STADIUM.PITCH_SHRINK`, 0.9 until 7.8.17, 0.78 in 7.8.18) and `stand` describes the band (`outer` = canvas, `inner` = pitch + run-off)
- `crowd.ts` / `stadiumRender.ts` — stand seat grid and the filled seats (pure; fill = attendance / capacity, home fans on the drawn home side, away block ~12% in the opposite end, neutral venue split at the halfway line); the stand and every fan are drawn ONCE into a `Graphics`, baked with `renderer.generateTexture` into a single `Sprite` under the stripes, re-baked only when fill / home team / venue / mirror change. A home goal pulses its alpha (1 → 0.85 → 1, 0.6 s). A stand under works (#137, `PitchStadium.works`, club `StandId`s from `match-setup` → `crowd.works`) has no fans and is drawn as a building site (`worksPieces`: bare base, scaffolding, hazard tape on the pitch side); club stands map to drawn sides by `standSideOf` (north = the engine x = 0 end, south the other, west = bottom touchline, east = top; the mirror swaps the ends). The fill is spread over the open stands; an away end under works sends the away block to the top stand. `/test`: chip Works (north)
- `officials.ts` / `coaches.ts` / `touchlineRender.ts` — referee (diagonal behind the play, ≥ 6 yd from the ball, smoothed, snaps past 30 yd; after a card its target is locked on the last foul spot for 1.5 s and the card shows over his head), assistants (level with the offside line of their half, flag raised on `offsideCalled`) and both managers (technical areas at 40% / 60% of the drawn pitch, below the bottom touchline; face from the server via `loadFaceCanvas`; drawn as a head only since 7.5.1, so the `coachCue` and goal gestures show nothing). Engine yards in, drawn through `toPixel` (mirror included). Props `officials`, `coaches`, `coachCue`, `stadium` of `PixiPitch` (read at mount: switching the stadium / officials on or off remounts — put it in the `key`)
- `playerAnims.ts` — long shot (≥ 20 yd), header and save animations: an offset / lift / scale / rotation on top of the interpolated marker, on the effects clock; nothing queued with the tab hidden
- Draw meter (`/test`, `perfRef`): FPS and average frame-callback ms every 30 frames. Measured for the stadium + officials (Etapa 38): their per-frame logic costs ~6 µs (headless bench, 3600 frames of `11v11-classic`) and the crowd data for a bake ~8 ms once (4–5k fans); the crowd is one sprite, so no per-frame draw cost. The in-browser FPS before/after could not be read on the dev machine (the automated Chrome tab reports `document.hidden`, so the ticker never runs) — pending a manual read in `/test` (Stadium + Officials, crowd 100%)

## Officials' faces (Etapa 38b, 5.7)

`officials` also takes `{ refereeFace?, assistantFaces? }` (server URLs, `refereeFaceUrl`): `makeOfficial` has a "head"
container where the face sprite (rasterised once by `loadFaceCanvas`, like the managers) goes over the kit disc; `true`
keeps the plain disc. Read at mount (the match screen puts the appointment in the pitch `key`). See
`.claude/rules/game/referees.md`.

## Visual 2 (#129, 5.9)

Prop `extras` of `PixiPitch` (read every frame; the live match passes it on, `/test` has the chip **Extras**), drawing
only, nothing in the `GameState`. Pure logic in `matchExtras.ts` (+ test):

- **Stretcher:** on `injury`, a stretcher with two medics comes from the nearest touchline to where the player was
  drawn, waits, and leaves carrying the player (`STRETCHER` 1.4 / 0.9 / 1.6 s, effects clock). Since 8.2.12 (mock option B, `STRETCHER_LOOK`) a light canvas between two dark poles with the art's `player-injured` figure in his kit; with discs or without the art, a small disc inside the canvas.
- **Managers** pace their technical area (`coachWalkOffset`, ±`COACH_WALK_FRAC` of the pitch length); **benches**
  (`benchRect`, outer side of each area) with one disc per substitute, redrawn only when a bench changes size (with
  Officials on).
- **Net:** the goal effect draws a mesh pushed out of the goal, wobbling and settling (`netShake`, `EffectCtx.netShake`);
  without extras, the single bulging line as before.
- **Crowd:** the stand is now a plain `Graphics` (`drawStandBase` + `drawStandEdges`) and each side's fans one baked
  sprite of their own box (`drawFans`, `fansBounds`): the home fans pulse on a home goal, the scoring side's fans jump
  (`crowdJumpPx`, three hops over `CROWD_JUMP_S`). Texture area about the same as the single crowd texture before.
- **Celebration:** scorer and assister get the `celebrate` player animation (two hops and a full turn, 1.4 s).
- Cost: the per-frame logic is ~2 µs (headless micro-bench, 3600 frames); the in-browser FPS was not read (no browser
  available on the dev machine at the time).

## Enfeites do estádio (Etapa 40, 6.0)

`PitchStadium.decor` (faixa, bandeirão, mosaico; `stadiumDecor.ts` → `drawDecor`): desenhados na arquibancada de trás do gol
da casa, na cor do clube, dentro da torcida assada (nenhum custo por quadro); nunca em campo neutro nem numa arquibancada em
obra. Vêm do `match-setup` (`crowd.decor`) só nos jogos em casa do clube do jogador. Ver `.claude/rules/game/achievements.md`.

## Superfície do gramado (6.8)

`pitchSurface.ts`: faixas por condição (≥ 70 nítido, 70–40 desbotado, 40–15 gasto, < 15 terra e lama), formas em jardas, sintética nunca remenda; linhas tracejadas num gramado podre. Prop `pitch` do `PixiPitch` (tipo, corte, condição): desenhada uma vez em Graphics estático e refeita só quando o gramado muda. `PitchSurfaceSvg` desenha o mesmo na prévia e no Clube. Ver `.claude/rules/game/facilities.md`.

## Luz e sombra (6.9)

Desde a 7.2 o clima também afeta a partida, ver `.claude/rules/game/weather.md`.

Spec `docs/superpowers/specs/2026-10-16-match-lighting-design.md`. Só desenho: nada entra no `GameState`, no motor, no quickSim nem no `/lab`.

- `src/Domain/matchday/matchConditions.ts`: `MatchConditions.sunset` ("HH:MM", o `SUNSET` da estação e do clima; nenhum sorteio novo). `src/Domain/matchday/stadiumSun.ts`: `stadiumSunSide(id)` → `{ side: "top"|"bottom", lean −1..1 }` pelo id do clube (campo neutro: id do jogo).
- `matchLighting.ts`: `matchClockMinutes(state, kickoff)` = saída de bola + tempo jogado + 15 min de intervalo + acréscimos (prorrogação com intervalo de 5 min); `matchLighting({ clock, sunset, weather, sun })` devolve véus quente / cinza / escuro, refletores 0..1, vinheta, sombra da arquibancada (profundidade de 8% a 50% da largura do campo nos 90 min antes do pôr do sol) e sombras dos jogadores (uma sombra de sol para longe do sol, 3,4 raios do marcador na hora dourada; 4 sombras fracas de refletor em X à noite). Faixas relativas ao pôr do sol: dourada a partir de −90 min, crepúsculo −30..+30 (o sol some, os refletores acendem), noite depois de +30. Clima: nublado / chuva / neve tiram as sombras de sol (parcialmente nublado / frio mantêm metade) e somam um véu cinza. Constantes `LIGHTING` em `pitchStyle.ts`.
- `weatherParticles.ts`: chuva 150 gotas, neve 100 flocos, em frações do canvas, no relógio de efeitos (parado na pausa; nada desenhado com a aba escondida); `wind_rain` (mais inclinada) só pelo `/test`.
- Prop `lighting` (`PitchLighting`) do `PixiPitch`: camada de luz acima do gramado, linhas e arquibancada e abaixo dos jogadores, refeita só quando o relógio da partida anda um minuto ou as entradas / o espelho mudam; sombra de luz por marcador (`lightShadow`) refeita só quando a especificação da sombra muda, espelhada com o campo; partículas num traço / preenchimento só, acima dos jogadores. Sem a prop nada muda.
- `POST /api/match-setup` devolve `conditions: { kickoff, weather, sunset } | null` e `sunSide`; o jogo de seleção não tem luz. O `MatchScreen` passa `lighting` (semente = id do jogo).
- `/test`: Hora (Off · 13:30 · 17:30 · 20:45 · Por jogo = saída 17:30, pôr do sol 18:30) e Clima (sunny · cloudy · rain · wind_rain · snow).
- FPS: não medido. A aba automatizada do Chrome limita os quadros (~1,3/s), então o medidor do `/test` não vale lá; a leitura manual numa janela normal está pendente (meta: queda ≤ 5 FPS com Hora 20:45 + chuva contra Hora Off).
- Limitações: a orientação do estádio é desenhada, não real; a luz não afeta a simulação; sem sombra de jogador nas arquibancadas, sem reflexo em poças.

## Sombras dos jogadores (6.9.2)

`playerShadow.ts` (`shadowPolygons`, puro, com teste): com a luz ligada, cada jogador tem uma sombra de contato suave
(elipse deslocada para baixo e para o lado) e a sombra projetada do sol (afinando dos pés até a ponta, clareando ao
longo do comprimento; desde a 6.9.3 colada ao corpo: 1,35 raio de dia, 1,65 no fim da tarde, sempre um pouco de lado) ou, à noite, 4 sombras curtas
dos refletores. "Suave" = a mesma forma desenhada 4 vezes, cada uma maior e mais fraca (sem filtro), em verde-escuro
(`LIGHTING.SHADOW_COLOR`). A sombra dura antiga (`MARKER_SHADOW`) só aparece sem luz. Constantes em `LIGHTING`.

## Sombra do estádio (7.0)

Como no FM (reports de tester com imagens): cada estádio tem um id único (`stadiumIdOf`, `src/Domain/matchday/stadiumSun.ts`:
`std_<nome>_<cidade>` do `venue`; clubes que dividem o estádio dividem a sombra; sem estádio `std_club_<id>`; campo
neutro `std_neutral_<jogo>`) e um perfil sorteado desse id (`stadiumSun`; não é a orientação real): lado do sol,
inclinação, altura da arquibancada (0,75–1,25), contorno da cobertura em degraus (`sideSteps`), recorte nos cantos
(`cut`: no lado da inclinação, nos dois ou nenhum), sombra da arquibancada do fundo em L (`endShadow`, `endDepth`,
`endSteps`) e **coberto** (6%: sem sol, sem chuva/neve, luzes sempre acesas, metade da escuridão da noite).

`stadiumShadow.ts` (`stadiumShadeGrid`, puro, com teste): uma grade de 1 jarda (0 = sol, 1 = sombra) com bordas em
`smoothstep` de `SOFT` jardas; a lateral cobre 30% → 70% da largura até o pôr do sol (× altura, até 85%), a do fundo
`END_DAY` → 100% do alcance. `PixiPitch` escreve a grade num canvas (sombra azul-esverdeada translúcida; o lado ao sol
amarelado, `LIT`), estica como sprite sobre o campo (filtro linear suaviza mais; espelho incluído) e redesenha a cada
10 segundos de jogo com a camada de luz (a sombra cresce sem saltos). `/test`: chips Stadium (cut lean · both · none ·
covered).

## Estádios reais (7.1)

Nas 10 ligas principais (`LEAGUES` de `scripts/faces/wikidata.ts`) o estádio é real: `bun scripts/fetchStadiums.ts
[--leagues a,b] [--refresh]` busca no **Wikidata** (CC0) o estádio de cada clube (P115 sem fim; rank preferido, depois
o início mais recente; coordenadas, capacidade, teto retrátil/fechado pelos rótulos de P31/P527) e no
**OpenStreetMap** (Overpass, servidor principal e espelhos; ODbL, crédito "© colaboradores do OpenStreetMap" no rodapé
da landing) o campo (`leisure=pitch`: orientação pelo retângulo de menor área) e o contorno do estádio
(`leisure=stadium`): a altura de cada arquibancada = 0,5 × a distância do lado do campo até o contorno (nenhuma abaixo
de 8 m), limitada a 1,35 × a altura pela capacidade (8 m + 1 m por 2 500 lugares, até 40; um contorno que pega
esplanada ou estacionamento); lado que o raio não alcança (contorno incompleto), contorno colado ao campo ou estádio
sem contorno: a altura pela capacidade (`standHeight`, `heightFromCapacity`). Campo de futebol a partir de 4 800 m²;
sem campo no mapa (campo de futebol americano), um de 105 × 68 m no centro do contorno, na direção dele. Geometria pura em `scripts/stadiums/geometry.ts` (+ teste).
Respostas em `data_process/stadiums/cache/` (gitignored); só os números derivados vão para
`src/example_data/stadiums.json` (`squadId → RealStadium`: id `std_<item>`, coordenadas, eixo, alturas, teto, fuso).
Correções à mão em `data_process/curated/stadiumCorrections.json` (`venue`: o item certo quando o Wikidata não tem a
mudança de estádio ou o clube não tem item; `lat`/`lon`: o ponto do Wikidata longe do estádio; `roof`; `skip`). 7.1.1:
os 212 clubes das 10 ligas com estádio real (Brentford, Alverca, Casa Pia e Barracas Central pelo `venue`, Arouca pelas
coordenadas) e 5 tetos retráteis à mão (Bernabéu, Johan Cruijff ArenA, Veltins-Arena, Mercedes-Benz Stadium, BC Place). Copiar para `src/Data` como o resto do mundo.

- `src/backend/stadiumData.ts` (`matchSun`): o `match-setup` usa o estádio real do mandante (nunca em campo neutro),
  com o pôr do sol real da data (`conditions.sunset`) e a data (`conditions.date`); teto retrátil fecha com chuva, neve
  ou frio. Clube sem dado: o perfil sorteado de antes.
- `src/Domain/matchday/solar.ts` (+ teste): posição do sol (NOAA), pôr do sol, fuso pelo país (padrão + horário de
  verão UE/EUA; EUA/Canadá pela longitude).
- `realSunGeometry` (`matchLighting.ts`): a cada redesenho, azimute e elevação do sol → direção da sombra no campo do
  jogo (+x = eixo do campo, +y = eixo + 90°), lado e inclinação, profundidade de cada arquibancada = altura ÷
  tg(elevação) − `REAL.SETBACK` (6 m), até `MAX_REACH` × a altura; o sol some abaixo de `FADE_ELEVATION` (3°). A sombra
  dos jogadores aponta na direção real. Contorno da cobertura e cantos continuam ilustrativos (do id).
- `/test`: chips Stadium "Old Trafford, Dec 15 / Jun 21" (sol calculado, pôr do sol real) com a Hora.

### Horários e sombra dos jogadores (7.1.2)

- `matchConditions` sorteia o horário pelos horários típicos do país do mandante (`kickoffSlots`: sábado, domingo e
  meio de semana para Inglaterra, Espanha, Itália, Alemanha, França, Portugal, Holanda, Brasil, Argentina e EUA, com
  peso pela frequência; sexta e segunda usam os de meio de semana), noites continentais pela competição (UCL/UEL
  18:45 / 21:00, uma hora antes na Inglaterra e em Portugal; Libertadores/Sul-Americana 19:00 / 21:30); os demais
  países com os horários genéricos de antes. Um sorteio só, então o clima de cada jogo não mudou.
- Estádio real: a sombra de sol dos jogadores cresce de `SUN_SHADOW.LEN` (sol a `REAL.LOW_FROM` = 35° ou mais) até
  `LEN_LOW` (1,9 raio, sol a `REAL.LOW_TO` = 8° ou menos).

### Sombra redonda dos jogadores (7.1.3)

A pedido do usuário a sombra de sol (e a dos refletores) deixou de ser uma faixa afinando: é um oval suave logo
embaixo do jogador (`castPolygons`, `playerShadow.ts`), com o centro a `SUN_SHADOW.LEN` raio do centro do marcador na
direção oposta à luz, raios `WIDTH` ao longo e `TIP` através; com o sol baixo vai até `LEN_LOW` / `WIDTH_LOW` (0,55 /
1,25). À noite, 4 ovais fracos dos refletores. A sombra de contato some aos poucos quando há sol ou refletor
(já fica tudo embaixo).

### Vinheta e brilho dos refletores (7.1.4)

Report de tester (todas as partidas noturnas com "arcos" claros nos cantos): o brilho era 5 círculos sobrepostos e a
vinheta 6 faixas, que viravam degraus visíveis numa tela grande. Agora são degradês radiais assados uma vez em texturas
de canvas 256 × 256 (`LIGHTING.GRADIENTS`), esticados: a vinheta sobre o canvas inteiro, o brilho como um sprite em cada
canto (raio `GLOW_RADIUS` × o lado maior). `updateLight` só muda a opacidade (`drawGradients`); texturas liberadas na
desmontagem.


## Remote mode (multiplayer part 7, 7.6)

`PixiPitch` prop `remote` (`RemoteFeed`, read at mount): the pitch never calls `advanceSim`; it draws the latest
`GameState` from the server and the positions of the last two `h2h_frame`s blended by the real time since the newest
one (`remoteInterp.ts`: `remotePositions`, `remoteDrawnBall`, `withFramePositions`; step = `H2H.FRAME_MS`, 200 ms, one frame per sim step),
limited to 1, so a late frame freezes on the last one instead of extrapolating. One frame of delay buys a smooth
drawing whatever the network jitter. Drawing only; absent = the pitch runs the match itself, as always.

## Atmosfera do estádio (7.8.1)

`stadiumAtmosphere.ts` (puro, com teste): torres de iluminação nos quatro cantos da arquibancada (`towerSpots`, painel
virado para o centro; acesas quando `flood ≥ LIGHTS_ON`; o brilho dos cantos sai dos painéis; sem torres com teto
fechado), celulares na torcida à noite (`phoneLights`: 3% dos lugares ocupados, o dobro por `GOAL_BOOST_S` num gol do
mandante; redesenhados a cada `REDRAW_S`) e, num jogo grande (`PitchStadium.bigMatch`), sinalizadores com fumaça na
torcida da casa e fogos à noite (`flareSmoke`, `fireworks`, calculados do tempo) na entrada em campo (`matchStart`) e
nos gols do mandante. Jogo grande (`isBigMatch`, `src/Domain/matchday/bigMatch.ts`): continental, copa a partir das
quartas, clássico da mesma cidade; o `match-setup` devolve `crowd.bigMatch` (`matchIsBig`, `matchImportance.ts`).
Torres e celulares numa camada com máscara da arquibancada; a fumaça sob os jogadores; os fogos por cima. Só desenho,
no relógio de efeitos (nada com a aba escondida ou pausado). `/test`: chips Big game e Celebrate (com Stadium).

### Fogos no estilo 16 bits (7.8.9)

`fireworks` (`stadiumAtmosphere.ts`): cada fogo sobe como um bloco com rastro (`RISE_S`), estoura com um clarão
(`FLASH_S`) e abre em dois anéis de faíscas quadradas (`OUTER` 16, `INNER` 8) de cores da `PALETTE` (às vezes a do
clube), que caem (`GRAVITY`) e piscam alternadas a partir de `BLINK_FROM` da vida. `Spark.square` desenha um bloco
(`rect`) no `PixiPitch`.

## Visual da partida refinado (7.8.10)

Mock aprovado em 2026-10-28. Constantes em `MATCH_LOOK` (`pitchStyle.ts`):
- **Linhas:** `drawPitch` com um passe largo e fraco (brilho de cal, `LINE_GLOW_*`) sob a linha fina (`LINE_W`); marca do
  centro; gols com malha, fundo da rede, sombra da trave de trás e postes com ponta redonda (`GOAL`); bandeirinhas (`FLAG`).
- **Gramado:** textura de grãos (`TilingSprite` de um ruído 128 px, `GRAIN`) e um degradê radial (centro claro, bordas
  escuras), assados uma vez, sob as linhas.
- **Jogadores:** brilho em meia-lua e borda escura embaixo sobre o rosto (`GLOSS`, `RIM`); cartão inclinado; nome numa
  pílula escura com faixa da cor do time (`PILL`, redesenhada só quando o nome muda); fôlego num arco em volta
  (`STAMINA_ARC`, no lugar da barra); seta de direção pela velocidade desenhada suavizada (`CHEVRON`, some parado ou num
  salto); anel dourado pulsando sob o portador (`HOLDER`).
- **Rastro da bola:** afinando da cauda para a bola (`drawTrail`).
- **Torcida de pessoas** (7.8.12, mock aprovado): cada torcedor é uma pessoa (`crowdFigures.ts`: um atlas em canvas com
  o corpo branco tingido na cor da camisa, braços para baixo e para cima, cachecol nas cores da casa e as cabeças —
  6 tons de pele × 7 cabelos, careca e boné), desenhada numa `ParticleContainer` por lado (2 ou 3 partículas por
  torcedor, posição e textura dinâmicas). `crowdMotion.ts` (com teste): `fanLooks` (aparência, fase por setor de
  `SECTION_CELLS`, velocidade própria, cachecol e bandeirinha só na casa), `fanPose` (balanço suave contínuo, ola a cada
  `WAVE_EVERY_S` com os braços para cima, gol do lado com pulos e braços para cima por `GOAL_S`), bandeirinhas na mão
  balançando (`handFlagAngle`) e bandeirões segurados por um grupo, com o pano subindo junto e ondulando
  (`standBanners`, `bannerOffset`; nunca no fundo visitante, em obra ou em campo neutro). Tudo com `extras`; só desenho, no
  relógio de efeitos.
- **Fôlego só do seu time:** prop `staminaTeams` (ausente = os dois, como no `/test`); a partida ao vivo passa
  `[mySide]`.

## Banco de reservas e bandeiras do clube (7.8.14)

- `benchView.ts` (puro, com teste; desde a 7.8.15 no estilo da torcida: as mesmas figuras do atlas `buildCrowdAtlas`, sprites tingidos no uniforme, num banco sempre abaixo da linha lateral, `benchLayout`): o banco mostra até 9 reservas (`benchShown`: até dois goleiros, depois os outros na
  ordem do elenco) em duas fileiras (`benchRows`) dentro de um banco visto de cima (piso, encosto, paredes, cobertura).
  Cada reserva é uma pessoa (ombros na cor do uniforme, cabeça com cabelo, `benchLook` pelo id) que olha a bola, se
  mexe e às vezes levanta (`benchPose`), e levanta com os braços para cima num gol do time. Goleiros com cores próprias
  (`benchKits`, uma cor por goleiro, nunca perto do uniforme). Redesenhado todo quadro com `extras` e Officials.
- Bandeiras: `PitchStadium.homeColors` (as duas cores do mandante) e `homeCrest` (URL do escudo, `squadLogoUrl`). As
  bandeirinhas e os bandeirões ficam na cor principal com o escudo no meio (`loadCrestCanvas`, sprites na `crestLayer`
  que seguem o pano), uma cor só; cachecóis e bonés nas duas cores.
- Pênalti 2D (7.8.15): a mira corre sozinha pelo gol (`aimAt`, períodos de 2,3 s e 1,7 s, fora de passo com a barra de força de 1,4 s); um clique (ou espaço) chuta com a mira e a força daquele instante.
- Banco (7.8.16, opção A do mock): visto de cima, cabeça e ombros pequenos (unidade ≤ 0,4 do raio do jogador) numa
  fileira, sempre abaixo da faixa do bandeirinha. Com o estádio a faixa de baixo é mais funda
  (`STADIUM.BENCH_RUNOFF_YDS` 4,7: `AR_LANE_YDS` 1,8 para o bandeirinha, o resto para os bancos) e o campo é medido com
  ela (`buildMetrics`: a escala vem de `largura / comprimento` ou `altura / (74 + extra)`), então as arquibancadas
  mantêm a profundidade.
- 7.8.19: campo a 0,85 (opção A do mock), sem os dois anéis da 7.8.18; os bandeirões da torcida saíram (`standBanners`
  removido); ficam as bandeirinhas na mão com o escudo.
- 7.8.20 (reports): túnel dos jogadores no meio da arquibancada de baixo (`standTunnel`, `STADIUM.TUNNEL_FRAC`, sem torcida,
  piso escuro entre paredes claras) e o caminho até a linha lateral (`benchGfx`); fotógrafos atrás dos dois gols
  (`PHOTOGRAPHERS`, mesma unidade do banco, câmera para o campo), flash de vez em quando e uma rajada depois de um chute
  para aquele gol. Padrão dos desenhos novos: vistos de cima, unidade = 0,4 do raio do jogador.

## Campo ao vivo refinado (7.8.21, mock escolhido: Jogadores B, Bola B, Estádio A, faixa de lance sem placar de TV)

- Jogadores: borda nas duas cores do uniforme (`drawMarkerRing`; segunda cor `teamAColor2`/`teamBColor2`, a primeira cor do
  clube diferente do uniforme usado, lida a cada quadro porque chega depois) número próprio de cada jogador numa etiqueta embaixo (desde a 8.1.17: titulares pela vaga no início, reservas 12 em diante; antes era o da vaga e o reserva herdava);
  nome só do portador e de quem recebe o passe (todos no debug).
- Lances (`playGfx`): linha tracejada do passe até quem recebe com um anel nele, arco do chute em voo, anel de impacto
  onde o chute termina.
- Placas de LED (`LED`, `LED_ADS`, `ledAdFor`): no topo e atrás dos gols, painéis com propagandas fictícias sorteadas
  por jogo, ciclo e painel, que viram juntos a cada `SWITCH_S` numa onda; depois de um gol todos piscam o gol
  (`PitchStadium.led.goal`). Só com `extras`.
- Faixa de lance (`MatchEventBanner`, `MatchScreen`): gol (nome, minuto, assistência), cartão e substituição, 4 s,
  embaixo do campo; os cartões saíram do aviso de cima.
- Fotógrafos sorteados por jogo (`photographerSpots`): 8 a 13, atrás dos gols (fora das traves) e junto da linha de cima.
- Bandeirinha de escanteio aponta para dentro; textura e vinheta do gramado mais leves (`GRAIN` 0,045, `EDGE_DARK` 0,1).

## Patrocinadores, bola e fotógrafos (7.8.22)

- `ledAds.ts`: 109 patrocinadores inventados (camisas, lojas, comida, empresas, mídia, futebol), nunca marca real; cor de cada um por índice nos 15 pares. `pitchStyle.ts` reexporta `LED_ADS`.
- A bola com dono é desenhada nos pés do portador (borda do marcador, na direção em que ele anda ou ataca), nunca no centro do rosto (report).
- Fotógrafos só atrás dos dois gols (`photographerSpots`: lados esquerdo e direito), nunca entre o bandeirinha e a torcida (report).

## Caminhos no Pixi (7.8.23)

Depois de `fill()`/`stroke()` o Pixi v8 continua o caminho do último ponto (`_initNextPathLocation`): um `arc()` sem `moveTo` antes começa com uma linha desde esse ponto. O brilho do marcador (elipse e depois o arco da borda) desenhava um risco cinza no rosto de todo jogador (report). Sempre `moveTo` até o início do arco depois de um preenchimento. O rastro da bola só começa fora do marcador de quem chutou.

## Marcador sem brilho (7.8.24)

O brilho branco em meia-lua sobre o rosto saiu (report: "círculo branco dentro da cabeça"); fica só a borda escura embaixo (`MATCH_LOOK.RIM`).

## Gramado pintado (arte nova, fase 1, 8.1.4)

`paintedTurf.ts` (puro, com teste): a partida usa um fundo pintado de `art/backdrops/match/` (o mesmo volume e rota da arte
nova, `src/backend/artAssets.ts`), escolhido pela grama e pelo corte (`paintedTurfId`: sintético; xadrez, diagonal e
anéis; listras em três tons, o tom pelo clube mandante, `pitch.ground`). Só as versões noturnas (as de dia trazem uma
sombra de arquibancada fixa: a luz e a sombra real do jogo continuam por cima) e só a grama (`PAINTED_TURF.FRAME`; a
arquibancada pintada fica de fora): o retângulo do campo pintado (`PITCH`) cai sobre o campo do jogo
(`paintedPlacement`, girado 180° no espelho). As imagens de gasto/lamacento não são usadas: sobre a grama limpa vão um véu
da cor da faixa (`paintedWash`) e as falhas sorteadas do jogo (`paintedOverlay`, só a camada `wear`), as linhas e o
tracejado de sempre. Sem a imagem (servidor sem arte, `ART_VISUAL=0`, chave "Visual novo" desligada em Configurações,
`fm.visual.new`) ou enquanto ela carrega (`Assets.load`, ~350 KB), o gramado desenhado de antes. O `/test` carrega a
arte (`createPage(..., { art: true })`) e mostra pelos chips de grama, corte e condição. Neve e neblina ficam para depois.

## Bola com dono no modo remoto (8.1.4)

`heldBallId` (`remoteInterp.ts`): no modo remoto (transmissão, jogo entre técnicos) o estado chega a cada segundo e as
posições a cada passo; o dono do estado só conta (bola nos pés, brilho, nome) enquanto a bola desenhada está a até
`REMOTE_HOLD_YDS` (2) dele. Antes, depois de um passe a bola voltava aos pés do dono antigo até o estado seguinte (report).

## Jogadores em sprite (arte nova, fase 2, 8.1.6)

`playerSprite.ts` (puro, com teste), no modelo da prévia de arte (`fmproject-art-handoff/reference/preview-template.html`):
cada jogador é um boneco visto de cima em seis camadas tingidas (meias e camisa no uniforme, gola na segunda cor, pele e
cabelo por jogador `spriteLook`, detalhe sem tinta), do tamanho do marcador (`spriteScale`), sobre o anel do time; o disco,
o brilho e o rosto do marcador somem e o rosto vai para a pílula de nome (quem tem a bola ou vai receber). Andar e correr
pela velocidade desenhada com folga (`RUN_UP` / `RUN_DOWN`), passada que cresce com a velocidade, virada pelo tempo; ações
como sequências de quadros com tempos fixos (`actionChain`) disparadas pelos eventos: chute, passe, lançamento do goleiro,
domínio, cabeceio, carrinho, falta (cai / reclama), lesão, comemoração, mergulho e encaixe do goleiro (lado pelo desenho).
Goleiro com uniforme próprio (`benchKits`) e gola escura. Atlas `src/example_data/assets/player` e `/keeper` (só esses
quatro arquivos versionados), servidos em `/assets/game/v1/` (`GAME_ART_FILES`, `staticAssets.ts`). Só com o visual novo
(`newVisualOn`: `ART_VISUAL` do servidor e a chave do jogador); sem ele, o disco com o rosto de antes. Os eventos de passe,
carrinho e encaixe também seguem na transmissão e no jogo entre técnicos (`WATCH_EVENTS`, `H2H_FORWARDED_EVENTS`).

## Arbitragem e equipe em sprite (arte nova, fase 3, 8.1.7)

`officialSprite.ts` (puro, com teste): árbitro, bandeirinhas, técnicos, médicos e quarto árbitro como bonecos do atlas
`src/example_data/assets/officials` (seis camadas tingidas, mesmo andar e virada dos jogadores, `stepMotion`). Árbitro com
o uniforme escuro de gola amarela, levanta o cartão (`referee-card`); bandeirinha anda de lado de frente para o campo e
corre pela linha acima de `AR_RUN_UP` (`assistantSideStep`), bandeira levantada no impedimento; técnico na cor do clube,
aponta no gesto e no gol; médicos da maca correm, ajoelham e carregam; quarto árbitro entre as áreas técnicas, placa
levantada por `BOARD_S` a cada `playerSubstituted`. `attachFigure` (PixiPitch) esconde o disco, o rosto e a bandeira
desenhados; sem o atlas ou com o visual novo desligado, o desenho antigo. Os rostos reais dos árbitros não aparecem nos
bonecos.

## Torcida e fotógrafos da arte nova (fase 4, 8.1.8)

`buildArtCrowdAtlas` (`crowdFigures.ts`): com o visual novo, o atlas da torcida é montado das peças de
`src/example_data/assets/crowd` (24 px, `ART_FIGURE_FRAME`), no mesmo esquema de uma textura por lado (ParticleContainer):
camisas brancas tingidas por torcedor, cachecóis na cor da casa, cabeças = pele com os braços da pose + cabelo (estilo e
cor pelo índice) ou boné. Três poses (`FanArms`): braços baixos, levantados e mãos na cabeça (o lado que levou o gol,
enquanto o outro comemora). Sem a arte, `buildCrowdAtlas` de antes (duas poses). Fotógrafos: bonecos `photographer` do
atlas de oficiais (`officialSprite.ts`), câmera levantada com o jogo perto do gol deles ou depois de um chute.

## Lances, câmera e replay (arte nova, fase 5, 8.1.9)

- **Letreiro de gol** (`MatchEventBanner` → `GoalTvCard`): com o visual novo, o gol entra pela esquerda com a foto de quem
  marcou, `GOL · 23'`, o nome, escudo e time (e a assistência) e o placar na ordem da tela; 5,2 s. Sem o visual novo, a
  faixa de antes.
- **Câmera** (`matchCamera.ts`, `stepCamera`): prop `camera` do `PixiPitch` (`fixed` = o campo inteiro, como sempre;
  `follow` = zoom `FOLLOW_ZOOM` 1,6 seguindo a bola, sem mostrar fora do canvas). A transformação é do `app.stage`; só a
  partida ao vivo (preferência `fm.match.camera`, Configurações) e o chip Follow cam do `/test` a ligam.
- **Replay do gol** (prop `replay`, preferência `fm.match.replay`, ligado por padrão): o campo guarda as posições
  desenhadas dos últimos segundos (`recordFrame`); `DELAY_S` (1,6) depois do gol toca `WINDOW_S` (4,2 s) antes dele a
  `SPEED` 0,55 com zoom `REPLAY_ZOOM` 1,9, segurando a simulação (o `pump` conta como pausado), e avisa a tela
  (`onReplay`, selo "Replay"). Só desenho: o resultado não muda. Nunca no modo remoto (jogo entre técnicos, transmissão)
  nem com a aba escondida.
- **Bolas paradas e goleiro** (`playerSprite.ts`): no lateral o cobrador segura a bola sobre a cabeça (`THROW_IN_HOLD`)
  e arremessa (`throwGo`); o goleiro soca quando não agarra (`punch`) e anda de lado quando se move devagar
  (`keeper-side`); `KNEE_SLIDE_SHARE` (35%) dos gols com o joelho no chão.

## Telas fora da partida (arte nova, fase 7, 8.1.11)

Com o visual novo: fundos pintados nas telas de entrada (`PitchBackdrop` `scene`, `backgrounds/bg-landing|new-game.webp`),
medalhas (`medals/medal-<tier>.svg`) e molduras do rosto do técnico (`ManagerFaceImage` `frame`, `frames/frame-<f>.svg`),
servidos do repositório (`GAME_ART_FILES`); desenhos das instalações (`paintedFacility(item, nível)`,
`facilities/facility-<id>-<1..10>.webp`, uma pintura por nível desde a 8.1.25) e ilustrações da caixa de entrada por categoria (`paintedNews`) do volume de arte,
anunciados por `/api/art/faces` (`facilities`, `news`). Sem a arte, o desenho de antes. Ficaram para depois: ícones das
abas e da caixa (seguem no lucide), og-image/favicon, fundo de neblina do pênalti.

## Qualidade e movimento reduzido (arte nova, fase 8, 8.1.11)

`motionPrefs.ts` (+ teste): `prefersReducedMotion()` e `nextAutoQuality`. Prop `quality` do `PixiPitch` (`high` | `light`);
com `light` ou movimento reduzido (`calm`) o campo não desenha celulares, sinalizadores, fogos, flashes dos fotógrafos,
movimento da torcida nem chuva/neve, a câmera fica no campo inteiro e não há replay. Configurações → "Qualidade gráfica"
(`fm.visual.quality`: automática, alta, leve); a automática lê o FPS do campo (`perfRef`) a cada 2 s e passa para leve
depois de 3 leituras abaixo de 40 (`AUTO_QUALITY`), sem voltar na mesma partida. O pênalti pintado com movimento reduzido
não balança nem treme a tela. Só desenho.

## O resto do pacote (arte nova, fase 9, 8.1.12)

Tudo com o visual novo e só quando o arquivo carrega; sem ele, o desenho de antes. Só desenho.
- **Bola** (`ball/ball-atlas`, `ballSpin.ts`: `nextBallRoll`, `ballSpriteFrame`): 8 quadros = 72° de rolagem, virada na
  direção do movimento; laranja na neve (`BALL_SPRITE.SNOW_TINT`).
- **Traves e rede** (`goal/goal-net.png` sob os jogadores, `goal/goal-frame.png` por cima, `GOAL_SPRITE`): com elas o
  `drawPitch` não desenha o gol.
- **Estádio** (`stadiumArt.ts`): textura da arquibancada vazia sob a torcida (escurecida 0,38, `STAND_TILE_ROTATION` por
  lado) e a "em obra" no setor em obra (`drawStandDetails(..., textured)` mantém corredores, túnel e fita); túnel tingido
  na cor do mandante; torres (`floodlight-tower`, cinza com os refletores apagados); banco e cobertura translúcida por cima
  dos reservas; moldura do LED em cada painel.
- **Efeitos** (`fxArt.ts`, `spritePool.ts`): fogos com o atlas (4 estilos × 12 quadros, dois quadros em fusão, aditivo;
  `fireworks(b, now, shellSprites)`), fumaça em sprites tingidos (`SmokePuff.n`), ponta do sinalizador e flash dos
  fotógrafos (4 quadros).
- **Neve e neblina:** neve sem teto usa o fundo pintado `match-backdrop-snow`; neblina (`matchFog.ts`: 30% dos jogos
  `cloudy`/`cold`, pelo id do jogo, nunca coberto; `PitchLighting.fog` força no `/test`) = duas camadas de `fog.webp`
  (`fogArt.ts`) derivando; o pênalti desses jogos usa `penalty-bg-fog`.
- **Pênalti** (`penaltyRig.ts` → `RigPlan.kind`): cavadinha (gol pelo meio com o goleiro caído, 1 em 3) e chapa (gol baixo no
  canto do goleiro, mergulho atrasado). O resultado não muda.
- **Corte "Sem padrão"** (`MowingPattern` `none`): sem fundo pintado (todos são cortados), o gramado desenhado sem listras;
  a IA nunca escolhe.
- **Proporção realista** (`player/player-real-atlas`, prop `realPlayers`, Configurações → Jogadores, `fm.visual.players`).
- **Ícones** (`ArtIcon` em `Icons.tsx`, máscara CSS em `currentColor`): `tab-*` na barra superior, `inbox-*` na caixa.
- **Marca:** `Wordmark` usa `brand/wordmark.svg`; favicon = `brand/icon.svg`; a landing tem `og:image`
  (`brand/og-image.png`) e `apple-touch-icon`.

## Estádio da prévia (8.1.15)

Revisão da arte (tester): o estádio do jogo estava longe da prévia. Decisão do usuário: diminuir o campo para ter as
proporções dela.
- **Geometria** (`pitchMetrics.ts`, `STADIUM`): sem `PITCH_SHRINK`; o campo é medido para caber o espaço em volta
  (`RUNOFF_YDS` 7,9 em cima, `END_RUNOFF_YDS` 6,1 além da rede, `BENCH_RUNOFF_YDS` 10,5 embaixo) e pelo menos
  `MIN_STAND_YDS` 5,6 de arquibancada. Bancos até `BENCH_END_YDS` 7,8; áreas técnicas a `TECH_AREA_YDS` 0,85.
- **Placas de LED** (`ledBoards`): 4 em cima, 2 embaixo (dos lados dos bancos), uma em pé atrás de cada gol, com a moldura
  do pacote; `LED.BOARD_YDS` × `SCREEN_YDS`. Ficam no espaço da tela (não espelham).
- **Torcida:** fileiras com `ROW_DEPTH` 2 larguras de cadeira (a textura aparece entre elas) e enchimento por bloco de
  `BLOCK_SEATS` 16 (peso 0,55..1,45; o total continua exato).
- **Torres** (`towerSpots`): nos cantos internos da arquibancada, fora da máscara, `TOWER_YDS` 6,4 (sprite 1,5×).
  **Facho** (`floodCones.ts`): leque e poça de luz de cada torre pintados uma vez num canvas, aditivo sob os jogadores,
  pela força `coneStrength(flood)` (0 até 0,35, cheio em 0,75); sem torres com teto fechado.

## Lances da prévia (8.1.16)

- **Entrada do reserva** (`SUB_WALK`): no `playerSubstituted` o que entra é desenhado saindo do meio-campo, `OFF_YDS` fora
  da lateral dos bancos, e chega à vaga em `S` segundos (só desenho, no relógio de efeitos). Quem sai some como antes.
- **Maca até o túnel** (`startStretcher(..., tunnel)`): com o estádio leva o jogador até a boca do túnel, no mesmo ritmo
  (`outS` pela distância, até 3 × `OUT_S`).
- **Impedimento:** faixa sombreada entre a linha e o jogador (`EFFECT_SHAPE.OFFSIDE_STRIP`).
- A página espera até 4 s pela lista da arte (`loadPaintedFaces`, antes 1,5 s).

## Pedidos da revisão (8.1.17)

- **Números próprios:** `shirtNumberOf` (PixiPitch): titulares pela vaga no início, reservas 12 em diante na ordem do
  banco, qualquer outro o próximo livre do time; o número fica com o jogador a partida toda.
- **Pênalti com paradinha** (`penaltyRunUp.ts`): durante a contagem do pênalti o cobrador é desenhado recuando
  `BACK_YDS`, esperando, correndo, parando a `STUTTER_YDS` e batendo; a bola fica na marca. Só desenho.
- **Zoom e replay ao vivo** (`MatchViewToggles.tsx`): dois interruptores na barra da partida; gravam a preferência
  (`writeMatchCamera`, `writeGoalReplay`). Sem replay no jogo entre técnicos.
- **Cartão em estilo de transmissão:** com o visual novo o cartão usa o mesmo letreiro do gol (foto, "CARTÃO AMARELO ·
  23'", o cartão no lugar do placar).
- **Placas de baixo** (`ledBoards`, `len` 0,55): nos cantos, longe dos bancos.
- **Grama de foto** (`grassPhoto.ts`, `assets/pitch/*.png` em `GAME_ART_FILES`): ladrilho de `TILE_YDS` jardas a
  `ALPHA` 0,5 sobre as faixas desenhadas, só quando o gramado pintado não é usado (corte sem padrão, sem o volume de
  arte); a textura pela grama (natural a, híbrida b, sintética c tingida) e pela condição (gasta abaixo de 40, lama
  abaixo de 15).

## Bonecos ou discos, rosto do portador, gramado pintado (8.1.19)

- **Bonecos / discos** (prop `markers`, `fm.match.markers`, botão Bonecos em `MatchViewToggles`): troca ao vivo. O
  campo esconde o boneco e mostra o disco com o rosto (e o contrário) por quadro (`figureShown`). O disco ganhou o aro
  pintado `player/disc-rim.png` (vetor refinado no FLUX, `data_process/assets/token/build_token.py`), tingido na cor do
  time, sobre a borda de duas cores.
- **Rosto do portador:** quem tem a bola mostra o rosto grande (`MATCH_LOOK.HOLDER_FACE` × o diâmetro do marcador) ao
  lado da pílula do nome; os rostos são rasterizados nesse tamanho.
- **Gramado pintado:** abaixo de 40% o fundo pintado `grass-worn` e abaixo de 15% `grass-muddy` (natural e híbrido, com
  um véu leve e sem as falhas desenhadas); híbrido usa `grass-c`, natural `grass-a`/`grass-b` pelo estádio.

## Bandeirinha, saída na substituição, placa do quarto árbitro (8.1.24)

- **Bandeirinha:** com o visual novo, `flag/corner-cloth.png` (pano em cinza, tingido na cor do mandante) e
  `flag/corner-pole.png`, vetor refinado no FLUX (`data_process/assets/flag/build_corner_flag.py`); `FLAG_SPRITE`
  (`pitchStyle.ts`) dá o ponto do mastro e o comprimento do pano. Sem a arte, o triângulo desenhado.
- **Quem sai** numa substituição (menos lesão, que sai de maca) caminha até a lateral dos bancos no meio-campo em
  `SUB_WALK.S` e some no fim (`walkOffs`).
- **Placa do quarto árbitro:** com a placa levantada, os números (`shirtNumbers`) de quem sai (vermelho) e de quem
  entra (verde) sobre ele.

## Som da partida (8.1.44, gravações 8.1.45)

`GameInterface/MatchAudio/matchAudio.ts` (Web Audio): torcida em loop que cresce com a bola perto do gol
(`crowdExcitement`, `Domain/match/matchSound.ts`), coro quando ela chega perto, apito, chute e passe, rede, grito de gol e
o "uh" da chance perdida, ligados a eventos do `gameBus` no `MatchScreen` (botão Som; volume em Configurações,
`fm.match.sound` / `fm.match.soundVolume`). Começa no primeiro clique (regra do navegador), suspende com a aba escondida.
As gravações (`src/example_data/assets/audio/*.mp3`, servidas por `GAME_ART_FILES`) vêm do Stable Audio Open 1.0 no
ComfyUI local: `python data_process/assets/audio/gen_audio.py [nome] [--seed N]` (um pedido por vez) e
`ConfyUI/python_embeded/python.exe -I data_process/assets/audio/finish_audio.py` (recorte, loop sem emenda, normalização;
a torcida sai de `crowd-bed-raw.mp3`, semente 37). Sem a gravação, o som sintetizado. Todo apito é sintetizado (8.1.46): o gerado variava de tom e soava como passarinho;
o sintetizado tem tom fixo (3,3 kHz) e a vibração da bolinha no volume (~45 Hz), nunca no tom. Só som: nada muda na simulação.

## Bebidas no banco (8.1.50)

Report de tester, opção B do mock. `benchProps.ts` (`BENCH_PROPS`, `benchPropSpots`, puro, com teste): uma caixa térmica
na ponta interna de cada banco (lado do túnel) e 3 garrafinhas deitadas na grama ao lado, sorteadas pela semente do
jogo. Sprites pintados no FLUX (`data_process/assets/bench_props/build_bench_props.py`) em
`assets/bench/cooler-box.png` e `water-bottle.png` (`GAME_ART_FILES`); só com o visual novo e com Officials e extras,
como os bancos. Só desenho.

## Área de revisão do VAR (8.1.52)

Report de tester, opção A do mock. `varArea.ts` (`VAR_AREA`, puro, com teste): uma área pintada de branco na linha
lateral desenhada em cima, no meio-campo (no espaço da tela, como as placas de LED), com o monitor pintado no FLUX
(`data_process/assets/var_booth/build_var_booth.py`, `assets/var/var-monitor.png` em `GAME_ART_FILES`). Durante uma
revisão (`GameState.varReview`) o árbitro corre até o monitor (`reviewRunStep`: chega com `LOOK_S` 1,4 s da revisão
sobrando, sem o salto de `SNAP_DIST`), olha para ele e depois volta ao jogo sem pular (`BACK_SPEED`). Só com estádio,
Officials e o visual novo. A revisão continua com `REVIEW_SECONDS`; nada no motor muda.

## Som do chute (8.2.5)

Report do usuário. O `kick.mp3` gerado durava 1 s, começava 64 ms atrasado e tinha 95% da energia abaixo de 150 Hz. Agora é `audio/ball-strike.mp3`: gravação real ([Freesound 555042](https://freesound.org/people/bittermelonheart/sounds/555042/), bittermelonheart, CC0), escolhida de ouvido pelo usuário entre 34 golpes (`bun`/ComfyUI: `data_process/assets/audio/real_kicks.py` recorta os golpes das prévias). Chute: ganho 0,7 × força, velocidade 0,97–1,03. Passe: o mesmo som a 0,3, velocidade 1,09–1,15. Os arquivos em `/assets/game/v1/` têm cache `immutable`: um som alterado precisa de nome novo.

## Sem anel nos bonecos (8.2.18)

Pedido do usuário, opção K do mock. Com os bonecos, o marcador não desenha o anel de duas cores: uma sombra suave na cor do uniforme fica embaixo do corpo (`MATCH_LOOK.TEAM_GLOW`, sprite `teamGlow`). A chave Bonecos volta aos discos com o anel e o aro de sempre. A etiqueta, a barra de fôlego, a seta, o rosto e a bola não mudam.

## Fichas redondas maiores (8.2.19)

Pedido do usuário. No modo discos o marcador inteiro é desenhado × `MATCH_LOOK.DISC_SCALE` (1,3), com a etiqueta e o cartão junto; a barra de fôlego, a seta, o nome, o anel de quem tem a bola e a bola nos pés acompanham (`drawnR`). Os bonecos não mudam.

## Gramado ruim (8.2.25)

Report do usuário ("casca de melão"): a textura de grama, feita para ver de perto, virava uma rede no campo inteiro, e as manchas eram coladas sobre as listras. `match-backdrop-grass-worn` e `-muddy` são agora montados (`data_process/assets/pitch_bad/`, sem commit): as texturas do FLUX reduzidas à escala do campo, desgaste nas áreas, no círculo central, no corredor e na faixa dos bandeirinhas, com a borda da terra quebrada em todas as escalas. Pintar o campo inteiro com o FLUX não serve: mesmo pedindo sem marcações, ele inventa linhas, traves e poças. Desde a 8.2.26 os gramados bons (`grass-a`, `-b`, `-c`, `mow-check`, `-diag`, `-rings`) também (`turf_good.py`), com o corte como diferença suave de tom. Desde a 8.2.27 a sintética e a neve também (`turf_special.py`); a neve é azul-acinzentada de propósito, porque num branco puro as linhas somem. As versões de dia, que o jogo não usa, continuam com a textura antiga.

## Goleiro recua olhando a bola (8.6.4)

Pedido do usuário. `stepMotion(..., backpedal)`: indo para longe da bola, o boneco do goleiro continua de frente para ela; indo em direção a ela, olha para onde vai. Só desenho. Jogadores de linha não mudam.

## Festa fora da obra (8.6.4)

Report de tester. `burstAreas` (`stadiumAtmosphere.ts`): sinalizadores na torcida da casa, ou, com ela em obra, no outro fundo e depois num lado aberto; fogos só sobre as arquibancadas abertas. Tudo em obra: sem festa.

## Forma do estádio e entorno (8.7)

Mock aprovado em 2026-11-05 (pintado no FLUX). Só desenho.
- **Forma** (`src/Domain/matchday/stadiumShape.ts`): `oval`, `rounded`, `square` ou `blocks`. Estádio real: pelo contorno do
  OpenStreetMap (quanto ele preenche do retângulo de menor área: abaixo de 0,86 oval, abaixo de 0,93 arredondado, senão
  quadrado; `RealStadium.shape`, `bun scripts/stadiums/applyShapes.ts` sobre o cache, `fetchStadiums.ts` grava na
  regeneração, `shape` em `stadiumCorrections.json` vence: Maracanã, Monumental, Villamarín). Capacidade abaixo de 15 mil:
  `blocks`. Sem contorno: sorteada pelo id do estádio (45% oval, 40% arredondado, 15% quadrado). Hoje 83 / 74 / 26 dos 212.
- **Servidor:** `stadiumLookOf` (`stadiumData.ts`) → `MatchCrowd.stadiumId` e `shape` → `PitchStadium.shape`, `stadiumId`.
  Campo neutro: o id do jogo, nunca `blocks`.
- **Geometria:** com `shape`, `buildMetrics` deixa `STADIUM.SURROUND_YDS` (4,5) em volta (o campo encolhe junto) e
  `StandGeometry.outer` é o canvas menos essa faixa. `standCorners`: oval = quarto de elipse com as duas profundidades,
  rounded = a profundidade da arquibancada mais fina, square = 0,3 dela (`SQUARE_CORNER`), sempre arredondando o canto de
  fora; blocks = cantos abertos. Sem `shape`, o desenho de antes (arquibancada até a borda, círculo no canto do campo).
  `standFootprint` dá o contorno (4 polígonos em `blocks`); nenhuma cadeira fica fora dele (teste).
- **Entorno** (`surroundings.ts`, `drawSurroundings` / `drawRoofRim` em `stadiumRender.ts`): calçamento com juntas,
  canteiros, sombra de contato do prédio e árvores de 3 a 5 lóbulos (soltas e em grupos, sorteadas pelo id do estádio),
  desenhados uma vez no fundo do palco; a camada da torcida é recortada pelo contorno (máscara) e a borda da cobertura vai
  por cima. A luz da partida escurece tudo à noite. `/test`: chips Full / Oval / Rounded / Square / Blocks com Stadium.
- Limitações: o entorno é genérico (o real de cada estádio é a próxima etapa); a faixa é fina em telas largas.

## Arquibancadas pelo tamanho (8.7.2)

Report de tester. `standDepths` (`src/Domain/facilities/standDepth.ts`): lugares de cada setor do clube humano contra a parte padrão do estádio (`FACILITIES.STAND_SHARE`); o setor com mais lugares para a parte dele fica na profundidade cheia e os outros em proporção, nunca abaixo de `MIN_DEPTH` (0,45). Estádio com a divisão padrão = null (nada muda). `MatchCrowd.depths` (jogos em casa do clube humano) → `PitchStadium.depths` → `buildMetrics({ depths })` (pelo lado desenhado, `drawnDepths`; só com forma): a borda de fora do setor entra, o campo não se mexe, e o calçamento ocupa o resto. Com `depths` o entorno pintado não é usado (foi pintado para o estádio inteiro). A forma e as profundidades estão na chave do campo (`MatchScreen`, `WatchScreen`): os dados da torcida chegam depois do estádio aparecer. `/test`: chip Big stand.

## A maca para o jogo (8.7.13)

Pedido do usuário. Enquanto uma maca desenhada está em campo (`stretcherPose(...).done` falso), o `pumpSimulation` segura a simulação como na reprise do gol (`stretcherHolds`): relógio e jogadores param, a maca anda no relógio de efeitos. Só desenho e só com extras e a aba visível; o resultado não muda. No modo remoto (jogo entre técnicos, transmissão) o servidor não para.

## Mastro e sombra das torres (8.7.18)

Mock aprovado (opção C, concreto). Cada torre tem um mastro de concreto do pé (`towerFoot`, `MAST_CONCRETE.FOOT` tamanhos atrás do painel, para longe do campo) até o painel, desenhado sob a torre. A sombra (`towerShadow`, puro, com teste) vai do pé até onde cai o topo, na direção da sombra de sol dos jogadores (`Lighting.sunShadow`), mais longa com o sol baixo (`SHADOW_SHORT`..`SHADOW_LONG` da altura), com a sombra do painel na ponta; acima da arquibancada e da torcida, abaixo dos jogadores; nenhuma à noite. Só desenho.

## Luz pela estrutura (8.7.21)

Mock aprovado. `lightLook` (`src/Domain/matchday/stadiumLight.ts`, puro, com teste) sobre `PitchStadium.light` (`{ level, condition }`, do `match-setup` → `crowd.light`, `homeLight`: o item Estrutura e iluminação do mandante; sem itens, o tier, LOW 3 · MEDIUM 5 · HIGH 7 · ELITE 9; campo neutro 7). O nível dá a força (`gain` 0,6..1,12 sobre o brilho dos cantos e os fachos), a cor (`tint`, amarelada a branca) e uma escuridão extra à noite (`dark`, até 0,16 no nível 1). Abaixo de 40% de condição uma torre fica apagada (sem facho, sem brilho, canto escuro, painel apagado; sorteada pelo id do estádio) e as arquibancadas ganham manchas encardidas (sprite mascarado, sob os jogadores); abaixo de 15%, duas torres. Só desenho. `/test`: chips Light (low, top, worn, broken).

## Estrela dos craques no campo (8.8.10)

Mock aprovado (opção A, refinada). `starBadge.ts` (`STAR_BADGE`, `drawStarBadge`, com teste): moeda com borda de dois tons e estrela em relevo no canto de cima da ficha, na cor da estrela do jogador (ouro top 25 do mundo, azul em forma, verde promessa; `useStarPlayers`). Prop `stars` do `PixiPitch` (por `rosterId`), redesenhada só quando muda. Partida ao vivo e transmissão. Só desenho. Desde a 8.8.12 o `StarBadge` das listas usa as mesmas cores fixas (`--color-star-gold/blue/green` em `index.css`), nunca a cor do clube.

## Defensor recua olhando a bola (8.9.21)

Report do usuário. `backpedals` (`playerSprite.ts`): além do goleiro, um jogador de linha do time sem a bola a até `PLAYER_SPRITE.BACKPEDAL_YDS` (22) jardas dela recua de frente para ela (`stepMotion` `backpedal`); mais longe ele vira e corre. Só desenho.

## Bonecos maiores com anel no chão (10.2)

Pedido do usuário, opção D de quatro renderizações reais do campo. Com os bonecos, o corpo é desenhado × `MATCH_LOOK.FIGURE_SCALE` (1,35) dentro do marcador (a etiqueta e o cartão não escalam; barra de fôlego, seta, nome, anel do portador e bola nos pés seguem `drawnR`). No lugar do brilho da 8.2.18 (virava uma mancha com jogadores juntos): sombra de contato escura e um anel fino na cor do uniforme no chão (`TEAM_RING`). Uniforme mais escuro que `DARK_LUMA` usa a segunda cor do clube, senão cinza claro (`groundRingColor`, `playerSprite.ts`, com teste). Árbitro, bandeirinhas, técnicos, médicos e o jogador na maca crescem junto; fotógrafos não. Os discos não mudam.

## Arquibancada mais cheia (10.3)

Pedido do usuário, opção D de quatro renderizações reais. `STADIUM.ROW_DEPTH` 2 → 1,25 (com 2 havia uma fileira vazia entre cada duas e um bom público parecia estádio vazio), `MAX_SEATS` 6000 → 11000, torcedor 10% maior (`CROWD_MOTION.FIGURE` 1,375) e a ocupação desenhada é `fill ^ FILL_POW` (0,7; `drawnFill`, `crowd.ts`, com teste: 66% aparece como ~75%, 0 e 100% iguais). Só desenho: público e bilheteria não mudam. Medido na partida real: 60 quadros por segundo, antes e depois.

## Bonecos separados quando se cobrem (10.4)

Pedido do usuário, opção D de quatro renderizações reais. Os bonecos são desenhados bem mais largos que o espaço real de um jogador, então dois jogadores a 1 ou 2 jardas se cobriam. `markerSpread.ts` (puro, com teste): `spreadOffsets` empurra cada par mais perto que `MATCH_LOOK.SPREAD.MIN_DIST` (2,1 raios do marcador) ao longo da linha entre eles, no máximo `MAX_SHIFT` (1 raio, cerca de 2 jardas) da posição real; `easeOffsets` entra e sai aos poucos (`RATE` 10 por segundo). Ficam no lugar real os goleiros, a barreira, quem tem a bola e quem vai receber o passe (a bola nunca salta). Aplicado ao `drawnPos` no fim, depois da gravação do replay, então vale ao vivo, no replay, na transmissão e no jogo entre técnicos. Só desenho: o motor não vê essas posições. Medido: 60 quadros por segundo, antes e depois.

## Bonecos em pixel art (10.7)

Pedido do usuário (visual de arcade, só os bonecos: gramado, torcida e estádio não mudam). Terceira opção de `markers`
do `PixiPitch` (`figures` | `pixel` | `discs`; botão Bonecos da partida alterna, `fm.match.markers`, `nextMatchMarkers` /
`shownMatchMarkers` em `artPrefs.ts`; chip no `/test`). Só desenho: nada no `GameState`.

- **Arte:** pack comprado "Goals in Pixels" (n3cloud, itch.io), que **não pode ser redistribuído**: fontes em
  `fmproject-art-handoff/packs/goals-in-pixels/` e saída em `art/sprites/` do volume de arte (local `src/Data/art/sprites/`),
  nunca no git. `python -I data_process/assets/pixel_players/build_pixel_players.py <pack> <saída>…` lê os `.aseprite`
  (`ase.py`), separa cada quadro em camadas de tinta (pele, meias, chuteiras, calção, camisa, luvas, 5 cabelos, efeitos),
  passa as tingíveis para cinza, recorta, tira repetidas e empacota: `goals-in-pixels-1.png` (512 × 341, 896 peças) +
  `.json` (258 quadros: 194 do jogador, 64 do goleiro; 34 clipes) + o ponteiro `pixel-players.json`. Atlas alterado =
  nome novo (`NAME` no script; URL de arte é `immutable`). `preview_clips.py` desenha a folha de contato dos clipes.
- **Servidor** (`artAssets.ts`, `loadPixelSprite`): lê o ponteiro, valida a descrição (`parsePixelAtlas`,
  `src/Domain/art/pixelSprite.ts`) e confere a imagem; anuncia `pixelSprite: { data, image }` no manifesto
  (`/api/art/faces`, só com `ART_VISUAL` ligado) e serve só esses dois arquivos além do `index.json`. Sem atlas válido a
  opção não existe (o botão fica em bonecos ⇄ discos).
- **Desenho** (`pixelFigure.ts`, puro, com teste): um `Container` `pixel` por jogador com um `Sprite` por camada, tingido
  (`pixelLayerTint`: uniforme `pixelKit`, pele e cabelo de `spriteLook`, estilo de cabelo e chuteira de `pixelLook`); as
  texturas das peças são compartilhadas. Zoom em pixels inteiros do aparelho (`pixelZoom`, altura ≈ 1,7 × a largura do
  boneco de cima), amostragem `nearest`, posição presa ao pixel. Vira para a esquerda ou direita pela direção
  (`pixelFacing`); quem está mais abaixo na tela é desenhado por cima (`zIndex`); chão próprio (`pixelGround`: sombra e anel
  achatado na cor do uniforme); a bola com dono fica ao lado do pé.
- **Movimentos:** os mesmos `SpriteAction` dos bonecos de cima escolhem o clipe (`pickPixelClip`), e o clipe vai até o
  fim mesmo depois de a ação acabar (`stepPixelPlay`). Parado, andando (`run` do pack) e correndo (`sprint`), com a bola
  (`walkBall` / `runBall`), postura de marcação a até 9 jardas da bola, goleiro atento com a bola a até 45 jardas.
  Finalização (`shot` / `header`): 12% voleio, 4% letra, 12% dos cabeceios viram bicicleta. Drible ganho (`dribble`):
  roleta, hocus pocus ou elástico (`pickPixelTrick`). Goleiro: clipes próprios (`keeper*`, saltos `diveUp` / `diveDown`).
- Testes: `bun test src/Domain/art src/GraficsEngine/pixelFigure.test.ts src/backend/artAssets.test.ts`.
- Limitações: árbitro, técnicos e reservas continuam os de cima; sem ação "reclamar" nem arremesso lateral próprios; os
  dribles com a bola no ar do pack (lambreta, embaixadinhas) ficaram de fora porque a bola é a do jogo; o goleiro corre
  com os quadros do jogador (sem luvas); a transmissão (assistir) usa os bonecos de cima.

## Vendedores fora do mosaico (10.7)

Report de tester. `mosaicSides` (`stadiumDecor.ts`): o fundo da casa com mosaico (os dois com o item das duas pontas) fica fechado para os vendedores, como um setor em obra (`refreshWalkways`, `PixiPitch`); nunca em campo neutro. Só desenho.

## Movimentos novos dos bonecos de cima (11.2, em branch)

Pedido do usuário depois de recusar os bonecos de lado (cartoon): os bonecos de cima ficam, com mais movimentos. Só desenho.

- **Poses** (`data_process/assets/people.py`: `move_poses`, `sprint_cycle`, `jockey_cycle`, `keeper_move_poses`; `legs_over` desenha a perna por cima do tronco e `face_up` a cabeça de quem está deitado de costas). Atlas com nome novo, porque a URL de arte tem cache para sempre: `player-atlas-2`, `player-real-atlas-2`, `keeper-atlas-2` (`data_process/assets/build_moves_atlas.py`; copiar para `src/Data/assets`).
- **Código** (`playerSprite.ts`): ações `volley`, `bicycle` (quadros desenhados virados meia volta, `SpritePose.turned`), `backheel`, `roulette`, `stepover` (o lado da ação decide a ordem), `chest`, `armsUp`, e do goleiro `smother`, `tipOver`, `collect`, `goalKick`; `catch` termina com a bola no peito. Arrancada: `SpriteMotion.sprint` acima de `SPRINT_UP` (5,6 jardas por segundo desenhadas) até abaixo de `SPRINT_DOWN` (4,8). Marcação: defensor andando a até `JOCKEY_YDS` (9) da bola fica de lado, braços abertos.
- **Quando** (`PixiPitch`, só com Bonecos): chute = voleio em 12% e letra em 4% (`finishKind`); cabeçada ao gol = bicicleta em 12%; drible ganho = roleta ou pedalada; bola alta dominada = peito; gol = braços para cima em 40% das comemorações em pé; defesa de chute no corpo = espalmada por cima; abafada, bola recebida e tiro de meta do goleiro com os quadros dele.
- Testes: `bun test src/GraficsEngine/playerSprite.test.ts` (todo passo de toda ação existe nos três atlas).
- A opção de bonecos de lado continua no código, sem atlas publicado (não aparece).

## Bonecos em grupo: mais separados e menores (12.3.1)

Report do usuário (amontoado feio em alguns jogos), opção C de três renderizações reais de um escanteio. Só desenho.

- **Medição** (`bun scripts/crowd-probe.ts`, 60 partidas da Premier): grupos de 5 ou mais jogadores a até 4 jardas em 10,9% dos ticks (30 s por partida), quase todos de escanteio e falta cruzada: a área cheia, a bola no ar e o grupo saindo da área. O boneco é desenhado com ~4,4 jardas de largura (× 1,35 no modo bonecos), então todo grupo se cobre.
- **Tentativa no motor, descartada:** separar companheiros em movimento e parar os perseguidores antes do ponto da bola baixou o amontoado de 10,9% para 9,8% e tirou gols (2,48 → 1,93 em 60 jogos, cabeçadas 0,42 → 0,30).
- **Separação** (`MATCH_LOOK.SPREAD`): `MAX_SHIFT` 1 → 2 raios e `ITERATIONS` 3 → 8. `bun scripts/spread-probe.ts 30` (pares com os centros a menos de 1,3 raio; tick "feio" = 3 ou mais pares): hoje 12,8 s por partida, depois 0,9 s; 3,5% dos jogadores-tick desenhados a mais de 3 jardas do lugar real, no máximo 4,4.
- **Tamanho em grupo** (`MATCH_LOOK.CROWD`, `crowdScales` / `easeScales` em `markerSpread.ts`): cada marcador é desenhado `STEP` (7%) menor por outro marcador a até `RADIUS` (3) raios, depois da separação, nunca abaixo de `MIN` (0,68), com transição suave (`RATE` 6 por segundo). Goleiros não contam nem encolhem. O que fica em volta do marcador (barra de fôlego, anel do portador) segue o tamanho.
- Quem tem a bola, quem vai receber o passe, os goleiros e a barreira continuam no lugar real.
- Testes: `bun test src/GraficsEngine/markerSpread.test.ts`.
- Limitações: conferido em renderização real só no modo bonecos e parado no escanteio; no pixel art o encolhimento escala o boneco fora do zoom inteiro.


## Real ball height (engine rebuild stage 3)

`ballHeight.ts` draws `state.ball.z` (the 3D ball, `game-engine/ball-3d.md`) when the state has one: the real parabola
between two steps of the same flight, the real bounces (the drawn `bounceHeight` hops are off). The illustrative arcs
stay for states without the 3D ball and for the remote modes (no height in their frames yet). `/test` overlay
**Ball 3D**: predicted path (`ballFlightPath.ts`), peak, landing point.

## Highlights playback (stage 19)

Prop `highlights` (`HighlightPlayback`) of `PixiPitch`: at every pump with time to spend the pitch asks the playback;
`jump` restores the forecast snapshot (`restoreLiveSnapshot`, render pair, transitions, replay and celebration reset),
`freeze` holds the clock. Orders outside a tick call `invalidate`. Prop `presentationSpeed` keeps the celebration at
the label speed when the pitch runs faster (mode A). See `game-engine/live-modes.md`.

## Remote frames of many steps (engine rebuild stage 22)

The server (and the solo broadcast) sends frames at a fixed real rate (`H2H.FRAME_MS`); a frame covers `steps` sim steps
(up to ~52 at 4× in mode A). `remotePositions` blends the players with the jump limit × `steps` and the ball along the
frame's `path` (`ballAlong`, the ball at every step in between); a `jump` frame (mode B skipped a stretch) is drawn as
is. The blend step is the frame gap whatever the speed.

## Movimentos de proteger, disputar, bloquear e comemorar (12.51)

Pedido do usuário. Só com os Bonecos (`topDownMoves()`), só desenho. Poses novas em `people.py` (`more_moves`), atlas `player-atlas-5`, `player-real-atlas-5`, `keeper-atlas-5` (`build_moves_atlas.py`, sem `python -I`). Ações (`playerSprite.ts`): `shield` e `shieldTurn` (segurar ou girar com um adversário a até 3 jardas, o braço para o lado dele; `holderMove` shield, `holderStep` hold/turn), `aerialJump` e `headClear` (disputa aérea: quem perde e os outros que sobem saltam; o vencedor defendendo, ou num corte, corta de cabeça), `block` (`shotBlocked`, `shotDeflected`: a perna para o lado do chutador), `handsHead` ou `punchAir` (chute perdido com `danger` ≥ `MISS_REACT_DANGER` 0,3, 60% mãos na cabeça), `airplane` e `chestSlide` no gol (`goalCelebrationKind`: depois do joelho no chão, 20% e 15%), `hug` (os companheiros que chegam à comemoração). `SIDED_ACTIONS`: a ação que espelha pelo `side`. No pixel art cada ação cai num clipe existente (`ACTION_CLIPS`).
