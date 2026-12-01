# Negociação, cláusula de venda futura e empréstimos

Spec: `docs/superpowers/specs/2026-10-04-negotiation-loans-design.md`. Etapa 21 do `docs/ROADMAP.md`, versão
**3.7**. Visual: `.claude/rules/ui-standard.md`. Mercado da IA: `.claude/rules/AI-clubs/transfer-needs.md`.

## Regra

- **Compra:** a IA responde a uma oferta do jogador com **aceita**, **contraproposta** ou **recusa**
  (`respondToOffer`). Contraproposta é a menor taxa que leva o `decisionScore` a 0,8 (inverso da fórmula de
  `evaluateTransferOffer`), arredondada para cima (€0,1M abaixo de €10M, €1M acima), nunca abaixo da oferta.
- **Paciência:** 3 rodadas por jogador por dia; uma oferta abaixo de 60% do valor (já contando a cláusula)
  encerra a conversa por 14 dias (`insulted`). Aceitar a contraproposta do dia (mesma cláusula) sempre passa.
- **Cláusula de venda futura (`RosterPlayer.sellOn`):** 10/20/30% oferecidos ao vendedor na compra, ou pedidos
  pelo jogador numa venda para a IA. Para a IA, cada 10% vale 4% da taxa (6% com jogador ≤ 23). Paga na próxima
  venda com taxa do jogador, por qualquer comprador: o vendedor recebe `taxa − parte`, o dono da cláusula recebe
  a parte (humano no extrato, IA na verba de transferências com o mesmo teto de `applyAITransferSale`). Some
  depois de paga; a venda pode gravar uma cláusula nova.
- **Vendas do jogador:** a lista de venda não vende sozinha. Um clube da IA cuja necessidade cobre a linha do
  jogador (faixa de nota ±0,5) manda uma **proposta** (`MarketBid`, 5 dias de validade) para a inbox; às vezes com
  cláusula de 10/20% para o jogador. Raramente (3%/dia) um clube maior (tier HIGH/ELITE, elenco mais forte) faz
  proposta pelo melhor jogador fora da lista. O jogador aceita, recusa ou contrapropõe (taxa + cláusula pedida):
  a IA aceita até o teto (`min(verba, priceCap, valor × 1,25)`, menor com cláusula), responde uma vez com o teto
  e, numa segunda contraproposta acima dele, desiste (409 `noRounds`).
- **Preço pedido (#88, `SellCandidate.askingPrice`):** ao colocar à venda o jogador define um preço (padrão = o
  valor de mercado, `playerMarketValue`, no mínimo €0,1M; passos de €0,1M abaixo de €10M e €1M acima, arredondado
  para cima; piso `0,3 × valor`, `askingFloor`). Preço igual ao valor não é gravado ("No valor"): acompanha o valor
  quando ele muda (evolução, idade). Pôr preço num jogador listado só pelo pedido de transferência (`requested`) vira
  listagem manual (o flag sai; o pedido retirado não o tira mais da lista). Com
  `r = preço / valor` (`src/Domain/negotiation/askingPrice.ts`, constantes em `NEGOTIATION.ASKING`):
  - **r < 1:** chance extra diária de proposta de `freqMult − 1`, `freqMult = min(2, 1 + 2 × (1 − r))`; faixa de
    nota da necessidade ±(0,5 + min(0,5; 2,5 × (1 − r))); o clube precisa poder pagar `0,9 × preço`
    (`DISCOUNT_AFFORD`), e quem não pode (verba, teto do tier, folha) passa a vez ao próximo, até 2 clubes
    (`DISCOUNT_TRIES`); a proposta abre em `preço × (0,95..1,0)` e o teto é o preço.
  - **r > 1:** a escolha diária do jogador só passa com chance `r^−2`; o clube precisa caber o valor; abre em
    `valor + (preço − valor) × (0,2..0,7)` e o teto é o preço (contraproposta até ele).
  - **r = 1 ou sem preço:** exatamente as propostas de antes (teste com o mesmo `rng`). Tudo continua limitado
    por verba, teto do tier, folha, janela, `MAX_PER_PLAYER` e `MAX_PENDING`; a cláusula de venda futura desconta a
    abertura como antes. O pedido de transferência por moral usa o mesmo preço (sem preço, o valor), a chance dele
    × `freqMult`, e o teto do vendedor LOW nunca passa do teto do preço.
  - Medição: `bun scripts/asking-price-measure.ts [sementes] [dias]` (ver "Medição do preço pedido").
