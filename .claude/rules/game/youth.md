# Base (categorias de base) e notas do quickSim

Spec: `docs/superpowers/specs/2026-10-01-youth-design.md`. Etapa 11 do `docs/ROADMAP.md`, versão **2.3**.
Visual: `.claude/rules/ui-standard.md`.

## Regra

- Na virada de temporada de cada país (`advanceDay`, passo 9, depois das expirações de contrato e da
  reposição do passo 8), **todo clube** recebe uma safra de 3-5 jovens de 16-17 anos, determinística por
  `save + clube + ano` (`generateIntake`).
- **Clube do jogador:** a safra vai para `Squad.youth` (fora do elenco). Na virada a base já existente
  envelhece 1 ano e treina uma temporada (`developYouthSeason`: `SESSIONS_PER_SEASON` sessões "normal" do
  mesmo modelo de DP, sem minutos de jogo, multiplicado pela nota do auxiliar); quem chega aos 19 sem
  promoção sai para os livres (inbox `youth`, `kind: "released"`).
- **Clubes da IA:** sem lista de base. `processYouthRollover` promove direto ao elenco os 1-2 melhores
  da safra (1 se o elenco já tem >= 26; 0 se está em 30; só se a folha cabe — `passesWageGate`) e descarta o
  resto (não vira livre, para não inflar o pool).
- Sem migração de save (protótipo): `Squad.youth` ausente = base vazia.

## Base do clube (instalações, 3.9)

O nível da **base** (1–5, `.claude/rules/game/facilities.md`) entra na safra relativo ao nível implícito do tier
(LOW 2, MEDIUM 3, HIGH 3, ELITE 4), que o `TIER_BONUS` já representa: a IA fica no neutro (nada muda) e o clube do
jogador ganha +0,15 de nível por nível construído acima do implícito (− abaixo), tamanho até 6 e promessa até 9%
(3/4/5/7/9% para o nível relativo 1..5).

## Geração (`src/Domain/youth/`)

| Arquivo | Papel |
|---|---|
| `youthConfig.ts` | Todas as constantes (`YOUTH`) |
| `youth.ts` (+ teste) | `generateIntake`, `lineAverage`, `potentialBand`, `developYouthSeason`, `processYouthRollover` — puro, sem E/S |

- **Nível:** média da linha do próprio clube (nota média dos jogadores do mesmo papel principal) -
  1,8 + bônus de tier (LOW -0,3, MEDIUM 0, HIGH +0,2, ELITE +0,4) + bônus do auxiliar (so no clube do
  jogador, linear +-0,3 em torno da nota 5,5) + ruído gaussiano (sigma 0,5); promessa rara (5%) soma +1,0
  (arquétipo "Wonderkid"). Limitado a 1,5..8.
- **Atributos:** `statsFor` — o desvio de cada atributo vem dos `attrWeights` da posição específica em
  `roles.json`, um deslocamento único achado por bisseção até o `weightedScore` bater o nível-alvo, depois
  arredondamento determinístico sem viés (`floor(v + hash)`); atributo que a posição não usa fica <= 2.
- **Posição:** sorteada entre as posições específicas do papel principal; o papel é o mais carente em
  relação aos mínimos por linha (`MIN_BY_ROLE`) contando elenco + base, senão sorteio ponderado
  (GK 1, DEF 4, MID 4, FWD 3).
- **Nome:** inicial e sobrenome tirados do próprio elenco do clube (mesma ideia de `makeYouthPlayer`);
  nacionalidade = país do clube. Contrato de 3 anos (`renewalContract`), salário da curva pela nota.
- **Potencial (só exibição):** `potentialBand` = nota atual + crescimento esperado por idade até os 23
  (`GROWTH_BY_AGE`) x [0,6; 1,2]. Não existe atributo escondido novo.
- Crescimento medido: um jovem de nota 4,6 chega a ~5,8 em três temporadas de base (+0,4 a +0,5 por ano).

## Rotas (`src/backend/youthRoutes.ts`)

Todas com `requireSaveOwner` + `withSaveLock`:

- `GET /api/saves/:id/youth` -> `{ youth: [{ player, overall, potential: { low, high } }], squadSize, squadLimit }`.
- `POST .../youth/:playerId/promote` -> move para `players` (400 `squadFull` em 30; salário recalculado pela
  curva com o fator do clube, `until` do contrato original).
