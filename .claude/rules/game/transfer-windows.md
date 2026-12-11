# Janelas de transferência, pré-contrato e disputa pelo alvo (Etapa 25)

Spec: `docs/superpowers/specs/2026-10-05-living-market-design.md` (decisões D1–D9 aprovadas com a recomendação).
Versão **4.0**. Técnicos da IA e contrato do técnico do jogador: `managers.md` e `jobs.md`. Negociação:
`negotiation.md`. Mercado da IA: `.claude/rules/AI-clubs/transfer-needs.md`.

## Regra

- Cada **país** tem duas janelas por temporada, derivadas das datas da sua **liga de nível 1** (`topLeagueOf`,
  `meta.activeLeagues`). Nada é gravado: `windowStatus(temporada, data)` é pura, a cada dia.
  - **Pré-temporada:** de `fim da temporada anterior + 14` a `início + 16` (Europa 31/05 → 31/08; ano civil
    ~meados de dezembro → 21/02).
  - **Meio:** 31 dias a partir do dia 1 do mês do ponto médio da temporada (depois do dia 15, o mês seguinte):
    Europa 01/01 → 31/01, ano civil 01/07 → 31/07.
  - País sem pirâmide: pela própria liga. Sem temporada conhecida: aberta.
- **Quem precisa da janela aberta: o país do clube comprador** (o vendedor pode estar fechado).

| Ação | Fora da janela? |
|---|---|
| Compra com taxa (humano, IA × IA, propostas da inbox, contraproposta, rival no prazo) | Não (409 `windowClosed { opensOn }`) |
| Início de empréstimo (pedir, ceder, aceitar `loan_bid`) | Não |
| Volta de empréstimo | Sim |
| Contratar livre (humano, `freeAgentTick`, reposição da virada) (D7) | Sim |
| Renovar, promover da base, dispensar, listar/tirar da lista | Sim |
| Pré-contrato (D2) | Sim |

- **Carência de chegada (D1):** uma carreira nova abre o mercado do clube do jogador por 30 dias a partir de
  `meta.careerStart` (gravado no `createSave`), mesmo com a janela do país fechada. Na troca de clube, não.
