# Série D do Brasileirão (etapa 1 de 3 do futebol brasileiro real)

Pedido do usuário (2026-12-08): estaduais, Série D e o calendário real do Brasil. Três etapas, cada uma publicada à parte:
1. Série D com os clubes que faltam (este documento).
2. Calendário real do Brasil (datas da CBF de 2027, Série A sem datas FIFA, Copa do Brasil com 128 clubes, Supercopa,
   carreira começando em janeiro, start kits refeitos).
3. Estaduais (27, um por estado) e a entrada na Série D pelos estaduais.

## Clubes

- Os 96 clubes da Série D de 2026 (lista oficial da CBF). Os que já existem no mundo ficam como estão.
- Cerca de 90 clubes novos em `data_process/curated/brazilSerieD.json`: id `br_<slug>`, nome, sigla, cidade, estado,
  duas cores. Escudo: o brasão gerado das cores.
- Estádio e capacidade pelo Wikidata (CC0); sem dado, estádio da cidade com 5 a 15 mil lugares, sorteado pelo id.
- Técnico gerado (nome do livro de nomes do Brasil).

## Elencos e finanças

- 26 jogadores por clube (GK 3, DEF 8, MID 8, FWD 7), 18 a 34 anos, nomes do livro de nomes do Brasil, posições e
  atributos pela mesma receita dos jovens gerados (`statsFor`), atributos mentais derivados.
- Nível: a média da linha da Série C menos o mesmo degrau que separa a C da B (medido sobre o mundo), com ruído por
  jogador. Conferido no motor: gols e notas da Série D na faixa das ligas de nível parecido.
- Finanças: o piso de clube promovido (`PROMOTED_INCOME_FLOOR`) aplicado ao mínimo da Série C e escalado pelo
  multiplicador de tier 4 (`TIER_BROADCAST_MULT`).
- Gerado por `scripts/brazil/applySerieD.ts` (lógica pura em `scripts/brazil/serieD.ts`, com teste), na cadeia de
  regeneração do mundo depois de `applyMentalAttributes`; determinístico pelo id.

## Liga

- Uma liga só, `brazil_serie_d`, nível 4 da pirâmide do Brasil, 96 clubes.
- Formato novo de liga `groups_knockout` (`LeagueSeasonMeta.format`):
  - 16 grupos regionais de 6 (estados próximos juntos, sorteio determinístico por temporada), turno e returno, 10
    rodadas; tabela por grupo (pontos, saldo, gols, confronto direto);
  - os 4 primeiros de cada grupo (64) vão ao mata-mata em ida e volta: 32 avos, 16 avos, oitavas, quartas, semifinal,
    final (o melhor colocado decide em casa), reaproveitando o mata-mata das continentais (`twoLegFixtures`,
    `withAggregate`, `tieWinner`);
  - campeão = vencedor da final.
- Acesso: sobem os 4 semifinalistas; a Série C rebaixa 4. Ninguém cai da Série D nesta etapa (na vida real os clubes
  entram e saem pelos estaduais: etapa 3).
- Diferença da vida real: até 2028 sobem 6 (a Série C cresce); aqui a Série C fica com 20 e sobem 4.
- Datas: as do calendário de hoje (como as outras séries); as reais vêm na etapa 2.
- Premiação, histórico, prêmios de fim de temporada, técnicos e diretoria pelas regras de liga de sempre.

## Telas

- Ligas → Tabela da Série D: os 16 grupos e, depois deles, a chave do mata-mata (os componentes da Champions).
- Novo jogo: a Série D entre as ligas do Brasil.

## Mundos existentes

- Start kits refeitos com a Série D.
- Mundo em andamento sem a Série D (o dos amigos): os 96 clubes são criados na próxima virada do Brasil, antes do
  plano de acesso e rebaixamento, e recebem os 4 rebaixados da Série C. Antes disso nada muda; a pirâmide ignora um
  nível cuja liga não existe no save.

## `/test`, `/lab`

Sem mecânica nova de partida: nada a exibir. O quickSim joga a Série D como qualquer liga (medido contra o motor).

## Testes

- Puros: geração dos clubes e elencos, montagem dos grupos, tabela por grupo, chave do mata-mata, avanço de fase,
  semifinalistas promovidos.
- Integração: uma temporada da Série D jogada no avanço do dia (grupos, mata-mata, campeão, 4 sobem, 4 descem da C);
  um save sem Série D ganha a liga na virada do Brasil.
