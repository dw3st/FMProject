# Calendário real do Brasil e estaduais

Pedido do usuário (2026-12-08, desenho aprovado em 2026-12-11). Etapas 2 e 3 do futebol brasileiro real; a etapa 1 é a
Série D (`2026-12-08-brazil-serie-d-design.md`). Duas entregas, cada uma publicada só com o ok do usuário:

- **Entrega A (etapa 2):** calendário da CBF, Copa do Brasil com 128 clubes, Supercopa, janelas do Brasil, carreira em
  janeiro, start kits refeitos.
- **Entrega B (etapa 3):** clubes dos estaduais, 27 estaduais, entrada na Série D pelos estaduais.

Nada muda dentro da partida: `/test` e `/lab` ficam como estão.

## Fonte das datas (CBF, calendário de 2027)

Gazeta Esportiva e Diário de Goiás (09/10/2026), conferidas uma contra a outra:

| Competição | 2027 |
|---|---|
| Copa do Brasil | 06/01 a 05/12, final em jogo único; a Série A entra na 5ª fase (24/02) |
| Estaduais | 10/01 a 07/03 |
| Supercopa | 24/01 |
| Série A | 27/01 a 01/12 |
| Série B | 20/03 a 27/11 |
| Série C | 04/04 a 31/10 |
| Série D | 04/04 a 12/09 |
| Janelas de transferência | 04/01 a 02/03 e 19/07 a 10/09 |
| Datas FIFA (sem Série A e B) | 22–30/03, 07–15/06, 20/09–05/10, 08–16/11 |

Fica de fora a pausa da Copa do Mundo Feminina (24/06 a 25/07): o jogo não tem futebol feminino. As copas regionais
(Nordeste, Verde, Sul-Sudeste) também ficam de fora.

## Entrega A: calendário

### Datas por temporada

- `leagueSchedules.json`: Série A `01-27`–`12-01`, B `03-20`–`11-27`, C `04-04`–`10-31`, D `04-04`–`09-12`.
- Os anos seguintes repetem os mesmos mês e dia (o gerador já encaixa as rodadas nos dias de jogo da janela).
- Datas FIFA: já bloqueadas pelo calendário de seleções do jogo (`countryBlockedDays`); não muda.
- Dias de jogo da Série A enquanto há estadual (até 07/03): só meio de semana (quarta e quinta); depois, os de sempre.
  Regra nova no gerador de calendário: `midweekUntil` (MM-DD) na entrada da liga em `leagueSchedules.json`.

### Início da carreira e start kits

- A data de início do mundo jogável passa de 05/02 para **06/01** (primeiro dia da Copa do Brasil). Toda liga de ano
  civil começa a contar a partir daí; as europeias seguem pré-simuladas desde agosto.
- Os start kits são refeitos (pré-simulação de agosto até 06/01).
- Ligas de ano civil de outros países continuam começando em `02-05`: só o Brasil muda.

### Janelas de transferência do Brasil

As janelas do país passam a vir de uma tabela fixa por país (`WINDOWS.FIXED["Brazil"]`: 04/01–02/03 e 19/07–10/09)
em vez das datas da liga de nível 1. Outros países: a regra de hoje.

### Copa do Brasil com 128 clubes

Hoje a copa leva todos os clubes do país; com os estaduais (entrega B) seriam cerca de 290, e `planStages` recusa acima
de 256. Formato novo, só para o Brasil (`cupFormat: "brazil"`):

| Fase | Entram | Clubes | Passam |
|---|---|---|---|
| 1 | 64 clubes de fora das Séries A–C (ver abaixo) | 64 | 32 |
| 2 | os 32 + os 20 da Série C + 4 convidados (ver abaixo) | 56 | 28 |
| 3 | os 28 + os 20 da Série B | 48 | 24 |
| 4 | os 24 | 24 | 12 |
| 5 | os 12 + os 20 da Série A | 32 | 16 |
| Oitavas, quartas, semi | ida e volta | 16, 8, 4 | |
| Final | jogo único, campo neutro | 2 | |

- Fases 1 a 4 em jogo único, mando do clube de nível mais baixo (regra de hoje). Fase 5 em diante, ida e volta com
  agregado (o mecanismo das continentais, `twoLegFixtures`/`withAggregate`).
- **Os 64 da fase 1 e os 4 convidados:** os 68 clubes de fora das Séries A–C ordenados pelo nível do clube
  (`clubLevel`); os 4 melhores vão à fase 2, os 64 seguintes à fase 1. Na entrega B a ordem passa a ser: campeões
  estaduais, vices, depois o nível.
- Datas: fase 1 em 06/01, fase 5 a partir de 24/02, final em 05/12; as outras espalhadas pelos dias livres da janela pelo
  otimizador de sempre (`scheduleStageDates`, com as datas FIFA bloqueadas).
- Prêmios: a tabela atual por fase, com as fases novas no valor da fase de mesmo tamanho.
- Outros países: a copa de hoje.

### Supercopa

- Jogo único em 24/01, campo neutro: campeão da Série A × campeão da Copa do Brasil do ano anterior (os dois iguais:
  o vice da Série A). Prorrogação e pênaltis.
- Pasta `leagues/super_brazil` (meta `kind: "cup"`, um estágio `final`), gerada na virada do Brasil, fora das ligas
  ativas. Título nos pendentes (histórico, técnico), prêmio pequeno (`SUPERCUP_PRIZE`, 2% da TV média da Série A).
