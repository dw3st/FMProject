# Padrão visual do jogo (obrigatório em toda tela)

Aprovado em 2026-10-01 (mockup `.superpowers/brainstorm/3221-1790860915/content/newgame-rich.html`,
referência de título: `PreSeasonLoadingScreen` "Preparing your world"). Toda tela nova ou alterada
segue isto; uma tela fora do padrão é bug de UI. Fontes e regra de tipografia: `frontend.md` →
Tipografia.

## Tipografia

| Papel | Classe | Uso |
|---|---|---|
| Título de tela | `font-display font-black uppercase tracking-tight text-3xl md:text-4xl leading-none` | Um por tela, no topo, em **duas partes**: a primeira em `foreground`, a segunda (a palavra-chave) em `text-primary` ("SUAS **FINANÇAS**"). Telas de entrada mantêm o título de uma parte ("CRIE SEU TÉCNICO") |
| Título de seção/painel | `font-display font-black uppercase text-xl leading-none` | Blocos dentro da tela |
| Rótulo | `font-display font-bold uppercase tracking-[0.08em] text-[13px] text-muted-foreground` | Acima de campos, cabeçalhos de grupo, cabeçalho de tabela, legenda de um número |
| Texto | `font-sans text-sm` (padrão) | Conteúdo, linhas de tabela |
| Texto secundário | `text-sm text-muted-foreground` | Subtítulo de uma linha abaixo do título, metadados |
| Número de destaque | `font-display font-bold tabular-nums` | Placar, orçamento, nota grande |
| Número em linha | `tabular-nums` (no elemento ou num ancestral) | Dinheiro, notas, fôlego, contagens em listas e tabelas |

Nada de `font-mono` (salvo debug), nada de caixa-alta em texto corrido, nada de frases longas: um
subtítulo de uma linha no máximo. Todo texto em `uppercase` é rótulo (ou título) e vai em
`font-display`; nunca caixa-alta na fonte do corpo, nem `tracking` largo (`0.2em`) — o espaçamento
de rótulo é sempre `tracking-[0.08em]`. Texto grande (`text-2xl` ou mais: placar, número de
destaque) também é `font-display`. Nada de texto em gradiente nem com a cor do clube como fundo do
texto (`bg-clip-text`).

## Tamanho mínimo (legibilidade)

- Nenhum texto abaixo de **13px** nas telas do jogo, sem exceção: `text-xs` (12px) e `text-[Npx]`
  com N < 13 são proibidos fora das telas de debug. Só rótulos e cabeçalhos de tabela/abas usam
  `text-[13px]` (sempre `font-display` uppercase); texto corrido, linhas de tabela, botões, links e
  badges/pílulas (fôlego, moral, forma, status) usam no mínimo **14px** (`text-sm`).
- Barras de fôlego/força: altura mínima 6px, largura mínima 64px, sempre com o número ao lado.
- Badges de estado (moral, forma, trato): texto `text-sm`, padding `px-2 py-0.5`, sem caixa-alta minúscula.
- Alvos clicáveis: altura mínima 32px em tabelas, 40px em botões.

## Componentes (`src/GameInterface/ui/`)

- **Botão primário:** `bg-primary text-primary-foreground font-semibold rounded h-10 px-5`, hover só
  de cor. **Secundário:** texto `text-muted-foreground hover:text-foreground`, sem borda. **Perigo:**
  texto `text-destructive`. Nunca `glow-*`, gradiente, `scale`, sombra colorida.
- **Cartão de escolha:** `rounded-md border border-border bg-card p-3`; selecionado
  `border-primary ring-1 ring-primary`. Título do cartão no estilo de título de seção (menor:
  `text-base`), uma linha de descrição.
