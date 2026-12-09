# Convites de clubes, troca de clube e desemprego

Spec: `docs/superpowers/specs/2026-10-04-job-offers-design.md`. Etapa 20 do `docs/ROADMAP.md`, versão **3.5**.
Visual: `.claude/rules/ui-standard.md`. Diretoria: `board-fans.md`. Ranking: `managers.md`.

## Regra

- O técnico do jogador recebe propostas de outros clubes pela **reputação** (0..100) e pode trocar de clube
  sem começar outro jogo. Recusar não custa nada; aceitar pede confirmação e troca tudo num único dia
  bufferizado.
- A **demissão** (com "Pode ser demitido" ligado) não encerra mais a carreira: o técnico fica **sem clube**
  (`meta.unemployed`, `meta.clubId = ""`), o jogo continua avançando e as propostas chegam a cada 2 semanas.
- Sem migração (protótipo): `meta.ended` deixou de existir; save antigo demitido não tem o que mostrar.
- `/test` e `/lab`: sem efeito de partida, nada a exibir.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/types/jobTypes.ts` | `JobOffer`, `JobWindow`, `Unemployment` |
| `src/Domain/jobs/jobsConfig.ts` | Constantes (`JOBS`) |
| `src/Domain/jobs/jobs.ts` (+ teste) | Puro: reputação, prestígio, faixa, sorteio por janela, oferta garantida, poda/fusão de ofertas, `moveHumanManager`, `sackHumanManager` |
| `src/backend/jobWorld.ts` | E/S: `loadJobWorld` (prestígio do mundo), `generateJobOffers`, `releaseHumanClub`, `takeOverClub`, `acceptJobOffer`, `reputationOf` |
| `src/backend/jobRoutes.ts` | `GET /api/saves/:id/jobs`, `POST /api/saves/:id/jobs/:offerId` |
| `src/backend/advanceDay.ts` | Janelas de oferta, demissão → desemprego, mensagens `job` (depois do `clearInbox`) |
| `src/backend/advanceUntil.ts` | Desempregado: o avanço rápido vai até o dia seguinte às próximas propostas; para no dia em que chegam ofertas |
| `src/Domain/youth/youth.ts` | `academyToAi` — a base do clube que vira IA |
| `src/GameInterface/Components/JobOfferCard.tsx` | Cartão da proposta (Aceitar com confirmação / Recusar) |
| `src/GameInterface/NoClubScreen.tsx` | "Sem clube": reputação, próximas propostas, propostas pendentes |
| `src/GameInterface/Components/Layout.tsx` | Desempregado: telas de clube viram `NoClubScreen` (ficam Ligas, Estatísticas, Olheiro, Jogador) |

## Reputação (`managerReputation`)

```
reputação = 45 × percentil no ranking mundial (empates contam meio: início de carreira = 0,5)
          + 30 × diretoria / 100           (desempregado: a diretoria do dia da demissão)
          + 15 × min(1, pontos de títulos das últimas 3 temporadas / 200)
          + 10 × min(1, temporadas / 5)
