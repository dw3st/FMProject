# Contratos, jogadores livres e salários fixos

Spec: `docs/superpowers/specs/2026-09-30-contracts-design.md`. Planos (`docs/superpowers/archive/`): `2026-09-30-contracts-1.md` (modelo,
expiração, renovação) e `2026-09-30-contracts-2.md` (livres, elencos estáveis, telas). Etapa 7 do
`docs/ROADMAP.md`, versão **1.7**. O declínio dos craques (#6) é a Etapa 4 do plano 2, fora deste arquivo.

## Regra

- `RosterPlayer.contract?: { until, wage }` — `until` é o último dia da temporada da liga do clube,
  `wage` é o salário semanal fixo em EUR. Todo jogador tem contrato (criação da carreira, kits,
  contratação, renovação).
- A folha (`squadWeeklyWages`), o teto da IA (`aiClubFinance`) e o extrato somam `contract.wage`; a
  curva (`playerWeeklyWage`) só vale na hora de criar ou renovar um contrato.
- Na virada do país, contratos vencidos expiram: a IA renova quem cabe, o jogador humano só mantém
  quem ele renovou antes; quem sai vira jogador livre. Depois das expirações o elenco é reposto
  (ver "Elencos estáveis").
- Jogadores livres ficam em `saves/{id}/freeAgents.json` (`FreeAgent { player, since }`) e saem do
  mundo uma temporada depois.

## Arquivos

| Arquivo | Responsabilidade |
|---|---|
| `src/Domain/contracts/contractConfig.ts` | Todas as constantes (`CONTRACT_CONFIG`) |
| `src/Domain/contracts/contracts.ts` | `initialContract`, `contractDemand`, `evaluateContractOffer`, `renewalContract`, `aiShouldRenew`, `isExpired`, `withContracts`, datas |
| `src/Domain/contracts/expiry.ts` | `processContractExpiries` — expiração por clube na virada |
| `src/Domain/contracts/freeAgents.ts` | `refillSquad` (reposição na virada), `freeAgentTick` (contratação diária da IA), `makeYouthPlayer` |
| `src/backend/contractRoutes.ts` | `POST .../players/:id/renew`, `GET .../players/:id/demand`, `POST .../free-agents/:id/sign` |
| `src/backend/advanceDay.ts` | Passo 8 da virada (expirações + reposição + `freeAgents.json`), tick diário de livres |
| `src/backend/transfers.ts` | Compra com taxa exige `{ wage, years }` avaliado por `evaluateContractOffer` |
| `src/backend/scoutSearch.ts` / `src/Domain/scout/scoutQuery.ts` | Livres entram na busca (`filters.onlyFree`); fora dessa visão a busca só mostra jogadores de clube |
| `src/GameInterface/Contracts/` | `ContractTermsFields` (anos + salário + pedido), `ContractOfferModal` (renovar / contratar livre) |
| `scripts/contracts-sim.ts` | Simulação de N temporadas (estados de contratação por nível, elenco médio) |

## Oferta (`evaluateContractOffer`)

`contractDemand = salário da curva × (1 + clamp(nota − média do time, 0, 1,5) × 0,3) × 1,15 se ≤ 23 anos e
nota ≥ média`. Recusa por `lowWage` (abaixo do pedido), `tooManyYears` (idade + anos > 36) ou
`invalidYears` (fora de 1–5). A resposta 400 das rotas é `{ error, demand }`; a UI traduz
`contracts.refusal.*`.

## Expiração e renovação (virada)

- `ROLLOVER_GRACE_DAYS = 60`: um contrato que acaba até 60 dias depois da data da virada também expira
  (deriva de calendário entre temporadas).
- IA: do melhor para o pior, renova se `aiShouldRenew` (nota ≥ média − 0,3, idade < 33, salário novo
  cabe no teto); renovação de 1–3 anos por idade, salário da curva atual. Um clube que cairia abaixo de
  `MIN_SQUAD_AFTER_EXPIRY = 18` mantém os melhores que iam sair, mesmo acima do teto.
- Humano: renovação do jogador move `until` `years` temporadas à frente na hora (rota `renew`); o resto
  sai livre. Inbox `contract`: aviso 90 dias antes, renovado, saiu livre.

## Elencos estáveis (plano 2)

Sem reposição, a simulação do plano 1 encolhia o elenco médio 26,0 → 22,7 → 19,9 em três temporadas.

- **Reposição na virada** (`refillSquad`, depois das expirações, sobre o `pool` = livres existentes +
  recém-liberados, nessa ordem de clubes): enquanto algum papel estiver abaixo do mínimo (GK 3, DEF 7, MID
  7, FWD 4) ou o elenco abaixo de `MIN_SQUAD_AI = 24` (só IA), assina o melhor livre do papel mais
  carente que cabe na folha; se nenhum cabe, cria um jovem de 17–19 anos (`makeYouthPlayer`:
  determinístico por clube + tag, cópia do pior do papel com atributos −1, contrato de 3 anos).
  Teto de 30 jogadores, que nunca impede um mínimo por papel (um elenco cheio e desequilibrado ainda recebe o goleiro que falta). Um clube da IA que passa de 30 por causa de um mínimo dispensa em seguida os piores das linhas com sobra
  (`trimSquadToCap`), o mesmo na volta de empréstimo.
- **Folga:** a IA só assina se `folha + salário ≤ teto × (NEAR_LIMIT_RATIO − REFILL_HEADROOM)`
  (0,9 − 0,03). Sem essa folga a reposição enche o clube até perto do teto e o deixa `tight`.
- **Humano:** só jovens até os mínimos por papel — nunca livres que ele não escolheu, nunca abaixo de um XI.
- **Tick diário** (`freeAgentTick`, depois do mercado normal): 10 clubes da IA sorteados por dia rodam as
  próprias necessidades (`generateTransferNeeds`), pegam a mais urgente e assinam o melhor livre que cabe
  (faixa de nota da necessidade, taxa 0, mesma folga). Clubes que negociaram no dia e o clube do jogador
  ficam de fora.
- Medido com `bun scripts/contracts-sim.ts 3` (1273 clubes): elenco médio **26,9 → 25,2 → 24,4**;
  estados de contratação amostrados por mês, as 3 temporadas juntas: LOW 93,0% open, MEDIUM 93,6%, HIGH
  92,3%, ELITE 97,3% (todos ≥ 90%).

## Livres para o jogador

Busca do `ScoutScreen`: botão "Só jogadores livres" (`onlyFree`). A linha mostra "Contratar" em vez de
"Oferta" e abre o `ContractOfferModal`; `POST /api/saves/:id/free-agents/:playerId/sign { wage, years }`
não cobra taxa, valida `evaluateContractOffer` e o limite de 30 jogadores (`squadFull`). A compra com taxa
(`PlayerOfferModal`) tem os mesmos campos de anos e salário, pré-preenchidos com o pedido
(`GET .../players/:id/demand?from=<squadId>`).

## Telas

- Elenco (`SquadRosterTable`): colunas "Salário" (do contrato) e "Contrato" (ano do fim).
- `PlayerScreen`: botão **Renovar** no jogador do próprio clube.
- `PlayerOfferModal`: anos e salário na compra.
- `ScoutScreen`: visão de livres.

## Testes

```
bun test src/Domain/contracts src/backend/contracts.renew.test.ts src/backend/contracts.sign.test.ts \
  src/backend/contracts.rollover.test.ts src/backend/scoutSearch.test.ts src/Domain/scout
```

`bun scripts/season-rollover-smoke.ts`, seção "Contratos": nenhum contrato vencido nem faltando nos
clubes que viraram, houve renovações e saídas livres, no dia da virada nenhum clube que virou abaixo dos mínimos por papel
(ou de 22 jogadores, IA), e a linha semanal de salários do extrato bate com a soma dos contratos do elenco.

## Review follow-ups

- **AI never signs 35+** (`AI_SIGN_MAX_AGE` = `AI_RENEW_MAX_AGE + 2`): market buys (`findCandidates`), the
  daily free-agent hire and the rollover refill all skip older players.

- **Off-season signing dates:** `contractEndFor(date, seasonEnd, years)` (`contracts.ts`) is the one helper for every signing (human free agent, human transfer buy, AI market signing, daily free-agent hire): a `date` past the league's `end` counts from the next season's end.
- **Renewal limits:** `renewalWithinLimits` — remaining seasons + `years` <= `MAX_YEARS` and age cap, else 400 `tooManyYears`.
- **Squad cap:** AI clubs stop at `MAX_SQUAD` (30; market, sell-list matching, refill). The human club has its own cap `HUMAN_MAX_SQUAD` (36, since 3.9.2: most clubs start the world at 30, so the human could not sign before selling) on the transfer buy, free-agent signing, loan request and youth promotion (`squadFull`).
- **Role minimums on sale:** `evaluateTransferOffer` refuses (`squadDepth`) an AI seller's sale that would leave its main role below `MIN_BY_ROLE`. The smoke checks the minimums at the end of the run for the rolled clubs.
- **Loans (Etapa 21):** a borrowed player keeps the parent club's contract; renewing him is 400 `onLoan`, and a loan
  never runs past the contract. Loans held by a rolling club go back before the expiries (`.claude/rules/game/negotiation.md`).
- **Never played (2026-11-16):** at the rollover, a player released that day with no official game in his career (no history row with games, none this season) leaves the world at once (`dropNeverPlayed`, after the refill had its chance). These were mostly filler youngsters whose 3-year contract ran out: a 20-season soak had ~1,300 of the ~2,900 free agents with zero games. Earlier pool entries and releases by other routes keep the one-year rule.
- **Free pool (12.5.1):** a free agent of 35+ (no AI club signs him) unsigned for `FREE_VETERAN_RETIRE_DAYS` (60) retires every day (`idleVeterans` → `retireFreeAgents`, `freeAgent: true` in `retired.json`); one of 30–34 leaves after `FREE_SENIOR_DAYS` (180), the rest after a year. Measured on the pool of a 4-season soak (1221 free on 2030-06-20, one year of releases): 927 left that day, 652 at the end of August, 135 from December on (signings and new releases not counted).
- **Free pool:** `pruneFreeAgents` runs every day; `toFreeAgent` clears `injury`, `contract` and club on release. Released human players are also removed from `tactics.lineup` and `market.playerSellList`.

## Etapa 25 (4.0): janelas e pré-contrato

- **Livres fora da janela (D7):** contratar livre (humano, `freeAgentTick`, reposição da virada) não depende da janela
  de transferências — regra real e o que mantém os elencos estáveis (`.claude/rules/game/transfer-windows.md`).
  Medido com janelas (`market-sim.ts 3`): elenco médio 27,0 → 25,1 → 24,4; open ≥ 94% em todo tier.
- **Pré-contrato:** na virada do país do clube de origem, o passo **8a** (antes das expirações e da renovação da IA)
  leva os jogadores com pré-contrato ao clube do jogador com o contrato combinado (`applyDuePreContracts`).

## Personalidade (Etapa 26)

`contractDemand(..., ctx)` = `demandBreakdown(...).demand`: ambição ×(1 ± 0,08), lealdade na renovação no próprio
clube (até −10% com 4 temporadas), compatriota (até −5%), clube menor (+10% × ambição por degrau de tier natural) e a
recusa `smallerClub` (ambição ≥ 17, 2+ degraus). `renewalContract` (o que a IA paga) aplica ambição/lealdade/
compatriota. Ver `.claude/rules/game/personality.md`.

## Responsabilidades (Etapa 30, 4.6)

Com o diretor responsável (padrão), as renovações do clube do jogador são decididas por ele toda segunda (regra da IA,
pagando o pedido do jogador) e o aviso de 90 dias não sai; o técnico pode assumir na Equipe técnica e sempre pode
renovar na ficha. Ver `.claude/rules/game/responsibilities.md`.

## Instalações (Etapa 34, 5.1)

Numa contratação do clube do jogador (não na renovação) o pedido ganha a parte `facilities` (até +10% com o CT em 0;
≤ 21 anos conta também a base) e o muito ambicioso (≥ 17) recusa com o CT abaixo de 25% (`poorFacilities`, 400 na
compra, no livre e no pré-contrato). `renewalContract` (o que a IA paga) não muda. Ver `.claude/rules/game/facilities.md`.

## Negociação do técnico (Etapa 40)

`demandBreakdown(..., { negotiation })`: o pedido de salário nas contratações, renovações e pré-contratos do jogador × (1 − 5% t)
pela Negociação do técnico (`.claude/rules/game/achievements.md`; parte `negotiation` na rota `demand`, linha na tela).

## Botão de renovar no Elenco (8.6.9)

Report de tester. Na tabela do próprio elenco, quem está na última temporada (`contractRenewalDue`: 365 dias ou menos de contrato, não emprestado, com idade para mais uma temporada, fora da espera depois de uma renovação) troca o botão de oferta por **Renovar**, em amarelo (`ATTENTION_BUTTON`), que abre a renovação na ficha (`?action=renew`).

## Renovação antecipada da IA (8.4.3)

Reports (Bellingham no Real Madrid, pré-contrato a €410K): a IA só renovava na virada, então todo craque entrava nos 183 dias do pré-contrato. Agora (`src/Domain/contracts/earlyRenewal.ts`, no começo do mercado do dia, fora dos clubes humanos) cada clube da IA olha os contratos uma vez a cada 28 dias: os 11 melhores do elenco com contrato a até 365 dias do fim renovam pela regra de sempre (`aiShouldRenew`, salário da curva, anos pela idade, somados ao `until`), com chance de 85% por contrato (um sorteio só: quem diz não fica no fim do contrato e pode receber pré-contrato). Quem já assinou pré-contrato não renova. Medido (`bun scripts/market-sim.ts 3`, com `NO_EARLY=1` para comparar): top 100 do mundo aberto a pré-contrato 12,0 → 2,5 em média; `open` nas 3 temporadas LOW 94,8 → 95,3%, MEDIUM 89,9 → 91,2%, HIGH 97,2 → 97,8%, ELITE 100 → 99,0%; contratações de livres 508 → 395 na última temporada.

## Janela do resultado da renovação (8.7.3)

Report do usuário, opção C do mock. Depois de pedir a renovação na ficha, a janela mostra o resultado (`Contracts/RenewalResult.tsx`): uma cena pintada (`news/news-renewal-happy|sad.webp` no volume de arte, `paintedNews`), aperto de mão quando ele aceita e o jogador sozinho na mesa quando recusa, com um cartão do rosto e do nome por cima; sem a arte, só o rosto com borda verde ou vermelha. Recusa do próprio jogador (`lowWage`, `unhappy`, `smallerClub`, `poorFacilities`) vira a cena triste com "Tentar de novo"; as outras recusas (regras) continuam na linha de erro. A ficha só é atualizada ao fechar o resultado (atualizar antes remontava a janela). Cenas pintadas no ComfyUI com `data_process/assets/renewal_mock.py`.

## Colocar à venda na renovação (8.8.2)

Report de tester. A janela de renovação (`ContractOfferModal`, `onListForSale`) tem "Colocar à venda": fecha a renovação e abre o preço pedido da ficha (`ListToggles`, `priceRequest`).

## Renovar pelo Elenco (8.8.9)

Report de tester. O botão Renovar da tabela do Elenco abre a `ContractOfferModal` ali mesmo (e a promessa de renovação de uma conversa também), sem ir à ficha.

Renovação do técnico (8.9.37, report de tester): `years` é o tamanho do contrato novo a partir de agora (`renewalUntil`: `contractEndFor` com os anos, nunca antes do fim atual), até 5 e limitado pela idade; antes os anos eram somados ao que faltava e um jovem com 2 temporadas restantes não assinava 5. O diretor continua somando pela regra da IA (`renewalWithinLimits`).

Id repetido do jovem de reposição (10.4.3, report do usuário): o id do jovem era `youth_<clube>_<prefixo>_<tamanho do elenco>`, e três emprestados voltando no mesmo dia deixavam o elenco do mesmo tamanho três vezes: três jogadores com um id só (a tabela do Elenco repetia linhas). `refillSquad` agora acrescenta `_2`, `_3`… quando o id já existe no elenco ou na base. Saves com o problema foram consertados à mão (`dedupe_ids.py`, backup em `persistent/backup-dup-ids-20261111`).

## Rescindir pelo Elenco (12.18.2)

Report do usuário (não dava para dispensar um jogador ruim). O botão de rescisão (`TerminateButton compact`) fica na tabela do próprio Elenco, ao lado de vender e conversar; a janela mostra a multa antes de confirmar. Bloqueio só com o elenco de 14 jogadores ou menos (`terminationBreaksDepth`, a regra das vendas, `TERMINATION.MIN_SQUAD`); a posição abaixo do mínimo vira um aviso na janela (`terminationThinLine`, o `thin` do `GET .../terminate`).

## Renovação parte do salário atual (12.29)

Report de jogadores (ganha ~€2 mil, pedia €10 mil). Numa renovação no próprio clube (`DemandContext.renewal`: rota `renew`, `demand`, diretor e promessa de renovação; também o cedido por empréstimo, pelo contrato do clube dono) o pedido de hoje (curva × importância × jovem × moral × personalidade × negociação) é limitado ao salário atual: entre `atual × RENEWAL_FLOOR` (0,9) e `atual × (1 + RENEWAL_RAISE_CAP[tier natural pela receita])` (LOW 0,15 · MEDIUM 0,25 · HIGH 0,40 · ELITE 0,40), em `CONTRACT_CONFIG`. Sem contrato, a regra de antes. A IA (`renewalContract`, virada, renovação antecipada) não muda; a recusa do revoltado sem promessa continua. A rota `demand` devolve `renewalCap` e a janela mostra "Renovação: até +N% sobre o salário atual".

## Jogador livre sem luvas (12.29)

O humano contratando um livre: sem luvas, sem o prêmio de salário (`WAGE_PREMIUM` só no pré-contrato) e o pedido × `freeWaitMult` = 1 − `FREE_WAIT_DISCOUNT` (0,25) × min(1, dias no pool / `FREE_WAIT_DAYS` (90)), a partir de `FreeAgent.since` (`DemandContext.freeSince`, `freeArrivalCtx`). A disputa com rivais da IA continua pela preferência (salário, prestígio, titularidade). A rota `demand` devolve `freeDays` e `freeWait` ("Sem clube há N dias: −N%"); a rota `sign` ignora `bonus` e não lança luvas no extrato. A IA no `freeAgentTick` também não paga luvas.


## Livre veterano (12.32)

Report de tester. Um livre de 30 anos ou mais pede menos: × (1 − `FREE_VETERAN_PER_YEAR` 0,08 × (idade − 29)), até −40% (`FREE_VETERAN_MAX`), em `freeVeteranMult` (só com `DemandContext.freeAgent`, posto por `freeArrivalCtx("free")`). Soma com o desconto do tempo sem clube. A rota `demand` devolve `freeVeteran` e a janela mostra a linha. A IA (`renewalContract`) não muda.

## Contrato por produtividade (12.32)

Report de tester. Lógica pura em `src/Domain/contracts/productivity.ts` (`PRODUCTIVITY`, com teste).

- Só jogador de 30+ (`productivityAllowed`), no clube humano: renovação (não com ele emprestado a outro clube, 400 `noProductivity`) e contratação de livre. `{ productivity: { appearance, goal } }` no corpo (`parseContractBonus`: inteiros ≥ 0 até €50M; os dois 0 = sem bônus; outro valor 400 `invalidBonus`); vai para `PlayerContract.bonus`.
- Aceite (`evaluateContractOffer({ ..., productivity })`): fixo ≥ 60% do pedido (`FIXED_MIN_SHARE`) e fixo + bônus esperado ≥ pedido. Esperado por semana = 0,8 × (por jogo + gols por jogo × por gol) (`expectedWeeklyBonus`); gols por jogo da temporada (5+ jogos), senão da última linha do histórico com 5+ jogos, senão pela linha (atacante 0,35, meia 0,12, zagueiro 0,04, goleiro 0). Na disputa com rivais por um livre conta o fixo + o esperado.
- Pagamento: no avanço do dia, cada jogo oficial do clube em que ele tem nota paga por jogo + gols × por gol (`productivityEntries`), linha `wages` com `ref.stage = "productivity"` ("Bônus por produtividade"). Jogos de base e de seleção não pagam. A folha semanal e o teto da folha contam só o fixo.
- Tela: chip "Contrato por produtividade" na renovação e no livre (`ProductivityFields`, quando a rota `demand` devolve `productivity`), abre em 70% fixo e o resto em bônus; mostra o esperado e se passa.
- A IA não usa. Sem renovação automática do bônus: a renovação seguinte decide de novo.

## Renovação de quem estourou (12.33)

Report de tester. Na renovação no próprio clube, o teto de aumento sobe para `RENEWAL_BREAKOUT_CAP` (+50% desde a 12.62.1, report do usuário; antes +100%) quando ele estourou (`renewalBreakouts`): estrela verde (prodígio), azul (ótima fase), dourada (top 25 do mundo, `getStarPlayers`) ou um prêmio individual em vigor (`awardBoost` com `mult` ≥ `AWARD_BREAKOUT_MIN_MULT` 1,12: a seleção da temporada não conta). O pedido de hoje continua o mesmo; só o limite muda. A rota `demand` devolve `renewalBreakout` (lista separada por vírgula) e a janela diz o motivo ("até +50% sobre o salário atual, porque virou prodígio"). O diretor não usa (renova pela regra da IA).

## Reposição sem livre ruim (12.60.2)

Report do usuário (o PSG, clube ELITE, contratou na virada dois goleiros livres de 33 e 34 anos com os atributos zerados: os bons livres tinham 35+ e ficavam de fora). Na reposição da IA (`refillSquad`) um livre só entra se o nível dele for pelo menos o do jovem que o clube criaria na vaga (`makeYouthPlayer`: cópia do pior da linha com os atributos −1); senão entra o jovem. O reforço diário de livres (`freeAgentTick`) já exigia a faixa da necessidade (média do time − 0,3).