- **Conversas:** com a janela do jogador fechada, as conversas de compra caem (as proibições `closedUntil` ficam).
  As propostas da IA pelos jogadores do humano vencem no fecho da janela do comprador.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/Domain/market/windowConfig.ts` | Constantes (`WINDOWS`) |
| `src/Domain/market/windows.ts` (+ teste) | `seasonWindows`, `windowsAround`, `windowStatus`, `humanWindowStatus` (carência), `isDeadlineRush`, `daysToClose` |
| `src/backend/marketWindowWorld.ts` | `buildWindowContext` / `loadWindowContext`: status por liga/clube/país do dia, o do clube humano, `windowClosedResponse` |
| `src/Domain/transfer/marketRotation.ts` | `dailyMarketTick(..., { windows })`: só compradores com janela aberta (fase 2 e propostas da fase 3) |
| `src/Domain/negotiation/rivals.ts` (+ teste) | Candidatos rivais, `rollRival`, `rivalFloor`, `starterChance`, `preferenceScore`, `preferredClub` |
| `src/Domain/negotiation/preContract.ts` | `preContractEligible`, `answerPreContract` |
| `src/backend/rivalWorld.ts` | `rollRivalFor`, `resolveRivalDeadlines` (venda ao rival no prazo), `applyDuePreContracts`, `prestigeOf` |
| `src/backend/marketRoutes.ts` | `GET /transfer-windows`, `POST /pre-contracts`, `GET/POST /manager-contract` |
| `src/GameInterface/Transfers/transferWindow.tsx` | `useTransferWindows`, faixa `WindowBanner`, aba `WindowsTable` |
| `scripts/market-sim.ts` | Medição (abaixo) |

## Mercado da IA

- Fase 1 (necessidades, listas de venda) o ano todo. Fase 2: tentativas = `stochasticRound(ATTEMPTS_PER_OPEN_DAY (35)
  × Σ pesos / tamanho do pool)`, sorteadas entre os compradores com necessidade e janela aberta; peso
  `DEADLINE_MULT` (1,5) nos últimos 5 dias da janela. Sem `windows` (scripts antigos, `contracts-sim`) o tick é o
  de antes (10 tentativas/dia).
- Fase 3 (propostas pelos jogadores do humano): só compradores com janela aberta; até 2 propostas vivas por jogador,
  de clubes diferentes (D6).

## Pré-contrato (D2)

- Só humano ← IA: jogador da IA com `contract.until` em até 183 dias (sem empréstimo). Termos normais
  (`evaluateContractOffer`), sem taxa; se a IA renovaria (`aiShouldRenew`), o clube humano precisa ganhar na
  preferência (`preferenceScore`, contra a renovação na curva e o prestígio do clube atual) — senão
  `{ accepted: false, reason: "prefersCurrent" }`.
- Gravado em `market.preContracts` (`{ playerId, fromClubId, toClubId, wage, years, date }`). Na virada do país do
  clube de origem (passo **8a**, antes das expirações) o jogador sai sem taxa e entra no clube do jogador com o
  contrato combinado (`pre_contract_joined`); some do clube de origem, elenco cheio (`HUMAN_MAX_SQUAD`, 36; na rota contam só os pré-contratos com `toClubId` do clube atual) ou o técnico trocou de clube →
  cai (`pre_contract_failed`). A IA nunca o renova (ele já saiu antes).

## Disputa pelo mesmo alvo

- Na **primeira oferta do dia** por um jogador da IA (rota de compra), e uma vez por dia para alvos que já têm rival
  vivo (avanço do dia), **um** candidato sorteado pela urgência da necessidade (linha do alvo, nota ±0,5, verba ≥
  0,9 × valor, folha, elenco < 30, janela aberta) entra com `RIVAL.BASE (0,25) × urgência × (0,5 + 0,5 × nota
  relativa)`; no máximo 2 por alvo. Taxa = valor × (0,95 + rng × 0,2) (verba e teto do tier), salário = pedido ×
  (1 + rng × 0,1), prazo 3 dias (nunca depois do fecho da janela do rival). `market.rivalBids`.
- O vendedor avalia a rival (`respondToOffer`): se aceitaria, o piso do humano é a taxa rival × 1,05 (aceite abaixo
  vira contraproposta no piso) e a inbox avisa (`rival_bid`).
- Com o vendedor aceitando as duas, o **jogador escolhe** (`preferenceScore` = 0,45 × min(1,5, salário/pedido) +
  0,35 × prestígio + 0,20 × chance de titular): perde o humano → resposta `prefers_rival` (pode subir o salário).
- No prazo, o rival que o vendedor aceita compra (IA × IA, mesmo caminho do mercado): conversa com `lost`,
  `market.lostTargets`, inbox `lost_to_rival`; a rota de compra devolve `{ response: { kind: "lost" } }`.
- `FM_NO_RIVALS=1` desliga o sorteio de rivais (testes de rota que conferem contrapropostas exatas, seção Negociação do smoke).

## Rotas

| Rota | Faz |
|---|---|
| `GET /api/saves/:id/transfer-windows` | `{ player: { country, iso2, open, until?, opensOn? }, countries: [{ country, iso2, current?, next? }] }` |
| `POST /api/saves/:id/transfers` | + 409 `windowClosed`; `rival[]`, `preference`; `response.kind` `prefers_rival` / `lost` |
| `POST /loans`, `POST /bids/:bidId` (aceitar/contrapropor) | + 409 `windowClosed` (janela do comprador) |
| `POST /api/saves/:id/pre-contracts { playerId, fromSquadId, wage, years }` | `{ accepted, preference }`; 400 `notEligible`/recusas de contrato; 409 `squadFull`/`noClub` |
| `GET /api/saves/:id/negotiation` | + `window`, `preContracts`, `rivals`, `lostTargets`; `/negotiation/:playerId` + `window`, `rivals`, `lost` |

## Telas

- **Transferências:** faixa "Janela aberta até…/fechada — abre em…" com o país; aba **Janelas** (`TABLE_STYLE`, o
  país do jogador e das ligas seguidas primeiro); na aba de Empréstimos/negociações, blocos "Concorrência" e
  "Pré-contratos".
- **Negociação** (`PlayerOfferModal`): janela fechada → aviso e botões desligados; aba **Pré-contrato** quando o
  contrato do alvo acaba em ≤ 183 dias (abre direto nela com a janela fechada); bloco "Concorrência" com os rivais e
  a preferência do jogador. **Olheiro** e **ficha**: botão de oferta desligado com "Janela fechada (abre em …)",
  salvo para pré-contrato.
- **Painel:** cartão Atenção com "Janela fecha em N dias" (≤ 7) / "Janela aberta até…".
- **Inbox `transfer`:** `window_open`, `window_closing` (3 dias antes), `window_closed` (só o país do clube do
  jogador), `rival_bid`, `lost_to_rival`, `pre_contract`, `pre_contract_joined`, `pre_contract_failed`.

## Day log

`StoredDayLog.transfers: { playerId, from, to, fee, kind: transfer|loan|free|pre_contract, date }[]` — transferências IA ×
IA do mercado, vendas a rivais, compras/vendas/empréstimos pelas rotas, chegadas de pré-contrato e contratações de livres
da IA (`free`, `from: ""`: reposição da virada e `freeAgentTick`). O smoke confere
que nenhuma compra/início de empréstimo saiu fora da janela do comprador.

## Medição (`bun scripts/market-sim.ts 3 [--no-windows] [--no-market]`, mundo inteiro, sem clube humano)

Tabelas sintéticas (resultados pela força no calendário real de cada liga) para os técnicos; mercado real.

| Métrica | Alvo | Medido (3 temporadas) |
|---|---|---|
| Transferências IA × IA com taxa | ±15% da 3.9.1 (`--no-windows`: 950 / 1295 / 1091) | 850 / 1333 / 990 (−5% no total) |
| Fora da janela do comprador | 0 | 0 |
| Fatia pré-temporada / meio | ~70% / ~30% | 64–74% / 26–36% (média ~71/29) |
| Estados de contratação da IA | ≥ 90% open por tier | LOW 93,5%, MEDIUM 96,0%, HIGH 97,4%, ELITE 98,6% |
| Elenco médio | 26–24 | 27,0 / 25,2 / 24,4 |
| Clubes que trocam de técnico por temporada (nível 1 / 2+) | 20–35% / 10–25% | 21–23% / 18–21% |
| Mediana de permanência do técnico da IA | 1,5–3 temporadas | 1,61 |
| Pool de livres (não aposentados) | < 0,1 × clubes, estável | 0,090 / 0,079 / 0,082 × clubes |
| Salário do técnico / receita | 1,5–4% | 2,5% na reputação 40 (1,5% em 0, 4% em 100) |
| Rival nas conversas de compra | 20–40% | 24% (sonda: 10 alvos aleatórios por segunda, 3 dias de conversa); piso acima de 1,1 × valor em 5% |

**Recalibração pelo valor de mercado (4.5).** Mundo com as notas e posições do Transfermarkt e a fórmula de valor
calibrada no valor real (`.claude/rules/AI-clubs/transfer-needs.md` → "Player Price Formula"); mesma semente
(`bun scripts/market-sim.ts 3`). A fórmula nova deixa o jogador comum bem mais barato (nota mediana 3,4 → ~€0,5M) e o
craque mais caro (6,5 aos 27 → ~€98M); as verbas da IA não mudaram.

| Métrica | mundo novo, fórmula antiga | mundo novo, fórmula nova |
|---|---|---|
| Transferências IA × IA com taxa | 691 / 1097 / 932 (2720) | 690 / 1022 / 860 (2572, −5%) |
| Pré-temporada / meio | 62–74% / 26–38% | 63–75% / 25–37% |
| `open` por tier (3 temporadas) | LOW 95,5%, MEDIUM 94,7%, HIGH 98,1%, ELITE 100% | LOW 94,5%, **MEDIUM 89,8%**, HIGH 98,5%, ELITE 100% |
| Elenco médio | 27,1 / 25,3 / 24,5 | 27,1 / 25,2 / 24,4 |
| Rival nas conversas; piso > 1,1 × valor | 21,4%; 3,1% | 22,8%; 6,6% |

O volume já estava 18% abaixo da referência da 3.9.1 só pelo mundo novo (as notas mudaram de dono); a fórmula tira
mais 5%. O MEDIUM fica 0,2 p.p. abaixo dos 90% (`tight` sobe na 2ª e 3ª temporada). Verbas não mexidas.

## Testes e smoke

```
bun test src/Domain/market src/Domain/managers src/Domain/negotiation src/Domain/transfer src/Domain/jobs \
  src/backend/windows.routes.test.ts src/backend/managers.market.test.ts src/backend/jobs.test.ts
