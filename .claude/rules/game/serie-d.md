# Série D do Brasileirão (grupos e mata-mata)

Spec: `docs/superpowers/specs/2026-12-08-brazil-serie-d-design.md`. Plano: `docs/superpowers/plans/2026-12-08-brazil-serie-d.md`.
Etapa 1 de 3 do futebol brasileiro real (2: calendário real da CBF, 12.62; 3: estaduais). Versão **12.60**. Sem mecânica nova
de partida: nada em `/test` nem `/lab`.

## Regra

- Uma liga, `brazil_serie_d`, nível 4 da pirâmide do Brasil, 96 clubes. Formato `groups_knockout`
  (`LeagueSeasonMeta.format`, `LeagueSeasonMeta.groupsKnockout`; liga sem o campo = tabela corrida de sempre).
- **Grupos:** 16 grupos regionais de 6 (`drawRegionalGroups`): clubes ordenados pelo estado ao longo de `STATE_ORDER`
  (norte → sul, vizinhos juntos), sorteio dentro do estado pela semente da temporada, cortados de 6 em 6. Turno e
  returno, rodadas 1–10. Tabela por grupo (`groupTable` das continentais: pontos, saldo, gols, confronto direto).
- **Mata-mata:** os 4 primeiros de cada grupo (64) em ida e volta: 32 avos, 16 avos, oitavas, quartas, semifinal,
  final (`GROUPS_KNOCKOUT.STAGES`), rodadas 11–22. Semeadura (`rankQualifiers`): posição no grupo, pontos, saldo, gols,
  id; chave fixa pela ordem padrão de semeados (`bracketSlotOrder`, `bracketTies`); o melhor semeado decide em casa.
  Prorrogação e pênaltis pelo agregado (`twoLegFixtures`, `withAggregate`, `tieWinner`).
- **Avanço** (`advanceGroupsKnockout`, `progress.ts`; E/S em `advanceGroupsKnockoutStages`, `groupsKnockoutWorld.ts`,
  chamado pelo avanço do dia para cada rodada jogada da liga): grupos completos → semeadura e 32 avos; ida completa →
  agregado na volta; volta completa → próxima fase (semifinalistas, finalistas e campeão gravados na meta). Cada fase
  é sorteada no dia em que a volta anterior (ou a última rodada de grupo) termina.
- **Datas:** o calendário da CBF (12.62, `leagueSchedules.json`): 04-04 a 09-12; 22 datas pelos dias livres
  (`placeRoundsAroundBlocks`). Um jogo de grupo remarcado por causa de uma copa nunca vai para menos de 2 dias antes da
  primeira ida do mata-mata (`leagueRescheduleWindow`); jogos do mata-mata (com `tieId`) nunca são remarcados.
- **Tabelas:** a tabela da liga ignora os jogos do mata-mata (`computeStandings`). Na virada a tabela final segue a
  ordem do mata-mata (`groupsKnockoutFinalOrder`): campeão, vice, semifinalistas, os eliminados de cada fase (a mais
  tardia primeiro, pela semeadura) e os demais pela posição no grupo. O campeão é creditado por essa tabela (título,
  técnico, histórico, prêmios).
- **Acesso:** sobem os 4 semifinalistas; a Série C rebaixa 4 (`pyramids.json`). Desde a 12.63 caem 32 (ver "Estaduais (12.63)").
- **Prêmios e imprensa:** a coletiva de reta final não vale (não há reta final numa chave); um jogo do mata-mata da
  Série D conta como mata-mata para a coletiva. Os prêmios de fim de temporada leem os jogos de liga como sempre.

## Dados

| Arquivo | Papel |
|---|---|
| `data_process/curated/brazilSerieD.json` | Os 96 clubes de 2026 (id `br_<slug>`, nome, sigla, cidade, estado, duas cores, estádio) |
| `data_process/curated/brazilClubStates.json` → `src/example_data/clubStates.json` | Estado (UF) dos clubes das Séries A a D, lido por `clubStateOf` (`src/Domain/world/clubStates.ts`) |
| `scripts/brazil/serieD.ts` (+ teste) | Puro: níveis (`lineLevelsD`), finanças (`serieDFinances`), elenco (`buildSerieDSquad`) |
| `scripts/brazil/applySerieD.ts` | Grava elencos, liga, calendário, pirâmide (nível 4) e `clubStates` em `src/example_data` |

- Passo da cadeia de regeneração do mundo (`.claude/rules/data/espn-import.md`): `bun scripts/brazil/applySerieD.ts`
  depois de `applyMentalAttributes`. Clubes que já existem no mundo (ABC, CSA, ASA…) ficam como estão.
- Elenco: 26 jogadores (GK 3, DEF 8, MID 8, FWD 7), 18 a 34 anos, nomes do livro de nomes do Brasil, atributos pela
  receita dos jovens gerados (`statsFor`) com ruído por jogador, mentais derivados. Técnico gerado.