- **Chip (botão-opção) — o padrão único:** o visual dos chips de "Intensidade" do Treino (LEVE / NORMAL /
  PESADO). `ui/Chip.tsx` guarda as classes (`CHIP_STYLE`, `chipClass`): `font-display` bold uppercase
  `tracking-[0.08em]` `text-sm`, pílula `rounded-lg` `px-3 py-1.5` com borda sutil; desligado
  `border-border/60 bg-card/40 text-muted-foreground` (hover borda primária e texto claro); ligado
  `border-primary bg-primary/15 text-primary`.
  - Um grupo de opções exclusivas (intensidade, foco de estilo, eixos táticos, Mundo/Meu país,
    Meus/Todos, tipo de relato) é `<OptionChips options value onChange>` (`ui/OptionChips.tsx`);
    uma opção solta ou um filtro liga/desliga ("Só à venda", "Só livres", formação personalizada,
    "Editar formação", nacionalidade) é `<Chip selected>`; uma grade de formações também usa `Chip`.
  - Nunca recriar o chip à mão (botão com borda e estado selecionado em primário): a auditoria acusa
    (`chip`, regra dura). Rótulos em caixa normal ("Balanced") também não: o texto do chip é sempre
    caixa-alta condensada. A opção escolhida nunca vira um botão primário preenchido.
  - Barras de abas e interruptores de duas/três posições de uma barra (velocidade e mentalidade da
    partida, Titulares/Reservas) são `SegmentedTabs`, não chips; cartões de escolha com descrição
    (estilo tático, idioma) são cartões.
- **Campo de texto:** sublinhado (`border-b border-border focus:border-primary bg-transparent`) ou caixa
  `rounded border border-border h-10 px-3`; sempre com rótulo visível acima.
- **Tabela (ranking, classificação, listas de jogadores/clubes):** o visual da tabela de Ligas
  (`StandingsTable`) é o padrão. As classes ficam em `ui/leagueTableStyle.ts` (`TABLE_STYLE`,
  `TABLE_CELL`) e nunca são copiadas à mão: uma tabela nova importa de lá (ou usa as peças de
  `Components/StatsTable.tsx`, que já as aplicam a um `<table>`). O visual:
  - caixa `card-arcade rounded-md overflow-hidden` (fundo de cartão, borda fina);
  - cabeçalho com fundo `bg-secondary/30`, borda inferior e texto de rótulo (`font-display`
    bold uppercase `text-[13px]` `tracking-[0.08em]` muted), `px-4 py-3` nas pontas;
  - linhas separadas por `divide-y divide-border/50`, `py-2.5`, hover `bg-secondary/30`;
  - nome do clube/jogador `font-semibold text-foreground` no tamanho base (16px, nunca `text-sm`),
    escudo de 32px (`w-8 h-8`) ao lado;
  - posição `font-bold` muted e centralizada; números secundários centralizados e muted;
  - a coluna que importa (pontos, gols, nota, a coluna ordenada) em `font-black font-display
    text-primary`;
  - linha do clube do jogador / selecionada: `bg-primary/10` e nome em `text-primary`.
  As tabelas densas de elenco (`SquadRosterTable`, `DataTable` da Base/Equipe técnica) seguem o seu próprio
  formato compacto.
- **Painel:** sem caixa por padrão (só espaçamento e um título de seção); quando precisar de limite,
  `border border-border rounded-md` sem fundo forte e sem sombra.
- **Barras (força, fôlego):** trilho `bg-border h-1.5 rounded`, preenchimento `bg-primary`.
- **Abas de tela:** a barra de abas de Ligas é o padrão — `ui/SegmentedTabs.tsx`: abas em
  `font-display` bold uppercase `text-[13px]` dentro de um contêiner `rounded-lg border border-border
  bg-secondary/20 p-1`; a ativa vira um cartão (`bg-card text-foreground shadow-sm`). Um seletor
  secundário dentro de uma aba usa o mesmo componente com `compact`/`wrap`. As abas de texto com
  sublinhado (`ui/Tabs.tsx`) ficam só onde já existem (Elenco, Novo jogo, Equipe técnica). Um
  interruptor de duas opções dentro de um painel ou modal (Titulares/Reservas, Substituições/Formação,
  Todas/Não lidas) também é `SegmentedTabs` — com `fill` ocupa a largura toda e divide entre as abas;
  o rótulo da aba pode ter ícone. Nunca uma barra de abas feita à mão com a aba ativa em `bg-primary`.
- **Seletor de competição/liga:** sempre com rótulo acima no estilo rótulo (`SelectCombobox`
  com `label`, ex. "LIGA", "COMPETIÇÃO").