```

Carreira nova: ~40. Calculada na hora (`GET /jobs`, janelas), nada gravado.

## Prestígio e faixa

- **Prestígio** do clube = percentil do `clubLevel` no mundo (clubes das ligas ativas) + tier
  (LOW −0,1, MEDIUM 0, HIGH +0,05, ELITE +0,1), limitado a 0..1 (`clubPrestiges`).
- **Empregado:** `[prestígio atual − 0,05, reputação/100 + 0,10]`; o sorteio pesa uma gaussiana em
  `atual + 0,05` (σ 0,08): um passo acima é o comum, um salto grande é raro.
- **Desempregado:** `[0, prestígio do último clube − 0,05]`, concentrado em `último − 0,12` (σ 0,12).
- Peso de lugar: mesmo país 3, mesmo continente 2, resto 1. Nunca o próprio clube nem o que o demitiu;
  no meio da temporada nunca um rival da mesma cidade.

## Janelas

| Janela | Quando | Ofertas | Validade |
|---|---|---|---|
| `season_end` | virada do país do jogador (não demitido) | Poisson(λ) até 3, λ = 0,3 × e^(0,0474 × (reputação − 40)): 40 → 0,3; 80 → ~2 | até a véspera do 1º jogo da temporada nova, no mínimo 1 dia (sem calendário: 30 dias) |
| `mid_season` | uma vez por temporada, quando o clube jogou metade das rodadas (`meta.jobsMidSeason`) | 0–1, só com reputação ≥ 60 ou diretoria ≥ 80 | 7 dias |
| `unemployed` | 7 dias depois da demissão, depois a cada 14 (`unemployed.nextOfferDate`) | 1–3 | 14 dias |

Sorteio determinístico (`seedFrom(jobs:save:data:janela)`); o mundo (`loadJobWorld`, ~1,3 s) só é lido
quando o sorteio dá ao menos uma oferta. Sem oferta nenhuma por 120 dias desempregado (faixa vazia),
**oferta garantida** do clube de menor prestígio da faixa (ou do mundo).

Cada `JobOffer` guarda clube, liga, a meta que a diretoria pediria (`objectiveFor`; com jogos na liga,
a posição atual entra no lugar da força), orçamento (`aiTransferBudgetOf`), posição esperada, validade.
`meta.jobOffers` é podado todo dia (`expires < dia seguinte` cai). O avanço do dia devolve `jobOffers: n`
quando chegam ofertas (o avanço rápido para ali).

## Aceitar (`acceptJobOffer`, rota com `withSaveLock` + `BufferingSaveDAL`, meta por último)

1. **Clube antigo → IA** (`releaseHumanClub`, só empregado): o saldo sai do extrato (`club_change`
   "leave", `−saldo`), ganha `financialTier` (tier natural) e `aiTransferBudget` (verba sazonal), perde
   `staff`, `styleFamiliarity` e a base (`academyToAi`: 1–2 promovidos pela regra da IA, o resto livre);
   acima do teto da IA (30; o do jogador é 36) dispensa antes os excedentes para os livres (`trimSquadToCap`: os de
   menor nota, nunca um emprestado de outro clube nem um que deixe a linha abaixo dos mínimos por linha);
   a lista de venda do jogador zera; ofertas de renascido pendentes do clube expiram (e a rota
   `POST /reborn/:id` só aceita aposentados do clube atual).
2. **Técnicos (D4, Etapa 25):** `moveHumanManager` — sem troca: o técnico do clube novo vai para o pool
   (`left: "moved"`; um interino sem pontos é apagado), o clube antigo recebe interino + vaga
   (`meta.managerVacancies`) e contrata pela regra da IA (`managers.md`). O registro do jogador ganha a passagem.
3. **Clube novo → do jogador** (`takeOverClub`): saldo 0 + `club_change` "arrive" com o orçamento que
   a proposta mostrou (`offer.budget`); os contratos que acabariam na virada desta temporada são renovados
   pela regra da IA (`renewExpiringOnTakeover`) e, dentro da janela de aviso (90 dias), a inbox recebe o
   aviso de contratos com os que sobraram; lista de venda vazia; tira `financialTier`/`aiTransferBudget`; `staff` inicial pelo tier (`initialStaff`, semente
   save:clube:data); familiaridade inicial (`balanced` 75); `tactics.json` com a formação da IA do clube
   (`aiRecordFor`), estilo equilibrado e XI automático; diretoria e torcida em 60 com a meta do clube novo.
4. **Inbox:** as mensagens antigas ficam; as de proposta caem; entram "hired" e a meta da diretoria.
5. **Meta:** `clubId`, `clubName`, `clubColors`, `leagueSlug`, `leagueName`, `followedLeagues` (sem a
   liga nova), `formation`, `tactical_style`, `board`; `jobOffers` vazio; `jobsMidSeason` = temporada
   atual da liga nova (a janela do meio da temporada não abre logo depois da troca); sai `unemployed`,
   `rotationOverride`, `style_focus`.

409 `offerClosed`: oferta vencida, inexistente ou de clube que sumiu. `POST { accept: false }` só tira a
oferta.

**Extrato:** a soma de todos os lançamentos continua igual ao saldo do clube atual: "leave" zera o saldo
antigo, "arrive" traz o novo (cada um na temporada do extrato da liga do seu clube). Desempregado, a soma
é 0. `club_change` não conta como receita nem despesa na tela de Finanças (`clubLeave`/`clubArrive`).
Numa temporada com troca de clube, `GET /ledger` calcula `totals` e `weekly` só a partir da última
chegada (o gráfico ignora o próprio `club_change`); a lista `entries` continua completa.

Desempregado, a compra (`POST /transfers`) e a lista de venda (`POST /sell-list`) devolvem 409 `noClub`; a
lista de venda só aceita jogadores do próprio elenco (400).

## Demissão → desemprego (`advanceDay`)

No dia da demissão: mensagem `sacked`, multa (`manager`, `severance`, ver "Contrato do técnico"),
`releaseHumanClub` (clube vira IA, com o mesmo corte ao teto de 30), `sackHumanManager` (o jogador sai, um interino `coach_<clube>_<data>` assume
e o clube ganha uma vaga, `managers.md`), `meta.clubId = ""`, `meta.board`
removido e `meta.unemployed = { since, lastClubId, lastClubName, lastLeagueSlug, board, nextOfferDate,
lastOfferDate?, sacking }` (`sacking` = o registro que a tela `/fired` mostra). `meta.leagueSlug` fica a
liga antiga (calendário, virada e inbox continuam por ela). Desempregado o dia corre sem clube humano
(sem jogos, treino, finanças, diretoria).

## Telas

- **Inbox:** categoria `job` (`JobInboxMessage`): `offer` com o `JobOfferCard` (pendente enquanto está
  em `meta.jobOffers` e válida) e `hired`.
- **Painel:** cartão do clube com "Reputação: N" e "N propostas" (link para a inbox).
- **Sem clube:** toda tela de clube vira `NoClubScreen`; o Continuar vira "Aguardar propostas" e o
  botão de treino/descanso some. `/fired` é só a notícia, com "Ver propostas" (Painel).
- **Ranking de técnicos:** abrir o técnico do jogador mostra a carreira (passagens) e os títulos.
- **Início:** save desempregado mostra "Sem clube".

## Testes e smoke

```
bun test src/Domain/jobs src/backend/jobs.test.ts src/backend/board.advanceDay.test.ts
```

`jobs.test.ts`: dono do save, oferta vencida 409, recusa, troca completa (clube antigo IA sem staff/base,
novo com staff/extrato/tática, técnicos trocados, extrato = saldo, o dia seguinte roda), demissão →
desemprego → ofertas a cada 2 semanas → aceitar do desemprego.

`scripts/season-rollover-smoke.ts`, seção "Convites": depois da virada do país do jogador, uma oferta
forçada de um clube da liga de ano civil que termina primeiro é aceita pela rota; checa clube antigo IA,
staff e extrato do novo, um técnico por clube, e avança até a virada daquela liga com o jogador no clube
novo (meta nova, temporada contada).

## Limitações

- O jogador não procura emprego ativamente.
- O prestígio é recalculado a cada janela (não guardado); a força do elenco muda com transferências.

## Contrato do técnico do jogador (Etapa 25, 4.0)

Spec `docs/superpowers/specs/2026-10-05-living-market-design.md` §3. Lógica pura em
`src/Domain/managers/managerContract.ts` (`MANAGER_CONTRACT`).

- `SaveMeta.managerContract { squadId, wage, until, signed }`, `managerEarnings` (só exibição, D9),
  `managerRenewal { offeredOn, expires, wage, seasons }`, `managerContractNotices` (dedupe dos avisos).
- **Salário semanal** = `wageRevenueBasis × (0,015 + 0,025 × reputação/100) / 52` (1,5% a 4% da receita), fixado na
  assinatura. Toda segunda, linha `manager` no extrato (`computeAdvanceDayMoney({ managerWage })`); `managerEarnings`
  soma.
- **Carreira nova:** 2 temporadas (`createSave`). **Proposta de emprego:** 1–3 temporadas pelo prestígio
  (`offerSeasons`: ≥ 0,35 → 2, ≥ 0,7 → 3); o cartão mostra salário, duração, compensação e orçamento líquido.
- **Renovação:** com o contrato acabando na temporada atual e 85% das rodadas jogadas, a diretoria decide
  (`contractDay`): ≥ 60 → 2 temporadas com o salário da reputação de hoje (nunca abaixo do atual); 40–59 → 1
  temporada com o salário atual; < 40 → não renova (aviso `contract_ending`). Oferta na inbox (`board`,
  `contract_offer`, Aceitar/Recusar via `POST /manager-contract`), válida até a virada. Aviso 7 dias antes do fim
  quando não renovou.
- **Fim do contrato (D5):** na virada do país do jogador com `until <= hoje` → desemprego **sem** demissão
  (`meta.unemployed.sacking.reason = "contract"`, `/fired` mostra "Contrato encerrado"), mensagem `contract_ended`;
  o clube recebe interino + vaga.
- **Demitido:** `severancePay` = 0,5 × salário × semanas restantes (máx. 52) → `managerEarnings`; o clube antigo lança
  `manager` (`ref.stage = "severance"`) antes do `club_change` "leave" (soma = saldo continua).
- **Virada do país:** o `until` é reancorado no fim da temporada da liga nova (`reanchorContract`, mantém as
  temporadas restantes) — um rebaixamento para uma liga que acaba antes não trava a renovação nem o fim.
- **Renovação não respondida (8.1.1):** uma oferta da diretoria pendente na virada (nem aceita nem recusada) é aceita
  ali (`renewedContract`, mensagem `contract_renewed`); só recusar no cartão deixa o contrato acabar. Report: o técnico
  do Real Madrid (2 Champions, diretoria 77) ficou sem clube por não clicar.
- **Responder antes de avançar (8.1.5, pedido de tester):** com uma oferta da diretoria pendente (`renewalPending`),
  o avanço do próprio técnico recusa com 409 `renewalPending`: `/advance-day` (salvo com uma partida ao vivo já jogada),
  `/advance-until`, e no grupo o "Pronto até" e o "Simular". A oferta nova para o avanço rápido (`renewalOffer`) e o
  avanço em grupo (parada do assento, `seatStops`). O cliente leva ao Painel com `?renewal=1`, que reabre a janela. A
  aceitação na virada continua só para quem estava ausente (o prazo do grupo avançou por ele).
- **Janela da renovação (8.1.2):** com `managerRenewal` válida, o Painel abre `RenewalPopup` (o mesmo
  `ManagerRenewalCard`), uma vez por oferta e sessão do navegador ("Decidir depois" fecha; o cartão da inbox fica).
- **Proposta com país e divisão (8.1.2):** `JobOffer.country` e `tier` (pirâmide do país; liga sem pirâmide = 1); o
  `JobOfferCard` mostra bandeira, país e "Nª divisão" e o link Ver elenco (`/squad/<liga>/<clube>`).
- **Desempregado com reputação (8.1.1):** `unemployedBand(último, reputação)`: teto = max(último − 0,05, reputação/100),
  alvo = max(último − 0,12, reputação/100 − 0,12).
- **Sem "Pode ser demitido":** a diretoria sempre oferece (no mínimo 1 temporada com o salário atual).
- **Proposta aceita depois de 85% da temporada da liga nova:** o contrato conta a partir da próxima temporada.
  `careerStart` é apagado na troca (a carência de mercado vale só na carreira nova).
- **Troca no meio do contrato (D3):** o clube novo paga ao antigo `compensationFee` = 0,5 × salário × semanas
  restantes (máx. 52; zero no último mês), gravada na oferta (`offer.compensation`) — sai do saldo de chegada
  (`arrive` = max(0, orçamento − compensação)); a troca e a demissão limpam também `preContracts`, `rivalBids` e
  `lostTargets` do mercado; o clube
  antigo (IA) recebe metade na verba (`aiBudgetWithPrize`).
- **Vagas nas propostas de desemprego:** clubes com vaga pesam × 3 (`JOBS.VACANCY_WEIGHT`) no sorteio
  (`pickOfferingClubs({ vacant })`). Se a IA contratar antes de o jogador aceitar, a oferta segue e o recém-contratado
  vai ao pool.
- **Telas:** cartão do clube no Painel "Contrato até AAAA · €X/sem"; renovação pendente no cartão Atenção; tipo
  "Salário do técnico" em Finanças (despesas, projeção semanal, filtros).

Testes: `bun test src/Domain/managers src/backend/jobs.test.ts src/backend/windows.routes.test.ts`. Smoke: Convites
(compensação e interim no clube antigo, renovação aceita antes da virada do clube novo).

## Técnico de seleção (Etapa 41b, 6.2)

Convites de seleções são à parte das propostas de clube (`NationalState.offers`, inbox `national_coach`, rota
`POST /api/saves/:id/national/coach/offers/:offerId`): chegam quando uma seleção demite o técnico da IA, pela mesma
`managerReputation` contra o percentil do Elo, e aceitar **não** troca de clube (acumula; vale desempregado). A
contagem de convites novos do dia entra no `jobOffers` da resposta (o avanço rápido para). Ver
`.claude/rules/game/national-teams.md` → "Técnico do jogador".

## Assentos (Etapa 43)

Emprego, propostas, demissão e contrato do técnico são do assento (`seat.json`); nenhum clube com assento oferece emprego. "O clube do jogador" = o clube do assento. Ver `.claude/rules/game/multiplayer.md`.

## Negociar a renovação e o dinheiro do técnico (8.4)

Reports de tester. **Renovação:** `POST /manager-contract { wage, seasons }` (`answerRenewalProposal`, `renewalLimits`): diretoria ≥ 80 até 3 temporadas e o salário pela reputação × 1,25; ≥ 60 até 2 e × 1,1; abaixo 1 e o salário atual × 1,05 (a oferta na mesa nunca piora). Dentro do limite assina; acima, a diretoria devolve o máximo (`countered`) e perde 1 ponto; 2 tentativas, depois 409 `noRounds`. **Dinheiro:** `managerEarnings` nunca cai; `SeatState.managerSpent` e `managerAssets` (casa, carro, relógio, 4 níveis, `src/Domain/managers/assets.ts`, `POST /manager-assets`). Só prestígio: nada toca o clube. Trilha de conquistas `career_earnings` (€1M, €10M, €50M; 28 trilhas, 101 conquistas). A proposta de emprego mostra o salário de hoje e a próxima meta (`nextEarningGoal`). Aba Patrimônio em `/achievements`, bens no ranking de técnicos.

### Fotos do patrimônio (8.4.5)

Pedido do usuário. Casa, carro e relógio têm 4 imagens cada (`src/example_data/assets/manager-assets/`, `GAME_ART_FILES`), feitas com `data_process/assets/manager_assets/build_manager_assets.py` (layout em Python, FLUX img2img). Os carros seguem silhuetas de modelos reais, como o GTA: sem logo, emblema nem nome na imagem. A aba Patrimônio mostra a foto do nível comprado e, na lista, a miniatura de cada nível (cinza até comprar); só com o visual novo. Ao trocar uma imagem, troque o nome do arquivo: o cache é `immutable`.

## Mais propostas para quem ganha (8.9.12)

Pedido do usuário. Reputação: ranking 50, diretoria 20, títulos 20, temporadas 10 (carreira nova ~37). Fim da temporada: `BASE` 0,45 e até 4 propostas. A janela do meio da temporada virou mensal (`window: "mid_season"`, `JOBS.midSeason`): todo dia 1 da temporada da liga do clube (depois do início e antes do último mês), com reputação 50 ou mais, λ = 0,1 × e^(0,06 × (reputação − 50)) × bônus de título (+50% por título creditado nos últimos 365 dias, até ×2; `recentTitleBonus`), até 2 propostas, válidas por 10 dias. Reputação 60 dá 0,18 por mês, 72 dá 0,38, 76 dá 0,48, 85 dá 0,82. `SeatState.jobsMidSeason` guarda o mês já sorteado (`<temporada>:<AAAA-MM>`).

## Sorteio por assento (8.9.22)

Report do usuário. A semente do sorteio das propostas leva o assento (`jobs:<save>:<seatId>:<data>:<janela>`): dois técnicos do mesmo mundo, no mesmo dia, não recebem mais as mesmas propostas. Na caixa de entrada, o cartão da proposta (e os de lance e de proposta entre técnicos) tem `key` pela mensagem: antes o estado "recusada" de um ficava no próximo.

## Disponível no mercado e pedir demissão (8.9.23)

Pedido do usuário. Controles no cartão do clube do Painel (`Dashboard/CareerExitControls.tsx`).

- **Disponível no mercado:** `PUT /api/saves/:id/job-seeking { on }` grava `SeatState.jobSeeking { since, nextOfferDate }` (409 `noClub`, `lobby`). No avanço do dia, no lugar da janela mensal: no `nextOfferDate` (7 dias depois de ligar, depois a cada 14, `JOBS.seeking`) chegam 1 a 3 propostas válidas por 14 dias, numa faixa aberta para baixo (`seekingBand`: −0,15 e nunca abaixo do nível do clube atual no teto, para um técnico de reputação baixa num clube grande ainda receber); todo dia 1 a diretoria perde `BOARD_PER_MONTH` (3). A fim de temporada continua igual. Sai ao trocar de clube e ao perder o emprego.
- **Pedir demissão:** `POST /api/saves/:id/job-resign` (`resignFromClub`, `BufferingSaveDAL`): sem multa, o clube vira IA com interino e vaga, a passagem fecha com `left: "resigned"`, o assento fica desempregado (`sacking.reason = "resigned"`, propostas a cada 2 semanas). As propostas pendentes ficam.

Multa de rescisão (8.9.25, pedido do usuário): `compensationFee` do contrato (0,5 × salário × semanas restantes, até 52; zero no último mês), paga da carteira do técnico (`managerSpent` += multa; `managerWallet` com as apostas abertas). Sem dinheiro: 409 `noMoney { fee, wallet }`. A multa vai para a verba do clube (a `compensation` do `releaseHumanClub`).

## Cargos e candidatura (8.9.29)

Report de tester, design aprovado pelo usuário. Estatísticas → Técnicos → Cargos (`JobPosts`, `GET /api/saves/:id/job-posts?league=`, `jobPosts` em `src/backend/jobPostsWorld.ts`): cada clube da liga com o técnico e a situação do cargo (`securityLevel`, `src/Domain/jobs/application.ts`, constantes `JOBS.application`): risco = (posição − meta)/tamanho + (1,4 − pontos por jogo da forma) × 0,08, × min(1, progresso/0,3), metade nos primeiros 60 dias; níveis muito seguro ≤ −0,2, seguro ≤ −0,05, estável < 0,1, ameaçado < 0,25, muito ameaçado; interino = "vago". `POST /job-applications { squadId }` (409 `alreadyApplied`, `own`, `human`, `refused`, `lobby`) sorteia a resposta na hora (`applicationChance`: base 2 / 5 / 12 / 35 / 60%, interino 75%, × encaixe = 1 − 4 × max(0, prestígio − reputação/100 − 0,05), mínimo 0,05) e guarda em `SeatState.jobApplication` com a oferta pronta; o avanço do dia entrega em 3 a 6 dias: sim vira proposta (`window: "application"`, 14 dias), não vira mensagem `job` / `application_refused` e bloqueia o clube por 90 dias (`jobRefused`). `DELETE` retira. Um clube que ganhou técnico humano no meio recusa.

## Elenco de outros clubes sem clube (8.9.30)

Report de tester. Desempregado, `/squad/<liga>/<clube>` (o elenco de qualquer clube, aberto pelas Ligas, Estatísticas ou Olheiro) fica fora da troca pela tela "Sem clube" (`NO_CLUB_PATHS`, `Layout.tsx`); a aba Elenco da barra continua levando ao Painel.

## Clube satisfeito não faz proposta (10.6.4)

Report do usuário (o Aston Villa, campeão e líder, fez proposta). `clubHappyWithManager` (`src/backend/jobSecurityWorld.ts`): um clube da IA com técnico efetivo não faz proposta quando o cargo dele está no nível 1 ou 2 de Cargos (`securityLevel`: posição, meta da diretoria, forma) ou quando ele ganhou um título no clube nos últimos 365 dias (`recentClubTitle`, `clubKeepsManager`, `JOBS.content`). Interino ou vaga aberta nunca conta como satisfeito. `generateJobOffers` sorteia até 12 clubes a mais (`EXTRA_DRAWS`) e fica com os primeiros que fariam a proposta; a proposta garantida do desempregado há 120 dias continua. A candidatura (Cargos) não muda: ela já usa o nível do cargo.

## Fama pelos bens (8.9.39)

Decisão do usuário (opção B). `src/Domain/managers/assets.ts` (`FAME`): o valor de todos os níveis comprados (`assetsValue`) dá até 5 pontos de reputação (`fameReputation` = 5 × (1 − e^(−valor / €20M)); €20M ≈ 3,2, €60M ≈ 4,8), somados em `managerReputation(..., assets)` (propostas, candidaturas, salário do técnico). Numa contratação (não na renovação) o pedido de salário × `fameDemandMult` (`personality.ts`): até −4% com fama cheia e ambição 20, nada para ambição até 10,5 (`DemandContext.fame`, `managerDemandCtx` em `src/backend/managerDemand.ts`; linha "Sua fama: −N%"). Faixas (`fameBand`: nenhuma, baixa, média, alta, estrela) na aba Bens e na página do técnico humano.

## Bens novos e nível lendário (9.0)

Report de tester. `ASSET_KINDS` ganhou helicóptero, haras, carros clássicos, restaurante, ilha e franquia esportiva, e todo bem tem 5 níveis: o 5º (`LEGENDARY_LEVEL`) é lendário (de €10M na roupa a €2 bi na franquia). `legendaryCount` dá o selo dourado na página do técnico; a fama continua com teto de 5 pontos. Imagens em `manager-assets/<tipo>-<nível>.webp` (`data_process/assets/manager_assets/build_manager_assets_legend.py`).

## Fama pela carreira (12.59)

Report de tester (técnico campeão e melhor do mundo com a fama baixa). A fama mostrada (`managerFameBand`, `src/Domain/managers/fame.ts`, com teste) soma a carreira e os bens: os pontos de ranking de todos os títulos mais os prêmios (melhor técnico da liga 40, do mundo 150) dão até 5 pontos (`CAREER_FAME.SCALE` 300: 300 pontos ≈ 3,2), e os bens somam por cima, até 5. Vale na página do técnico e no desconto de salário dos ambiciosos (`managerDemandCtx` → `managerFameShare`). A reputação (propostas, salário do técnico) não mudou: os bens continuam somando os pontos dela, e os títulos já contavam. A aba Bens mostra só a "Fama pelos bens".
