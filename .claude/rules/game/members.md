# Sócios do clube

Report de tester f0db9a66, regra aprovada pelo usuário (2026-12-03). Versão **12.55**. Sem efeito de partida: nada em `/test` nem `/lab`.

## Regra

- Só o clube humano guarda sócios (`Squad.members`, `ClubMembers` em `src/types/membersTypes.ts`): quantidade, mensalidade, desconto no ingresso (25, 50 ou 75%, padrão 50%), campanha da temporada, histórico de 24 meses. A IA não guarda nada: o ranking mostra uma estimativa (`aiMembersEstimate`: lugares × parte do tier × (0,7 + 0,6 × popularidade)). Sem migração: o registro nasce na primeira leitura ou no primeiro dia 1 do mês.
- **Mensalidade:** todo dia 1, cada sócio paga a mensalidade (extrato `gate` com `ref.stage = "members"`, "Mensalidades dos sócios"). Padrão = o desconto que o sócio ganha numa temporada de 22 jogos em casa × 1,1, em 12 meses; o técnico escolhe de 0,3× a 3× o padrão.
- **No jogo em casa:** todo sócio vai (o público é no mínimo os sócios, até a lotação) e paga o ingresso com o desconto (`gateWithMembers`). A linha de público guarda `members`.
- **Quantos:** todo mês a quantidade anda 15% do caminho até o alvo (`memberTarget`): lugares × parte do tier (LOW 15, MEDIUM 25, HIGH 35, ELITE 45%) × torcida (0,4 + medidor/100) × (mensalidade/padrão)^−1,1 × (1 + 0,8 × (desconto − 0,5)), nunca mais que 85% dos lugares.
- **Campanha:** uma por temporada, +12% do alvo na hora, custa 0,1% da receita anual (mínimo €1.000; extrato `operational`, `members_campaign`).
- **Virada:** campeão +10%, acesso +8%, rebaixado −10%.
- Some do clube que vira IA (`releaseHumanClub`), dos kits e do elenco visto por outro técnico.

Constantes em `MEMBERS` (`src/Domain/members/members.ts`, com teste).

## Rotas (`src/backend/membersRoutes.ts`, `requireSeat`; escrita com `withSaveLock` e guarda de lobby)

| Rota | Faz |
|---|---|
| `GET /api/saves/:id/members?scope=world\|country\|league&offset=&limit=` | Ranking por sócios (humano real, IA estimada) |
| `GET /api/saves/:id/club-members` | `ClubMembersView`: registro, alvo, mensalidades do mês, faixa da mensalidade, descontos, ingresso, campanha, últimos jogos em casa |
| `PUT …/club-members { fee?, discount? }` | 400 `invalidFee` / `invalidDiscount` / `invalidBody`, 409 `noClub` / `noStadium` |
| `POST …/club-members/campaign` | 409 `alreadyDone` / `full` / `noMoney` |

## Telas

- Clube → Estádio: painel Sócios (`Members/MembersPanel.tsx`): quantidade e parte do estádio, para onde vai, mensalidades do mês, variação do último mês, mensalidade com − e +, desconto em chips, ingresso do público e do sócio, campanha, últimos jogos com os sócios.
- Estatísticas → Sócios (`?tab=members`, `Members/MembersTab.tsx`): liga, país, mundo; estimativas com "~".
- i18n `clubMembers.*`.

## Medição (`bun scripts/members-measure.ts`)

Bilheteria + mensalidades contra a bilheteria antiga, temporada de jogos em casa: padrão +1,2 a +2,2%; torcida 85 +1,9%; desconto de 75% −10,2% (mais sócios, menos dinheiro); mensalidade × 1,5 +8,7% (menos sócios).

## Testes

`bun test src/Domain/members src/backend/members.routes.test.ts`.

## Limitações

- A IA não tem sócios de verdade: o número dela no ranking é só uma estimativa.
- O sócio não muda moral, diretoria nem a força do time.