- `POST .../youth/:playerId/release` -> sai da base e entra em `freeAgents.json` (`toFreeAgent`).

## Jovens de fora (Etapa 28)

Missões de jovens dos olheiros encontram jovens de 16–17 sem clube de outro país (`generateProspects`, o mesmo
`generateIntake` ancorado na liga de nível 1 do país); contratados para a base com compensação de formação (até o
limite de 18, `400 youthFull`). Ver `.claude/rules/game/scouting.md`.

## Inbox `youth`

`YouthInboxMessage`: `kind: "intake"` (`year`, `count`, `best`: destaque da safra) e `kind: "released"`
(`players`). Enfileirada em `deferredYouthMessages` e gravada depois do `clearInbox` da virada, como as
mensagens de contrato.

## Tela

Aba **Base** (`Components/YouthTable.tsx`) em `SquadScreen`, só no clube do jogador, ao lado de "Elenco":
posição (cor de `getDetailedPositionColor`), idade, nível, faixa de potencial, **Promover** (desabilitado com
o elenco cheio) e **Dispensar** (com confirmação). Vazia antes da primeira virada.

## #9 — cauda de notas do quickSim

O titular do quickSim carrega os gols e assistências da vaga inteira (não há reservas), então a cauda de
notas altas de FWD ficava maior que a do motor. Correção: a nota bruta é encolhida em direção ao centro da
linha antes do clamp (`ratingFromStats(s, tf, group)`), que estreita as duas caudas e mantém a média:

```
nota = centro + (bruta − centro) × RATING_SHRINK[linha]      // QuickSimConfig.ts
RATING_SHRINK        = GK 1, DEF 0,90, MID 0,94, FWD 0,92
RATING_SHRINK_CENTER = GK 6,04, DEF 6,14, MID 6,22, FWD 6,70
```

Medido com `bun scripts/quicksim-spread.ts collect <liga> 200 2 <dir>/<liga>.json` (premier_league,
bundesliga, of_championship, 400 jogos cada, motor atual) e `events <dir> --quick 20` (a seção 2 agora
imprime o ≥ 8,5 % por linha):

| Linha | ≥ 8,5 % motor | quick antes | razão antes | quick depois | razão depois |
|---|---|---|---|---|---|
| DEF | 0,03 | 0,07 | 2,23 | 0,02 | 0,68 |
| MID | 0,25 | 0,29 | 1,14 | 0,21 | 0,82 |
| FWD | 6,09 | 7,68 | 1,26 | 6,62 | 1,09 |

Nota média dos titulares por linha (motor | quick antes → depois): GK 6,047 | 6,038 → 6,038; DEF
6,131 | 6,145 → 6,155; MID 6,221 | 6,220 → 6,227; FWD 6,638 | 6,699 → 6,715. Nenhuma média andou mais de
0,016 (meta: ±0,03). FWD segue ~0,07 acima do motor, como já estava.

## `/test`, `/lab`

Sem efeito de partida: nada a exibir em `/test` nem em `/lab`.

## Testes e smoke

```
bun test src/Domain/youth src/backend/youth.routes.test.ts src/Domain/advanceDay/quickSim.test.ts
```

`bun scripts/season-rollover-smoke.ts`, seção "Base": o clube do jogador termina com 3-5 jovens de 16-17 com
contrato e nenhum deles entrou sozinho no elenco; >= 85% dos clubes da IA das ligas viradas promoveram um
jovem; nenhum clube da IA guarda `youth` ou passa de 30; ids de jogador únicos no mundo; a inbox tem a
mensagem de safra.

Ultima rodada (2026-10-01): todas as checagens passaram; 77 de 83 clubes da IA das ligas viradas (93%) promoveram um jovem, o clube do jogador terminou com 5 na base.

## Decisões registradas (revisão 2.3)

- **Base não custa salário:** o contrato de base (3 anos) existe só para dar a data e o valor de
  referência; os jovens em `squad.youth` não entram na folha, no extrato nem no `wageBill`. Ao promover,
  o salário é recalculado pela curva do clube e passa a ser pago; a data de fim do contrato de base é
  mantida.
- **Carreira nova começa com a base vazia;** a primeira safra chega na primeira virada do país.
- Promover um jovem sem contrato (não deveria existir) devolve 409 `noContract` em vez de quebrar.

## Personalidade (Etapa 26)