- Nível: a fórmula do plano (2c − b por linha) dava uma liga quase vazia (a Série C do mundo é bem mais fraca que a B),
  então cada linha da D fica em no mínimo 0,6 × a linha da C (`LEVEL_FLOOR_SHARE`). Médias GK / DEF / MID / FWD (×10
  na tela): C 1,45 / 1,73 / 1,61 / 1,64, D 0,86 / 1,05 / 0,97 / 1,00.
- Finanças de cada clube novo: 0,8 × o mínimo da Série C × a razão de receita do nível 4 para o 3: TV 265.642,
  comercial 151.876, orçamento 351.035, seguidores 238.476.
- **Diferença do spec (estádios):** nome e capacidade vêm do arquivo curado, preenchido à mão pela Wikipedia; não há
  busca no Wikidata. Clube sem estádio fica com o "Estádio Municipal de <cidade>", 5 a 15 mil lugares, sorteado pelo id.
- Start kits refeitos com a Série D (84 ligas, 1369 elencos).

## Saves em andamento

Um save sem a Série D a ganha na virada do Brasil (`ensurePyramidLeagues`, `src/backend/newLeagueWorld.ts`, passo 0 da
virada do país): os elencos são copiados do mundo (preparados como no `createSave`, contrato até o fim da temporada
seguinte), cada clube novo ganha um técnico (`managersForNewClubs`) e a liga entra em `activeLeagues` com a temporada
que termina, sem jogos. Nessa primeira vez os 4 que sobem são os mais fortes por `clubLevel`. A liga criada não tem
avaliação de diretoria nem linha de histórico ou prêmio dessa temporada. Idempotente.

## Rota e telas

- `GET /api/saves/:saveId/leagues/:leagueSlug/groups-knockout` (`requireSeat`): `{ meta, fixtures, names, groups }`
  (`groupsKnockoutView`); 400 slug inválido, 404 liga sem o formato.
- Ligas → Tabela da Série D: os 16 grupos e a chave do mata-mata (`GroupsKnockoutView`, `KnockoutTieList`, o mesmo
  desenho de confronto das continentais). Outras ligas: a tabela de sempre.
- Novo jogo: a Série D entre as ligas do Brasil.

## Medições

- Motor × quickSim (40 jogos, nível médio 1,58): motor 3,02 gols por jogo, quickSim 2,79 (−7,7%; ruído do motor
  ±9,1%). Nada ajustado. A Série C deu 4,6 na última recalibração.
- `bun scripts/serie-d-season.ts` (carreira nova até a virada do Brasil): todas as checagens passam (cada fase sorteada
  no dia em que a anterior terminou, toda volta com agregado, um campeão, os 4 semifinalistas na Série C, 4 ex-Série C
  na D, Série C com 20 e D com 96, grupos novos na temporada seguinte).

## Testes

```
bun test src/Domain/groupsKnockout scripts/brazil src/backend/groupsKnockout.advanceDay.test.ts \
  src/backend/newLeague.rollover.test.ts src/Domain/calendar/rescheduling.test.ts src/Domain/season src/Domain/press
```

## Limitações

- Diretoria, torcida e demissão leem a tabela corrida de 96 clubes.
- Até a 12.62 ninguém caía da Série D; desde a 12.63 caem 32 para a liga de apoio.
- Os clubes novos da Série D não têm escudo (brasão de cores).
- Os dias de folga dos jogos do mata-mata não são semeados na criação da temporada (as datas existem, os confrontos não).

## Calendário da CBF (12.62)

Spec `docs/superpowers/specs/2026-12-11-brazil-calendar-estaduais-design.md` (entrega A). As quatro séries têm as datas
da CBF em `src/example_data/leagueSchedules.json`: Série A 01-27 a 12-01, com rodadas só às quartas e quintas até 03-07
(`midweekUntil`, `generateLeagueCalendar`: os estaduais ocupam os fins de semana); Série B 03-20 a 11-27; Série C 04-04 a
10-31; Série D 04-04 a 09-12. Carreiras em ligas de ano civil começam em 06/01 (`careerStartFor`). A Copa do Brasil com
128 clubes e a Supercopa do Brasil estão em `.claude/rules/game/cups.md`; as janelas fixas do Brasil em
`.claude/rules/game/transfer-windows.md`. `bun scripts/serie-d-season.ts` confere tudo numa temporada (janelas de cada
competição, a Série A sem fim de semana até 03-07, nenhum clube com dois jogos no dia, a copa com 128 clubes e campeão,
a Supercopa jogada).

## Estaduais (12.63)

Abaixo da Série D fica a liga de apoio `brazil_estaduais` (nível 5, 120 clubes, sem jogos): na virada caem 32 da
Série D (5º e 6º de cada grupo) e sobem 32 da liga de apoio, pelo resultado de cada um no estadual. Os 27 estaduais
(`est_<uf>`) jogam de 01-10 a 03-07. Ver `.claude/rules/game/estaduais.md`.
