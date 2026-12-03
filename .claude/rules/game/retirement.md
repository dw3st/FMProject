# Aposentadoria e craque renascido

Spec: `docs/superpowers/specs/2026-10-01-retirement-reborn-design.md`. Etapa 11b do `docs/ROADMAP.md`, versão **2.4**.
Visual: `.claude/rules/ui-standard.md`.

## Regra

- Na virada de cada país (`advanceDay`, passo 7b, depois do calendário novo e antes das expirações de
  contrato do passo 8) todo jogador de elenco com idade >= 34 e todo livre (`freeAgents.json`) com idade + 1
  >= 34 passa pelo sorteio de aposentadoria. Quem se aposenta sai do mundo; o registro mínimo vai para
  `saves/{id}/retired.json`. A reposição do passo 8 cobre os mínimos por linha.
- Sem migração (protótipo): `retired.json` ausente = lista vazia.

## Modelo (`src/Domain/retirement/`)

| Arquivo | Papel |
|---|---|
| `retirementConfig.ts` | Constantes (`RETIREMENT`) |
| `retirement.ts` (+ teste) | `retireChance`, `retires`, `buildWorldLevels`, `levelPercentile`, `processRetirements`, `expireOffers`, `generateReborn` |
| `rebornMult.ts` | `rebornDpMult` (separado para não criar ciclo com `youth.ts`) |

```
chance = base(idade) x (1,3 - 0,6 x percentil)  limitada a [0, 1];   >= 40: sempre 1
base   = 34: 0,10 · 35: 0,25 · 36: 0,45 · 37: 0,65 · 38: 0,85 · >= 39: 1,0
```

- `percentil` = fração dos jogadores do mundo, da mesma linha (GK/DEF/MID/FWD), com overall estritamente
  menor. O sorteio é determinístico: `seedFrom(save:jogador:ano:retire)`. Livres usam a idade + 1.
- `closedLogs`: o `seasonLog` do elenco já foi zerado pela virada; os jogos e gols da inbox vêm do
  `archive.playerLogs` de cada liga fechada na mesma virada.
- `RetiredPlayer` (`playerTypes.ts`): `id, name, nationality, positions, preferredFoot, profile, retiredOn,
  squadId, age, wasWorldClass, statsAtRetirement, appearances, goals, rebornOffer?`.
- DAL: `readRetired`/`writeRetired` (`getRetired`/`writeRetired` no `SaveService`), bufferizado como
  `freeAgents`. Tiradas do `tactics.lineup` (o id vira "" para os demais manterem o slot) e da `playerSellList` do clube do jogador.

## Inbox `retirement`

`RetirementInboxMessage` (`kind: "retired" | "reborn"`), enfileirada em `deferredRetirementMessages` e
gravada depois do `clearInbox`. Uma mensagem por aposentado do clube do jogador; classe mundial gera
`reborn` (a mesma mensagem, com Aceitar / Recusar) em vez de `retired`.

## Craque renascido

- **Classe mundial:** aposentado do clube do jogador no top 50 do mundo por overall no momento da virada
  (inclui qualquer estrela dourada, que é top 25). Recebe `rebornOffer: "pending"`.
- A oferta vale até a próxima virada do país do jogador (`expireOffers` no passo 7b: `pending` vira `expired`).
- Rotas (`rebornRoutes.ts`, dono do save + `withSaveLock`): `GET /api/saves/:id/reborn` (ofertas pendentes) e
  `POST /api/saves/:id/reborn/:retiredId` `{ accept }`. `409 offerClosed` se não está pendente; `400
  youthFull` se a base já tem `YOUTH.MAX_SIZE` (18).
- **Aceitar** (`generateReborn`): novo id `reborn_<id>_<ano>`, mesmo nome, nacionalidade, posições, pé e perfil;
  17 anos; um único deslocamento somado a todos os atributos originais (a forma relativa preservada) até o
  `weightedScore` bater média da linha do clube - 0,8 (limitada a 1,5-8); contrato de base (3 anos). Entra em
  `squad.youth` com `reborn: { fromId }`.
- **Crescimento:** `rebornDpMult` = 1,3 enquanto idade < 23, aplicado no treino da base (`developYouthSeason`), no
  treino diário e nas partidas (`dailyTraining.ts`, `matches.ts`). Vale pela idade (< 23). Reborn não é dispensado da base aos 19: fica até os 23 ou até ser promovido (`youth.ts`).
- Badge `RebornBadge` (estrela `chart-5` + "Renascido") no elenco, na ficha e na base.

## Testes e smoke

```
bun test src/Domain/retirement src/backend/reborn.routes.test.ts
```

`bun scripts/season-rollover-smoke.ts`, seção "Aposentadoria": houve aposentadorias, registros coerentes (idade
>= 34, ids únicos, ninguém aposentado em elenco/base/livres), ninguém com 40+ nas ligas viradas nem nos livres,
mensagem na inbox para cada aposentado do clube do jogador, e um caminho forçado de renascido aceito pela rota
(17 anos, contrato, na base, oferta `accepted`).


## Livres: sorteio uma vez por ano

O pool de livres só é sorteado uma vez por ano de mundo (`meta.freeAgentsRetiredYear`, `processRetirements({ processFreeAgents })`), não a cada virada de país; senão quase todo livre de 33+ se aposentaria na primeira temporada. Registros de livres têm `freeAgent: true` em `retired.json`. Erros `youthFull`/`offerClosed` da rota de oferta têm texto traduzido na `InboxScreen`.

## Personalidade (Etapa 26)

O renascido herda a personalidade do original (`personalityOf` usa `reborn.fromId`). Ver
`.claude/rules/game/personality.md`.