Os jovens da safra têm personalidade pelo próprio id; a DP da base × profissionalismo. Ver
`.claude/rules/game/personality.md`.

## Torneios de base (Etapa 36)

Os jovens da base jogam o sub-19 e o sub-21 do país (`.claude/rules/game/youth-competitions.md`): DP de partida da base,
fôlego e carga. Por isso a base recupera fôlego todo dia pela curva de descanso (`restAcademy`, sem DP de treino); o
treino anual da virada (`developYouthSeason`) não mudou. A aba Base do Elenco mostra os jogos e gols de base e o bloco de
convocação.

## Treino da base (7.9)

Spec `docs/superpowers/specs/2026-10-28-youth-training-design.md`. A base do clube do jogador treina nos dias de treino
do clube (`trainAcademy`, `dailyTraining.ts`) com o plano `Squad.youthTraining` (intensidade leve/normal/pesado = DP ×
0,7/1/1,3 e fôlego −1/−3/−6; foco do grupo; por jovem foco e posição de treino, `youthTraining.ts`). Quem jogou base
no dia, está lesionado ou com fôlego < 40 descansa. A virada só envelhece a base (as 240 sessões de uma vez saíram).
Ritmo do padrão = o de antes: `bun scripts/youth-training-pace.ts` (16 anos, um ano: antes +0,631, normal +0,631,
leve +0,462, pesado +0,800, foco técnica leva o drible de 4 a 6,1). Toda segunda o overall vai para `youthTrend`; a
tabela da Base mostra a variação de 4 semanas. Rotas: `GET /youth` traz `training`, `positions` e `trend`;
`PUT /api/saves/:id/youth/training` (livre no lobby, como a tática). Some no `releaseHumanClub` e nos kits.

## Dispensa em lote (8.4.4)

Report de tester. Na aba Base, um campo com o potencial mínimo (o topo da faixa, padrão 7,0), a lista de quem fica abaixo e o botão com confirmação; `POST /youth/release-many { ids }` (até 50) leva todos aos livres.

## Nomes pelo país (8.9.27)

Report de tester (jovens com o sobrenome de profissionais). `makeAcademyPlayer` sorteia inicial e sobrenome do livro de nomes do país do clube (`setAcademyNameBook`, o mesmo da comissão, preenchido pelo avanço do dia) e redesenha um sobrenome que já está no elenco principal. Sem o livro (testes, scripts), o nome sai do próprio elenco, como antes.

## Teto da safra e nomes (11.1)

Reports de tester. A nota da safra parte da média da linha do próprio clube, então um elenco cheio de garotos da base subia cada safra seguinte (Arsenal dos testers, safra de 2036: 60 a 70 aos 16). `YOUTH.LEVEL_CAP` 5,5 para o jovem comum e `PROMISE_CAP` 6,2 para o prodígio, em qualquer clube; valem também para o jogador criado da loja, a lenda renascida (`REBORN_LEVEL_MAX` 6,2) e os jovens gerados dos jogos de base. No mundo inicial o teto nunca encosta (safra de um clube ELITE: ~3,9, prodígio ~4,9). Freio da evolução: `development.md` → "Freio de elite".

Nomes (`src/Domain/youth/academyNames.ts`, com teste): `drawAcademyName` sorteia do livro do país e nunca repete um sobrenome que já está no clube (elenco, base, a própria safra). O livro ganhou `lastYouth`: os sobrenomes que nenhum jogador conhecido do mundo inicial carrega (nota 4,8 ou mais, `KNOWN_OVERALL` em `staffNameBook.ts`; Inglaterra 344 de 542, Brasil 911 de 1109; com menos de 15 vale a lista inteira). Os jovens de reposição da virada (`makeYouthPlayer`) usam o mesmo sorteio; antes copiavam o sobrenome de um colega. Jovens já existentes não mudam de nome.

## Ritmo da base (11.2)

A base rende menos: sessão a 80%, bônus do clube pela metade para quem está na base, jogo de base a 70%. Números em `development.md` → "Ritmo da base (11.2)".


## Treinador da base (12.1)

Função nova da comissão: as estrelas dele multiplicam a DP de crescimento da base no treino e nos jogos de base (0,92 a 1,08; vago 0,96; inteiro, sem a metade dos bônus do clube). Com a responsabilidade Base nele, toda segunda ele define a intensidade e o foco de cada jovem (`YouthTrainingPlan.intensityByCoach`, `players[id].byCoach`), só onde o técnico não escolheu; `GET /youth` devolve `coach` e a aba Base marca "pelo treinador da base". Ver `.claude/rules/game/staff.md` → "Treinador da base (12.1)".