- **Título de tela:** um só, o nome da tela, sempre em duas partes curtas (2–3 palavras) com a
  segunda em `text-primary`: `<ScreenTitle accent={t("screenTitles.x.accent")}>{t("screenTitles.x.main")}</ScreenTitle>`
  (`ui/ScreenTitle.tsx`; num `<h1>` cru, `<TitleParts accent=…>` de `ui/TitleParts.tsx`). Os
  textos ficam em `screenTitles.<tela>.{main,accent}` (en e pt-BR), escolhidos para soar natural em
  cada língua: "SEU **PAINEL**" / "CLUB **DASHBOARD**", "EVOLUÇÃO DOS **JOGADORES**" / "PLAYER
  **DEVELOPMENT**", "MERCADO DE **TRANSFERÊNCIAS**" / "TRANSFER **MARKET**", "ELENCO **<clube>**".
  Nunca acrescentar o nome da aba ativa ao título. Telas de entrada (landing, login, start, novo
  jogo, carregamento) e avisos de tela cheia (demitido, idioma, tela pequena) ficam fora
  (`ENTRY_TITLE_FILES` no `ui-audit`). A regra `title-accent` do `bun run ui:audit` (dura) falha um
  `ScreenTitle` sem `accent` ou um `<h1>` de título de tela sem a parte em `primary`.

## Logo (FMPROJECT)

Sempre o `Wordmark`, em só dois tamanhos: **`lg`** nas telas de entrada (landing, start, login, novo
jogo, carregamento — centralizado, igual à landing) e **`sm`** em barras (moldura do jogo, topo da
landing, coluna lateral). Nenhum outro tamanho, nenhum logo desenhado à mão.

## Escudos, bandeiras, ícones

Escudo: 32px em listas, 64px em destaque de perfil, 36px na lista de saves. Bandeira: 20px.
Ícones só via `Icons.tsx`, 16px em barras e listas.

## Cores

Só os tokens do tema (`background`, `foreground`, `muted-foreground`, `border`, `card`, `primary`,
`destructive`, `chart-*`). Cor por posição: `getDetailedPositionColor`. Cor de clube só em escudo/
brasão gerado.

## Layout

Fundo `bg-background`. Telas de entrada (landing, login, start, novo jogo, carregamento) centralizadas
sobre o `PitchBackdrop`. Telas do jogo dentro da moldura (`Layout`), título de tela no topo à
esquerda. Espaço entre blocos `gap-6`/`mt-6`.

