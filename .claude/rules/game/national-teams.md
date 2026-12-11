# Seleções nacionais (IA), calendário FIFA, convocação e torneios

Spec: `docs/superpowers/specs/2026-10-11-national-teams-design.md`. Etapa 41a do `docs/ROADMAP.md`, versão **6.1**.
A 41b (o técnico do jogador numa seleção, 6.2) está no fim deste arquivo. Visual: `.claude/rules/ui-standard.md`.

## Regra

- Toda nação com pelo menos um jogador nos elencos do mundo no começo da carreira tem seleção: 173 no mundo 2026/27
  (UEFA 54, CAF 50, AFC 29, CONCACAF 25, CONMEBOL 10, OFC 5). Nação = nacionalidade normalizada (`normalizeNation`,
  `NATION_CONFED`). A lista é fixa na carreira; id `nat_<countryKey>`.
- Jogos de seleção **sempre no quickSim**, 4-3-3, XI automático (fôlego e lesão). Grupos e mata-mata de torneio em
  campo neutro; eliminatórias e amistosos com mando. Cartões ignorados (sem suspensão de seleção).
- **As ligas param**: datas FIFA para todos; Copa do Mundo para todos; Eurocopa para os países da UEFA; Copa América
  para CONMEBOL e CONCACAF (`blockedDays` / `countryBlockedDays`). A geração dos calendários de liga (criação e
  virada), das copas, das continentais, da base e a remarcação evitam esses dias.