## Treinador da base na aba, metas e indicações (12.6)

Report do usuário. Lógica pura em `src/Domain/youth/youthGoals.ts` (`YOUTH_GOAL`, com teste).

- **Cartão do treinador da base** no topo da aba Base (`Squad/YouthCoachCard.tsx`, `coachCard` em `GET /youth`): rosto, estrelas, contrato, se ele cuida da base (responsabilidade `youth` e fora de curso) e, quando cuida, o que fez na semana (convocados do sub-21 e do sub-19 com a marca dele, intensidade que ele definiu, jovens com foco dele). Sem treinador: "Buscar treinador" (Mercado → Comissão). Com a base com o técnico: link para Responsabilidades.
- **Curso:** o treinador da base faz o curso da comissão de confiança sem precisar da marca de confiança (`courseRefusal`); botão no cartão e na ficha dele.
- **Indicações** (`promotionPicks`, só com ele no comando): jovens com nível ≥ titulares da linha − 0,3 ("pronto para o time"), depois os de 18+ cujo potencial alcança os titulares ("último ano na base"); até 3, os melhores primeiro. Selo "Indicado" na tabela.
- **Metas por jovem** (`Squad.youthGoals`, `PUT /api/saves/:id/youth/:playerId/goal { level, months }`, `null` tira; 400 `invalidGoal`, 404 `notYourPlayer`): OVR alvo acima do atual (no máximo +20 na tela) em 3, 6 ou 12 meses. A tabela mostra "OVR 55 até 05/2038" e o andamento (`goalStatus`: no ritmo se está a até 0,05 da reta entre o nível do dia em que foi definida e o alvo, senão atrasado). Toda segunda, metas alcançadas ou vencidas saem do registro e viram a mensagem `youth` / `goal` (`settleGoals`, `advanceDay.ts`). Some com os kits e na troca de clube, como o plano de treino.
- O foco individual por jovem já existia (coluna Foco).

## Dispensar vários (12.6.2)

Report do usuário. A tabela da base tem uma caixa de marcar por jovem, "Selecionar todos" e "Dispensar N selecionados" (com confirmação), pela rota `POST /youth/release-many`.

## Promover e dispensar em lote (12.12)

Report de tester. `POST /youth/promote-many { ids }` (até 50, a regra do promover sozinho, na ordem até o teto de 36; devolve `promoted` e `skipped`); a aba Base tem a barra de seleção (Promover N, Dispensar N, Selecionar todos).

## Dispensa automática (12.16)

Report de tester. `Squad.youthAutoRelease { by: "level" | "potential", below }` (só o clube humano, `src/Domain/youth/autoRelease.ts`, com teste): `PUT /api/saves/:id/youth/auto-release { rule | null }` grava a regra e manda aos livres, na hora, quem está abaixo (nível atual ou o topo do potencial, arredondados a uma casa como na tela); na virada do país do clube, depois da safra, a regra roda de novo e os dispensados entram na mesma mensagem `released`. Renascidos e jogadores criados nunca saem pela regra. Tela: aba Base, bloco "Dispensar jogadores da base" (critério em chips, valor, dispensar agora e o chip "Dispensar automaticamente"). 400 `invalidRule`.

## Peneira de jovens (12.37)

Report de tester 107866d4, spec `docs/superpowers/specs/2026-11-24-youth-trials-design.md`. Só o clube humano. Lógica pura em `src/Domain/youth/trials.ts` (`YOUTH_TRIAL`, `trialConfig.ts`, com teste), E/S do dia em `src/backend/youthTrialWorld.ts`, rotas em `src/backend/youthTrialRoutes.ts`, tela `Squad/YouthTrialsPanel.tsx` no topo da aba Base.