## Assentos (Etapa 43)

A oferta de renascido é do assento do clube (`rebornSeatId`). Ver `.claude/rules/game/multiplayer.md`.

## Lendas da lista de aposentados (7.8.7)

Report de tester. Estatísticas → Aposentados tem o filtro "Lendas" (`?legends=1`, `isLegend`: não livre e nota ao se aposentar
≥ 4,5 (`RETIREMENT.LEGEND_MIN_LEVEL`, 45 na tela) ou classe mundial — ninguém se aposenta no top 50 do mundo, então só
a classe mundial deixava a lista vazia; no mundo de 2027-09 dava ~15 de 919), com a situação de cada uma: quem a trouxe de volta, como (pontos, dinheiro, renascido) e quando
(`RetiredPlayer.legendOn` / `legendVia`). Uma lenda livre (`legendAvailable`) pode voltar para a base com 17 anos pela
regra do renascido (`legendPlayer`, id `legend_<id>_<ano>`) pagando em **dinheiro**, sem pontos:
`POST /api/saves/:id/legends/:retiredId/hire`, compensação `legendHireFee` (€2M + €4M × (nível − 4,5), entre €2M e
€10M, `RETIREMENT.LEGEND_HIRE`) no extrato (`transfer_out`, `ref.stage = "legend"`). Uma por temporada por técnico
(`AchievementsState.bought.legendMoneySeason`), separada da loja de pontos; cada lenda volta uma vez no mundo. 409
`noClub` / `alreadyBought` / `noMoney` / `offerClosed`, 400 `youthFull`; guarda de lobby. Teste:
`src/backend/legendHire.routes.test.ts`.

## Filtros da lista (7.9.3)

Reports de tester. `GET /api/saves/:id/retired` aceita `q` (nome, sem acento nem caixa, até 60 caracteres), `nation`
(nacionalidade exata) e `notable=1` (`isNotableRetiree`: lenda, ou nível ao se aposentar ≥ `RETIREMENT.NOTABLE_MIN_LEVEL`
3,5; no mundo dos testers, 250 de 1633), aplicados depois de `mine`/`legends` por `filterRetired` (`shop.ts`), e devolve
`nations` (as nacionalidades da lista antes desses filtros). Tela: chip "Só destaques" (ligado por padrão; some na aba
Lendas), busca por nome (300 ms) e seletor de país.

## Rodízio também no dinheiro (8.2.22)

Pedido do usuário. Trazer uma lenda com dinheiro só vale para quem está na lista da temporada do técnico (`legendOffer`, a mesma da loja, `achievements.md`; fora dela, 409 `offerClosed`). A aba Lendas continua listando todas, com as disponíveis primeiro e "Fora da sua lista nesta temporada" nas outras.

## Quem é lenda (8.2.23)

Report do usuário (Y. Mina, zagueiro de nota 47, era lenda). `isLegend` não usa mais um corte único de 45: nota (a maior da carreira, `peakLevel`, senão a da aposentadoria) acima do corte da linha (`LEGEND_LEVEL`, GOL 45, DEF 48, MEI 43, ATA 44, cerca dos 3% melhores de cada linha no mundo dos testers; fixo para ninguém deixar de ser lenda), classe mundial, ou carreira no jogo com nota de 40+ (`LEGEND_CAREER`: 3 títulos, seleção inclusive, 2 prêmios ou 300 jogos) ou um prêmio de melhor jogador. Super raro = `SUPER_LEVEL` por linha (cerca de 1%). `peakLevel` é atualizado na virada do país (`withPeakLevel`, `closeSeasonForPlayers`) e vai para o aposentado; quem se aposentou antes fica com a nota da aposentadoria.

## Perfil do aposentado (8.7.6)

Report do usuário. `GET /api/saves/:id/retired/:retiredId` (dono, 404 sem o registro) devolve o registro inteiro com `clubName`; na lista, "Ver perfil" abre `RetiredProfile` (rosto, bandeira, posição, pé, idade e data da aposentadoria, nível no último jogo e auge, os 13 atributos de `statsAtRetirement`, seleção e a `CareerTable`). A lista ganhou a bandeira ao lado do nome.

## Lenda pela nota precisa de carreira (8.8.1)

Report de tester (um zagueiro de nota 50, 33 jogos e nenhum título era lenda). Pela nota da posição (`LEGEND_LEVEL`) só é lenda quem também tem carreira no jogo: 150 jogos ou um título (`LEGEND_LEVEL_CAREER`, `careerInGame`). Classe mundial continua automática. Super raro (`legendRarity`) também precisa ser lenda; sem isso é comum.

## Nome da lenda renascida (8.8.36)

Report de tester, opção B do mock. Todo jogador com `reborn` (renascido aceito, lenda da loja ou trazida com dinheiro) aparece com o nome dourado e uma coroa de louros (`LegendLaurel`, pintada no FLUX, `medals/legend-laurel.png`) no Elenco, na Base e na ficha.


## Qualquer lenda livre com dinheiro (12.50)

Report de tester. Trazer uma lenda com dinheiro (Estatísticas → Aposentados → Lendas) vale para qualquer lenda ainda fora do jogo (`legendAvailable`), uma por temporada; a lista da temporada (`legendOffer`) fica só para a roleta de pontos. `GET /retired` aceita `year` (ano de aposentadoria, `filterRetired`) e devolve `years`; a tela tem o seletor "Ano de aposentadoria".

## Filtro de posição (12.54.2)

Report de tester. `GET /retired?line=GK|Defender|Midfielder|Forward` (`filterRetired`, `line`; outro valor é ignorado); chips de posição abaixo dos filtros, em Estatísticas → Aposentados e em Lendas do clube.
