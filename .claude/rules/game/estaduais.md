# Campeonatos estaduais e a liga de apoio

Spec: `docs/superpowers/specs/2026-12-11-brazil-calendar-estaduais-design.md` (entrega B). Plano:
`docs/superpowers/plans/2026-12-11-brazil-estaduais.md`. Versão **12.63**. Etapa 3 do futebol brasileiro real (1: Série
D, `serie-d.md`; 2: calendário da CBF, 12.62). Sem mecânica nova de partida: nada em `/test` nem `/lab`.

## Regra

- **27 estaduais** (`est_<uf>`, `src/Domain/estaduais/ids.ts`), um por estado com 4 clubes ou mais. Cada um mora em
  `saves/{id}/leagues/est_<uf>/` como uma copa: meta `kind: "state"` com `LeagueSeasonMeta.state` (`StateCupMeta`),
  rodadas e `date-index`, sem `standings.json`. **Nunca** entra em `activeLeagues`.
- **Participantes** (`estadualParticipants`): os clubes das Séries A–D do estado (a série mais alta primeiro, por nível)
  e os da liga de apoio por nível, até `MAX_CLUBS` (16). São Paulo tem mais clubes de série que o teto: os mais fracos
  da Série D ficam fora. Estado do clube por `clubStateOf` (`clubStates.json`).
- **Formato** (`estadualFormat`): até 8 clubes, turno único numa tabela; de 9 a 16, dois grupos (cobra pelo nível) com
  turno único. Os 4 primeiros (tabela) ou os 2 de cada grupo vão à semifinal: 1×4 e 2×3, ou A1×B2 e B1×A2. Semifinal e
  final em ida e volta, o mais bem colocado da primeira fase decide em casa, agregado e pênaltis
  (`twoLegFixtures`, `withAggregate`, `tieWinner`). Tabela de grupo por `groupTable`.
- **Datas** (`estadualDates`): 11 fins de semana entre 01-10 e 03-07 (`pickDaysMinCost`), fugindo dos jogos de liga,
  da Copa do Brasil e das continentais dos clubes do Brasil e dos dias bloqueados de seleção. A Série A só joga no meio
  da semana até 03-07 (12.62).
- **Andamento** (`advanceEstadual`, por rodada jogada): primeira fase completa → semifinais; ida → agregado na volta;
  volta da semifinal → final; final → campeão. Ordem final (`estadualFinalOrder`): campeão, vice, semifinalistas, o
  resto pela primeira fase.
- **Simulação:** quickSim, salvo o jogo de um clube com assento (motor completo, `resolveSimMode`).
- **Campeão:** título `cup:est_<uf>` nos títulos pendentes (histórico na próxima virada), 20 pontos de técnico × o peso
  do país (`MANAGERS.POINTS.STATE`), diretoria +4 e torcida +6 no clube humano, prêmio fixo por estado (`ESTADUAIS.PRIZE`: SP €806 mil, RJ €323 mil, MG €242 mil, RS €161 mil, PR €129 mil, BA, PE, CE, GO e SC €81 mil, os outros €32 mil; até a 12.63.2 era 10% da TV mediana da Série D, ~€27 mil)
  (`estadualPrize`). Não conta como campanha na copa nacional do relatório de fim de temporada.
- **Nasce:** com a carreira (`createSave`) e, depois, entre dezembro e janeiro (`estaduaisCreationWindow`), quando as
  ligas do Brasil viraram e a Copa do Brasil nova existe (a partir de 1º de janeiro, mesmo sem ela). A edição anterior
  é arquivada com um título.
- **Liga de apoio** `brazil_estaduais` (formato `pool`, nível 5, 120 clubes reais dos estaduais fora das quatro séries):
  liga ativa sem jogos (`buildSeasonCalendar` devolve calendário vazio). Renda de nível 5 = 40% do nível 4
  (`TIER_BROADCAST_MULT`).
- **Troca com a Série D** na virada do Brasil: caem 32 da D (5º e 6º de cada grupo, a ordem final do mata-mata da D);
  sobem 32 da liga de apoio (`poolRolloverOrder` → `poolFinalOrder` → `promotedPoolClubs`): o melhor clube de apoio do
  estadual de cada estado, depois um a mais por rodada aos estados com mais clubes de apoio. Um estado sem estadual no
  ano ordena pelo nível.