- **Marcar:** idade (15, 16 ou 17), tamanho (20, 40 ou 60 jovens) e o dia (14, 21 ou 28 dias à frente). Custa 0,2% / 0,5% / 1% da receita anual (`wageRevenueBasisOf`), pago na hora (extrato `scouting`, `ref.stage = "trial"`, "Peneira de jovens"). Uma marcada por vez, 2 por temporada da liga do clube (`SeatState.youthTrials.seasons`); cancelar não devolve o dinheiro nem a vaga. 409 `trialPending` / `trialLimit`, 400 `invalidTrial`; guarda de lobby.
- **No dia** (`runTrialDay`, avanço do dia): os jovens são gerados (`generateTrialPlayers`, `makeAcademyPlayer`, semente `save:assento:data:trial`, ids `trial_<assento>_<hash>_<i>`): nível = média da linha do clube − 2,2 ± 0,5 (a safra usa −1,8); joia com chance 0,4% × treinador da base (1★ ×0,75, 3★ ×1, 5★ ×1,4; vago 2★) × fama, +1,0 de nível (teto de prodígio), arquétipo Wonderkid. Inbox `youth` / `trial` (com quantas joias). Os resultados ficam 14 dias; depois somem.
- **Ver:** a tabela mostra nível e potencial em faixa, borrados pelo conhecimento do treinador da base (30 / 50 / 70 com 1★ / 3★ / 5★, `obscureForViewer`), e a marca "Possível joia" quando o nível visto passa da média de um garoto comum da linha em `GEM_SEEN_ABOVE` (1,2; `trialGemSeen`). Até a 12.37 era o potencial visto (`isGem`), e todo garoto de 16 anos passava: os 7 anos de crescimento levam qualquer um acima dos titulares. Medido (`trials.test.ts`, treinador 1★ a 5★): 1,3% dos comuns com o selo, 43% das joias.
- **Contratar** (`POST …/youth/trials/sign { ids }`): de graça, para `squad.youth` com o contrato de base e `RosterPlayer.trialOf` (clube, data, assento); com a base cheia (18) os que não cabem voltam em `youthFull`.
- **Revelação** (toda segunda, `squadTrialReveals`, sobre todos os elencos do mundo): um jogador da peneira vira revelação uma vez (`trialRevealed`) quando chega ao time principal com nível 6,0, entra no top 100 do mundo ou é vendido por €10M ou mais (lido de `RosterPlayer.arrival`, até uma semana de atraso). O clube da peneira ganha +2% de seguidores e um passo de fama (`Squad.trialFame`: × 1,25 no número de jovens e na chance de joia por revelação, até × 2); o assento soma `SeatState.trialReveals` (+1 de reputação do técnico por revelação, +2 no top 100, até 5, `trialReputation`) e, se ainda treina o clube, +3 na torcida. Inbox `trial_revealed`; conquista `trial_reveals` (1 / 3 / 8, Base). A ficha diz "Revelado na peneira do <clube>".
- Sem efeito de partida: nada em `/test` nem `/lab`.

`bun scripts/youth-trial-measure.ts 300` (Premier, 16 anos, fama 1):

| Tamanho | Jovens | Joias por peneira (1★ / 3★ / 5★) | Nível médio | Melhor (p95) |
|---|---|---|---|---|
| Pequena | 20 | 0,05 / 0,09 / 0,12 | 29 | 46 |
| Média | 40 | 0,12 / 0,20 / 0,25 | 30 | 49 |
| Grande | 60 | 0,19 / 0,28 / 0,35 | 30 | 49 |

Testes: `bun test src/Domain/youth src/backend/youthTrial.routes.test.ts`.

## Fim da base (12.48)

Pedido do usuário (o jovem sumia sem aviso). Só o clube humano. Na virada do país, quem chega ao limite de idade da base (`RELEASE_AGE`, o renascido aos 23) fica na base com `RosterPlayer.graduating { until }` = hoje + `YOUTH.GRADUATE_DAYS` (30) (`markGraduating`, `src/Domain/youth/graduates.ts`, com teste) e a caixa de entrada recebe `youth` / `graduating`. Quem a regra de dispensa automática pega sai na hora, como antes. Todo dia, quem passou do `until` vai aos livres (`dueGraduates`, mensagem `released`). `POST /api/saves/:id/youth/:playerId/graduate { action }` (guarda de lobby): `promote`, `sell` (promove e põe na lista de venda), `loan` (promove e põe na lista de empréstimo), `release` (aos livres); 400 `invalidAction` / `squadFull`, 404, 409 `noContract`. Tela: `GraduatesPopup` (`Squad/GraduatesPopup.tsx`) no Painel, uma vez por sessão do navegador enquanto houver formando, com os quatro botões por jovem; i18n `graduates.*`. A IA não muda (promove ou descarta na virada). Teste: `src/backend/youthGraduate.routes.test.ts`.
