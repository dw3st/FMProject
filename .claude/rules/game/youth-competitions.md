# Torneios de base e reservas (sub-21 e sub-19)

Spec: `docs/superpowers/specs/2026-10-09-youth-competitions-design.md`. Etapa 36 do `docs/ROADMAP.md`, versão **5.4**.
Visual: `.claude/rules/ui-standard.md`. Base do clube (safra, promoção): `youth.md`.

## Regra

- Cada país com liga de nível 1 ativa (`topLeagueOf`) e ≥ 2 clubes tem um **sub-21** e um **sub-19**, só com os
  clubes dessa liga, em turno e returno (tabela de liga). Moram em `saves/{id}/leagues/u21_<país>` e `u19_<país>`
  (meta `kind: "youth"`, rodadas, `date-index`, `standings.json`) e **nunca** entram em `meta.activeLeagues`.
- Geradas na criação da carreira (depois das copas e das continentais), arquivadas (tabela final, 1 título) e
  regeneradas quando a liga de nível 1 do país vira (mesmo gatilho das copas, depois das continentais; fail-fast).
- Sempre **quickSim**, nunca o motor completo (nem o clube do jogador). Escalação automática.
- Efeitos: DP, fôlego/carga, moral (minutos dos jovens e reservas do clube do jogador) e lesões. **Cartões não contam**
  (nem suspensão na base, nem `seasonLog`). Sem bilheteria, prêmio, diretoria, torcida, histórico do clube, ranking de
  técnicos, prêmios de fim de temporada.
- **Fora dos fluxos do time principal:** `getActiveRoundsForDate`/`getFixturesForDate` excluem os slugs de base
  (`{ includeYouth }`, `{ onlyYouth }`; `getYouthFixturesForDate`); os jogos do dia vão para
  `StoredDayLog.youthMatches`, nunca para `events`; `seasonLog.youthCup` fica **fora** dos totais da temporada (rankings,
  estrelas, histórico, prêmios, forma não mudam); `season.youthCalendar` é separado de `season.calendar` (um jogo de
  base nunca é "dia de jogo").