**Peça única (#57): nenhuma coluna lateral fixa.** O `Layout` é só a barra superior
(`TopNavigation`), o conteúdo da tela num `ScreenContainer` e a barra inferior (`StatusBar`) — a
mesma moldura, na mesma largura e posição, em toda tela do jogo. O que antes ficava nas colunas do
Painel virou cartão do próprio Painel (`DashboardScreen`):

- **Clube** (`ClubCard`, `Dashboard/HomeCards.tsx`; desde a 8.9.1, botões para Conquistas, Loja, Patrimônio e Apostas abaixo do técnico), primeira linha; opção A do mock (8.8.19, report do usuário): em
  cima três blocos (escudo 64px, clube e liga; rosto, técnico, título, selos e contrato; diretoria, torcida e meta) e
  embaixo uma faixa de números (`ClubStat`): orçamento, elenco, ranking, liga de amigos, reputação e conquistas.
- **Semana** (`WeekCard`, `Dashboard/WeekCalendar.tsx`), largura total: duas semanas, uma por linha (8.9.16), os 7 dias na horizontal
  (`lg:grid-cols-7`, 4/2 colunas abaixo), semana anterior/próxima/"esta semana", hoje destacado,
  jogos com resultado; um dia futuro sem jogo troca treino ⇄ descanso no clique (`toggleDayType`).
- Ordem do Painel: Clube; Próximo jogo | Liga; Semana; Atenção; Destaques | Caixa de entrada;
  Finanças da semana. Abaixo de `lg` os pares empilham.
- **Liga do Painel (`LeagueMiniTable`, 7.9.4):** a tabela inteira numa caixa de ~5 linhas com rolagem própria
  (`max-h-[262px]`), aberta com o clube do jogador no meio; o cabeçalho fica fora da rolagem.
- **Atenção com ação (7.9.3):** cada linha do cartão Atenção tem à direita um botão pequeno com borda (`h-8`) que leva
  direto à ação: Renovar (contrato; a ficha com `?action=renew` abre a renovação), Escalar (lesionado, suspenso, cansado →
  Formação), Mercado (janela fechando), Conversar (`?action=talk` abre a conversa), Responder, Reformar, Ver.
- **Caixa de entrada do Painel (resposta rápida, 7.8.24):** clicar numa mensagem do cartão abre o corpo dela ali mesmo
  (`InboxMessageBody`, o mesmo da tela Caixa de entrada, com os botões e links) e a marca como lida; a ordem das linhas
  fica parada enquanto uma está aberta; "Abrir na caixa de entrada" leva à tela.

**Barra superior e barra inferior (#65).** Mesma moldura do `ScreenContainer` (`px-6`, até
`SCREEN_MAX_WIDTH`, gutter da rolagem reservado), então o logo alinha com a borda esquerda dos cartões
e o Continuar com a borda direita.

- Abas (5.1, #120; ordem desde a 6.2.2): Painel, Elenco, Formação, **Clube** (instalações, `/club`), Desenvolvimento,
  Finanças, Equipe técnica, Ligas, Transferências, Olheiro, Estatísticas (as Seleções, 6.1, são uma aba da tela Ligas:
  não cabe uma 12ª aba). Com a aba a mais, a regra de encolher para só ícone continua
  valendo (`useCompactTabs`).
- `TopNavigation` (56px, `h-14`; o `main` do `Layout` usa `pt-14`): `Wordmark sm` e ~28px até a
  primeira aba; abas no centro (ícone 18px com a cor da seção, só tokens `primary`/`chart-*` — #133 —
  + rótulo `font-display font-bold uppercase text-sm`,
  `gap-3.5`, ativa sublinhada com `border-b-2 border-primary`, `whitespace-nowrap`). Quando o
  conjunto rotulado não cabe entre o logo e o bloco do dia, primeiro o espaçamento aperta (`gap-2`
  entre abas, `gap-0.5` ícone–rótulo) e só se nem assim couber as abas viram só ícone (rótulo em
  `sr-only` e no `title`) — medido em tempo real (`useCompactTabs` → `compactTabsFor`, sobre uma cópia
  invisível com rótulos, refeito em resize, fontes, visibilidade e volta do cache — #138, #139), nunca
  transbordam a moldura. Na moldura cheia (1440px) as abas em português têm rótulo, mesmo com o
  report e o botão de avançar (#154: com a aba Clube, "Transferências" virou "Mercado" em pt-BR para caber; o
  título da tela continua "MERCADO DE TRANSFERÊNCIAS").
  O botão de report (só testers) fica fora das abas, só a bandeirinha, no começo do bloco do dia
  (sem divisor próprio, #139).
- **Bloco do dia** (à direita, separado por divisor `border-l border-border pl-4`): data numa linha
  (`Icon calendar` + "Dom, 07/02/2027" via `Intl`, `text-sm font-semibold text-muted-foreground
  whitespace-nowrap`); botão com borda (`h-9 rounded-md border border-border bg-card`) com ícone +
  tipo do dia (treino/folga) que troca o dia no clique (`toggleDayType`), desabilitado no dia de jogo
  (mostra troféu + "Jogo", com o adversário no `title`/`aria-label`); botão só ícone (`w-9`, mesmo estilo) "Avançar até o próximo jogo", com
  `title`/`aria-label`, só quando o próximo jogo está a mais de 2 dias; Continuar (`h-9`, primário),
  sempre o último.
- `StatusBar` (48px): orçamento, mensagens e jogadores à esquerda; "N no jogo" fica dentro do botão Amigos desde a 8.8.15 (opção A do mock: "Amigos · 2 ● 14 no jogo"); o contador "N online" (#134: `usePresence` pinga `POST /api/presence/ping` a cada 60 s com a página visível; o servidor, `src/backend/presence.ts`, conta em memória os usuários distintos com ping nos últimos 2,5 min e só devolve o número) à esquerda; à direita a versão (`v3.x`, abre as
  Novidades), a pílula "Novo: vX" ao lado dela (sempre numa linha, `whitespace-nowrap`) e
  Configurações. A data fica só no bloco do dia.

**Largura das telas do jogo (#54): uma regra só.** Toda tela renderizada dentro do `Layout` (Painel,
Elenco/Base, Jogador, Clube, Formação, Desenvolvimento, Finanças, Transferências, Olheiro, Equipe técnica,
Ligas, Estatísticas, Caixa de entrada, Fim de temporada, "em breve") envolve o conteúdo em
`<ScreenContainer>` (`src/GameInterface/ui/ScreenContainer.tsx`): `px-6 py-5`, largura total do
espaço disponível até `max-w-[1440px]` (`SCREEN_MAX_WIDTH`), centralizada, blocos em coluna com
`gap-6`. `fill` faz a coluna ocupar a altura restante (tabela com rolagem interna, ex. Elenco).
Estados de carregando/erro da tela também usam o `ScreenContainer`.

- Nenhuma tela cria o próprio invólucro `max-w-* mx-auto` (o visual de "cartão central"); painéis
  lado a lado continuam com a própria grade dentro do container, e uma tabela ou bloco pode limitar a
  própria largura (alinhado à esquerda), nunca a tela inteira.
- Telas de entrada e as de tela cheia fora do `Layout` (prévia, partida, resultado, demitido) não
  entram na regra.
- O `ui:audit` confere: `screen-container` (dura) acusa uma tela que um `src/pages/<x>/entry.tsx`
  renderiza dentro do `<Layout>` sem `<ScreenContainer>` (no arquivo da tela ou em volta dela no
  entry); `screen-width` (leve) acusa um `max-w-(3xl…7xl|[Npx]) mx-auto` num arquivo de tela do jogo.

## Auditoria (`bun run ui:audit`)

`scripts/ui-audit.ts` varre `src/GameInterface` e `src/pages` (fora as telas de debug: `/test`,
`DebugPanel`, heatmap, painéis de energia/quickSim, simulação do `/lab`) e imprime um relatório por
arquivo. `bun run ui:audit --hard` mostra só as violações duras; `--json` sai em JSON.

- **Duras** (falham o comando e `src/GameInterface/ui/uiAudit.test.ts`, que roda com
  `bun test src/GameInterface`): texto abaixo de 13px (`small-text`), `font-mono` fora do debug, chip feito à mão (`chip`),
  tela do jogo sem `ScreenContainer` (`screen-container`, ver Layout), barra de abas feita à mão com `role="tablist"` (`tabs`, use `SegmentedTabs`),
  estilo de fonte inline (`style={{ fontSize | fontFamily | fontWeight | letterSpacing | lineHeight }}`
  ou atributo `fontSize` em SVG — `inline-font`).
- **Leves** (só relatório): 13px em texto que não é rótulo (`size-13`), `uppercase` sem
  `font-display` (`label-font`), texto grande sem `font-display` (`display-font`), número formatado
  sem `tabular-nums` (`tabular`), `<table>` sem `TABLE_STYLE`/`StatsTable`/`DataTable` (`table`),
  invólucro `max-w-* mx-auto` numa tela do jogo (`screen-width`), botão de ação desenhado como link colorido (`text-button`: `text-primary` + `bg-transparent`, use `<Button>`), botão só de ícone com ícone menor que 16px (`icon-size`), botão primário cru fora do padrão (`button`), título fora das
  classes de título (`heading`), glow/gradiente/scale (`decorative`), tamanho arbitrário fora de 13px.
- As telas de entrada (landing, login, start, novo jogo — passos do técnico e do clube —, carregamento)
  são auditadas como qualquer tela; só as de debug ficam de fora.
- Exceções justificadas ficam em `ALLOWLIST` no próprio script, com o motivo (hoje: os textos SVG do
  hexágono de nota e do mini-campo, em unidades do `viewBox`; o botão Continuar do bloco do dia
  da barra superior, com 36px de altura; a pílula "Novo: vX" e o selo de remover anexo do relatório).

Toda tela nova ou alterada deve sair com o relatório limpo (0 duras, 0 leves); quem precisar de uma
exceção a acrescenta à `ALLOWLIST` com o motivo, nunca desliga a regra.

## Nomes na caixa de entrada (8.4.4)

`PlayerNameText` (`Inbox/PlayerNameText.tsx`) troca o nome do jogador de uma linha por um link; a rota `GET /players/:id/where` diz onde ele joga na hora do clique. Quem não está em clube vira texto. Listas sem id (aposentados) ficam como texto.

## Sem resumo do dia (8.6.4)

Pedido do usuário: o `DaySummaryModal` saiu, solo e em grupo; o dia avança sem tela. Continuam as telas que pedem decisão: fim de temporada (`SeasonNoticeModal`) e demissão (`/fired`). O resultado de um jogo já jogado abre o relatório pelo cartão da semana (`/match-result?date=`); conquistas, propostas e coletivas ficam na caixa de entrada.

## Não lidas na caixa de entrada (8.7.11)

Report do usuário. Mensagem não lida (tela Caixa de entrada e cartão do Painel): fundo `bg-primary/[0.09]`, barra de 4px em `primary`, ponto e data em `primary`, título em negrito; a lida fica apagada (título e prévia em `muted-foreground`, ícone a 60%). O rosto e o nome do técnico no cartão do clube levam à ficha dele (`/stats?tab=managers&open=me`; a rota `/managers?me=1` traz o técnico mesmo fora da página).

## Aba Sua liga e abas espalhadas (8.9.14)

Report de tester. Num mundo com amigos (`save.mode === "multi"`) a barra de cima ganha a aba Sua liga (`/world`) no fim, depois de Estatísticas (8.9.16); o ícone que ficava no bloco do dia saiu. As abas ocupam a largura toda entre o logo e o bloco do dia (`justify-between`, o espaço mínimo entre elas continua o de antes), sem os vãos nas pontas.

## Ordenar tabelas (8.9.35)

Report de tester. `useTableSort` (`src/GameInterface/ui/tableSort.ts`, com teste): coluna = chave + valor; o primeiro clique ordena números do maior e texto de A a Z, o segundo inverte; vazios sempre no fim; ordem estável. `StatsHead sort={head(key)}`, `DataTableColumn.sortValue` e `SortButton` (`ui/SortButton.tsx`) desenham o cabeçalho clicável com a seta. Tabela nova de lista usa isso; tabelas de classificação por regra (grupos, tabela da liga) ficam na ordem delas.

## Celular deitado (9.8)

Pedido do usuário: um código só, com modo compacto. Variante `phone:` do Tailwind (`index.css`: `@custom-variant phone (@media (orientation: landscape) and (max-height: 520px))`). `ScreenSizeGate` aceita celular deitado a partir de 640 × 320 e, em pé, pede para girar (`unsupportedScreen.rotate*`). No `phone:`: barra de cima de 44px só com ícones (sem logo, data nem rótulo do dia), barra de baixo de 36px sem a rádio, `ScreenContainer` com `px-3 py-3 gap-3`, título `text-2xl` sem subtítulo, caixa de entrada em duas colunas. Partida ao vivo: placar e controles numa linha (rótulos curtos da mentalidade, `match.mentalityShort.*`, botões só com ícone), sem a linha do jogo/estádio, o HUD e a faixa de narração; escalação e resumo viram gavetas sobre o campo (`phoneDrawer`, botões `match.phone.*`), e a medida do campo ignora um painel absoluto. Testado com Chromium em emulação móvel (844 × 390 e 740 × 360).

## App instalável e tela cheia (10.6)

Item do "Em breve". O jogo é um app instalável (sem service worker: não é exigido para instalar e evita página velha em cache).

- **Manifesto:** `appManifest()` (`src/Domain/pwa/manifest.ts`, com teste), servido por rota em `/manifest.webmanifest` (`staticAssets.ts`, `application/manifest+json`, cache de 1 h): `display: fullscreen`, `orientation: landscape`, `start_url: /start`, ícones `brand/app-192.png`, `brand/favicon-512.png` e `brand/app-maskable-512.png` (`GAME_ART_FILES`).
- **Cabeçalho:** `installAppHead()` (`src/GameInterface/pwa/appInstall.ts`, chamado pelo `createPage`) injeta o link do manifesto, `theme-color` e as metas de app em toda página, menos dentro de um iframe (a partida no quadro). Nada disso vai nos HTML das páginas: o empacotador do Bun tentaria resolver o link.
- **Instalar:** `useAppInstall()` guarda o `beforeinstallprompt` do navegador; estado por `installState` (`installed`, `prompt`, `ios`, `none`). Bloco Aplicativo em Configurações (`pwa/AppInstallBlock.tsx`): botão Instalar o jogo só com o diálogo do navegador em mãos; no iPhone e no iPad, os passos do Safari; no resto, o caminho pelo menu do navegador.
- **Tela cheia no navegador:** `useFullscreen()` (`requestFullscreen` + `screen.orientation.lock("landscape")`, que só o Android aceita): chips em Configurações (somem com o app instalado), botão só no `phone:` na barra de baixo (`StatusBar`) e botão "Jogar em tela cheia" na tela que pede para girar (`ScreenSizeGate`). Onde o navegador não tem tela cheia (iPhone), nada aparece.
- i18n `settings.app.*`, `nav.fullscreen`, `nav.fullscreenExit`, `unsupportedScreen.fullscreen`.
- Limitações: com F11 no computador o bloco diz "instalado" (o navegador informa o mesmo modo de exibição); o diálogo de instalar e a tela cheia não foram testados num aparelho real (o navegador de teste recusa os dois sem gesto do usuário).

## Últimos jogos do clube sem a seleção (10.7)

Report de tester. `lastResults` (`Dashboard/dashboardData.ts`) ignora os jogos com `Fixture.nationalTeam` (a seleção que o técnico treina divide o calendário com o clube).

## Menu do jogador (11.2)

Report de tester, decisões do usuário. O padrão não muda: barra de cima com as abas soltas. O jogador monta o próprio menu em Configurações.

- **Modelo** (`Components/navMenu.ts`, puro, com teste): `NavMenu { position: "top" | "left"; items }`, cada item uma aba (`{ kind: "tab", id }`, id = o caminho da aba) ou um grupo (`{ kind: "group", id, name, tabs }`, um nível só). `normalizeMenu` aceita qualquer coisa: tira abas desconhecidas e repetidas, põe no fim as que faltam (uma aba nunca some do menu), tira grupo vazio, limpa o nome (20 letras) e deixa no máximo 8 grupos; lixo vira o padrão. Operações do editor: `moveNode`, `moveTabInGroup`, `moveTabIntoGroup`, `moveTabOutOfGroup`, `addGroup`, `renameGroup`, `removeGroup`, `resetMenu`, `setPosition`. Modelos prontos: `defaultMenu` e `groupedMenu` (os quatro grupos de `NAV_GROUPS`; grupo pronto sem nome usa `nav.group.<id>`).
- **Onde fica guardado:** `localStorage` `fm.nav.menu.v1`, por navegador. A escolha antiga (`fm.topnav.layout` = `groups`) vira `groupedMenu` na primeira leitura. Toda gravação dispara `fm:nav-layout` na janela; `useNavMenu` / `useNavEntries` (`Components/useNavEntries.tsx`) seguem ao vivo. `visibleMenu` esconde "Sua liga" fora de um mundo com amigos (ela continua guardada no lugar dela).
- **Barra de cima** (`TopNavigation`): sem grupo, a fileira de abas de sempre; com grupo, `GroupedTabs` (até 6 entradas, centralizadas; acima, espalhadas como as abas). A medida de `useCompactTabs` conta as entradas do menu.
- **Coluna da esquerda** (`SideNavigation`, 208px, entre as duas barras): ícone e nome sempre; grupo = seção que abre e fecha (`fm.nav.side.closed`); aba ativa com borda esquerda `border-primary` e `text-foreground`. Só com a moldura cheia (`chrome: "full"`): prévia, partida e resultado não têm coluna. Nunca no celular deitado (`phone:hidden`): lá a barra de cima mostra as abas, qualquer que seja a escolha. O `Layout` dá `pl-52 phone:pl-0` ao `main`; a barra de cima (sem as abas, com o bloco do dia) e a de baixo continuam na largura toda.
- **Editor** (`Components/NavMenuEditor.tsx`, bloco "Menu" de Configurações): posição em `OptionChips`, modelos Padrão e Em grupos, a lista do menu com arrastar e soltar (soltar numa linha = antes dela; soltar uma aba num grupo = dentro dele) e botões em cada linha para o teclado (subir, descer, mover para o grupo, tirar do grupo, excluir grupo), nome do grupo num campo, Novo grupo (até 8) e Restaurar padrão. Cada mudança grava na hora. Um grupo vazio só dura enquanto o editor está aberto.

## Configurações em seções (11.2)

Pedido do usuário (rolagem demais numa coluna estreita). `SettingsOverlay` (`SettingsScreen.tsx`) é uma janela larga (`max-w-5xl`): título "Configurações" e fechar em cima, a lista de seções à esquerda (ícone e nome, a ativa com `bg-card` e `border-l-2 border-primary`), a seção escolhida à direita e Salvar numa barra de rodapé (os controles valem na hora; Salvar só fecha). Abaixo de `lg` e no `phone:` a lista vira um `SegmentedTabs` (`wrap`) em cima. Seções: Geral (idioma, aplicativo e tela cheia, aviso de vez, menu principal e sair), Partida (câmera, replay do gol, partida dentro do jogo), Visual (visual novo, qualidade gráfica, jogadores), Som (som da partida e volume, som de pronto, som do chat) e Menu (`NavMenuEditor`: posição, modelos e botões numa coluna de 1/3, a lista de arrastar em 2/3 com rolagem própria). Dentro de uma seção os blocos (rótulo, chips, uma linha de descrição) ficam numa grade de duas colunas (`lg:grid-cols-2 gap-x-8 gap-y-6`). A última seção aberta fica na aba do navegador (`sessionStorage` `fm.settings.section`). Bloco novo entra na seção dele, nunca numa lista solta.

## Selos nas abas do menu (12.7)

Report do usuário. Cada aba pode levar um número no canto do ícone (`NavBadge`, `useNavEntries.tsx`; vermelho, `text-sm`), na barra de cima, nos grupos (a soma das abas, também no cabeçalho fechado da coluna da esquerda) e na coluna da esquerda. Regra pura em `src/Domain/navBadges/navBadges.ts` (`NAV_BADGES`, com teste), dados pela rota `GET /api/saves/:id/nav-badges` (`navBadgeRoutes.ts`; vazia sem clube). Problemas ficam até serem resolvidos: Elenco (lesionado, suspenso, contrato terminando, conversa pedida, promessa vencendo), Formação (titular que não pode jogar, não inscrito no jogo de hoje ou vaga vazia), Clube (item das instalações abaixo de 50% ou interditado), Finanças (saldo negativo, proposta de patrocínio esperando), Equipe técnica (contrato a até 60 dias do fim, função principal vaga), Mercado (janela fechando em até 7 dias). Novidades somem ao abrir a aba (ids guardados no navegador, `fm.nav.seen.<save>`, `navBadgesClient.ts`): propostas pelos seus jogadores (Mercado), joias e alertas da lista de observação da última semana e jovens sem clube (Olheiro). Recarrega a cada dia, a cada troca de tela e a cada minuto com a aba visível.

Motivo de cada número (12.7.1, report do usuário: entrou no Elenco e não achou o que era): `TabBadge.why` lista os problemas por tipo com os nomes (jogadores, itens, funções), e as novidades contam pelo prefixo do id (`badgeReasons`). A dica da aba (`title`) mostra uma linha por motivo, como "1 lesionado: B. Muniz" (`nav.badge.*`).

Tudo some ao abrir a aba (12.7.2, report do usuário: o "1" do lesionado ficaria lá dois meses). Cada problema e cada novidade é um item com id estável (`BadgeItem`: o lesionado leva a data de volta, o contrato a data do fim, a janela o último dia); abrir a aba marca todos como vistos (`fm.nav.seen.<save>`), e o número só volta com algo novo. O cliente esquece os ids que deixaram de aparecer (`badgeIds`), então um problema resolvido que volta acende de novo.

## Faixa do Elenco (12.12)

Report de tester. `SquadAttentionStrip` explica o número da aba Elenco (`badgeGroups`, `src/Domain/navBadges/navBadges.ts`, mesmo vistos), com o nome de cada jogador como link.

## Dicas ao parar o mouse (12.52)

Pedido do usuário. `HintLayer` (`ui/HintLayer.tsx`, montado uma vez pelo `createPage`): todo `title` (ou `data-hint`) vira um balão do jogo depois de `HINT_DELAY_MS` (450 ms) parado, acima do elemento (abaixo quando está colado na barra de cima, `hintPosition`); o `title` é guardado enquanto o mouse está em cima, para o balão do navegador não aparecer junto. Textos em `hints.*` (en, pt-BR): uma frase curta, sem jargão. Coberto: o selo de OVR (`AvgBadge`), as colunas da Base e do Olheiro. Coluna ou número novo que não se explica sozinho leva um `title`. Desde a 12.53 também a ficha do jogador (OVR, valor, salário, fim do contrato, fôlego), o entrosamento da Formação, o nível dos itens do Clube e o demonstrativo das Finanças (% da receita, resultado operacional, resultado, saldo final).