- Sem migração (protótipo): save sem `national/` não tem seleções (o dia não faz nada).
- `/test`, `/lab`: **sem efeito de partida** (quickSim, nenhuma mecânica do motor muda).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/types/nationalTypes.ts` | `NationalTeam`, `NationalCallUp`, `NationalState`, `NationalCompetition`, `NationalLeader`, `NationalTournamentAwards`, `NationalCareer`, `NationalDuty`, `NationalSeasonLog` |
| `src/Domain/national/fifaCalendar.ts` (+ teste) | Janelas (`fifaWindows`), torneios (`TOURNAMENTS`, `tournamentDates`, `tournamentsOfYear`), vagas (`WC_SLOTS`, `EURO_SLOTS`), datas de eliminatória e sorteio, `blockedDays` / `countryBlockedDays` |
| `src/Domain/national/elo.ts` (+ teste) | Ranking SUM da FIFA: `eloAfterMatch`, `importanceOf`, `initialPoints`, `rankTeams` |
| `src/Domain/national/competitions.ts` (+ teste) | Potes (`drawPots`), eliminatórias (`buildQualifier`, `qualifierQualified`), torneios (`buildTournament`, `knockoutPairs`, `advanceTournament`, `tournamentPlacement`), amistosos (`pairFriendlies`) |
| `src/Domain/national/nationalSquad.ts` (+ teste) | Convocação (`callableCandidates`, `pickCallUp`, `missingByLine`), gerados (`nationalFillers`, `fillerLevel`), XI (`nationalLineup`), nível (`squadLevel`) |
| `src/Domain/national/nationalMatch.ts` | Pós-jogo (`applyNationalMatch`), dia de concentração (`nationalCampDay`), líderes, títulos e prêmios na carreira |
| `src/Domain/national/nationalAwards.ts` | Prêmios do torneio, lista curta para o mundial, multiplicador de valor, pontos de técnico |
| `src/Domain/season/generateCalendar.ts` | `placeRoundsAroundBlocks` (ligas com dias bloqueados) |
| `src/backend/nationalWorld.ts` | E/S: `createNationalWorld`, `ensureNationalWorld`, `playNationalDay` (sorteios, convocações, jogos, fim de competição, demissões e contratações) |
| `src/backend/nationalRoutes.ts` | Rotas (abaixo) |
| `src/backend/dal/*`, `SaveService.ts` | `national/state.json`, `national/comps/<slug>.json` (bufferizados) |
| `src/backend/advanceDay.ts` | O dia nacional depois dos jogos de clube e da base, antes do treino; convocados fora do treino (`skipPlayerIds`); inbox depois do `clearInbox`; `ensureNationalWorld` na rota `/presimulate` |
| `src/backend/startKits.ts` | Kits levam a pasta inteira; os técnicos voltam aos registros do save |
| `src/GameInterface/National/*`, `LeagueTableScreen.tsx` | Aba Seleções da tela Ligas (`NationalTab`), linha da ficha, selo do elenco, corpo da inbox |
| `scripts/national-calendar-measure.ts`, `scripts/national-sim.ts`, `scripts/national-goals-diag.ts` | Medições M1, M2, volume de gols |

## Calendário

| Janela | Âncora (1ª segunda em ou depois) | Existe |
|---|---|---|
| Março | 21/03 | todo ano |
| Junho | 01/06 | só em anos ímpares |
| Setembro | 31/08 | todo ano |
| Outubro | 05/10 | todo ano |
| Novembro | 09/11 | todo ano |

Convocação na segunda `M`, jogos em `M+3` e `M+7`, volta em `M+8`; clubes bloqueados de `M` a `M+9`.

| Torneio | Anos | Seleções | Formato | Datas |
|---|---|---|---|---|
| Copa do Mundo `wc_<ano>` | 2030, 2034… | 48 | 12×4; 32 no mata-mata (8 melhores terceiros) | grupos 12, 16, 20/06; 16-avos 25/06; oitavas 29/06; quartas 03/07; semi 07/07; final 12/07 |
| Eurocopa `euro_<ano>` | 2028, 2032… | 24 | 6×4; 16 no mata-mata (4 melhores terceiros) | grupos 12, 16, 20/06; oitavas 25/06; quartas 29/06; semi 03/07; final 08/07 |
| Copa América `copa_<ano>` | 2028, 2032… | 16 (10 CONMEBOL + 6 da CONCACAF pelo Elo) | 4×4; quartas | grupos 14, 18, 22/06; quartas 27/06; semi 01/07; final 06/07 |

- Convocação do torneio em 01/06; cada seleção volta no dia seguinte à eliminação. Mata-mata em jogo único com
  prorrogação e pênaltis; cruzamento fixo (`knockoutPairs`: 1ºs, 2ºs, 3ºs; semeado `i` × `K+1−i`, sem dois do mesmo
  grupo na primeira rodada; depois ordem de chave). Sem disputa de terceiro.
- **Eliminatórias** nas datas FIFA de 1/1 de `ano−2` a 31/12 de `ano−1` (a primeira Euro desde set/2026); sorteio em
  15/01 de `ano−2` (ou no início do mundo), do torneio em 01/12 de `ano−1`. Vagas da Copa: UEFA 16, CAF 10, AFC 9,
  CONMEBOL 6, CONCACAF 6, OFC 1; Euro: 24. `G = min(vagas, ⌊N/4⌋)` grupos (mais se o maior grupo não couber nas
  datas), turno e returno; os `G` primeiros + os melhores das posições seguintes (pontos/jogo, saldo/jogo, gols/jogo,
  Elo). `N ≤ vagas`: todos sem jogos. Vagas sem dono: melhores do Elo.
- **Amistosos** em toda data FIFA para quem não tem jogo oficial nela (sorteados na convocação): na confederação por
  Elo ± 150 de ruído, sem repetir o adversário da janela; sobras cruzam confederações.

## Elo (SUM da FIFA)

`P' = P + I (W − We)`, `We = 1/(10^(−ΔP/600)+1)`; pênaltis 0,75/0,5. `I`: amistoso 10, eliminatória 25, Euro/Copa
América 35 (quartas em diante 40), Copa do Mundo 50 (60). Derrota no mata-mata de torneio não tira pontos. Pontos
iniciais `1000 + 220 × (nível do XI − 3)` em 700..1900. Potes e convites pelo Elo; `prevRank` guarda o ranking no
começo de cada janela/torneio.

## Convocação e efeitos

- 23 dos jogadores de elenco (não base, não livres) da nação: fora só quem estará lesionado no primeiro jogo da
  janela. O cansaço nunca corta (a convocação é a segunda depois da rodada do fim de semana; o fôlego só conta no XI de
  cada jogo, `nationalLineup`); cotas GK 3, DEF 8, MID 7, FWD 5 pela nota na posição natural, depois os melhores. Faltando gente,
  **gerados** (`ngen_<nação>_<ano>_<linha>_<i>`): só da seleção, refeitos sob demanda pela especificação guardada na
  convocação (nível, nomes de doadores, quantidade por linha); nível = média dos convocáveis − 0,8 (com ≥ 3), senão a
  base da confederação (UEFA 3,4 · CONMEBOL 3,5 · CAF 3,0 · AFC 2,6 · CONCACAF 2,6 · OFC 2,1).
- Nomes dos gerados: até 40 doadores (nomes dos jogadores da nação, amostrados por hash, nunca os primeiros em ordem
  alfabética); nação com menos de 15 nomes no mundo completa com os jogadores das nações da mesma região
  (`faceRegionOf`); inicial + sobrenome sem repetir nenhum nome da convocação (reais e gerados).
- Jogos e gols dos gerados: `NationalState.localCaps` (por id); a tela da seleção os mostra com posição e nível.
- `RosterPlayer.nationalDuty { nation, from, until }`: indisponível para o clube (`isUnavailable`), fora do treino e
  do descanso do clube; dia sem jogo = `nationalCampDay` (curva de descanso); volta: o campo sai e a inbox avisa.
- Pós-jogo (`applyNationalMatch`): `seasonLog.national` (fora dos totais), fôlego e carga de 90/120 min, lesão com a
  duração do clube dele, DP de crescimento (sem staff do clube), `RosterPlayer.national` (jogos, gols, assistências,
  títulos, prêmios; vai para o aposentado). Moral +3 na convocação (clube do jogador).
- Fim de torneio: prêmios (melhor jogador ≥ 3 jogos, artilheiro, goleiro, seleção do torneio por linha), título na
  carreira dos jogadores do campeão com jogo, valor (`awardBoost`: campeão ×1,12, vice ×1,08, semi ×1,05, melhor
  ×1,15, artilheiro/goleiro ×1,12, seleção ×1,10; até a próxima virada da liga do clube), `awards/<ano>.json →
  national` (o melhor do mundo de janeiro soma `peso × (score − 5)`: Copa 1,2, Euro 0,8, Copa América 0,7) e pontos
  ao técnico campeão (Copa 200, Euro 120, Copa América 100; `ManagerTitle.kind = "national"`).

## Técnicos

Registros comuns de `managers.json` com `squadId = nat_…` (fora do pool de livres, da revisão de segunda e das vagas
de clube; clubes nunca os roubam). `NationalTeam.managerId` é a fonte da vaga (a 41b troca para `player`). Ao fim de
uma eliminatória ou ao cair num torneio, `rolloverSackChance` (posição final × meta pelo Elo; não classificar com meta
de classificar = rebaixamento); interino + contratação 7–21 dias depois pelo `chooseHire` (prestígio = percentil do
Elo, só livres). Ranking de técnicos: a nação aparece como "clube".

## Rotas (`requireSaveOwner`; 404 sem seleções)

| Rota | Faz |
|---|---|
| `GET /api/saves/:id/national` | Ranking, competições, `homeTeam` (país da liga do clube), próxima data FIFA/torneio |
| `GET /api/saves/:id/national/competitions/:slug` | Grupos (`groupRows`), fases, jogos (com `stage`), artilharia, classificados, prêmios |
| `GET /api/saves/:id/national/teams/:teamId` | Seleção: ranking, técnico, convocação atual ou última (clube, nota, jogos e gols pela seleção), jogos, títulos |

## Telas

- Aba **Seleções** da tela Ligas (`/leagues?tab=national`; `/national` redireciona), depois de Base: não cabe uma 12ª
  aba na barra superior (a 1440px em português as abas já viram só ícone no pior caso, report + avançar), e a aba
  Continental já é um precedente de aba do mundo dentro de Ligas. Ranking (chips de confederação), Competições (seletor, campeão,
  grupos, mata-mata, artilharia, prêmios, resultados), Seleção (seletor de nação; convocados com selo "Local" nos
  gerados, próximos jogos e recentes, títulos).
- Ficha: linha "Seleção" (bandeira, jogos, gols, títulos, "Na seleção até"); Elenco: selo "Seleção"; inbox
  `national` (`called_up`, `returned`, tópico `competitions`). i18n `national.*`.

## Medições (2026-10-11)

Ver a spec §14 e o relatório da etapa. M1 (`bun scripts/national-calendar-measure.ts`): todas as ligas cabem, nenhuma
rodada em dia bloqueado; liga de 20 clubes que cruza o ano: ~3–5 rodadas fora dos dias de jogo por temporada. M2
(`bun scripts/national-sim.ts 2030-07-20`): ciclo completo (Euro e Copa América 2028, eliminatórias e Copa 2030),
2,48 gols por jogo desde a 6.2.1 (ver "Volume de gols" abaixo; antes 1,84 na main de 2026-10-12, 1,48–1,51 na 6.1);
topo do Elo com as fortes (França, Bélgica, Espanha, Holanda, Alemanha, Argentina, Brasil; a ordem muda a cada rodada),
fundo Somália, Ilhas Salomão; 10–29 técnicos de seleção demitidos em 4 anos; ~0,8–1,3 s por dia nacional isolado. M3
(bench, PL): dia de convocação +~1 s, dia de jogo de seleção +~0,2–0,4 s sobre um dia comum sem jogo de clube.

## Volume de gols (6.2.1, `nationalGoalScale`)

O quickSim de seleção multiplica o xG dos dois lados por um fator que cai com o nível da partida
(`src/Domain/national/nationalMatch.ts`, passado em `QuickSimInput.goalScale`; o de clubes nunca passa o campo, e
ausente = × 1 exato). Nenhuma constante do quickSim de clubes mudou. Nada por confederação ou id.

```
nível = (teamLevel XI casa + teamLevel XI fora) / 2        (xiLevel, o mesmo XI e papéis do quickSim)
fator = clamp(AT_REF − SLOPE × (nível − LEVEL_REF), MIN, MAX)
AT_REF 1,25 · SLOPE 0,3 · LEVEL_REF 4,9 · MIN 1 · MAX 1,8
→ nível 5,4 (torneios) × 1,10 · 4,97 (UEFA) × 1,23 · 4,2 (amistosos) × 1,46 · 3,7 (AFC) × 1,61 · 3,25 (OFC) × 1,75
```

**Causa (não é bug de entrada).** O quickSim reproduz o motor completo, e o motor marca pouco abaixo da elite (liga do
Quênia ~1,0 gol, Championship ~1,7). Os XIs de seleção têm nível médio 4,35 (UEFA 4,97, CONMEBOL 5,1, CAF 4,1,
CONCACAF 3,9, AFC 3,7, OFC 3,3), a linha de ataque quase não é mais rápida que a defesa adversária (`paceEdge` +0,08
contra +0,55–0,67 nas ligas fortes: a convocação leva os melhores zagueiros do país, rápidos, e os atacantes em média não
são mais rápidos que eles), finalização média do ataque 4,5 (PL 6,3) e 25% das vagas do XI com gerados (AFC 50%,
CONCACAF/OFC ~40%). Com essas entradas a fórmula dá 1,8 gol, o mesmo que dá para clubes desse nível. Descartados como
causa: fôlego (os convocados jogam a ~79–83; o fator de força pesa igual nos dois lados), campo neutro (só os torneios,
−3%) e o termo de nível (`LEVEL_EXPONENT` 0,07). Futebol real: ~2,6 na Copa, 2,5–2,8 em eliminatórias e amistosos. O
déficit cresce com o nível baixo (torneios 2,3 → 2,6 real; AFC 1,6), por isso o fator é linear no nível: ajustado para
levar os torneios a ~2,6 e as confederações fracas a ~2,2–2,8 (`scripts/national-goals-diag.ts`; `NATIONAL_MATCH_OVERRIDES`
troca as constantes no diag e no `national-sim.ts`). Um fator único de 1,4 (primeira versão) deixava os torneios em
3,0–3,5 e a OFC em 1,8.

**Ciclo completo** (`bun scripts/national-sim.ts 2030-07-20`, 3281 jogos; um torneio tem ~±0,25 de ruído por rodada):

| Competição | × 1 | × 1,4 fixo | fator por nível |
|---|---|---|---|
| Amistosos 2026–2030 | 1,70–1,81 | 2,31–2,48 | 2,35–2,50 |
| Eliminatórias da Euro 2028 / 2032 (parcial) | 2,09 / 2,04 | 2,78 / 3,37 | 2,65 / 2,67 |
| Elim. Copa 2030: UEFA, CAF, AFC, CONMEBOL, CONCACAF, OFC | 1,97 / 2,13 / 2,03 / 2,17 / 1,69 / 1,00 | 2,83 / 2,63 / 2,36 / 3,02 / 2,48 / 1,75 | 2,70 / 2,77 / 2,87 / 2,27 / 2,63 / 2,55 |
| Euro 2028 / Copa América 2028 / Copa 2030 | 1,98 / 1,84 / 2,35 | 3,06 / 3,48 / 3,01 | 2,39 / 2,58 / 2,98 |
| **Ciclo** | **1,84** | **2,54** | **2,48** |

**Por confederação e tipo** (`bun scripts/national-goals-diag.ts 2028-07-20`, 1630 jogos até a Euro e a Copa América
2028; favorito = maior Elo antes do jogo; "X" = entre confederações):

| | × 1: gols | × 1,4: gols | por nível: gols | × 1 → por nível: favorito vence / zebra / empate |
|---|---|---|---|---|
| Amistosos | 1,78 | 2,34 | 2,51 | 43 / 25 / 32% → 48 / 26 / 26% |
| Eliminatórias | 2,02 | 2,88 | 2,66 | 59 / 15 / 26% → 65 / 18 / 17% |
| Torneios | 2,32 | 3,22 | 2,55 | 48 / 24 / 28% → 60 / 26 / 15% (82 jogos) |
| UEFA | 2,06 | 2,86 | 2,50 | |
| CONMEBOL | 2,11 | 2,65 | 2,55 | |
| CAF | 1,85 | 2,36 | 2,49 | |
| AFC | 1,62 | 2,06 | 2,69 | |
| CONCACAF | 1,70 | 2,40 | 2,58 | |
| OFC | 1,14 | 1,81 | 2,11 | |
| **Total** | **1,86** | **2,49** | **2,54** | **47 / 23 / 31% → 52 / 24 / 24%** |

Com |ΔElo| > 200 o favorito vence 66% (× 1), 72% (× 1,4) e 77% (por nível). Mais gols tiram empates, que viram vitória
dos dois lados (a zebra quase não muda); como o fator é maior nos jogos de nível baixo, onde estão os maiores
desníveis de Elo (eliminatórias da AFC, CAF, OFC), o favorito ganha um pouco mais neles.

Desde a 8.8.31 `SLOPE` é 0,2 (a recalibração do quickSim mudou o peso do nível; `non-player-games.md`): ciclo 2,50 gols, CAF 2,97, AFC 2,78, CONCACAF 2,73, UEFA 2,60, OFC 2,10.

Motor de 90 minutos: o quickSim de clubes passou a marcar mais em nível baixo, então o fator sobe com o nível: AT_REF 1,17, SLOPE −0,26, MIN 0,6. `national-goals-diag.ts 2028-07-20`: 2,67 gols por jogo (UEFA 2,77, CONMEBOL 2,81, CAF 2,65, AFC 2,57, CONCACAF 2,54, OFC 2,58; torneios 2,60). Ver `non-player-games.md` → "Recalibração geral (motor de 90 minutos)".

## Testes e smoke

```
bun test src/Domain/national src/Domain/season/generateCalendar.test.ts src/backend/national.advanceDay.test.ts \n  src/Domain/advanceDay/quickSim.test.ts
```

`scripts/season-rollover-smoke.ts`, seção "Seleções": seleções e técnicos, jogos das janelas jogados, nenhum jogo de
clube em dia bloqueado do país, ninguém com convocação vencida, jogadores com jogos pela seleção, inbox.

## Limitações

- Sem Copa Africana, Copa da Ásia, Gold Cup nem Liga das Nações; sem repescagem intercontinental nem país-sede.
- Grupo de torneio todo no mesmo dia; o 4-3-3 sempre; cartões de seleção ignorados.
- Um jogador transferido no meio da janela volta pelo scan do mundo (raro); a convocação usa o clube da véspera.
- Volume de gols por um fator que cai com o nível da partida (`nationalGoalScale`), não pelo quickSim: os jogos de nível
  baixo e desnível grande (eliminatórias da AFC) passam um pouco de 2,8; o OFC fica em ~2,1–2,5 (poucos jogos).

## Conquistas (Etapa 40)

Jogos de seleção não entram nas trilhas de conquistas (elas leem os jogos oficiais do clube no `StoredDayLog.events`,
onde os jogos de seleção nunca aparecem); um título `kind: "national"` ainda não conta nas trilhas de títulos
(`titleCounts` o ignora) — a 41b deu trilhas próprias (abaixo). Os start kits continuam sem `managerAttributes` (`stripHumanOnly`).

## Técnico do jogador (Etapa 41b, 6.2)

Spec: `docs/superpowers/specs/2026-10-12-national-coach-design.md`. Pura em `src/Domain/national/nationalCoach.ts`
(`NATIONAL_COACH`); E/S em `src/backend/nationalWorld.ts` (o dia) e `src/backend/nationalCoachWorld.ts` (rotas, calendário,
`match-setup`).

- **Convite:** só quando uma vaga abre (a demissão da IA em `sackAfter`). Prestígio = percentil do Elo (1 = o melhor);
  convite possível com `prestígio ≤ reputação/100 + 0,10` (+0,15 na seleção da nacionalidade do técnico, `managerNation`
  de `meta.manager.nationalityIso`); chance 0,35 (a da própria nação 0,9), sorteio `seedFrom(save:time:data:offer)`. Nunca
  com ele já treinando uma seleção. `NationalState.offers`; validade 14 dias; a contratação da IA da vaga espera até o
  dia seguinte à validade (`withOffer`). Inbox `national_coach` / `offer` (tópico `actions`), o avanço rápido para.
- **Aceite** (`POST /api/saves/:id/national/coach/offers/:offerId { accept }`, 409 `offerClosed`): `takeNationalJob` (o
  interino sai: sem pontos, apagado; senão ao pool), `NationalTeam.managerId = "player"`, a vaga sai,
  `NationalState.human = { teamId, since, wage, tactics }`, `ManagerRecord.national` ganha a passagem (o `squadId` do
  jogador continua o clube: "um técnico por clube" segue valendo). Recusar: a vaga volta à data dela (nunca antes de amanhã).
- **Salário:** `10 000 + 40 000 × prestígio` EUR/semana, toda segunda em `managerEarnings` (nunca no extrato).
- **Convocação:** a próxima é a próxima janela FIFA ou o torneio em que a seleção está sorteada (`nextCallUpDate`);
  aviso `callup_soon` 7 dias antes (uma vez por data, `human.notified`). `PUT .../national/coach/callup { players }`
  grava `human.callUp = { date, players }` (1..23 reais únicos, todos de `callableCandidates`, ≥ 2 goleiros com os gerados
  que completam os 23; 400 `invalidCallUp { reason }`; `null` = sugestão; 409 `callUpClosed` sem convocação à vista). No
  dia o rascunho vira a convocação (quem não é mais convocável fica de fora; os gerados completam).
- **Tática:** `PUT .../national/coach/tactics { formation, tactical_style, lineup }` (formação das 17 prontas, até 11 ids).
  XI do jogo: `coachLineup` (o salvo com os disponíveis, o resto automático ciente de fôlego na formação dele).
- **Jogo:** `GET /api/saves/:id` põe os jogos da seleção dele em `season.calendar` com o lado da seleção trocado pelo id do
  clube e `Fixture.nationalTeam`, mais `season.nationalTeamId` / `teamNames` (`registerTeamNames` dá o nome nas telas). O
  avanço rápido para no dia (`nextNationalFixtureDate`). `match-setup` sem jogo do clube no dia devolve a seleção
  (`nationalMatchSetup`: os 23 dos dois lados, gerados inclusive, ids `nat_…`, a tática dele, `national`, sem público,
  inscrição nem árbitro). No dia, a gravação enviada (mesmo id de jogo) ou o motor completo (`simulateRecording`) com a
  tática dele contra o 4-3-3 equilibrado; o resto do pós-jogo como os demais (Elo, líderes, `applyNationalMatch`). O jogo
  vai para `StoredDayLog.nationalMatch` (a tela de resultado o lê). Gravação que nenhum jogo toma: 400.
- **Meta:** `nationalObjective` (eliminatória: posição no grupo pelo Elo e "classificar" quando está entre os `slots`
  primeiros do Elo; torneio: colocação-alvo `tournamentTargetPlace`, mostrada como a fase). Avaliada no fim da
  eliminatória e na eliminação do torneio (`qualifierOutcome` / `tournamentOutcome`, os mesmos da IA): inbox `result`;
  demitido (`objectiveFailedBadly`: `rolloverSackChance > 0`, sem sorteio) → `sacked`, `leaveNationalTeam` (passagem
  fechada, interino, vaga da IA). Campeão: `result` cumprida.
- **Pedir demissão:** `POST .../national/coach/resign` (409 `notCoach`): `left: "moved"`, interino e vaga.
- **Conquistas:** trilha `national_wins` (5/20/50, Partidas, Motivação) e secretas `world_champion` (título `wc_*`, Tática)
  e `against_homeland` (vencer a seleção da nacionalidade dele treinando outra, Motivação); 98 no total.
- **Telas:** aba "Minha seleção" na aba Seleções (`NationalCoachView`; aparece treinando ou com convite; `?national=coach`
  abre direto), inbox `national_coach` (`NationalCoachInboxBody`, Aceitar/Recusar no convite), prévia/partida/resultado
  com os nomes das nações e o brasão gerado das cores (`nationColors`).
- `/test`, `/lab`: nenhuma mecânica de motor nova (`simulateRecording` só separa a simulação do pós-jogo).

Testes: `bun test src/Domain/national/nationalCoach.test.ts src/backend/national.coach.test.ts src/Domain/achievements`.
Smoke: seção "Técnico de seleção" de `scripts/season-rollover-smoke.ts`.

**Limitações:** convites só quando uma vaga abre; desempregado, os jogos da seleção dele são simulados no motor (sem
clube não há tela de partida); no dia raro de jogo do clube e da seleção (Euro/Copa América com o clube de outra
confederação) o do clube é o ao vivo e o da seleção é simulado; sem marcação individual na
seleção (instruções e bola parada desde a 12.2, abaixo); nomes das nações nas telas da partida no idioma do carregamento da página.

## Assentos (Etapa 43)

`NationalState.human` e `offers` são por assento; a seleção de um humano tem `managerId = "seat:<seatId>"`. Aceitar fecha as ofertas daquela seleção para todos os assentos. Ver `.claude/rules/game/multiplayer.md`.

Tática da seleção (8.8.7, report de tester): atalho "Tática da seleção" na Formação para quem treina uma; "Usar a tática do clube" copia formação e estilo de `tactics.json` (formação livre: só o estilo), sem gravar até Salvar.

## Tática completa da seleção (12.2)

Pedido do usuário. `NationalTactics` (`NationalState.human[seatId].tactics`) leva o que a `TacticsSave` do clube leva: `formation` (pronta ou `custom`), `customFormation`, `tactical_style`, `axesOverride`, `lineup`, `slotInstructions`, `setPieceTakers` (cobradores e jogadas ensaiadas) e `lineupPresets` (escalações salvas da seleção, separadas das do clube). Tudo além de formação, estilo e titulares é opcional: tática gravada antes joga igual (`coachSide` devolve só `{ style }`). Sem familiaridade, rodízio do auxiliar, inscrição nem marcação individual na seleção.

- **Rotas:** `GET /api/saves/:saveId/national/coach/tactics` devolve a tática gravada; `PUT` aceita corpo parcial e passa pela mesma validação do clube (`mergeTacticsBody`, `src/Domain/tactics/tacticsBody.ts`, usada também por `PUT /api/saves/:id/tactics`), devolvendo a tática gravada. 400 `invalidFormation` / `invalidStyle` / `invalidLineup` como antes, mais os textos de erro da rota do clube; 409 `notCoach`. `GET …/national/coach/squad` devolve o elenco da tela (`nationalTacticsSquad`): a convocação em vigor (`active`); entre convocações, a próxima como está hoje (a lista do técnico, senão os 23 sugeridos, sem os gerados, que só existem depois da convocação; `next`); sem convocação à vista, a última (`last`).
- **Partidas:** `coachSide` (`nationalSquad.ts`) monta formação (`formationForTactics`), XI (`coachLineup`) e `TeamTactics` (estilo, eixos, instruções saneadas pela formação, cobradores e jogadas) para a partida simulada (`nationalWorld.ts`). Ao vivo, `nationalMatchSetup` devolve a formação da tática e o `match-setup` manda a tática inteira em `myTactics`: a partida, o jogo entre dois técnicos de seleção e os atalhos de tática (escalações A, B e C da seleção) usam o mesmo caminho do clube.
- **Tela:** a Formação (`FormationScreen` → `FormationBoard`) tem o seletor Clube | Seleção no topo para quem treina uma seleção (`/formation?team=national`). No modo seleção a mesma tela lê o elenco e a tática das rotas acima; somem o rodízio do auxiliar, a familiaridade, a inscrição e a marcação do dia. `SetPieceTakersPanel` aceita `url`.
- **Atalhos:** a prévia do jogo da seleção, o cartão Próximo jogo do Painel, uma linha no cartão Atenção (`nationalGame`, jogo da seleção em até 7 dias) e o resumo de tática em Minha seleção (`NationalCoachView`, com Usar a tática do clube copiando formação, formação livre, estilo, eixos e instruções) levam à tela.
- Testes: `src/Domain/tactics/tacticsBody.test.ts`, `src/Domain/national/nationalSquad.test.ts` (`coachSide`), `src/backend/national.coach.test.ts`.
- Limitações: a marcação individual do dia não existe na seleção; num jogo entre dois técnicos, a troca de formação no meio do jogo só aceita as prontas (como no clube); o elenco `next` muda até a convocação, e um titular que não for convocado é trocado no dia.

## Seleção no Painel e pedir outra seleção (report do usuário, 2026-11-16)

- **Painel:** quem treina uma seleção tem acima do cartão do clube a troca "Clube / <seleção>" (`CoachCardSwitch`, escolha em `localStorage` `fm.dashboard.coachView`); a seleção mostra `NationalCoachCard` (`Dashboard/NationalCoachCard.tsx`, da rota `GET /national/coach`): bandeira, ranking, salário, metas, próximo jogo, atalhos para Minha seleção e a tática, a chave "Aberto a outras seleções" e "Deixar a seleção" (com confirmação, a rota de sempre).
- **Pedir outra seleção:** `PUT /api/saves/:id/national/coach/seeking { on }` (409 `notCoach`) grava `NationalHumanCoach.seeking`. Com ele, uma vaga que abre também sorteia proposta para quem já treina (`offerToHuman`), e no dia 1 de cada mês as vagas abertas sorteiam de novo para quem pede. Aceitar uma proposta assim deixa a seleção atual antes (`leaveNationalTeam`, `left: "moved"`, interino e vaga da IA, mensagem `resigned`) e a chave volta a desligada. Sem a chave, aceitar enquanto treina continua 409 `offerClosed`.
- Teste: `src/backend/national.coach.test.ts` ("asking for another national team").

## Compensação por convocados (12.61)

Report de tester. Como o programa de clubes da FIFA: quando um torneio de seleções devolve os convocados (Copa do Mundo, Eurocopa, Copa América), o clube de cada jogador recebe por dia de convocação, as duas pontas incluídas (`releaseCompensation`, `src/Domain/national/releaseCompensation.ts`): Copa €10 mil, Euro €8 mil, Copa América €6 mil por jogador e dia. Datas FIFA comuns não pagam. `NationalDayResult.releases` (por clube e torneio), pago pelo avanço do dia com `awardClubPrize`: clube humano no extrato (`prize`, `ref.stage = "national_release"`, "Compensação por convocados"), clube da IA metade na verba de transferências como qualquer prêmio. Um torneio de 40 dias com 5 convocados dá €2 milhões a um clube.
