# Instalações do clube: estádio, CT e base

Spec: `docs/superpowers/specs/2026-10-04-facilities-design.md`. Etapa 24 do `docs/ROADMAP.md`, versão **3.9**.
Visual: `.claude/rules/ui-standard.md`. Diretoria: `board-fans.md`. Extrato: `finances.md`. Staff: `staff.md`.

## Regra

- Só o **clube do jogador** grava instalações (`Squad.facilities`, `ClubFacilities` em `src/types/facilityTypes.ts`).
  A IA usa o **nível implícito do tier** (LOW 2, MEDIUM 3, HIGH 3, ELITE 4, centrado no neutro 3) para o CT, como o
  staff, e continua com a bilheteria antiga (capacidade × 0,65). Sem migração (protótipo).
- **Efeito no mundo (estimado pelas parcelas de tier do mundo inicial, LOW 24% / MEDIUM 53% / HIGH 19% / ELITE 3%):**
  nível médio do CT ~2,8; recuperação diária média × 0,998, lesão de treino × 1,003, DP de treino × 0,996 (LOW
  × 0,985 / 1,025 / 0,975; ELITE × 1,04 / 0,925 / 1,05). A base da IA é sempre neutra (o tier já está no
  `YOUTH.TIER_BONUS`): as safras da IA não mudam.
- As instalações são **do clube**: criadas no `createSave` e no `takeOverClub` (`initialFacilities`: setores pela
  capacidade; desde a 6.2.2 os itens pelo percentil de receita do clube, ver "Instalações vivas" → Criação), apagadas no `releaseHumanClub` (o estádio construído
  fica em `venue.capacity`, obras em andamento são abandonadas). O start kit não as carrega (`stripHumanOnly`) e
  `applyRandomStartKit` as restaura.