- Na primeira temporada (sem campeões guardados): os dois melhores da Série A pela força (`clubLevel`).

### Telas

- Ligas → aba Copa: a chave mostra em que fase cada série entra.
- Ligas → a Supercopa aparece como mais uma copa do Brasil no seletor de competições.
- Novidades (12.62) e "Em breve" atualizados.

### Testes e medição

- Puros: gerador com `midweekUntil`; formato da Copa do Brasil (entradas por fase, contagem de cada fase, byes);
  janelas fixas.
- Uma temporada brasileira inteira (`scripts/serie-d-season.ts` estendido): toda competição dentro da janela, Série A
  sem jogo no fim de semana até 07/03, Copa com 128, Supercopa jogada, nenhum clube com dois jogos no mesmo dia.
- `bun scripts/fixture-conflicts.ts --league brazil_serie_a`: pares em dias seguidos no Brasil antes e depois.

## Entrega B: estaduais

### Clubes

- `data_process/curated/brazilEstaduais.json`: os clubes reais da primeira divisão de cada estadual de 2026 que não
  estão nas Séries A–D (estimativa: 120 a 150). Mesmo formato do arquivo da Série D (id `br_<slug>`, nome, sigla,
  cidade, estado, duas cores, estádio), estado em `clubStates.json`.
- Elencos gerados pelo `buildSerieDSquad`, com o nível de cada linha a 0,85 × o da Série D. Finanças: 0,8 × o mínimo da
  Série D × a razão de receita do nível 5 para o 4 (nova entrada em `TIER_BROADCAST_MULT`).
- Escudos: busca no TheSportsDB como na Série D, cada par revisado à mão.
- `bun scripts/brazil/applyEstaduais.ts` na cadeia de regeneração, depois do `applySerieD.ts`.

### Liga de apoio

- `brazil_estaduais`: nível 5 da pirâmide do Brasil, guarda os clubes que só jogam estadual. Formato `pool`: entra nas
  ligas ativas (virada, contratos, idade, finanças como qualquer liga), mas não gera rodadas nem tabela própria.
- Novo jogo: aparece como "Estaduais" entre as ligas do Brasil; o técnico pode escolher um desses clubes.

### Competições estaduais

- 27 competições `est_<uf>`, fora das ligas ativas (como as copas). Participantes: os clubes do estado nas Séries A–D e
  na liga de apoio. Estados com mais de 16 clubes: os 16 de maior nível (A–D sempre entram); estados com menos de 8:
  todos os do estado.
- Formato único dentro das 11 datas (10/01 a 07/03, fins de semana):
  - até 12 clubes: turno único;
  - mais de 12: dois grupos em turno único, cruzamento entre grupos (A1 × B2…) na semifinal;
  - os 4 primeiros (ou os 2 de cada grupo) jogam semifinal e final em ida e volta, com agregado.
  - Quando o turno único não cabe nas datas que sobram (11 − 4), dois grupos.
- Geradas na virada do Brasil (dezembro), para a temporada de janeiro. Tabela por grupo calculada sob demanda
  (`groupTable`), mata-mata pelo mecanismo da Série D (`advanceGroupsKnockout`).
- Sempre no quickSim, salvo jogo de clube com assento (regra de sempre).
- Efeitos: fôlego, carga, lesões e cartões como jogo oficial (suspensão cumprida só no estadual); título do estadual nos
  pendentes (histórico do clube e do jogador), 20 pontos de técnico (`STATE_TITLE_POINTS`), diretoria +4 e torcida +6
  no título; prêmio de participação e de campeão pequenos (`ESTADUAL_PRIZE`).
- Inscrição: a regra da liga do clube (elenco inteiro no Brasil).

### Entrada na Série D

- Na virada do Brasil: os 2 últimos de cada grupo da Série D (32 clubes, pela tabela do grupo) descem para a liga de apoio.
- Sobem os 32 melhores clubes da liga de apoio no estadual do ano, por vagas por estado: 1 por estado e as 5 restantes
  para os estados com mais clubes na liga de apoio. Dentro do estado, pela colocação final do estadual (campeão, vice,
  semifinalistas, depois a tabela).
- Os 4 rebaixados da Série C continuam indo para a D. A Série D fica com 96.
- Estado sem clube da liga de apoio no estadual: a vaga dele vai para o estado seguinte da lista.

### Telas

- Ligas → aba **Estadual** (só com o país Brasil): seletor de estado, tabela (ou grupos), chave e campeão.
- Painel e calendário: os jogos do estadual do clube do jogador, como a copa.
- Prévia: "Estadual · rodada N" ou a fase.
- Inbox: título do estadual, classificação para a Série D.

### Testes e medição

- Puros: formato do estadual (grupos, datas, cruzamentos), vagas por estado, quem cai da D.
- Temporada inteira: 27 estaduais jogados, um campeão por estado, Série D com 96 depois da virada, 32 trocas.
- Motor × quickSim nos jogos da liga de apoio (40 jogos), só registro.

## Limitações

- Copas regionais e a pausa do futebol feminino fora.
- Formato único de estadual, não o de cada federação.
- Estados com muito mais clubes reais que 16 ficam com os 16 mais fortes.
- Clubes abaixo da primeira divisão estadual não existem.