- **Empréstimo, pedir (jogador ← IA):** duração até o fim da temporada da liga do jogador (da próxima, se faltam
  menos de 60 dias; nunca além do contrato), % do salário pago (0–100) e taxa opcional. A IA só empresta quem não
  é titular do XI automático 4-3-3 e é ≤ 23 anos, está na lista de venda dela ou sobra na linha (mais que o mínimo
  + 1 depois de sair); nunca abaixo dos mínimos por linha nem com 15 jogadores. Aceita se
  `0,5 × salário pago no período + taxa ≥ mínimo`, com
  `mínimo = 0,5 × salário do período × clamp(0,75 + 0,5 × força relativa, 0,4, 1) + valor × 0,04 × max(0, força) × semanas/40`;
  senão contrapropõe a % do salário (arredondada a 10%) ou 100% + taxa. Mesma paciência da compra.
- **Empréstimo, ceder (jogador → IA):** "Colocar para empréstimo" (`market.playerLoanList`). Por dia, 35% de
  chance por jogador listado de um clube com `cover_need` na linha, elenco < 30 e folha que cabe mandar uma
  proposta (`loan_bid`: 50–100% do salário, duração como acima). Aceitar ou recusar.
- **Emprestado (`RosterPlayer.loan`):** fica no elenco do clube que pegou, joga normalmente, entra na folha só com
  a parte combinada (`clubWage`/`squadWeeklyWages`); o clube de origem paga o resto (o extrato do jogador soma a
  parte dele na linha `wages`, `parentLoanWages`). Não pode ser vendido, emprestado, posto à venda nem renovado
  (400 `onLoan`); o mercado da IA o ignora. Volta na data (checado todo dia, antes do mercado) e na virada do país
  do clube que o tem (passo 7a, com a mesma folga de 60 dias dos contratos, antes da aposentadoria e das
  expirações). A linha de histórico no clube emprestado ganha `loan: true` ("(empréstimo)").
- **Mínimos do elenco do jogador:** uma venda ou um empréstimo aceito pela inbox nunca deixa o clube do jogador com
  14 ou menos, sem outro jogador na posição ou abaixo dos mínimos por linha (409 `squadDepth`); esses jogadores nem
  recebem propostas.
- **Teto de 30:** os cedidos por empréstimo contam no teto do clube do jogador (compra, livre, promoção da base,
  pedir empréstimo — `humanRosterSize`). Na volta, um clube da IA acima de 30 dispensa o pior para os livres, e o
  clube que devolve abaixo de um mínimo por linha é reposto (`refillSquad`; o jogador humano só recebe jovens).
- **Contrato de um cedido:** o jogador renova o próprio emprestado (a rota acha o jogador por `market.loans` e grava
  no elenco de quem o tem). Na virada do país do clube de origem, um empréstimo cujo contrato acaba dentro da folga de
  60 dias também volta antes das expirações. Emprestado não se aposenta no clube que o pegou (se aposenta no dele).
- **Proposta aceita de empréstimo:** a folha da IA é conferida de novo no aceite (`passesWageGate` da parte dela).
- **Inbox:** propostas ainda vivas são reenviadas depois do `clearInbox` da virada do país do jogador.
- **Cláusulas a receber (`sellOnHeld`):** saem quando pagas (inclusive ao recomprar o jogador), quando ele se aposenta
  ou sai livre (`toFreeAgent` também apaga `sellOn` e `loan`).