- Aba **Clube** na barra superior (`/club`, #120, desde a 5.1; antes ficava em Finanças → Instalações); cartão
  **Obras** no Painel. Desde a 5.1 os níveis de conforto, CT e base são derivados dos dez itens (seção "Instalações
  vivas" no fim).

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/Domain/facilities/facilityConfig.ts` | Constantes (`FACILITIES`) |
| `src/Domain/facilities/facilities.ts` (+ teste) | Puro: setores, capacidade efetiva, demanda, público, conforto, custos/prazos, manutenção, decisão da diretoria, obras e parcelas (`advanceFacilities`), dia de jogo (`facilitiesMatchday`), efeitos do CT e da base |
| `src/Domain/facilities/facilityMessages.ts` | Inbox `facilities` (`approved`, `refused`, `completed`, `attendance_record`) |
| `src/backend/facilityWorld.ts` | E/S: tier da liga, custo por lugar (peso do país do ranking de técnicos × tier), `withInitialFacilities` |
| `src/backend/facilityRoutes.ts` | `GET /api/saves/:id/facilities`, `POST /api/saves/:id/facilities/request` |
| `src/backend/advanceDay.ts` | Bloco financeiro: obras do dia, público dos jogos em casa, bilheteria pelo público, parcelas, mensagens adiadas |
| `src/Domain/advanceDay/financial.ts` | `PlayerHomeFixtureToday.attendance/priceMult`; manutenção na segunda (`facilities_upkeep`) |
| `src/Domain/advanceDay/dailyTraining.ts`, `dailyRest.ts`, `matches.ts` | Efeitos do CT na recuperação, lesão de treino, DP do treino e (condição, clube do jogador) DP de partida |
| `src/Domain/youth/youth.ts` | Efeitos da base na safra |
| `src/GameInterface/Facilities/FacilitiesView.tsx`, `facilitiesApi.ts`, `FacilityItemsPanel.tsx` | Tela Clube (`ClubScreen.tsx`, `/club`) |
| `src/Domain/facilities/facilityItems.ts`, `pitch.ts` (+ testes) | Itens, condição, desgaste, efeitos; gramado da IA e de cada jogo |
| `src/GameInterface/Dashboard/HomeCards.tsx` (`WorksCard`) | Cartão Obras |
| `src/GameInterface/MatchPreviewScreen.tsx` | Público esperado / capacidade (jogo em casa) |

## Estádio

- 4 setores (Norte, Sul 18% cada; Leste, Oeste 32% — laterais maiores); a soma é `venue.capacity`.
- **Ampliar:** +1.000 a +10.000 lugares (múltiplos de 1.000), um setor por vez. Custo por lugar =
  `clamp(1.500 + 4.500 × peso do país × fator do tier, 1.500, 6.000)` (peso do país = `countryWeight` do ranking de
  técnicos, cache `meta.managerWeights` ou calculado e guardado em memória; fator do tier 1 / 0,75 / 0,55 / 0,4).
  Prazo 8 + 22 × (lugares − 1.000)/9.000 semanas (8..30). Durante a obra o setor conta metade. Na conclusão,
  `venue.capacity` = soma dos setores. A receita estimada (`clubAnnualRevenue`, base do custo operacional e do fator
  de salário) conta no máximo os lugares que a demanda enche: min(capacidade, capacidade âncora × (seguidores /
  seguidores âncora)^0,7); lugares novos vazios não sobem a receita (teste).
- **Conforto 1–5:** ingresso × (1 + 0,06 × (nível − 1)). Obra: €100/160/240/350 por lugar para os níveis 2..5, 8..20 semanas.

## Demanda e público

```
demanda = capacidade âncora × ocupação da torcida (stadiumFillRate) × (seguidores / seguidores âncora)^0,7
        × tier da liga (1 / 0,6 / 0,4 / 0,3, relativo ao tier âncora) × fase da temporada
público = min(capacidade efetiva, demanda)
bilheteria = round(público × preço × conforto)        (público sem arredondar; 0 em campo neutro)
fase = 1,04 (primeiros 10% da janela da liga) · 0,98 (meio) · 1,06 (últimos 20%)   — média ≈ 1,002
```

**Calibração preservada por construção:** a âncora é o estádio, os seguidores e o tier no momento em que as
instalações são criadas. Com as instalações padrão (capacidade âncora, conforto 1) e fase neutra, o público é
`capacidade × ocupação` e a bilheteria é exatamente `gateRevenue(capacidade, tipo, neutro, ocupação)` (teste
`default facilities sell exactly the old gate`). A única diferença num jogo é a fase (−2% a +6%, média +0,2% na
temporada). A IA não muda. Ampliar acima da demanda não rende: o gráfico mostra a ocupação para o jogador decidir;
a demanda cresce com os seguidores (sucesso), cai com o rebaixamento.

Cada jogo em casa grava uma linha em `facilities.attendance` (data, competição, adversário, público, capacidade,
demanda; últimas 80) e o recorde (`facilities.record`). Recorde batido (havendo um anterior) → inbox.

## CT e base (níveis 1–5, nível 3 neutro)

| Nível | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| CT: recuperação diária | ×0,97 | ×0,985 | ×1 | ×1,04 | ×1,08 |
| CT: lesão no treino | ×1,05 | ×1,025 | ×1 | ×0,925 | ×0,85 |
| CT: DP do treino | ×0,95 | ×0,975 | ×1 | ×1,05 | ×1,10 |
| Base: nível da safra | −0,30 | −0,15 | 0 | +0,15 | +0,30 |
| Base: tamanho da safra | 3–5 | 3–5 | 3–5 | 3–5 | 3–6 |
| Base: chance de promessa | 3% | 4% | 5% | 7% | 9% |

- O CT multiplica os efeitos do staff (`staffEffectsOf`) na recuperação (descanso, dia de treino e quem não jogou no
  dia de jogo), na lesão de treino pesado e na DP do treino. **Nunca dentro da partida:** o motor, o quickSim, o fôlego de quem
  jogou e a familiaridade de estilo não mudam. A DP de partida só muda pela **condição** dos itens do CT do clube do
  jogador (abaixo de 40%, ver "Efeitos abaixo de 40%"); o nível do CT não mexe nela.
- A base entra em `generateIntake` **relativa ao nível implícito do tier** (`academyEffectsOf`: efeito do nível
  3 + nível − implícito): a IA fica sempre no neutro (o tier já conta no `TIER_BONUS`) e o clube do jogador ganha
  ou perde só pelos níveis que construiu acima ou abaixo do implícito do seu tier.
- Obras: custo = receita anual × 3/6/12/20% (CT, níveis 2..5) ou × 2/4,5/9/15% (base); 12..40 semanas.
- **Manutenção semanal** (`facilities_upkeep`, segunda): receita anual × (0,4% por nível do CT + 0,3% por nível da
  base **acima do nível implícito do tier**) / 52. Com os níveis iniciais é 0: o custo operacional (25% da receita)
  já cobre as instalações da classe do clube.

## Diretoria e dinheiro

> **Histórico (até o craft, 12.20).** Aprovação da diretoria, parte paga por ela e parcelas mensais valem só para as
> obras em andamento de um save de antes, que terminam pela regra antiga. Toda obra nova é montada com componentes:
> seção "Craft (fase 1)" no fim.

- O jogador pede (`POST .../facilities/request` com `{ kind: "stand", stand, seats }` ou
  `{ kind: "comfort" | "training" | "academy" }`, sempre o próximo nível). Uma obra por tipo ao mesmo tempo
  (409 `busy`); nível 5 → 400 `maxLevel`; corpo inválido → 400; desempregado → 409 `noClub`; dono do save; trava do save.
- `boardDecision`: saldo negativo → `negative_balance`; diretoria < 50 → `board_low`; 50–69 e custo > 10% da receita
  anual → `too_big`; ≥ 85 a diretoria paga 25% (85) a 50% (100); a parte do clube tem de caber no saldo **menos o
  que falta pagar das obras em andamento** (`committedSpend`) → `no_money`.
  A tela mostra a previsão com a mesma função.
- **Parcelas mensais:** n = ⌈dias da obra / 30⌉; a parcela k vence em início + 30k dias (a primeira no próprio dia da
  aprovação, cobrada pelo avanço desse dia), todas pagas até o fim. Cada parcela: `facilities` (−custo/n) e
  `board_funding` (+parte da diretoria/n). As partes somam exatamente o custo e a parte da diretoria. A invariante do
  extrato (soma = saldo) continua, pois tudo passa por `recordMoney`.
- Inbox: `approved` na hora (rota); a recusa só aparece na tela (sem mensagem, o pedido acabou de ser feito);
  `completed` e `attendance_record` adiados para depois do `clearInbox`.

## Telas

- **Clube** (`/club`; `/finances?tab=facilities` redireciona): KPIs (capacidade, público médio da
  temporada, recorde, ingresso); estádio em SVG visto de cima, setores coloridos pela ocupação média (só exibição:
  a média da temporada repartida com leve preferência pelo setor Oeste) com rótulos em HTML (lugares, %); clicar num
  setor abre o painel de ampliação (+1K … +10K, custo, prazo, nova capacidade, previsão da diretoria, "Pedir à
  diretoria"); conforto; gráfico do público por jogo em casa (barras: jogados cheios, estimados tracejados) contra a
  capacidade (linha) e a demanda (tracejada), com tooltip; cartões do CT e da base (5 marcas, efeito atual e do
  próximo nível, custo, prazo); obras com barra de progresso e entrega; manutenção semanal.
- **Visão geral:** a projeção de bilheteria usa o mesmo público; filtros e linhas do extrato com os tipos novos.
- **Painel:** cartão Obras só com obra em andamento ou concluída nos últimos 7 dias.
- **Prévia da partida:** público esperado / capacidade nos jogos em casa (fora de campo neutro; a rota só é
  chamada para jogo em casa). As previsões (prévia, gráfico, projeção de bilheteria) usam a capacidade no dia do
  jogo (`DemandInput.date`): o setor conta pela metade só até o fim da obra e, depois, com os lugares novos.

## `/test`, `/lab`

Sem efeito dentro da partida (o CT age só no treino e na recuperação entre jogos; a base, na virada): nada a exibir.
O `/lab` (congestão) não aplica o CT: os elencos sintéticos não têm clube.

## Testes e smoke

```
bun test src/Domain/facilities src/backend/facilities.routes.test.ts src/Domain/youth \
  src/Domain/advanceDay/dailyTraining.test.ts src/Domain/advanceDay/matches.test.ts src/Domain/finance
```

`facilities.routes.test.ts`: dono do save, validação, recusa sem dinheiro, aprovação com a diretoria pagando 50%,
`busy`, parcela e verba no extrato com a soma = saldo, conclusão (capacidade nova, parcelas = custo, inbox),
demissão → clube da IA sem instalações e 409 `noClub`.

`scripts/season-rollover-smoke.ts`, seção "Instalações": a diretoria (forçada a 90 no pedido) aprova +1.000 lugares
no setor Leste; a obra termina na corrida; `venue.capacity` +1.000; os jogos depois usam a capacidade nova; público
nunca acima da capacidade; parcelas = custo e verba = parte da diretoria; bilheteria da liga = público × preço;
nenhum clube da IA grava instalações. A checagem de bilheteria da seção "Diretoria" e a do saldo na virada passaram
a considerar o público e as parcelas do dia.

## Limitações

- A ocupação por setor no desenho é ilustrativa (o público não é simulado por setor).
- Na partida ao vivo (#137) o setor em obra no dia do jogo em casa aparece vazio e como canteiro de obras no estádio desenhado (`MatchCrowd.works`, `standsUnderWorksOn`); só desenho, o público já conta o setor pela metade.
- A demanda não distingue adversário nem competição (só a fase da temporada); um clássico lota como um jogo comum.
- O custo por lugar usa o peso do país do ranking de técnicos; sem cache na meta ele é calculado na primeira consulta
  (lê os elencos de nível 1 do país e das 5 grandes) e guardado em memória por processo, por país e temporada.
- A familiaridade de estilo e a evolução da base fora de jogo (`developYouthSeason`) usam só o auxiliar, não o CT.

## Instalações vivas (Etapa 34, 5.1)

Spec: `docs/superpowers/specs/2026-10-08-living-facilities-design.md`. Plano: `docs/superpowers/plans/2026-10-08-living-facilities.md`.

### Itens

`ClubFacilities.items: Record<FacilityItemId, FacilityItem>` (`{ level 1..10, wear ≥ 0, condemned?, alert? }`), só o
clube do jogador. Os níveis 1–5 de conforto, CT e base são **derivados**: `groupLevel` = média dos níveis dos itens do
grupo / 2 (contínuo; item interditado conta nível 1), `comfortLevel` = nível dos assentos / 2; as tabelas 1..5 são
lidas por interpolação (`lerpLevel`). Saves sem `items`: recriados pelo `initialFacilities` na primeira leitura da rota.

| Item | Grupo | Vida (temporadas, nível 5) | Desgaste (tempo / jogos em casa / treinos) | Jardineiro |
|---|---|---|---|---|
| `stadiumPitch` Gramado do estádio | estádio | 1 | 0,40 / 0,60 / 0 | sim |
| `seats` Arquibancadas e assentos | estádio | 4 | 0,60 / 0,40 / 0 | — |
| `stadiumStructure` Estrutura e iluminação | estádio | 5 | 1 / 0 / 0 | — |
| `trainingPitches` Campos de treino | CT | 1 | 0,40 / 0 / 0,60 | sim |
| `gym` Academia | CT | 2 | 0,30 / 0 / 0,70 | — |
| `pool` Piscina | CT | 4 | 0,60 / 0 / 0,40 | — |
| `physio` Fisioterapia | CT | 3 | 0,70 / 0 / 0,30 | — |
| `canteen` Refeitório | CT | 5 | 1 / 0 / 0 | — |
| `academyPitches` Campos da base | base | 1,5 | 1 / 0 / 0 | metade |
| `academyLodging` Alojamento da base | base | 4 | 1 / 0 / 0 | — |

```
condição = 100 × (1 − min(1, wear)²)          (interditado: 0)      40% ⇔ wear 0,775 · 15% ⇔ wear 0,922
Δwear/dia = [tempo/365 + jogos × jogos em casa hoje/25 + treinos × sessão/200] / (vida × (0,75 + 0,05 × nível))
            × jardineiro (só gramados)          sessão = leve 0,7 · normal 1 · pesado 1,3 (0 em jogo, folga, sem clube)
```

Criação (6.2.2): cada item no nível `START_LEVEL.MIN + SPAN × percentil da receita do clube no mundo` (2 + 6 × p: ≈ 2 nos menores, ≈ 8 no topo, receita = TV + comercial contra o mundo base, `revenuePercentileOf`, `facilityWorld.ts`) ± `JITTER` 1,5 sorteado por clube e item (`facl:<clube>:<item>`), assentos incluídos. Medido no mundo de 2026-10-12: Premier 7–9, Brasileirão A 6–8, Championship 3–7, Quênia 3–5. A largada deixa de ser neutra: um clube com CT/base abaixo do implícito do tier começa com efeitos abaixo do neutro, e acima, acima. `ClubFacilities.startLevels` guarda os níveis de CT e base da largada: a manutenção só cobra acima de max(implícito, largada). Sem percentil (testes) vale a regra antiga (2 × implícito, assentos 2). Desgaste
inicial determinístico (`fac:<clube>:<item>`): gramados 0,05–0,25, demais 0,05–0,45 — nada abaixo de 40%.

### Efeitos abaixo de 40% (`itemEffects`, `FACILITIES.WEAR`)

`penalty = clamp((40 − cond)/40, 0, 1)`; cada efeito `1 + (máximo − 1) × penalty`.

| Item | Efeito | Em 0% | Onde |
|---|---|---|---|
| Gramado do estádio | Lesões dos dois times nos jogos em casa | ×1,6 | `matchInjuryMults` (motor), `staffMult` (quickSim) |
| Assentos | Demanda; preço | ×0,90; ×0,95 | `demandOf`, `comfortPriceMult` |
| Estrutura | Demanda | ×0,95 | `demandOf` |
| Campos de treino | Lesão no treino pesado; chance nova no normal/leve (até 0,5%); DP do treino | ×1,6; `HEAVY × 0,5 × penalty`; ×0,95 | `trainingGroundEffectsOf` |
| Academia / refeitório | DP do treino | ×0,93 / ×0,97 | idem |
| Campos de treino + academia + refeitório (média da condição) | DP de partida, só crescimento (nunca o declínio por idade) | ×0,82 (`CT_MATCH_DEV_MIN`) | `matchDevMult` → `finalizeSquadsAfterMatch` |
| Piscina | Recuperação diária | ×0,97 | idem |
| Fisioterapia | Recuperação; dias fora de toda lesão nova (com o médico) | ×0,97; ×1,25 | idem; `injuryDurationMult` (nível: ×(1 − 0,03 × (nível − 2 × implícito)), 0,85..1,15) |
| Campos da base / alojamento | Nível da safra; promessa | −0,15 cada; ×0,8 | `academyEffectsOf` |

Abaixo de **15%** o item fica `condemned` (condição 0, nível 1 no grupo) até a **reconstrução**; não aceita reforma.
Mensagens `worn` (cruzou 40%) e `condemned` (15%), uma por cruzamento (`alert`), adiadas para depois do `clearInbox`.

### Gramado de todo jogo (`src/Domain/facilities/pitch.ts`)

`matchPitchCondition(mandante, fixture, janela, data)`: campo neutro 90; mandante humano com itens → condição do
`stadiumPitch`; IA → `START[tier] − DROP[tier] × fração da janela da liga do mandante` (START 70/80/88/94, DROP
40/44/40/30 por LOW/MEDIUM/HIGH/ELITE; nada gravado, renova na temporada nova). Calculado no `advanceDay` antes de
cada partida (motor e quickSim), gravado em `MatchEvent.pitchCondition`, e devolvido pelo `/api/match-setup`
(`pitchCondition`, prévia "Gramado: N%"). Fator `pitchInjuryMult` × staff nas lesões dos dois times.

### Jardineiro

Fator dos gramados = curva das estrelas do melhor (1★ ×1,3, 3★ ×1, 5★ ×0,75) × 0,9 por jardineiro a mais; sem
jardineiro ×1,6; campos da base com metade do desvio. Limite LOW 1 · MEDIUM 1 · HIGH 2 · ELITE 2 (`staff.md`).

### Reforma, reconstrução, melhoria (`POST .../facilities/request`)

Um item que aparece com 100% (condição arredondada, a partir de 99,5) não tem reforma (8.6.9, report de tester: um item 10/10 ainda oferecia obra).

| Pedido | Corpo | Regra |
|---|---|---|
| Reforma | `{ kind: "repair", item, to }` | `to` múltiplo de 5, acima da condição, ≤ 100; item não interditado |
| Reconstrução | `{ kind: "rebuild", item }` | só abaixo de 15% ou interditado; volta a 100% no mesmo nível |
| Melhoria | `{ kind: "upgrade", item }` | +1 nível (≤ 10), 100% na entrega |
| Obras de grupo | `comfort` / `training` / `academy` | próximo nível do grupo; cada item do grupo vai a `max(nível, 2 × novo)` e 100% |

`valor = receita × VALUE_SHARE[item] × nível / 6`; reforma = valor × Δcondição/100 × 0,6; reconstrução = valor;
melhoria = valor(nível + 1) × 0,6 × tamanho(nível + 1). Prazos: reforma = ⌈REPAIR_WEEKS × Δcondição/100 × tamanho(nível)⌉
(mínimo 1), reconstrução = ⌈REBUILD_WEEKS × tamanho(nível)⌉, melhoria = ⌈REBUILD_WEEKS × 0,6 × tamanho(nível + 1)⌉, com
`tamanho(n) = worksSizeFactor(n) = 0,4 + 0,1 × n` (`FACILITIES.WORKS`; 1 no nível 6, 1,4 no 10, 0,6 no 2; #152). **Reforma pequena** (histórico, antes do craft: ≤ 2% da receita anual, `SMALL_REPAIR_SHARE`) era paga na hora (`payRepairNow` + `recordMoney`, uma linha `facilities` com
`ref.facility = "repair"`, num `BufferingSaveDAL` da requisição), sem diretoria; `no_money` se o saldo menos o
comprometido não cobre; reforma grande, reconstrução e melhoria passavam pelo `boardDecision` com parcelas mensais.
Desde o craft os custos e prazos acima continuam a base da receita de cada obra (seção "Craft").
Um projeto por item (`itemBusy`; obra de grupo ocupa o grupo, 409 `busy`); 400 `invalidRequest` (pedido impossível
para o item) ou `maxLevel` (melhoria no nível 10). Entrega: condição no alvo, `condemned`/`alert` saem, inbox
`repaired` (melhoria: `upgraded`). Extrato: `facilityRepair/Rebuild/Upgrade` e `boardFundingItem` com o item.
`GET .../facilities` traz `items` (nível, condição, efeitos, obra, cotações de reforma +25/+50/100%, reconstrução e
melhoria, cada uma com `build`: receita, o que falta, componentes travados e `canBuild`; o antigo `forecast` saiu).

### Contratação

`facilitiesAppeal` = condição média do CT (≤ 21 anos: média de CT e base); só o clube do jogador (IA = 100).
Numa contratação (não na renovação) o pedido ganha `facilities = 1 + 0,10 × clamp((50 − appeal)/50, 0, 1)`
(`demandBreakdown`, linha "Instalações ruins: +N%"); recusa `poorFacilities` com ambição ≥ 17 e CT < 25% (compra,
livre, pré-contrato → 400); `preferenceScore` desconta até 0,10 (`preferredClub` pode responder `facilities`).
A rota `demand` devolve `facilities` (e `refusesPoorFacilities` quando o olheiro vê a ambição).

### Uma obra por área (#152, 5.9)

Decisão do usuário: **no máximo uma obra ao mesmo tempo por grupo** — estádio (setores, conforto, gramado, assentos,
estrutura), CT e base: 3 no total. `projectGroup`/`requestGroup`/`groupBusy`/`busyGroups` (`facilities.ts`). A reforma
pequena paga na hora (`FacilityProject.paidNow`) **não** ocupa a vaga e pode ser pedida com a área ocupada (desde que o
item esteja livre). Na rota, a ordem é: item ocupado → 409 `busy`; sem cotação → 400; reforma pequena → paga; área
ocupada → 409 `{ error: "busy", group }`; depois a diretoria. `GET .../facilities` devolve `busyGroups`; a tela mostra
"Obras em andamento: N de 3", o selo "Obra em andamento" na área e desliga o pedido com "<área>: já há uma obra em
andamento". Os setores e as obras de grupo já cresciam com o tamanho (8..30 semanas pelos lugares; níveis 1..5).

### Telas (#120)

Aba **Clube** na barra superior (`/club`, `ClubScreen` → `FacilitiesView`), depois de Formação: as instalações saíram de
Finanças (que fica só com o dinheiro; `/finances?tab=facilities` redireciona para `/club`). Seção **Instalações em
detalhe** (`FacilityItemsPanel`, visual desde a 5.9, #132): por área (Estádio, CT, Base) uma grade de cartões, cada item
com o desenho (`FacilityItemArt`: SVG inline 160×100 só com tokens do tema, a cor de destaque segue a condição —
primária ≥ 40, âmbar 15–39, vermelha < 15 —, hachurado se interditado, guindaste com obra), "N de 10", barra de
condição e o efeito abaixo de 40% ou a obra em andamento. Escolher um cartão abre o painel do item (desenho maior,
Reformar até +25/+50/100% / Reconstruir / Melhorar em chips, custo, prazo, condição e nível antes → depois, "Pago pelo
clube" ou a previsão da diretoria, e o aviso de área ocupada), com as cotações que a rota já devolve.
Desenho pintado de cada item (8.1.25): uma pintura por nível, 1 a 10 (`paintedFacility(item, nível)`, `facility-<id>-<1..10>.webp` no volume de arte, `?r=` com `FACILITY_ART_REVISION` para furar o cache), do mais humilde ao de elite, cada cena com o entorno (céu, morros, cidade, janelas para a noite; madeira e cor na fisioterapia e no refeitório). Layout vetorial por nível em `data_process/assets/facilities.py`, pintado pelo FLUX img2img em `data_process/assets/paint_facilities.py`.
Item em obra com o visual novo (8.1.20): sobre a pintura escurecida vai uma camada pintada de obra (andaimes com tela laranja, barreiras listradas, refletor de obra; grua por fora, lona pendurada por dentro: academia, piscina, fisioterapia, refeitório), `facilityWorksOverlay`, `facilities-works/works-<outdoor|indoor>.webp` (layout PIL + FLUX img2img, recortado pela máscara do layout, `data_process/assets/facility_works.py`). Sem o visual novo, a grua desenhada.
Painel: Obras mostra as reformas (link para `/club`), Atenção lista itens desgastados/interditados da última semana.
Prévia: "Gramado: N%" (vermelho abaixo de 40). Desempregado: `/club` vira a tela "Sem clube".

### `/test`, `/lab`

`/test`: seletor **Pitch** (100/90/60/40/20/0, padrão 90) para o jogo todo, `EnergyPanel` com `pitch N% · injury ×`,
QuickSim com a condição, cenário `bad-pitch` (10%), `debugLog('injury')` com `injuryMult`. `/lab`:
`Variant.pitchCondition` (slider; a da variante A vale para o jogo), rótulo `· pitch N%`, linha "Pitch" no `PairDetail`.

### Medições (2026-10-08)

**M1/M2 — lesões pelo gramado** (`bun scripts/injury-calibrate.ts 300 --pitch none,ai,20,90 --quicksim`; motor
Premier + Championship, 600 jogos por modo, fôlego 88, mesmos pares e mesmo `Math.random` por jogo — o motor carrega
estado entre partidas, então o pareamento não é exato: o modo 90 = sem gramado deu ×1,021 só de ruído; quickSim 26
ligas × 3000 jogos, pareado e exato):

| Modo | Motor (lesões/jogo) | × sem gramado | quickSim | × sem gramado |
|---|---|---|---|---|
| sem gramado (antes) | 0,240 | 1 | 0,256 | 1 |
| IA (tier × fração sorteada; média 64%, 9,3% dos jogos abaixo de 40%) | 0,245 | 1,021 | 0,257 | 1,005 |
| 20% | 0,333 | 1,389 | 0,332 | 1,298 |
| 90% | 0,245 | 1,021 (ruído) | 0,256 | 1,000 |

Metas: volume do mundo na faixa 0,15–0,5 e ≤ +3% sobre o sem gramado (✓: +0,5% exato no quickSim; o +2,1% do motor é
ruído, igual ao do modo 90); gramado 20% × 90% ~×1,3 (✓: quickSim ×1,30; motor ×1,36 sobre o 90, ruído de ±13% com
~150–200 lesões). `AI_PITCH` não mudou.

**M3 — CT ruim na evolução** (`bun scripts/development-pace.ts --ct 20 [--sessions 200]`, caso realista de 3
temporadas; com o CT a 20%: DP do treino ×0,927 e, desde a decisão de 2026-10-08, DP de partida ×0,910
(`CT_MATCH_DEV_MIN` 0,82 em 0%); a 0%: ×0,857 e ×0,82).

| Δ média 13 (linha / goleiro), CT 90% → 20% | 18 anos | 21 | 24 |
|---|---|---|---|
| 38 treinos/temporada | 0,390 → 0,367 (−5,9%) / 0,731 → 0,677 (−7,4%) | 0,313 → 0,279 (−10,9%) / 0,538 → 0,523 (−2,8%) | 0,251 → 0,238 (−5,2%) / 0,438 → 0,408 (−6,8%) |
| 200 treinos/temporada | 0,559 → 0,526 (−5,9%) / 1,038 → 0,977 (−5,9%) | 0,390 → 0,367 (−5,9%) / 0,754 → 0,677 (−10,2%) | 0,326 → 0,297 (−8,9%) / 0,608 → 0,592 (−2,6%) |

Média das 12 células: **−6,5%** (meta −5% a −8% ✓; antes, só com a DP do treino, −2,2%: de 0% a −7,2% por célula).
O passo de 0,1 e a virada que zera o progresso deixam cada célula em degraus (uma célula anda 0,0077 por passo de um
atributo, 1–3% do Δ), por isso a calibração é pela média, como em `development.md`: 0,86 dava −5,5%, 0,84 −6,0%, 0,82
−6,5%, 0,80 −7,9% (com a linha de 21 anos saltando para −17%). Com o CT a 40% ou mais nada muda (teste).

**M4 — linha do tempo do desgaste** (`bun scripts/facilities-wear.ts`, nível 6 novo, 278 dias de temporada com 25
jogos em casa e 199 treinos normais, 87 dias de entressafra): gramado do estádio a 40% em **0,43 temporada (19/01)**
sem jardineiro, **0,71 (30/04)** com 3★, 1,09 (set. da temporada seguinte) com 5★ — meta ~0,5 / ~0,8 (✓, 3★ em fim de
abril); campos de treino iguais ao gramado; estrutura a 96% / 85% / 67% no fim de cada uma das 3 temporadas (nunca
abaixo de 40% ✓); academia a 40% em 1,52 temporada, fisioterapia em 2,41, assentos/piscina/refeitório/alojamento acima
de 40% nas 3 temporadas.

**M5 — contratação** (`bun scripts/facilities-wear.ts --demand`): pedido ×1,00 com o CT a 100% e 50%, ×1,05 a 25%,
×1,10 a 0%; recusa só com ambição ≥ 17 e CT abaixo de 25% (ambição 16 aceita sempre) ✓.

### Testes

```
bun test src/Domain/facilities src/backend/facilities.routes.test.ts src/backend/facilities.advanceDay.test.ts \
  src/Domain/contracts src/Domain/negotiation src/Domain/finance/ledgerText.test.ts src/GameInterface/Dashboard
```

Smoke (`season-rollover-smoke.ts`, "Instalações"): condição em 0..100 e sem subir fora de entregas; gramado forçado a
45% → `worn`; reforma pequena pela rota (linha `repair` = custo, sem verba da diretoria) → `repaired` a ~100%; clubes
da IA de liga virada começam a temporada nova num gramado melhor; rota `demand` com o CT a 20% → `facilities > 1`.

## Jogos importantes (Etapa 38, 5.2)

Spec `docs/superpowers/specs/2026-10-08-match-visual-design.md` §6. Só o **clube do jogador** (a IA não muda).

- `matchImportanceMult` (`src/Domain/facilities/matchImportance.ts`): clássico (`isDerby` de `board-fans.md`: mesma
  cidade, ou o líder da liga com jogos) ×1,20; mata-mata de copa ×1,15; mata-mata continental ×1,25 (fase de grupos
  não conta); produto com teto ×1,30. Multiplica a **demanda** (`DemandInput.importance`, ausente = 1): público =
  min(capacidade, demanda), então onde a demanda já passa da capacidade nada muda; jogo comum é idêntico ao de antes.
- Calculada no servidor (`src/backend/matchImportance.ts`, `homeMatchImportance`): no avanço do dia ao empilhar os
  jogos em casa (`HomeGameToday.importance` → `facilitiesMatchday`), no `match-setup` (`crowd.importance`, a prévia e a
  partida usam o mesmo público) e no `GET /facilities` (`importanceByFixture` dos jogos em casa da temporada, com o
  líder de hoje para os jogos futuros — aproximação só de previsão).
- Smoke (seção "Instalações"): no dia de cada jogo de copa em casa do clube do jogador, a demanda da linha ÷ a demanda do
  mesmo dia sem o multiplicador (mesma torcida, seguidores, tier e fase) = ×1,15 (×1,30 com clássico da cidade). Até a
  6.1 a checagem comparava com o jogo de liga em casa mais próximo, o que não é comparável: a torcida move a demanda
  ±15% em poucas semanas e o jogo de liga pode ser um clássico (Man United × Man City, ×1,20, três dias depois da copa).
- Medição (`bun scripts/match-importance-measure.ts`, temporada de jogos em casa: um por adversário da liga, o
  líder — o clube com mais seguidores — conta como clássico, 1,5 jogo de copa em mata-mata, torcida 60):

| Liga | clubes | com clássico por cidade | jogos clássicos por clube | bilheteria: mediana | p90 | máx. |
|---|---|---|---|---|---|---|
| premier_league | 20 | 6 | 2,00 | +2,1% | +6,0% | +6,0% |
| brazil_serie_a | 20 | 14 | 1,85 | +3,0% | +4,0% | +4,0% |
| of_championship | 24 | 0 | 0,96 | +1,7% | +1,7% | +1,7% |

## Tipos de grama e padrão de corte (6.8)

Spec: `docs/superpowers/specs/2026-10-16-pitch-types-design.md`. Lógica em `src/Domain/facilities/turf.ts` e `FACILITIES.TURF`; o gramado de cada jogo em `matchPitch` (`pitch.ts`).

| Grama | Desgaste do gramado | Lesões (jogos em casa) | Custo da obra | Torcida |
|---|---|---|---|---|
| Natural (padrão) | ×1 | ×1 | — | — |
| Híbrida | mais lento | ×1 | reconstrução × 1,5 (`COST_MULT`) | — |
| Sintética | bem mais lento, nunca remenda | ×1,1 nos dois times | reconstrução × 1 | −4 |

- **IA:** o tipo sai do id e do tier (`aiTurfOf`, `AI_SHARE`): LOW 10% sintética, MEDIUM 15% híbrida, HIGH/ELITE 50% híbrida; a queda do gramado da IA × desgaste do tipo; o corte por id (`aiMowingOf`). Campo neutro: 90, natural, listras.
- **Obra `turf`:** `POST .../facilities/request { kind: "turf", turf }`. Custo = valor de reconstrução do gramado × `COST_MULT`, prazo da reconstrução, diretoria + parcelas mensais, ocupa a vaga de obra do estádio. Entrega com o gramado a 100% e inbox `facilities` / `turf_changed`; sintética tira 4 de torcida.
- **Corte:** `PUT .../facilities/mowing { mowing }` (listras, xadrez, diagonal, círculos), grátis, a qualquer hora, fora da guarda de lobby.
- `GET .../facilities` devolve `turf`, `mowing` e `turfQuotes`. `match-setup` devolve `pitch`.
- **Telas:** cartão Gramado em `/club` (`TurfCard`), `PitchSurfaceSvg` na prévia e no Clube, linha "Grama … · N%" sob o placar da partida ao vivo (vermelha abaixo de 40). `/test`: chips Turf e Mowing. `/lab`: `Variant.turf` e linha "Turf injury ×".

Medições (`bun scripts/facilities-wear.ts --turf natural,hybrid,synthetic --seasons 4`, gramado do estádio nível 6, temporadas até 40%; sem / 3★ / 5★ jardineiro): natural 0,43 / 0,71 / 1,09; híbrida 0,74 / 1,31 / 1,70; sintética 2,02 / 3,21 / não chega em 4 temporadas.

Lesões (`bun scripts/injury-calibrate.ts 300 --pitch ai,aiturf --quicksim`): motor Premier + Championship, 600 jogos: 0,243 → 0,243 por jogo (×1,000; gramado médio 64,2 → 67,5, jogos abaixo de 40%: 9,3% → 7,5%); quickSim 26 ligas × 3000 pareado: 0,256 → 0,257 (+0,1%).

## Corte sem padrão (8.1.12)

`MowingPattern` ganhou `none` ("Sem padrão", cartão Gramado): o gramado sem listras. Sem fundo pintado (todos os pintados
são cortados), o jogo desenha a grama lisa. A IA continua sorteando só os quatro padrões (`AI_MOWING`).

## Corte na grama sintética (8.2.17)

Report de tester. O fundo pintado da sintética só existe em listras (`paintedTurfId`): com outro corte, o gramado é desenhado (`pitchSurface`, na cor da sintética), no Clube e na partida. Antes o corte era gravado, mas o desenho não mudava.

## Efeitos dobrados (8.4.1)

Pedido do usuário: os efeitos eram pequenos demais para sentir. A tabela "CT e base" e as medições acima são de antes. Agora, por nível 1..5 (3 neutro): recuperação ×0,94 / 0,97 / 1 / 1,08 / 1,16; lesão no treino ×1,1 / 1,05 / 1 / 0,85 / 0,7; DP do treino ×0,9 / 0,95 / 1 / 1,1 / 1,2; safra ±0,30 por nível (−0,60 a +0,60); até 7 jovens; promessa 2 / 3,5 / 5 / 9 / 13%; ingresso +10% por nível de conforto (até +40%). Custos, prazos, manutenção e as penalidades de desgaste não mudaram. A IA também sente o CT pelo tier (LOW nível 2, ELITE 4); a base da IA segue neutra. Estimado pelas parcelas de tier: recuperação média ×0,995, lesão de treino ×1,0075, DP de treino ×0,991.

## Estádio como ele é (8.7.2)

Report do usuário. `GET .../facilities` devolve `stadium { name, shape, depths }` (`stadiumLookOf`, `standDepths`); o desenho do estádio em `/club` (`stadiumMapGeom`, `Facilities/stadiumMapGeom.ts`) usa a forma do contorno (oval, arredondado, quadrado, setores separados) e a profundidade de cada setor, como na partida. Desde a 8.8.26 isso vale só sem o visual novo.

## Mapa pintado por fase (8.8.26)

Report do usuário, mock aprovado. Com o visual novo, o mapa dos setores em `/club` é uma pintura genérica vista de cima, igual para todos os clubes, em cinco fases (`club/stadium-map-{1..5}.webp`, `stadiumMapFile`; layout em PIL e FLUX img2img, `data_process/assets/club_stadium_top.py`), pela mesma média de gramado, arquibancadas e estrutura (`stadiumArtLevel`). Setores clicáveis por fase (`paintedStands`: separados até a 3, anel nas fases 4 e 5). As etiquetas mostram os lugares e a ocupação reais do clube; a forma do contorno e a profundidade por setor (8.7.2) só valem no mapa desenhado, sem o visual novo.

## Estádio pintado no topo do Clube (8.7.14)

Report do usuário, opção B. Cinco pinturas genéricas (`club/stadium-level-{1..5}.webp`, `GAME_ART_FILES`; layout em PIL e FLUX img2img, `data_process/assets/club_stadium_levels.py`): do campo modesto de várzea ao estádio de elite com teto branco. Qual aparece: a média dos níveis de gramado, arquibancadas e estrutura (`stadiumArtLevel`, dois níveis por pintura). Só com o visual novo; o mapa dos setores continua abaixo. Não é o estádio real do clube.

Report de tester (8.7.17): as pinturas saíam escuras demais. Exportadas de novo com o tom azul leve e mais brilho (`club_stadium_levels.py`), com o nome novo `club/stadium-lv-{1..5}.webp` (o cache é `immutable`).

## Cortes novos (12.10)

Pedido do usuário. `MowingPattern` ganhou `diamond` (losango, casas compridas no sentido do campo), `wide` (6 listras), `narrow` (24), `lengthwise` (10 listras de um gol ao outro) e `diagcheck` (xadrez a 45°). Fundos pintados `match-backdrop-mow-<diamond|wide|narrow|length|diagcheck>` (feitos como os de 8.2.26, `data_process/assets/pitch_bad/turf_more.py`); desenhados em `pitchSurface.ts` (`MOWING_SHAPES`, `rotatedChecker`). A IA continua sorteando só os quatro cortes de antes.

## Mapa do clube e trilha de níveis (craft)

Mocks B + A aprovados em 2026-11-18. A aba Instalações do Clube abre com `ClubFacilitiesHub` (`Facilities/ClubFacilitiesHub.tsx`): o complexo pintado (`club/club-map-1.webp`, `GAME_ART_FILES`; posições dos itens e setores em `Facilities/clubMapLayout.ts`, em pixels da imagem 1600 × 700) com o nível de cada item ("N7"), o "+" (verde = a melhoria dá para montar com o estoque; âmbar = faltam componentes; nenhum = nível 10, item ou área em obra) e o ponto de condição (verde ≥ 70, âmbar 40–69, vermelho < 40); ao lado o painel do item (receita do próximo nível com os ícones, o ganho atual → próximo, prazo, Montar / Fabricar / Comprar, e Reformar / Reconstruir); abaixo a trilha 1..10 do item (Feito, Atual, Próximo, Bloqueado), os cartões das três áreas e as peças no estoque. Sem o visual novo, os cartões das áreas ficam no lugar do mapa. Os números da trilha vêm de `itemLevelBenefit` (`src/Domain/facilities/levelBenefit.ts`, com teste): itens do CT e da base mostram o que o grupo ganha com o item naquele nível (média dos itens); arquibancadas o preço do ingresso; gramado e estrutura só duram mais (temporadas até 40%). A rota devolve `impliedLevel`. O desenho do estádio (setores, ampliação, conforto, grama, público, CT e base, obras) continua abaixo.

## Craft (fase 1, 12.20)

Spec: `docs/superpowers/specs/2026-11-18-club-craft-design.md`. Plano: `docs/superpowers/plans/2026-11-18-club-craft.md`.
Só o clube humano (cada assento); a IA não tem craft. Lógica pura em `src/Domain/craft/` (constantes `CRAFT`,
`craftConfig.ts`), E/S em `src/backend/craftWorld.ts`, rotas em `src/backend/craftRoutes.ts` e `facilityRoutes.ts`.

- **Materiais (6)** comprados na loja: concreto, aço, madeira, grama, tecido, eletrônicos; fornecedor padrão ou bom
  (+15%), guardados separados. Preço de uma unidade = **receita anual × `MATERIAL_SHARE`** (não euros fixos: um clube
  pequeno e um grande pedem números parecidos de peças), × (1 ± 10%) sorteado por save, material e segunda-feira
  (`weekPrice`); −10% com a diretoria em 70 ou mais. A compra é uma linha `facilities` com `ref.facility = "materials"`
  (`craftMaterials`), por `recordMoney`.
- **Componentes (8)** feitos na oficina com materiais: viga, laje, placa de grama, assento, refletor (oficina 2),
  aparelho de academia e kit médico (oficina 3), móvel. Valor de referência = materiais × preço base.
- **Receita de uma obra** (`recipeFor`): a mistura do tipo de obra (`STAND_MIX`, `ITEM_MIX`, obras de grupo = soma dos
  itens) escalada ao custo da cotação de sempre (`quoteProject`) e arredondada por componente, no mínimo 1 de cada.
  Montar (`POST .../facilities/request`) tira a receita do estoque e começa a obra no prazo de sempre; 409
  `missingComponents { missing, locked }` sem as peças, `busy` como antes. **Sem diretoria, sem parcelas.** Uma obra por
  área continua. Cancelar (`POST .../facilities/cancel`) devolve metade (qualidade Comum); a reconstrução devolve 25%
  da receita; desmontar um nível (`craft/recycle`) devolve 40% e baixa o item um nível.
- **Oficina** (`craft.workshop`, 1..5, sem desgaste, fora dos itens): `1 + nível` bancadas, fila de até 10 pedidos
  (até 500 unidades cada). Um pedido de `qty` unidades leva `⌈dias × qty / 5 × (1 − 0,1 × (nível − 1)) × mestre⌉` dias
  (lote de 5, `CRAFT.LOT`). Os materiais saem ao entrar na fila; cancelar devolve tudo antes de começar e metade depois.
  A fila anda no avanço do dia (todo dia). Melhorar a oficina consome componentes (`WORKSHOP_MIX`, custo
  `WORKSHOP_COST` da receita) e sobe na hora.
- **Mestre de obras** (`foreman`, `staff.md`): tempo × 1,15 / 1 / 0,85 (1★ / 3★ / 5★), vaga = 2★.
- **Qualidade** por componente (Comum, Bom, Excelente), sorteada pelo mestre, nível da oficina e fração de material bom;
  a da obra é a média (≥ 1,5 Excelente, ≥ 0,75 Boa) e fica no item (`FacilityItem.quality`): desgaste × 0,85 (Boa) ou
  × 0,70 (Excelente). O +2% no efeito do Excelente ficou para a fase 2.
- **Verba da diretoria:** no dia 1 de cada mês, materiais (os seis em partes iguais, fornecedor padrão) no valor de
  receita × `allowanceShare(diretoria)`: 0 abaixo de 35, 0,3% até 50, linear até 1% em 85 (cerca de 4% a 12% da receita por ano; decisão do usuário, 2026-11-18: com 1% a 3% a verba passava do custo de uma temporada de obras). Inbox `craft_allowance`.
  Primeira leitura de um clube sem craft (save de antes, carreira nova, troca de clube): oficina 1 e 2% da receita em
  materiais.
- **Inbox `facilities`:** `craft_allowance`, `craft_done` (peças prontas no dia), `built` (obra montada); a entrega
  continua `completed` / `repaired` / `upgraded`.

| Rota | Faz |
|---|---|
| `GET /api/saves/:id/craft` | Estoque, oficina, fila (dias restantes), loja (preço da semana e da anterior, desconto), verba, receitas, melhoria da oficina |
| `POST …/craft/buy { items }` | Até 12 linhas, até 10 000 por linha; 400 `invalidOrder` |
| `POST …/craft/queue { component, qty, goodShare? }` | 400 `locked` / `invalidQty`; 409 `queueFull` / `missingMaterials` |
| `POST …/craft/queue/:jobId { action }` | `up`, `down`, `cancel` |
| `POST …/craft/workshop` | Melhora a oficina com o estoque (409 `missingComponents`, 400 `maxLevel`) |
| `POST …/craft/recycle { item }` | Desmonta um nível (400 `minLevel`, 409 `busy`) |

Todas com `requireSeat`, escrita com `withSaveLock` e guarda de lobby. **Telas:** ver "Abas do Clube" abaixo; cada obra
mostra a receita (tem / falta), Montar, Fabricar o que falta e Comprar os materiais que faltam (abre a Loja com o carrinho).
Ícones pintados dos materiais e componentes e faixas da oficina por nível. `/test`, `/lab`: nada (o motor não lê o craft).

**Medição M1** (`bun scripts/craft-measure.ts`, os 40 clubes da Premier e do Brasileirão, preço base, fornecedor padrão):
valor da receita ÷ custo antigo, média por tipo de obra entre 0,995 e 1,024 (reforma 1,023, mín. 0,85 máx. 1,48: uma
reforma pequena pede pelo menos 1 de cada componente). Para caber no prazo da obra, `MATERIAL_SHARE` ficou ×1,5 dos
valores iniciais (peças mais caras, menos peças) e o arredondamento passou a ser por componente, não por mistura inteira.
Tempo de fabricação ÷ prazo da obra (mediana, oficina 1 / 3): arquibancada +1000 lugares 0,64 / 0,39 (198 peças); +5000
lugares 1,41 / 0,85 (995 peças; 12 de 40 clubes mais lentos que a obra na oficina 3: o lugar custa euros fixos, caro para
um clube pequeno); conforto 0,61 / 0,49; CT 0,28; base 0,30; reforma, reconstrução e melhoria 0,1–0,15. Arsenal: conforto
220 assentos + 73 móveis. Verba com a diretoria em 60: ~19% da receita por ano, contra ~12% de obras numa temporada
típica (estimativa do script).

**Testes:** `bun test src/Domain/craft/<arquivo>` (um por vez), `src/backend/craft.routes.test.ts`,
`src/backend/craft.advanceDay.test.ts`, `src/backend/facilities.routes.test.ts`. Smoke (`season-rollover-smoke.ts`,
"Instalações"): a arquibancada de +1000 lugares e uma reforma do gramado a 100% pelo caminho novo
(`scripts/smoke/craftBuild.ts`: pedir → 409 → comprar os materiais → fila → pedir de novo), cada compra uma linha
`materials` igual ao total cobrado, cada pedido sai da fila no dia certo, nenhuma parcela nem verba da diretoria em dinheiro.

**Limitações:** a IA não fabrica; o preço da semana não reage às compras; não há componente pronto na loja; o cartão
Obras do Painel ainda não mostra a fila da oficina.

## Abas do Clube (12.21)

Pedido do usuário (rolar demais). `/club` tem `SegmentedTabs` (`Craft/ClubTabs.tsx`, `?tab=` guarda a aba): **Instalações**
(o mapa do clube e, embaixo dele, a trilha de níveis do item em duas linhas; ao lado o painel do item: receita do próximo
nível com tem / falta, os materiais para fabricar o que falta contra o estoque (`materialsNeeded`, `shortfall.ts`), o
ganho, o prazo e Montar / Fabricar / Comprar, ou Reformar / Reconstruir), **Estádio** (o desenho dos setores e, ao lado,
chips Setores / Conforto / Gramado), **Público** (números, o gráfico dos jogos em casa, os patrocinadores), **Obras** (os
itens por área, que abrem o item na aba Instalações; as obras de grupo do CT e da base; as obras em andamento), **Oficina**,
**Estoque** e **Loja**. As quatro primeiras são um `FacilitiesView` só (`section`), que mantém os dados e o item escolhido.
Sem o visual novo, os cartões das áreas ficam no lugar do mapa e a trilha vai embaixo. A faixa de peças no estoque saiu
da aba Instalações (o Estoque mostra).

## Clube em quatro abas (12.28)

Pedido do usuário ("tudo confuso"), spec `docs/superpowers/specs/2026-11-19-club-tab-redesign-design.md`. Só a tela mudou (regras, preços, receitas e prazos iguais). `SegmentedTabs` com quatro abas (`Craft/ClubTabs.tsx`); `parseClubTab`, `parseJob`, `clubTodo`, `itemJob`, `partsOf` em `src/Domain/facilities/clubTabs.ts` (com teste):

- **Visão geral** (padrão, `ClubOverview.tsx`): o mapa do clube (clicar num item abre a obra dele), a legenda, o cartão do estádio (pintura, lugares, público médio, condição de gramado, arquibancadas e estrutura, Ver estádio) e **O que fazer**: Reformar (condição abaixo de 70, interditado primeiro; o efeito perdido; botão **Reformar** na linha só para reforma pequena com as peças no estoque e a área livre, a mesma rota), Melhorar (até 4, sem obra, pronto primeiro: "Pronto para montar" ou "faltam N peças"), Em andamento (obras e bancada da oficina). Toda linha tem **Abrir obra** (`?tab=works&job=<modo>:<item>`).
- **Estádio**: setores (mapa) com a ampliação e a obra do estádio em andamento, os quatro números de público, conforto, gramado (corte num seletor), o gráfico dos jogos em casa e os patrocinadores; os botões abrem a obra em Obras.
- **Obras** (`WorksTab.tsx`): a fila em cima (oficina e uma obra por área), o seletor agrupado por área à esquerda (setor, conforto, itens, troca de grama, CT inteiro, oficina, base inteira) e a obra escolhida em três passos: Peças, Fabricar ou comprar (põe o que falta na bancada; "Comprar o que falta" abre Materiais com o carrinho cheio) e Começar a obra (prazo, entrega, área e o motivo quando não dá). A oficina tem a fila e o pedido novo embaixo.
- **Materiais**: Loja e Estoque lado a lado.
- Links antigos: `facilities` → Visão geral, `attendance` → Estádio, `workshop` → Obras, `shop`/`stock` → Materiais. Sem `job`, Obras abre na primeira linha do O que fazer.

## Como é feito e Fabricar no estoque (reports 8ee28237 e 98215796)

Só tela. Todo componente listado (Estoque, passo 1 Peças, a fila da oficina, o pedido novo) e todo material (Estoque, passo 2, o pedido novo) tem um "?" (`Craft/CraftHelp.tsx`: `ComponentHelp`, `MaterialHelp`; abre parando o mouse no nome ou no "?", ou tocando no "?"; Escape ou um toque fora fecha; desenhado num portal, então a tabela não corta). Componente: o que cada unidade leva contra o estoque, dias de bancada por lote, o nível da oficina e onde é usado; material: os componentes em que entra. Dados puros em `src/Domain/craft/craftHelp.ts` (`componentUses`, `componentHelp`, `materialUses`, `makeState`, `orderShort`, com teste), lidos das receitas e misturas de `CRAFT`.

Na aba Materiais cada componente do estoque tem **Fabricar** (abre o pedido novo da oficina embaixo, com o componente escolhido, a mesma rota `POST .../craft/queue`), **Comprar** quando falta material para uma unidade (a Loja com o carrinho de um lote) ou o nível da oficina que ele pede. O pedido novo ganhou "Usado em" e **Comprar o que falta** (o carrinho com a falta da quantidade escolhida). O cartão Oficina da fila de Obras tem **Novo pedido**. Uma ação de uma tela do ofício avisa as outras (`fm:craft-changed`, `useCraft`), então Loja e Estoque andam juntos.

## Peças físicas nas obras (12.49)

Pedido do usuário ("se vou aumentar 2k cadeiras, então tenho que comprar ou fazer 2k cadeiras"). `worksRecipe` (`src/Domain/craft/recipes.ts`) monta a receita com as contagens físicas (`physicalCounts`) inteiras e completa o resto do custo da cotação com os outros componentes da mistura (concreto, aço, móveis).

- **Cadeira:** material novo `plastic` com preço fixo em euros (`CRAFT.FIXED_PRICE`, €30, igual para todo clube; `materialBasePrice`). Cadeira = 1 plástico, `days` 0,025 por lote de 5 (~200 por dia por bancada). Ampliar N lugares pede N cadeiras; o conforto e uma obra do item Arquibancadas pedem uma cadeira por lugar do estádio (`ITEM_MIX.seats` virou cadeira + laje).
- **Outros itens** (`CRAFT.ITEM_UNITS`): placas de grama por gramado (estádio 72, treino 90, base 72; placa = 1 grama, 0,5 dia), refletores 40, aparelhos da academia 20, kits médicos 15, móveis do refeitório 30 e do alojamento 40. Reconstrução pede tudo; melhoria × `REPAIR.COST_SHARE`; reforma × essa parte × o que recupera. Piscina e a oficina seguem pela mistura escalada ao custo.
- A verba da diretoria e o estoque inicial não trazem plástico (`GIFT_MATERIALS`); estoque de save antigo ganha a chave zerada (`normalizeStock`, em `ensureCraft`). Pedido da oficina até `MAX_ORDER` (20 000), linha da loja até `MAX_BUY` (50 000).
- `bun scripts/craft-measure.ts` (40 clubes): valor da receita ÷ custo da cotação por tipo 0,90–1,16 (reforma 1,16, reconstrução 1,15, melhoria 1,06, grama 0,90); Arsenal +1000 lugares = 1000 cadeiras + 36 lajes + 24 vigas (16 dias de bancada na oficina 1), conforto = 60 383 cadeiras + 192 lajes (220 dias na oficina 1, 76 na 3; a obra leva 112). Clube pequeno (Mirassol, receita €26M) ainda pede muita estrutura numa ampliação: o lugar custa euros fixos.

## Sócios (12.55)

O público de um jogo em casa do clube humano é no mínimo o número de sócios (até a lotação), e a linha de público guarda `members`. Painel Sócios na aba Estádio. Ver `.claude/rules/game/members.md`.

## Teto do crescimento da demanda (12.61)

Report de tester (Maringá, promovido da Série C, com demanda de 118 mil para 41.600 lugares). A demanda multiplicava o crescimento dos seguidores pela razão das divisões, e uma promoção sobe as duas coisas. Agora o fator de crescimento sobre a âncora é no máximo `DEMAND_CAP` (1,3) × √(razão das divisões): `min((seguidores / âncora)^0,7 × razão, 1,3 × √razão)`. Com a âncora igual nada muda (1 fica abaixo do teto); um rebaixado nunca sobe pelo teto. Promovido duas vezes desde a âncora, um clube passa no máximo de 1,3 × √(1/0,4) ≈ 2,06 × a demanda da âncora (antes 2,5 × o crescimento dos seguidores).