```

`scripts/season-rollover-smoke.ts`, seção **"Mercado vivo"** (ver também Negociação, que agora avança até a janela
abrir, e Convites).

## Limitações

- Sem janela de emergência; o livre cobre lesões de goleiro etc.
- Ligas europeias de ano civil têm janelas próprias pelo calendário delas, não as da UEFA.
- Rival só nas compras com taxa do humano; IA × IA não disputa (o primeiro que tenta compra).
- Um jogador com pré-contrato ainda pode ser vendido pela IA antes da virada: o pré-contrato cai (inbox).

## Instalações (Etapa 34, 5.1)

`PreferenceInput.facilitiesAppeal` (só o clube do jogador): `preferenceScore` desconta até 0,10 com o CT abaixo de
50%; `preferredClub` pode dar o motivo `facilities` (`prefers_rival` traduzido). Ver `facilities.md`.

## Inscrição (Etapa 37, 5.5)

A lista de inscritos de cada competição só muda com a janela do país do clube aberta (na continental, também antes
da fase seguinte); fora dela fica congelada e quem chega espera a próxima janela. Ver `.claude/rules/game/registration.md`.

## Faixa da janela no Painel (7.9.3)

Report de tester. Com a janela do clube do jogador aberta, uma faixa verde (`MarketWindowStrip`,
`Transfers/transferWindow.tsx`) no Painel e na tela do mundo: "Janela de transferências aberta até 31/01 · 2 compras e
1 venda em andamento" e o botão Mercado. O resumo vem de `GET /api/saves/:id/negotiation` → `summary`
(`negotiationSummary`, `src/Domain/negotiation/summary.ts`: compra = conversas do dia abertas, alvos com rival vivo e
propostas a outro assento; venda = propostas vivas da IA e de outro assento; cada jogador uma vez por lado). A linha
"Janela aberta até…" saiu do cartão Atenção (fica só o aviso dos últimos dias).

## Filtro de pré-contrato no olheiro (8.2.20)

Report de tester. Chip "Só pré-contrato" na busca (`onlyPreContract`): só jogadores de clubes da IA que `preContractEligible` aceita hoje (contrato real, não a faixa do olheiro), calculado no índice da busca (`preContractIdsOf`, `scoutSearch.ts`).

## Pré-contratos em Minhas transferências (8.7.16)

Pedido do usuário. A aba Minhas transferências mostra no topo os pré-contratos assinados (`NegotiationOverview sections={["preContracts"]} hideEmpty`: jogador, clube, salário, temporadas, luvas, data), com a nota de que chegam no fim da temporada do clube de origem. A aba "Empréstimos" de Transferências passou a se chamar "Negociações" (já tinha propostas, rivais e pré-contratos).

## Negociações em cartões (8.7.17)

Report de tester. Cada bloco de `NegotiationOverview` é um cartão como Entradas e Saídas de Minhas transferências (ícone colorido, título, contagem); em duas colunas, com propostas entre técnicos, pré-contratos e emprestados na largura toda (`WIDE`).

Posição e bandeira nos pré-contratos (8.7.21, report de tester): `GET /negotiation` acrescenta `position` (natural) e `nationality` a cada pré-contrato, lidos do clube de origem na hora.

Limite e pré-contratos (8.7.23, report de tester): o topo do Elenco mostra "Elenco: 33/36 · +3 pré-contratos"; o pré-contrato recusado por `squadFull` devolve `roster`, `preContracts` e `max`, e a janela explica a conta.

## Compra fora da janela (12.12)

Ideia de tester (Fabio). Com a janela do clube humano fechada, `POST /transfers` (sem troca, sem jogador emprestado) segue a negociação de sempre; aceita, a taxa sai na hora (`transfer_out`), o jogador fica no clube dele com `RosterPlayer.deferredTo` e o acerto vai para `market.deferredTransfers` (`joinsOn` = abertura da janela; até `DEFERRED_TRANSFER.MAX_PENDING` 5; 409 `deferredLimit`, `alreadyDeferred`, `committed`). No dia da abertura (`applyDueDeferredTransfers`, `src/backend/deferredTransferWorld.ts`, depois das voltas de empréstimo) ele chega com o contrato combinado (inbox `deferred_joined`); se sumiu do clube ou o elenco está cheio, cai e a taxa volta (`transfer_in`, `deferred_refund`, `deferred_cancelled`). A IA não compra, não dispensa e sempre renova quem tem `deferredTo`. Os pendentes contam no teto do elenco e no limite do top 25. Tela: "Chegam na janela" em Transferências. Empréstimo e propostas entre técnicos continuam presos à janela.

## Troca com a janela fechada (12.14.1)

Pedido do usuário. Uma troca (`swapPlayerId`) também vale com a janela do comprador fechada: o dinheiro que o clube humano paga sai na hora, o jogador dele fica no elenco marcado (`deferredTo` = o vendedor; não entra em outra troca, 409 `committed`) e, no dia em que a janela abre (`applyDueDeferredTransfers`), o alvo chega e o jogador da troca vai ao vendedor pela venda de sempre (`completeHumanSale`, com o dinheiro que o vendedor devia, `DeferredTransfer.cashIn`). A janela do vendedor não conta nesse caso. Se o jogador da troca saiu do clube (ou o técnico trocou de clube) antes, o negócio cai e o dinheiro volta (`deferred_cancelled`). Testes em `deferredTransfer.test.ts`.

## Janelas fixas do Brasil (12.62)

O Brasil não deriva as janelas da Série A (que agora vai de janeiro a dezembro): `WINDOWS.FIXED.Brazil`
(`src/Domain/market/windowConfig.ts`, `FixedWindow`) dá as datas da CBF, iguais todo ano: pré-temporada 01-04 a 03-02,
meio 07-19 a 09-10. `marketWindowWorld.ts` usa `fixedWindowStatus` (`src/Domain/market/windows.ts`, `fixedWindows`) para um país com janelas fixas, e `humanWindowStatus` recebe a tabela (`fixed`); as
demais regras (comprador, carência de 30 dias da carreira nova, prazo das propostas, inscrição) não mudam. Testes:
`bun test src/Domain/market/windows.test.ts src/backend/marketWindowWorld.test.ts`.
