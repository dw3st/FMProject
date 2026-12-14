# Remarcação de jogos de liga em conflito

Spec: `docs/superpowers/specs/2026-10-09-fixture-rescheduling-design.md`. Versão **5.6** (pendências técnicas 1 e 2
do `docs/ROADMAP.md`).

## Regra

- **Conflito:** um clube com dois jogos oficiais (liga, copa nacional, continental) no mesmo dia **ou em dias
  seguidos** (sempre ≥ 2 dias entre dois jogos de um clube).
- **Quem cede:** o jogo da **liga** — só aquela partida, com os dois clubes; nunca a rodada inteira. Dois jogos de liga
  em conflito (raro): cede o mais tarde. Copa × continental: cede o jogo da **copa** (desde a 8.6.4). O continental
  nunca muda.
- **Nova data:** o **meio de semana** (terça, quarta, quinta) mais próximo da data original, dentro da janela da
  liga (`[início, fim]` da meta, nunca antes do primeiro dia jogável), em que nenhum dos dois clubes joga no dia,
  no anterior nem no seguinte. Empate de distância: a data mais tarde. Sem meio de semana livre: o dia livre mais
  próximo, qualquer dia da semana. Sem dia livre: o jogo fica e o par vai para `logError("calendar", …)`.
- Conflito sem jogo movível (jogo jogado ou antes do primeiro dia jogável) só é contado, nunca mexido.
- `Fixture.rescheduledFrom` guarda a data original (a primeira, se remarcado de novo). Rodadas e `date-index`
  ficam coerentes: a rodada sai da data antiga quando nenhum jogo dela sobra lá e entra na nova. Todo leitor de
  jogos já filtra por `fixture.date` (avanço do dia, `season.calendar`, avanço rápido, `match-setup`).
- Torneios de base: nada muda; o adiamento do dia lê o `date-index` da liga e os jogos de hoje, então vê a data nova.
- `/test`, `/lab`: sem efeito (só calendário).

## Quando roda

| Momento | Escopo | `minDate` |
|---|---|---|
| `createSave`, depois das continentais e antes dos torneios de base | mundo inteiro | data atual |
| Rota `/presimulate`, quando um start kit foi aplicado (antes de garantir a base) | mundo inteiro | data atual |
| `advanceOneDay`, dia de virada ou resync, depois de copas e continentais regeneradas e antes da base | mundo inteiro | dia seguinte |
| `advanceOneDay`, dia com sorteio de copa (`advanceCupStages`) ou continental (`advanceContinentalStages`) | ligas dos clubes sorteados (+ copas dos países delas e as 4 continentais) | dia seguinte |

A pré-simulação dos start kits passa pelo mesmo `advanceOneDay`: um kit gerado depois desta mudança já sai com os
jogos remarcados; os kits antigos são corrigidos pelo passo da rota `/presimulate`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `src/Domain/calendar/rescheduling.ts` (+ teste) | Puro: `findClubConflicts`, `countConflicts`, `findFreeDate`, `resolveFixtureConflicts`, `applyMovesToDateIndex`, `rescheduledGamesOf`, `entryKey` (id de fixture só é único dentro da competição) |
| `src/backend/reschedulingWorld.ts` (+ teste) | E/S: `rescheduleFixtureConflicts` (carrega jogos de `minDate − 1` em diante, resolve, grava rodadas e `date-index`), `drawnLeaguesOf` (escopo do dia de sorteio) |
| `src/backend/advanceDay.ts`, `SaveService.createSave` | Ganchos acima; mensagem do clube do jogador |
| `src/Domain/inbox/inboxEvents.ts` (`buildScheduleMessage`), `src/types/inboxTypes.ts` | Inbox `schedule` / `rescheduled` |
| `src/GameInterface/Components/RescheduledNote.tsx` | "Remarcado de …" |
| `scripts/fixture-conflicts.ts` | Medição |

O antigo `logEuropeanCalendarClashes` (só logava o choque das ligas europeias de ano civil) saiu.

## Clube do jogador

- **Dias de descanso:** os pré-semeados (véspera e dia seguinte de cada jogo, `activeLeagues[].restDays`) seguem o jogo
  remarcado (`shiftRestDays`): os da data antiga saem se nenhum outro jogo da liga do clube os justifica, a data nova
  deixa de ser descanso e os vizinhos dela entram (se não forem dia de jogo); os outros dias (escolhas do jogador)
  ficam. Na criação, depois do kit (`syncPlayerRestDays`) e no avanço do dia (`playerRestDaysAfterMoves`).