- **Clube do jogador:** o estadual dele entra no calendário (`GET /api/saves/:id`), no avanço rápido, no `match-setup`
  (`playerEstadualSlug`) e na inscrição (vale como copa: a regra da liga do clube, a janela dele). Os torneios de base
  tratam as datas do estadual como ocupadas para os clubes dele.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/Domain/estaduais/config.ts` | Constantes (`ESTADUAIS`) |
| `src/Domain/estaduais/ids.ts`, `names.ts` | Slugs e nomes ("Campeonato Paulista") |
| `src/Domain/estaduais/participants.ts`, `format.ts`, `dates.ts`, `generate.ts` | Quem joga, formato, datas, geração |
| `src/Domain/estaduais/progress.ts`, `finalOrder.ts` | Semifinal, final, campeão, ordem final |
| `src/Domain/estaduais/promotion.ts`, `poolOrder.ts` | Os 32 que sobem da liga de apoio |
| `src/Domain/estaduais/creation.ts` | Janela e ano da criação |
| `src/backend/estaduaisWorld.ts` | E/S: criar, avançar, prêmio, ordem da virada, estadual do clube, datas ocupadas |
| `src/backend/estaduaisRoutes.ts` | Rotas |
| `src/backend/advanceDay.ts` | Criação, fases, título, prêmio, caixa de entrada, ordem da liga de apoio na virada |
| `src/GameInterface/Components/EstadualView.tsx` | Aba Estadual |
| `data_process/curated/brazilEstaduais.json` | Os clubes reais dos estaduais |
| `scripts/brazil/applyEstaduais.ts`, `estaduais.ts` (+ teste) | Elencos da liga de apoio, liga, calendário, pirâmide nível 5 |

`bun scripts/brazil/applyEstaduais.ts` roda logo depois do `applySerieD.ts` na cadeia de regeneração do mundo
(`.claude/rules/data/espn-import.md`). Mundo: 85 ligas, 1489 elencos.

## Rotas (`requireSeat`)

| Rota | Faz |
|---|---|
| `GET /api/saves/:saveId/estaduais` | Os estados com estadual no save e o estadual do clube do assento |
| `GET /api/saves/:saveId/estaduais/:slug` | Meta, jogos, nomes e as tabelas da primeira fase; 400 slug inválido, 404 sem estadual |

## Telas

- Ligas → aba **Estadual** (só numa liga do Brasil): seletor de estado (abre no do clube), faixa do campeão, tabela ou
  grupos da primeira fase com os classificados marcados, semifinais e final (`KnockoutTieList`), jogos remarcados.
- Prévia e partida: "Estadual · rodada N" ou "Semifinal · Ida" (`matchHeading`).
- Caixa de entrada (`cup`): sorteio da semifinal e da final com o clube do assento, e o título.
- i18n `estaduais.*`.

## Testes

```
bun test src/Domain/estaduais src/backend/estaduais.advanceDay.test.ts src/backend/estaduais.player.test.ts \
  src/backend/estaduais.rollover.test.ts src/backend/estaduais.routes.test.ts scripts/brazil src/i18n/estaduais.keys.test.ts
```

Temporada inteira: `bun scripts/serie-d-season.ts` (~37 min).

## Medições

- `bun scripts/serie-d-season.ts`: todas as checagens passam. 27 estaduais, todos com campeão até 03-07, nenhum clube
  com dois jogos no mesmo dia; virada em 2027-12-01 com 32 que caem e 32 que sobem, liga de apoio com 120 e Série D com
  96; estaduais do ano seguinte criados em 2027-12-05.
- `bun scripts/estaduais-measure.ts` (40 jogos da liga de apoio, nível ~1,5, fôlego 88, 4-3-3): motor 3,77 gols por
  jogo, casa/empate/fora 40/30/30%; quickSim 2,70, 38,3/27,6/34,2% (−28,5%, acima do ruído de ±12% do motor).

## Limitações

- O quickSim marca 28,5% menos que o motor nos jogos entre clubes de apoio (provável: abaixo de `LEVEL_TERM_FLOOR` 2 o
  termo de nível para de crescer). Não recalibrado.
- A suspensão é cumprida no próximo jogo oficial do clube, de qualquer competição (não só no estadual, como na regra
  real).
- Um estado com menos de 4 clubes não tem estadual; os clubes dele ficam ordenados pelo nível na troca com a Série D.
- Os clubes da liga de apoio sem escudo no TheSportsDB usam o brasão de cores.

## Remarcação (12.63.2)

Um jogo do estadual colado num jogo continental do clube muda de data dentro da janela da fase; um jogo de liga colado no estadual cede. Ver `rescheduling.md`.
