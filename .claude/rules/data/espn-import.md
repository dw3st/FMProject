# Importador de elencos da ESPN (mundo 2026/27)

Spec: `docs/superpowers/specs/2026-09-25-espn-roster-import-design.md`.

## Fontes

| Caminho | O que é |
|---|---|
| `data_process/native/` | Fonte dos 8 elencos nativos e das entradas nativas de `leagueData`, `leagueSchedules` e `countries`. **Edite aqui**, nunca em `src/example_data` |
| `data_process/espn/snapshot.json` | Snapshot da API pública da ESPN (clubes, elencos, técnicos). Gerado por `fetchEspn.ts` |
| `data_process/espn/logos/` | Escudos de 128 px por id de clube da ESPN |
| `data_process/thesportsdb/badgeMatches.json` | Clubes sem escudo nativo nem da ESPN casados com um time do TheSportsDB (ids e nomes, sem imagem); as imagens ficam em `src/example_data/logos/tsdb/` |
| `data_process/espn/leagueMap.json` | Nosso slug ↔ código de liga da ESPN (34 ligas hoje) |
| `data_process/espn/clubOverrides.json` | `espnTeamId → squadId` quando o nome não casa sozinho |
| `data_process/espn/playerOverrides.json` | `espnAthleteId → playerId` |
| `data_process/curated/brazilSerieD.json` | Os 96 clubes da Série D (fonte do `applySerieD.ts`); `brazilClubStates.json`, o estado (UF) dos clubes das Séries A, B e C |

`src/example_data/squads`, `leagueData.json`, `leagueSchedules.json`, `pyramids.json`, `databases.json`,
`logoIndex.json` e `logos/espn/` são saída de `importEspn.ts`. Não edite à mão.

## Regenerar

```bash
bun scripts/fetchEspn.ts            # único passo com rede (curl) — atualiza o snapshot
cp src/example_data/roles.json src/Data/roles.json   # os dois importadores recusam roles.json fora de sincronia
bun scripts/importOpenFootball.ts   # mundo base a partir de data_process/native + data_process/openfootball
rm -rf src/Data/squads src/Data/logos/espn          # ver "Sincronizar sem lixo" abaixo
cp -R src/example_data/. src/Data/  # sincroniza o runtime antes do importEspn (ele confere isso)
bun scripts/importEspn.ts           # overlay 2026/27: clubes, elencos, pirâmide, calendário, escudos (nativo > ESPN > logos/tsdb)
bun scripts/applyMarketRecalibration.ts  # notas e posições pelo valor de mercado (derived.json) — ver abaixo
bun scripts/applyPlayerCorrections.ts  # correções manuais (posição natural, nota) vencem — ver abaixo
bun scripts/applyClubNameCorrections.ts  # nomes de exibição dos clubes (acentos, sem sufixos) — ver abaixo
bun scripts/applyCoaches.ts            # técnico atual (Wikidata + correções manuais) — ver "Técnicos"
bun scripts/applyMentalAttributes.ts   # atributos mentais que faltam (derivados) — `.claude/rules/game/mental.md`
bun scripts/brazil/applySerieD.ts      # Série D: 96 elencos gerados, liga, calendário, pirâmide nível 4, clubStates — `.claude/rules/game/serie-d.md`
# opcional, rede: escudos do TheSportsDB para clubes que seguem sem escudo (ver "Escudos no front")
# bun scripts/fetchTheSportsDBBadges.ts && bun scripts/applyTsdbBadges.ts
rm -rf src/Data/squads src/Data/logos/espn
cp -R src/example_data/. src/Data/
bun run kits:generate 5             # falha se src/Data/squads ainda tiver lixo (ver abaixo)
rm -f src/example_data/startKits/* && cp src/Data/startKits/* src/example_data/startKits/
```

Os `kit-*.json.gz` ficam no **Git LFS** (`.gitattributes`): cada regeração custa ~29 MB de LFS em vez de
crescer o histórico (até 2026-10-04 eles eram blobs comuns, regravados 22 vezes, e o histórico chegou a 592 MB;
foi reescrito sem eles). Clone novo e o servidor precisam do `git lfs` instalado (`git lfs pull`), senão
os kits viram ponteiros de texto e a carreira nova cai no caminho sem kit.

### Sincronizar sem lixo

`cp -R src/example_data/. src/Data/` **nunca apaga** o que já existe em `src/Data` — só sobrescreve
e adiciona. `src/example_data/squads` é reescrito do zero a cada importador (clube removido ou
movido de liga simplesmente não existe mais nesse diretório), mas o `cp -R` deixa o arquivo antigo
parado em `src/Data/squads/<liga-antiga>/<id>.json` para sempre. Isso já causou clubes duplicados
em `src/Data/squads` (mesmo `squadId` em duas pastas de liga, os jogadores duplicados em dois
elencos) e, por tabela, em todo kit gerado a partir desse `src/Data` sujo — um kit chegou a
carregar 1414 elencos para um mundo de 1273. Por isso todo `cp -R` para `src/Data` nesta cadeia
é precedido por `rm -rf src/Data/squads src/Data/logos/espn` (as duas pastas que os importadores
reescrevem inteiras a cada rodada — ver a tabela em "O que é" acima; os demais arquivos de saída
são JSON de arquivo único, sempre sobrescritos por inteiro, sem risco de lixo). `kits:generate`
recusa rodar (`generateStartKits.ts` → `validateWorldMatchesExampleData`) se `src/Data/squads` não
bater em contagem/ids com `src/example_data/squads`, ou se algum id de jogador aparecer em dois
elencos — pega esse tipo de sincronização incompleta antes de gastar minutos simulando kits sujos.