- Sem migração (protótipo): save sem as pastas não tem torneios de base.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/types/youthCompTypes.ts` | `YouthCompAge`, `YouthLeader`, `YouthCompMetaData`, `YouthMatchLog` |
| `src/Domain/youthComps/youthCompConfig.ts` | Constantes (`YOUTH_COMP`) |
| `src/Domain/youthComps/youthCompIds.ts` | `youthCompSlugOf`, `isYouthCompSlug`, `youthCompAgeOf` |
| `src/Domain/youthComps/youthSchedule.ts` | `roundRobinPairings`, `scheduleYouthSeason` (datas por clube) |
| `src/Domain/youthComps/generateYouthComp.ts` | Meta + rodadas + date-index, `youthWindow`, `youthCompsToRegenerate`, arquivo |
| `src/Domain/youthComps/youthLineup.ts` | Elegibilidade, prioridade, jovens gerados (`youthFillers`), `pickYouthLineup` |
| `src/Domain/youthComps/youthMatch.ts` | `applyYouthMatch`, `youthDpMult`/`youthCompDpMult`, `updateLeaders`, `youthMatchLog`, `postponeDate` |
| `src/backend/youthCompWorld.ts` | E/S: `createYouthCompetitions`, `ensureYouthCompetitions`, `regenerateYouthComps`, `playYouthDay` |
| `src/backend/youthCompRoutes.ts` | Rotas (abaixo) |
| `src/backend/SaveService.ts`, `advanceDay.ts`, `saves.ts`, `startKits.ts`, `jobWorld.ts` | Integração |
| `src/Domain/advanceDay/dailyTraining.ts`, `dailyRest.ts` | `skipPlayerIds`; recuperação diária da base (`restAcademy`) |
| `src/Domain/morale/morale.ts` | `youthMinutes` no déficit de minutos |
| `src/GameInterface/Components/YouthCompView.tsx`, `YouthCompTab.tsx`, `YouthSeasonLine.tsx`, `Squad/YouthCallUpsPanel.tsx` | Telas |
| `scripts/youth-comp-measure.ts` | Medição da evolução |

## Calendário (`scheduleYouthSeason`)

- Janela `[início da liga + 7, fim − 7]` (nunca antes de amanhã quando regerada no meio da temporada). Semanas inteiras
  `W` × rodadas `R`: uma por semana; duas (sub-21 ter + sex, sub-19 seg + qui) quando `2W ≥ R`; só o turno (até 3 por
  semana) quando `2W < R`; sem caber, não gera (`logError`).
- Ocupação por clube: todos os jogos da liga do clube, toda data de fase da copa do país (conservador) e as 13 datas da
  continental em que ele está nos grupos. Dia comum da rodada pelos dias preferidos (sub-21: ter, qua, seg, qui, sex;
  sub-19: qui, qua, sex, ter, seg) e o menor custo (1000 por jogo no mesmo dia de um jogo do time principal, 1 na
  véspera/dia seguinte); o jogo de um clube ocupado vai para o dia livre mais próximo da semana, ou até 6 dias depois,
  ou, sem nada livre antes da rodada seguinte, para o dia livre mais próximo entre a rodada anterior e a seguinte
  (fim de semana e dias antes da data comum incluídos). Sem a última busca, uma semana de duas rodadas com liga na
  segunda, Libertadores na terça e copa na quarta deixava os clubes da Libertadores no dia da liga (sub-19 argentino,
  2027-10-04, 12 clubes).
- **Dias bloqueados (seleções, 6.1):** `scheduleYouthSeason({ blocked })` recebe os dias FIFA e o torneio de verão do
  país (`countryBlockedDays`). Semana sem dia útil livre não recebe rodada; uma semana com menos dias livres que rodadas
  manda a sobra para a semana mais próxima com vaga (`spreadCapped`); o dia comum de uma rodada nunca é bloqueado (o dia
  bloqueado do par fixo vira o dia útil livre mais próximo da semana). Antes, a semana inteira da janela de março
  (22–28/03/2027) ficava com as rodadas no dia comum, e o smoke da 6.1 achou 30 jogos do sub-19 argentino em 29/03.
  Sem dias bloqueados o calendário é idêntico ao de antes.
- **Adiamento no dia** (`playYouthDay`): jogo de um clube que joga pelo time principal hoje, ou jogo num dia bloqueado do
  país (calendário antigo, ex. de um start kit), vai para o próximo dia livre dos dois, nunca bloqueado (até 14 dias,
  antes do fim; `postponedFrom`, `date-index` regravado); sem dia, **cancelado** (`played: true`, `result: null`,
  `cancelled: true`, fora da tabela).

## Escalação (`pickYouthLineup`, 4-3-3, GK 1 · DEF 4 · MID 3 · FWD 3)

- Fora sempre: indisponível, quem já jogou base hoje. Fora salvo convocação: fôlego < 60 e titulares do time principal
  (IA: XI automático da formação da temporada, memoizado por conteúdo; clube do jogador: `tactics.lineup`). O XI só é
  calculado quando algum candidato precisa (sub-19 de IA sem jovens nunca o calcula).
- Prioridade — sub-19: convocados (≤ 19), base ≤ 19, elenco ≤ 19 não titular, gerados. Sub-21: convocados, elenco ≤ 21
  não titular, base 20–21, base ≤ 19 que não jogou o sub-19 hoje, reservas > 21 "sem minutos" (≤ 40% dos jogos do mais
  usado; até 5), gerados. Dentro do grupo: menos jogos, maior nota na posição natural, id.
- Jovens gerados: turma estável por clube, competição e temporada (`ygen_<clube>_<slug>_<ano>_<linha>_<i>`, receita da
  safra), nunca gravados; só nos destaques e no log. `statsFor` é memoizado (puro).
- O dia joga o sub-19 antes do sub-21; ninguém joga os dois.

## Pós-jogo (`applyYouthMatch`)

`seasonLog.youthCup` (J, G, A, soma das notas; zera na virada da liga do clube, a base também — `runSeasonTransition`
zera os contadores da base e mantém fôlego e carga; acompanha o jogador numa transferência, como o resto do `seasonLog`), fôlego e carga de 90 minutos (`applyMatchFitness`), DP de crescimento ×
`youthDpMult` (staff, CT, renascido, personalidade, moral × `DP_MULT` até 21 anos ou `DP_MULT_OVERAGE` acima; sem
declínio por idade), lesões (médico/fisioterapia; inbox `injury` do clube do jogador, inclusive a volta), cartões
ignorados. Quem jogou não treina nem descansa no dia (`skipPlayerIds`). A base (`squad.youth`) recupera fôlego todo dia
pela curva de descanso (`restAcademy`), sem DP de treino.

## Moral

`moraleLog.youthMinutes` (últimos 5 jogos de base, só `players` do clube do jogador). Na segunda, para `youth`, `backup`
e `rotation` com déficit de minutos, a base reduz a perda (`p + 0,5 × y`), nunca dá bônus. Zera na virada.

## Telas

- **Ligas → aba "Base"** (só com o país tendo torneios): "Sub-21 / Sub-19" (`SegmentedTabs` compacto), tabela, resultados
  por rodada (navegação; "Adiado de", "Cancelado"), destaques (artilheiros e notas, mínimo 3 jogos; reais com link,
  gerados sem link).
- **Painel → Semana:** os jogos de base do clube abaixo do dia (selo Sub-21/Sub-19, adversário, resultado); não mudam o
  tipo do dia nem o "Jogo" da barra.
- **Ficha:** linha "Jogos da base" (J, G, A, nota) abaixo da carreira. **Elenco → Base:** colunas J base e G base e o
  bloco "Jogos da base" (próximo jogo de cada idade, convocação por chips até 11 com a duração restante em cada chip,
  seletor de duração e "Aplicar a todos os selecionados", aviso de convocado que não jogou).
- i18n `youthComps.*` (en, pt-BR).

## Rotas (`requireSaveOwner`)

| Rota | Faz |
|---|---|
| `GET /api/saves/:id/youth-comps?country=` | `{ u21, u19 }` (slug ou `null`) |
| `GET /api/saves/:id/youth-comps/:slug` | `{ meta, fixtures, standings, names, leaders, leagueOf }`; 400 / 404 |
| `GET /api/saves/:id/youth-callups` | `{ next, callUps, skipped, eligible }`; 409 `noClub` |
| `PUT /api/saves/:id/youth-callups { u21?, u19? }` | Cada idade: `[{ id, duration }]` (ou `null`/`[]` limpa); grava `meta.youthCallUps` (`withSaveLock`); 400 `invalidPlayers` / `invalidDuration`; 409 `noClub` |

### Convocação com duração (#158)

`meta.youthCallUps` guarda, por idade, `{ id, duration, left?, streak? }` (`src/Domain/youthComps/callUps.ts`, puro, com
teste). Durações: `next` (próximo jogo), `games3`, `games5`, `indefinite` (até o técnico tirar) e `rhythm` ("até ganhar
ritmo": 3 jogos de base seguidos dele com nota ≥ 6,5 — o jogo não tem estatística de ritmo; `CALL_UP_RULES`).

- **PUT:** quem fica com a mesma duração mantém o progresso (`left`/`streak`); jogador novo ou duração trocada recomeça
  (`mergeCallUps`).
- **Contagem** (`advanceCallUps`, no avanço do dia, para cada idade em que o clube jogou ou teve cancelado um jogo):
  - `next` acaba com o jogo, tenha jogado ou não (a regra de antes);
  - `games3`/`games5` descontam **só os jogos que ele jogou**: lesionado, suspenso, preso no XI do time principal ou jogo
    cancelado não descontam (ele aparece em `youthCallUpsSkipped`, como antes);
  - `rhythm`: jogo jogado com nota ≥ 6,5 soma à sequência, abaixo zera; jogo que ele não jogou não mexe; sai ao chegar a 3;
  - `indefinite` fica.
  - Quem deixou de ser elegível (saiu do clube, passou dos 19 no sub-19) sai da lista (`callUpEligibleIds`); a rota `GET`
    também o esconde.
- As notas vêm do `playYouthDay` (`YouthDayResult.humanRatings`, por idade, só o clube do jogador).
- Formato antigo (lista de ids) não é migrado. Troca de clube e demissão limpam `youthCallUps` e `youthCallUpsSkipped`.

## `/test`, `/lab`

Sem efeito de partida (só quickSim): nada a exibir; `Statistics.ts` não muda.

## Medições

**Evolução** (`bun scripts/youth-comp-measure.ts`, 400 sementes, uma temporada, nota ~N(6,4; 0,6), staff e CT neutros):

| Caso | Δ média 13 | Δ overall |
|---|---|---|
| Base 17, sem jogos de base | +0,469 | +0,567 |
| Base 17, 38 jogos de base | +0,584 | +0,705 |
| Reserva 23, 6 jogos oficiais | +0,029 | +0,035 |
| Reserva 23, 6 oficiais + 38 de base | +0,031 | +0,038 |
| Reserva 23, 13 jogos oficiais (1/3) | +0,031 | +0,038 |

Jovem: +0,115 com 38 jogos (+0,207 com 76, as duas idades) — meta +0,10..+0,30. Reserva: igual ao reserva com 1/3 dos
jogos oficiais. `DP_MULT` = 1,0 (até 21) e `DP_MULT_OVERAGE` = 0,18 (38 jogos de base ≈ a DP de 7 jogos oficiais).
**Desvio do spec:** um `DP_MULT` único não cumpre as duas metas (com 0,6 o jovem ganha só +0,04; para o reserva caber
seria ≤ 0,18): por isso o fator por idade. Uma temporada com o progresso zerado tem zona morta: 6 → 13 jogos oficiais
mal mexe a média, então a meta do reserva é conferida também em DP.

**Custo do dia:** ver a spec §9.1.

## Testes e smoke

```
bun test src/Domain/youthComps src/backend/youthCompWorld.test.ts src/backend/youthComps.advanceDay.test.ts \
  src/backend/youthComps.routes.test.ts src/backend/youthComps.saveService.test.ts \
  src/Domain/advanceDay/dailyTraining.test.ts src/Domain/advanceDay/dailyRest.test.ts src/Domain/morale