- **Proposta de emprego da virada (`season_end`):** a validade usa o primeiro jogo da temporada nova já com as
  remarcações do dia (`firstMatchAfterMoves`).

## Inbox e telas

- Categoria `schedule` (`ScheduleInboxMessage`, `kind: "rescheduled"`, `games`: competição, adversário, casa/fora,
  de → para), tópico `competitions`, tema Competições; uma mensagem por dia com todos os jogos do clube do jogador
  remarcados, gravada depois do `clearInbox`. Criação da carreira e kit: sem mensagem.
- "Remarcado de 02 out" (`RescheduledNote`): prévia da partida, semana do Painel (abaixo do jogo do dia) e aba
  Jogos da tela de ligas (linha com a data nova; o cabeçalho da rodada mostra a data da maioria dos jogos).
- i18n `schedule.*`, `inbox.categories.schedule` (en, pt-BR).

## Medição (`bun scripts/fixture-conflicts.ts [--league premier_league] [--days N]`)

"Antes" é o mesmo calendário com cada jogo remarcado de volta à data original. Pares por clube (um par = dois jogos
do clube a menos de 2 dias); a região é a do país da liga do clube.

Carreira na Premier League (início 2026-08-15, sem kit), mundo inteiro, 2026-10-09. "Clubes / pares":

| Momento | Região | Mesmo dia antes → depois | Dias seguidos antes → depois |
|---|---|---|---|
| Criação da carreira (20 709 jogos, 72 remarcados) | Europa | 0 / 0 → 0 / 0 | 80 / 84 → 0 / 0 |
| | América do Sul | 0 / 0 → 0 / 0 | 24 / 30 → 0 / 0 |
| Depois de 330 dias (2027-07-11; 20 963 jogos no disco, 144 remarcados) | Europa | 0 / 0 → 0 / 0 | 169 / 169 → 0 / 0 |
| | América do Sul | 0 / 0 → 0 / 0 | 37 / 63 → 4 / 4 |

Os 4 pares que sobram (6 numa segunda rodada igual, 41 / 69 antes) são todos copa × continental: Libertadores na terça
(2027-05-11) e Copa do Brasil na quarta seguinte para Bahia, São Paulo, Flamengo, Vasco e Athletico; Copa Argentina ×
Sul-Americana para o Vélez. Nenhum dos dois se move; nenhum jogo de liga ficou sem dia livre
(nenhum `logError("calendar")`). O "depois de 330 dias" conta o que está em disco no fim (a temporada europeia
2026-27 já foi substituída pela 2027-28 na virada).

Passo do mundo inteiro sem nada a mover (só leitura): ~0,55–0,7 s.

## Smoke

`scripts/season-rollover-smoke.ts`, seção "Remarcação": nenhum par no mesmo dia; pares em dias seguidos ≤ 15;
houve jogos remarcados; só jogos de liga e de copa têm `rescheduledFrom`, sempre com data diferente, dentro da janela da
competição e no `date-index`.

## Limitações

- Um jogo sem dia livre na janela fica como está.

## Datas FIFA (Etapa 41a)

`ResolveInput.blocked` (por liga, `countryBlockedDays`): um jogo nunca é remarcado para uma data FIFA nem para o
torneio de seleções do país. Ver `.claude/rules/game/national-teams.md`.

## Copa × continental (8.6.4)

Report de tester (Barcelona: semifinal da copa na quarta, volta da Liga Europa na quinta). Toda copa joga na quarta e a Liga Europa e a Sul-Americana na quinta, a Libertadores e a Champions na terça, então o par em dias seguidos era comum e nada se movia. Agora o jogo da copa cede pela mesma regra de busca, dentro de `cupTieWindows` (`cupDates.ts`): do início da copa até 2 dias antes da fase seguinte, a final até o fim da copa. A data da fase (`stage.date`) não muda: a chave mostra "Remarcado de" no confronto, e a fase seguinte só é sorteada quando o último jogo da fase termina, como já era. Os dias de descanso semeados seguem só os jogos de liga; a data nova de um jogo de copa só deixa de ser descanso.

## Estaduais e nova tentativa (12.63.2)

Os estaduais (`est_*`) entram na remarcação como copas (cedem ao jogo continental; a liga cede a eles), com janelas por fase (`estadualWindows`, `reschedulingWorld.ts`). Rodam no passo do Brasil no dia em que os estaduais são criados e no dia de sorteio de semifinal e final. Um jogo que não achou data numa passada é tentado de novo na seguinte (antes ficava de fora até o fim): uma liga que sai de um dia pode abrir lugar para ele.