`importOpenFootball` e `importEspn` recusam rodar se `src/Data/roles.json` não for byte-a-byte igual a `src/example_data/roles.json`
(ele lê papéis do runtime para a curva de idade) e recusa um mundo cujas ligas já estão em `202[6-9]`
(a temporada já avançou) — rode sempre a cadeia inteira a partir do `importOpenFootball`, nunca só o
`importEspn` de novo em cima do resultado anterior.

## `fetchEspn.ts`

Único script que toca rede (usa `curl`, porque o `fetch` do Bun falha contra a ESPN no Windows). Para
cada liga de `leagueMap.json`: busca os clubes (`/teams`), descarta os times-placeholder da ESPN
(`/^TBD\b/i` no nome), busca o elenco de cada clube (`/teams/{id}/roster`) e baixa o escudo em 128×128
pelo resizer de imagens da ESPN (`combiner/i?...&w=128&h=128`), preferindo a variante `dark` do array de
logos, depois `default`, depois a primeira disponível. Grava `snapshot.json` e `logos/{espnTeamId}.png`.

## Módulos (`scripts/espn/`)

| Módulo | Faz |
|---|---|
| `normalize` | Chaves de nome: `clubKey`/`looseClubKey` (tokens sem ruído de clube tipo "fc"/"sc"; a solta também tira "city"/"united"/"rovers"...) e `playerKey`. Decodifica entidades HTML (`&apos;` etc.) antes de normalizar |
| `matchClubs` | Override → exato → solto → prefixo → novo (`es_<espnId>`), sempre dentro do país. Ver seção abaixo |
| `matchPlayers` | Override → passe A (clube) → passe A2 (clube, sobrenome) → passe B (mundo inteiro). Ver seção abaixo |
| `lineup` | Composição nova de cada liga coberta pela ESPN; quem sai de uma liga coberta sem aparecer em outra desce para o nível não coberto mais alto do país (o grupo com menos clubes, depois por slug) ou sai do mundo se não houver nível abaixo |
| `aging` | (#6) o declínio é atenuado para o topo do papel: `fator = clamp(1 − (pctl − 0,9) × 5, 0,5, 1)` sobre o percentil de overall do papel no mundo pré-envelhecimento (`topDeclineFactor`); só o declínio, nunca o crescimento. Envelhece até 2 anos (`MAX_YEARS`) por curva de idade: delta médio por atributo por ano (16-21 +0,6 ... 35+ −0,6), repartido pelos `attrWeights` do melhor papel específico do jogador, com teto suave no crescimento (`1 − (v/10)²`) e o declínio pesando `speed`/`acceleration`/`stamina` em dobro. Um jogador casado cujo gap de idade ESPN−mundo é 3 envelhece os 3 anos (`playerAge`), mas o drift de atributos fica limitado a `MAX_YEARS = 2` — de propósito, para não extrapolar a curva além do calibrado |
| `estimate` | Jogador novo (sem par no mundo): base = mediana da linha (clube próprio se tiver ≥5 jogadores casados no total e ≥3 na linha, senão liga, senão mundo; clube novo sem base própria leva `NEW_CLUB_SHIFT = −0,3`), mais ajuste de idade e ruído determinístico. `fillSquad` completa mínimos por papel e `MIN_SQUAD` com jovens 17–19; `trimSquad` corta em `MAX_SQUAD = 30` pela nota final (ver "Corte do elenco" em "Recalibração pelo valor de mercado") |
| `logos` | `buildLogoIndex`: `squadId → "pasta/stem"`, escudo nativo (`logos/{ligaNativa}/{slug\|id}`) vence o da ESPN (`logos/espn/{id}.png`), que vence o do TheSportsDB (`logos/tsdb/{id}.png`, arquivos que o `importEspn` nunca apaga); sem nenhum, o clube fica fora do índice |
| `apply` | `applyEspn`: junta tudo (clubes, dedupe de atletas duplicados, jogadores, composição, tamanhos de elenco, metadados de clube novo), reconstrói pirâmide e zonas, ajusta o calendário e avança a temporada (+2 anos, `bumpSeason`) |

## Casamento de clubes (`matchClubs.ts`)

Ordem por país: **override → exato → solto → prefixo → novo**. Dentro de cada passe, o time da ESPN é
testado primeiro pelo `name`; o `shortName` só entra quando o `name` não bate com clube nenhum (evita
que um `shortName` genérico contamine um `name` que já casou limpo). Quando o conjunto de candidatos
tem 2 ou mais clubes, ele é restrito ao candidato que joga na mesma liga do time da ESPN — só quando
isso sobra exatamente um (resolve, por exemplo, "Zenit" contra "Zenit 2" sem precisar de override).

- **Exato** (`clubKey` igual): precisa ser único entre os clubes do país ainda não reivindicados.
- **Solto/prefixo** (`looseClubKey` igual, ou um `clubKey` prefixo do outro): precisam ser único entre
  **todos** os clubes do país que batem (reivindicados ou não) e, além disso, nenhum outro time da ESPN
  ainda não casado pode resolver para o mesmo candidato — chaves aproximadas colidem fácil (ex.: "Manchester
  United" e "Manchester City" caem na mesma chave solta "manchester"), e nesse caso nenhum dos dois casa
  aqui.
- Uma colisão no passe **exato** (dois times da ESPN batendo no mesmo clube) lança erro listando os dois
  — é um choque de nome de verdade, não motivo para cair em "novo" silenciosamente.

Hoje há **34 overrides**, a maioria exônimos em inglês/alemão que o `clubKey` não resolve sozinho:
`"FC Cologne"` → `1. FC Köln`, `"Rapid Vienna"` → `of_at_rapid_wien`, mais os duplicados nativo × seed
aberto do Leeds e do Fulham (o clube nativo vence, o `of_*` correspondente fica órfão).

## Casamento de jogadores (`matchPlayers.ts`)

`EXPECTED_AGE_GAP = 1` — o mundo fica uma temporada atrás do snapshot da ESPN, então o gap ideal
`espn.age − mundo.age` é 1, não 0. Janela aceita: 0 a 3 anos (`MIN_AGE_GAP`/`MAX_AGE_GAP`).

1. **Overrides** — `espnAthleteId → playerId`, aplicados antes de tudo; dois overrides no mesmo jogador
   lançam erro.
2. **Passe A (clube)** — candidatos são jogadores do mesmo clube (`squadId === teamSquadId` do atleta)
   cuja chave de nome normalizada (nome ou nome completo) bate. Ranqueado por distância de linha
   (GK/DEF/MID/FWD; GK só bate com GK) e depois por `|gap − EXPECTED_AGE_GAP|`. Empate entre os dois
   primeiros candidatos deixa o atleta sem casar. **Um atleta com qualquer candidato viável no próprio
   clube (mesmo que empatado) nunca vai para o passe A2 nem para o B** — um empate no próprio clube não
   é licença para procurar em outro lugar.
3. **Passe A2 (clube, sobrenome)** — só para atletas sem candidato no passe A, com idade e papel
   conhecidos. Resolve o caso comum de um jogador nativo abreviado (`"T. Hübers"`, nome completo `"Timo
   Bernd Hübers"`) contra o nome por extenso da ESPN (`"Timo Hübers"`): as chaves normalizadas nunca
   colidem, mas sobrenome + primeiro nome (ou a inicial) sim. Sem ranking: as listas de candidatos são
   montadas para todos os elegíveis de uma vez, e um par só é aceito quando é único **dos dois lados**
   (o atleta tem exatamente um candidato E aquele jogador é candidato de exatamente um atleta) — a ordem
   de processamento nunca decide quem ganha um candidato disputado.
4. **Passe B (mundo inteiro)** — só para atletas ainda sem casar e sem nenhum candidato no próprio clube,
   com idade e papel conhecidos, e só com chaves de nome de 2+ tokens (uma chave de um token como
   "pedro" só casa no próprio clube, nos passes A/A2). Um candidato de outro país só entra quando a
   distância de linha é 0 (mesma linha, nunca linha vizinha). Ranqueado por mesmo país primeiro, depois
   distância de linha, depois `|gap − EXPECTED_AGE_GAP|`; empate entre os dois primeiros deixa sem casar.
5. **Passe B2 (mundo inteiro, subconjunto de tokens no `fullName`)** — depois do passe B, para os mesmos
   atletas elegíveis do passe B (ainda sem casar, sem candidato no próprio clube, idade e papel
   conhecidos). Resolve o caso em que o `name` do mundo é abreviado e o `fullName` carrega tokens extras
   que o `displayName`, mais curto, da ESPN nunca repete por inteiro como chave normalizada — por
   exemplo mundo `"M. Salah"` / `fullName` `"Mohamed Salah Hamed Mahrous Ghaly"` contra o atleta
   `"Mohamed Salah"`: o passe B precisa de uma chave igual e não encontra; o B2 olha só se todo token do
   `displayName` do atleta (2+ tokens; um nome de um token nunca é elegível) está contido nos tokens do
   `fullName` do jogador do mundo (nunca no `name` abreviado). Diferente do passe B, o papel tem que ser
   **exatamente** igual (distância de linha 0, nunca linha vizinha) e o país não conta para nada. Sem
   ranking: como no A2, as listas de candidatos são montadas para todos os elegíveis de uma vez contra o
   que sobrou do passe B, e um par só é aceito quando é único dos dois lados.

`typicalGap` (mediana de `espn.age − mundo.age` sobre os atletas casados com idade não nula) envelhece
**o mundo inteiro** pelo mesmo valor: um atleta casado com idade nula na ESPN, e todo jogador que sobra
em clubes não cobertos pela ESPN (para o mundo inteiro avançar no tempo de forma consistente, não só os
clubes com dados novos).

## Craques perdidos por casamento (dois casos corrigidos por `playerOverrides.json`)

Um clube coberto pela ESPN tem o elenco **inteiro substituído** pelos atletas casados/criados a
partir do snapshot daquele clube — um jogador nativo não casado por nenhum atleta do PRÓPRIO clube
simplesmente some ("removidos, não casados em clube coberto"), mesmo que exista um atleta em OUTRO
clube que seja claramente ele (uma transferência real refletida no snapshot). Os passes globais (B
e B2) existem para pegar esse caso, mas dois craques específicos escapam das regras deles:

- **Mohamed Salah → Trabzonspor** (`"173896": "player_2847"`). O atleta da ESPN é `"Mohamed
  Salah"`/`"F"` (linha Ataque); o jogador do mundo é `"M. Salah"`/`fullName` `"Mohamed Salah Hamed
  Mahrous Ghaly"`, mas com `positions: ["Midfielder"]` nos dados nativos (perfil "Inverted winger"
  catalogado como meio, não ataque). `roleDistance(Forward, Midfielder) = 1` (linha vizinha, não
  igual); o passe B só aceita linha vizinha quando o país é o mesmo (Inglaterra × Turquia não é), e
  o B2 exige linha EXATA (`rd 0`) sempre — por especificação, sem exceção de país. Não é gap de
  nome (o `name` já é `"Mohamed Salah"`, igual à ESPN) nem de token — é a linha cadastrada errado
  no dado nativo (Midfielder em vez de Forward) combinada com países diferentes. Corrigido por
  override, não por regra: mudar a regra para aceitar linha vizinha entre países diferentes
  arriscaria casamentos errados noutros milhares de atletas.
- **Rodri → Barcelona** (`"231828": "player_3065"`). O atleta da ESPN tem `displayName` E
  `fullName` iguais a `"Rodri"` — um único token nos dois campos. Os passes B e B2 exigem 2+
  tokens do lado do atleta (regra deliberada: um nome de uma palavra como `"Pedro"` ou `"Kepa"` só
  pode casar no próprio clube, nunca no mundo inteiro — ver mais abaixo), então esse atleta nunca é
  elegível para nenhum passe global, mesmo o jogador do mundo (`"Rodri"`/`fullName` `"Rodrigo
  Hernández Cascante"`) tendo o nome idêntico. Mesmo diagnóstico do Salah (o jogador certo existia,
  só não tinha como ser alcançado pela regra), fix igual.

Nos dois casos o `id` nativo (`player_2847`, `player_3065`) é preservado — o jogador muda de clube
mas continua o MESMO registro (perfil, atributos recalibrados pela seção 3.5 do `importOpenFootball`,
histórico). Sem o override, a ESPN cria um clone novo (`es_<athleteId>`) com atributos estimados do
zero (baixos, sem a recalibração), e o craque de verdade só some do mundo.

## Correções manuais de jogadores

`data_process/curated/playerCorrections.json` corrige à mão o que a derivação erra (issues #82, #83):

```json
{ "<playerId>": { "name": "<só para leitura>", "naturalPosition"?: "RB", "overall"?: 5.6 } }
```

- `naturalPosition` grava `RosterPlayer.naturalPosition`: a posição natural deixa de vir dos atributos
  (`.claude/rules/game/positions.md`). Tem que ser da linha principal do jogador.
- `overall` reescala os atributos com o mesmo `shiftToOverall` da recalibração dos nativos (um deslocamento
  único nos atributos com peso da posição natural, fixada ou derivada) até `computeOverallAvg` bater com o
  alvo (±0,05); o `overallAvg` em cache sai.
- `bun scripts/applyPlayerCorrections.ts` (lógica pura em `scripts/curated/corrections.ts`, com teste) roda
  logo depois do `importEspn`, sobre `src/example_data/squads`. Falha alto com id inexistente ou repetido no
  mundo, posição fora da linha, campo desconhecido. Idempotente; grava só os elencos alterados, no formato
  original; imprime antes → depois (posição e nota).
- Exige `src/Data/roles.json` igual a `src/example_data/roles.json` (como os importadores).

## Nomes de clubes

`data_process/curated/clubNameCorrections.json` dá o nome de exibição de um clube quando o dado de origem traz uma
grafia de dados (issue #121): sem acento ("Sao Paulo", "Gremio"), com sufixo ("Chapecoense-sc", "Fortaleza EC",
"Nautico Recife") ou abreviado ("RB Bragantino", "C.D. Nacional").

```json
{ "<squadId>": { "name": "São Paulo", "shortName"?: "SPFC" } }
```

- Escopo: Brasil A/B/C e Portugal e, desde a 5.9, as ligas principais de Espanha, França, Itália, Argentina,
  México, Turquia, Chile, Colômbia, Peru, Paraguai, Uruguai, Venezuela, Bélgica e Suíça (73 clubes no total):
  acentos ("Beşiktaş", "Peñarol", "Atlético Madrid"), sufixos de dado ("Boyacá Chicó FC"), abreviações ("Gijón" →
  "Sporting Gijón") e homônimos na mesma liga ("Estudiantes de Río Cuarto"). Só entra o que está errado; nome
  próprio não é traduzido. Alemanha, Holanda e Áustria já vinham certas.
- `bun scripts/applyClubNameCorrections.ts` (lógica pura em `scripts/curated/clubNames.ts`, com teste) roda logo
  depois do `applyPlayerCorrections`, sobre `src/example_data`: troca o `name` do elenco (e o `shortName`, se a
  correção trouxer um) e o `name` da entrada de `standings` do `leagueData.json` (um `shortName` só onde a entrada
  já tem). Escudos (`logoIndex.json`) e `slug` são por id e não mudam. Falha alto com id inexistente ou repetido no
  mundo, campo desconhecido, nome vazio, com espaço nas pontas ou com entidade HTML. Idempotente; grava só os
  arquivos alterados, no formato original; imprime antes → depois.
- Fica no fim da cadeia de propósito: o casamento de clubes do `importOpenFootball`/`importEspn` usa os nomes de
  origem (chaves sem acento) e nunca vê o nome corrigido. Os nativos em `data_process/native` continuam com a
  grafia de origem.

## Técnicos

O `coach` que vinha dos dados (nativos e open-football de 2024/25, ESPN só em 66 de 618 clubes, alguns velhos: o PSG
com Ancelotti) é trocado pelo técnico atual de cada clube no **Wikidata** (CC0).

- `bun scripts/fetchWikidataCoaches.ts [--today YYYY-MM-DD]` (único passo com rede; lógica pura em
  `scripts/wikidata/coachesSource.ts`, com teste) grava `data_process/wikidata/coaches.json`
  (`squadId → { name, nationality?, birthDate?, wikidataQid }`, nada de imagem) e `coachClubs.json` (o mapa clube →
  item, para conferir). Respostas em `data_process/wikidata/cache/coaches/` (gitignored), User-Agent do projeto,
  pausa entre requisições.
  - **Clube → item:** `data_process/wikidata/clubs.json` (piloto dos rostos, 10 ligas, revisado) primeiro; o resto por
    país (SPARQL dos clubes P31 Q476028 com P17 do país — e Canadá na MLS, Mônaco na Ligue 1, Liechtenstein na Suíça,
    Andorra na Espanha — que têm P286), casados pelo `clubKey` e depois pelo `looseClubKey` (`.` tirado antes:
    "F.C." vira ruído), únicos dos dois lados. `data_process/wikidata/coachClubOverrides.json`
    (`squadId → item`, `""` bloqueia) vence os dois (hoje só bloqueia o Torpedo-BelAZ, casado com o time reserva).
  - **Técnico:** declarações P286 não depreciadas e sem fim (P582) passado; a de início (P580) mais recente vence,
    preferida no empate. Sem nenhuma datada, só uma sem data sozinha (ou uma preferida sozinha). Técnico falecido
    (P570) fora. Rejeitada quando ele está em outro time a partir de uma data posterior, confirmado dos dois lados
    (P6087 aberto dele **e** P286 aberto do outro time — só o P6087 tem erro de edição, ex. Simeone no Napoli). O
    mesmo técnico em dois clubes nossos fica só no de início mais recente (empate: nenhum).
  - Nome: rótulo en, senão pt/es/fr/de/it. Nacionalidade: P1532 (país no esporte, dá "England") senão P27, na
    convenção do mundo (`normalizeNationality`); "United Kingdom" sozinho fica sem nacionalidade. Nascimento P569 só
    com precisão de dia.
- `data_process/curated/coachCorrections.json` (`{ "<squadId>": { "name", "nationality"?, "age"? } }`) vence tudo,
  tomada inteira (nada misturado do Wikidata, que pode ser outra pessoa): nomes completos do rótulo trocados pelo
  nome de futebol (Levante, Celta, Racing, Málaga) e clubes sem técnico atual no Wikidata com o técnico salvo velho
  ou errado (Chapecoense, Vasco, Cruzeiro).
- `bun scripts/applyCoaches.ts` (lógica pura em `scripts/curated/coaches.ts`, com teste) roda logo depois do
  `applyClubNameCorrections`: correção > Wikidata > o técnico que o elenco já tem. Troca `squad.coach` inteiro por
  `{ id, name, nationality?, age? }` (`id` estável por clube + nome, `coachId`; idade em `COACH_AGE_ON` = 2026-07-01,
  como a dos jogadores). Falha alto com id inexistente ou repetido no mundo, nome vazio/com espaço nas pontas ou com
  entidade HTML, campo desconhecido. Idempotente; grava só os elencos alterados, no formato original.
- Efeito no jogo: `buildInitialManagers` (`createSave`) cria `managers.json` de `squad.coach` (`coach_<id>`, nome),
  então o ranking de técnicos e os rostos (pelo id) já saem com o técnico atual. Os start kits guardam os elencos
  com o `coach` de quando foram gerados: regenere os kits depois de mudar os técnicos.
- Cobertura (2026-10-09): 700 de 1273 clubes (693 Wikidata + 7 correções); Premier, La Liga, Serie A e Ligue 1
  completas, Bundesliga 16/18, Brasileirão 17/20; ligas africanas e da Ásia Central quase sem dado. Os demais mantêm o
  técnico dos dados.

## Recalibração pelo valor de mercado

Spec: `docs/superpowers/specs/2026-10-07-market-value-recalibration-design.md`. Os elencos do mundo são casados com
os do Transfermarkt (API local, `scripts/fetchTransfermarkt.ts`, cache em `data_process/transfermarkt/cache/`) e o
valor de mercado reordena as notas dentro de cada liga.

- `bun scripts/buildMarketDerived.ts [--report <arquivo>]` lê o cache, `leagueMap.json`, os overrides e
  `src/example_data/squads` **logo depois do `importEspn`** (antes de qualquer recalibração) e grava
  `data_process/transfermarkt/derived.json`: por jogador `targetOverall`, `naturalPosition`, `birthDate`, `heightCm`
  e `nationality` (só quando falta), mais o resumo por liga. Uma liga só é reordenada com cobertura ≥ 40% **e** pelo
  menos 100 casados com valor (`COVERAGE_MIN`, `MIN_VALUED_PLAYERS`, `scripts/transfermarkt/reorder.ts`); nela o
  valor de mercado só decide quem recebe qual nota **dentro de cada linha** (5.4.2, `reorderLeague`):
  - a linha de um jogador é a final (a do Transfermarkt, ou `positions[0]` quando o Transfermarkt não tem posição);
  - os valorados da linha final L recebem as notas que os valorados da linha **antiga** L (`positions[0]` antes da
    recalibração) tinham, cada uma tirada na posição antiga (`computeOverallAvg` do mundo do `importEspn`), em ordem de
    nível (desempate pelo id);
  - mesmo tamanho: a multiset da linha fica igual. Tamanho diferente (alguém trocou de linha pelo Transfermarkt): os n
    alvos são os quantis da multiset antiga, por interpolação linear entre os valores ordenados (`quantileTargets`;
    um alvo só = a mediana). Linha sem nenhum valorado antigo: quantis da multiset antiga da liga inteira;
  - uma nota nunca passa de uma linha para outra. Até a 5.4.1 a multiset era a da liga inteira, e as notas mudavam de
    linha (Premier: goleiro médio 4,80 → 4,46, meio 5,00 → 5,10; Brasileirão: zagueiro 4,28 → 4,09), o que deixava a
    Premier com −13% de gols no motor e o Brasileirão com +16% (`.claude/rules/non-player-games.md`).
  Os não valorados ficam com a nota deles (salvo o teto dos jovens, `youthCaps`, sobre a mediana dos valorados do clube).
- `bun scripts/applyMarketRecalibration.ts` aplica o `derived.json` (lógica pura em `scripts/transfermarkt/apply.ts`,
  com teste): grava `naturalPosition` (e troca a linha de `positions[0]` quando a do Transfermarkt é outra), reescala
  os atributos até a nota-alvo com o mesmo `rescaleToOverall` das correções manuais, copia nascimento e altura e
  preenche a nacionalidade que falta (nunca troca uma existente). Idempotente; grava só os elencos alterados; id do
  `derived.json` fora do mundo é só aviso.
- **Linhas depois da recalibração.** A troca de linha (`positions[0]`) vem depois da validação do `importEspn`, então
  um elenco podia ficar abaixo de um mínimo por linha (GK 3, DEF 7, MID 7, FWD 4; 107 elencos no mundo 2026/27, ex.:
  Richards Bay com 4 meias). O mesmo script, depois de aplicar, completa a linha com os jovens de preenchimento do
  importador (`fillSquad`, ids `es_youth_<clube>_<n>` sem repetir os existentes; base = mediana da linha no clube com
  ≥ 3, senão na liga, senão no mundo) e corta de volta a 30 com o `trimSquad` pela mesma nota final do corte acima
  (`scripts/transfermarkt/balance.ts`, com teste). Rodada de 2026-10-07: 107 elencos completados com 138 jovens, 41
  cortados em 54 jogadores. No fim o script **falha** se algum elenco ficar abaixo de um mínimo por linha, com menos
  de 18 ou mais de 30 (`squadLineIssues`), antes de gravar.
- **Corte do elenco (`MAX_SQUAD`).** O `importEspn` corta os elencos com mais de 30 jogadores antes de a recalibração
  ser aplicada. Ele ordena pela nota com que o jogador vai terminar a cadeia (`recalibratedOverall`,
  `scripts/espn/estimate.ts`): a correção manual (`playerCorrections.json`, `overall`), senão o `targetOverall` do
  `derived.json` commitado, senão a nota do importador. Com a nota crua do importador, um titular que os atributos
  subestimam perdia a vaga para um jovem: no São Paulo saíam Cauly e Artur (#83), e com só a nota de mercado saíam os
  zagueiros titulares de nota corrigida. A cadeia continua reprodutível sem o cache (só lê arquivos commitados).
- **Convergência.** O `importEspn` grava os cortados por clube em `data_process/transfermarkt/trimmed.json`
  (gitignored), e o `buildMarketDerived` os avalia junto do elenco: o `derived.json` cobre todos os candidatos, não só
  quem ficou, e por isso não depende do corte. Refazer o `derived.json` sobre o mundo novo e rodar a cadeia de novo
  não muda o corte (medido: `derived.json` idêntico entre duas rodadas, 0 elencos diferentes). O
  `applyMarketRecalibration` lista os ids do `derived.json` fora do mundo (os cortados), sem erro.
- Regenerar do zero: `fetchTransfermarkt` (rede, horas; retoma do cache) → `importOpenFootball` … `importEspn` →
  `buildMarketDerived` → de novo `importOpenFootball` … `importEspn` (o corte agora lê o `derived.json` novo) →
  `buildMarketDerived` (tem que sair igual) → o resto da cadeia de "Regenerar" acima.
- **Nunca entram no repositório:** o cache cru, nem nenhum valor de mercado (o `derived.json` só tem nota, posição,
  datas, altura e nacionalidade).

## Atletas duplicados

A ESPN às vezes lista o mesmo atleta em dois clubes (emprestado, ou clube reserva listado à parte). O
`apply.ts` mantém só um: **time que não é reserva primeiro** (reserva = nome menos o sufixo `II`/`B`/`2`
bate com o nome de outro time do snapshot), depois **tier de pirâmide mais alto**, depois **menor id de
time da ESPN**. O(s) outro(s) somem do elenco e entram em `report.duplicateAthletes`.

## Finanças de clube novo (`es_*`)

Um clube `es_<espnId>` recém-criado (nenhum clube do mundo casou com o time da ESPN) é, por
definição, uma chegada de fora do nosso mundo — normalmente um promovido. Ele recebe o **mesmo piso
de renda de promovido** (`PROMOTED_INCOME_FLOOR = 0,8`, `scripts/espn/apply.ts`) já usado para uma
mudança de liga genuína (`lineup.moves`), e não a mediana da liga:

```
cada campo de dinheiro (broadcasting, commercial, budget, followers)
  = round(0,8 × MIN daquele campo entre os pares já existentes na liga de destino
          — clubes que já estavam lá nesta rodada, não novos, não movidos)

total    = broadcasting + commercial
capacity = MIN da capacidade dos mesmos pares, sem multiplicar por 0,8
```

Sem par na própria liga (todos os pares moveram ou também são novos), cai para o **mínimo do país**;
sem par no país, cai para o **mínimo do mundo** — sempre mínimo, nunca mediana, e sempre excluindo
clubes novos e movidos nesta rodada. Antes disso um clube novo pegava a MEDIANA da liga/país/mundo, o
que inflava demais um clube recém-promovido (ex.: Coventry City virava clube ELITE da Premier League
com orçamento de transferência de ~€149M só porque a mediana da Premier League é alta). Ver
`.claude/rules/AI-clubs/finance.md` para tier/orçamento a partir das finanças.

## Nacionalidade dos atletas da ESPN (#143)

`normalizeNationality` (`scripts/espn/normalize.ts`) leva a `citizenship` da ESPN para a grafia do mundo ("USA" →
"United States", "Congo DR" → "DR Congo", "Ivory Coast" → "Côte d’Ivoire", "Republic of Ireland" → "Ireland"…) e aceita
qualquer país com bandeira (`nationalityFlagCode`), mesmo que nenhum elenco do mundo base o tenha (País de Gales,
Kosovo). Até a 5.7.1 os destinos eram as grafias da própria ESPN, que o mundo não usa: 82 atletas novos (`es_*`) com
nacionalidade na ESPN ficaram sem nenhuma (52 dos EUA, ex. três do Inter Miami). Vale na próxima regeneração do mundo.
Outros 1256 `es_*` não têm `citizenship` na ESPN; continuam sem nacionalidade (sem bandeira).

## Caixa de nomes turcos (#13)

A ESPN grava alguns nomes turcos com a cauda da palavra em maiúsculas depois de `ı` (`BahadıR Han
Gungordu`, `Ibrahim AlkıS`). `fixNameCasing` (`scripts/espn/normalize.ts`) passa para minúsculas
(`toLocaleLowerCase("tr")`) qualquer sequência de maiúsculas logo após um `ı` e é aplicada a
`name`/`fullName` dos jogadores criados do zero (`es_*`) em `apply.ts`. Jogadores casados com o mundo
mantêm o nome do mundo. Nomes normais (`Kenan Yıldız`, `McDonald`) não são tocados.

## Entidades HTML nos nomes

`checkWorldIntegrity` (`scripts/world/integrity.ts`, chamado por `importOpenFootball` e
`importEspn`) falha o build se qualquer nome (jogador, clube, técnico, estádio/cidade, ou o `name`
de uma entrada de `standings`) ainda tiver uma entidade HTML não decodificada (`&apos;`, `&#39;`,
`&quot;`, `&amp;`, `&lt;`, `&gt;`, `&#NNN;`, `&#xHH;`). Isso já aconteceu com nomes vindos direto do
`data_process/native/squads` (`"N. O&apos;Reilly"`) e do `data_process/espn/snapshot.json`
(`"Stefan Kova&#269;"`) — corrija na fonte (o arquivo em `data_process/`), nunca com decodificação
espalhada pelo código do importador.

## Relatório (console do `importEspn`)

| Seção | O que fazer com ela |
|---|---|
| `fuzzyClubs` | Todo casamento por `loose`/`prefix` — dar uma olhada, não necessariamente errado |
| `newClubs` | Clube `es_<id>` criado do zero — checar se já não existe no mundo com outro nome |
| `suspectNewClubs` | Um `newClubs` cujo elenco casado veio ≥50% (e ≥3 jogadores) de UM clube deslocado/removido nesta rodada — sinal forte de casamento de clube que deveria ter resolvido; virar uma entrada em `clubOverrides.json` |
| `movedClubs` | Clubes que trocaram de liga por causa da composição nova da ESPN |
| `removedClubs` | Clubes que saíram do mundo (sem nível abaixo para cair) |
| `duplicateAthletes` | Atletas listados em dois times da ESPN — ver seção acima |
| jogadores casados/criados por liga | Taxa baixa é sobretudo clube/base de juniores que a ESPN não cobre e o mundo não tinha |
| `playersRemoved` | Jogadores originais de clube coberto sem atleta correspondente na ESPN, jogadores de clube removido, e cortados pelo `MAX_SQUAD` |
| `typicalGap` + histograma | O gap usado para envelhecer o resto do mundo; olhar a distribuição antes de confiar nele |
| média de overall por idade (todos e só casados) | Critério de aceitação: cada faixa etária dentro de ±0,5 do valor anterior |

## Precondições e recusas do `importEspn`

- `src/Data/roles.json` tem que ser byte-a-byte igual a `src/example_data/roles.json`.
- Recusa um mundo cujas ligas já estão em `202[6-9]` — rode sempre a cadeia completa
  (`importOpenFootball` → `importEspn`), nunca o `importEspn` duas vezes em sequência.
- Valida o mundo de saída (mínimo por linha e por elenco, nenhum id de jogador duplicado entre elencos)
  antes de escrever qualquer arquivo.

## Números atuais (snapshot 2026-09-25)

- ESPN: 34 ligas, 618 clubes, ~20,2 mil atletas.
- Clubes por tipo de casamento: override 34, exato 430, solto 1, prefixo 21, novo 132.
- ~10,2 mil jogadores casados com o mundo existente.
- Mundo resultante: 83 ligas, 1273 elencos, ~36,4 mil jogadores, 634 escudos indexados.

## Escudos no front

`squadLogoUrl(squadId)` (`src/GameInterface/Components/ClubLogo.tsx`) chama `logoUrlFromIndex`
(`src/Domain/world/logos.ts`) sobre `src/Data/logoIndex.json`: `squadId → "pasta/stem"`, servido em
`/api/logos/{pasta}/{stem}`. Clube fora do índice devolve `undefined` e a UI nem tenta a requisição —
cai direto no brasão de cores do `ClubLogo`. A função só recebe o `squadId`; os antigos parâmetros
`leagueSlug`/`clubSlug` foram removidos da assinatura e de todos os call sites.

**Terceira fonte: TheSportsDB (2026-10-27).** Clubes sem escudo nativo nem da ESPN (quase todos os `of_*`) levam o
escudo do TheSportsDB (licença incerta; uso aprovado pelo usuário):

- `bun scripts/fetchTheSportsDBBadges.ts [--limit N] [--no-download]`: para cada clube fora do `logoIndex.json`,
  `searchteams.php?t=` com o nome, o `shortName`, o nome completo do id `of_*` e o nome sem tokens de clube (chave grátis `123`,
  curl sequencial com pausa de 6,5 s, o limite da chave grátis; um 429 espera um minuto). Casamento puro em `scripts/thesportsdb/badgeMatch.ts`
  (com teste): futebol, time masculino principal (sem II/B/sub-xx/feminino), país = país da liga do clube
  (`leagueData`, com grafias alternativas) e um único
  candidato. A busca da chave grátis devolve só um time (o "melhor"), então o nome decide: um nome dele (o
  principal ou um alternativo) precisa ter exatamente os mesmos tokens significativos que um nosso (o nome, o
  `shortName` ou o nome completo no id `of_*` — "Racing" é `of_ar_racing_de_cordoba`, então um "Racing Club" não
  serve; anos ficam: "Levski 2020" não é "Levski"); um time casado com dois clubes nossos cai dos dois.
  Baixa o escudo de 200 px (`/small`) em `src/example_data/logos/tsdb/<squadId>.png` e grava
  `data_process/thesportsdb/badgeMatches.json` (casados e pulados, com o motivo). Respostas em
  `data_process/thesportsdb/cache/` (gitignored).
- `bun scripts/applyTsdbBadges.ts`: acrescenta `tsdb/<id>` ao `logoIndex.json` existente sem rodar a cadeia (nunca
  troca uma entrada nativa/ESPN). O `importEspn` também lê `logos/tsdb/` (`buildLogoIndex`, terceira fonte), então
  uma regeração mantém esses escudos. Copiar `logoIndex.json` e `logos/tsdb/` para `src/Data/`.
- Rodada de 2026-10-27: 641 clubes sem escudo, **449 casados** (90 com nome diferente do nosso, revisados à mão:
  "FC Basel" → "Basel", "Bukhara" → "Buxoro"…), 192 pulados (sobretudo nome mais curto ou mais longo no
  TheSportsDB, ex. "Ordabasy" × "Ordabasy Shymkent", reservas como "Rubin 2", clubes de Liechtenstein na liga suíça).
  Cobertura de escudos: 632 → **1081 de 1273** clubes. +16 MB (449 PNG de 200 px). Uma primeira versão com regra
  frouxa (nomes contidos um no outro) casava 529 com erros como "Levski" → Levski Lom e "HJK" → HJK Kantsu.

## Limites

- **Ligas de ano civil** começam em 2027, mas a ESPN está na temporada de 2026 em andamento — a
  composição e os elencos de 2027 partem do que a ESPN tinha em 2026. Um `fetchEspn` depois da virada
  de ano corrige.
- **API não oficial.** Sem contrato de formato. `fetchEspn` e `importEspn` falham alto (erro, não
  fallback silencioso) quando algo essencial muda de forma.

**Pares revisados à mão (8.2.28, report de tester: Ludogorets sem escudo).** A regra estrita de nomes pulou clubes cujo nome no TheSportsDB tem a cidade ("Ludogorets Razgrad"). `data_process/thesportsdb/badgeOverrides.json` lista os pares revisados e `bun scripts/fetchTsdbBadgeOverrides.ts` baixa os escudos, conferindo esporte, país e time reserva ou feminino: de 93 pares, 79 passaram e 14 caíram (hóquei, basquete, outro país). Depois, `applyTsdbBadges.ts` e `logoContrast.ts`. Cobertura: 1160 de 1273 clubes.

**Segunda rodada de pares à mão (10.6.2, report do usuário: Legia sem escudo).** Os 112 clubes ainda sem escudo foram buscados no TheSportsDB com o nome por extenso ("Legia Warsaw", "APOEL Nicosia", "Partizan Belgrade"), um por vez, e cada resposta revisada (esporte, país, clube): 89 pares novos em `badgeOverrides.json` (174 no total), todos baixados e conferidos numa folha de contato. Os times reservas russos (`of_ru_*_2`) usam o par do time principal: o mesmo escudo (o teste de escudos repetidos, `logos.test.ts`, aceita um time e a reserva dele). `anyCountry` no mesmo arquivo lista clubes que jogam na liga de outro país (Vaduz, de Liechtenstein, na liga suíça): sem a checagem de país. A busca da chave grátis devolve só o "melhor" time, e para Dinamo Minsk, Neftekhimik, Trento, Dewa United e Montana ele é de hóquei, basquete ou futebol americano: seguem sem escudo, com outros 18 (clubes pequenos que o TheSportsDB não tem, ou ambíguos: Dibba, Depor). Cobertura: **1250 de 1273** clubes. +2,8 MB (89 PNG de 200 px).

**Série D (12.60).** Os 96 clubes da Série D (`br_*`, `brazil_serie_d`) não tinham escudo. Busca no TheSportsDB pelo nome, sem o sufixo de estado e com a cidade ("Fluminense PI", "Sampaio Correa Saquarema"), cada candidato revisado (Brasil, futebol, a liga "Brazil Serie D" e a cidade), e os pares entraram em `badgeOverrides.json`: **91 escudos**, conferidos numa folha de contato. Sem escudo (o TheSportsDB não tem o clube ou só devolve um homônimo): America-RJ, Central (Caruaru), Capital (DF; a busca acha o Capital de Palmas, TO) e Portuguesa-RJ. O Porto-BA (Porto Sport Club, de Porto Seguro) ficou com o escudo da Wikipédia em português (12.63.1), centrado num PNG de 200 px em `logos/tsdb/br_porto_ba.png`. Cobertura: 1343 de 1369 clubes.