- **IA × IA:** nunca empresta. Sem migração (protótipo).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/Domain/negotiation/negotiationConfig.ts` | Todas as constantes (`NEGOTIATION`) |
| `src/Domain/negotiation/negotiation.ts` | `respondToOffer`, cláusula (`sellOnValueFraction`, `sellOnOwed`), arredondamento, conversa (`talkGate`, `recordRound`, `pruneTalks`), `respondToHumanCounter` |
| `src/Domain/negotiation/loans.ts` | `loanUntil`, `loanAvailability`, `loanMinimum`, `respondToLoanRequest`, `buildAiLoanBid`, `squadsAfterLoanStart/End`, `dueLoans`, `parentLoanWages` |
| `src/Domain/negotiation/bids.ts` | `buildAiTransferBid`, `generateBidsForHuman`, `liveBids` |
| `src/Domain/negotiation/askingPrice.ts` (+ teste) | Preço pedido: `askingRatio`, `askingFreqMult`, `askingBandExtra`, `askingOpening`, `parseAskingPrice`, `stepAskingPrice`, `playerMarketValue` |
| `src/GameInterface/Negotiation/AskingPriceModal.tsx` | Campo do preço pedido (ficha e lista de venda) |
| `src/Domain/negotiation/negotiation.test.ts` | Testes puros |
| `src/Domain/transfer/transferAcceptance.ts` | `saleContext`, `saleDecisionScore`, `feeForSaleScore`, `squadDepthBlocked` (compartilhados com `evaluateTransferOffer`); `squadsAfterAcceptedTransfer` derruba `sellOn`/`loan` e grava a cláusula nova |
| `src/Domain/transfer/marketRotation.ts` | `dailyMarketTick` gera as propostas (`newBids`) no lugar do antigo `tryMatchPlayerSellList` e preserva os campos novos do mercado |
| `src/backend/negotiationWorld.ts` | E/S: `startLoan`, `returnDueLoans`, `completeHumanSale`, `settleSellOn` |
| `src/backend/negotiationRoutes.ts` | Rotas (abaixo) |
| `src/backend/transfers.ts` | Compra com conversa, cláusula e pagamento da cláusula antiga |
| `src/backend/FinancialService.ts` | `executeTransferFee(..., { sellOn, loan, playerName })`, `paySellOnReceiver` |
| `src/backend/advanceDay.ts` | Volta dos empréstimos (dia e virada), propostas na inbox, cláusula paga em venda IA × IA, parte do salário dos emprestados |
| `src/GameInterface/Components/PlayerOfferModal.tsx` | Modal "Negociação": abas Transferência e Empréstimo, rodadas, paciência, cláusula |
| `src/GameInterface/Negotiation/*` | `BidCard` (inbox), `NegotiationHistory`, `NegotiationOverview` (empréstimos, cláusulas, propostas), `ListToggles` (venda/empréstimo na ficha) |
| `src/GameInterface/Components/LoanBadge.tsx` | Selo "Emprestado" (elenco, ficha) |

## Dados

- `RosterPlayer.sellOn?: { clubId, clubName, pct }`, `RosterPlayer.loan?: { fromClubId, fromClubName, until, wageShare }`.
- `MarketState` (`market.json`): `playerLoanList`, `pendingBids: MarketBid[]`, `talks: Record<"transfer:<id>"|"loan:<id>", NegotiationTalk>`
  (rodadas do dia, contraproposta, `closedUntil`, histórico), `loans: ActiveLoan[]` (todo empréstimo que envolve o
  clube do jogador, para a volta, a folha e a tela; continua valendo depois de uma troca de clube),
  `sellOnHeld` (cláusulas do jogador a receber). Uma troca de clube (`jobWorld`) limpa listas, propostas, conversas e
  cláusulas; os empréstimos ativos seguem até a data.
- Extrato: `transfer_in`/`transfer_out` com `ref.stage = "sell_on"` (cláusula recebida/paga) ou `"loan_fee"`;
  `ledgerText` → `sellOnIn`/`sellOnOut`/`loanFeeIn`/`loanFeeOut`.
- Inbox `transfer` (`TransferInboxMessage`): `bid`, `loan_bid`, `loan_back` (um emprestado voltou ao clube dele),
  `loan_home` (um seu voltou), `sell_on`. Gravadas depois do `clearInbox` do dia.

## Rotas (todas com `requireSaveOwner`; as de escrita com `withSaveLock`; sem clube → 409 `noClub`)

| Rota | Faz |
|---|---|
| `POST /api/saves/:id/transfers { playerId, fromSquadId, fee, wage, years, sellOnPct? }` | Compra: `{ response: accept\|counter\|reject, talk, record? }`; 409 `talksClosed` / `noRounds`; 400 `onLoan` |
| `GET /api/saves/:id/negotiation` | Propostas vivas, empréstimos, lista de empréstimo, cláusulas a receber |
| `GET /api/saves/:id/negotiation/:playerId?kind=transfer\|loan` | Conversa do dia (ou encerrada) |
| `POST /api/saves/:id/bids/:bidId { action: accept\|reject\|counter, fee?, sellOnPct? }` | Responde uma proposta; 409 `offerClosed` (vencida, sumida, clube sem verba/folha/vaga), `noRounds` |
| `POST /api/saves/:id/loans { playerId, fromSquadId, wageShare 0..100, fee }` | Pede empréstimo: `{ response, talk, until }` |
| `GET/POST /api/saves/:id/loan-list { playerId }` | Lista de empréstimo (alterna) |
| `GET/POST /api/saves/:id/sell-list { playerId, askingPrice? }` | Sem `askingPrice`: alterna. Com `askingPrice` (número entre `0,3 × valor` e €2 bi): coloca à venda a esse preço ou só atualiza o preço (nunca tira da lista); `null` ou o próprio valor = "No valor". 400 `invalidPrice`, `not your player`, `onLoan`; 409 `noClub` |

## Telas

- **Negociação** (`PlayerOfferModal`, botão "Fazer oferta" da ficha, do elenco e do olheiro): abas Transferência
  (taxa, cláusula 0/10/20/30%, contrato) e Empréstimo (% do salário, taxa); rodadas do dia e paciência; botão para
  aceitar a contraproposta.
- **Ficha do seu jogador:** "Colocar à venda" / "Colocar para empréstimo" (`ListToggles`). Emprestado: selo, sem botões.
- **Inbox:** cartão de proposta (Aceitar, Contrapropor, Recusar; empréstimo sem contraproposta).
- **Elenco:** selo "Emprestado"; aba "Emprestados" (cedidos e recebidos).
- **Transferências:** aba "Empréstimos" (propostas, cedidos, recebidos, cláusulas a receber).

- **Preço pedido (#88):** "Colocar à venda" na ficha abre o campo do preço (valor de mercado como referência, −/+ no
  passo, nunca abaixo do mínimo, "Usar o valor", texto do efeito: abaixo = propostas mais rápidas, acima = menos
  propostas; texto inválido ou abaixo do mínimo desliga Salvar com aviso); listado, o botão "Pedido €X" ou
  "No valor · €X" edita o preço. Na aba de transferências a lista de venda mostra o pedido e a % do valor (ou
  "No valor · €X", calculado na hora), com "Preço".
- **Janela de oferta (8.2.16, report de tester):** na aba Transferência, quatro números no topo: valor de mercado, quanto o clube pode pagar, nível (com o nível da mesma linha do clube, `starterLineLevel`) e salário pedido. A taxa abre no valor estimado e vai até min(saldo, 3 × valor, no mínimo €10M) (`transferOfferRange`, `offerRange.ts`); até aqui saía de uma fórmula anterior à 4.5. A linha do contrato mostra a folha antes e depois.

## `/test`, `/lab`

Sem efeito de partida: nada a exibir.

## Testes e smoke

```
bun test src/Domain/negotiation src/backend/negotiation.routes.test.ts src/Domain/transfer
```

`scripts/season-rollover-smoke.ts`, seção "Negociação": dois reservas na lista de venda e um na de empréstimo no
começo; propostas chegam pela inbox e nunca vendem sozinhas; uma compra com contraproposta (cláusula de 10% para o
vendedor); a venda dele por uma proposta da inbox com contraproposta pedindo 20% (a cláusula de 10% vai para o
primeiro clube); a revenda paga os 20% do jogador (`transfer_in` `sell_on`); um empréstimo de ida e um de volta que
voltam na data pelo avanço do dia, com as mensagens.

## Limitações

- A IA de origem não paga a parte do salário de quem emprestou ao jogador (clubes da IA não têm caixa); só a folha
  dela deixa de contar o jogador.
- "Titular" para empréstimo é o XI automático 4-3-3, não a formação escolhida pela IA na temporada.
- A conversa é por dia de jogo, não por janela de transferências (não há janelas).

## Etapa 25 (4.0): janela, rival e pré-contrato

Detalhes em `.claude/rules/game/transfer-windows.md`.

- **Janela:** compra, pedir empréstimo e responder proposta (aceitar/contrapropor) exigem a janela aberta do **comprador**
  (409 `windowClosed { opensOn }`); as propostas da IA vencem no fecho da janela do comprador; conversas caem quando a
  janela do jogador fecha.
- **Propostas pelos jogadores do humano (D6):** até 2 vivas por jogador, de clubes diferentes; só de compradores com
  janela aberta.
- **Disputa:** rivais da IA (`market.rivalBids`) impõem um piso (taxa rival × 1,05) e o jogador escolhe o clube
  (`preferenceScore`); no prazo, o rival compra (`lost_to_rival`). `respondToOffer` ganhou o caso
  `prefers_rival` na rota.
- **Pré-contrato (D2):** `POST /pre-contracts`, `market.preContracts`, chegada no passo 8a da virada do país do clube
  de origem.

## Personalidade (Etapa 26)

`respondToOffer({ ..., buyer })`: o score do vendedor IA ganha `+0,10 × t_ambição` com comprador de tier maior e
`−0,10 × max(0, t_lealdade)`; a contraproposta usa o mesmo score. Compra, livre e pré-contrato podem ser recusados
por `smallerClub`. Ver `.claude/rules/game/personality.md`.

## Medição do preço pedido

`bun scripts/asking-price-measure.ts 40 60` (mundo inteiro, clube humano da Premier League, um jogador comum de cada
linha listado sozinho, 60 dias de janela aberta, 10 clubes renovam as necessidades por dia, 40 sementes). "ignorar" =
as propostas ficam pendentes até vencer (no máximo 2 vivas por jogador); "recusar" = recusadas no mesmo dia.

| Jogador | r | propostas (ignorar) | propostas (recusar) | taxa / valor | 1ª proposta (dia) |
|---|---|---|---|---|---|
| Zagueiro 5,31 | 1,0 | 12,6 | 19,3 | 0,83 | 2,3 |
| | 0,8 | 14,2 | 22,0 | 0,75 | 1,9 |
| | 1,2 | 6,7 | 8,4 | 1,06 | 4,3 |
| Meia 5,27 | 1,0 | 14,5 | 21,3 | 0,86 | 1,6 |
| | 0,8 | 18,0 | 45,1 | 0,74 | 0,8 |
| | 1,2 | 8,2 | 9,2 | 1,05 | 4,8 |
| Atacante 5,17 | 1,0 | 10,2 | 12,7 | 0,91 | 3,4 |
| | 0,8 | 14,0 | 21,8 | 0,75 | 1,4 |
| | 1,2 | 8,0 | 9,2 | 1,06 | 3,6 |

A taxa média fica abaixo do preço pela cláusula de venda futura (25% das propostas abrem mais baixo) e, com r > 1,
porque a proposta abre entre o valor e o preço (o usuário contrapropõe até o preço). Antes de exigir `0,9 × preço` de
verba com desconto, o zagueiro a 0,8 recebia 16,8 / 32,8 propostas com taxa/valor 0,71 (clubes sem verba propunham
abaixo do pedido); meia e atacante não mudaram (os compradores deles já tinham verba).

## Prêmios (Etapa 32)

O valor de mercado de um premiado sobe (`awardBoost`, ×1,10–1,15 até a próxima virada da liga dele) em todo cálculo
(`playerValueModel`: preço pedido, ofertas, rivais, aceitação). A proposta de clube maior por um jogador fora da lista
tem chance × 2 quando o elenco tem um premiado, e o alvo é ele. Ver `.claude/rules/game/awards.md`.

## Negociação do técnico (Etapa 40)

`respondToOffer({ ..., negotiation })`: nas compras do jogador a taxa que o vendedor precisa é × (1 − 5% t) pela
Negociação do técnico (`.claude/rules/game/achievements.md`); `DemandContext.negotiation` faz o mesmo com o salário pedido.

## Assentos (Etapa 43)

Listas de venda e empréstimo, propostas, conversas, empréstimos e cláusulas do humano ficam no mercado do assento (`seats/{seatId}/market.json`); a IA ignora todos os clubes humanos, e os lances pelos jogadores de um assento saem por assento. Ver `.claude/rules/game/multiplayer.md`.

Entre dois técnicos humanos as propostas de transferência e empréstimo são `SeatOffer`s do mundo (`seatOffers.json`), não esta conversa: ver `.claude/rules/game/multiplayer.md` → "Parte 4: humano × humano".

## Clube da IA no mínimo da posição (7.7, report)

Numa compra do humano, o vendedor da IA só recusa por elenco com 14 ou menos ou sem outro jogador na posição
(`humanBuyBlocked`); abaixo de um mínimo por linha ele vende e, no mesmo dia, contrata um substituto da linha
(`replaceAfterSale`: o melhor livre que cabe na folha, senão um jovem). Entre clubes da IA os mínimos continuam valendo
(`squadDepthBlocked`). Antes, como a reposição enche os elencos só até os mínimos, quase nenhum goleiro era comprável.

## Multa rescisória (8.4.4)

Report de tester. Todo jogador de clube da IA tem multa de 3 × o valor de mercado, no mínimo €1M (`releaseClause`, a rota `demand` devolve `clause`). `POST /transfers { payClause: true, fee }`: o clube não pode recusar, sem rodadas e sem rivais; janela aberta, saldo, limite do top 25 e contrato com o jogador continuam valendo (a recusa dele continua). 400 `belowClause`. Sem cláusula de venda futura. Não vale entre técnicos humanos.

## Situação do jogador na proposta (8.4.6)

Report de tester. Uma linha na negociação, na proposta recebida e na proposta entre técnicos: papel no elenco (o sugerido, `suggestedStatuses`; o escolhido só para o próprio técnico), à venda, disponível para empréstimo e, no próprio jogador, se pediu para sair. `GET /players/:id/situation?from=` (`playerSituation`, `situation.ts`). Clube da IA: a lista de venda do perfil e `loanAvailability`. Outro técnico: as listas do mercado dele. O papel sai da nota real, mesmo com o olheiro incerto: revela um pouco, como o pedido de salário.

## Resumo dos emprestados e opção de retorno (8.5)

Reports de tester. `GET /negotiation`: cada empréstimo cedido traz `report` (`loanReport`, `src/Domain/negotiation/loanReport.ts`): jogos, gols, assistências, nota, cartões e lesões somando a temporada em curso e as linhas `loan` no clube, e o OVR no início e agora, com os atributos que mudaram (`ActiveLoan.startOverall`/`startStats`; empréstimo mais antigo só mostra o OVR atual). Tela: Elenco → Emprestados. **Opção de retorno:** ao aceitar uma proposta de empréstimo da IA, `{ recall: true }` reduz a parte do salário que o clube paga em 20 pontos (`RECALL_WAGE_COST`) e grava `ActiveLoan.recall`; `POST /loans/:playerId/recall` (409 `notRecallable`, `windowClosed` com a janela do jogador fechada) traz o jogador de volta na hora, pelo mesmo caminho da data (`returnDueLoans({ recalled })`). A taxa não é devolvida. Limitação: não vale nos empréstimos pedidos pelo jogador nem nas propostas entre técnicos.

## Listado ou não na proposta (8.8.25)

Report de tester. O cartão de uma proposta da IA (`BidCard`) mostra um selo com o estado de hoje do jogador: "Listado à venda" ou "Não listado à venda" (na proposta de empréstimo, a lista de empréstimo), de `PlayerSituationLine listing`.

## Luvas e disputa de quem chega sem taxa (8.7.9)

Pedido do usuário. Lógica pura em `src/Domain/negotiation/freeSigning.ts` (`NEGOTIATION.FREE_SIGNING`), E/S em `src/backend/freeSigningWorld.ts`.

- **Luvas:** `signingBonusAsk` = valor de mercado × 25% (pré-contrato) ou 15% (livre), × (1 + 15% por clube rival), na grade de taxas. Proposta abaixo: 400 `lowBonus`. Pré-contrato: `PreContract.bonus`, pago na chegada (`applyDuePreContracts`); livre: pago na assinatura. Extrato `transfer_out` com `ref.stage = "signing_bonus"` ("Luvas: <nome>").
- **Salário:** `DemandContext.freeArrival` multiplica o pedido por 1,1 (`WAGE_PREMIUM`); a rota `demand` usa com `?pre=1` (pré-contrato) e para livres, e devolve `bonusAsk` e `rivals` (nomes).
- **Disputa:** `freeSigningRivals`: clubes da IA com necessidade na linha e faixa dele, vaga no elenco e na folha, verba para 90% das luvas, abaixo do limite do top 25; cada um entra com 60% × urgência, no máximo 2; ofertas sorteadas por jogador, tipo e semana (a mesma semana, os mesmos rivais). Ele escolhe por `freeSigningScore` = `preferenceScore` + 0,2 × luvas / pedido (até 1,5): perdendo, o pré-contrato responde `prefersRival` com o clube, e o livre 400 `prefersRival`. O rival não contrata o jogador sozinho.
- **IA:** ao contratar um livre (`freeAgentTick`), paga as luvas de livre da verba de transferências (nunca abaixo de 0). A reposição da virada não paga.
- Tela: `SigningBonusField` (`ContractTermsFields.tsx`) na aba de pré-contrato e na janela do livre.

## Contraproposta com − e + (8.8.4)

Report do usuário. A contraproposta de uma proposta da IA (`BidCard`) e a de uma proposta entre técnicos (`SeatOfferCard`) têm os botões − e + em volta da barra, no passo do preço pedido (`stepAskingPrice`); a taxa de empréstimo entre técnicos desce até 0. A Formação mostra o OVR de 0 a 100 (`attrDisplay`) na lista, na ficha e na nota da vaga.

Vender pelo Elenco (8.8.7, report de tester): na tabela do próprio elenco, a etiqueta (âmbar quando já está à venda) abre o `AskingPriceModal` ali mesmo, com a lista de venda de `GET /sell-list`.

Saldo para as luvas (8.8.9, revisão de código): contratar um livre com luvas exige o saldo (409 `noMoney`); um pré-contrato exige o saldo para as luvas dele somadas às dos pré-contratos já assinados (pagas na chegada, então podem deixar o saldo negativo se ele gastar o dinheiro antes).

## Vender abaixo do mínimo da linha (8.9.8)

Report de tester. O técnico humano vende ou empresta um jogador dele (proposta da IA, proposta entre técnicos) mesmo que a linha fique abaixo do mínimo ou sem outro jogador na posição: só o elenco de 14 ou menos trava (`humanSaleBlocked`, 409 `squadDepth`), e as propostas da IA também chegam por esses jogadores. A linha de situação da proposta avisa quantos sobram (`thinAfterSale` → `PlayerSituation.thinAfter`). A IA vendendo mantém os mínimos (`squadDepthBlocked`); a rescisão amigável não mudou.

## Troca com dinheiro (9.4)

Desenho aprovado pelo usuário (report de tester). `POST /transfers { ..., swapPlayerId, fee }`: um jogador do clube humano entra na compra de um jogador da IA. O vendedor conta o jogador pelo valor de mercado (`swapValue`, `src/Domain/negotiation/swap.ts`), × 0,8 sem necessidade dele na linha (perfil de necessidades do mercado), e decide sobre o total (dinheiro + jogador) com a regra de sempre (`respondToOffer`, conversa, rivais e contraproposta no total; a resposta traz `swapValue`). O dinheiro pode ser zero ou negativo (o clube da IA paga), com o total acima de zero. Recusas (`swapRefusal`, 400): `swapInvalid`, `swapOnLoan`, `swapWage` (a folha da IA sem o alvo não cabe o salário dele), `swapBudget` (a verba da IA não cobre a diferença), `invalidCash`; 409 `sellerWindowClosed` (a janela do país do vendedor também precisa estar aberta). Sem multa rescisória junto. No aceite, a compra paga só o dinheiro positivo e a volta é uma venda do humano (`completeHumanSale`, contrato da IA, histórico, diretoria, escalação) pelo dinheiro negativo. Tela: `SwapField` na aba Transferência (`PlayerOfferModal`): jogador, "Eu pago / Eu recebo / Só a troca" e o valor; o histórico da conversa mostra os totais. Testes: `src/Domain/negotiation/swap.test.ts`, `src/backend/swap.routes.test.ts`.

## Comprar o jogador emprestado ao seu clube (9.9)

Report do usuário. Um jogador emprestado ao clube do jogador por um clube da IA (`loanedInFrom`, `loans.ts`) pode ser comprado do clube dono: `POST /transfers` com `fromSquadId` = o clube dono acha o jogador no elenco do comprador, não conta o teto nem o top 25 (ele já está lá), e no aceite o empréstimo acaba sem notícia (`squadsAfterLoanEnd`, a linha sai de `market.loans`) e a compra segue; ele fica com a adaptação, a moral e o papel que tinha. `POST /pre-contracts` e `GET /demand?from=` aceitam o mesmo caso. Ficha: `LoanedInCard` (empréstimo, contrato com o clube dono, a parte do salário, o que dá para tentar) e o botão "Oferta ao <clube>".

## Quanto o clube pagou, na proposta (10.7)

Report do usuário. A linha de situação de uma proposta por um jogador do próprio técnico (`PlayerSituationLine` com `listing`: proposta da IA e proposta entre técnicos) ganhou uma segunda linha: quanto o clube pagou por ele e quando (`paidFor`, `situation.ts`, do `RosterPlayer.arrival` neste clube: taxa, multa, livre, pré-contrato, base) e o valor de mercado de hoje (`playerMarketValue`). A rota `situation` só devolve `paid` e `value` para o jogador do próprio assento. Quem chegou antes da 8.4.4 não tem o registro: só o valor de mercado.

## Quem é o jogador, na proposta (12.6)

Report do usuário. A proposta da IA e a proposta entre técnicos mostram no topo um cartão do jogador (`PlayerSituationLine withCard`): rosto, nome com link para a ficha, posição, bandeira, idade e, só para o próprio jogador, o OVR. Vem de `card` na rota `situation`.

## Empréstimo barato e o filtro do olheiro (12.17)

Report de tester. `LOAN.SHARE_MIN` 0,4 → 0: a parte do salário que o clube de origem quer cobrir é `0,75 + 0,5 × força relativa` sem piso (1,5 abaixo da média do elenco = 0; 1 abaixo = 25%; o médio continua 75%). Só muda o que o humano paga ao pedir emprestado (a IA não empresta à IA). `minLoanWageShare(player, parent)` (`loans.ts`, com teste) dá a menor parte aceita sem taxa (igual para qualquer duração; acima de 1 = só com taxa); a busca do olheiro guarda em `DisplayPlayer.loanShare`, e com "Aceitam empréstimo" ligado os chips "Pagando do salário no máximo" (Qualquer, 0, 25, 50, 75, 100%, `loanMaxShare`, `LOAN_SHARES`) filtram.

## Livre sem luvas (12.29)

Report de jogadores. A seção "Luvas e disputa de quem chega sem taxa" (8.7.9) vale agora só para o pré-contrato: `signingBonusAsk(..., "free")` é 0 (`BONUS_SHARE_FREE` saiu), o livre não tem o prêmio de salário e pede menos com o tempo sem clube (`contracts.md` → "Jogador livre sem luvas"). Os rivais de um livre oferecem luvas 0, e a escolha fica no `preferenceScore` (o termo das luvas empata). A janela do livre mostra só os clubes rivais, sem o campo de luvas.

## Renovação de empréstimo (12.29)

Pedido do usuário. Lógica pura em `src/Domain/negotiation/loanRenewal.ts` (`NEGOTIATION.LOAN_RENEWAL`, com teste), E/S em `src/backend/loanRenewalWorld.ts`. Todo dia, no mercado de cada assento (`offerLoanRenewals`), cada empréstimo do clube humano com um clube da IA do outro lado, a até `LEAD_DAYS` (14) dias da volta, é olhado uma vez (`ActiveLoan.renewalOffered`); o contrato tem de passar da volta em `MIN_CONTRACT_EXTRA_DAYS` (60) e a data nova é um ano depois, nunca além do contrato (`renewedUntil`).

- **Emprestado ao humano:** o clube dono oferece se ainda o emprestaria (`loanAvailability`, com ele de volta no elenco): os mesmos termos se ainda cobrem o mínimo do dono para a temporada nova, senão a contraproposta de `respondToLoanRequest` (parte do salário maior ou taxa).
- **Emprestado pelo humano:** o clube da IA pede para ficar com ele se ele jogou bem (titular do XI automático, `MIN_APPS_SHARE` 40% dos jogos do clube ou nota `MIN_RATING` 6,8 em `MIN_RATED_APPS` 5 jogos, pelo `loanReport`), ainda tem `cover_need` na linha dele e a folha comporta a parte dele; mesma parte do salário, sem taxa.
- `market.loanRenewals` (`LoanRenewalOffer`), inbox `transfer` / `loan_renewal_in` / `loan_renewal_out` (tópico `actions`), reenviada depois do `clearInbox` da virada enquanto vale. Vale até a véspera da volta. `POST /api/saves/:id/loan-renewals/:offerId { action: accept | reject }` (guarda de lobby; 409 `offerClosed`, `noMoney` sem saldo para a taxa): aceitar estende `ActiveLoan` e `RosterPlayer.loan` (data, parte, taxa paga ao dono) e ele não volta; recusar ou deixar vencer = volta na data como sempre. Não depende da janela.
- Telas: `LoanRenewalCard` na caixa de entrada (Aceitar/Recusar); Elenco → Emprestados e a aba de negociações mostram "Renovação oferecida" na data de volta (`GET /negotiation` → `loanRenewals`).
- IA × IA e empréstimos entre técnicos humanos não mudam. Testes: `bun test src/Domain/negotiation/loanRenewal.test.ts src/backend/loanRenewal.routes.test.ts`.


## Empréstimo de duas temporadas (12.32)

Pedido do usuário. Pedir emprestado (`POST /loans { ..., seasons: 1 | 2 }`, `parseLoanSeasons`) e a proposta de empréstimo entre técnicos aceitam 2 temporadas: `loanUntil(date, seasonEnd, seasons)` vai ao fim da temporada seguinte, nunca além do contrato. O mínimo do clube de origem (`loanMinimum`) usa as semanas do período inteiro. Na virada do meio do empréstimo ele não volta (o passo 7a só devolve com `until` até 60 dias depois). Tela: chips "Duração" na aba Empréstimo da negociação. A IA cedendo ao humano continua de uma temporada.

## Empréstimo segue o calendário de quem recebe (12.36.1)

Report de tester (98afd1e0: emprestados de clubes europeus voltavam em maio, no meio da Série C). O empréstimo era cortado no fim do contrato com o clube dono, que segue o calendário da liga dele. Agora, quando o dono é da IA, ele renova o contrato do jogador até cobrir o empréstimo (`contractCoveringLoan`, `loans.ts`: o fim anda em temporadas inteiras, o salário fica): ao pedir emprestado (`startLoan(..., { extendContract })`, a data é o fim da temporada de quem recebe) e na renovação do empréstimo vinda do dono (`renewedUntil(..., parentRenews)`, `acceptLoanRenewal`). Com o dono humano (proposta da IA, entre técnicos) o corte no fim do contrato continua: quem renova é o técnico.


## Metade dos livres sem disputa (12.50)

Report de tester (todo livre tinha rival). `freeAgentDisputed` (`freeSigning.ts`): por jogador e semana, só `FREE_DISPUTED_SHARE` (0,5) dos livres sorteiam rivais; os outros assinam pelo pedido. Pré-contrato não muda. O olheiro marca quem tem rival nesta semana (`DisplayPlayer.disputed`, os mesmos `freeSigningRivals` da rota, `disputedFreeAgentsOf` em `scoutSearch.ts`): selo Em disputa e filtro "Livres em disputa" (`onlyDisputed`, no grupo de disponibilidade).