```

`scripts/season-rollover-smoke.ts`, seções "Torneios de base (criação)" e "Torneios de base": competições e tamanhos na
criação; nenhum jogo de base nos `events` do dia; nenhum jogo de base não jogado no passado; cancelamentos < 1%;
jogadores do clube do jogador nos jogos; ninguém com mais `youthCup` que os jogos de base dele nos logs do dia (em
qualquer clube); nenhum jogador da base com mais jogos que o clube na temporada; o `youthCup` do elenco e da base zera
na virada do clube do jogador; nenhum jogo de base num dia do time principal logo depois da criação; tabelas do país do jogador
coerentes e iguais à recalculada; convocação pela rota (duração "próximo jogo") joga e some; na virada, ano novo, arquivo com 1 título e nenhum
jogo novo antes da data. A checagem de dupla marcação conta a base já jogada (jogo de base jogado no dia de um jogo do time
principal é choque; sub-19 e sub-21 no mesmo dia não são; cancelados não contam). Um jogo de base ainda por jogar que cai
num dia do time principal surgido depois da geração (a base regerada não conhece as continentais da temporada nova) só
é informado: o adiamento do dia resolve.

## Limitações

- Um país europeu vira antes de a Europa regenerar as continentais: a base nova não conhece as datas continentais da
  temporada nova; o adiamento do dia cobre.
- Título de base não entra em histórico nem ranking.
- A IA não convoca nem tem moral; os gerados não existem no mundo.
- O custo do dia sobe nos dias de base (ver §9.1 da spec).

## Inscrição (Etapa 37)

Os torneios de base não têm lista de inscritos nem filtro: são automáticos, com jovens e reservas
(`.claude/rules/game/registration.md`).

## Datas FIFA (Etapa 41a)

Os dias bloqueados do país (datas FIFA, torneio de seleções) entram no `busyByClub` de todo clube: a base também para
nas janelas. Ver `.claude/rules/game/national-teams.md`.

## Convocação numa lista (11.0)

Report de tester. O bloco "Jogos da base" da aba Base é uma tabela só (`YouthCallUpsPanel`): posição, jogador (selo Base para quem está na base), nação, idade, OVR, fôlego e uma coluna de caixa de marcar por idade com jogo marcado (sub-21, sub-19; "—" no sub-19 para quem passou de 19). Ao lado da caixa marcada, o que resta da convocação (jogos, ∞, ritmo). A lista abre com quem tem até 21 anos mais os convocados (`callUpRows`; chip "Só até 21 anos" mostra o clube inteiro). Um cartão por idade com o próximo jogo e N/11; um botão salva as duas idades no mesmo `PUT`; "Mudanças não salvas" enquanto o rascunho difere do gravado. A rota `GET /youth-callups` passou a mandar `nationality` em cada elegível. Regras e durações não mudaram.

## DP do jogo de base (11.2)

`DP_MULT` 1,0 → 0,7 (até 21 anos), e quem está na base sente os bônus do clube pela metade (`youthDpMult(squad, p, academy)`). Ver `development.md` → "Ritmo da base (11.2)".


## Treinador da base (12.1)

Com a responsabilidade Base no treinador da base, no dia de jogo do sub-21 ou sub-19 ele acrescenta convocações `next` com `YouthCallUp.byCoach` (jovens do elenco fora do XI, disponíveis, com fôlego ≥ 70 e poucos jogos; até 6 por idade, nunca além de 11), antes de o `playYouthDay` escalar; as do técnico não mudam. `GET /youth-callups` devolve `coach`. A DP de um jogo de base de quem está na base × o multiplicador do treinador (`youthDpMult(squad, p, true)`). Ver `.claude/rules/game/staff.md` → "Treinador da base (12.1)".

## Véspera de jogo do time principal (12.58.1)

Report do usuário (titulares cansados sem jogo do time principal na semana: jogavam o sub-21 e o sub-19 na véspera da Libertadores). Num dia em que o clube tem jogo oficial no dia seguinte (liga, copa, continental, Intercontinental: `getClubsWithFixtureOn(amanhã)`), ninguém do elenco principal joga pela base (`pickYouthLineup({ restFirstTeam })`), salvo quem o técnico convocou à mão (as convocações do treinador da base ficam de fora nesse dia). Os jovens que estão só na base jogam como sempre. Vale para todos os clubes, humanos e da IA.
