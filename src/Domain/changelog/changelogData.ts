/**
 * In-game changelog ("Novidades" / "What's new") data.
 *
 * Newest entry first. `CURRENT_VERSION` is always the first entry's version and drives:
 *  - the version label/button on the start screen (`StartScreen.tsx`)
 *  - the "new version" notice pill (`useChangelogNotice.ts`)
 *  - `package.json`'s `version` field, which must be kept in sync by hand on release.
 *
 * Keep wording minimal and player-facing — no technical or implementation detail.
 * See .claude/rules/changelog.md for the versioning rule and update process.
 */

import type { ChangelogTab } from "@/Domain/changelog/changelogTabs";

export interface ChangelogText {
  pt: string;
  en: string;
  /** Where in the game it is found; shown in brackets before the text. Every new item has one. */
  tab?: ChangelogTab;
}

export interface ChangelogEntry {
  version: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** Release time, HH:MM (Brasília), shown after the date; absent on old entries. */
  time?: string;
  items: ChangelogText[];
  fixes?: ChangelogText[];
}

export const changelog: ChangelogEntry[] = [
  {
    version: "12.63.3",
    date: "2026-12-14",
    time: "15:30",
    items: [],
    fixes: [
      { tab: "finances", pt: "O campeão estadual recebe o prêmio do estado: €806 mil no Paulista, €323 mil no Carioca, €129 mil no Paranaense, de €32 mil a €242 mil nos outros.", en: "State champions get their state's prize: €806K in São Paulo, €323K in Rio, €129K in Paraná, €32K to €242K elsewhere." },
    ],
  },
  {
    version: "12.63.2",
    date: "2026-12-14",
    time: "14:00",
    items: [],
    fixes: [
      { tab: "leagues", pt: "Os jogos do estadual também são remarcados quando ficam colados num jogo da Libertadores ou da Sul-Americana: nada de três jogos em três dias.", en: "State championship games are now moved too when they sit next to a Libertadores or Sudamericana game: no more three games in three days." },
    ],
  },
  {
    version: "12.63.1",
    date: "2026-12-13",
    time: "01:40",
    items: [],
    fixes: [
      { tab: "leagues", pt: "O Porto-BA ganhou o escudo.", en: "Porto-BA now has its crest." },
    ],
  },
  {
    version: "12.63",
    date: "2026-12-12",
    time: "20:13",
    items: [
      { tab: "leagues", pt: "Campeonatos estaduais: 27 estaduais de janeiro a março, nos fins de semana, com os clubes das quatro séries e os clubes menores de cada estado. Primeira fase em tabela ou em dois grupos, depois semifinal e final em ida e volta.", en: "State championships: 27 of them from January to March, on weekends, with the clubs of the four séries and the smaller clubs of each state. A first phase in one table or two groups, then two-legged semi-finals and final." },
      { tab: "leagues", pt: "Nova aba Estadual em Ligas, nas ligas do Brasil: escolha o estado e veja a tabela, os grupos, as semifinais e a final.", en: "New Estadual tab in Leagues, for the Brazilian leagues: pick a state and see the table, the groups, the semi-finals and the final." },
      { tab: "leagues", pt: "Abaixo da Série D, 120 clubes dos estaduais: todo ano 32 caem da Série D e 32 sobem, os melhores de cada estadual.", en: "Below Série D, 120 clubs from the state championships: every year 32 go down from Série D and 32 come up, the best of each state championship." },
      { tab: "club", pt: "Ganhar o estadual vale título, prêmio em dinheiro e agrada a diretoria e a torcida.", en: "Winning the state championship counts as a title, pays prize money and pleases the board and the fans." },
    ],
  },
  {
    version: "12.62.3",
    date: "2026-12-12",
    items: [],
    fixes: [
      { tab: "finances", pt: "Prêmios das competições com valores reais: a Copa do Brasil paga o que a CBF paga (R$ 77 milhões ao campeão), Champions e Liga Europa seguem a tabela atual da UEFA, a Sul-Americana a da Conmebol, e as copas da Inglaterra, Espanha e Alemanha ficaram mais perto do que pagam de verdade.", en: "Competition prize money now follows real figures: the Copa do Brasil pays what the CBF pays, the Champions League and Europa League follow UEFA's current table, the Sudamericana CONMEBOL's, and the English, Spanish and German cups are closer to what they really pay." },
    ],
  },
  {
    version: "12.62.2",
    date: "2026-12-12",
    items: [],
    fixes: [
      { tab: "leagues", pt: "Um jogo de liga remarcado não cai mais na véspera de um jogo do Intercontinental que o clube ainda vai disputar.", en: "A rescheduled league game no longer lands the day before an Intercontinental Cup game the club still has to play." },
      { tab: "match", pt: "Disputa de pênaltis mais calma: mais tempo entre as cobranças, e o placar final (com o resultado dos pênaltis em destaque) fica mais tempo na tela, em qualquer velocidade.", en: "Calmer penalty shootouts: more time between kicks, and the final score (with the shootout result shown large) stays longer on screen, at any speed." },
    ],
  },
  {
    version: "12.62.1",
    date: "2026-12-11",
    items: [],
    fixes: [
      { tab: "squad", pt: "Renovação: quem estourou na temporada pede no máximo 50% a mais que o salário atual (antes, o dobro), e estar só na seleção da temporada não conta mais como estouro.", en: "Renewals: a player who broke out this season asks at most 50% over his current wage (it was double), and being only in the team of the season no longer counts as a breakout." },
    ],
  },
  {
    version: "12.62",
    date: "2026-12-11",
    time: "12:50",
    items: [
      { tab: "leagues", pt: "Calendário da CBF nas quatro séries: a Série A vai de 27 de janeiro a 1º de dezembro, só com jogos no meio da semana até março; a B, de março a novembro; a C e a D começam em abril.", en: "The CBF calendar in the four séries: Série A runs from 27 January to 1 December, with midweek games only until March; Série B from March to November; Séries C and D start in April." },
      { tab: "leagues", pt: "Copa do Brasil com 128 clubes: quatro fases em jogo único, depois ida e volta da quinta fase até a semifinal e final em campo neutro em 5 de dezembro. A aba Copa mostra as fases e os confrontos de ida e volta.", en: "Copa do Brasil with 128 clubs: four single-game rounds, then two legs from the round of 32 to the semi-finals and a final at a neutral venue on 5 December. The Cup tab shows the rounds and the two-legged ties." },
      { tab: "leagues", pt: "Supercopa do Brasil em 24 de janeiro: o campeão da Série A contra o campeão da Copa do Brasil, em jogo único.", en: "Supercopa do Brasil on 24 January: the Série A champion against the Copa do Brasil champion, in a single game." },
      { tab: "market", pt: "Janelas de transferência fixas no Brasil: de 4 de janeiro a 2 de março e de 19 de julho a 10 de setembro.", en: "Fixed transfer windows in Brazil: from 4 January to 2 March and from 19 July to 10 September." },
      { tab: "general", pt: "Carreiras nas ligas que seguem o ano começam em 6 de janeiro.", en: "Careers in leagues that follow the calendar year start on 6 January." },
    ],
  },
  {
    version: "12.61",
    date: "2026-12-11",
    time: "01:13",
    items: [
      { tab: "formation", pt: "A escalação salva D agora aparece nos atalhos da partida. E e F podem ser liberadas com pontos de conquista (300 e 600).", en: "Saved line-up D now shows among the match shortcuts. E and F can be unlocked with achievement points (300 and 600)." },
      { tab: "formation", pt: "Tela de Formação mais enxuta: estilos de jogo numa tabela, cada jogada ensaiada e cada escalação salva numa linha, e as táticas da conta recolhidas.", en: "Leaner Formation screen: playing styles in a table, each rehearsed routine and each saved line-up on one row, and the account tactics folded away." },
      { tab: "formation", pt: "Ao lado do campo, a aba Instruções mostra as instruções do jogador clicado, sem precisar rolar a tela.", en: "Next to the pitch, the Instructions tab shows the clicked player's instructions, with no scrolling." },
      { tab: "finances", pt: "Clubes que cedem jogadores para Copa do Mundo, Eurocopa e Copa América recebem uma compensação por jogador e por dia de convocação, paga quando eles voltam.", en: "Clubs that release players to the World Cup, the Euro and the Copa América get paid per player and per day of the call-up, when the players come back." },
    ],
    fixes: [
      { tab: "club", pt: "O público dos clubes promovidos crescia demais: um clube que subiu de divisão enchia qualquer estádio. Agora o crescimento tem teto.", en: "Crowds of promoted clubs grew too much: a club that went up filled any stadium. The growth now has a ceiling." },
    ],
  },
  {
    version: "12.60.2",
    date: "2026-12-10",
    time: "11:45",
    items: [],
    fixes: [
      { tab: "market", pt: "Na virada da temporada, os clubes da IA contratavam jogadores livres muito fracos (até goleiros sem nenhum atributo) para completar o elenco. Agora só contratam um livre que seja pelo menos tão bom quanto um jovem da casa; senão sobem um jovem.", en: "At the season turn, AI clubs signed very weak free agents (even keepers with no attributes left) to fill their squad. They now only sign a free agent at least as good as a youngster of their own; otherwise they bring up a youngster." },
    ],
  },
  {
    version: "12.60.1",
    date: "2026-12-10",
    time: "11:32",
    items: [],
    fixes: [
      { tab: "formation", pt: "Formação livre: dois zagueiros (ou dois volantes, meias ou atacantes) com a faixa do meio vazia ficavam muito separados e abriam um buraco no meio. Agora fecham como nas formações prontas.", en: "Free formation: two centre-backs (or two holding midfielders, midfielders or strikers) with the middle band empty stood far apart and left a hole in the middle. They now close in as in the ready-made formations." },
    ],
  },
  {
    version: "12.60",
    date: "2026-12-10",
    time: "04:25",
    items: [
      { tab: "leagues", pt: "Série D do Brasileirão: 96 clubes em 16 grupos regionais e mata-mata em ida e volta; os 4 semifinalistas sobem.", en: "Brazilian Série D: 96 clubs in 16 regional groups and a two-legged knockout; the 4 semifinalists go up." },
      { tab: "leagues", pt: "Em carreiras já em andamento, a Série D aparece na próxima virada do Brasil.", en: "In running careers, the Série D appears at Brazil's next season change." },
    ],
  },
  {
    version: "12.59",
    date: "2026-12-09",
    time: "18:55",
    items: [
      { tab: "general", pt: "Botões de voltar e avançar na barra de cima, ao lado do logo: andam pelas telas que você abriu.", en: "Back and forward buttons in the top bar, next to the logo: they move through the screens you opened." },
      { tab: "manager", pt: "A fama do técnico agora conta os títulos e os prêmios da carreira, não só os bens. Um técnico campeão e eleito o melhor do mundo é famoso mesmo sem comprar nada.", en: "The manager's fame now counts the titles and awards of his career, not only his belongings. A manager who wins titles and the world award is famous even without buying anything." },
    ],
  },
  {
    version: "12.58.1",
    date: "2026-12-09",
    time: "17:55",
    items: [],
    fixes: [
      { tab: "development", pt: "Na véspera de um jogo do time principal, os jogadores do elenco não jogam mais pelo sub-21 nem pelo sub-19 (a não ser que você os convoque). O treinador da base também não os chama nesse dia.", en: "The day before a first-team match, squad players no longer play for the under-21s or under-19s (unless you call them up). The youth coach does not call them that day either." },
      { tab: "match", pt: "Na partida contra outro técnico, o pênalti dele não é mais batido pela IA quando a conexão cai por um instante: o jogo espera ele voltar.", en: "In a match against another manager, his penalty is no longer taken by the AI when his connection drops for a moment: the match waits for him to come back." },
    ],
  },
  {
    version: "12.58",
    date: "2026-12-08",
    time: "00:35",
    items: [
      { tab: "match", pt: "Melhor em campo: toda partida tem o melhor jogador, marcado com uma estrela no resultado. A ficha do jogador mostra quantas vezes ele foi o melhor em campo na temporada.", en: "Player of the match: every match has its best player, marked with a star on the result. The player profile shows how many times he was the player of the match this season." },
    ],
    fixes: [
      { tab: "match", pt: "Goleiro que defende um pênalti agora ganha nota por isso, e mais ainda quando a defesa decide o jogo.", en: "A keeper who saves a penalty now gets a better rating for it, more when the save decides the match." },
      { tab: "squad", pt: "Um jovem que já joga como titular não pede mais uma chance no time.", en: "A youngster who already starts no longer asks for a chance in the team." },
      { tab: "manager", pt: "A carreira na página do técnico ocupa a largura toda.", en: "The career on the manager page takes the full width." },
      { tab: "general", pt: "O convite de uma seleção não mostra mais o estado do convite anterior na caixa de entrada.", en: "A national team offer no longer shows the state of the previous offer in the inbox." },
    ],
  },
  {
    version: "12.57",
    date: "2026-12-07",
    time: "15:30",
    items: [
      { tab: "squad", pt: "Elenco: pare o mouse no nome de um jogador para ver os atributos dele. Fixe um jogador no alfinete da linha e pare o mouse em outro da mesma linha para comparar os dois lado a lado, com a diferença de cada atributo.", en: "Squad: rest the pointer on a player's name to see his attributes. Pin a player with the row's pin and rest the pointer on another of the same line to compare the two side by side, with the difference on each attribute." },
    ],
  },
  {
    version: "12.56.1",
    date: "2026-12-07",
    time: "14:40",
    items: [],
    fixes: [
      { tab: "match", pt: "Jogo ao vivo contra outro técnico: a partida travava no segundo tempo quando o assistente ia sugerir uma troca, e recarregar a página tirava você da partida. Agora as dicas funcionam e a partida segue normal.", en: "Live match against another manager: the match froze in the second half when the assistant was about to suggest a change, and reloading the page took you out of the match. The tips now work and the match carries on." },
    ],
  },
  {
    version: "12.56",
    date: "2026-12-04",
    time: "19:07",
    items: [
      { tab: "squad", pt: "Ficha do jogador nova: os números principais no topo, abas (Visão geral, Contrato, Desenvolvimento, Histórico) e os atributos em três colunas, com os que mais pesam na posição em destaque.", en: "New player profile: the key numbers at the top, tabs (Overview, Contract, Development, History) and the attributes in three columns, with the ones that matter most for the position highlighted." },
      { tab: "squad", pt: "Funções do jogador com estrelas, comparando com os titulares do seu time, e a temporada (jogos, gols, nota e os últimos 5 jogos) logo abaixo dos atributos.", en: "Player roles with stars, compared with your own starters, and the season (games, goals, rating and the last 5 games) right below the attributes." },
    ],
  },
  {
    version: "12.55.1",
    date: "2026-12-03",
    time: "21:00",
    items: [],
    fixes: [
      { tab: "squad", pt: "Peneira de jovens: marcar uma peneira com a tela aberta desde antes do avanço do dia dava \"Peneira inválida\". Agora a data conta a partir de hoje.", en: "Youth trials: booking a trial with the screen open since before the day advanced said \"Invalid trial\". The date now counts from today." },
    ],
  },
  {
    version: "12.55",
    date: "2026-12-03",
    time: "20:30",
    items: [
      { tab: "club", pt: "Sócios: o clube tem sócios que pagam a mensalidade todo mês e entram nos jogos em casa com desconto no ingresso (25, 50 ou 75%). Você escolhe a mensalidade e o desconto na aba Estádio do Clube, e pode fazer uma campanha de sócios por temporada.", en: "Club members: the club has members who pay a monthly fee and get a ticket discount at home games (25, 50 or 75%). Set the fee and the discount in the Club's Stadium tab, and run one members campaign a season." },
      { tab: "finances", pt: "As mensalidades dos sócios entram no caixa todo dia 1 e aparecem no extrato.", en: "Members' fees come in on the 1st of every month and show in the statement." },
      { tab: "stats", pt: "Estatísticas → Sócios: o ranking dos clubes por número de sócios, na liga, no país e no mundo.", en: "Stats → Members: clubs ranked by members, in the league, the country and the world." },
    ],
  },
  {
    version: "12.54.2",
    date: "2026-12-03",
    time: "20:00",
    items: [],
    fixes: [
      { tab: "manager", pt: "Lendas do clube e Aposentados têm filtro de posição.", en: "Club legends and Retired players have a position filter." },
      { tab: "match", pt: "Nos lances principais, o gol de contra-ataque aparece desde o roubo de bola.", en: "In the main highlights, a counter-attack goal is shown from the moment the ball is won." },
    ],
  },
  {
    version: "12.54.1",
    date: "2026-12-03",
    time: "19:30",
    items: [],
    fixes: [
      { tab: "market", pt: "O teto da folha não impede mais contratações, livres e pré-contratos: a janela avisa quando a folha passa do limite, e cada contratação acima de 85% da receita tira 2 pontos da diretoria.", en: "The wage bill ceiling no longer blocks signings, free agents and pre-contracts: the window warns when the bill goes past the limit, and each signing past 85% of the revenue costs 2 points of board confidence." },
    ],
  },
  {
    version: "12.54",
    date: "2026-12-03",
    time: "13:00",
    items: [
      { tab: "finances", pt: "A cota de TV agora acompanha a campanha: a cada temporada, o dinheiro de TV do clube anda em direção ao da posição em que ele terminou na liga. Quem sobe e se mantém na Série A passa a ganhar como os clubes de lá em duas ou três temporadas.", en: "TV money now follows the campaign: each season, a club's TV money moves toward that of the place it finished in its league. A club that goes up and stays up earns like the established clubs within two or three seasons." },
      { tab: "finances", pt: "Quem sobe de divisão recebe no mínimo 80% da menor cota de TV dos clubes que já estavam na liga.", en: "A promoted club gets at least 80% of the lowest TV money of the clubs already in its new league." },
    ],
    fixes: [
      { tab: "squad", pt: "O teto da folha salarial não impede mais a renovação dos seus jogadores: ele continua valendo para contratações, jogadores livres e pré-contratos.", en: "The wage bill ceiling no longer stops you from renewing your own players: it still applies to signings, free agents and pre-contracts." },
    ],
  },
  {
    version: "12.53.3",
    date: "2026-12-03",
    time: "12:00",
    items: [],
    fixes: [
      { tab: "general", pt: "Se uma tela der erro, ela mostra o aviso com um botão para recarregar, em vez de ficar toda preta, e o erro chega até nós para ser corrigido.", en: "If a screen hits an error, it shows a notice with a reload button instead of going all black, and the error reaches us so it can be fixed." },
    ],
  },
  {
    version: "12.53.2",
    date: "2026-12-02",
    time: "17:00",
    items: [],
    fixes: [
      { tab: "staff", pt: "Na Equipe técnica, uma função com 3 ou mais profissionais (como o auxiliar com as vagas extras da diretoria) ocupa a linha toda: os cartões não ficam mais espremidos um em cima do outro.", en: "On the Coaching staff screen, a role with 3 or more professionals (like the assistant with the board's extra places) takes the whole row: the cards no longer squeeze on top of each other." },
    ],
  },
  {
    version: "12.53.1",
    date: "2026-12-02",
    time: "12:45",
    items: [],
    fixes: [
      { tab: "formation", pt: "Um jogador contratado ou emprestado no meio do dia já entra inscrito: aparece no banco das substituições e fica na escalação salva na Formação (antes só no dia seguinte, e o Salvar parecia não gravar).", en: "A player signed or loaned in during the day is registered at once: he shows on the substitutes' bench and stays in the saved Formation line-up (before, only the next day, and Save looked like it did nothing)." },
    ],
  },
  {
    version: "12.53",
    date: "2026-12-02",
    time: "02:00",
    items: [
      { tab: "general", pt: "Dicas ao parar o mouse também na ficha do jogador (nível, valor, salário, contrato, fôlego), no entrosamento da Formação, no nível das instalações do Clube e no demonstrativo das Finanças.", en: "Mouse-over tips also on the player page (level, value, wage, contract, fitness), on the Formation familiarity, on the Club facility levels and on the Finances statement." },
    ],
  },
  {
    version: "12.52",
    date: "2026-12-02",
    time: "01:00",
    items: [
      { tab: "general", pt: "Pare o mouse em cima de uma coluna ou de um número para ver o que ele quer dizer. Começa pelo Elenco, pela Base e pelo Olheiro.", en: "Rest the mouse on a column or a number to see what it means. It starts with the Squad, the Academy and the Scout." },
      { tab: "squad", pt: "A tabela da Base mostra também o OVR de cada jovem.", en: "The Academy table also shows each youngster's OVR." },
    ],
  },
  {
    version: "12.51",
    date: "2026-12-02",
    time: "00:45",
    items: [
      { tab: "match", pt: "Bonecos da partida com movimentos novos: protegem a bola do marcador e giram, saltam na disputa pelo alto, o zagueiro corta de cabeça, o defensor estica a perna para bloquear o chute e quem perde uma chance clara leva as mãos à cabeça. No gol, aviãozinho, peixinho e abraço dos companheiros.", en: "Match figures with new moves: they shield the ball from the marker and turn, jump for the high ball, a defender clears with his head, a defender stretches a leg to block the shot and a player who misses a clear chance puts his hands on his head. After a goal, the airplane, the dive on the chest and the team hug." },
    ],
  },
  {
    version: "12.50",
    date: "2026-12-01",
    time: "23:55",
    items: [
      { tab: "market", pt: "Jogadores livres: só cerca de metade tem outros clubes interessados na semana. Os outros assinam pelo salário que pedem. No olheiro, o selo Em disputa e o filtro Livres em disputa mostram quem está sendo disputado.", en: "Free agents: only about half have other clubs after them in a week. The rest sign for the wage they ask. In the scout, the Wanted label and the Wanted free agents filter show who is in demand." },
      { tab: "stats", pt: "Lendas do clube: dá para trazer qualquer lenda que ainda não voltou, não só as da lista da temporada (continua uma por temporada). Novo filtro por ano de aposentadoria.", en: "Club legends: any legend not yet back can be brought in, not only the season's list (still one per season). New filter by year retired." },
    ],
  },
  {
    version: "12.49",
    date: "2026-12-01",
    time: "23:50",
    items: [
      { tab: "club", pt: "Obras pedem peças de verdade: ampliar 2.000 lugares pede 2.000 cadeiras, trocar o conforto pede uma cadeira por lugar do estádio, um gramado pede as placas de grama do campo inteiro, e o mesmo com refletores, aparelhos da academia, kits médicos e móveis. Concreto e aço completam o resto da obra.", en: "Works ask real parts: adding 2,000 seats asks 2,000 seats, new comfort asks one seat per stadium seat, a pitch asks the turf panels of the whole pitch, and the same for floodlights, gym machines, medical kits and furniture. Concrete and steel make up the rest of the works." },
      { tab: "club", pt: "Material novo na loja: plástico, com o mesmo preço para todos os clubes. Cada cadeira leva um, e a bancada faz cerca de 200 por dia. Pedidos da oficina vão até 20.000 unidades.", en: "New material in the shop: plastic, at the same price for every club. Each seat takes one, and a bench makes about 200 a day. Workshop orders go up to 20,000 units." },
    ],
  },
  {
    version: "12.48",
    date: "2026-12-01",
    time: "23:25",
    items: [
      { tab: "squad", pt: "Jovem que chega ao limite de idade da base não some mais: aparece uma janela para promover, promover e pôr à venda, promover e pôr para empréstimo, ou dispensar. Você tem 30 dias para decidir; sem decisão, ele sai livre.", en: "A youngster who reaches the academy age limit no longer just disappears: a window lets you promote him, promote and list him for sale or loan, or release him. You have 30 days to decide; undecided, he leaves free." },
      { tab: "club", pt: "Oficina: botão Máx no pedido novo, com a maior quantidade que o estoque de materiais permite.", en: "Workshop: a Max button on a new order, with the largest quantity your material stock allows." },
    ],
    fixes: [
      { tab: "squad", pt: "A resposta a um pedido de naturalização não passa mais para o pedido do jogador seguinte na caixa de entrada.", en: "Answering a naturalization request no longer carries over to the next player's request in the inbox." },
      { tab: "squad", pt: "A mensagem da peneira conta as possíveis joias que você vê na lista, não as de verdade.", en: "The trial message counts the possible gems you see in the list, not the real ones." },
    ],
  },
  {
    version: "12.47.3",
    date: "2026-11-30",
    time: "16:00",
    items: [],
    fixes: [
      { tab: "match", pt: "No modo Só os lances, a partida não para mais esperando o próximo lance: o relógio segue e o jogo anda normalmente até ele. Ao pular um trecho, aparece no campo \"Sem lances do 40' ao 76'\".", en: "In highlights-only mode the match no longer stops while it waits for the next highlight: the clock keeps running until it comes. When a stretch is skipped, the pitch shows \"No highlights from 40' to 76'\"." },
    ],
  },
  {
    version: "12.47.2",
    date: "2026-11-30",
    time: "14:20",
    items: [],
    fixes: [
      { tab: "squad", pt: "Devolver um jogador emprestado com a janela de transferências fechada agora mostra um aviso com a data em que ela abre. Se a devolução falhar, o motivo aparece na janela.", en: "Sending back a loaned player with the transfer window closed now shows a notice with the date it opens. If the return fails, the reason shows in the dialog." },
    ],
  },
  {
    version: "12.47.1",
    date: "2026-11-26",
    time: "18:50",
    items: [],
    fixes: [
      { tab: "staff", pt: "Trocar um profissional (contratar e dispensar outro da mesma função) volta a funcionar quando o clube está acima do limite da função.", en: "Swapping a staff member (hiring one and dismissing another of the same role) works again when the club is above the role's limit." },
      { tab: "squad", pt: "Na ficha do jogador, os atributos mostram o nome inteiro (Finalização, Força, Cabeceio) com a barra menor.", en: "On the player screen, attributes show their full name (Finishing, Strength, Heading) with a shorter bar." },
    ],
  },
  {
    version: "12.47",
    date: "2026-11-26",
    time: "18:25",
    items: [
      { tab: "match", pt: "Os clubes do computador às vezes mudam o plano contra o seu time: outra formação ou outro estilo, mais nos clubes grandes. A leitura do seu analista deixa de acertar sempre.", en: "Computer clubs sometimes change their plan against your team: another formation or another style, more often at big clubs. Your analyst's read is no longer always right." },
    ],
  },
  {
    version: "12.46",
    date: "2026-11-26",
    time: "15:35",
    items: [
      { tab: "match", pt: "Conhecimento tático na prévia da partida: quanto o adversário leu do seu time e que plano ele espera, se a sua tática vai surpreender, e o que o seu analista leu deles (exato com 5 estrelas, uma faixa com menos, e um analista fraco pode errar a formação). Botão para mudar a tática.", en: "Tactical knowledge on the match preview: how much the opponent has read of your team and which plan they expect, whether your tactic will surprise them, and what your analyst read of them (exact with 5 stars, a range with fewer, and a weak analyst can get the formation wrong). Button to change the tactic." },
    ],
  },
  {
    version: "12.45",
    date: "2026-11-26",
    time: "15:01",
    items: [
      { tab: "market", pt: "Profissionais da comissão olham o nível do clube: cada um na lista mostra se está interessado, hesitante (pede mais salário) ou se não viria. Divisão, receita e sua reputação contam. Filtro Só interessados.", en: "Staff look at the club's level: each one on the list shows if he is interested, hesitant (asks a higher wage) or won't come. Division, revenue and your reputation count. Interested only filter." },
    ],
  },
  {
    version: "12.44.4",
    date: "2026-11-26",
    time: "01:47",
    items: [],
    fixes: [
      { tab: "squad", pt: "Uma lenda trazida de volta mantém a posição natural que tinha (um lateral não vira mais zagueiro).", en: "A legend brought back keeps the natural position he had (a full-back no longer turns into a centre-back)." },
    ],
  },
  {
    version: "12.44.3",
    date: "2026-11-26",
    time: "01:26",
    items: [],
    fixes: [
      { tab: "match", pt: "Os jogadores não tremem mais na corrida para o pênalti e nas faltas, nem ficam trocando entre parado, andando e correndo nos lances.", en: "Players no longer shake in the penalty and free-kick run-up, nor keep switching between standing, walking and running during play." },
    ],
  },
  {
    version: "12.44.2",
    date: "2026-11-26",
    time: "00:10",
    items: [],
    fixes: [
      { tab: "squad", pt: "Um jogador emprestado ao seu clube pode ser devolvido pelo botão azul na ficha ou direto na lista do Elenco.", en: "A player on loan at your club can be sent back with the blue button on his profile or right from the Squad list." },
      { tab: "squad", pt: "A coluna Moral do Elenco mostra só a carinha; o nome aparece ao passar o mouse.", en: "The Squad's Morale column shows only the face; the name shows on hover." },
    ],
  },
  {
    version: "12.44.1",
    date: "2026-11-25",
    time: "23:31",
    items: [],
    fixes: [
      { tab: "staff", pt: "A lista de profissionais livres sempre tem olheiros do país do seu clube.", en: "The free staff list always has scouts from your club's country." },
      { tab: "squad", pt: "Na base, cada jogador mostra a bandeira e o nome abre a ficha com todos os atributos.", en: "In the academy, each player shows his flag and the name opens his profile with every attribute." },
    ],
  },
  {
    version: "12.44",
    date: "2026-11-25",
    time: "15:04",
    items: [
      { tab: "squad", pt: "Estrangeiros que vivem há cinco temporadas no país do clube, ou que se formaram lá, podem pedir a nacionalidade. Você apoia ou não pela caixa de entrada; com apoio, o processo leva de três a seis meses.", en: "Foreign players who have lived five seasons in the club's country, or were formed there, can ask for its nationality. You back them or not from the inbox; with your support it takes three to six months." },
      { tab: "squad", pt: "Naturalizado conta como jogador da casa na inscrição e nos limites de estrangeiros, mostra as duas bandeiras e pode ser convocado pelas duas seleções até jogar por uma delas.", en: "A naturalized player counts as a home player in registration and foreign limits, shows both flags and can be called up by both national teams until he plays for one of them." },
    ],
    fixes: [
      { tab: "general", pt: "A mensagem de recorde do clube mostra o nome da liga.", en: "The club record message shows the league name." },
      { tab: "market", pt: "A proposta de renovação de empréstimo mostra quanto do salário, em euros por semana, cada clube paga.", en: "The loan renewal offer shows the share of the wage in euros per week." },
    ],
  },
  {
    version: "12.43",
    date: "2026-11-25",
    time: "14:08",
    items: [
      { tab: "manager", pt: "Depois de todas as conquistas, funde seu próprio clube: escolha um time da última divisão de um país, dê nome, sigla e cores, e comece com um elenco novo e mais fraco que todos da divisão.", en: "After every achievement, found your own club: pick a bottom-division side in a country, give it a name, short name and colours, and start with a new squad weaker than everyone in the division." },
      { tab: "manager", pt: "No clube que você fundou você é técnico e presidente: sem diretoria para cobrar ou demitir, preço do ingresso escolhido por você, aporte do seu dinheiro no clube e o seu próprio salário.", en: "At the club you founded you are manager and president: no board to judge or sack you, you set the ticket price, put your own money into the club and pick your own wage." },
    ],
  },
  {
    version: "12.42.2",
    date: "2026-11-25",
    time: "13:05",
    items: [],
    fixes: [
      { tab: "match", pt: "Na partida, o auxiliar não sugere mais trocas do que as que ainda restam, contando as que já estão na fila.", en: "In the match, the assistant no longer suggests more changes than you have left, counting the ones already queued." },
    ],
  },
  {
    version: "12.42.1",
    date: "2026-11-25",
    time: "12:46",
    items: [],
    fixes: [
      { tab: "scout", pt: "No olheiro, o nome do jogador não some mais quando ele tem várias etiquetas de disponibilidade.", en: "In the scout search, a player's name no longer disappears when he has several availability tags." },
      { tab: "match", pt: "Na partida, a sugestão do auxiliar com um nome longo fica numa linha só.", en: "In the match, an assistant suggestion with a long name stays on one line." },
      { tab: "manager", pt: "A mensagem de conquista desbloqueada diz o que foi conquistado, por exemplo quantos gols ou títulos.", en: "The achievement unlocked message says what was achieved, for example how many goals or titles." },
      { tab: "match", pt: "No pênalti e na falta direta, a bola fica parada na marca enquanto o cobrador toma distância.", en: "On a penalty or a direct free kick, the ball stays on the spot while the taker steps back." },
    ],
  },
  {
    version: "12.42",
    date: "2026-11-25",
    time: "10:33",
    items: [
      { tab: "manager", pt: "A aba Cassino virou Salão de jogos, com quatro jogos novos: corrida de carros (aposte no vencedor ou no pódio e veja as três voltas), blackjack, bingo de até quatro cartelas e pôquer Texas Hold'em contra três adversários do cassino.", en: "The Casino tab is now the Games hall, with four new games: a car race (back the winner or a podium place and watch the three laps), blackjack, bingo with up to four cards and Texas Hold'em poker against three house players." },
    ],
  },
  {
    version: "12.41",
    date: "2026-11-24",
    items: [
      { tab: "market", pt: "Parcerias entre clubes, em Mercado → Negociações: um clube satélite, de nível abaixo, recebe seus jovens emprestados sem taxa (até 5, só quem seria titular lá); um clube-mãe, de nível acima, oferece jovens dele nas janelas. Qualquer lado pode encerrar.", en: "Club partnerships, in Market → Negotiations: a satellite club below yours takes your young players on loan with no fee (up to 5, only those who would start there); a parent club above yours offers its own in the windows. Either side can end it." },
    ],
  },
  {
    version: "12.40",
    date: "2026-11-24",
    items: [
      { tab: "match", pt: "Sugestões do auxiliar na partida com um botão para aplicar: na troca, ele já diz quem entra (\"Trocar por ...\"); na marcação, quem marca. \"Escolher\" abre o painel para decidir à mão.", en: "The assistant's tips in the match have a button to apply them: for a substitution he names who comes on (\"Bring on ...\"); for marking, who marks. \"Choose\" opens the panel to decide by hand." },
    ],
  },
  {
    version: "12.39",
    date: "2026-11-24",
    items: [
      { tab: "squad", pt: "Jogador emprestado ao seu clube pode ser devolvido antes da data: na ficha dele, \"Devolver ao clube\", com a sua janela aberta. A taxa paga não volta.", en: "A player on loan at your club can be sent back before the date: \"Send back\" on his page, with your window open. The fee paid is not refunded." },
    ],
  },
  {
    version: "12.38",
    date: "2026-11-24",
    items: [
      { tab: "formation", pt: "Instruções da equipe em lista: cada instrução mostra o nível em uma barra, com o nível do estilo marcado e as mudanças em amarelo. Ao escolher uma, os cinco níveis aparecem ao lado, cada um explicando o que faz.", en: "Team instructions as a list: each instruction shows its level on a bar, with the style's level marked and the changes in amber. Picking one shows its five levels beside it, each explaining what it does." },
    ],
  },
  {
    version: "12.37.1",
    date: "2026-11-24",
    time: "19:06",
    items: [],
    fixes: [
      { tab: "squad", pt: "Peneira: o selo de joia aparecia em todos os garotos. Agora vira \"Possível joia\" e só aparece quando o treinador da base vê um garoto bem acima dos outros.", en: "Youth trials: every youngster got the gem tag. It is now \"Possible gem\" and only shows when the youth coach sees one well above the rest." },
    ],
  },
  {
    version: "12.37",
    date: "2026-11-24",
    time: "17:30",
    items: [
      { tab: "squad", pt: "Peneira de jovens: na aba Base, marque uma peneira (idade, tamanho e dia), veja os garotos que apareceram e contrate os melhores de graça. Uma joia é rara; um garoto que vinga dá seguidores, torcida e reputação ao clube.", en: "Youth trials: in the Academy tab, schedule a trial (age, size and day), see the youngsters who showed up and sign the best for free. A gem is rare; one who makes it brings the club followers, fans and reputation." },
    ],
    fixes: [
      { tab: "squad", pt: "Seu elenco não recebe mais garotos de preenchimento para completar posições (só um goleiro e onze jogadores), e um garoto desses que já veio sai de graça na rescisão.", en: "Your squad no longer gets filler youngsters to complete positions (only a keeper and eleven players), and one who already came leaves for free when released." },
      { tab: "formation", pt: "Limite de estrangeiros por jogo (Brasileirão): a Formação e a janela de substituição avisam quantos estrangeiros do banco ficam de fora e quem são.", en: "Foreign limit per match (Brazil): the Formation screen and the substitution window say how many foreigners on the bench stay out and who they are." },
      { tab: "match", pt: "Jogador machucado no modo só os lances: a janela de substituição abre uma vez só, já com ele marcado.", en: "Injured player in highlights mode: the substitution window opens once, with him already marked." },
      { tab: "scout", pt: "Com as missões pelo olheiro-chefe, sempre há uma missão de jovens em andamento: os jovens sem clube voltam a aparecer nas Joias.", en: "With the chief scout planning the missions, a youth mission is always running: unattached youngsters show up again in Gems." },
      { tab: "general", pt: "Lendas da loja nas posições certas: alas como meias e laterais esquerdos (Roberto Carlos, Marcelo) com o pé esquerdo.", en: "Shop legends in the right positions: wingers as wide midfielders and left-backs (Roberto Carlos, Marcelo) with the left foot." },
    ],
  },
  {
    version: "12.36.1",
    date: "2026-11-24",
    time: "16:10",
    items: [],
    fixes: [
      { tab: "market", pt: "Jogador emprestado por um clube de outro calendário fica até o fim da sua temporada: o clube dono renova o contrato dele antes, em vez de pedi-lo de volta no meio do campeonato.", en: "A player loaned from a club on another calendar stays until the end of your season: his club renews his contract first instead of calling him back mid-season." },
    ],
  },
  {
    version: "12.36",
    date: "2026-11-24",
    time: "15:30",
    items: [
      { tab: "match", pt: "Seu auxiliar dá dicas durante a partida: trocar quem está cansado ou com amarelo, mudar a mentalidade no fim do jogo e marcar de perto o adversário mais perigoso.", en: "Your assistant gives tips during the match: replace tired or booked players, change the mentality late on and man-mark the most dangerous opponent." },
    ],
    fixes: [
      { tab: "staff", pt: "Profissional que sai no fim do contrato aparece com um selo claro, sem o texto todo em vermelho.", en: "A staff member leaving at the end of the contract shows a clear badge instead of all-red text." },
      { tab: "match", pt: "Escudo escuro no tapete do túnel agora aparece sobre um fundo claro.", en: "A dark crest on the tunnel mat now shows on a light background." },
    ],
  },
  {
    version: "12.35",
    date: "2026-11-24",
    time: "14:10",
    items: [
      { tab: "match", pt: "Relatório do analista na prévia do jogo: os destaques do adversário, os últimos resultados e como ele se sai com cada formação e contra cada formação.", en: "Analyst report in the match preview: the opponent's key players, recent results and how it does with each formation and against each one." },
    ],
  },
  {
    version: "12.34.1",
    date: "2026-11-24",
    time: "13:55",
    items: [],
    fixes: [
      { tab: "match", pt: "Menos gols e chutes nas divisões mais fracas: jogador que finaliza mal chuta menos, e os placares de 5x4 ficaram raros.", en: "Fewer goals and shots in the weaker divisions: poor finishers shoot less, and 5-4 scores are rare again." },
    ],
  },
  {
    version: "12.34",
    date: "2026-11-24",
    time: "13:23",
    items: [
      { tab: "manager", pt: "Galeria de troféus na página do técnico: todas as divisões, a copa e as continentais de cada país, com os títulos que ele ganhou e os que faltam apagados.", en: "Trophy gallery on the manager page: every division, the cup and the continental cups of each country, with the titles he won and the missing ones greyed out." },
    ],
    fixes: [
      { tab: "match", pt: "Com a troca manual na lesão, o painel de substituições já abre com a vaga do lesionado.", en: "With manual injury subs, the substitutions panel now opens with the injured player's slot already shown." },
      { tab: "match", pt: "No jogo ao vivo entre técnicos, as mudanças de tática, as instruções por jogador e os atalhos de escalação voltaram a valer.", en: "In the live match between managers, tactic changes, player instructions and line-up shortcuts work again." },
    ],
  },
  {
    version: "12.33",
    date: "2026-11-24",
    time: "13:00",
    items: [
      { tab: "squad", pt: "Na renovação, quem virou prodígio, vive ótima fase, entrou no top 25 do mundo ou ganhou um prêmio pode pedir até o dobro do salário atual, e a janela diz o motivo.", en: "On renewal, a player who became a prodigy, is in great form, made the world top 25 or won an award can ask up to double his wage, and the window says why." },
      { tab: "scout", pt: "Botão Observar nos relatórios e nas joias: manda um olheiro ver o jogador de perto sem sair da lista.", en: "Watch button in the reports and gems: send a scout to see the player up close without leaving the list." },
    ],
    fixes: [
      { tab: "leagues", pt: "O Montana, da Bulgária, ganhou o escudo.", en: "Montana, from Bulgaria, now has its crest." },
    ],
  },
  {
    version: "12.32",
    date: "2026-11-24",
    time: "12:39",
    items: [
      { tab: "squad", pt: "Contrato por produtividade para jogadores de 30 anos ou mais: salário fixo menor e um bônus por jogo disputado e por gol.", en: "Productivity contract for players of 30 or more: a lower fixed wage plus a bonus per match played and per goal." },
      { tab: "market", pt: "Empréstimos de até duas temporadas.", en: "Loans of up to two seasons." },
      { tab: "market", pt: "Jogadores livres de 30 anos ou mais pedem salário menor, mais ainda quanto mais velhos.", en: "Free agents of 30 or more ask for a lower wage, lower still the older they are." },
    ],
    fixes: [
      { tab: "match", pt: "Menos lesões nas partidas e nos treinos.", en: "Fewer injuries in matches and training." },
    ],
  },
  {
    version: "12.31.8",
    date: "2026-11-24",
    time: "02:10",
    items: [
      { tab: "general", pt: "Avançar até o próximo jogo para quando chega uma proposta por um jogador seu.", en: "Advancing to the next match stops when an offer arrives for one of your players." },
    ],
    fixes: [
      { tab: "match", pt: "Só os lances: depois de uma lesão, a tela de substituições não reabre sozinha depois de fechada.", en: "Highlights only: after an injury, the substitutions screen no longer reopens by itself once closed." },
      { tab: "match", pt: "Não neva mais no Brasil e em outros países de inverno ameno.", en: "It no longer snows in Brazil and other countries with mild winters." },
      { tab: "staff", pt: "Os cartões da Equipe técnica ficam alinhados entre as funções.", en: "Coaching staff cards line up across roles." },
      { tab: "manager", pt: "Temporadas do técnico: cada temporada conta para o clube que ele treinou na maior parte dela.", en: "Manager seasons: each season counts for the club he managed for most of it." },
    ],
  },
  {
    version: "12.31.7",
    date: "2026-11-23",
    time: "23:57",
    items: [],
    fixes: [
      { tab: "formation", pt: "Na Formação, clicar no goleiro depois de outro jogador não deixa mais a tela preta.", en: "In Formation, clicking the goalkeeper after another player no longer turns the screen black." },
    ],
  },
  {
    version: "12.31.6",
    date: "2026-11-23",
    time: "23:43",
    items: [],
    fixes: [
      { tab: "match", pt: "Assistindo só os lances, a barra de lances mostra só o que já aconteceu, sem adiantar os lances que ainda vão vir.", en: "Watching only the highlights, the highlights bar shows only what has already happened, never the lances still to come." },
    ],
  },
  {
    version: "12.31.5",
    date: "2026-11-23",
    time: "23:38",
    items: [],
    fixes: [
      { tab: "match", pt: "Assistindo só os lances, a partida mostra o intervalo e a volta para o 2º tempo (e para cada metade da prorrogação) em todos os níveis.", en: "Watching only the highlights, the match shows half time and the restart of the second half (and of each extra-time half) at every level." },
    ],
  },
  {
    version: "12.31.4",
    date: "2026-11-23",
    time: "14:00",
    items: [],
    fixes: [
      { tab: "finances", pt: "Nas propostas de patrocínio, os botões ficam sempre no pé do cartão, alinhados entre as propostas.", en: "In sponsorship offers, the buttons always sit at the bottom of the card, lined up across offers." },
    ],
  },
  {
    version: "12.31.3",
    date: "2026-11-23",
    time: "13:45",
    items: [],
    fixes: [
      { tab: "match", pt: "Jogador cercado de adversários perto da área não fica mais parado com a bola: ele passa, conduz ou chuta.", en: "A player surrounded by opponents near the box no longer stands still with the ball: he passes, carries or shoots." },
      { tab: "match", pt: "Os jogadores cansam mais ao longo da partida, e as trocas pesam mais no segundo tempo.", en: "Players tire more during the match, and substitutions matter more in the second half." },
    ],
  },
  {
    version: "12.31.2",
    date: "2026-11-23",
    time: "12:50",
    items: [],
    fixes: [
      { tab: "match", pt: "A partida ao vivo ficou mais lenta: o 1× anda no ritmo do antigo 0.5×, e o 2× e o 4× também caíram pela metade.", en: "The live match is slower: 1× plays at the old 0.5×, and 2× and 4× are halved too." },
      { tab: "friends", pt: "No jogo contra outro técnico, a sala explica que só os lances valem quando os dois escolhem, e a barra da partida mostra o modo em uso.", en: "In a match against another manager, the room explains that highlights only play when both pick them, and the match bar shows the mode in use." },
    ],
  },
  {
    version: "12.31.1",
    date: "2026-11-23",
    time: "12:20",
    items: [],
    fixes: [
      { tab: "match", pt: "A partida inteira ficou mais lenta: cerca de 14 minutos em 1×, 7 em 2× e 3 e meio em 4×.", en: "The whole match is slower: about 14 minutes at 1×, 7 at 2× and three and a half at 4×." },
      { tab: "match", pt: "A barra da partida não muda mais de tamanho ao escolher os lances: inteira e o nível dos lances ficam num seletor só.", en: "The match bar no longer changes size when you pick the highlights: whole match and the highlight level are one control." },
      { tab: "match", pt: "A bola de quem conduz fica nos pés do boneco, não mais longe dele.", en: "The ball of the player on it sits at the figure's feet, no longer away from him." },
    ],
  },
  {
    version: "12.31",
    date: "2026-11-23",
    time: "11:55",
    items: [
      { tab: "match", pt: "O campo mostra a partida nova: a linha do passe vai até onde a bola para, a do chute segue a bola de verdade, e uma bola solta mostra onde vai parar.", en: "The pitch shows the new match: the pass line goes to where the ball stops, the shot line follows the real ball, and a loose ball shows where it will stop." },
      { tab: "match", pt: "Lances com nome no campo: na trave, bloqueado, grande defesa, grande chance e jogada ensaiada.", en: "Named moments on the pitch: off the woodwork, blocked, great save, big chance and set piece routine." },
      { tab: "match", pt: "O jogador chuta como o lance pede (cavadinha, voleio, chute normal), o goleiro repõe a bola rolando, com a mão ou no chute, sai do gol avisando e deixa escapar a bola quando ela escapa; o defensor driblado tropeça.", en: "Players strike the way the move asks (chip, volley, plain shot), the keeper restarts by rolling, throwing or kicking, shows when he comes off his line and lets the ball slip when it does; a beaten defender stumbles." },
      { tab: "match", pt: "A linha de defesa que sobe junta aparece no campo, e a bola alta marca onde foi disputada.", en: "A back line stepping up together shows on the pitch, and a high ball marks where it was played." },
    ],
    fixes: [
      { tab: "match", pt: "A bola na trave aparecia como chute para fora, e o goleiro fazia dois movimentos na mesma defesa.", en: "A shot off the woodwork showed as wide, and the keeper played two moves for the same save." },
      { tab: "friends", pt: "No jogo contra outro técnico e ao assistir um amigo, a altura da bola é a de verdade.", en: "In a match against another manager and when watching a friend, the ball's height is the real one." },
    ],
  },
  {
    version: "12.30",
    date: "2026-11-23",
    time: "10:10",
    items: [
      { tab: "match", pt: "Motor da partida refeito: a partida dura os 90 minutos de verdade, a bola tem altura, quica e rola, o passe longo erra mais, a defesa intercepta o caminho da bola e o time sobe e desce junto.", en: "Match engine rebuilt: the match runs the real 90 minutes, the ball has height, bounces and rolls, long passes fail more, defenders cut the ball's path and the team moves up and down together." },
      { tab: "match", pt: "Chutes de fora da área, cavadinha só com o goleiro adiantado, cruzamentos e disputas pelo alto mais parecidos com o futebol real; o goleiro sai e fica na hora certa.", en: "Shots from outside the box, chips only over a keeper off his line, crosses and aerial duels closer to real football; the keeper comes out and stays at the right moments." },
      { tab: "match", pt: "Assista à partida inteira ou só aos lances, escolhendo na prévia; a barra de domínio mostra quem está por cima.", en: "Watch the whole match or only the highlights, chosen in the preview; the momentum bar shows who is on top." },
      { tab: "formation", pt: "Instruções de equipe em cinco níveis: pressão (altura, intensidade, desarmes), transições ao perder e ao ganhar a bola, linha de impedimento, apoio por fora ou por dentro, saída do goleiro e mais.", en: "Team instructions in five levels: pressing (height, intensity, tackling), transitions on losing and winning the ball, offside trap, overlaps and underlaps, keeper distribution and more." },
      { tab: "formation", pt: "Cada vaga tem uma função com e sem a bola; a IA ajusta as instruções pelo placar.", en: "Each slot has a duty with and without the ball; the AI adjusts its instructions to the score." },
      { tab: "squad", pt: "Atributos mentais na ficha do jogador e no olheiro: decisões, frieza, talento e antecipação. Eles pesam nas escolhas dele em campo.", en: "Mental attributes on the player page and in the scout search: decisions, composure, flair and anticipation. They shape his choices on the pitch." },
      { tab: "match", pt: "Notas dos jogadores, impedimentos, faltas, cartões, cansaço e substituições recalibrados com a partida nova; o volume de gols das ligas ficou perto do real.", en: "Player ratings, offsides, fouls, cards, fatigue and substitutions recalibrated for the new match; the leagues' goal volume is close to real football." },
    ],
  },
  {
    version: "12.29",
    date: "2026-11-19",
    time: "17:06",
    items: [
      { tab: "squad", pt: "Empréstimos podem ser renovados por mais uma temporada: o clube dono de quem está emprestado com você oferece, e o clube que está com um jogador seu pede para ficar com ele quando ele jogou bem. A proposta chega na caixa de entrada alguns dias antes da volta.", en: "Loans can be renewed for one more season: the owner of a player on loan with you offers it, and the club holding one of your players asks to keep him when he played well. The offer arrives in the inbox a few days before he goes back." },
    ],
    fixes: [
      { tab: "squad", pt: "Na renovação o jogador parte do salário que já ganha: pede no máximo 15% a mais num clube pequeno, 25% num médio e 40% num grande.", en: "On a renewal the player starts from the wage he already earns: he asks at most 15% more at a small club, 25% at a mid club and 40% at a big one." },
      { tab: "market", pt: "Jogador livre não pede mais luvas nem salário extra, e pede menos quanto mais tempo fica sem clube (até 25% a menos depois de 3 meses).", en: "A free agent no longer asks a signing bonus or a wage premium, and asks less the longer he stays without a club (up to 25% less after 3 months)." },
    ],
  },
  {
    version: "12.28.4",
    date: "2026-11-19",
    time: "15:29",
    items: [],
    fixes: [
      { tab: "scout", pt: "A compensação de um jovem sem clube acompanha o nível e o potencial dele: um jovem fraco sai bem mais barato.", en: "The fee of a club-less youngster follows his level and potential: a weak one costs much less." },
      { tab: "club", pt: "Os troféus da sala de troféus ficam alinhados.", en: "The trophies of the trophy room are lined up." },
      { tab: "club", pt: "Reciclar mostra cada item num cartão com a imagem, o nível que ele perde e o que devolve.", en: "Recycle shows each item on a card with its picture, the level it loses and what it gives back." },
    ],
  },
  {
    version: "12.28.3",
    date: "2026-11-19",
    time: "14:31",
    items: [],
    fixes: [
      { tab: "friends", pt: "A reação de fogos toca sempre o mesmo som, o escolhido.", en: "The fireworks reaction always plays the same sound, the chosen one." },
    ],
  },
  {
    version: "12.28.2",
    date: "2026-11-19",
    time: "11:19",
    items: [],
    fixes: [
      { tab: "club", pt: "No Clube, o ? ao lado de cada peça e material mostra do que é feito e onde é usado, e o estoque tem o botão Fabricar.", en: "In Club, the ? next to each part and material shows what it is made of and where it is used, and the stock has a Make button." },
    ],
  },
  {
    version: "12.28.1",
    date: "2026-11-19",
    time: "11:01",
    items: [],
    fixes: [
      { tab: "match", pt: "O placar da partida mostra a posição de cada time na tabela, ao lado do escudo.", en: "The match scoreboard shows each team's league position next to its crest." },
      { tab: "leagues", pt: "A liga de um amigo não aparece mais como simulada.", en: "A friend's league no longer shows as simulated." },
    ],
  },
  {
    version: "12.28",
    date: "2026-11-19",
    time: "10:47",
    items: [
      { tab: "club", pt: "Aba Clube reorganizada em quatro abas: Visão geral, com o que precisa de reforma e o que dá para melhorar; Estádio, com o público; Obras, com tudo de uma obra num lugar só; e Materiais, com a loja e o estoque.", en: "Club tab reorganised into four tabs: Overview, with what needs repair and what can be upgraded; Stadium, with the crowd; Works, with everything about a job in one place; and Materials, with the shop and the stock." },
    ],
  },
  {
    version: "12.27.1",
    date: "2026-11-19",
    time: "10:40",
    items: [],
    fixes: [
      { tab: "match", pt: "O resultado da partida abre na hora: o jogo não fica mais parado enquanto o dia roda.", en: "The match result opens straight away: the game no longer freezes while the day runs." },
    ],
  },
  {
    version: "12.27",
    date: "2026-11-19",
    time: "09:45",
    items: [
      { tab: "match", pt: "A bola agora rola: o passe forte demais pode sair pela linha, o domínio pode escapar, a bola desvia em quem corta e o chute pode bater no zagueiro.", en: "The ball now rolls: a pass hit too hard can go out, a first touch can get away, the ball deflects off whoever blocks it and a shot can hit a defender." },
      { tab: "match", pt: "Defesa mais organizada: a linha sobe e recua junta, o segundo marcador fica de longe fechando o caminho e um companheiro vem curto quando quem tem a bola está apertado.", en: "A better organised defence: the line steps up and drops together, the second presser stays off closing the route and a teammate comes short when the man on the ball is pressed." },
      { tab: "match", pt: "Quem antecipa bem chega antes na bola, e as jogadas novas (proteger, cortar para dentro, tocar de primeira, cobertura, driblar o goleiro) aparecem mais.", en: "Players who read the game get to the ball first, and the new moves (shield, cut inside, lay-off, chip, round the keeper) happen more often." },
    ],
  },
  {
    version: "12.26",
    date: "2026-11-19",
    time: "08:24",
    items: [
      { tab: "finances", pt: "Finanças em quatro abas: um resumo com o saldo de cada mês e as maiores receitas e despesas, uma visão simples por categoria, a completa de antes e os patrocínios.", en: "Finances in four tabs: a summary with the balance of each month and the biggest income and expenses, a simple view by category, the full one from before and the sponsors." },
      { tab: "manager", pt: "Apostas: os jogos dos amigos aparecem primeiro, com o nome de cada um.", en: "Bets: friends' games come first, with each friend's name." },
    ],
  },
  {
    version: "12.25",
    date: "2026-11-19",
    time: "07:30",
    items: [
      { tab: "match", pt: "Quem tem a bola decide como um jogador de verdade: às vezes lê mal o lance, se apressa quando está apertado e sem saída, e os mais calmos e inteligentes erram menos.", en: "The player on the ball decides like a real one: he sometimes misreads the play, rushes when pressed with nowhere to go, and the calm and clever ones make fewer mistakes." },
      { tab: "match", pt: "Jogadas novas: proteger e girar, cortar para dentro, tocar de primeira, chutar por cobertura e driblar o goleiro.", en: "New moves: shield and turn, cut inside, one-touch lay-off, chip shot and rounding the keeper." },
    ],
  },
  {
    version: "12.24.1",
    date: "2026-11-18",
    time: "22:47",
    items: [],
    fixes: [
      { tab: "manager", pt: "Cassino com símbolos novos, pintados à mão, nas duas máquinas e no avião.", en: "Casino with new hand-painted symbols on both machines and the plane." },
    ],
  },
  {
    version: "12.24",
    date: "2026-11-18",
    time: "22:22",
    items: [
      { tab: "match", pt: "Movimento novo na partida: os jogadores aceleram aos poucos, freiam antes de chegar e perdem velocidade nas curvas. Quem tem mais aceleração arranca melhor.", en: "New movement in the match: players speed up gradually, brake before arriving and lose speed when turning. Players with more acceleration get away quicker." },
      { tab: "stats", pt: "Partida: distância percorrida e piques de cada jogador.", en: "Match: distance covered and sprints of each player." },
    ],
  },
  {
    version: "12.23",
    date: "2026-11-18",
    time: "22:10",
    items: [
      { tab: "manager", pt: "Apostas novas: busca por time, filtros por dia e competição, jogos agrupados com as cotações clicáveis na linha e um cupom ao lado.", en: "New bets: search by club, filters by day and competition, games grouped with clickable odds on the row and a bet slip on the side." },
      { tab: "manager", pt: "Meu desempenho nas apostas: greens e reds, lucro, retorno, a curva do lucro e tabelas por faixa de cotação e por mercado.", en: "My betting record: greens and reds, profit, return, the profit curve and tables by odds band and by market." },
    ],
  },
  {
    version: "12.22.1",
    date: "2026-11-18",
    time: "22:01",
    items: [],
    fixes: [
      { tab: "general", pt: "O avanço até o próximo jogo agora vai um dia por vez, mostra o dia e pode ser cancelado a qualquer momento (botão Cancelar ou Esc).", en: "Advancing to the next match now goes one day at a time, shows the day and can be cancelled at any moment (Cancel button or Esc)." },
      { tab: "general", pt: "Com amigos, dá para cancelar o seu pronto enquanto o mundo avança: ele para depois do dia em andamento.", en: "With friends, you can cancel your ready mark while the world advances: it stops after the current day." },
    ],
  },
  {
    version: "12.22",
    date: "2026-11-18",
    time: "20:11",
    items: [
      { tab: "manager", pt: "Cassino do técnico, em Seu técnico: máquina clássica, máquina Estádio com 10 linhas e o Avião, em que o multiplicador sobe até o avião sumir. Usa o dinheiro do técnico, nunca o do clube.", en: "Manager casino, in Your manager: classic machine, Stadium machine with 10 lines and the Plane, where the multiplier climbs until the plane flies away. It uses the manager's money, never the club's." },
      { tab: "manager", pt: "Limites do cassino: aposta até 2% da carteira, perda de no máximo 10% por dia de jogo e 100 rodadas por dia.", en: "Casino limits: stakes up to 2% of the wallet, at most 10% lost per game day and 100 rounds a day." },
    ],
  },
  {
    version: "12.21.2",
    date: "2026-11-18",
    time: "19:54",
    items: [],
    fixes: [
      { tab: "finances", pt: "Na subida de divisão, o dinheiro da TV já vem pela divisão nova (antes vinha pela antiga). Na queda, o mesmo.", en: "On promotion, TV money already comes at the new division's rate (it used to come at the old one). The same on relegation." },
      { tab: "finances", pt: "Os patrocínios em andamento acompanham a divisão nova na subida.", en: "Running sponsor deals follow the new division on promotion." },
      { tab: "market", pt: "Contratação ou renovação que levaria a folha acima de 85% da receita do clube é recusada.", en: "A signing or renewal that would take the wage bill above 85% of the club's revenue is refused." },
    ],
  },
  {
    version: "12.21.1",
    date: "2026-11-18",
    time: "19:27",
    items: [],
    fixes: [
      { tab: "club", pt: "A tela do Clube foi reorganizada em abas. Escolha uma parte no mapa e veja ao lado o que falta para melhorar e os botões para fazer.", en: "The Club screen is split into tabs. Pick a part on the map and see next to it what is missing for the upgrade and the buttons to do it." },
    ],
  },
  {
    version: "12.21",
    date: "2026-11-18",
    time: "19:20",
    items: [
      { tab: "staff", pt: "A Equipe técnica foi reorganizada: cada função com seu ícone, quantas vagas estão ocupadas e as vagas livres à vista.", en: "The coaching staff screen is reorganised: each role with its icon, how many places are taken and the free places in sight." },
      { tab: "staff", pt: "Com a função cheia, peça uma vaga a mais à diretoria. Ela aprova com a confiança em 60 ou mais e o caixa positivo, até 2 vagas extras por função.", en: "With a role full, ask the board for one more place. It agrees with its confidence at 60 or more and a positive balance, up to 2 extra places per role." },
    ],
  },
  {
    version: "12.20.3",
    date: "2026-11-18",
    time: "19:11",
    items: [],
    fixes: [
      { tab: "scout", pt: "Olheiro: a nota em faixa e o interesse do jogador não quebram mais em duas linhas.", en: "Scouting: the rating range and the player's interest no longer wrap onto two lines." },
    ],
  },
  {
    version: "12.20.2",
    date: "2026-11-18",
    time: "18:52",
    items: [
      { tab: "squad", pt: "Na contratação e na renovação, um aviso quando a folha passa de 70% da receita do clube.", en: "When signing or renewing, a warning when the wage bill passes 70% of the club's revenue." },
    ],
    fixes: [
      { tab: "staff", pt: "Clubes pequenos: o salário da comissão técnica agora acompanha a receita do clube. Os contratos caros de hoje baixam sozinhos.", en: "Small clubs: coaching staff wages now follow the club's revenue. Today's expensive contracts come down by themselves." },
      { tab: "scout", pt: "A compensação por um jovem de fora não passa de 1,5% da receita do clube.", en: "The fee for a youngster from abroad never passes 1.5% of the club's revenue." },
      { tab: "squad", pt: "Quem sobe da base assina o primeiro contrato com salário de base, não o de um titular.", en: "A player promoted from the academy signs his first contract on an academy wage, not a starter's." },
      { tab: "match", pt: "Na partida, a tática salva que você escalou já aparece marcada desde o início.", en: "In the match, the saved tactic you picked is marked from kick-off." },
    ],
  },
  {
    version: "12.20.1",
    date: "2026-11-18",
    time: "17:56",
    items: [
      { tab: "manager", pt: "Tela de demissão com uma cena pintada da saída do técnico.", en: "The sacking screen shows a painted scene of the manager leaving." },
    ],
    fixes: [
      { tab: "club", pt: "Depois do último jogo da liga a diretoria não demite mais antes de avaliar a meta da temporada.", en: "After the last league match the board no longer sacks you before judging the season objective." },
    ],
  },
  {
    version: "12.20",
    date: "2026-11-18",
    time: "17:33",
    items: [
      { tab: "club", pt: "Oficina do clube: as obras agora são montadas com componentes que você fabrica com materiais comprados na loja.", en: "Club workshop: works are now built with components you make from materials bought in the shop." },
      { tab: "club", pt: "A diretoria manda materiais todo mês, e com a diretoria contente a loja dá desconto.", en: "The board sends materials every month, and a happy board gets you a shop discount." },
      { tab: "club", pt: "Peças bem feitas deixam a obra melhor: as instalações gastam mais devagar.", en: "Well-made parts make better works: the facilities wear more slowly." },
      { tab: "club", pt: "Mapa do clube: veja o nível e o estado de cada instalação e o que cada nível dá.", en: "Club map: see each facility's level and condition, and what each level gives." },
      { tab: "staff", pt: "Mestre de obras na comissão: a oficina trabalha mais rápido e faz peças melhores.", en: "Foreman on the staff: the workshop works faster and makes better parts." },
    ],
  },
  {
    version: "12.19.4",
    date: "2026-11-18",
    time: "17:18",
    items: [],
    fixes: [
      { tab: "match", pt: "O goleiro que solta uma defesa ou espalma um cruzamento agora corre atrás da bola, em vez de ficar parado.", en: "A keeper who spills a save or flaps a cross now runs after the ball instead of standing still." },
      { tab: "squad", pt: "Jogador não inscrito na liga não perde moral por falta de jogo nem pede conversa por minutos.", en: "A player not registered for the league no longer loses morale for missing games or asks to talk about minutes." },
      { tab: "match", pt: "Na partida, o mapa de posse aparece uma vez só, no painel.", en: "In the match, the possession map shows only once, in the panel." },
    ],
  },
  {
    version: "12.19.3",
    date: "2026-11-18",
    time: "15:51",
    items: [],
    fixes: [
      { tab: "match", pt: "Na partida, um atalho de tática usado com o jogo rodando agora muda os jogadores de lugar, não só a formação; o mesmo vale para trocas de posição, instruções e marcação.", en: "In the match, a tactic shortcut used while the game runs now moves the players, not only the formation; the same goes for position swaps, instructions and marking." },
      { tab: "match", pt: "No jogo entre técnicos, o aviso de pausa aparece sobre o campo e não encolhe mais a tela.", en: "In a match between managers, the pause notice shows over the pitch and no longer shrinks the screen." },
    ],
  },
  {
    version: "12.19.2",
    date: "2026-11-18",
    time: "17:30",
    items: [],
    fixes: [
      { tab: "match", pt: "Substituições: cada reserva mostra o OVR, como ele joga na posição do titular escolhido, a nota da temporada e o fôlego.", en: "Substitutions: each substitute shows his OVR, how he fits the picked starter's position, his season rating and his energy." },
      { tab: "staff", pt: "Comissão: a lista de livres sempre tem profissionais de meia e de 1 estrela, com salário que um clube pequeno consegue pagar.", en: "Staff: the free list always has half-star and one-star professionals, at wages a small club can pay." },
    ],
  },
  {
    version: "12.19.1",
    date: "2026-11-18",
    time: "14:49",
    items: [],
    fixes: [
      { tab: "match", pt: "No jogo entre técnicos, abrir as Substituições usa uma das 3 pausas e fechar retoma o jogo.", en: "In a match between managers, opening Subs uses one of the 3 pauses and closing it resumes the match." },
      { tab: "match", pt: "No jogo entre técnicos, a velocidade escolhida pelo outro técnico aparece em vermelho.", en: "In a match between managers, the other manager's chosen speed shows in red." },
      { tab: "development", pt: "Desenvolvimento: as colunas foram reorganizadas e terminam na mesma altura, sem o vazio no meio.", en: "Development: the columns were rearranged and end at the same height, with no empty gap in the middle." },
      { tab: "squad", pt: "Elenco: os botões da coluna Ação ficam sempre no mesmo lugar; o que não vale para o jogador aparece apagado, com o motivo.", en: "Squad: the Action column buttons always sit in the same place; what does not apply to a player shows dimmed, with the reason." },
    ],
  },
  {
    version: "12.19",
    date: "2026-11-18",
    time: "14:32",
    items: [
      { tab: "squad", pt: "História do clube redesenhada: faixa com o estádio, os números do clube, sala de troféus com os troféus pintados, ídolos com a barra do próximo ídolo e recordes em cartões.", en: "Club history redesigned: a banner with the stadium, the club's numbers, a trophy room with painted trophies, idols with the next idol's progress bar and records as cards." },
      { tab: "club", pt: "Visão geral do clube, página do técnico e perfil do aposentado no mesmo visual: faixa, números e prateleira de troféus.", en: "Club overview, manager page and retired player profile in the same look: banner, numbers and trophy shelf." },
      { tab: "development", pt: "Desenvolvimento: \"De onde vem a evolução\" mostra o peso de cada fator (auxiliar, treinadores, centro de treinamento, idade, profissionalismo) no crescimento do jogador.", en: "Development: \"Where the growth comes from\" shows how much each factor (assistant, coaches, training ground, age, professionalism) weighs on the player's growth." },
      { tab: "development", pt: "Desenvolvimento: histórico do OVR por semana e as últimas mudanças de atributo, com a origem (jogo, treino ou idade).", en: "Development: weekly OVR history and the latest attribute changes, with their source (match, training or age)." },
      { tab: "development", pt: "Desenvolvimento: os 13 atributos com quanto falta para o próximo ponto, o potencial e uma tabela do elenco com a variação de 4 semanas e a fase de cada jogador.", en: "Development: all 13 attributes with how far the next point is, the potential, and a squad table with the 4-week change and each player's phase." },
    ],
  },
  {
    version: "12.18.2",
    date: "2026-11-18",
    time: "14:20",
    items: [],
    fixes: [
      { tab: "squad", pt: "Dispensar um jogador ficou mais fácil: o botão de rescisão está na tabela do Elenco, mostra a multa antes de confirmar e só fica bloqueado com 14 jogadores ou menos, como nas vendas.", en: "Releasing a player is easier: the termination button is on the Squad table, shows the fee before you confirm and is only blocked at 14 players or fewer, as with sales." },
    ],
  },
  {
    version: "12.18.1",
    date: "2026-11-18",
    time: "14:07",
    items: [],
    fixes: [
      { tab: "match", pt: "A partida ao vivo podia ficar com o campo todo verde, sem jogadores, nos jogos em casa com escudo na torcida.", en: "The live match could show an all-green pitch with no players in home games with the crest in the stands." },
    ],
  },
  {
    version: "12.18",
    date: "2026-11-18",
    time: "13:12",
    items: [
      { tab: "formation", pt: "Táticas da sua conta: guarde uma escalação salva na conta com o botão de nuvem e use em qualquer save, sem copiar código.", en: "Tactics in your account: keep a saved line-up in your account with the cloud button and use it in any save, no code to copy." },
    ],
    fixes: [
      { tab: "squad", pt: "Elenco: a tabela cabe na tela, sem rolar para o lado para ver as ações.", en: "Squad: the table fits the screen, no sideways scroll to reach the actions." },
    ],
  },
  {
    version: "12.17",
    date: "2026-11-18",
    time: "12:54",
    items: [
      { tab: "scout", pt: "Olheiro: o filtro Aceitam empréstimo mostra quem vem pagando até 0, 25, 50, 75 ou 100% do salário, sem taxa.", en: "Scout: the Accept a loan filter shows who comes paying up to 0, 25, 50, 75 or 100% of the wage, with no fee." },
      { tab: "market", pt: "Empréstimo: um jogador bem abaixo da média do elenco sai pagando pouco ou nada do salário.", en: "Loans: a player well below the squad average goes for little or none of his wage." },
      { tab: "formation", pt: "Assistente escala por fôlego: você escolhe abaixo de que fôlego ele poupa o titular, de 50% a 90%.", en: "Assistant fitness rotation: you pick below which fitness he rests a starter, from 50% to 90%." },
      { tab: "finances", pt: "Carreira nova: uma janela pede para escolher o patrocinador máster e o fornecedor de material, ou deixar o diretor escolher.", en: "New career: a window asks you to pick the main sponsor and the kit supplier, or let the director pick." },
    ],
    fixes: [
      { tab: "squad", pt: "Jogadores sem nacionalidade nos dados aparecem com a bandeira do país do clube.", en: "Players with no nationality in the data show the flag of their club's country." },
    ],
  },
  {
    version: "12.16",
    date: "2026-11-18",
    time: "12:12",
    items: [
      { tab: "squad", pt: "Base: dispensar por nível ou por potencial e ligar a dispensa automática, que tira quem ficar abaixo agora e a cada virada de temporada.", en: "Academy: release by level or by potential, and turn on automatic release, which removes whoever is below it now and at every season rollover." },
    ],
    fixes: [
      { tab: "general", pt: "Tela inicial: troféus e saves numa coluna, conquistas e carreiras na outra, alinhados.", en: "Start screen: trophies and saves in one column, achievements and careers in the other, aligned." },
      { tab: "finances", pt: "Patrocínio: a meta de primeiro lugar aparece como ser campeão da liga.", en: "Sponsors: a first-place goal reads as winning the league." },
      { tab: "general", pt: "Configurações: a seção aberta fica num cartão, com mais contraste.", en: "Settings: the open section sits on a card, with more contrast." },
      { tab: "match", pt: "Mosaico do escudo na torcida com o dobro de detalhe.", en: "The crest mosaic in the crowd has twice the detail." },
    ],
  },
  {
    version: "12.15",
    date: "2026-11-18",
    time: "11:56",
    items: [
      { tab: "general", pt: "Perfil da conta na tela inicial: títulos, temporadas, jogos, prêmios, acessos, demissões e cartões somando todas as suas carreiras, inclusive as de saves apagados.", en: "Account profile on the start screen: titles, seasons, matches, awards, promotions, sackings and cards across all your careers, deleted saves included." },
      { tab: "general", pt: "40 conquistas da conta, com selos para mostrar no topo do perfil.", en: "40 account achievements, with badges to show at the top of the profile." },
      { tab: "manager", pt: "Seu técnico: os resumos de fim de temporada ficam guardados e podem ser abertos de novo, no Perfil e na página do técnico.", en: "Your manager: the end-of-season reports are kept and can be opened again, in the Profile and on the manager page." },
      { tab: "friends", pt: "Amigos: veja o perfil de um amigo pelo menu dele no painel.", en: "Friends: see a friend's profile from his menu in the panel." },
      { tab: "friends", pt: "Liga de amigos: o apelido vem primeiro, com o técnico daquele save ao lado.", en: "Friends' league: the nickname comes first, with that save's manager next to it." },
    ],
    fixes: [
      { tab: "general", pt: "Resumo da temporada: os destaques ficam alinhados com os quadros de cima.", en: "Season summary: the highlights line up with the panels above." },
    ],
  },
  {
    version: "12.14.2",
    date: "2026-11-17",
    time: "21:39",
    items: [],
    fixes: [
      { tab: "match", pt: "Jogo ao vivo entre técnicos: os pênaltis são sempre batidos e defendidos por cada um.", en: "Live game between managers: each manager always takes and saves his own penalties." },
      { tab: "match", pt: "Jogo ao vivo entre técnicos: a velocidade que o amigo escolheu fica sempre ao lado da sua.", en: "Live game between managers: the speed your friend picked is always shown next to yours." },
    ],
  },
  {
    version: "12.14.1",
    date: "2026-11-17",
    time: "21:08",
    items: [],
    fixes: [
      { tab: "market", pt: "Troca com a janela fechada: o acerto sai na hora e os dois jogadores mudam de clube quando a sua janela abrir. O seu jogador fica no elenco até lá.", en: "Swaps with the window closed: the deal is agreed now and both players change clubs when your window opens. Your player stays in the squad until then." },
    ],
  },
  {
    version: "12.14",
    date: "2026-11-17",
    time: "20:48",
    items: [
      { tab: "leagues", pt: "Copa Intercontinental todo dezembro: o campeão da Champions, o da Libertadores e os campeões da liga mais forte da Ásia, da África, da América do Norte e Central e da Oceania, num mata-mata em campo neutro com a chave real. Vale título, pontos de técnico e prêmio: €10M por participar, €15M por vitória e €25M pelo título.", en: "Intercontinental Cup every December: the Champions League winner, the Libertadores winner and the champions of the strongest league in Asia, Africa, North and Central America and Oceania, in a knockout on neutral ground with the real bracket. It counts as a title, gives manager points and prize money: €10M for taking part, €15M per win and €25M for the title." },
      { tab: "leagues", pt: "Aba Intercontinental em Ligas: os seis clubes, a chave com os placares e as edições anteriores.", en: "Intercontinental tab in Leagues: the six clubs, the bracket with the scores and past editions." },
    ],
  },
  {
    version: "12.13",
    date: "2026-11-17",
    time: "19:58",
    items: [
      { tab: "leagues", pt: "Champions e Liga Europa no formato novo: 36 clubes numa tabela única, 8 jogos cada contra adversários de 4 potes. Do 1º ao 8º vão direto às oitavas, do 9º ao 24º jogam um playoff de ida e volta, do 25º em diante estão fora. Oitavas, quartas e semis seguem uma chave fixa pela posição.", en: "Champions League and Europa League in the new format: 36 clubs in one table, 8 matches each against opponents from 4 pots. 1st to 8th go straight to the round of 16, 9th to 24th play a two-legged play-off, 25th and below are out. The round of 16, quarter-finals and semis follow a fixed bracket by position." },
      { tab: "leagues", pt: "Aba Continental: a tabela da fase de liga com as faixas, os jogos de cada rodada e o mata-mata.", en: "Continental tab: the league-phase table with its bands, the matches of each round and the knockout stage." },
    ],
    fixes: [
      { tab: "general", pt: "Mundos em andamento terminam a temporada continental atual em grupos; o formato novo começa na próxima.", en: "Worlds in progress finish the current continental season in groups; the new format starts with the next one." },
    ],
  },
  {
    version: "12.12.1",
    date: "2026-11-17",
    time: "19:05",
    items: [],
    fixes: [
      { tab: "market", pt: "Contraproposta: botões Mín e Máx ao lado do valor, na proposta da IA e na de outro técnico.", en: "Counter-offer: Min and Max buttons next to the fee, on AI bids and on offers from another manager." },
    ],
  },
  {
    version: "12.12",
    date: "2026-11-17",
    time: "18:22",
    items: [
      { tab: "market", pt: "Compra fora da janela: com a janela fechada você ainda fecha a compra de um jogador de clube da IA. A taxa é paga na hora e ele chega quando a sua janela abrir (até 5 por vez). Os acertos aparecem em Transferências, em \"Chegam na janela\".", en: "Buying outside the window: with your window closed you can still agree a deal for a player at an AI club. The fee is paid now and he joins when your window opens (up to 5 at a time). The deals are listed in Transfers under \"Joining when the window opens\"." },
      { tab: "match", pt: "Tela de substituições refeita: um campinho em pé à esquerda e o que cada aba faz à direita (troca de jogador, formação, tática e instruções), numa janela maior.", en: "The substitutions screen redone: an upright pitch on the left and each tab's controls on the right (player change, formation, tactics and instructions), in a larger window." },
      { tab: "squad", pt: "Base: marque vários jovens e promova ou dispense todos de uma vez.", en: "Academy: tick several youngsters and promote or release them all at once." },
      { tab: "squad", pt: "Elenco: uma faixa no topo diz o que o número da aba está contando (lesionados, suspensos, contratos acabando, pedidos de conversa), com o nome de cada jogador.", en: "Squad: a strip at the top says what the tab's number is counting (injured, suspended, contracts ending, talk requests), with each player's name." },
    ],
    fixes: [
      { tab: "squad", pt: "Amistosos contam para a adaptação dos recém-chegados, e a mensagem do amistoso mostra quantos jogos faltam.", en: "Friendlies count toward a new signing's settling, and the friendly message shows how many games are left." },
      { tab: "squad", pt: "Trabalho de mentalidade: os cartões dos traços ficaram alinhados, a lista diz se o ganho já vale nesta temporada e os jogadores da base também podem ser acompanhados.", en: "Mentality work: the trait cards line up, the list says whether the gain counts this season, and academy players can be followed too." },
      { tab: "formation", pt: "Formação livre: cada desenho guarda a própria escalação, como as formações prontas.", en: "Free formation: each shape keeps its own line-up, like the ready-made formations." },
      { tab: "scout", pt: "Relatórios de jovens: a nota compara o garoto com o que se espera para a idade, e não com os titulares.", en: "Youth reports: the grade compares the youngster with what is expected at his age, not with the starters." },
    ],
  },
  {
    version: "12.11",
    date: "2026-11-17",
    time: "20:30",
    items: [
      { tab: "manager", pt: "Loja de reações em Seu técnico: 12 reações novas para a resenha com os amigos, cada uma com som. Oito se compram com o dinheiro do técnico (pipoca, secador, choro, galinha, cartão vermelho, vuvuzela, bumbo e taça) e quatro saem por conquista (coroa, muralha, cofre e dado).", en: "Reactions shop in Your manager: 12 new reactions with sounds for teasing your friends. Eight are bought with the manager's money (popcorn, hair dryer, crying, chicken, red card, vuvuzela, bass drum and trophy) and four come from achievements (crown, wall, safe and dice)." },
    ],
  },
  {
    version: "12.10.1",
    date: "2026-11-17",
    time: "19:30",
    items: [],
    fixes: [
      { tab: "squad", pt: "Trabalho de mentalidade na ficha: cartões dos traços, o progresso do jogador até o próximo ganho e a lista de quem o auxiliar acompanha. Com o auxiliar cheio, dá para trocar um jogador por outro.", en: "Mentality work on the player page: trait cards, the player's progress to the next gain and the list of who the assistant works with. With the assistant full, you can swap one player for another." },
    ],
  },
  {
    version: "12.10",
    date: "2026-11-17",
    time: "17:30",
    items: [
      { tab: "club", pt: "Cinco cortes novos para o gramado do estádio: losango, listras largas, listras estreitas, listras no comprimento e xadrez diagonal.", en: "Five new mowing patterns for the stadium pitch: diamond, wide stripes, narrow stripes, lengthwise stripes and diagonal checker." },
      { tab: "match", pt: "Goleiro: uma defesa agora pode ser segura, espalmada para escanteio ou soltar a bola na área. Goleiro bom segura mais, e chute difícil é segurado menos.", en: "Keepers: a save can now be held, parried behind for a corner or spilled in the box. A good keeper holds more, and a hard shot is held less." },
    ],
  },
  {
    version: "12.9",
    date: "2026-11-17",
    time: "17:00",
    items: [
      { tab: "match", pt: "Jogo ao vivo entre técnicos: suas formações livres e as das escalações salvas aparecem na troca de formação e nos atalhos de tática.", en: "Live match between managers: your free formations and those of your saved line-ups show up in the formation change and the tactic shortcuts." },
      { tab: "friends", pt: "A reação Fogo virou Fogos, com um ícone novo e seis sons de fogos de artifício. A Risada ganhou mais três sons.", en: "The Fire reaction is now Fireworks, with a new icon and six firework sounds. The Laugh got three more sounds." },
      { tab: "friends", pt: "Sons das reações sem spam: um por vez, com 3 segundos entre eles, e depois de 5 sons em 30 segundos ficam mudos por 1 minuto.", en: "Reaction sounds without spam: one at a time, 3 seconds apart, and after 5 sounds in 30 seconds they go quiet for a minute." },
    ],
  },
  {
    version: "12.8.5",
    date: "2026-11-17",
    time: "16:33",
    items: [
      { tab: "friends", pt: "A reação Fogo agora toca fogos de artifício.", en: "The Fire reaction now plays fireworks." },
    ],
  },
  {
    version: "12.8.4",
    date: "2026-11-17",
    time: "12:00",
    items: [],
    fixes: [
      { tab: "development", pt: "Amistosos: quem ainda está em adaptação entra primeiro nas trocas do intervalo, e o jogo conta para a adaptação dele.", en: "Friendlies: players still settling in are the first to come on at half time, and the game counts for their settling." },
      { tab: "scout", pt: "Jovens de até 19 anos encontrados pelo olheiro recebem nota pelo potencial também, não só pelo nível de hoje contra os titulares.", en: "Youngsters up to 19 found by the scouts are graded on their potential too, not only on today's level against the starters." },
    ],
  },
  {
    version: "12.8.3",
    date: "2026-11-17",
    time: "11:30",
    items: [
      { tab: "squad", pt: "Histórico do clube: nas tabelas de artilheiros e de mais jogos, as colunas ficam na ordem jogos, gols e assistências, com o nome inteiro.", en: "Club history: the top scorers and most appearances tables show appearances, goals and assists in that order, with full names." },
      { tab: "formation", pt: "Formação de quem treina uma seleção: o seletor mostra o escudo e o nome do clube de um lado e a bandeira e o país do outro.", en: "Formation of a national team coach: the switch shows the club crest and name on one side and the flag and country on the other." },
    ],
    fixes: [
      { tab: "formation", pt: "Escalação salva e troca de formação mantêm exatamente os seus jogadores: um convocado pela seleção, lesionado ou suspenso fica na vaga (o jogo troca só no dia, se ele ainda não puder jogar), e voltar a uma formação traz a escalação que ela tinha.", en: "Saved line-ups and formation changes keep exactly your players: a player on national duty, injured or suspended keeps his slot (the match day swaps him only if he still cannot play), and going back to a formation brings back the line-up it had." },
      { tab: "general", pt: "Alguns jogadores novos apareciam com uma imagem errada no lugar do rosto; os rostos foram refeitos.", en: "Some new players showed a wrong picture instead of a face; the faces were redone." },
    ],
  },
  {
    version: "12.8.2",
    date: "2026-11-16",
    time: "20:46",
    items: [
      { tab: "match", pt: "Tela de substituições reorganizada: o campo fica sempre à esquerda e os controles de cada aba à direita; nas instruções, você escolhe o jogador clicando nele no campo.", en: "Substitutions screen reorganised: the pitch is always on the left and each tab's controls on the right; in instructions you pick the player by clicking him on the pitch." },
    ],
    fixes: [
      { tab: "match", pt: "Na partida, trocar de escalação salva também coloca cada jogador na posição que ela define, mesmo com a mesma formação.", en: "In a match, switching saved line-ups also puts each player in the position it sets, even with the same formation." },
    ],
  },
  {
    version: "12.8.1",
    date: "2026-11-16",
    time: "20:39",
    items: [
      { tab: "friends", pt: "Nova reação na resenha: a buzina, para zoar o amigo.", en: "New banter reaction: the horn, to tease a friend." },
    ],
  },
  {
    version: "12.8",
    date: "2026-11-16",
    time: "20:14",
    items: [
      { tab: "friends", pt: "Reações da resenha com ícones novos e som: palmas, labareda, risada e trombone triste, cada uma com o seu, para quem manda e para quem recebe.", en: "Banter reactions with new icons and sound: clapping, a flame, a laugh and a sad trombone, each its own, for whoever sends and receives it." },
      { tab: "friends", pt: "Som novo de mensagem no chat.", en: "New chat message sound." },
    ],
  },
  {
    version: "12.7.2",
    date: "2026-11-16",
    time: "19:04",
    items: [],
    fixes: [
      { tab: "general", pt: "O número numa aba do menu some quando você abre a aba e só volta se aparecer algo novo.", en: "The number on a menu tab goes away once you open the tab and only comes back for something new." },
    ],
  },
  {
    version: "12.7.1",
    date: "2026-11-16",
    time: "18:49",
    items: [],
    fixes: [
      { tab: "scout", pt: "Relatórios e Joias: ordene também por posição, jogador, clube e veredito, clicando no título da coluna.", en: "Reports and Gems: sort by position, player, club and verdict too, by clicking the column title." },
      { tab: "general", pt: "O número numa aba do menu agora diz o motivo: passe o mouse para ver, por exemplo, \"1 lesionado: B. Muniz\".", en: "The number on a menu tab now says why: hover it to see, for example, \"1 injured: B. Muniz\"." },
    ],
  },
  {
    version: "12.7",
    date: "2026-11-16",
    time: "21:40",
    items: [
      { tab: "general", pt: "As abas do menu mostram um número quando algo pede sua atenção: lesionados e contratos no Elenco, titular que não pode jogar na Formação, instalações abaixo de 50% no Clube, contratos da comissão, saldo negativo, janela fechando, propostas pelos seus jogadores e joias dos olheiros.", en: "The menu tabs show a number when something needs you: injuries and contracts in Squad, a starter who cannot play in Formation, facilities below 50% in Club, staff contracts, a negative balance, the window closing, offers for your players and the scouts' gems." },
      { tab: "scout", pt: "Lista de observados: ordene também por posição e situação.", en: "Shortlist: sort by position and status too." },
    ],
  },
  {
    version: "12.6.2",
    date: "2026-11-16",
    time: "21:23",
    items: [],
    fixes: [
      { tab: "formation", pt: "O jogo lembra o último time que você usou em cada formação. Uma escalação salva sem jogadores volta com esse time, cada um na posição em que estava.", en: "The game remembers the last team you used in each formation. A saved line-up with no players comes back with that team, everyone in the position he had." },
      { tab: "squad", pt: "Na base, marque vários jovens e dispense todos de uma vez.", en: "In the academy, tick several youngsters and release them all at once." },
    ],
  },
  {
    version: "12.6.1",
    date: "2026-11-16",
    time: "21:07",
    items: [],
    fixes: [
      { tab: "formation", pt: "Escalações salvas: usar uma mantém exatamente os jogadores que você salvou. Quem saiu do clube, está lesionado ou suspenso deixa a vaga vazia. Uma escalação sem jogadores salvos usa o seu time atual na formação dela, sem trocar ninguém.", en: "Saved line-ups: using one keeps exactly the players you saved. Anyone who left the club, is injured or suspended leaves the slot empty. A line-up with no saved players uses your current team in its formation, without swapping anyone." },
      { tab: "scout", pt: "Jovens sem clube encontrados pelos olheiros podem ser recusados, e os que passaram do prazo saem da lista.", en: "Club-less youngsters found by the scouts can be turned down, and those past their date leave the list." },
    ],
  },
  {
    version: "12.6",
    date: "2026-11-16",
    time: "20:55",
    items: [
      { tab: "squad", pt: "A aba Base mostra o treinador da base: quem é, o que fez na semana e quem ele indica para o time principal. Ele também pode fazer cursos para ganhar estrelas.", en: "The Academy tab shows the youth coach: who he is, what he did this week and who he recommends for the first team. He can also take courses to gain stars." },
      { tab: "squad", pt: "Metas para os jovens da base: escolha o OVR que ele deve alcançar em 3, 6 ou 12 meses e acompanhe se está no ritmo. A caixa de entrada avisa quando ele chega lá ou quando o prazo acaba.", en: "Goals for academy players: pick the OVR he should reach in 3, 6 or 12 months and follow whether he is on track. The inbox tells you when he gets there or when time runs out." },
      { tab: "market", pt: "Propostas pelos seus jogadores e propostas entre técnicos mostram quem é o jogador: rosto, posição, idade e, nos seus, o OVR.", en: "Offers for your players and offers between managers show who the player is: face, position, age and, for your own, the OVR." },
    ],
    fixes: [
      { tab: "formation", pt: "Usar uma escalação salva mantém exatamente os jogadores salvos. Quem saiu do clube deixa a vaga vazia, em vez de ser trocado sozinho.", en: "Using a saved line-up keeps exactly the saved players. Anyone who left the club leaves the slot empty instead of being swapped automatically." },
    ],
  },
  {
    version: "12.5.1",
    date: "2026-11-16",
    time: "20:25",
    items: [],
    fixes: [
      { tab: "market", pt: "A lista de jogadores livres ficou mais enxuta: quem tem 35 anos ou mais e passa 60 dias sem clube se aposenta, e quem tem de 30 a 34 sai da lista depois de 180 dias.", en: "The free agent list is leaner: players aged 35 or over who spend 60 days without a club retire, and players aged 30 to 34 leave the list after 180 days." },
    ],
  },
  {
    version: "12.5",
    date: "2026-11-16",
    time: "16:10",
    items: [
      { tab: "development", pt: "Os jogadores evoluem mais devagar em partidas e treinos, e os veteranos perdem nível um pouco mais rápido. As notas do mundo não sobem mais ano a ano. A base do clube segue no mesmo ritmo.", en: "Players develop more slowly through matches and training, and veterans lose level a little faster. Ratings across the world no longer climb year after year. The academy keeps the same pace." },
    ],
  },
  {
    version: "12.4",
    date: "2026-11-16",
    time: "14:43",
    items: [
      { tab: "manager", pt: "Quem treina uma seleção agora troca o cartão do Painel entre o clube e a seleção: ranking, metas, próximo jogo e atalhos para a seleção e a tática.", en: "A manager who coaches a national team can now switch the Dashboard card between his club and his national team: ranking, objectives, next game and shortcuts to the team and its tactics." },
      { tab: "manager", pt: "Na seleção, a opção \"Aberto a outras seleções\" deixa seleções com vaga fazerem proposta; aceitar uma troca de seleção. Dá para deixar a seleção pelo Painel também.", en: "On the national team, \"Open to other national teams\" lets teams with a vacancy make you an offer; accepting one switches team. You can also leave the national team from the Dashboard." },
      { tab: "manager", pt: "Cursos de idioma: o técnico aprende no máximo 2 idiomas além do dele. Para aprender um terceiro, escolha qual esquecer; ele é esquecido quando o curso termina.", en: "Language courses: the manager learns at most 2 languages besides his own. To learn a third, pick one to let go; it is forgotten when the course ends." },
      { tab: "development", pt: "Jogar fora de posição agora adapta o jogador aos poucos: parte da evolução das partidas vai para o que a vaga pede. É bem mais lento que treinar naquela posição.", en: "Playing out of position now slowly adapts a player: part of what he gains from matches goes to what that slot asks for. It is much slower than training at that position." },
      { tab: "general", pt: "Os saves ficaram bem mais leves: jogos antigos dos clubes do jogo guardam só o resultado e somem depois de um ano.", en: "Saves are much lighter: old games of the clubs run by the game keep only the result and are dropped after a year." },
    ],
    fixes: [
      { tab: "match", pt: "O resultado de um jogo de seleção mostra a posição certa de cada jogador.", en: "The result of a national team game shows each player's real position." },
      { tab: "stats", pt: "Aposentados antigos voltaram a mostrar a posição natural certa.", en: "Older retired players show their real natural position again." },
      { tab: "market", pt: "Jogadores livres que nunca jogaram uma partida oficial saem do mundo na virada, e a lista de livres não cresce mais sem parar.", en: "Free agents who never played an official game leave the world at the season change, so the free agent list no longer keeps growing." },
    ],
  },
  {
    version: "12.3.1",
    date: "2026-11-13",
    time: "20:15",
    items: [],
    fixes: [
      { tab: "match", pt: "Os bonecos da partida não ficam mais empilhados uns sobre os outros em escanteios, faltas e disputas: eles se afastam mais e ficam um pouco menores enquanto estão em grupo, voltando ao tamanho normal quando o grupo se desfaz. Só o desenho muda; o resultado do jogo é o mesmo.", en: "The match figures no longer pile on top of each other at corners, free kicks and scrambles: they move further apart and are drawn a little smaller while in a group, back to normal size when the group breaks up. Only the drawing changes; the result of the game is the same." },
    ],
  },
  {
    version: "12.3",
    date: "2026-11-13",
    time: "19:30",
    items: [
      { tab: "match", pt: "Os clubes controlados pelo jogo agora estudam o seu time. Eles olham o plano com que você começou os últimos 5 jogos oficiais (formação, estilo e instruções da equipe): quanto mais você repete, mais previsível fica.", en: "Clubs run by the game now study your team. They look at the plan you started your last 5 official games with (formation, style and team instructions): the more you repeat it, the more predictable you are." },
      { tab: "match", pt: "Um adversário que leu o seu plano vem preparado: muda o estilo de jogo para o que funciona melhor contra o seu e, com leitura alta, marca de perto o seu melhor atacante. Clubes grandes estudam mais que os pequenos. Não vale contra outros técnicos.", en: "An opponent that has read your plan comes prepared: it switches to the style that works best against yours and, with a high read, marks your best attacker closely. Big clubs study more than small ones. It does not apply against other managers." },
      { tab: "match", pt: "A prévia avisa quando o adversário estudou o seu time e o que ele espera. Com um analista de desempenho de 4 estrelas ou mais, ela também diz como o adversário deve jogar. O resultado mostra quando ele veio preparado.", en: "The preview tells you when the opponent has studied your team and what it expects. With a performance analyst of 4 stars or more, it also says how the opponent should play. The result shows when it came prepared." },
      { tab: "formation", pt: "A Formação mostra a leitura dos adversários (baixa, média ou alta). Mudar a formação, o estilo ou uma instrução da equipe de um jogo para outro baixa a leitura.", en: "Formation shows the opponents' read (low, medium or high). Changing the formation, the style or a team instruction from one game to the next lowers the read." },
      { tab: "staff", pt: "O analista de desempenho ganhou mais uma função: quanto melhor ele é, menos os adversários conseguem ler o seu plano.", en: "The performance analyst has one more job: the better he is, the less opponents can read your plan." },
    ],
  },
  {
    version: "12.2",
    date: "2026-11-13",
    time: "16:56",
    items: [
      { tab: "formation", pt: "Quem treina uma seleção agora tem a tela de Formação completa para ela: no topo da Formação, troque entre Clube e Seleção. Dá para arrastar os jogadores no campo, montar formação livre, mudar as instruções da equipe e de cada posição, escolher cobradores e jogadas ensaiadas e guardar escalações da seleção, separadas das do clube.", en: "A manager who coaches a national team now has the full Formation screen for it: at the top of Formation, switch between Club and National team. Drag players on the pitch, build a free formation, change the team and position instructions, pick set-piece takers and rehearsed routines and keep saved line-ups for the national team, apart from the club's." },
      { tab: "formation", pt: "A tática da seleção ficou mais fácil de achar: a prévia do jogo da seleção, o cartão do próximo jogo no Painel, o cartão Atenção (quando a seleção joga nos próximos 7 dias) e a tela Minha seleção levam direto para ela.", en: "The national team tactics are easier to find: the preview of a national game, the next-match card of the Dashboard, the Attention card (when the national team plays in the next 7 days) and the My national team screen take you straight there." },
      { tab: "leagues", pt: "Em Minha seleção, a tática aparece em resumo (formação, estilo e titulares) com o botão Tática da seleção. Usar a tática do clube copia também a formação livre e as instruções.", en: "In My national team, the tactics show as a summary (formation, style and starters) with the National team tactics button. Use the club tactics also copies the free formation and the instructions." },
      { tab: "match", pt: "No Resumo da partida ao vivo, a linha de chutes mostra o total e, entre parênteses, os chutes no gol. A tela de resultado ganhou a linha de finalizações no gol nos jogos novos.", en: "In the live match Summary, the shots line shows the total and, in brackets, the shots on target. The result screen has a shots on target line for new games." },
    ],
  },
  {
    version: "12.1.1",
    date: "2026-11-13",
    time: "16:16",
    items: [
      { tab: "squad", pt: "O treinador da base no comando monta a lista de convocados um dia antes do jogo do sub-21 ou do sub-19. Você vê a lista na véspera, na aba Base, e pode mudar; no dia do jogo ele não refaz o que você deixou.", en: "The youth coach in charge makes the call-up list a day before the under-21 or under-19 game. You see the list the day before, in the Academy tab, and can change it; on the game day he does not redo what you left." },
      { tab: "finances", pt: "Quando um técnico sai de um clube, os contratos de patrocínio daquele clube ficam guardados e continuam aparecendo na página de cada empresa, em Quem já patrocinou. Vale para as saídas a partir de agora.", en: "When a manager leaves a club, that club's sponsor contracts are kept and still show on each company's page, under Past deals. It applies to departures from now on." },
      { tab: "finances", pt: "A placa da Sturmlauf Sport foi repintada.", en: "The Sturmlauf Sport plate was repainted." },
    ],
  },
  {
    version: "12.1",
    date: "2026-11-13",
    time: "15:55",
    items: [
      { tab: "staff", pt: "Treinador da base: uma função nova na comissão, um por clube, contratado em Mercado, aba Comissão. Quanto mais estrelas, mais rápido os jovens da base evoluem no treino e nos jogos da base (até 8% a mais com 5 estrelas; sem ninguém na função, 4% a menos).", en: "Youth coach: a new staff role, one per club, hired in Transfers, Staff tab. The more stars, the faster the academy youngsters develop in training and in youth games (up to 8% more with 5 stars; with nobody in the role, 4% less)." },
      { tab: "staff", pt: "Em Equipe técnica, aba Responsabilidades, o bloco Base deixa o treinador da base cuidar das convocações e do treino da base. O padrão continua sendo você.", en: "In Staff, Responsibilities tab, the Academy block lets the youth coach look after the youth call-ups and the academy's training. The default is still you." },
      { tab: "squad", pt: "Com o treinador da base no comando: no dia de jogo do sub-21 ou do sub-19 ele convoca os jovens do elenco que jogam pouco, e toda segunda ajusta a intensidade e o foco do treino de cada jovem da base. O que ele faz aparece marcado na aba Base, e o que você escolher à mão ele não muda.", en: "With the youth coach in charge: on an under-21 or under-19 game day he calls up the squad's youngsters who play little, and every Monday he adjusts the intensity and each academy youngster's training focus. What he does is marked in the Academy tab, and what you pick by hand he does not change." },
      { tab: "finances", pt: "Página do patrocinador: clicar na placa de qualquer empresa (em Patrocínios, na prévia da partida, na página de um clube ou na caixa de entrada) abre a página dela, com a história da empresa, os clubes que ela patrocina hoje, os títulos, acessos e rebaixamentos dos clubes que a tiveram na camisa, os contratos já encerrados e o que ela tem com o seu clube: proposta, contrato, quanto já pagou e metas cumpridas.", en: "Sponsor page: clicking any company's plate (in Sponsors, in the match preview, on a club's page or in the inbox) opens its page, with the company's story, the clubs it sponsors today, the titles, promotions and relegations of the clubs that had it on the shirt, the contracts that already ended and what it has with your club: offer, contract, how much it has paid and goals met." },
      { tab: "finances", pt: "Cada empresa tem um jeito de fazer negócio, e a história dela dá a pista. Há as que pagam mais de fixo, as que pagam menos e prometem bônus maior, as que rompem o contrato por pouco, as fiéis que nunca rompem por meta perdida e sempre propõem renovar, as que cedem fácil na negociação, as que retiram a proposta se você pedir mais, e as que só assinam por três temporadas ou só por uma. O perfil aparece na página da empresa.", en: "Each company has its own way of doing business, and its story gives the hint. Some pay more fixed money, some pay less and promise a bigger bonus, some break the contract over little, the loyal ones never break it over a missed goal and always offer to renew, some give in easily when you negotiate, some withdraw the offer if you ask for more, and some only sign for three seasons or only for one. The profile shows on the company's page." },
      { tab: "club", pt: "A aba Clube mostra no topo os patrocinadores do seu clube: o máster, o fornecedor de material e as quatro placas, com as vagas livres marcadas. Cada placa leva à página da empresa.", en: "The Club tab shows your club's sponsors at the top: the main sponsor, the kit supplier and the four boards, with the free places marked. Each plate leads to the company's page." },
      { tab: "match", pt: "Quando um jogador se lesiona, o árbitro para o jogo. Depois que ele sai, o time que tinha a bola recomeça no lugar onde ela estava, com o jogador mais perto. Antes o lance seguia como se nada tivesse acontecido.", en: "When a player gets injured, the referee stops play. After he leaves, the side that had the ball restarts where it was, with its nearest player. Before, the move went on as if nothing had happened." },
    ],
    fixes: [
      { tab: "scout", pt: "Com as missões nas mãos do olheiro-chefe, todos os olheiros procuravam a mesma posição (um elenco com poucos goleiros só recebia relatórios de goleiro). Agora cada missão procura uma linha diferente: primeiro a que falta no elenco, depois as outras.", en: "With the missions in the chief scout's hands, every scout looked for the same position (a squad short of goalkeepers only got goalkeeper reports). Now each mission looks for a different line: first the one the squad lacks, then the others." },
    ],
  },
  {
    version: "12.0",
    date: "2026-11-13",
    time: "14:50",
    items: [
      { tab: "finances", pt: "Patrocinadores: o clube tem seis vagas (patrocinador máster, fornecedor de material e quatro placas de publicidade), e a receita comercial da semana passa a vir dos contratos que você assina. Em Finanças, na aba Patrocínios, cada vaga traz propostas de empresas com valor fixo por temporada, bônus por uma meta (posição na liga, copa, vaga continental, acesso, seguidores ou público) e duração de 1 a 3 temporadas. Você aceita, recusa ou negocia uma vez: a empresa pode subir o valor, manter ou retirar a proposta.", en: "Sponsors: the club has six slots (main sponsor, kit supplier and four advertising boards), and the weekly commercial income now comes from the contracts you sign. In Finances, on the Sponsors tab, each slot brings offers from companies with a fixed value per season, a bonus for a goal (league position, cup, continental place, promotion, followers or attendance) and a length of 1 to 3 seasons. You accept, decline or negotiate once: the company may raise the value, keep it or withdraw the offer." },
      { tab: "finances", pt: "Numa carreira nova o clube começa sem patrocinador: as propostas chegam no primeiro dia e vaga livre não rende. Se passarem 21 dias sem resposta, o diretor fecha a maior proposta de cada vaga livre. No fim da temporada a meta cumprida paga o bônus; quem cumpre recebe proposta de renovação melhor, e um rebaixamento ou uma meta muito longe faz a empresa sair. Em jogos já em andamento os patrocínios começam na próxima virada de temporada.", en: "In a new career the club starts without a sponsor: the offers arrive on the first day and an empty slot earns nothing. After 21 days without an answer, the director signs the highest offer of each empty slot. At the end of the season a met goal pays the bonus; who meets it gets a better renewal offer, and a relegation or a goal missed by far makes the company leave. In careers in progress sponsors start at the next season rollover." },
      { tab: "finances", pt: "Mais de mil empresas inventadas, de bancos e companhias aéreas a padarias e borracharias do bairro, cada uma com a sua placa pintada. Clubes pequenos recebem propostas de empresas locais do país; os grandes, de marcas nacionais e mundiais. O atrativo do clube (campanha, redes sociais, reputação do técnico e craques no elenco) muda o valor das propostas.", en: "Over a thousand invented companies, from banks and airlines to neighbourhood bakeries and tyre shops, each with its own painted plate. Small clubs get offers from local companies of their country; the big ones, from national and world brands. The club's appeal (league run, social media, the manager's reputation and stars in the squad) changes the value of the offers." },
      { tab: "match", pt: "As placas de LED do estádio mostram os patrocinadores do mandante, e a prévia da partida mostra o patrocinador máster de cada time.", en: "The stadium's LED boards show the home side's sponsors, and the match preview shows each team's main sponsor." },
      { tab: "club", pt: "A página de qualquer clube mostra o patrocinador máster dele.", en: "Any club's page shows its main sponsor." },
      { tab: "general", pt: "A caixa de mensagens da barra de baixo abre numa janela que você arrasta e redimensiona, sem tomar a tela toda.", en: "The inbox of the bottom bar opens in a window you drag and resize, without taking the whole screen." },
      { tab: "general", pt: "Menu na esquerda com letras menores: as abas principais um pouco maiores que as de dentro dos grupos.", en: "Left menu with smaller letters: the main tabs a little bigger than the ones inside the groups." },
      { tab: "squad", pt: "A janela de conversa com o jogador também escolhe o trabalho de mentalidade com o auxiliar (profissionalismo ou temperamento), sem precisar abrir a ficha dele.", en: "The talk window with a player also sets the mentality work with the assistant (professionalism or temperament), without opening his page." },
    ],
    fixes: [
      { tab: "match", pt: "Substituições na partida: um jogador na posição dele, ou numa que ele joga bem, não aparece mais como fora de posição.", en: "Substitutions in the match: a player in his position, or in one he plays well, no longer shows as out of position." },
    ],
  },
  {
    version: "11.2.1",
    date: "2026-11-13",
    time: "09:56",
    items: [
      { tab: "stats", pt: "Seguidores recalibrados com números reais das redes: Real Madrid e Barcelona no topo, Manchester United, PSG, Juventus e os grandes de cada país no lugar certo; no Brasil, Flamengo e Corinthians na frente. Clubes pequenos que apareciam entre os maiores do mundo voltaram ao tamanho deles. Jogos em andamento foram ajustados mantendo o que cada clube ganhou ou perdeu.", en: "Followers recalibrated with real social media figures: Real Madrid and Barcelona on top, Manchester United, PSG, Juventus and each country's big clubs in the right place; in Brazil, Flamengo and Corinthians lead. Small clubs that showed among the world's biggest are back to their size. Careers in progress were adjusted keeping what each club gained or lost." },
      { tab: "match", pt: "Substituições na partida: ao escolher um titular, o banco passa a listar primeiro quem é da posição dele, depois quem se adapta, com a nota de cada um naquela vaga, como na tela de Formação.", en: "Substitutions in the match: when you pick a starter, the bench now lists first who plays his position, then who adapts, with each one's level in that slot, as on the Formation screen." },
    ],
  },
  {
    version: "11.2",
    date: "2026-11-13",
    time: "09:31",
    items: [
      { tab: "match", pt: "Bonecos da partida redesenhados: corpo mais atlético e movimentos novos, como voleio, bicicleta, toque de letra, pedalada, roleta, domínio no peito, arrancada, postura de marcação e defesas novas do goleiro. Vale para a opção Bonecos; só o desenho muda.", en: "Match figures redrawn: a more athletic body and new moves, such as volley, bicycle kick, backheel, step-over, roulette, chest control, sprint, a marking stance and new keeper saves. For the Figures option; only the drawing changes." },
      { tab: "general", pt: "Menu do seu jeito: em Configurações → Menu você escolhe o menu em cima ou numa coluna à esquerda, muda a ordem das telas arrastando e cria seus próprios grupos. Quem não mexer continua com o menu de sempre.", en: "Your own menu: in Settings → Menu you pick the menu on top or in a column on the left, change the order of the screens by dragging and create your own groups. If you change nothing, the menu stays as it was." },
      { tab: "general", pt: "Configurações reorganizadas: janela mais larga, dividida em Geral, Partida, Visual, Som e Menu, sem aquela rolagem comprida.", en: "Settings reorganised: a wider window split into General, Match, Graphics, Sound and Menu, without the long scroll." },
      { tab: "formation", pt: "Jogadas ensaiadas: até 3 jogadas para escanteios e 3 para faltas cruzadas. Em cada uma você escolhe onde a bola vai (primeiro pau, marca do pênalti, segundo pau ou toque curto) e quantos sobem para a área. A cada cobrança o time usa uma delas.", en: "Rehearsed routines: up to 3 routines for corners and 3 for crossed free kicks. In each one you pick where the ball goes (near post, penalty spot, far post or short) and how many go up into the box. At each set piece the team uses one of them." },
      { tab: "formation", pt: "Escalações salvas: agora são seis. A, B e C aparecem na partida; D, E e F servem para testar. Dá para duplicar uma escalação e levar uma tática para outro jogo salvo com um código (exportar e importar).", en: "Saved line-ups: there are six now. A, B and C show in the match; D, E and F are for testing. You can duplicate a line-up and take a tactic to another save with a code (export and import)." },
      { tab: "scout", pt: "Missão de olheiro: escolha quais notas procurar (A, B, C, D, E). A janela de nova missão ficou organizada por posição, idade, nota e elenco.", en: "Scout mission: pick which grades to look for (A, B, C, D, E). The new mission window is now laid out by position, age, grade and squad." },
      { tab: "stats", pt: "Redes sociais: nova aba em Estatísticas com o ranking de seguidores (sua liga, seu país, mundo) e o momento do seu clube: em alta, estável ou em baixa pela campanha. Em alta a torcida anima um pouco a cada semana; em baixa, desanima.", en: "Social media: a new tab in Stats with the followers ranking (your league, your country, the world) and your club's moment: rising, steady or falling with the campaign. Rising, the fans cheer up a little every week; falling, they lose heart." },
      { tab: "finances", pt: "Patrocínio acompanha a torcida: na virada da temporada a receita comercial sobe ou cai com metade da variação dos seguidores, até 6% por temporada.", en: "Sponsorship follows the fans: at the season rollover the commercial income rises or falls with half the change in followers, up to 6% a season." },
      { tab: "development", pt: "Base mais lenta: a sessão de treino da base rende 80% do que rendia, os bônus do clube (comissão, CT, técnico) contam pela metade para quem está na base e o jogo de base rende 70%. O time principal não muda.", en: "Slower academy: an academy training session is worth 80% of what it was, the club's bonuses (staff, training ground, manager) count half for academy players and a youth game is worth 70%. The first team does not change." },
    ],
    fixes: [
      { tab: "match", pt: "A tela de resultado não pisca mais depois de um jogo da seleção, e não mostra posição errada para os jogadores da seleção.", en: "The result screen no longer blinks after a national team match, and no longer shows a wrong position for national team players." },
      { tab: "match", pt: "O botão do mapa na partida agora se chama Mapa de posse, o mesmo nome do painel.", en: "The map button in the match is now called Possession map, the same name as the panel." },
      { tab: "scout", pt: "Base cheia ao contratar um jovem de fora: aparece um atalho para a base, onde dá para dispensar jogadores.", en: "Academy full when signing a youngster from abroad: a shortcut to the academy shows up, where players can be released." },
      { tab: "manager", pt: "Lenda aposentada guarda a posição em que jogava. Vale para quem se aposentar daqui em diante.", en: "A retired legend keeps the position he played. This applies to players who retire from now on." },
    ],
  },
  {
    version: "11.1",
    date: "2026-11-12",
    time: "21:39",
    items: [
      { tab: "development", pt: "Base mais equilibrada: um jovem novo chega no máximo com nota 55 (62 se for um prodígio), em qualquer clube. Antes a nota da safra subia junto com a média do elenco, e num elenco cheio de garotos da base cada safra nascia mais forte que a anterior.", en: "A more balanced academy: a new youngster arrives rated 55 at most (62 for a prodigy), at any club. Before, the intake followed the squad's average, and in a squad full of academy graduates each intake was born stronger than the last." },
      { tab: "development", pt: "Evolução perto do topo: acima de nota 60 o jogador evolui cada vez mais devagar, até um décimo do ritmo em 72. Abaixo de 60 nada muda. Quem já passou disso não perde nada, só para de subir tão rápido.", en: "Development near the top: above a rating of 60 a player improves more and more slowly, down to a tenth of the pace at 72. Below 60 nothing changes. Players already past that lose nothing, they only stop climbing so fast." },
      { tab: "market", pt: "Valor de mercado: acima de €200 milhões o valor cresce bem mais devagar. Acabaram os jogadores de 18 anos valendo mais de €1 bilhão; a multa rescisória e o preço pedido acompanham.", en: "Market value: above €200 million the value grows much more slowly. No more 18-year-olds worth over €1 billion; the release clause and the asking price follow." },
      { tab: "squad", pt: "Nomes da base: um jovem novo não repete o sobrenome de ninguém do clube (elenco e base) nem o de jogadores conhecidos, e os jovens que completam o elenco na virada também ganham nome próprio.", en: "Academy names: a new youngster no longer repeats the surname of anyone at the club (squad and academy) or of well-known players, and the youngsters who fill the squad at the turn of the season get names of their own too." },
      { tab: "scout", pt: "O potencial mostrado de um jovem passou a seguir a mesma regra da evolução: não aparece mais potencial acima do topo do mundo.", en: "A youngster's displayed potential now follows the same rule as his development: no more potential shown above the top of the world." },
    ],
  },
  {
    version: "11.0",
    date: "2026-11-12",
    time: "21:30",
    items: [
      { tab: "squad", pt: "Inscritos: uma lista só de jogadores, com uma coluna por competição e uma caixa para marcar em cada uma. Não é mais preciso trocar de competição para ver quem está inscrito onde.", en: "Registration: one list of players with a column per competition and a box to tick in each. No more switching competitions to see who is registered where." },
      { tab: "squad", pt: "Base: a convocação para os jogos da base virou uma lista com posição, nacionalidade, idade, OVR e fôlego, e duas colunas de marcar (sub-21 e sub-19). Um botão salva as duas.", en: "Academy: the call-ups for the youth games are now one list with position, nationality, age, OVR and fitness, and two tick columns (under-21 and under-19). One button saves both." },
      { tab: "formation", pt: "As escalações salvas A, B e C podem ganhar um nome (o lápis ao lado de cada uma). O nome aparece também na troca de formação durante a partida.", en: "The saved line-ups A, B and C can be given a name (the pencil next to each). The name also shows when changing formation during a match." },
      { tab: "match", pt: "Partida ao vivo: a faixa embaixo do campo virou atalhos de tática. As três escalações salvas (A, B e C) aparecem com o nome; um clique troca formação, instruções e estilo, sem mexer em quem está em campo. Vale uma troca a cada 10 minutos de jogo; no intervalo libera de novo. A ficha do jogador com a bola saiu dali.", en: "Live match: the band under the pitch is now tactic shortcuts. The three saved line-ups (A, B and C) show with their names; one click changes formation, instructions and style, without touching who is on the pitch. One change every 10 game minutes; the break frees it again. The card of the player on the ball is gone from there." },
      { tab: "match", pt: "Partida ao vivo: botão Mapa de calor na mesma faixa, para abrir e fechar o mapa de posse.", en: "Live match: a Heat map button on the same band opens and closes the possession map." },
      { tab: "leagues", pt: "A ordem dos jogos de cada liga agora é sorteada a cada temporada. Antes a sequência de adversários se repetia de um ano para o outro. Vale a partir da próxima temporada de cada liga.", en: "The order of each league's fixtures is now drawn every season. Before, the run of opponents repeated from one year to the next. It applies from each league's next season." },
      { tab: "general", pt: "Novidades: cada item mostra entre colchetes a aba do jogo onde a mudança está, com uma cor por aba, e os itens de uma versão saem agrupados por aba.", en: "What's new: each item shows in brackets the tab of the game where the change is, one colour per tab, and the items of a version are grouped by tab." },
    ],
    fixes: [
      { tab: "match", pt: "Partida ao vivo: as suas formações (a livre e as das escalações salvas) não apareciam na troca de formação. Agora aparecem.", en: "Live match: your own formations (the free one and those of the saved line-ups) did not show when changing formation. They do now." },
      { tab: "squad", pt: "Inscritos: o contador de livres zerava depois de editar a lista à mão. Os jovens livres continuavam inscritos; só o número estava errado.", en: "Registration: the free-players counter dropped to zero after editing the list by hand. The free young players were still registered; only the number was wrong." },
    ],
  },
  {
    version: "10.9.3",
    date: "2026-11-12",
    time: "20:20",
    items: [],
    fixes: [
      { pt: "Partida ao vivo: a escalação e o resumo voltaram a ser as colunas fixas ao lado do campo, como antes da 10.9. Os trilhos saíram.", en: "Live match: the line-up and the summary are back as fixed columns beside the pitch, as before 10.9. The rails are gone." },
    ],
  },
  {
    version: "10.9.2",
    date: "2026-11-12",
    time: "20:17",
    items: [],
    fixes: [
      { pt: "Partida ao vivo: os trilhos da escalação e do resumo ficam encostados no estádio, não mais nos cantos da tela.", en: "Live match: the line-up and summary rails now sit next to the stadium, no longer at the corners of the screen." },
    ],
  },
  {
    version: "10.9.1",
    date: "2026-11-12",
    time: "20:11",
    items: [],
    fixes: [
      { pt: "Partida ao vivo: o estádio voltou a aparecer inteiro, com as arquibancadas no tamanho de antes. Na 10.9 as arquibancadas atrás dos gols tinham ficado grandes demais.", en: "Live match: the whole stadium is back in view, with the stands at their previous size. In 10.9 the stands behind the goals had become too big." },
    ],
  },
  {
    version: "10.9",
    date: "2026-11-12",
    time: "20:00",
    items: [
      { pt: "Partida ao vivo: a escalação e o resumo viraram trilhos nas bordas da tela. Passe o mouse num deles para abrir o painel inteiro, ou clique para manter aberto.", en: "Live match: the line-up and the summary became rails at the edges of the screen. Point at one to open the whole panel, or click to keep it open." },
    ],
  },
  {
    version: "10.8",
    date: "2026-11-12",
    time: "18:55",
    items: [
      { pt: "Coletivas: nova resposta para atacar a imprensa. O elenco gosta e a torcida também, a diretoria não. Pode render multa do seu bolso e, na segunda vez em 60 dias, um jogo de suspensão.", en: "Press conferences: a new answer to lash out at the press. The squad likes it and so do the fans, the board does not. It can cost a fine from your own pocket and, the second time in 60 days, a one-match ban." },
      { pt: "Coletivas: o diretor pode falar no seu lugar. Botão Mandar o diretor em cada convite, ou deixe a imprensa com ele em Equipe técnica, Responsabilidades. Ele responde em tom neutro: nada muda.", en: "Press conferences: the director can speak in your place. Send the director button on each invite, or leave the press to him in Coaching staff, Responsibilities. He answers in a neutral tone: nothing changes." },
    ],
  },
  {
    version: "10.7",
    date: "2026-11-12",
    time: "18:24",
    items: [
      { pt: "Comissão de confiança: marque até 3 profissionais da comissão. Quando você troca de clube, eles vão junto e assinam por 2 temporadas no clube novo.", en: "Trusted staff: mark up to 3 members of your staff. When you change clubs they go with you and sign for 2 seasons at the new club." },
      { pt: "Cursos da comissão: você paga do seu bolso um curso de 60 dias para um profissional de confiança e ele volta com meia estrela a mais. Enquanto estuda, ele fica fora e a função dele rende menos.", en: "Staff courses: you pay from your own pocket a 60-day course for a trusted professional and he comes back with half a star more. While he studies he is away and his role does less." },
      { pt: "Jogo ao vivo entre dois técnicos: dá para acelerar em 2x e 4x. A partida anda na menor velocidade escolhida, então só acelera quando os dois pedem.", en: "Live match between two managers: it can run at 2x and 4x. The match runs at the lower of the two choices, so it only speeds up when both ask." },
      { pt: "Propostas pelos seus jogadores: a proposta mostra quanto o clube pagou por ele, quando, e o valor de mercado de hoje.", en: "Bids for your players: the bid shows what the club paid for him, when, and his market value today." },
      { pt: "Rivais no Painel: reações e frases no jogo ao vivo de um amigo, direto no cartão, sem abrir a transmissão.", en: "Rivals on the Dashboard: reactions and phrases on a friend's live match, right on the card, without opening the broadcast." },
      { pt: "Liga de amigos: o jogo da seleção de um amigo também aparece ao vivo no cartão Rivais e na faixa de amigos, com as bandeiras e o placar.", en: "Friends' league: a friend's national team game also shows live on the Rivals card and the friends strip, with the flags and the score." },
      { pt: "Página do técnico: os bens que ele comprou aparecem na página dele, com os lendários em destaque.", en: "Manager page: what he bought shows on his page, with the legendary items highlighted." },
      { pt: "Equipe técnica: aviso no topo e no cartão quando o contrato de um profissional acaba em até 60 dias.", en: "Coaching staff: a notice at the top and on the card when a contract ends within 60 days." },
      { pt: "Olheiro: as tabelas de Joias e de Observados ordenam pela coluna. Clique no cabeçalho.", en: "Scouting: the Gems and Shortlist tables sort by column. Click the header." },
    ],
    fixes: [
      { pt: "Fim de tempo: o árbitro espera um ataque perto da área terminar antes de apitar. Antes o tempo acabava com o jogador na cara do gol.", en: "End of a half: the referee waits for an attack near the box to finish before the whistle. It used to end with a player through on goal." },
      { pt: "Escanteios: bem menos escanteios seguidos. O cruzamento do escanteio cortado pela defesa quase sempre virava outro escanteio.", en: "Corners: far fewer corners in a row. The corner's cross, when cleared by the defence, almost always turned into another corner." },
      { pt: "Drible: um jogador sozinho, sem companheiro por perto, só tenta o drible se dribla bem. Quem dribla mal segura a bola, chuta ou espera o apoio.", en: "Dribbling: a player on his own, with no teammate near, only tries the dribble if he is good at it. A poor dribbler keeps the ball, shoots or waits for support." },
      { pt: "Liga de amigos: o aviso Só falta você não aparece mais por cima da prévia, da partida e do resultado.", en: "Friends' league: the Only you left notice no longer shows over the match preview, the match and the result." },
      { pt: "Amigos ao vivo: a janela com os lances do jogo de um amigo ganhou o botão de fechar.", en: "Friends live: the window with the plays of a friend's match now has a close button." },
      { pt: "Estádio: os vendedores não passam mais por cima do mosaico da torcida.", en: "Stadium: the vendors no longer walk over the fans' mosaic." },
      { pt: "Painel: os últimos 5 jogos do clube não misturam mais os jogos da seleção.", en: "Dashboard: the club's last 5 games no longer mix in the national team's games." },
    ],
  },
  {
    version: "10.6.4",
    date: "2026-11-12",
    time: "14:06",
    items: [],
    fixes: [
      { pt: "Seleção numa liga de amigos: depois de jogar ao vivo pela seleção, a tela de resultado abre com o placar e os números do jogo. Antes ela mostrava um erro até o dia avançar.", en: "National team in a friends' league: after playing live for your national team, the result screen opens with the score and the match numbers. It used to show an error until the day advanced." },
      { pt: "Propostas de emprego: um clube satisfeito com o técnico não faz proposta. Clube com o cargo seguro (bem acima da meta da diretoria) ou que ganhou um título com o técnico atual no último ano fica com ele.", en: "Job offers: a club happy with its manager makes no offer. A club whose manager's job is secure (well above the board's target) or that won a title with him in the last year keeps him." },
      { pt: "Substituições na partida: o painel mostra quem ainda está em adaptação. No campo, um aperto de mão laranja com os jogos que faltam; no banco, o número em laranja depois do nome.", en: "Substitutions in the match: the panel shows who is still settling in. On the pitch, an orange handshake with the games left; on the bench, the number in orange after the name." },
      { pt: "Liga de amigos: o aviso Só falta você ficou pequeno, numa linha só, e não cobre mais os botões abaixo dele.", en: "Friends' league: the Only you left notice is small now, one line, and no longer covers the buttons under it." },
    ],
  },
  {
    version: "10.6.3",
    date: "2026-11-12",
    time: "12:08",
    items: [],
    fixes: [
      { pt: "Amistosos do diretor: a pré-temporada começa mais cedo. O diretor marca amistosos nos sábados livres a partir de oito semanas antes do primeiro jogo oficial (eram seis).", en: "Director's friendlies: the pre-season starts earlier. The director arranges friendlies on the free Saturdays from eight weeks before the first official game (it was six)." },
    ],
  },
  {
    version: "10.6.2",
    date: "2026-11-12",
    time: "11:51",
    items: [],
    fixes: [
      { pt: "Escudos: mais 89 clubes ganharam escudo, entre eles Legia, Pogoń, Śląsk, Zagłębie, APOEL, Omonia, Anorthosis, Partizan, Levski, HJK, St. Gallen, Vaduz, Hapoel Tel Aviv, Hapoel Beer Sheva e Ternana. Os times reservas russos usam o escudo do time principal. Agora 1250 dos 1273 clubes têm escudo.", en: "Crests: 89 more clubs got their crest, among them Legia, Pogoń, Śląsk, Zagłębie, APOEL, Omonia, Anorthosis, Partizan, Levski, HJK, St. Gallen, Vaduz, Hapoel Tel Aviv, Hapoel Beer Sheva and Ternana. The Russian reserve sides wear the first team's crest. 1250 of the 1273 clubs now have a crest." },
      { pt: "Formação: o jogador recém-chegado mostra quantos jogos faltam para ele se adaptar ao clube. No campo, ao lado do fôlego; na lista de titulares e reservas, um número em laranja depois do nome; e na ficha ao passar o mouse, a linha Adaptação com os jogos feitos e os que faltam.", en: "Formation: a new signing shows how many games he still needs to settle at the club. On the pitch, next to his fitness; in the starters and bench lists, an orange number after the name; and on the hover card, the Settling in line with the games played and the games left." },
    ],
  },
  {
    version: "10.6.1",
    date: "2026-11-12",
    time: "11:06",
    items: [],
    fixes: [
      { pt: "Seleções: nos jogos de seleção, cada lado aparece com a bandeira do país no lugar do escudo (antes era um escudo genérico), na partida ao vivo, na prévia, no resultado e no próximo jogo do Painel.", en: "National teams: in a national team's game each side shows its country's flag where the crest goes (it used to be a generic shield), in the live match, the preview, the result and the next match of the Dashboard." },
      { pt: "Amistoso de seleção: a linha abaixo do placar diz só Amistoso, sem o número interno da rodada (aparecia \"Rodada 187\").", en: "National team friendly: the line under the score just says Friendly, without the internal round number (it showed \"Matchday 187\")." },
    ],
  },
  {
    version: "10.6",
    date: "2026-11-12",
    time: "10:19",
    items: [
      { pt: "Celular: o jogo pode ser instalado como aplicativo. Em Configurações, no bloco Aplicativo, toque em Instalar o jogo (no iPhone e no iPad: abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início). Instalado, ele abre em tela cheia e deitado, sem as barras do navegador, com um ícone na tela inicial.", en: "Phone: the game can be installed as an app. In Settings, in the App block, tap Install the game (on an iPhone or iPad: open it in Safari, tap Share and then Add to Home Screen). Installed, it opens full screen and on its side, without the browser's bars, with an icon on the home screen." },
      { pt: "Sem instalar, também dá para jogar em tela cheia no navegador: um botão novo na barra de baixo no celular, uma opção em Configurações e um botão na tela que pede para girar o aparelho. No Android o jogo já vira para o lado.", en: "Without installing, you can also play full screen in the browser: a new button in the bottom bar on a phone, an option in Settings and a button on the screen that asks you to turn the device. On Android the game turns on its side by itself." },
    ],
  },
  {
    version: "10.5",
    date: "2026-11-11",
    time: "21:45",
    items: [
      { pt: "Fim de temporada: a tela que fecha a temporada virou um relatório do seu clube. Mostra a posição final e os pontos, vitórias, empates e derrotas, gols, até onde o time foi na copa e na continental, o público em casa, o dinheiro do ano (receitas, despesas, prêmios, bilheteria, folha e resultado), o mercado (contratações, vendas, gasto, recebido, maior compra e maior venda) e os destaques do elenco: artilheiro, mais assistências, melhor nota e quem mais jogou.", en: "End of season: the screen that closes the season is now a report of your club. It shows the final position and points, wins, draws and defeats, goals, how far the team went in the cup and the continental competition, the home crowd, the money of the year (income, expenses, prizes, gate, wages and the result), the transfers (signings, sales, spent, received, biggest signing and biggest sale) and the squad's highlights: top scorer, most assists, best rating and most games." },
      { pt: "Cada título da temporada aparece com um troféu pintado (liga, copa e continental), e o fundo da tela muda com a temporada: festa com fogos quando há título ou acesso, fim de tarde numa temporada normal e chuva quando a meta não foi cumprida ou o time caiu.", en: "Each title of the season comes with a painted trophy (league, cup and continental), and the backdrop changes with the season: fireworks for a title or a promotion, a late afternoon for an ordinary season and rain when the objective was missed or the team went down." },
      { pt: "A partir da próxima virada, o relatório também diz se a meta da diretoria foi cumprida.", en: "From the next season change on, the report also says whether the board's objective was met." },
    ],
  },
  {
    version: "10.4.3",
    date: "2026-11-11",
    time: "21:17",
    items: [],
    fixes: [
      { pt: "Elenco: quando vários emprestados voltavam ao clube de origem no mesmo dia, os jovens que entravam para completar o elenco saíam repetidos, e a lista do Elenco mostrava o mesmo jogador várias vezes. Corrigido, e os elencos afetados foram consertados.", en: "Squad: when several loaned players went back to their clubs on the same day, the youngsters brought in to fill the squad came out duplicated, and the Squad list showed the same player several times. Fixed, and the affected squads were repaired." },
    ],
  },
  {
    version: "10.4.2",
    date: "2026-11-11",
    time: "21:03",
    items: [],
    fixes: [
      { pt: "Olheiro: parar o mouse no nome de um jogador nas listas de Relatórios, Joias e Observados abre a ficha dele com os atributos, como já acontecia na busca.", en: "Scout: resting the mouse on a player's name in the Reports, Gems and Shortlist lists opens his card with the attributes, as the search already did." },
    ],
  },
  {
    version: "10.4.1",
    date: "2026-11-11",
    time: "20:57",
    items: [],
    fixes: [
      { pt: "Olheiro: os filtros da busca ficam em três linhas alinhadas (nome, posição, liga e nacionalidade; idade, OVR, potencial e valor; nota do olheiro).", en: "Scout: the search filters sit in three aligned rows (name, position, league and nationality; age, OVR, potential and value; scout grade)." },
      { pt: "Olheiro: na lista de relatórios, um jovem sem clube não tinha estrela e nada dizia por quê. Agora a linha dele mostra \"Contratar para a base\", que leva à aba Joias.", en: "Scout: in the reports list, a youngster without a club had no star and nothing said why. His row now shows \"Sign for the academy\", which leads to the Gems tab." },
    ],
  },
  {
    version: "10.4",
    date: "2026-11-11",
    time: "20:41",
    items: [
      { pt: "Partida ao vivo: jogadores que ficavam um em cima do outro agora aparecem lado a lado. Quando dois ou mais se juntam, cada um é desenhado um pouco afastado, e ninguém some atrás de outro. O jogo em si não muda.", en: "Live match: players who used to sit on top of each other now show side by side. When two or more bunch up, each one is drawn slightly apart, and nobody disappears behind another. The game itself does not change." },
    ],
  },
  {
    version: "10.3",
    date: "2026-11-11",
    time: "19:43",
    items: [
      { pt: "Partida ao vivo: arquibancada mais cheia. As fileiras de torcedores ficam juntas, sem a fileira vazia entre elas, os torcedores são um pouco maiores e um bom público enche o estádio na tela.", en: "Live match: fuller stands. The rows of fans sit close together, without the empty row between them, the fans are a little bigger and a good crowd fills the ground on screen." },
    ],
  },
  {
    version: "10.2",
    date: "2026-11-11",
    time: "19:20",
    items: [
      { pt: "Partida ao vivo: os bonecos dos jogadores ficaram maiores e mais nítidos, com um anel fino na cor do uniforme no chão no lugar do brilho. Time de uniforme escuro ganha o anel na segunda cor do clube, para não sumir no gramado.", en: "Live match: the player figures are bigger and sharper, with a thin ring in the kit colour on the ground in place of the glow. A side in a dark kit gets the ring in the club's second colour, so it does not vanish on the grass." },
    ],
  },
  {
    version: "10.1.1",
    date: "2026-11-11",
    time: "19:00",
    items: [],
    fixes: [
      { pt: "Olheiros: as tabelas de Relatórios, Joias e Observados seguem o padrão da busca: posição colorida na frente, bandeira, nome com as etiquetas na mesma linha, escudo do clube e nível em destaque.", en: "Scouting: the Reports, Gems and Shortlist tables follow the search layout: coloured position first, flag, name with its labels on one line, club crest and the level badge." },
    ],
  },
  {
    version: "10.1",
    date: "2026-11-11",
    time: "18:50",
    items: [
      { pt: "Partida ao vivo: a lista de lances mostra também os chutes defendidos e para fora, e o número de passes conta todos os tipos (curtos, lançamentos, cruzamentos e bolas em profundidade).", en: "Live match: the event list also shows shots saved and off target, and the pass count includes every kind (short, long balls, crosses and through balls)." },
      { pt: "Conversar também com o jogador emprestado ao seu clube: elogiar, cobrar, dar uma dura ou desafiar. Uma dura que dá errado só baixa a moral dele.", en: "Talk to a player on loan at your club too: praise, demand, give him a rocket or challenge him. A rocket that goes wrong only lowers his morale." },
    ],
    fixes: [
      { pt: "Partida ao vivo: a faixa do jogador embaixo do campo não fica mais vazia entre um toque e outro, e os botões do mapa de posse cabem numa linha.", en: "Live match: the player band under the pitch no longer goes empty between touches, and the possession map buttons fit on one line." },
    ],
  },
  {
    version: "10.0.1",
    date: "2026-11-11",
    time: "18:40",
    items: [],
    fixes: [
      { pt: "Os botões das mensagens abertas pelo rodapé trocam a tela sem recarregar o jogo (a rádio continua tocando).", en: "The buttons of a message opened from the footer change the screen without reloading the game (the radio keeps playing)." },
    ],
  },
  {
    version: "10.0",
    date: "2026-11-11",
    time: "18:22",
    items: [
      { pt: "Conversas com jogadores: duas respostas novas. \"Dar uma dura\" pode subir muito a moral de um profissional ou fazer um cabeça quente explodir, e um já revoltado pode até romper o contrato e sair livre. \"Desafio com prêmio\" promete um bônus se ele jogar bem nos próximos 5 jogos.", en: "Player talks: two new answers. \"Give him a rocket\" can lift a professional's morale a lot or make a hothead blow up, and one already furious may even break his contract and leave for free. \"Challenge with a bonus\" promises a bonus if he plays well in the next 5 matches." },
    ],
  },
  {
    version: "9.9",
    date: "2026-11-11",
    time: "18:07",
    items: [
      { pt: "Jogador emprestado ao seu clube: a ficha mostra o contrato com o clube dele, quanto você paga e o que dá para tentar. Dá para comprá-lo do clube dono (o empréstimo acaba e ele fica) ou assinar um pré-contrato.", en: "Player on loan at your club: his page shows the contract with his own club, what you pay and what you can try. You can buy him from his club (the loan ends and he stays) or sign a pre-contract." },
      { pt: "Olheiros: a busca, os relatórios, as joias e os observados mostram o que dá para fazer com cada jogador (à venda, empréstimo, pré-contrato, livre).", en: "Scouting: search, reports, gems and the shortlist show what you can do with each player (for sale, loan, pre-contract, free)." },
    ],
  },
  {
    version: "9.8",
    date: "2026-11-11",
    time: "17:50",
    items: [
      { pt: "Jogo no celular deitado: barras mais baixas, abas só com ícone e telas mais compactas. Em pé, o jogo pede para girar o celular.", en: "Play on a phone lying down: slimmer bars, icon-only tabs and more compact screens. Held upright, the game asks you to turn the phone." },
      { pt: "Partida no celular: placar e controles numa linha, o campo ocupa a tela e a escalação e o resumo abrem por botões.", en: "Match on a phone: score and controls on one row, the pitch fills the screen and the line-up and summary open from buttons." },
    ],
  },
  {
    version: "9.7",
    date: "2026-11-11",
    time: "21:40",
    items: [
      { pt: "Jogo ao vivo entre dois técnicos: agora dá para reclamar com o árbitro, e o cartão de um aparece para o outro (expulso, o auxiliar assume).", en: "Live match between two managers: you can now complain to the referee, and one manager's card shows to the other (sent off, the assistant takes over)." },
      { pt: "Faixa de amigos na partida: acende em vermelho quando um amigo é expulso no jogo dele.", en: "Friends' strip in the match: it lights up red when a friend is sent off in his game." },
    ],
    fixes: [
      { pt: "Jogo de seleção ao vivo entre dois técnicos: o resultado agora é gravado no fim da partida.", en: "Live national game between two managers: the result is now stored at full time." },
    ],
  },
  {
    version: "9.6.4",
    date: "2026-11-11",
    time: "21:10",
    items: [],
    fixes: [
      { pt: "Clubes clicáveis em mais lugares: Painel (próximo jogo e tabela da liga), Estatísticas, Prêmios, ranking de técnicos e Seleções.", en: "Clickable clubs in more places: Dashboard (next match and league table), Statistics, Awards, managers' ranking and National teams." },
    ],
  },
  {
    version: "9.6.3",
    date: "2026-11-11",
    time: "20:50",
    items: [],
    fixes: [
      { pt: "Liga de amigos e cartão Rivais: os nomes dos clubes (e os placares) abrem a página do clube, e o nome do amigo abre o perfil dele.", en: "Friends' league and Rivals card: club names (and scores) open the club page, and a friend's name opens his profile." },
      { pt: "Rosto do técnico: um avatar com traços sorteados também ganha o rosto pintado.", en: "Manager face: an avatar with traits left to chance also gets the painted face." },
    ],
  },
  {
    version: "9.6.2",
    date: "2026-11-11",
    time: "20:20",
    items: [],
    fixes: [
      { pt: "Cursos: o curso em andamento mostra quanto já foi feito, em porcentagem e numa barra.", en: "Courses: the course in progress shows how much is done, as a percentage and a bar." },
    ],
  },
  {
    version: "9.6.1",
    date: "2026-11-11",
    time: "20:05",
    items: [],
    fixes: [
      { pt: "Cursos: com um curso em andamento a tela avisa até quando ele vai, e os idiomas ficam em colunas alinhadas.", en: "Courses: with a course in progress the screen says when it ends, and the languages line up in columns." },
      { pt: "Base e Equipe técnica: as listas de escolha dentro das tabelas abrem inteiras, sem ficar cortadas.", en: "Academy and Coaching staff: the pick lists inside the tables open in full instead of being cut off." },
      { pt: "Elenco: o escudo do clube alinhado com o título.", en: "Squad: the club crest lined up with the title." },
    ],
  },
  {
    version: "9.6",
    date: "2026-11-11",
    time: "19:30",
    items: [
      {
        pt: "Jogo ao vivo entre amigos também com as seleções: quando você e um amigo treinam as duas seleções de um jogo, a prévia oferece Jogar ao vivo ou Simular, como nos jogos de clube.",
        en: "Live matches between friends for national teams too: when you and a friend coach both national teams of a game, the preview offers Play live or Simulate, as in club games.",
      },
    ],
  },
  {
    version: "9.5",
    date: "2026-11-11",
    time: "17:40",
    items: [
      {
        pt: "Amistoso com amigo: no cartão Rivais, \"Marcar amistoso\" escolhe o primeiro dia livre para os dois clubes. O amigo aceita pela caixa de entrada, e o jogo sai simulado no dia, sem contar em nada oficial, como os amistosos do diretor.",
        en: "Friendly with a friend: on the Rivals card, \"Set up a friendly\" picks the first day free for both clubs. Your friend accepts in the inbox, and the game is simulated on the day, counting for nothing official, like the director's friendlies.",
      },
    ],
  },
  {
    version: "9.4.1",
    date: "2026-11-11",
    time: "16:45",
    items: [],
    fixes: [
      {
        pt: "Loja do estádio: cada item aparece num estádio visto de cima, com o mosaico erguido pela torcida no fundo da casa e a faixa na beira do campo. Os efeitos agora são animados (bandeiras, sinalizadores com fumaça, fogos, o mosaico que acende no gol) e o mosaico dos títulos não fica mais só azul.",
        en: "Stadium shop: each item shows in a stadium seen from above, the mosaic held up by the home fans in their end and the banner along the pitch. The effects are animated now (flags, flares with smoke, fireworks, the mosaic lighting up on a goal) and the titles mosaic is no longer plain blue.",
      },
    ],
  },
  {
    version: "9.4",
    date: "2026-11-11",
    time: "16:20",
    items: [
      {
        pt: "Troca de jogadores: na proposta a um clube da IA, ofereça um jogador seu mais ou menos dinheiro (ou só a troca). O clube conta seu jogador pelo valor de mercado, 20% menos se não precisa da posição dele.",
        en: "Player swaps: in an offer to an AI club, put one of your players in the deal plus or minus money (or a straight swap). The club counts your player at his market value, 20% less if it doesn't need his position.",
      },
    ],
  },
  {
    version: "9.3",
    date: "2026-11-11",
    time: "15:32",
    items: [
      {
        pt: "Idiomas do técnico: ele fala a língua do seu país, e clubes de países onde não fala a língua mandam metade das propostas. Um curso de idioma custa €150 mil e leva cerca de 3 meses (Seu técnico → Cursos).",
        en: "Manager languages: he speaks his country's language, and clubs from countries where he doesn't send half as many offers. A language course costs €150k and takes about 3 months (Your manager → Courses).",
      },
      {
        pt: "Licenças A (€100 mil) e Pro (€400 mil): somam até 3 pontos de reputação.",
        en: "A Licence (€100k) and Pro Licence (€400k): up to 3 reputation points.",
      },
      {
        pt: "Técnico ídolo: onde você ficou 4 temporadas ou ganhou um título, os clubes do mesmo país mandam mais propostas.",
        en: "Idol manager: where you stayed 4 seasons or won a title, clubs from the same country send more offers.",
      },
    ],
  },
  {
    version: "9.2",
    date: "2026-11-11",
    time: "14:49",
    items: [
      {
        pt: "Prestígio do jogador: três barras de 0 a 10 na ficha, com a torcida (notas, gols e tempo no clube), no clube (papel no elenco, ídolos e lendas) e no mundo (ranking e prêmios). Mudam toda segunda e mexem até 15% no valor de mercado.",
        en: "Player standing: three 0–10 bars on the player page, with the fans (ratings, goals and time at the club), at the club (squad role, idols and legends) and in the world (ranking and awards). They change every Monday and move market value by up to 15%.",
      },
    ],
  },
  {
    version: "9.1.2",
    date: "2026-11-11",
    time: "12:06",
    items: [],
    fixes: [
      {
        pt: "Loja do estádio: as miniaturas dos mosaicos aparecem coloridas. Clubes de cor clara ganham uma segunda cor escura no mosaico e na faixa, que antes sumiam no branco.",
        en: "Stadium shop: the mosaic thumbnails show in colour. Light-coloured clubs get a dark second colour on the mosaic and banner, which used to vanish into white.",
      },
    ],
  },
  {
    version: "9.1.1",
    date: "2026-11-11",
    time: "12:01",
    items: [],
    fixes: [
      {
        pt: "Os enfeites do estádio ganharam uma aba própria, Estádio, com a escolha do mosaico e da faixa e a loja juntas; saíram de Bens e do Perfil.",
        en: "The stadium decorations got their own tab, Stadium, with the mosaic and banner choice and the shop together; they left Belongings and Profile.",
      },
    ],
  },
  {
    version: "9.1",
    date: "2026-11-11",
    time: "11:47",
    items: [
      {
        pt: "Loja de enfeites do estádio na aba Bens: 12 desenhos novos de mosaico (coração, leão, águia, castelo e outros), faixas em xadrez, risca de giz e setas, bandeiras nas laterais e sinalizadores em todo jogo em casa. Pagos com o dinheiro do técnico, ficam com ele de clube em clube e contam para a fama.",
        en: "Stadium decorations shop in the Belongings tab: 12 new mosaic designs (heart, lion, eagle, castle and more), check, pinstripe and chevron banners, flags on the side stands and flares at every home game. Paid with the manager's money, they stay with him from club to club and count for his fame.",
      },
      {
        pt: "Peças lendárias: o mosaico dos títulos (uma estrela por título de liga seu no clube), o mosaico nas duas pontas, fogos na entrada dos times e o mosaico que acende a cada gol em casa.",
        en: "Legendary pieces: the titles mosaic (one star for each of your league titles at the club), the mosaic at both ends, fireworks as the teams walk out and the mosaic that lights up at every home goal.",
      },
    ],
  },
  {
    version: "9.0.1",
    date: "2026-11-11",
    time: "11:29",
    items: [],
    fixes: [
      {
        pt: "As imagens dos bens antigos do técnico foram repintadas no mesmo nível das novas.",
        en: "The pictures of the manager's older belongings were repainted to match the new ones.",
      },
      {
        pt: "Ficha do jogador: o campinho de posições tem gramado pintado e posições grandes e legíveis; natural e adequada têm cores diferentes.",
        en: "Player page: the position pitch has painted grass and big readable positions; natural and suited have different colours.",
      },
      {
        pt: "Seu técnico: os números do topo ficam em quatro cartões alinhados, sem o vão no meio.",
        en: "Your manager: the numbers at the top sit in four aligned cards, without the gap in the middle.",
      },
    ],
  },
  {
    version: "9.0",
    date: "2026-11-11",
    time: "11:12",
    items: [
      {
        pt: "Seis bens novos para o técnico: helicóptero, haras de cavalos de corrida, carros clássicos, restaurante, ilha particular e franquia esportiva.",
        en: "Six new belongings for the manager: helicopter, racehorses, classic cars, restaurant, private island and a sports franchise.",
      },
      {
        pt: "Todo bem ganhou um nível lendário, que custa uma fortuna: do palácio histórico de €120M à liga inteira de €2 bilhões. Quem tem um ganha um selo dourado na página do técnico.",
        en: "Every belonging has a legendary level that costs a fortune: from a €120M historic palace to a whole €2 billion league. Owning one puts a gold seal on the manager's page.",
      },
      {
        pt: "Olheiro: os filtros prontos ficam abaixo dos atributos, em grupos com ícones coloridos, e há filtros novos: top 25 do mundo, grande fase, prodígio, criados por técnicos e lendas.",
        en: "Scouting: the ready-made filters sit below the attributes, in groups with coloured icons, with new ones: world top 25, great form, prodigy, created by managers and legends.",
      },
    ],
    fixes: [
      {
        pt: "No resultado da partida, o nome de cada artilheiro abre a ficha dele.",
        en: "On the match result, each scorer's name opens his page.",
      },
    ],
  },
  {
    version: "8.9.42",
    date: "2026-11-11",
    time: "10:49",
    items: [],
    fixes: [
      {
        pt: "Na Sua liga, o nome de cada técnico em Membros, Classificação e Rivais abre a página dele.",
        en: "In Your league, each manager's name in Members, Standings and Rivals opens his page.",
      },
    ],
  },
  {
    version: "8.9.41",
    date: "2026-11-11",
    time: "10:43",
    items: [
      {
        pt: "De vez em quando a biografia de um técnico ganha uma frase provocativa sobre a carreira dele: demissões, jejum de títulos, cartões, o avião particular. São 50, e cada técnico tem sempre a mesma.",
        en: "Now and then a manager's bio gets a cheeky line about his career: sackings, title droughts, cards, the private jet. There are 50, and each manager always gets the same one.",
      },
    ],
  },
  {
    version: "8.9.40",
    date: "2026-11-11",
    time: "10:37",
    items: [
      {
        pt: "Todo técnico sem biografia ganha uma escrita a partir da carreira: clube, temporadas, títulos e o maior destaque. Ela muda com a carreira e some quando o técnico escreve a própria.",
        en: "Every manager without a bio gets one written from his career: club, seasons, titles and his biggest highlight. It changes with the career and gives way when the manager writes his own.",
      },
    ],
  },
  {
    version: "8.9.39",
    date: "2026-11-11",
    time: "10:31",
    items: [
      {
        pt: "Os bens do técnico dão fama: somam até 5 pontos de reputação, o que traz mais propostas de emprego, e jogadores ambiciosos pedem um pouco menos para assinar com ele. A fama aparece na aba Bens e na página do técnico.",
        en: "The manager's belongings bring fame: up to 5 reputation points, which bring more job offers, and ambitious players ask a little less to sign. Fame shows in the Belongings tab and on the manager's page.",
      },
    ],
    fixes: [
      {
        pt: "A biografia tem um botão de salvar logo abaixo do texto.",
        en: "The bio has its own save button right below the text.",
      },
    ],
  },
  {
    version: "8.9.38",
    date: "2026-11-11",
    time: "10:20",
    items: [
      {
        pt: "A loja do técnico virou abas no topo da tela: Jogadores, Lendas do clube e Bens, sem precisar rolar a página.",
        en: "The manager's shop is now tabs at the top of the screen: Players, Club legends and Belongings, no more scrolling.",
      },
      {
        pt: "No Perfil, o técnico escreve uma biografia, que aparece na página dele, e vê as últimas conquistas abaixo da foto.",
        en: "In Profile, the manager writes a bio, shown on his page, and sees his latest achievements under the photo.",
      },
    ],
  },
  {
    version: "8.9.37",
    date: "2026-11-11",
    time: "10:08",
    items: [
      {
        pt: "Na partida, a aba de formação mostra também as suas: a formação livre salva e as formações das escalações A, B e C.",
        en: "In the match, the formation tab also lists your own: the saved free formation and the formations of lineups A, B and C.",
      },
    ],
    fixes: [
      {
        pt: "Renovar um jogador agora conta os anos a partir de hoje: um jovem com dois anos de contrato pode renovar por cinco.",
        en: "Renewing a player now counts the years from today: a young player with two years left can renew for five.",
      },
      {
        pt: "O nome e o rosto do técnico no Painel abrem a página dele, e os botões levam às abas novas da tela do técnico.",
        en: "The manager's name and face on the Dashboard open his page, and the buttons lead to the manager screen's new tabs.",
      },
      {
        pt: "Cores da roleta de lendas: comum branca, rara azul, épica verde, lendária dourada e ícone dourada com brilho.",
        en: "Legend roulette colours: common white, rare blue, epic green, legendary gold and icon shining gold.",
      },
    ],
  },
  {
    version: "8.9.36",
    date: "2026-11-11",
    time: "09:56",
    items: [
      {
        pt: "Tudo do seu técnico numa tela só, aberta pelo rosto dele na barra de cima: Perfil (moldura, título, atributos), Conquistas, Loja e Apostas. A Loja junta o que se compra com pontos (roleta de lendas, jogador criado), a lenda paga pelo clube e os bens do técnico.",
        en: "Everything about your manager in one screen, opened from his face in the top bar: Profile (frame, title, attributes), Achievements, Shop and Bets. The Shop gathers what points buy (legend roulette, created player), the legend the club pays for and the manager's belongings.",
      },
      {
        pt: "Mais onde gastar o dinheiro do técnico: barco (até o superiate), avião (até o jato de longo alcance), roupa (até o closet de grife) e arte e adega (até a obra de museu), cada um com 4 níveis.",
        en: "More ways to spend the manager's money: boat (up to a superyacht), plane (up to a long-range jet), clothes (up to a designer wardrobe) and art and wine (up to a museum piece), each with 4 levels.",
      },
    ],
  },
  {
    version: "8.9.35",
    date: "2026-11-11",
    time: "09:32",
    items: [
      {
        pt: "Clique no cabeçalho de uma coluna para ordenar a tabela; clique de novo para inverter. Vale nas estatísticas, aposentados, árbitros, cargos, seleções, histórico do clube, carreira do jogador, base, inscritos, negociações, finanças da liga e nas tabelas da liga de amigos.",
        en: "Click a column header to sort the table; click again to flip it. Works in stats, retired players, referees, job posts, national teams, club history, player career, academy, registration, negotiations, league finances and the friends' league tables.",
      },
    ],
  },
  {
    version: "8.9.34",
    date: "2026-11-11",
    time: "09:06",
    items: [
      {
        pt: "A lenda da loja agora sai numa roleta: um giro por temporada, com chance menor para as mais raras (comum, rara, épica, lendária e ícone). Não gostou? Gire de novo com 150 pontos ou €2 mi do seu dinheiro.",
        en: "The shop's legend now comes from a roulette: one spin a season, with lower odds for the rarer ones (common, rare, epic, legendary and icon). Not happy? Spin again for 150 points or €2M of your own money.",
      },
    ],
  },
  {
    version: "8.9.33",
    date: "2026-11-11",
    time: "08:48",
    items: [
      {
        pt: "A estrela do jogador criado fica à direita do nome, como as outras estrelas, e o Elenco ganhou a legenda das estrelas: top 25 do mundo, grande fase, prodígio e criado na loja.",
        en: "The created player's star sits right of the name, like the other stars, and the Squad got a legend of the stars: world top 25, great form, prodigy and made in the shop.",
      },
      {
        pt: "Nomes de jogadores com link para a ficha também nas negociações, nos empréstimos, nas propostas e na aba Inscritos.",
        en: "Player names link to their page in negotiations, loans, bids and the Registration tab too.",
      },
    ],
  },
  {
    version: "8.9.32",
    date: "2026-11-11",
    time: "08:43",
    items: [
      {
        pt: "Página do técnico: números, posição no ranking, cargo atual com a situação do cargo, títulos e prêmios e a carreira com cada clube como link. Abre pelo nome do técnico na página do clube, em Cargos e pelo Ver página do ranking.",
        en: "Manager page: numbers, ranking position, current job with its security, titles and awards and the career with each club as a link. Opens from the manager's name on the club page, in Posts and from See page in the ranking.",
      },
    ],
  },
  {
    version: "8.9.31",
    date: "2026-11-11",
    time: "08:18",
    items: [
      {
        pt: "Página do clube: a aba Visão geral, primeira ao abrir outro clube, mostra o técnico com a situação do cargo e o botão Candidatar-se, o estádio com a condição do gramado, das arquibancadas e da estrutura, o dinheiro, a temporada, os destaques do elenco e os títulos.",
        en: "Club page: the Overview tab, the first when you open another club, shows the manager with his job security and the Apply button, the stadium with the condition of the pitch, stands and structure, the money, the season, the squad highlights and the honours.",
      },
    ],
    fixes: [
      {
        pt: "Abrir um jogador que mudou de clube (pelas Estatísticas, história ou caixa de entrada) dizia que o perfil não foi encontrado; agora abre a ficha no clube atual.",
        en: "Opening a player who changed clubs (from Stats, history or the inbox) said the profile was not found; it now opens him at his current club.",
      },
    ],
  },
  {
    version: "8.9.30",
    date: "2026-11-11",
    time: "07:32",
    items: [],
    fixes: [
      {
        pt: "Sem clube, abrir o elenco de um time pelas Ligas, Estatísticas ou Olheiro mostrava a tela Sem clube; agora mostra o elenco.",
        en: "Without a club, opening a team's squad from Leagues, Stats or Scout showed the No club screen; it now shows the squad.",
      },
    ],
  },
  {
    version: "8.9.29",
    date: "2026-11-10",
    time: "21:46",
    items: [
      {
        pt: "Estatísticas, Técnicos, Cargos: a situação do cargo de cada técnico de uma liga, de muito seguro a muito ameaçado, pela posição contra a meta da diretoria, a forma e o tempo no cargo.",
        en: "Stats, Managers, Posts: how safe each manager's job is in a league, from very secure to under heavy threat, by the table position against the board's target, the form and the time in charge.",
      },
      {
        pt: "Candidatar-se: peça o cargo de um clube, um por vez. A resposta chega em alguns dias pela caixa de entrada; com mais chance onde o técnico está ameaçado e quando a sua reputação combina com o tamanho do clube. Se aceitarem, vira uma proposta normal.",
        en: "Apply: ask a club for its job, one at a time. The answer comes in a few days through the inbox; better odds where the manager is under threat and when your reputation fits the club's size. A yes becomes a normal offer.",
      },
    ],
  },
  {
    version: "8.9.28",
    date: "2026-11-10",
    time: "21:29",
    items: [
      {
        pt: "Campeões: o quadro mostra só o escudo de cada campeão, com as últimas 20 temporadas sem rolar. O nome e o técnico aparecem ao passar o mouse; títulos de técnicos humanos ficam numa célula azul com o ponto.",
        en: "Champions: the board shows only each champion's crest, with the last 20 seasons without scrolling. The name and the manager show on hover; human managers' titles sit on a blue cell with the dot.",
      },
      {
        pt: "Jogadores criados na loja de conquistas têm uma estrela antes do nome no Elenco, na Base e na ficha.",
        en: "Players made in the achievements shop have a star before their name in the Squad, the Academy and the profile.",
      },
    ],
  },
  {
    version: "8.9.27",
    date: "2026-11-10",
    time: "21:21",
    items: [],
    fixes: [
      {
        pt: "Técnico da temporada: o título vale mais. Um campeão que era favorito agora costuma levar o prêmio.",
        en: "Manager of the season: the title counts for more. A champion who was the favourite now usually wins it.",
      },
      {
        pt: "Os jovens da base ganham nomes do país do clube, nunca com o sobrenome de um jogador do time principal.",
        en: "Academy players get names from the club's country, never with the surname of a first-team player.",
      },
      {
        pt: "Joia vale para jovens de qualquer país, inclusive o seu: antes só contava quem era de fora.",
        en: "A gem can be a youngster from any country, your own included: before only foreign ones counted.",
      },
    ],
  },
  {
    version: "8.9.26",
    date: "2026-11-10",
    time: "21:06",
    items: [
      {
        pt: "Lendas de verdade na loja de conquistas: vencedores da Bola de Ouro, campeões de Copa do Mundo desde 1930 e craques conhecidos que jogaram pela seleção, mais de mil nomes. Cada um volta uma vez por mundo, com 17 anos, na sua base.",
        en: "Real legends in the achievements shop: Ballon d'Or winners, World Cup winners since 1930 and well-known stars capped by their country, over a thousand names. Each one comes back once per world, aged 17, in your academy.",
      },
    ],
  },
  {
    version: "8.9.25",
    date: "2026-11-10",
    time: "20:44",
    items: [
      {
        pt: "Pedir demissão tem multa de rescisão: metade do salário das semanas que faltam do contrato (até um ano), paga do seu dinheiro. Sem dinheiro para a multa, não dá para sair. No fim do contrato não há multa.",
        en: "Resigning has a release fee: half the wage of the weeks left on the contract (up to a year), paid from your own money. Without the money for it you cannot leave. At the end of the contract there is no fee.",
      },
    ],
  },
  {
    version: "8.9.24",
    date: "2026-11-10",
    time: "20:39",
    items: [],
    fixes: [
      {
        pt: "A lista de lendas da loja de conquistas sorteia só lendas de verdade. Aposentados comuns só completam a lista num mundo que ainda tem poucas lendas.",
        en: "The achievements shop legend list draws only real legends. Ordinary retirees only fill the list in a world that still has few legends.",
      },
    ],
  },
  {
    version: "8.9.23",
    date: "2026-11-10",
    time: "20:34",
    items: [
      {
        pt: "Disponível no mercado: no cartão do clube do Painel, um botão deixa você no mercado. Chegam propostas a cada 2 semanas, também de clubes menores, e a diretoria perde um pouco de confiança a cada mês.",
        en: "Available on the market: a button on the Dashboard club card puts you on the market. Offers arrive every 2 weeks, smaller clubs too, and the board loses a little confidence each month.",
      },
      {
        pt: "Pedir demissão: você sai do clube na hora, sem multa, e fica sem clube recebendo propostas a cada 2 semanas.",
        en: "Resign: you leave the club right away, with no severance, and stay without a club getting offers every 2 weeks.",
      },
    ],
  },
  {
    version: "8.9.22",
    date: "2026-11-10",
    time: "20:21",
    items: [],
    fixes: [
      {
        pt: "Dois técnicos do mesmo mundo não recebem mais as mesmas propostas de emprego no mesmo dia.",
        en: "Two managers of the same world no longer get the same job offers on the same day.",
      },
      {
        pt: "Na caixa de entrada, depois de recusar uma proposta, as outras propostas voltam a mostrar os botões de aceitar e recusar.",
        en: "In the inbox, after declining an offer, the other offers show their accept and decline buttons again.",
      },
    ],
  },
  {
    version: "8.9.21",
    date: "2026-11-10",
    time: "20:12",
    items: [],
    fixes: [
      {
        pt: "Na partida, o defensor perto da bola recua de frente para o atacante, em vez de virar as costas para a jogada.",
        en: "In the match, a defender near the ball retreats facing the attacker instead of turning his back on the play.",
      },
    ],
  },
  {
    version: "8.9.20",
    date: "2026-11-10",
    time: "20:07",
    items: [
      {
        pt: "Som de mensagem no chat: um uh-oh à moda dos mensageiros antigos quando chega mensagem numa conversa que não está aberta. Liga e desliga no painel de Amigos ou em Configurações.",
        en: "Chat message sound: an old-messenger style uh-oh when a message arrives in a conversation that is not open. Turn it on or off in the Friends panel or in Settings.",
      },
    ],
  },
  {
    version: "8.9.19",
    date: "2026-11-10",
    time: "19:45",
    items: [],
    fixes: [
      {
        pt: "O Pronto até volta a ter largura fixa, para as abas não andarem, e cada estado ocupa o espaço inteiro, sem vão.",
        en: "Ready until has a fixed width again, so the tabs never move, and every state fills the whole space, with no gap.",
      },
    ],
  },
  {
    version: "8.9.18",
    date: "2026-11-10",
    time: "19:38",
    items: [],
    fixes: [
      {
        pt: "Na barra de cima, o Pronto até fica colado ao botão de treino, sem o espaço vazio entre os dois.",
        en: "In the top bar, Ready until sits right next to the training button, with no empty space between them.",
      },
    ],
  },
  {
    version: "8.9.17",
    date: "2026-11-10",
    time: "19:34",
    items: [],
    fixes: [
      {
        pt: "O ícone da aba Sua liga aparece em todos os navegadores.",
        en: "The My league tab icon shows in every browser.",
      },
    ],
  },
  {
    version: "8.9.16",
    date: "2026-11-10",
    time: "18:57",
    items: [
      {
        pt: "O calendário do Painel mostra duas semanas, uma por linha.",
        en: "The Dashboard calendar shows two weeks, one per row.",
      },
      {
        pt: "A aba Sua liga fica no fim do menu, depois de Estatísticas.",
        en: "The My league tab sits at the end of the menu, after Stats.",
      },
    ],
  },
  {
    version: "8.9.15",
    date: "2026-11-10",
    time: "18:54",
    items: [],
    fixes: [
      {
        pt: "A aba Sua liga ganhou o ícone.",
        en: "The My league tab got its icon.",
      },
    ],
  },
  {
    version: "8.9.14",
    date: "2026-11-10",
    time: "18:46",
    items: [
      {
        pt: "Liga de amigos: a aba Sua liga entra no menu de cima, logo depois do Painel. As abas agora ocupam a barra inteira, sem os espaços vazios nas pontas.",
        en: "Friends' league: the My league tab joins the top menu, right after the Dashboard. The tabs now fill the whole bar, with no empty space at the ends.",
      },
    ],
  },
  {
    version: "8.9.13",
    date: "2026-11-10",
    time: "18:37",
    items: [
      {
        pt: "No calendário da semana do Painel, cada jogo mostra o campeonato embaixo.",
        en: "In the Dashboard's week calendar, each game shows its competition underneath.",
      },
    ],
  },
  {
    version: "8.9.12",
    date: "2026-11-10",
    time: "18:28",
    items: [
      {
        pt: "Técnico empregado recebe propostas com mais frequência: todo mês pode chegar uma, mais ainda com títulos no último ano. A reputação pesa mais o ranking de técnicos e os títulos, e o fim de temporada traz mais propostas.",
        en: "An employed manager gets offers more often: one can arrive every month, more with titles in the last year. Reputation weighs the manager ranking and titles more, and the season end brings more offers.",
      },
      {
        pt: "O resultado e o gol de um amigo aparecem no alto da tela, no centro, com o placar em destaque.",
        en: "A friend's result and goal show at the top of the screen, centred, with the score up front.",
      },
    ],
  },
  {
    version: "8.9.11",
    date: "2026-11-10",
    time: "18:14",
    items: [],
    fixes: [
      {
        pt: "O botão do aviso de que só falta você funciona: marca pronto até o próximo jogo ou, com jogo hoje, abre a prévia.",
        en: "The button on the only-you-left notice works: it marks you ready until your next game or, with a game today, opens the preview.",
      },
    ],
  },
  {
    version: "8.9.10",
    date: "2026-11-10",
    time: "18:06",
    items: [
      {
        pt: "Enfeites do estádio: escolha as cores (as do clube, invertidas, combinações prontas ou duas à sua escolha) e o desenho do mosaico em pixel art: faixas, xadrez, o escudo do clube ou uma estrela.",
        en: "Stadium decorations: pick the colours (the club's, inverted, ready pairs or two of your own) and the mosaic's pixel-art design: stripes, check, the club crest or a star.",
      },
      {
        pt: "O cartão do clube no Painel tem uma linha separando o clube, o técnico e a diretoria.",
        en: "The club card on the Dashboard has a line between the club, the manager and the board.",
      },
    ],
  },
  {
    version: "8.9.9",
    date: "2026-11-10",
    time: "17:51",
    items: [
      {
        pt: "Liga de amigos: o cartão Rivais do Painel mostra como cada amigo está em cada campeonato (posição na liga, fase da copa e da continental), com um botão para apostar nos jogos dele. A aba Liga ganhou os campeonatos dos amigos, com a tabela em volta de cada um.",
        en: "Friends' league: the Rivals card on the Dashboard shows how each friend is doing in each competition (league place, cup and continental stage), with a button to bet on his games. The League tab now shows the friends' competitions, with the table around each one.",
      },
      {
        pt: "O aviso de que só falta você aparece logo abaixo do botão Pronto, com o botão para marcar pronto.",
        en: "The notice that only you are left shows right below the Ready button, with a button to mark yourself ready.",
      },
    ],
  },
  {
    version: "8.9.8",
    date: "2026-11-10",
    time: "17:33",
    items: [
      {
        pt: "Você pode vender ou emprestar um jogador mesmo que a posição dele fique abaixo do mínimo do elenco. A proposta avisa quantos sobram na linha; só um elenco de 15 jogadores continua travado.",
        en: "You can sell or loan a player even if his line drops below the squad minimum. The offer tells you how many are left; only a squad of 15 is still locked.",
      },
    ],
  },
  {
    version: "8.9.7",
    date: "2026-11-10",
    time: "15:45",
    items: [
      {
        pt: "Liga de amigos: em Rivais, clique num amigo para ver as apostas dele, abertas e resolvidas. As apostas ganhas e perdidas também aparecem em Resultados, e dá para zoar ou comemorar com frases prontas.",
        en: "Friends' league: in Rivals, click a friend to see their bets, open and settled. Won and lost bets also show up in Results, with ready phrases to mock or celebrate.",
      },
    ],
  },
  {
    version: "8.9.6",
    date: "2026-11-10",
    time: "15:30",
    items: [],
    fixes: [
      {
        pt: "Apostas: quando a competição não tem jogo nos próximos 7 dias, a aba diz quando é o próximo. A lista das suas apostas agora se chama \"Suas apostas abertas\".",
        en: "Bets: when a competition has no game in the next 7 days, the tab says when the next one is. Your list is now called \"Your open bets\".",
      },
    ],
  },
  {
    version: "8.9.5",
    date: "2026-11-10",
    time: "15:25",
    items: [],
    fixes: [
      {
        pt: "A ficha do técnico em Estatísticas ficou organizada: números no topo, a carreira numa tabela com período, saída e títulos, e bens e cartões em caixas.",
        en: "The manager profile in Stats is now organised: numbers at the top, the career in a table with period, departure and titles, and assets and cards in boxes.",
      },
    ],
  },
  {
    version: "8.9.4",
    date: "2026-11-10",
    time: "15:07",
    items: [],
    fixes: [
      {
        pt: "Apostas: botões Mín e Máx ao lado do valor, para apostar o mínimo ou o limite com um clique.",
        en: "Bets: Min and Max buttons next to the stake, to bet the lowest amount or the limit in one click.",
      },
    ],
  },
  {
    version: "8.9.3",
    date: "2026-11-10",
    time: "15:00",
    items: [],
    fixes: [
      {
        pt: "Na partida, a barra de baixo fica só com os amigos: os que não cabem viram um botão \"+N\" e quem assiste aparece como um olho com o número, sem barra de rolagem.",
        en: "During the match the bottom bar shows only your friends: those who do not fit become a \"+N\" button and viewers show as an eye with a count, with no scrollbar.",
      },
    ],
  },
  {
    version: "8.9.2",
    date: "2026-11-10",
    time: "14:49",
    items: [],
    fixes: [
      {
        pt: "Agora dá para apostar em qualquer liga e copa do mundo: escolha a competição no topo da aba Apostas.",
        en: "You can now bet on any league and cup in the world: pick the competition at the top of the Bets tab.",
      },
    ],
  },
  {
    version: "8.9.1",
    date: "2026-11-10",
    time: "14:40",
    items: [],
    fixes: [
      {
        pt: "O cartão do clube no Painel agora tem botões para Conquistas, Loja, Patrimônio e Apostas.",
        en: "The club card on the Dashboard now has buttons for Achievements, Shop, Assets and Bets.",
      },
    ],
  },
  {
    version: "8.9",
    date: "2026-11-10",
    time: "14:16",
    items: [
      {
        pt: "Apostas do técnico: use o dinheiro da sua carreira para apostar no resultado, no placar exato e em quem marca gol. Fica em Conquistas, na aba Apostas, com três conquistas novas.",
        en: "Manager bets: use your career money to bet on the result, the exact score and who scores. It is in Achievements, on the Bets tab, with three new achievements.",
      },
    ],
  },
  {
    version: "8.8.36",
    date: "2026-11-10",
    time: "13:45",
    items: [],
    fixes: [
      {
        pt: "Lendas renascidas agora têm o nome dourado e uma coroa de louros no Elenco, na Base e na ficha.",
        en: "Reborn legends now have a golden name and a laurel wreath in the Squad, the Academy and on the player page.",
      },
    ],
  },
  {
    version: "8.8.35",
    date: "2026-11-10",
    time: "11:35",
    items: [],
    fixes: [
      {
        pt: "Amistosos agora contam na adaptação de quem acabou de chegar ao clube.",
        en: "Friendlies now count towards the settling-in of new arrivals.",
      },
    ],
  },
  {
    version: "8.8.34",
    date: "2026-11-10",
    time: "08:32",
    items: [],
    fixes: [
      {
        pt: "Olheiros: a aba Relatórios mostra onde cada olheiro está em missão, e clicar filtra os relatórios dela.",
        en: "Scouting: the Reports tab shows where each scout is on a mission, and clicking one filters its reports.",
      },
    ],
  },
  {
    version: "8.8.33",
    date: "2026-11-10",
    time: "07:58",
    items: [],
    fixes: [
      {
        pt: "Times recuados marcam melhor: o Contra-ataque ficou mais competitivo, principalmente contra a Posse.",
        en: "Deep-lying teams mark better: Counter attack is more competitive, especially against Possession.",
      },
    ],
  },
  {
    version: "8.8.32",
    date: "2026-11-09",
    time: "21:45",
    items: [],
    fixes: [
      {
        pt: "A pressão alta não deixa mais o time tão exposto: agora ela pressiona com a linha normal e a saída de bola equilibrada. Linha alta e jogo direto continuam disponíveis nos ajustes da tática.",
        en: "The high press no longer leaves the team so exposed: it now presses with a normal line and a balanced build-up. A high line and direct play are still available in the tactic settings.",
      },
    ],
  },
  {
    version: "8.8.31",
    date: "2026-11-09",
    time: "20:14",
    items: [],
    fixes: [
      {
        pt: "Os jogos das ligas que você não acompanha ficaram mais parecidos com os jogos de verdade em gols, cartões e estatísticas.",
        en: "Matches in the leagues you do not follow are now closer to real matches in goals, cards and stats.",
      },
    ],
  },
  {
    version: "8.8.30",
    date: "2026-11-09",
    time: "18:24",
    items: [],
    fixes: [
      {
        pt: "Vermelho direto na primeira reclamação do técnico agora é raríssimo.",
        en: "A straight red on the manager's first complaint is now extremely rare.",
      },
    ],
  },
  {
    version: "8.8.29",
    date: "2026-11-09",
    time: "18:21",
    items: [],
    fixes: [
      {
        pt: "Renovar com um jogador a quem você prometeu a saída encerra a promessa, e ele não fica mais insatisfeito por ela ter vencido.",
        en: "Renewing a player you promised a move now ends that promise, so he no longer turns unhappy when it runs out.",
      },
    ],
  },
  {
    version: "8.8.28",
    date: "2026-11-09",
    time: "17:19",
    items: [],
    fixes: [
      {
        pt: "A primeira reclamação do técnico na partida não dá mais vermelho direto; o amarelo continua possível.",
        en: "A manager's first complaint in a match no longer brings a straight red; a yellow is still possible.",
      },
    ],
  },
  {
    version: "8.8.27",
    date: "2026-11-09",
    time: "16:32",
    items: [
      {
        pt: "Barra de baixo com divisórias entre cada item, inclusive entre os amigos na partida.",
        en: "The bottom bar now has dividers between its items, including between friends during a match.",
      },
    ],
  },
  {
    version: "8.8.26",
    date: "2026-11-09",
    time: "16:16",
    items: [
      {
        pt: "Clube: o mapa do estádio agora é pintado e muda em cinco fases, do campo de bairro à arena de elite, conforme as obras.",
        en: "Club: the stadium map is now painted and changes in five phases, from a local ground to an elite arena, as you build.",
      },
    ],
    fixes: [
      {
        pt: "Abrir um jogador pelas tabelas de Estatísticas ou pelo Elenco não recarrega mais a página nem corta a rádio.",
        en: "Opening a player from the Stats or Squad tables no longer reloads the page or cuts the radio.",
      },
    ],
  },
  {
    version: "8.8.25",
    date: "2026-11-09",
    time: "16:03",
    items: [
      {
        pt: "Proposta recebida: um selo mostra se o jogador está listado à venda ou para empréstimo.",
        en: "Incoming bids: a badge shows whether the player is listed for sale or for loan.",
      },
    ],
  },
  {
    version: "8.8.24",
    date: "2026-11-09",
    time: "15:46",
    items: [
      {
        pt: "Partida: a faixa de amigos no rodapé não repete mais o jogo da partida anterior.",
        en: "Match: the friends strip in the footer no longer repeats the game from the previous match.",
      },
    ],
  },
  {
    version: "8.8.23",
    date: "2026-11-09",
    time: "15:11",
    items: [
      {
        pt: "Prévia e resultado da partida agora têm o rodapé: a rádio continua tocando nessas telas.",
        en: "The match preview and result now have the footer: the radio keeps playing on those screens.",
      },
    ],
  },
  {
    version: "8.8.22",
    date: "2026-11-09",
    time: "14:52",
    items: [
      {
        pt: "Finanças: letra mais leve nas linhas do demonstrativo e do extrato.",
        en: "Finances: lighter type in the statement and journal rows.",
      },
    ],
  },
  {
    version: "8.8.21",
    date: "2026-11-09",
    time: "14:48",
    items: [
      {
        pt: "Finanças: ao rolar o extrato, as linhas não aparecem mais por trás do cabeçalho.",
        en: "Finances: when scrolling the journal, the rows no longer show through the header.",
      },
    ],
  },
  {
    version: "8.8.20",
    date: "2026-11-09",
    time: "14:36",
    items: [
      {
        pt: "Finanças em formato de contabilidade: demonstrativo conta por conta e extrato com débito, crédito e saldo, por temporada ou por mês, com setas para navegar.",
        en: "Finances as accounts: a statement account by account and a journal with debit, credit and balance, by season or by month, with arrows to move between them.",
      },
    ],
  },
  {
    version: "8.8.19",
    date: "2026-11-09",
    time: "14:17",
    items: [
      {
        pt: "Painel: o cartão do clube foi reorganizado, com clube, técnico e situação em cima e os números numa faixa embaixo.",
        en: "Dashboard: the club card was reorganised, with the club, the manager and the situation on top and the numbers in a strip below.",
      },
    ],
  },
  {
    version: "8.8.18",
    date: "2026-11-09",
    time: "09:38",
    items: [
      {
        pt: "Desenvolvimento: botões de menos e mais na energia mínima para treinar (de 5 em 5) e as opções de foco do treino individual alinhadas em colunas.",
        en: "Development: minus and plus buttons on the minimum energy to train (in steps of 5) and the individual training focus options lined up in columns.",
      },
    ],
  },
  {
    version: "8.8.17",
    date: "2026-11-09",
    time: "09:13",
    items: [
      {
        pt: "Elenco: campo de busca para achar um jogador pelo nome.",
        en: "Squad: a search box to find a player by name.",
      },
    ],
  },
  {
    version: "8.8.16",
    date: "2026-11-06",
    time: "18:50",
    items: [
      {
        pt: "Rádio: agora também a Ouro Verde FM. A seta ao lado do nome troca de rádio, e tocando a próxima começa na hora.",
        en: "Radio: Ouro Verde FM is in too. The arrow next to the name switches station, and while playing the next one starts at once.",
      },
    ],
  },
  {
    version: "8.8.15",
    date: "2026-11-06",
    time: "18:40",
    items: [
      {
        pt: "Rodapé: quantas pessoas estão jogando agora aparece junto do botão Amigos.",
        en: "Footer: how many people are playing right now shows next to the Friends button.",
      },
    ],
  },
  {
    version: "8.8.14",
    date: "2026-11-06",
    time: "18:32",
    items: [
      {
        pt: "Partida: o botão Reclamar fica depois de Substituições, então não sobra mais um buraco entre os botões quando não há o que reclamar.",
        en: "Match: the Complain button sits after Substitutions, so there is no longer a gap between the buttons when there is nothing to complain about.",
      },
    ],
  },
  {
    version: "8.8.13",
    date: "2026-11-06",
    time: "18:29",
    items: [
      {
        pt: "O idioma fica só em Configurações: o seletor saiu do rodapé e da tela inicial.",
        en: "The language is only in Settings: the switch left the footer and the start screen.",
      },
    ],
  },
  {
    version: "8.8.12",
    date: "2026-11-06",
    time: "18:23",
    items: [
      {
        pt: "As estrelas dos jogadores têm a mesma cor nas listas e no campo (a verde aparecia roxa em alguns clubes).",
        en: "Player stars have the same colour in the lists and on the pitch (the green one showed purple for some clubs).",
      },
    ],
  },
  {
    version: "8.8.11",
    date: "2026-11-06",
    time: "17:58",
    items: [
      {
        pt: "Rádio: botão novo no rodapé, uma pílula com o nome da rádio que mostra um equalizador enquanto toca.",
        en: "Radio: new footer button, a pill with the station name that shows an equalizer while playing.",
      },
    ],
  },
  {
    version: "8.8.10",
    date: "2026-11-06",
    time: "17:50",
    items: [
      {
        pt: "Partida: os craques aparecem no campo com uma estrela no canto da ficha (ouro, azul ou verde, como no elenco).",
        en: "Match: star players show a star on the corner of their marker (gold, blue or green, as in the squad).",
      },
      {
        pt: "Rádio no rodapé: ouça a Mundo Livre FM ao vivo enquanto joga, inclusive durante a partida.",
        en: "Radio in the footer: listen to Mundo Livre FM live while you play, during the match too.",
      },
      {
        pt: "A partida ao vivo mostra o rodapé do jogo, com os amigos jogando ao lado da rádio. O botão Amigos saiu de dentro da partida: fica no rodapé.",
        en: "The live match shows the game footer, with friends' live games next to the radio. The Friends button left the match screen: it is in the footer.",
      },
    ],
    fixes: [
      {
        pt: "O aviso de avanço (Dia 6 de 6) não fica mais por cima da prévia da partida.",
        en: "The advance notice (Day 6 of 6) no longer stays over the match preview.",
      },
    ],
  },
  {
    version: "8.8.9",
    date: "2026-11-06",
    time: "17:03",
    items: [
      {
        pt: "Elenco: o botão Renovar abre a renovação ali mesmo, sem ir para a ficha do jogador.",
        en: "Squad: the Renew button opens the renewal right there, without going to the player page.",
      },
      {
        pt: "Laterais e alas com a instrução de ficar atrás não passam mais do limite deles nem sobem para a área nos escanteios.",
        en: "Full-backs and wing-backs told to stay back no longer go past their limit or up into the box at corners.",
      },
    ],
    fixes: [
      {
        pt: "Partida: o botão Reclamar tem lugar fixo e não empurra mais Substituições; antes um clique em Substituições podia virar reclamação e cartão.",
        en: "Match: the Complain button has a fixed place and no longer pushes Substitutions aside; a click meant for Substitutions could become a complaint and a card.",
      },
      {
        pt: "No grupo, o aviso de fim de temporada aparece quando você chega ao Painel, mesmo vindo de outra tela.",
        en: "In a group, the end-of-season notice shows when you reach the Dashboard, even from another screen.",
      },
      {
        pt: "A janela do jogo de um amigo aberta sozinha fecha quando o jogo termina, em qualquer tela.",
        en: "A friend's match window that opened by itself closes when the match ends, on any screen.",
      },
      {
        pt: "O campeão de uma copa não aparece mais como eliminado na aba Inscritos.",
        en: "A cup winner no longer shows as eliminated in the Registration tab.",
      },
      {
        pt: "As luvas de um livre ou de um pré-contrato só são aceitas se o saldo do clube cobrir.",
        en: "A signing bonus for a free agent or a pre-contract is only accepted when the club balance covers it.",
      },
      {
        pt: "Lateral cobrado direto para um companheiro perto da linha não sai mais pela lateral sozinho.",
        en: "A throw-in played to a team-mate near the touchline no longer runs out by itself.",
      },
      {
        pt: "A busca do olheiro ficou mais rápida depois de mexer no elenco ou no mercado.",
        en: "The scout search is faster after a squad or market change.",
      },
    ],
  },
  {
    version: "8.8.8",
    date: "2026-11-06",
    time: "15:59",
    items: [
      {
        pt: "Quando sai uma versão nova, o jogo avisa e oferece recarregar a página, sem precisar fechar a aba.",
        en: "When a new version is out, the game says so and offers to reload the page, without closing the tab.",
      },
      {
        pt: "O nome do time aparece ao passar o mouse sobre o escudo na janela de assistir e na faixa dos amigos.",
        en: "The team name shows when you hover a crest in the watch window and in the friends strip.",
      },
    ],
  },
  {
    version: "8.8.7",
    date: "2026-11-06",
    time: "15:33",
    items: [
      {
        pt: "Elenco: botão de pôr à venda na própria lista, com o preço pedido, sem abrir a ficha do jogador.",
        en: "Squad: a for-sale button in the list itself, with the asking price, without opening the player's page.",
      },
      {
        pt: "Rivais: o técnico que treina uma seleção aparece com o clube e a seleção, e o jogo da seleção mostra os países.",
        en: "Rivals: a manager who coaches a national team shows the club and the nation, and the national game shows the countries.",
      },
      {
        pt: "Seleção: botão para usar a formação e o estilo do clube, e atalho para a tática da seleção na tela de Formação.",
        en: "National team: a button to use the club's formation and style, and a shortcut to the national tactics in Formation.",
      },
      {
        pt: "Jihlava ganhou o escudo.",
        en: "Jihlava now has its crest.",
      },
    ],
  },
  {
    version: "8.8.6",
    date: "2026-11-06",
    time: "15:00",
    items: [
      {
        pt: "Ficha do jogador na Formação e na partida: o OVR e a nota média da temporada aparecem juntos, com o fôlego logo abaixo.",
        en: "Player card in Formation and in the match: the OVR and the season's average rating show together, with the fitness right below.",
      },
    ],
  },
  {
    version: "8.8.5",
    date: "2026-11-06",
    time: "14:53",
    items: [
      {
        pt: "Olheiro: idade, OVR, valor e potencial ficam cada um na sua caixa, com mínimo e máximo escritos ao lado.",
        en: "Scout: age, OVR, value and potential each sit in a box of their own, with the minimum and maximum written next to them.",
      },
      {
        pt: "Ranking de técnicos: os títulos aparecem ao lado do clube em que foram ganhos, com quantas vezes e os pontos.",
        en: "Manager ranking: the titles show next to the club where they were won, with how many times and the points.",
      },
    ],
  },
  {
    version: "8.8.4",
    date: "2026-11-06",
    time: "14:42",
    items: [
      {
        pt: "Formação: a ficha e a lista mostram o OVR de 0 a 100, como no Elenco, no lugar da nota de 0 a 10.",
        en: "Formation: the card and the list show the OVR from 0 to 100, as in the Squad, instead of the 0 to 10 rating.",
      },
      {
        pt: "Contraproposta: botões de menos e mais para ajustar o valor, como na oferta de compra.",
        en: "Counter-offer: minus and plus buttons to adjust the fee, as in the transfer offer.",
      },
    ],
  },
  {
    version: "8.8.3",
    date: "2026-11-06",
    time: "14:31",
    items: [
      {
        pt: "Olheiro: o filtro de habilidade virou OVR mínimo e máximo, de 0 a 100, como na tabela. Num jogador pouco conhecido vale o meio da faixa.",
        en: "Scout: the skill filter is now a minimum and maximum OVR, 0 to 100, as in the table. For a little-known player the middle of the range counts.",
      },
      {
        pt: "Olheiro: num jogador que seus olheiros ainda não conhecem, a ficha rápida explica por que os atributos não aparecem e como observá-lo.",
        en: "Scout: for a player your scouts do not know yet, the quick card explains why the attributes do not show and how to watch him.",
      },
    ],
  },
  {
    version: "8.8.2",
    date: "2026-11-06",
    time: "14:20",
    items: [
      {
        pt: "Olheiro: idade, nota, valor e potencial têm botões − e +. O valor sobe em passos que crescem com o preço, e aceita o número em euros (20000000 vira €20M).",
        en: "Scout: age, rating, value and potential have − and + buttons. Value steps grow with the price, and a number in euros works too (20000000 becomes €20M).",
      },
      {
        pt: "Renovação: a janela também tem \"Colocar à venda\".",
        en: "Renewal: the window also has \"List for sale\".",
      },
    ],
    fixes: [
      {
        pt: "Olheiro: apagar o valor máximo e digitar outro voltava sempre para 1000.",
        en: "Scout: clearing the maximum value and typing another one always went back to 1000.",
      },
    ],
  },
  {
    version: "8.8.1",
    date: "2026-11-06",
    time: "14:10",
    items: [
      {
        pt: "Lendas: pela nota da carreira, o aposentado também precisa ter jogado no jogo, com 150 jogos ou um título.",
        en: "Legends: by career rating, the retiree also needs a career in the game, with 150 games or a title.",
      },
    ],
  },
  {
    version: "8.8",
    date: "2026-11-06",
    time: "13:48",
    items: [
      {
        pt: "As telas do jogo trocam sem recarregar o site: as barras, os amigos e o chat ficam abertos de uma tela para a outra.",
        en: "The game screens change without reloading the site: the bars, friends and chat stay open from one screen to the next.",
      },
      {
        pt: "A prévia, a partida e o resultado abrem dentro do jogo. Em Configurações, \"Partida dentro do jogo\" volta a abrir a partida numa página própria.",
        en: "The preview, the match and the result open inside the game. In Settings, \"Match inside the game\" opens the match on a page of its own again.",
      },
    ],
  },
  {
    version: "8.7.23",
    date: "2026-11-06",
    time: "12:43",
    items: [
      {
        pt: "Formação: ao escolher uma posição, os reservas que jogam nela aparecem primeiro, depois pela nota.",
        en: "Formation: when you pick a position, the substitutes who play there come first, then by rating.",
      },
      {
        pt: "Elenco: o limite mostra também os pré-contratos assinados, que ocupam vaga. Um pré-contrato recusado por falta de vaga explica a conta.",
        en: "Squad: the limit also shows the signed pre-contracts, which keep places. A pre-contract refused for lack of room explains the count.",
      },
    ],
  },
  {
    version: "8.7.22",
    date: "2026-11-06",
    time: "12:33",
    items: [
      {
        pt: "Elenco: o topo mostra o elenco contra o limite, por exemplo 33/36, em destaque quando está cheio.",
        en: "Squad: the header shows the squad against its limit, for example 33/36, highlighted when full.",
      },
    ],
  },
  {
    version: "8.7.21",
    date: "2026-11-06",
    time: "12:25",
    items: [
      {
        pt: "Partida: a luz do estádio segue o item Estrutura e iluminação. Fraca e amarelada no nível baixo, branca e forte no alto; desgastada, uma torre apaga e as arquibancadas ficam encardidas.",
        en: "Match: the stadium lighting follows the Structure and lighting item. Weak and yellowish at a low level, strong and white at a high one; when worn, a tower goes dark and the stands look grimy.",
      },
      {
        pt: "Painel: uma chave no calendário da semana escolhe folga ou treino na véspera de todos os próximos jogos.",
        en: "Dashboard: a switch on the week calendar picks rest or training on the eve of every coming match.",
      },
      {
        pt: "Transferências: a tabela de pré-contratos mostra a posição e a bandeira da nacionalidade.",
        en: "Transfers: the pre-contracts table shows the position and the nationality flag.",
      },
    ],
  },
  {
    version: "8.7.20",
    date: "2026-11-06",
    time: "12:12",
    items: [
      {
        pt: "Formação: a bandeira da nacionalidade aparece ao lado do nome nas listas de titulares e reservas.",
        en: "Formation: the nationality flag shows next to the name in the starters and bench lists.",
      },
    ],
  },
  {
    version: "8.7.19",
    date: "2026-11-06",
    time: "12:00",
    items: [
      {
        pt: "Inscritos: uma copa ou competição continental de que o clube já foi eliminado aparece como eliminada, sem edição, em vez de mostrar titulares como não inscritos.",
        en: "Registration: a cup or continental competition the club is already out of shows as out, with no editing, instead of listing starters as unregistered.",
      },
    ],
  },
  {
    version: "8.7.18",
    date: "2026-11-06",
    time: "11:48",
    items: [
      {
        pt: "Partida: as torres de iluminação ganharam mastro de concreto e sombra no chão, que acompanha o sol e cresce no fim da tarde.",
        en: "Match: the floodlight towers have a concrete mast and a shadow on the ground that follows the sun and grows late in the afternoon.",
      },
    ],
  },
  {
    version: "8.7.17",
    date: "2026-11-06",
    time: "11:39",
    items: [
      {
        pt: "Transferências: a aba Negociações tem o mesmo visual de Minhas transferências, um cartão por assunto com a contagem.",
        en: "Transfers: the Negotiations tab looks like My transfers, one card per topic with its count.",
      },
    ],
    fixes: [
      {
        pt: "Clube: a imagem do estádio estava escura demais.",
        en: "Club: the stadium picture was too dark.",
      },
    ],
  },
  {
    version: "8.7.16",
    date: "2026-11-06",
    time: "11:19",
    items: [
      {
        pt: "Transferências: os pré-contratos assinados aparecem no topo de Minhas transferências, com salário, luvas e data. A aba Empréstimos virou Negociações.",
        en: "Transfers: signed pre-contracts show at the top of My transfers, with wage, signing bonus and date. The Loans tab is now Negotiations.",
      },
    ],
  },
  {
    version: "8.7.15",
    date: "2026-11-06",
    time: "11:15",
    items: [
      {
        pt: "Caixa de entrada: a mensagem de um jogador que caiu de atributo não diz mais que ele subiu.",
        en: "Inbox: the message about a player who dropped an attribute no longer says he levelled up.",
      },
      {
        pt: "Painel: a linha de conquistas do técnico não passa mais por cima da coluna ao lado.",
        en: "Dashboard: the manager's achievements line no longer runs over the next column.",
      },
    ],
  },
  {
    version: "8.7.14",
    date: "2026-11-06",
    time: "11:12",
    items: [
      {
        pt: "Clube: no topo da tela, uma pintura do estádio que muda em cinco níveis com o gramado, as arquibancadas e a estrutura do clube.",
        en: "Club: at the top of the screen, a painting of the ground that changes over five levels with the club's pitch, seats and structure.",
      },
    ],
  },
  {
    version: "8.7.13",
    date: "2026-11-06",
    time: "11:05",
    items: [
      {
        pt: "Partida ao vivo: quando um jogador se lesiona, o jogo para enquanto a maca entra e sai do campo.",
        en: "Live match: when a player is injured, play stops while the stretcher comes on and goes off.",
      },
    ],
  },
  {
    version: "8.7.12",
    date: "2026-11-06",
    time: "10:58",
    items: [
      {
        pt: "Na ficha de um jogador de fora, você escolhe até quanto quer conhecê-lo (25, 50, 75 ou 100%). O olheiro fica até chegar lá, e a ficha mostra quantas semanas e quanto de viagem isso deve custar.",
        en: "On another club's player, you choose how well you want to know him (25, 50, 75 or 100%). The scout stays until he gets there, and the profile shows how many weeks and how much travel it should cost.",
      },
      {
        pt: "Olheiro: novo filtro \"Aceitam empréstimo\", com os jogadores que o clube deles emprestaria.",
        en: "Scouting: new \"Loan available\" filter, with the players their club would loan out.",
      },
    ],
  },
  {
    version: "8.7.11",
    date: "2026-11-06",
    time: "10:41",
    items: [
      {
        pt: "No Painel, o rosto e o nome do técnico abrem a ficha dele no ranking de técnicos, com os cartões que já levou.",
        en: "On the Dashboard, the manager's face and name open his profile in the manager ranking, with the cards he has received.",
      },
      {
        pt: "Elenco: depois de conversar com um jogador, o botão fica apagado com um visto até uma nova conversa ter efeito.",
        en: "Squad: after a talk with a player, his button rests with a tick until a new talk has an effect.",
      },
      {
        pt: "Caixa de entrada: as mensagens não lidas ficam destacadas, com fundo, barra e um ponto; as lidas ficam apagadas.",
        en: "Inbox: unread messages stand out with a background, a bar and a dot; read ones are dimmed.",
      },
    ],
  },
  {
    version: "8.7.10",
    date: "2026-11-06",
    time: "10:30",
    items: [
      {
        pt: "No ranking de técnicos, a ficha do técnico mostra quantos cartões amarelos e vermelhos ele já levou. A contagem começa agora.",
        en: "In the manager ranking, a manager's profile shows how many yellow and red cards he has received. The count starts now.",
      },
      {
        pt: "Comissão técnica: com a função cheia, a contratação mostra quem está nela, o contrato e a multa, e troca um pelo outro no mesmo passo.",
        en: "Coaching staff: when a role is full, hiring shows who holds it, the contract and the severance, and swaps one for the other in one step.",
      },
      {
        pt: "Elenco: os botões de conversar e renovar viraram ícones, e a tabela cabe sem rolar para o lado.",
        en: "Squad: the talk and renew buttons are icons now, and the table fits without scrolling sideways.",
      },
    ],
  },
  {
    version: "8.7.9",
    date: "2026-11-06",
    time: "10:10",
    items: [
      {
        pt: "Pré-contrato e jogador livre agora pedem luvas: uma parte do valor de mercado, paga quando o pré-contrato se cumpre ou na assinatura do livre. O salário pedido também é um pouco maior.",
        en: "Pre-contracts and free agents now ask a signing bonus: part of the market value, paid when the pre-contract completes or when the free agent signs. The asked wage is a little higher too.",
      },
      {
        pt: "Outros clubes disputam quem chega sem taxa: a janela mostra quem também quer o jogador, e ele escolhe a melhor proposta, contando salário, luvas, tamanho do clube e chance de jogar.",
        en: "Other clubs compete for players who arrive without a fee: the window shows who else wants him, and he picks the best offer, counting wage, signing bonus, club size and chance to play.",
      },
    ],
  },
  {
    version: "8.7.8",
    date: "2026-11-06",
    time: "09:50",
    items: [
      {
        pt: "Elenco: cada jogador seu tem o botão Conversar na tabela. Quem pediu conversa aparece com Responder, em amarelo.",
        en: "Squad: each of your players has a Talk button in the table. Players who asked for a talk show Answer, in yellow.",
      },
      {
        pt: "Nova janela de conversa, com uma cena do assunto, a moral do jogador e as respostas em cartões que dizem o que cada uma faz.",
        en: "New talk window, with a scene of the subject, the player's morale and the answers as cards that say what each one does.",
      },
      {
        pt: "Olheiro: parar o mouse sobre o nome de um jogador na busca mostra a ficha dele, com os atributos que o olheiro conhece.",
        en: "Scout: resting the mouse on a player's name in the search shows his card, with the attributes your scout knows.",
      },
    ],
  },
  {
    version: "8.7.7",
    date: "2026-11-06",
    time: "09:26",
    items: [
      {
        pt: "Olheiro: jogadores à venda mostram, abaixo do valor, quanto o clube pede para vendê-lo. Uma proposta nesse valor é aceita pelo clube. Os jogadores à venda dos seus amigos também aparecem.",
        en: "Scout: players for sale show, under their value, what the club asks to sell him. An offer at that fee is accepted by the club. Your friends' players for sale appear too.",
      },
    ],
  },
  {
    version: "8.7.6",
    date: "2026-11-06",
    time: "09:18",
    items: [
      {
        pt: "Olheiro: filtros de potencial e de nota do relatório (A a E). \"Só jogadores livres\", \"Apenas à venda\" e \"Só pré-contrato\" podem ser marcados juntos e somam os resultados.",
        en: "Scout: filters for potential and for the report grade (A to E). \"Free agents only\", \"For sale only\" and \"Pre-contract only\" can be ticked together and add up their results.",
      },
      {
        pt: "Aposentados: \"Ver perfil\" mostra o jogador como ele estava no último jogo, com bandeira, posição, nível, auge, atributos, seleção e carreira.",
        en: "Retired players: \"Show profile\" shows the player as he was in his last game, with flag, position, level, peak, attributes, national team and career.",
      },
    ],
    fixes: [
      {
        pt: "A busca do olheiro não mostra mais jogadores com quem você já assinou pré-contrato.",
        en: "The scout search no longer lists players who already signed a pre-contract with you.",
      },
    ],
  },
  {
    version: "8.7.5",
    date: "2026-11-06",
    time: "08:52",
    items: [
      {
        pt: "O entorno real de cada estádio das ligas principais agora aparece pintado em volta das arquibancadas: ruas, prédios, parques e árvores.",
        en: "The real surroundings of every stadium in the main leagues now appear painted around the stands: streets, buildings, parks and trees.",
      },
    ],
    fixes: [
      {
        pt: "O goleiro sai em toda bola que cai na grande área quando chega antes de todos, inclusive a que ele mesmo espalmou. Se um zagueiro está perto e à frente da bola, a bola é dele.",
        en: "The keeper comes for every ball that drops in the box when he gets there first, including one he parried himself. A defender close to the ball and goal-side of it plays it instead.",
      },
      {
        pt: "Quando sai numa bola alta, o goleiro vai até a bola na pegada, no soco ou na espalmada.",
        en: "Coming for a high ball, the keeper now reaches it for the catch, the punch or the parry.",
      },
    ],
  },
  {
    version: "8.7.4",
    date: "2026-11-05",
    time: "18:57",
    items: [
      {
        pt: "Na liga com amigos, quando você não tem jogo no dia e um amigo está jogando ao vivo, a partida dele abre sozinha numa janela no canto do Painel. Esconder fecha a janela até o próximo dia de jogos.",
        en: "In a league with friends, when you have no match that day and a friend is playing live, his match opens by itself in a corner window of the Dashboard. Hide closes it until the next match day.",
      },
    ],
  },
  {
    version: "8.7.3",
    date: "2026-11-05",
    time: "18:49",
    items: [
      {
        pt: "Renovar um contrato mostra uma janela com o resultado: o jogador apertando a mão do diretor quando aceita, sozinho na mesa quando recusa, com o rosto e o nome dele.",
        en: "Renewing a contract shows a window with the result: the player shaking the director's hand when he accepts, alone at the desk when he refuses, with his face and name.",
      },
    ],
  },
  {
    version: "8.7.2",
    date: "2026-11-05",
    time: "18:31",
    items: [
      {
        pt: "Na partida, cada arquibancada do seu estádio tem o tamanho dos lugares dela: um setor ampliado fica mais fundo que os outros.",
        en: "In the match, each stand of your ground is drawn as big as its seats: an enlarged stand is deeper than the others.",
      },
      {
        pt: "A tela Clube mostra o seu estádio como ele é: o nome, a forma e o tamanho de cada setor.",
        en: "The Club screen shows your ground as it is: its name, shape and the size of each stand.",
      },
    ],
  },
  {
    version: "8.7.1",
    date: "2026-11-05",
    time: "18:15",
    items: [
      {
        pt: "A partida ao vivo começa na velocidade em que você deixou a anterior (1x, 2x ou 4x).",
        en: "A live match starts at the speed you left the last one at (1x, 2x or 4x).",
      },
    ],
    fixes: [
      {
        pt: "Os vendedores não andam mais pela arquibancada em obra.",
        en: "Vendors no longer walk through a stand under works.",
      },
    ],
  },
  {
    version: "8.7",
    date: "2026-11-05",
    time: "17:22",
    items: [
      {
        pt: "O estádio da partida tem a forma do estádio de verdade: oval, de cantos arredondados ou quadrado. Os estádios pequenos têm arquibancadas separadas, com os cantos abertos.",
        en: "The match stadium has the shape of the real ground: oval, with rounded corners or square. Small grounds have separate stands with open corners.",
      },
      {
        pt: "Em volta do estádio aparecem calçamento, canteiros e árvores, e a cobertura tem borda.",
        en: "Paving, flower beds and trees now show around the stadium, and the roof has a rim.",
      },
    ],
  },
  {
    version: "8.6.9",
    date: "2026-11-05",
    time: "14:27",
    items: [
      {
        pt: "No Elenco, quem está na última temporada de contrato tem um botão amarelo para renovar.",
        en: "On the Squad screen, a player in the last season of his contract has a yellow button to renew.",
      },
    ],
    fixes: [
      {
        pt: "Instalação com 100% de condição não oferece mais reforma.",
        en: "A facility at 100% condition no longer offers a repair.",
      },
    ],
  },
  {
    version: "8.6.8",
    date: "2026-11-05",
    time: "12:14",
    items: [
      {
        pt: "Na Formação, o titular não inscrito na competição do próximo jogo sai da lista: a vaga mostra quem joga no lugar dele.",
        en: "On the Formation screen, a starter not registered for the next match's competition leaves the list: the slot shows who plays instead.",
      },
    ],
  },
  {
    version: "8.6.7",
    date: "2026-11-05",
    time: "10:11",
    items: [
      {
        pt: "Jogador não inscrito na competição não aparece mais como opção na prévia do jogo nem nos reservas da Formação.",
        en: "A player not registered for the competition is no longer an option in the match preview or on the Formation bench.",
      },
    ],
  },
  {
    version: "8.6.6",
    date: "2026-11-05",
    time: "08:58",
    items: [
      {
        pt: "Assistindo ao jogo de um amigo: botão do chat da liga, e reações e frases para mandar na hora, também depois do apito final.",
        en: "Watching a friend's match: a league chat button, plus reactions and phrases to send on the spot, after the final whistle too.",
      },
    ],
  },
  {
    version: "8.6.5",
    date: "2026-11-05",
    time: "08:49",
    items: [
      {
        pt: "O aviso de fim de temporada mostra a liga e o clube daquela temporada, mesmo se você aceitou outra proposta antes de vê-lo.",
        en: "The end of season notice shows the league and club of that season, even if you took another job before seeing it.",
      },
    ],
  },
  {
    version: "8.6.4",
    date: "2026-11-05",
    time: "08:45",
    items: [
      {
        pt: "Um jogo de copa colado num jogo continental agora é remarcado: seu time não joga mais em dias seguidos nesses casos.",
        en: "A cup tie right next to a continental game is now moved: your team no longer plays on consecutive days in these cases.",
      },
      {
        pt: "O jogo ao vivo do seu amigo agora mostra a competição, a rodada ou a fase, e se é ida ou volta, também ao assistir.",
        en: "A friend's live game now shows the competition, the round or stage, and the leg, also when you watch it.",
      },
      {
        pt: "No ranking de técnicos, os outros técnicos humanos aparecem destacados, e há um filtro só para eles.",
        en: "In the managers' ranking, the other human managers stand out, and there is a filter just for them.",
      },
      {
        pt: "Sinalizadores e fogos não saem mais da parte do estádio em obras: vão para outra parte.",
        en: "Flares and fireworks no longer go off in a stand under works: they move to another part of the stadium.",
      },
      {
        pt: "O goleiro recua olhando para o ataque, sem dar as costas para o jogo.",
        en: "The keeper backs off facing the attack instead of turning his back on the play.",
      },
      {
        pt: "O resumo do dia saiu: o dia avança direto. Para ver o relatório de uma partida, clique no resultado dela na semana, no Painel.",
        en: "The day summary is gone: the day just moves on. To see a match report, click its result in the week on the dashboard.",
      },
    ],
  },
  {
    version: "8.6.3",
    date: "2026-11-04",
    time: "22:17",
    items: [
      {
        pt: "Os vendedores não andam mais na parte do estádio em obras.",
        en: "Vendors no longer walk through the part of the stadium under works.",
      },
    ],
  },
  {
    version: "8.6.2",
    date: "2026-11-04",
    time: "22:14",
    items: [
      {
        pt: "A marcação individual ficou mais forte: quando seu time ataca, o marcador sobe menos e continua perto do alvo. Um meia marcando agora tira cerca de 30% dos chutes do adversário marcado, e o marcador ajuda menos no ataque.",
        en: "Man-marking got stronger: when your team attacks, the marker pushes up less and stays near his target. A midfielder marking now takes about 30% of the shots off the marked opponent, and the marker helps less in attack.",
      },
    ],
  },
  {
    version: "8.6.1",
    date: "2026-11-04",
    time: "20:48",
    items: [
      {
        pt: "Os laterais voltaram: a bola agora sai pela linha lateral em desarmes, domínios ruins e cortes perto da beira do campo.",
        en: "Throw-ins are back: the ball now goes out over the touchline from tackles, heavy touches and clearances near the edge of the pitch.",
      },
    ],
  },
  {
    version: "8.6",
    date: "2026-11-04",
    time: "19:38",
    items: [
      {
        pt: "Mentalidade: na ficha do jogador, você pode pôr até 3 jogadores de até 29 anos em acompanhamento com o auxiliar para melhorar o profissionalismo ou o temperamento, aos poucos, temporada a temporada.",
        en: "Mentality: on a player's page you can put up to 3 players aged up to 29 in work with the assistant to improve their professionalism or temperament, little by little, season by season.",
      },
    ],
  },
  {
    version: "8.5",
    date: "2026-11-04",
    time: "19:28",
    items: [
      {
        pt: "Entrosamento: quem acabou de chegar rende um pouco abaixo do nível até completar 15 jogos oficiais pelo clube, ou 10 se tiver companheiros que falam a língua dele. Contratar muita gente de uma vez agora tem preço. O selo aparece no elenco e na ficha.",
        en: "Settling in: a new signing plays a little below his level until he has 15 official games for the club, or 10 with team-mates who speak his language. Signing many players at once now has a price. The badge shows in the squad and on his page.",
      },
      {
        pt: "Empréstimos: a aba Emprestados mostra jogos, gols, assistências, nota, cartões, lesões e a evolução de cada um. Ao aceitar uma proposta de empréstimo, você pode combinar a opção de retorno e chamá-lo de volta com a janela aberta.",
        en: "Loans: the Loaned out tab shows each player's games, goals, assists, rating, cards, injuries and progress. When accepting a loan bid you can agree a recall option and call him back with your window open.",
      },
      {
        pt: "Amistosos: a mensagem mostra os dois times, todos os jogadores, a nota, o fôlego e os atributos que subiram. Cinco reservas entram no segundo tempo.",
        en: "Friendlies: the message shows both teams, every player, the rating, the fitness and the attributes that went up. Five reserves come on in the second half.",
      },
    ],
    fixes: [
      {
        pt: "Chutes de perto e com o gol vazio não vão mais para fora com tanta frequência: a mira agora depende da distância, e os goleiros decidem mais lances.",
        en: "Close-range and open-goal shots no longer go wide so often: the aim now depends on the distance, and keepers decide more of the chances.",
      },
      {
        pt: "O melhor jogador do mundo vindo de um torneio de seleções agora mostra o clube.",
        en: "A world player of the year coming from a national tournament now shows his club.",
      },
    ],
  },
  {
    version: "8.4.7",
    date: "2026-11-04",
    time: "18:09",
    items: [
      {
        pt: "Amistosos na pré-temporada: em Equipe técnica, aba Responsabilidades, o diretor pode marcar um amistoso por sábado livre nas seis semanas antes do próximo jogo oficial, alternando titulares e reservas. O resultado chega na caixa de entrada.",
        en: "Pre-season friendlies: in Coaching staff, Responsibilities tab, the director can arrange a friendly on each free Saturday in the six weeks before the next official game, alternating starters and reserves. The result reaches your inbox.",
      },
    ],
  },
  {
    version: "8.4.6",
    date: "2026-11-04",
    time: "17:55",
    items: [
      {
        pt: "Ao fazer ou receber uma proposta, você vê a situação do jogador: papel no elenco, se está à venda e se está disponível para empréstimo.",
        en: "When making or receiving an offer you see the player's situation: his role in the squad, whether he is for sale and whether he is available on loan.",
      },
    ],
  },
  {
    version: "8.4.5",
    date: "2026-11-04",
    time: "17:46",
    items: [
      {
        pt: "A aba Patrimônio agora tem fotos: casa, carro e relógio mudam a cada nível que você compra, do apartamento à cobertura e do compacto ao superesportivo.",
        en: "The Assets tab now has pictures: your home, car and watch change with every level you buy, from the flat to the penthouse and from the compact to the supercar.",
      },
    ],
  },
  {
    version: "8.4.4",
    date: "2026-11-04",
    time: "17:19",
    items: [
      {
        pt: "Multa rescisória: pague 3 vezes o valor do jogador e o clube não pode recusar. O jogador ainda precisa aceitar o contrato.",
        en: "Release clause: pay 3 times the player's value and the club cannot refuse. The player still has to accept the contract.",
      },
      {
        pt: "A carreira do jogador mostra como ele chegou a cada clube: o valor da transferência, livre, pré-contrato, multa ou base.",
        en: "A player's career shows how he reached each club: the transfer fee, free, pre-contract, clause or academy.",
      },
      {
        pt: "Empréstimo do banco pode ser quitado de uma vez em Finanças, pelo valor que falta.",
        en: "A bank loan can be paid off at once in Finances, for what is left.",
      },
      {
        pt: "Na base, dispense de uma vez quem tem potencial abaixo do valor que você escolher.",
        en: "In the academy, release at once whoever has a potential below the value you choose.",
      },
      {
        pt: "Nomes de jogadores na caixa de entrada abrem o perfil deles.",
        en: "Player names in the inbox open their profile.",
      },
    ],
  },
  {
    version: "8.4.3",
    date: "2026-11-04",
    time: "16:59",
    items: [
      {
        pt: "Clubes renovam com seus principais jogadores antes do último ano de contrato. Ainda dá para fechar pré-contrato com um craque de vez em quando, mas agora é raro.",
        en: "Clubs renew their main players before the last year of the contract. You can still land a star on a pre-contract now and then, but now it is rare.",
      },
    ],
    fixes: [
      {
        pt: "Ao assistir ao jogo de um amigo, o cartão do técnico aparece no campo e nos últimos lances.",
        en: "When watching a friend's match, the manager's card shows on the pitch and in the last moments.",
      },
    ],
  },
  {
    version: "8.4.2",
    date: "2026-11-04",
    time: "16:46",
    items: [
      {
        pt: "O goleiro adiantado não volta mais para pegar na linha o chute que já passou por ele: a defesa acontece onde a bola chega até ele, e a bola que passa fora do alcance entra.",
        en: "An advanced keeper no longer runs back to catch on the line a shot that already went past him: the save happens where the ball reaches him, and a ball beyond his reach goes in.",
      },
    ],
  },
  {
    version: "8.4.1",
    date: "2026-11-04",
    time: "16:24",
    items: [
      {
        pt: "Instalações pesam o dobro: o CT recupera e evolui mais e machuca menos, a base traz safras melhores e mais promessas, e o conforto do estádio rende ingressos mais caros.",
        en: "Facilities weigh twice as much: the training ground recovers and develops more and injures less, the academy brings better intakes and more prospects, and stadium comfort earns dearer tickets.",
      },
    ],
  },
  {
    version: "8.4",
    date: "2026-11-04",
    time: "16:13",
    items: [
      {
        pt: "Renovação do técnico negociável: proponha salário e temporadas. A diretoria aceita ou responde com o máximo que paga, conforme a confiança em você.",
        en: "The manager's renewal can be negotiated: propose a wage and seasons. The board accepts or answers with the most it will pay, depending on its confidence in you.",
      },
      {
        pt: "O dinheiro do técnico agora vale: metas de ganhos na carreira dão conquistas, a proposta de emprego mostra quanto falta para a próxima, e a aba Patrimônio compra casa, carro e relógio.",
        en: "The manager's money now counts: career earnings goals give achievements, a job offer shows how far the next one is, and the Assets tab buys a home, a car and a watch.",
      },
      {
        pt: "Novidades organizadas por mês: o mês atual aberto e os anteriores a um clique.",
        en: "What's new sorted by month: the current month open and the earlier ones a click away.",
      },
    ],
    fixes: [
      {
        pt: "Jogadores não lançam mais bolas para perto da lateral que só serviam para dar lateral ao adversário. Com menos jogadas jogadas fora, saem um pouco mais de chutes e gols.",
        en: "Players no longer play balls next to the touchline that only gave the opponent a throw-in. With fewer moves thrown away, a few more shots and goals come.",
      },
    ],
  },
  {
    version: "8.3.1",
    date: "2026-11-04",
    time: "15:46",
    items: [
      {
        pt: "Empréstimo do banco mais duro: até 15% da receita anual, juros de 15% por temporada, a diretoria só autoriza a partir de 40 e perde confiança em você ao pedir.",
        en: "A tougher bank loan: up to 15% of annual revenue, 15% interest per season, the board only authorises it from 40 and loses confidence in you when you ask.",
      },
      {
        pt: "Sair de um clube devendo ao banco marca a sua carreira: a dívida aparece no ranking de técnicos e derruba a sua reputação para sempre.",
        en: "Leaving a club that still owes the bank marks your career: the debt shows in the manager ranking and lowers your reputation for good.",
      },
    ],
  },
  {
    version: "8.3",
    date: "2026-11-04",
    time: "15:35",
    items: [
      {
        pt: "Empréstimo do banco em Finanças: até 25% da receita anual, pago em parcelas semanais por uma ou duas temporadas, com juros. Se você sair do clube, a dívida fica com ele.",
        en: "Bank loan in Finances: up to 25% of annual revenue, paid weekly over one or two seasons, with interest. If you leave the club, the debt stays with it.",
      },
    ],
  },
  {
    version: "8.2.28",
    date: "2026-11-04",
    time: "11:37",
    items: [
      {
        pt: "Com um jogador a menos, a vaga dele aparece no campinho das substituições: toque num titular e depois na vaga para mudá-lo de posição, sem gastar substituição.",
        en: "A man down, his slot shows on the substitutions pitch: tap a starter, then the slot, to move him there without using a substitution.",
      },
    ],
    fixes: [
      {
        pt: "No cartão do jogador durante a partida, o nível e a nota do jogo aparecem separados. Reservas mostram o nível.",
        en: "On a player's card during the match, his level and his match rating show apart. Substitutes show their level.",
      },
      {
        pt: "Um rosto que falha ao carregar na partida tenta de novo, em vez de ficar em branco até o fim.",
        en: "A face that fails to load in the match tries again instead of staying blank until the end.",
      },
      {
        pt: "Mais 79 clubes ganharam escudo, como Ludogorets, Shakhtar, Lech e Persija.",
        en: "79 more clubs got their crest, such as Ludogorets, Shakhtar, Lech and Persija.",
      },
    ],
  },
  {
    version: "8.2.27",
    date: "2026-11-04",
    time: "10:04",
    items: [
      {
        pt: "Grama sintética e campo com neve redesenhados: a sintética parece um tapete de verdade, e a neve abre até a grama onde os jogadores pisam mais.",
        en: "Synthetic turf and snowy pitches redrawn: synthetic looks like a real carpet, and the snow opens down to the grass where the players tread most.",
      },
    ],
  },
  {
    version: "8.2.26",
    date: "2026-11-04",
    time: "09:56",
    items: [
      {
        pt: "Gramado bom redesenhado: grama mais natural e cortes (listras, xadrez, diagonal e círculos) como diferença suave de tom.",
        en: "Good pitches redrawn: more natural grass, with the mowing (stripes, checks, diagonals and circles) as a soft change of tone.",
      },
    ],
  },
  {
    version: "8.2.25",
    date: "2026-11-04",
    time: "09:49",
    items: [
      {
        pt: "Gramado ruim redesenhado: a grama gasta amarela e abre em terra nas áreas, no círculo central e na faixa dos bandeirinhas, e o campo enlameado mostra terra escura de verdade.",
        en: "Bad pitches redrawn: worn grass turns yellow and opens into soil in the boxes, the centre circle and the assistants' strips, and a muddy pitch shows real dark soil.",
      },
    ],
  },
  {
    version: "8.2.24",
    date: "2026-11-04",
    time: "09:20",
    items: [
      {
        pt: "Menu de substituições: passar o mouse num jogador mostra o mesmo cartão da tela de Formação, com nota, fôlego e atributos.",
        en: "Substitutions menu: hovering a player shows the same card as the Formation screen, with rating, fitness and attributes.",
      },
      {
        pt: "Prêmios repetidos aparecem uma vez só, com a quantidade (Melhor técnico do mundo 2x).",
        en: "Repeated awards appear once, with the count (World manager of the year 2x).",
      },
    ],
    fixes: [
      {
        pt: "Pré-contrato: a negociação agora mostra quando o jogador já assinou, com salário e temporadas, e deixa claro quando ele recusa.",
        en: "Pre-contract: the negotiation now shows when the player has already signed, with wage and seasons, and makes it clear when he refuses.",
      },
    ],
  },
  {
    version: "8.2.23",
    date: "2026-11-04",
    time: "08:57",
    items: [
      {
        pt: "Lendas: agora são os melhores aposentados de cada posição, pela maior nota da carreira, e quem fez uma grande carreira no jogo, com títulos, prêmios ou muitos jogos.",
        en: "Legends: now the best retirees of each position, by career-best rating, and those with a great career in the game, with titles, awards or many games.",
      },
    ],
  },
  {
    version: "8.2.22",
    date: "2026-11-04",
    time: "08:35",
    items: [
      {
        pt: "Lendas: trazer com dinheiro agora também segue a sua lista da temporada; as disponíveis aparecem primeiro.",
        en: "Legends: bringing one back with money now also follows your list for the season; the available ones come first.",
      },
    ],
  },
  {
    version: "8.2.21",
    date: "2026-11-04",
    time: "08:30",
    items: [
      {
        pt: "Na partida, ao trocar de formação, cada jogador agora vai para a vaga que combina com ele.",
        en: "In the match, changing formation now moves each player to the slot that suits him.",
      },
      {
        pt: "Loja de conquistas: a cada temporada você recebe uma lista nova de lendas, com jogadores raros e super raros que custam mais.",
        en: "Achievements shop: every season brings you a new list of legends, with rare and super rare players that cost more.",
      },
    ],
  },
  {
    version: "8.2.20",
    date: "2026-11-04",
    time: "08:17",
    items: [
      {
        pt: "Na partida, ao trocar de formação, um mini campo mostra como o time vai ficar antes de você confirmar.",
        en: "In the match, changing formation now shows a mini pitch with how the team will line up before you confirm.",
      },
      {
        pt: "Olheiro: novo filtro para ver só os jogadores que podem assinar um pré-contrato.",
        en: "Scouting: a new filter shows only the players who can sign a pre-contract.",
      },
    ],
  },
  {
    version: "8.2.19",
    date: "2026-11-04",
    time: "08:05",
    items: [
      {
        pt: "Na partida, as fichas redondas dos jogadores ficaram maiores.",
        en: "In the match, the round player tokens are bigger.",
      },
    ],
  },
  {
    version: "8.2.18",
    date: "2026-11-04",
    time: "07:59",
    items: [
      {
        pt: "Na partida, os jogadores perderam o anel em volta do boneco: agora uma sombra suave na cor do time marca cada um.",
        en: "In the match, players lost the ring around them: a soft shadow in the team colour now marks each one.",
      },
    ],
  },
  {
    version: "8.2.17",
    date: "2026-11-03",
    time: "21:21",
    items: [
      {
        pt: "Grama sintética: o padrão escolhido agora aparece no gramado.",
        en: "Synthetic grass: the chosen pattern now shows on the pitch.",
      },
    ],
  },
  {
    version: "8.2.16",
    date: "2026-11-03",
    time: "20:47",
    items: [
      {
        pt: "Janela de oferta revisada: valor de mercado, quanto seu clube pode pagar, nível e salário pedido aparecem no topo, e os textos dizem o que cada campo faz.",
        en: "Offer window reviewed: market value, what your club can pay, level and asking wage sit at the top, and the texts say what each field does.",
      },
    ],
    fixes: [
      {
        pt: "A oferta agora abre no valor de mercado estimado do jogador, não em um valor antigo que podia ser muito mais alto.",
        en: "An offer now opens at the player's estimated market value, not at an old figure that could be far higher.",
      },
    ],
  },
  {
    version: "8.2.15",
    date: "2026-11-03",
    time: "20:34",
    items: [
      {
        pt: "Oferta por jogador e contrato: botões de menos e mais para o salário e a taxa, no lugar das setinhas do campo.",
        en: "Player offers and contracts: minus and plus buttons for the wage and the fee, instead of the field's tiny arrows.",
      },
    ],
  },
  {
    version: "8.2.14",
    date: "2026-11-03",
    time: "19:37",
    items: [
      {
        pt: "Loja de conquistas: a lista de lendas mostra os jogos e os gols da carreira, não só os da última temporada.",
        en: "Achievements shop: the legend list shows career games and goals, not just the last season's.",
      },
    ],
  },
  {
    version: "8.2.13",
    date: "2026-11-03",
    time: "18:10",
    items: [
      {
        pt: "Loja de conquistas: a lenda aposentada agora sai de uma lista com todas as lendas, com busca pelo nome, e não mais de um sorteio de três.",
        en: "Achievements shop: the retired legend now comes from a list of every legend, with a name search, instead of a draw of three.",
      },
    ],
  },
  {
    version: "8.2.12",
    date: "2026-11-03",
    time: "17:58",
    items: [
      {
        pt: "A maca da partida foi redesenhada: lona entre duas varas, com o jogador deitado no uniforme do time.",
        en: "The match stretcher was redrawn: a canvas between two poles, with the player lying on it in his team kit.",
      },
    ],
  },
  {
    version: "8.2.11",
    date: "2026-11-03",
    time: "17:42",
    items: [
      {
        pt: "Formação: passar o mouse num jogador das listas mostra o mesmo cartão do campo, com posições, nota, energia e atributos.",
        en: "Formation: hovering a player in the lists shows the same card as on the pitch, with positions, rating, energy and attributes.",
      },
      {
        pt: "Campeões: clique no time para abrir a página dele.",
        en: "Champions: click a club to open its page.",
      },
    ],
  },
  {
    version: "8.2.10",
    date: "2026-11-03",
    time: "17:35",
    items: [
      {
        pt: "No campo das substituições, a nota do jogador foi para o rosto e o nome ganhou a largura toda.",
        en: "On the substitutions pitch, the player rating moved onto the face and the name gets the full width.",
      },
    ],
  },
  {
    version: "8.2.9",
    date: "2026-11-03",
    time: "17:32",
    items: [
      {
        pt: "Configurações: a lista agora rola até o fim e o botão Salvar não fica mais em cima das opções.",
        en: "Settings: the list now scrolls to the end and the Save button no longer sits on top of the options.",
      },
    ],
  },
  {
    version: "8.2.8",
    date: "2026-11-03",
    time: "17:26",
    items: [
      {
        pt: "O campo das substituições mantém a linha de quatro reta nas formações livres, sem jogar um jogador para cima e outro para baixo.",
        en: "The substitutions pitch keeps a line of four straight in free formations, with no player pushed up and another pushed down.",
      },
    ],
  },
  {
    version: "8.2.7",
    date: "2026-11-03",
    time: "17:16",
    items: [
      {
        pt: "Quando só falta você na liga, aparece um aviso na tela e o título da aba muda. Em Configurações dá para ligar também a notificação do navegador.",
        en: "When only you are left in your league, a notice shows on the screen and the tab title changes. In Settings you can also turn on a browser notification.",
      },
    ],
    fixes: [
      {
        pt: "Quando o outro técnico simulava o jogo entre vocês, você ficava sem o botão de pronto e o mundo esperava até o prazo. Agora o botão aparece.",
        en: "When the other manager simulated your game, you had no ready button and the world waited until the deadline. The button now shows.",
      },
    ],
  },
  {
    version: "8.2.6",
    date: "2026-11-03",
    time: "15:00",
    items: [
      {
        pt: "Um toque curto avisa quando outro técnico da sua liga fica pronto, também na sala do jogo entre técnicos. Dá para desligar em Configurações.",
        en: "A short chime tells you when another manager in your league is ready, also in the match room between managers. You can turn it off in Settings.",
      },
      {
        pt: "O som da partida continua tocando quando você muda de aba.",
        en: "The match sound keeps playing when you switch tabs.",
      },
    ],
  },
  {
    version: "8.2.5",
    date: "2026-11-03",
    time: "14:41",
    items: [
      {
        pt: "Som novo para chutes e passes na partida ao vivo: uma bola de verdade, curto e no tempo do lance.",
        en: "New sound for shots and passes in the live match: a real ball, short and in time with the play.",
      },
    ],
  },
  {
    version: "8.2.4",
    date: "2026-11-03",
    time: "14:10",
    items: [
      {
        pt: "A faixa do jogador com a bola, embaixo do campo, agora fica centralizada.",
        en: "The band of the player on the ball, under the pitch, is now centred.",
      },
    ],
    fixes: [
      {
        pt: "A mesma faixa não escreve mais \"1 passes\".",
        en: "The same band no longer says \"1 passes\".",
      },
    ],
  },
  {
    version: "8.2.3",
    date: "2026-11-03",
    time: "14:04",
    items: [
      {
        pt: "Clube grande cobra mais: quem tem meta de título e fica longe da briga ouve da diretoria mais cedo, e uma temporada ruim pesa também na seguinte. Vale a partir da próxima temporada e aparece como \"diretoria exigente\" na meta.",
        en: "Big clubs demand more: a title objective far out of the race brings the board down sooner, and a bad season also weighs on the next one. It applies from next season and shows as \"demanding board\" on the objective.",
      },
      {
        pt: "Suas escalações salvas agora guardam o estilo e os eixos e vão com você ao trocar de clube, sem os titulares: ao usar uma no clube novo, o time é escalado com o elenco de lá.",
        en: "Your saved line-ups now keep the style and axes and come with you when you change clubs, without the starters: using one at the new club picks the team from that squad.",
      },
    ],
  },
  {
    version: "8.2.2",
    date: "2026-11-03",
    time: "13:53",
    items: [
      {
        pt: "Na Formação, ao passar o mouse num jogador aparecem as posições que ele faz: a natural, as que ele joga bem e as que precisam de treino.",
        en: "On the Formation screen, hovering a player shows the positions he can play: his natural one, those he plays well and those that need training.",
      },
    ],
    fixes: [
      {
        pt: "O OVR do banco na Formação agora é o da posição natural do jogador, o mesmo do campo quando ele joga nela. Fora de posição, o número mostra as duas notas ao passar o mouse.",
        en: "The bench rating on the Formation screen is now the one at the player's natural position, the same as on the pitch when he plays there. Out of position, hovering the number shows both ratings.",
      },
      {
        pt: "A área de revisão do VAR não invade mais o campo; o árbitro assiste ao lado do monitor, fora da linha.",
        en: "The VAR review area no longer covers the pitch; the referee watches beside the monitor, outside the line.",
      },
      {
        pt: "Lendas compradas antes e que saíram do clube agora mostram o clube atual e o link para o perfil.",
        en: "Legends bought earlier who left the club now show their current club and a link to their profile.",
      },
    ],
  },
  {
    version: "8.2.1",
    date: "2026-11-03",
    time: "13:06",
    items: [
      {
        pt: "Jogadores com o mesmo nome abreviado agora mostram o primeiro nome: Jude Bellingham no Real Madrid e Jobe Bellingham no Dortmund.",
        en: "Players with the same abbreviated name now show their first name: Jude Bellingham at Real Madrid and Jobe Bellingham at Dortmund.",
      },
    ],
  },
  {
    version: "8.2",
    date: "2026-11-02",
    time: "19:05",
    items: [
      {
        pt: "Busca por time na tela de ligas: digite o nome, veja os times agrupados por país e abra a liga com a linha do time destacada.",
        en: "Team search on the leagues screen: type the name, see the teams grouped by country and open the league with the team's row highlighted.",
      },
      {
        pt: "Histórico de campeões em Estatísticas: um quadro com os campeões de cada competição por temporada, com a marca de técnico humano. Clique numa competição para ver os técnicos e quem tem mais títulos.",
        en: "Champions history in Stats: a board with each competition's champions by season, with the human manager mark. Click a competition to see the managers and who has the most titles.",
      },
    ],
  },
  {
    version: "8.1.53",
    date: "2026-11-02",
    time: "18:24",
    items: [
      {
        pt: "Ligas com o mesmo nome agora mostram o país: \"Premier League (Armênia)\", \"Bundesliga (Áustria)\".",
        en: "Leagues that share a name now show the country: \"Premier League (Armenia)\", \"Bundesliga (Austria)\".",
      },
    ],
    fixes: [
      {
        pt: "O aviso de quem assiste à sua partida agora fica na faixa de amigos, acima do campo.",
        en: "The notice of who is watching your match now sits in the friends strip, above the pitch.",
      },
      {
        pt: "No painel de substituições, enfileirar uma troca não empurra mais o campo para baixo.",
        en: "In the substitution panel, queueing a change no longer pushes the pitch down.",
      },
    ],
  },
  {
    version: "8.1.52",
    date: "2026-10-30",
    time: "20:11",
    items: [
      {
        pt: "Na partida, a lateral de cima ganhou a área de revisão do VAR, com o monitor: numa revisão, o árbitro corre até ele, olha o lance e volta com a decisão. A revisão continua com a mesma duração.",
        en: "In the match, the top touchline now has the VAR review area with its monitor: on a review the referee runs to it, watches the play and comes back with the decision. The review lasts as long as before.",
      },
    ],
  },
  {
    version: "8.1.51",
    date: "2026-10-30",
    time: "19:56",
    items: [
      {
        pt: "O goleiro agora sai nos cruzamentos que caem até a marca do pênalti quando chega antes de todos: segura alguns, soca ou espalma os mais longe.",
        en: "The keeper now comes for crosses dropping as far as the penalty spot when he gets there first: he holds some, punches or parries the deeper ones.",
      },
    ],
    fixes: [
      {
        pt: "O ultimato da diretoria agora conta só os jogos de liga que restam na temporada e acaba junto com ela, sem pedir pontos impossíveis.",
        en: "The board's ultimatum now counts only the league matches left in the season and ends with it, never asking for impossible points.",
      },
    ],
  },
  {
    version: "8.1.50",
    date: "2026-10-30",
    time: "17:22",
    items: [
      {
        pt: "Na partida, cada banco ganhou uma caixa térmica e garrafinhas de água no gramado ao lado.",
        en: "In the match, each bench now has a cooler box and water bottles on the grass beside it.",
      },
    ],
  },
  {
    version: "8.1.49",
    date: "2026-10-30",
    time: "17:03",
    items: [
      {
        pt: "Na Formação, ao passar o mouse num jogador aparecem também os quatro atributos que contam na posição dele (finalização, velocidade, desarme...).",
        en: "On the Formation screen, hovering a player also shows the four attributes that count in his position (finishing, speed, tackling...).",
      },
      {
        pt: "Rivais no Painel: os lances do jogo ao vivo do amigo aparecem como linha do tempo, cada time do seu lado, com o minuto no meio.",
        en: "Rivals on the Dashboard: a friend's live game moments show as a timeline, each team on its own side, the minute in the middle.",
      },
      {
        pt: "Seleções: a convocação mostra idade e assistências.",
        en: "National teams: the squad list shows age and assists.",
      },
    ],
    fixes: [
      {
        pt: "Nome do jogador no campo maior e mais legível.",
        en: "Player names on the pitch are bigger and easier to read.",
      },
      {
        pt: "A tela da partida não muda mais de tamanho quando alguém começa ou para de assistir.",
        en: "The match screen no longer resizes when someone starts or stops watching.",
      },
    ],
  },
  {
    version: "8.1.48",
    date: "2026-10-30",
    time: "16:49",
    items: [
      {
        pt: "HUD na partida, estilo FIFA: quando um jogador seu pega a bola, uma faixa embaixo do campo mostra rosto, número, nome, posição, nota geral, quatro atributos da posição dele, a nota no jogo, o fôlego e os números do dia.",
        en: "A FIFA-style HUD in the match: when one of your players gets the ball, a band under the pitch shows his face, number, name, position, overall, four attributes for his position, his match rating, fitness and today's numbers.",
      },
    ],
  },
  {
    version: "8.1.47",
    date: "2026-10-30",
    time: "16:42",
    items: [
      {
        pt: "Painel de substituições: os cartões dos jogadores no campinho não ficam mais um por cima do outro em nenhuma formação.",
        en: "Substitution panel: the players' cards on the small pitch never overlap any more, whatever the formation.",
      },
    ],
  },
  {
    version: "8.1.46",
    date: "2026-10-30",
    time: "16:33",
    items: [
      {
        pt: "Apito do juiz refeito: tom firme e agudo com a vibração da bolinha, no lugar do som que parecia um passarinho.",
        en: "The referee's whistle redone: a steady, shrill tone with the pea's rattle, instead of the sound that was like a bird.",
      },
    ],
  },
  {
    version: "8.1.45",
    date: "2026-10-30",
    time: "16:26",
    items: [
      {
        pt: "Som da partida com gravações: torcida de verdade ao fundo, coro quando a bola chega perto do gol, o grito do gol, o \"uh\" da chance perdida, chute, rede e apito.",
        en: "Match sound with recordings: a real crowd in the background, a chant when the ball nears the goal, the goal roar, the crowd's groan at a near miss, ball strikes, the net and the whistle.",
      },
    ],
  },
  {
    version: "8.1.44",
    date: "2026-10-30",
    time: "16:05",
    items: [
      {
        pt: "Som na partida: torcida que cresce perto do gol, apito do juiz, chute, rede, o grito do gol e o \"uh\" da torcida na chance perdida. Liga e desliga no botão Som da partida; volume em Configurações. Começa no primeiro clique na tela.",
        en: "Match sound: a crowd that rises near the goal, the referee's whistle, the strike of the ball, the net, the goal roar and the crowd's groan at a near miss. Switch it with the Sound button in the match; volume in Settings. It starts on your first click on the screen.",
      },
      {
        pt: "Estilo dos craques: quem dribla bem passa pelo marcador com pedalada ou giro sobre a bola, e o passe de primeira ganha um toque rápido na tela.",
        en: "Star style: a good dribbler beats his man with a step-over or a turn on the ball, and a first-time pass gets a quick flick on screen.",
      },
    ],
  },
  {
    version: "8.1.43",
    date: "2026-10-30",
    time: "15:51",
    items: [
      {
        pt: "Rescisão amigável: na ficha do seu jogador, Rescindir encerra o contrato pagando uma multa. A multa vai de metade a todo o salário que falta, conforme a importância dele no elenco, e nunca passa de metade do valor de mercado. Ele sai livre na hora.",
        en: "Friendly termination: on your player's page, Terminate ends his contract for a fee. It runs from half to all of the wages left, by how much he matters to the squad, and never goes past half his market value. He leaves as a free agent at once.",
      },
    ],
  },
  {
    version: "8.1.42",
    date: "2026-10-30",
    time: "15:42",
    items: [
      {
        pt: "Faltas com contato: quem sofre é jogado para a frente e rola no chão, quem comete entra na dividida, e o juiz corre até o local.",
        en: "Fouls with contact: the fouled player is thrown forward and rolls, the offender steps into the challenge, and the referee runs to the spot.",
      },
      {
        pt: "No cartão, dois companheiros do punido vão reclamar com o juiz.",
        en: "On a card, two of the booked player's team-mates go and protest to the referee.",
      },
      {
        pt: "Falta direta: o cobrador ajeita a bola, toma distância e corre para bater, como no pênalti.",
        en: "Direct free kicks: the taker places the ball, steps back and runs in, as on a penalty.",
      },
      {
        pt: "Bola alta disputada: os dois jogadores sobem juntos, e às vezes quem perde vai ao chão. A cabeçada para o gol vem com o corpo na bola.",
        en: "Contested high balls: both players go up together, and the loser sometimes ends on the ground. A header at goal throws the body at the ball.",
      },
      {
        pt: "Escanteio e falta cruzada: empurra-empurra na área enquanto o cobrador se prepara.",
        en: "Corners and crossed free kicks: pushing and pulling in the box while the taker gets ready.",
      },
    ],
  },
  {
    version: "8.1.41",
    date: "2026-10-30",
    time: "15:30",
    items: [
      {
        pt: "Comemoração de gol em campo: quem marcou corre para a bandeirinha, para a torcida ou para os companheiros, o time chega junto e depois todos voltam andando para a saída de bola.",
        en: "Goal celebrations on the pitch: the scorer runs to the corner flag, to the crowd or to his team-mates, the team joins him, then everyone walks back for the kickoff.",
      },
      {
        pt: "Corrida mais fluida: os jogadores fazem curvas em vez de mudar de direção em linha reta.",
        en: "Smoother running: players curve round instead of turning in straight lines.",
      },
      {
        pt: "Bola mais real: passe longo sai um pouco do chão, lançamento e cruzamento fazem o arco completo e a bola que cai solta quica.",
        en: "A truer ball: a long pass lifts off the ground a little, long balls and crosses make a full arc, and a ball that drops loose bounces.",
      },
      {
        pt: "Broadcast na janela própria segue o amigo: quando o jogo dele acaba, ela espera o próximo e entra sozinha. O botão para abrir essa janela agora tem nome, Outra janela.",
        en: "The broadcast in its own window follows your friend: when his match ends it waits for the next one and joins on its own. The button that opens it is now labelled New window.",
      },
    ],
    fixes: [
      {
        pt: "O letreiro de gol não mostra mais uma imagem quebrada quando o jogador não tem foto.",
        en: "The goal card no longer shows a broken image when the player has no photo.",
      },
    ],
  },
  {
    version: "8.1.40",
    date: "2026-10-30",
    time: "15:00",
    items: [
      {
        pt: "Aposentados favoritos: marque com a estrela em Estatísticas, Aposentados, e ache de novo na aba Favoritos.",
        en: "Favourite retired players: star them in Stats, Retired, and find them again in the Favourites tab.",
      },
      {
        pt: "Broadcast em janela própria: o botão no topo da janela abre o jogo do amigo numa janela do navegador, que dá para levar a outro monitor e que não recarrega ao trocar de tela.",
        en: "Broadcast in its own window: the button at the top opens your friend's match in a browser window you can move to another monitor, and it never reloads when you change screen.",
      },
      {
        pt: "As telas abrem mais rápido ao navegar, e a janela flutuante do broadcast volta quase na hora.",
        en: "Screens open faster as you navigate, and the floating broadcast window comes back almost at once.",
      },
    ],
  },
  {
    version: "8.1.39",
    date: "2026-10-30",
    time: "14:46",
    items: [
      {
        pt: "Assistir ao jogo de um amigo durante a sua partida abre a janela flutuante, como no Painel.",
        en: "Watching a friend's match during your own opens the floating window, as on the dashboard.",
      },
      {
        pt: "Na Evolução, o campinho mostra onde o jogador joga naturalmente e onde precisa se adaptar, para escolher a posição de treino.",
        en: "In Development, the little pitch shows where the player plays naturally and where he needs to adapt, to pick a training position.",
      },
    ],
    fixes: [
      {
        pt: "Lendas e renascidos voltam com o rosto do jogador original.",
        en: "Legends and reborn players come back with the original player's face.",
      },
    ],
  },
  {
    version: "8.1.38",
    date: "2026-10-30",
    time: "14:42",
    items: [
      {
        pt: "Um rosto novo que podia aparecer só com as iniciais agora carrega.",
        en: "A new face that could show only the initials now loads.",
      },
    ],
  },
  {
    version: "8.1.37",
    date: "2026-10-30",
    time: "14:38",
    items: [
      {
        pt: "Tela de substituições com o campo na vertical, igual ao da Formação: rosto, posição, nota e fôlego de cada jogador, sem nada um em cima do outro.",
        en: "Substitutions screen with the pitch upright, as in Formation: each player's face, position, rating and fitness, nothing on top of anything else.",
      },
      {
        pt: "Cartão para o técnico agora aparece no mesmo letreiro de TV do cartão de jogador, com a foto dele.",
        en: "A card for the manager now shows in the same TV lower third as a player's card, with his photo.",
      },
      {
        pt: "Na sua partida aparece quem está assistindo à transmissão.",
        en: "Your match shows who is watching the broadcast.",
      },
      {
        pt: "A lista de jogadores da partida segue a ordem do campo.",
        en: "The match player list follows the pitch order.",
      },
    ],
    fixes: [
      {
        pt: "Rostos quebrados (cabeça cortada, duas cabeças) refeitos, inclusive no resumo do dia.",
        en: "Broken faces (cut-off head, two heads) repainted, the day summary included.",
      },
      {
        pt: "A transmissão de um amigo volta sozinha quando a partida reaparece.",
        en: "A friend's broadcast comes back on its own when the match is live again.",
      },
    ],
  },
  {
    version: "8.1.36",
    date: "2026-10-30",
    time: "13:54",
    items: [
      {
        pt: "Fisioterapia e refeitório com teto de ripas de madeira e paredes em painéis, no mesmo estilo da piscina e da academia.",
        en: "Physio room and canteen with a timber slatted ceiling and panelled walls, in the same style as the pool and the gym.",
      },
    ],
  },
  {
    version: "8.1.35",
    date: "2026-10-30",
    time: "13:43",
    items: [
      {
        pt: "Tela de substituições no visual novo: campo pintado, rosto de cada jogador e cartões que nunca ficam um em cima do outro.",
        en: "Substitutions screen in the new look: a painted pitch, each player's face and cards that never sit on top of each other.",
      },
    ],
  },
  {
    version: "8.1.34",
    date: "2026-10-30",
    time: "12:05",
    items: [
      {
        pt: "Amigos, conversas e a transmissão de um jogo abrem em janelas que você arrasta e redimensiona, e elas ficam onde você deixou. Dá para assistir enquanto mexe no seu time.",
        en: "Friends, chats and a match broadcast open in windows you can drag and resize, and they stay where you left them. You can watch while you manage your team.",
      },
      {
        pt: "Transmissão mais estável, sem engasgos, e mostra \"Pausado\" quando quem joga pausa a partida.",
        en: "Smoother broadcast without stutters, and it shows \"Paused\" when the player pauses the match.",
      },
    ],
  },
  {
    version: "8.1.33",
    date: "2026-10-30",
    time: "12:02",
    items: [
      {
        pt: "Clube: gramado gasto dos primeiros níveis com falhas de verdade, banheira de gelo na fisioterapia a partir do nível 6 e alojamento da base com níveis 5, 6 e 7 diferentes.",
        en: "Club: the low-level pitch shows real worn patches, the physio room has an ice bath from level 6, and academy lodging levels 5, 6 and 7 look different.",
      },
    ],
  },
  {
    version: "8.1.32",
    date: "2026-10-30",
    time: "11:54",
    items: [
      {
        pt: "Messi e Neymar com rosto novo, no mesmo traço do resto do elenco.",
        en: "Messi and Neymar have new faces, drawn like the rest of the squad.",
      },
    ],
  },
  {
    version: "8.1.31",
    date: "2026-10-30",
    time: "10:56",
    items: [
      {
        pt: "Clube: cada nível das instalações (1 a 10) tem o próprio desenho, com céu e paisagem nas áreas externas, e fisioterapia, refeitório e piscina mais caprichados.",
        en: "Club: every facility level (1 to 10) has its own painting, with sky and landscape outdoors, and richer physio room, canteen and pool.",
      },
    ],
  },
  {
    version: "8.1.30",
    date: "2026-10-30",
    time: "10:49",
    items: [
      {
        pt: "Retratos novos do Messi e do Neymar.",
        en: "New portraits of Messi and Neymar.",
      },
    ],
  },
  {
    version: "8.1.29",
    date: "2026-10-30",
    time: "10:38",
    items: [
      {
        pt: "As telas abrem mais rápido: o Painel ficou quase quatro vezes menor, e os textos e as novidades só carregam quando usados.",
        en: "Screens open faster: the dashboard is almost four times smaller, and texts and the news load only when used.",
      },
      {
        pt: "Partida mais leve em telas de alta resolução, sem engasgos ao salvar o andamento e com a lista de notas atualizada sem pesar.",
        en: "A lighter match on high-resolution screens, no stutter while saving progress, and a lighter player ratings list.",
      },
    ],
  },
  {
    version: "8.1.28",
    date: "2026-10-30",
    time: "10:25",
    items: [
      {
        pt: "Partida: jogadores maiores (bonecos e discos), movimento mais suave, e os bandeirinhas aceleram e freiam ao acompanhar a linha.",
        en: "Match: bigger players (figures and discs), smoother movement, and the assistant referees speed up and brake along the line.",
      },
    ],
  },
  {
    version: "8.1.27",
    date: "2026-10-30",
    time: "10:15",
    items: [
      {
        pt: "Olheiro: a busca filtra também por posição específica (zagueiro, laterais, alas, volante, meias, pontas, centroavante).",
        en: "Scout: the search also filters by a specific position (centre-back, full-backs, wing-backs, midfield roles, wingers, striker).",
      },
    ],
  },
  {
    version: "8.1.26",
    date: "2026-10-30",
    time: "10:08",
    items: [
      {
        pt: "Painel: as notícias rolam como a caixa de entrada e abrem a matéria com um clique.",
        en: "Dashboard: the news scroll like the inbox and open the story with a click.",
      },
      {
        pt: "Olheiro: o nome de um jogador livre abre a ficha com os atributos que os olheiros conhecem.",
        en: "Scout: a free agent's name opens his card with the attributes the scouts know.",
      },
      {
        pt: "Jogador livre veterano aceita contrato até o fim da temporada, e a proposta já abre na duração que ele aceita.",
        en: "A veteran free agent accepts a deal to the end of the season, and the offer opens on the length he accepts.",
      },
    ],
  },
  {
    version: "8.1.25",
    date: "2026-10-30",
    time: "09:55",
    items: [
      {
        pt: "Formação: o campo ganhou gramado pintado, e jogadores de posições próximas (como o meia do 4-3-1-2) não ficam mais um em cima do outro.",
        en: "Formation: a painted pitch, and players in close positions (like the 4-3-1-2 attacking midfielder) no longer sit on top of each other.",
      },
      {
        pt: "Prévia da partida: todas as opções no topo, com um botão só para iniciar o jogo.",
        en: "Match preview: every option at the top, with a single button to start the match.",
      },
      {
        pt: "Clube: com o item no nível máximo, a reforma aparece clara no painel.",
        en: "Club: with an item at the top level, the repair option is shown clearly.",
      },
      {
        pt: "Novidades: cada atualização mostra o horário em que saiu.",
        en: "What's new: every update shows the time it came out.",
      },
    ],
  },
  {
    version: "8.1.24",
    date: "2026-10-30",
    time: "09:39",
    items: [
      {
        pt: "Bandeirinhas de escanteio novas, com o pano na cor do mandante.",
        en: "New corner flags, the cloth in the home club's colour.",
      },
      {
        pt: "Na substituição, quem sai caminha para fora do campo, e a placa do quarto árbitro mostra os números de quem sai e de quem entra.",
        en: "On a substitution the player going off walks off the pitch, and the fourth official's board shows the numbers going off and coming on.",
      },
    ],
  },
  {
    version: "8.1.23",
    date: "2026-10-30",
    time: "09:30",
    items: [
      {
        pt: "Caixa de entrada com a lista de mensagens do mesmo tamanho da leitura e os ícones na cor da categoria.",
        en: "The inbox with the message list as wide as the reading pane and the icons in their category colour.",
      },
      {
        pt: "O Reportar é só a bandeira vermelha em todas as telas.",
        en: "Report is just the red flag on every screen.",
      },
    ],
  },
  {
    version: "8.1.22",
    date: "2026-10-30",
    time: "09:27",
    items: [
      {
        pt: "Tela do Clube com o estádio pintado visto de cima, arquibancadas coloridas pela ocupação, e o gramado com a mesma grama pintada da partida, também na prévia do jogo.",
        en: "The Club screen with a painted top-down stadium, stands shaded by occupancy, and the pitch with the same painted grass as the match, also in the match preview.",
      },
    ],
  },
  {
    version: "8.1.21",
    date: "2026-10-30",
    time: "09:22",
    items: [
      {
        pt: "Caixa de entrada como na arte nova: a mensagem mais recente com a ilustração grande no Painel, ícones em quadrados neutros e a lista de mensagens mais larga.",
        en: "The inbox as in the new art: the newest message with its big illustration on the Dashboard, icons on neutral tiles and a wider message list.",
      },
      {
        pt: "Na partida, o Reportar é só a bandeira vermelha, sempre no mesmo lugar.",
        en: "In the match, Report is just the red flag, always in the same spot.",
      },
    ],
  },
  {
    version: "8.1.20",
    date: "2026-10-30",
    time: "09:08",
    items: [
      {
        pt: "Estádio mais vivo: placas de LED novas com propaganda na língua do mandante, bandeirinhas de escanteio, área técnica marcada, tapete com o escudo na saída do túnel, cantos da arquibancada curvos, câmeras de TV, repórter, seguranças e vendedores na torcida.",
        en: "A livelier stadium: new LED boards with ads in the home club's language, corner flags, marked technical areas, a crest mat at the tunnel, curved stand corners, TV cameras, a reporter, stewards and vendors in the crowd.",
      },
      {
        pt: "Na partida, Zoom, Replay e Bonecos acima da lista do time, Amigos e Reportar acima do resumo, botão para pular o replay e os dois técnicos no resumo.",
        en: "In the match, Zoom, Replay and Figures above the team list, Friends and Report above the summary, a button to skip the replay and both managers in the summary.",
      },
      {
        pt: "Quando as camisas se confundem, o visitante joga com o segundo uniforme. Técnico suspenso ou expulso pode passar ordens ao auxiliar.",
        en: "When the shirts clash, the away side wears its second kit. A banned or sent-off manager can give orders to his assistant.",
      },
      {
        pt: "Escalação mais compacta, com titulares e reservas lado a lado. Cores no estado e na moral dos jogadores.",
        en: "A more compact lineup screen with starters and bench side by side. Colours for the players' status and morale.",
      },
      {
        pt: "Mensagens da caixa de entrada com o botão da ação (reformar, renovar e outras). Obras das instalações com arte nova.",
        en: "Inbox messages with a button for the action (repair, renew and more). New art for facility works.",
      },
      {
        pt: "Abas de cima com o ícone sobre o nome e o botão Reportar igual em todas as telas.",
        en: "Top tabs with the icon above the name and the same Report button on every screen.",
      },
    ],
    fixes: [
      { pt: "Uma vitória não derruba mais a diretoria.", en: "A win no longer lowers the board." },
      { pt: "Joias do olheiro sem nota.", en: "Scouting gems without a grade." },
      { pt: "Contagem do pênalti visível e sem reiniciar.", en: "The penalty countdown is visible and no longer restarts." },
      { pt: "Escanteio depois de defesa ou desvio não aparece mais como chute para fora.", en: "A corner after a save or deflection no longer shows as a shot wide." },
    ],
  },
  {
    version: "8.1.19",
    date: "2026-10-30",
    time: "08:35",
    items: [
      {
        pt: "Na partida, botão Bonecos: os jogadores como bonecos ou como discos com o rosto, trocado a qualquer momento. O disco ganhou um aro novo na cor do time.",
        en: "In the match, a Figures switch: players as figures or as discs with the face, switched at any moment. The disc has a new rim in the team colour.",
      },
      {
        pt: "O rosto de quem está com a bola aparece grande ao lado do nome.",
        en: "The face of the player on the ball shows big beside his name.",
      },
      {
        pt: "Gramado gasto, lamacento e híbrido com a pintura própria de cada um.",
        en: "Worn, muddy and hybrid pitches with their own painted look.",
      },
      {
        pt: "Caixa de entrada do Painel com todas as mensagens recentes em rolagem e os ícones de cada categoria, maiores também na caixa de entrada.",
        en: "The Dashboard inbox lists every recent message in a scrolling box with each category's icon, also bigger in the inbox.",
      },
    ],
  },
  {
    version: "8.1.18",
    date: "2026-10-30",
    time: "08:19",
    items: [
      {
        pt: "Conquistas com as medalhas maiores e a medalha das secretas. As molduras do perfil aparecem como cartões com o seu rosto.",
        en: "Achievements with bigger medals and a medal for the secret ones. The profile frames show as cards with your face.",
      },
      {
        pt: "Novo jogo com o fundo da prancheta mais visível e a barra de etapas.",
        en: "New game with a more visible tactics board behind it and a step bar.",
      },
      {
        pt: "O bandeirão gigante saiu da torcida e da escolha do estádio. As bandeirinhas dos torcedores continuam.",
        en: "The giant flag is gone from the crowd and from the stadium choices. The fans' small flags stay.",
      },
    ],
  },
  {
    version: "8.1.17",
    date: "2026-10-30",
    time: "08:03",
    items: [
      {
        pt: "Partida: botões de zoom e replay na barra para ligar e desligar na hora; cartões com a foto do jogador no estilo de transmissão; pênalti com corrida e paradinha.",
        en: "Match: zoom and replay buttons on the bar to switch on and off at any time; cards with the player's photo in broadcast style; penalties with a run-up and a stutter.",
      },
      {
        pt: "Cada jogador tem o próprio número na partida (o reserva não herda mais o de quem saiu); as placas de LED de baixo saíram de cima dos bancos; grama com textura de foto quando o gramado pintado não é usado.",
        en: "Every player has his own number in the match (a substitute no longer takes the number of the player he replaced); the bottom LED boards moved off the benches; photo grass texture when the painted pitch is not used.",
      },
    ],
  },
  {
    version: "8.1.16",
    date: "2026-10-30",
    time: "07:26",
    items: [
      {
        pt: "Partida: o reserva entra pelo meio-campo, junto aos bancos, e corre até a posição; a maca leva o jogador lesionado até o túnel; o impedimento mostra a faixa entre a linha e o jogador.",
        en: "Match: the substitute comes on at the halfway line by the benches and runs to his position; the stretcher carries the injured player into the tunnel; offside shows the strip between the line and the player.",
      },
    ],
  },
  {
    version: "8.1.15",
    date: "2026-10-30",
    time: "07:21",
    items: [
      {
        pt: "Estádio da partida como na arte nova: espaço em volta do campo com placas de LED grandes, fotógrafos e bancos, arquibancada com as fileiras de cadeiras, torres de refletor nos cantos e o facho de luz sobre o campo à noite.",
        en: "The match stadium as in the new art: room around the pitch with big LED boards, photographers and benches, stands with the rows of seats, floodlight towers in the corners and their light on the pitch at night.",
      },
    ],
  },
  {
    version: "8.1.14",
    date: "2026-10-30",
    time: "06:46",
    items: [
      {
        pt: "Rostos pintados também para os técnicos dos outros clubes, a comissão técnica e os árbitros.",
        en: "Painted faces for the other clubs' managers, the coaching staff and the referees too.",
      },
    ],
  },
  {
    version: "8.1.13",
    date: "2026-10-30",
    time: "06:39",
    items: [
      {
        pt: "Partida: sem o número embaixo dos jogadores, que passava para quem entrava na substituição.",
        en: "Match: no number under the players any more; a substitute used to take the number of the player he replaced.",
      },
      {
        pt: "Tela inicial: a lista de jogos salvos com o mesmo fundo do cartão de cima.",
        en: "Start screen: the saved games list has the same background as the card above it.",
      },
    ],
  },
  {
    version: "8.1.12",
    date: "2026-10-29",
    time: "23:28",
    items: [
      {
        pt: "Partida com o resto da arte nova: bola girando, traves e rede, arquibancada, túnel na cor do clube, torres de iluminação, bancos com cobertura, placas de LED com moldura, fogos, fumaça e flashes dos fotógrafos.",
        en: "The match with the rest of the new art: a spinning ball, posts and net, the stands, a tunnel in the club colours, floodlight towers, covered benches, framed LED boards, fireworks, smoke and the photographers' flashes.",
      },
      {
        pt: "Gramado com neve nos jogos de neve (com bola laranja) e neblina em parte dos jogos nublados e frios. A neblina é só visual e não muda o jogo.",
        en: "A snowy pitch in snow matches (with an orange ball) and fog in some overcast and cold matches. The fog is only visual and does not change the game.",
      },
      {
        pt: "Pênalti com cavadinha e com batida de chapa no canto.",
        en: "Penalties with a chip down the middle and a placed side-foot finish into the corner.",
      },
      {
        pt: "Corte do gramado sem padrão, em Clube. Em Configurações, os jogadores podem ficar com proporção mais realista.",
        en: "A plain mowing pattern in Club. In Settings, the players can have more realistic proportions.",
      },
      {
        pt: "Ícones novos nas abas e na caixa de entrada, logo e ícone do jogo novos, e imagem própria ao compartilhar o link.",
        en: "New icons in the tabs and the inbox, a new logo and game icon, and a proper image when the link is shared.",
      },
    ],
  },
  {
    version: "8.1.11",
    date: "2026-10-29",
    time: "17:30",
    items: [
      {
        pt: "Visual novo também fora da partida: fundo pintado na tela inicial e no novo jogo, desenhos das instalações do clube, ilustração nas mensagens, medalhas das conquistas e moldura do rosto do técnico.",
        en: "The new look outside the match too: painted backgrounds on the start and new game screens, club facility drawings, illustrations in the messages, achievement medals and the manager's face frame.",
      },
      {
        pt: "Qualidade gráfica em Configurações (automática, alta ou leve). A leve tira fogos, flashes, movimento da torcida e chuva; a automática passa para leve quando a partida fica lenta. Com a opção de reduzir movimento do sistema, a partida e o pênalti ficam sem esses efeitos.",
        en: "Graphics quality in Settings (automatic, high or light). Light drops fireworks, flashes, crowd movement and rain; automatic switches to light when the match runs slowly. With the system's reduce motion option, the match and the penalty skip those effects.",
      },
    ],
  },
  {
    version: "8.1.10",
    date: "2026-10-29",
    time: "17:14",
    items: [
      {
        pt: "Pênalti com o visual novo: estádio pintado conforme o clima, batedor e goleiro de corpo inteiro (corrida, chute, mergulho, defesa com a bola nas mãos) e bola com gomos girando.",
        en: "Penalties in the new look: a painted stadium by the weather, full-body taker and keeper (run-up, kick, dive, save with the ball in the hands) and a spinning panelled ball.",
      },
    ],
  },
  {
    version: "8.1.9",
    date: "2026-10-29",
    time: "17:01",
    items: [
      {
        pt: "Gol com letreiro de TV na partida: foto de quem marcou, minuto, time e placar.",
        en: "Goals get a TV caption in the match: the scorer's photo, the minute, the team and the score.",
      },
      {
        pt: "Replay do gol em câmera lenta e câmera que segue a bola, os dois com opção em Configurações.",
        en: "Slow-motion goal replay and a camera that follows the ball, both with an option in Settings.",
      },
      {
        pt: "No lateral, o jogador segura a bola sobre a cabeça antes de cobrar. O goleiro soca a bola quando não consegue agarrar, e alguns gols são comemorados de joelho.",
        en: "At a throw-in the player holds the ball over their head before throwing. The keeper punches the ball when they can't catch it, and some goals are celebrated with a knee slide.",
      },
    ],
  },
  {
    version: "8.1.8",
    date: "2026-10-29",
    time: "16:40",
    items: [
      {
        pt: "Torcida com o visual novo: cada torcedor tem roupa, cabelo, boné e cachecol próprios, e quem leva gol põe as mãos na cabeça. Os fotógrafos atrás dos gols também ganharam o visual novo.",
        en: "The crowd in the new look: every fan has their own clothes, hair, cap and scarf, and the side that concedes holds their heads. The photographers behind the goals have the new look too.",
      },
    ],
  },
  {
    version: "8.1.7",
    date: "2026-10-29",
    time: "16:32",
    items: [
      {
        pt: "Árbitro, bandeirinhas, técnicos e médicos também viraram bonecos animados. O quarto árbitro aparece entre os bancos e levanta a placa nas substituições.",
        en: "Referee, assistants, managers and medics are now animated figures too. The fourth official stands between the benches and raises the board at substitutions.",
      },
    ],
  },
  {
    version: "8.1.6",
    date: "2026-10-29",
    time: "16:16",
    items: [
      {
        pt: "Jogadores desenhados como bonecos animados na partida: andam, correm, chutam, cabeceiam, dão carrinho, caem e comemoram. O rosto aparece no nome de quem está com a bola.",
        en: "Players drawn as animated figures in the match: they walk, run, kick, head, slide in, fall and celebrate. The face shows in the name of whoever has the ball.",
      },
    ],
  },
  {
    version: "8.1.5",
    date: "2026-10-29",
    time: "15:55",
    items: [
      {
        pt: "Com uma proposta de renovação da diretoria pendente, é preciso responder antes de avançar os dias.",
        en: "With a renewal offer from the board pending, you must answer it before advancing the days.",
      },
    ],
    fixes: [
      {
        pt: "A transmissão do jogo de um amigo ficou mais suave, também em 2x e 4x.",
        en: "A friend's match broadcast is smoother, also at 2x and 4x.",
      },
      {
        pt: "Alguns jogadores ficavam sem rosto na partida e na transmissão.",
        en: "Some players showed no face in the match and in the broadcast.",
      },
    ],
  },
  {
    version: "8.1.4",
    date: "2026-10-29",
    time: "15:38",
    items: [
      {
        pt: "Gramado pintado na partida, com o padrão de corte do clube. Dá para voltar ao desenho antigo em Configurações, em Visual novo.",
        en: "Painted turf in the match, with the club's mowing pattern. You can switch back to the old drawing in Settings, under New visual.",
      },
      {
        pt: "Prévia dos enfeites do estádio na tela de conquistas.",
        en: "Preview of the stadium decorations on the achievements screen.",
      },
    ],
    fixes: [
      {
        pt: "Na transmissão do jogo de um amigo, a bola parecia ficar com o mesmo jogador depois de um passe.",
        en: "In a friend's match broadcast, the ball seemed to stay with the same player after a pass.",
      },
      {
        pt: "Escudos de traço fino e escuro sumiam no fundo escuro; agora aparecem sobre um disco claro.",
        en: "Crests drawn in thin dark lines vanished on the dark background; they now sit on a light disc.",
      },
    ],
  },
  {
    version: "8.1.3",
    date: "2026-10-29",
    time: "15:18",
    items: [
      {
        pt: "Assistir ao jogo de um amigo abre uma janela no estilo transmissão, com o campo igual ao da partida: estádio, torcida, uniformes, rostos, gramado e luz.",
        en: "Watching a friend's match opens a broadcast-style window with the pitch exactly as in the match: stadium, crowd, kits, faces, turf and light.",
      },
    ],
    fixes: [
      {
        pt: "A transmissão do jogo de um amigo travava: os jogadores andavam aos trancos.",
        en: "A friend's match broadcast stuttered: the players moved in jerks.",
      },
    ],
  },
  {
    version: "8.1.2",
    date: "2026-10-29",
    time: "14:43",
    items: [
      {
        pt: "Quando a diretoria oferece a renovação do seu contrato, uma janela abre no Painel para você responder.",
        en: "When the board offers to renew your contract, a window opens on the dashboard so you can answer.",
      },
      {
        pt: "Proposta de emprego: país e divisão do clube, e o botão Ver elenco.",
        en: "Job offer: the club's country and division, and a View squad button.",
      },
    ],
  },
  {
    version: "8.1.1",
    date: "2026-10-29",
    time: "14:33",
    items: [
      {
        pt: "Sem clube, o \"Pronto até\" ganha \"Até as próximas propostas\": o jogo anda sozinho até chegarem propostas.",
        en: "Without a club, \"Ready until\" gets \"Until the next job offers\": the game moves on by itself until offers arrive.",
      },
    ],
    fixes: [
      {
        pt: "Uma renovação de contrato oferecida pela diretoria e não respondida é aceita no fim do contrato, em vez de deixar o técnico sem clube.",
        en: "A contract renewal the board offered and you never answered is taken when the contract ends, instead of leaving you without a club.",
      },
      {
        pt: "Técnico sem clube com boa reputação recebe propostas de clubes à altura da reputação.",
        en: "A manager without a club and a good reputation gets offers from clubs that match the reputation.",
      },
    ],
  },
  {
    version: "8.1",
    date: "2026-10-29",
    time: "14:11",
    items: [
      {
        pt: "Assista ao jogo de um amigo da liga: o botão Assistir, nos Rivais, abre o campo, o placar, os números e quem está em campo durante a partida ao vivo. No mundo público vale para qualquer técnico do mundo.",
        en: "Watch a friend's match: the Watch button in Rivals opens the pitch, the score, the numbers and who is on the pitch during the live match. In the public world it works for any manager of the world.",
      },
      {
        pt: "Últimos lances dos amigos com amarelos e substituições dos dois times.",
        en: "Friends' latest moments now show both teams' bookings and substitutions.",
      },
      {
        pt: "Prévia da partida: Jogar e Simular também no topo da tela.",
        en: "Match preview: Play and Simulate at the top of the screen too.",
      },
    ],
    fixes: [
      {
        pt: "Ídolos e lendas do clube ficaram mais difíceis: lenda pede 300 jogos, ou 200 com 100 gols, 6 títulos ou 3 prêmios.",
        en: "Club idols and legends are harder to reach: a legend needs 300 games, or 200 with 100 goals, 6 titles or 3 awards.",
      },
      {
        pt: "Lesões um pouco mais frequentes e um pouco mais longas.",
        en: "Injuries are a little more frequent and last a little longer.",
      },
    ],
  },
  {
    version: "8.0",
    date: "2026-10-29",
    time: "11:13",
    items: [
      { pt: "Cada clube pode ter no máximo 5 jogadores do top 25 do mundo. Quem já é seu e entra no top fica, e promover um jovem da base sempre vale; só não dá para contratar outro acima do limite.", en: "Each club can have at most 5 of the world's top 25 players. One of yours who climbs into the top stays, and promoting an academy player is always allowed; you just cannot sign another over the limit." },
    ],
  },
  {
    version: "7.9.5",
    date: "2026-10-29",
    time: "10:47",
    items: [
      { pt: "Novo pênalti: o batedor escolhe um dos seis cantos do gol, como o goleiro escolhe o pulo. A finalização decide se a bola vai onde ele quis, a força dificulta a defesa.", en: "New penalties: the taker picks one of the six areas of the goal, just as the keeper picks his dive. Finishing decides whether the ball goes where he wanted, strength makes it harder to save." },
    ],
  },
  {
    version: "7.9.4",
    date: "2026-10-29",
    time: "10:26",
    items: [
      { pt: "O cartão da liga no Painel mostra a tabela inteira, com rolagem, e abre no seu time.", en: "The dashboard's league card shows the whole table, scrollable, opened on your club." },
    ],
    fixes: [
      { pt: "Nos resultados dos amigos, os pênaltis saem na mesma ordem do placar.", en: "In friends' results, the shootout score follows the order of the match score." },
      { pt: "Um jogador que você contratou sai das joias e dos relatórios dos olheiros; quem mudou de clube fica sem o link quebrado.", en: "A player you signed leaves the scouts' gems and reports; one who changed clubs no longer has a broken link." },
    ],
  },
  {
    version: "7.9.3",
    date: "2026-10-29",
    time: "10:12",
    items: [
      { pt: "A aba Inscritos diz quem conta como estrangeiro em cada liga (na La Liga, quem é de fora da UE; latino-americanos com 23 anos ou mais não contam) e, no selo de cada jogador, o motivo.", en: "The Registration tab says who counts as foreign in each league (in La Liga, players from outside the EU; Latin Americans aged 23 or over don't count) and, on each player's tag, why." },
      { pt: "Na ficha e na negociação de um jogador de outro clube, uma linha avisa se ele ocuparia vaga de estrangeiro na sua liga e quantas já estão usadas.", en: "On another club's player's profile and in the negotiation, a line tells you whether he would take a foreign place in your league and how many are already used." },
      { pt: "Cada aviso do cartão Atenção do Painel tem um botão para a ação: renovar, escalar, conversar, ir ao mercado.", en: "Each line of the dashboard's Attention card has a button for its action: renew, pick the lineup, talk, go to the market." },
      { pt: "Com a janela aberta, uma faixa verde no Painel mostra até quando ela vai e quantas compras e vendas você tem em andamento.", en: "While the window is open, a green strip on the dashboard shows until when and how many purchases and sales you have in progress." },
      { pt: "A lista de aposentados mostra só os destaques por padrão e ganhou busca por nome e filtro de país.", en: "The retired list shows only the highlights by default and has a name search and a country filter." },
    ],
  },
  {
    version: "7.9.2",
    date: "2026-10-29",
    time: "08:41",
    items: [
      { pt: "As trocas na fila aparecem uma vez só no painel de substituições, com o botão de desfazer.", en: "Queued substitutions show once in the substitutions panel, with the undo button." },
      { pt: "A base não recebe mais vários jovens com o mesmo nome na mesma safra.", en: "An academy intake no longer brings several players with the same name." },
    ],
  },
  {
    version: "7.9.1",
    date: "2026-10-28",
    time: "22:28",
    items: [
      { pt: "Barra de energia reta acima da cabeça dos jogadores, no lugar do arco em volta do marcador.", en: "Straight stamina bar above the players' heads, replacing the arc around the marker." },
      { pt: "Fogos de artifício mais variados e suaves: cada comemoração sorteia quantos fogos, estilos, cores e tamanhos, com faíscas redondas que somem aos poucos.", en: "More varied, smoother fireworks: every celebration draws its own number of shells, styles, colours and sizes, with round sparks that fade out gently." },
      { pt: "Os sinalizadores na torcida brilham com uma pulsação suave, cada um no seu ritmo.", en: "The flares in the crowd glow with a soft pulse, each at its own pace." },
      { pt: "Os patrocinadores das placas de LED agora também em inglês, acompanhando o idioma do jogo.", en: "The LED board sponsors now come in English too, following the game language." },
    ],
  },
  {
    version: "7.9",
    date: "2026-10-28",
    time: "21:39",
    items: [
      { pt: "Treino da base: escolha a intensidade e o foco do grupo, e por jovem um foco próprio e uma posição de treino. A base agora treina nos dias de treino do clube, e a tabela mostra a evolução das últimas 4 semanas.", en: "Academy training: pick the intensity and the group focus, and per youngster a focus and a training position. The academy now trains on the club's training days, and the table shows the last 4 weeks' growth." },
      { pt: "Treino individual no time principal: na tela Desenvolvimento, cada jogador pode ter um foco e uma posição de treino.", en: "Individual training for the first team: on the Development screen, each player can have a focus and a training position." },
      { pt: "A torcida de um clube grande reage melhor a uma boa temporada: um vice com muitos pontos não fica mais com a torcida lá embaixo.", en: "A big club's fans react better to a good season: a high-scoring runner-up no longer has its fans at the bottom." },
      { pt: "Clubes da IA mais competitivos contra os técnicos humanos: entrosam um pouco mais com o próprio estilo e a confiança deles acompanha a fase do time.", en: "AI clubs compete better against human managers: they know their own style a little better and their confidence follows their form." },
      { pt: "Joias do olheiro mais raras: cada jogador é anunciado uma vez só, e só os melhores relatórios.", en: "Scout gems are rarer: each player is announced once, and only the best reports." },
      { pt: "Saves mais leves: os dias antigos guardam só o essencial das partidas de outros clubes.", en: "Lighter saves: old days keep only the essentials of other clubs' matches." },
    ],
  },
  {
    version: "7.8.24",
    date: "2026-10-28",
    time: "19:27",
    items: [
      { pt: "Resposta rápida no Painel: as mensagens da caixa de entrada abrem no próprio cartão, com os botões para aceitar, recusar, responder e os links.", en: "Quick answer on the dashboard: inbox messages open right in the card, with the buttons to accept, refuse, answer and the links." },
    ],
    fixes: [
      { pt: "Saiu o brilho branco que aparecia dentro da cabeça dos jogadores na partida.", en: "The white highlight inside the players' heads in the match is gone." },
    ],
  },
  {
    version: "7.8.23",
    date: "2026-10-28",
    time: "19:19",
    items: [
      { pt: "Some o risco cinza que cruzava o rosto dos jogadores na partida.", en: "The grey line across the players' faces in the match is gone." },
    ],
    fixes: [
      { pt: "O rastro de um passe longo ou chute começa depois do jogador, não mais em cima dele.", en: "The trail of a long pass or shot starts past the player, no longer over him." },
    ],
  },
  {
    version: "7.8.22",
    date: "2026-10-28",
    time: "19:09",
    items: [
      { pt: "Mais de 100 patrocinadores fictícios nas placas de LED: marcas de camisa, lojas, comidas e empresas.", en: "Over 100 made-up sponsors on the LED boards: kit brands, shops, food and companies." },
    ],
    fixes: [
      { pt: "A bola fica nos pés de quem a conduz, não mais em cima do rosto.", en: "The ball sits at the holder's feet, no longer over the face." },
      { pt: "Os fotógrafos ficam só atrás dos gols, fora da faixa do bandeirinha.", en: "Photographers stay behind the goals, off the assistant's lane." },
    ],
  },
  {
    version: "7.8.21",
    date: "2026-10-28",
    time: "18:53",
    items: [
      { pt: "Jogadores com borda nas duas cores do uniforme e o número da posição; o nome aparece em quem está com a bola e em quem vai receber.", en: "Players with a border in the kit's two colours and their position number; the name shows on the player with the ball and on who receives it." },
      { pt: "Linha do passe até quem recebe, arco do chute e marca de impacto.", en: "A line from the pass to the receiver, the shot's arc and an impact mark." },
      { pt: "Placas de LED em volta do campo com propagandas que trocam, e o gol em todas elas.", en: "LED boards around the pitch with ads that switch, and the goal on all of them." },
      { pt: "Faixa de lance como na TV: gol com nome, minuto e assistência, cartões e substituições.", en: "A TV-style strip: goals with name, minute and assist, cards and substitutions." },
      { pt: "Fotógrafos em lugares diferentes a cada jogo.", en: "Photographers in different spots every game." },
    ],
    fixes: [
      { pt: "A bandeirinha de escanteio aponta para dentro do campo.", en: "The corner flag points into the pitch." },
      { pt: "Campo menos embaçado.", en: "The pitch looks less hazy." },
    ],
  },
  {
    version: "7.8.20",
    date: "2026-10-28",
    time: "18:09",
    items: [
      { pt: "Substituições na fila podem ser desfeitas antes da próxima parada.", en: "Queued substitutions can be undone before the next stoppage." },
      { pt: "Túnel dos jogadores no meio da arquibancada de baixo, com o caminho até o campo.", en: "The players' tunnel in the middle of the bottom stand, with the path to the pitch." },
      { pt: "Fotógrafos atrás dos gols, com flashes nos chutes.", en: "Photographers behind the goals, with flashes on shots." },
    ],
  },
  {
    version: "7.8.19",
    date: "2026-10-28",
    time: "17:59",
    items: [
      { pt: "Campo um pouco maior que na versão anterior e arquibancada sem os dois anéis; os bandeirões da torcida saíram (as bandeirinhas na mão continuam).", en: "The pitch is a bit bigger than in the last version and the stand has no second tier; the fans' big banners are gone (hand flags stay)." },
    ],
  },
  {
    version: "7.8.18",
    date: "2026-10-28",
    time: "17:56",
    items: [
      { pt: "Estádio maior em volta do campo: a arquibancada tem dois anéis e a torcida aparece nos quatro lados, inclusive atrás do banco.", en: "A bigger stadium around the pitch: the stand has two tiers and the crowd shows on all four sides, behind the bench too." },
    ],
  },
  {
    version: "7.8.17",
    date: "2026-10-28",
    time: "17:53",
    items: [
      { pt: "Rivais no topo do Painel: o jogo de um amigo aparece ao vivo, com placar, minuto e os últimos lances.", en: "Rivals at the top of the Dashboard: a friend's game shows live, with the score, the minute and the latest moments." },
    ],
  },
  {
    version: "7.8.16",
    date: "2026-10-28",
    time: "17:44",
    items: [
      { pt: "Banco de reservas visto de cima, com os reservas pequenos numa fileira, como no mock escolhido.", en: "Bench seen from above, the substitutes small in one row, as in the chosen mock." },
      { pt: "O bandeirinha não passa mais por cima do banco: o campo foi medido de novo para abrir espaço embaixo.", en: "The assistant referee no longer runs over the bench: the pitch was resized to make room below it." },
    ],
  },
  {
    version: "7.8.15",
    date: "2026-10-28",
    time: "17:34",
    items: [
      { pt: "Pênalti: a mira corre sozinha pelo gol e você acerta o momento do chute junto com a força.", en: "Penalties: the aim moves across the goal on its own and you time the kick together with the power." },
      { pt: "Bandeirões da torcida numa cor só, a principal do clube, com o escudo.", en: "Fans' banners in one colour, the club's main one, with the crest." },
      { pt: "Banco de reservas refeito no estilo da torcida, fora do gramado.", en: "Bench redrawn in the crowd's style, off the pitch." },
    ],
  },
  {
    version: "7.8.14",
    date: "2026-10-28",
    time: "17:23",
    items: [
      { pt: "Banco de reservas redesenhado: os reservas sentados em duas fileiras, olhando o lance e comemorando os gols do time.", en: "Redesigned bench: the substitutes sit in two rows, follow the play and celebrate their team's goals." },
      { pt: "Goleiros reservas com uniforme próprio, cada um de uma cor.", en: "Substitute keepers wear their own kit, each in a different colour." },
      { pt: "Bandeiras e bandeirões da torcida com a cor principal e o escudo do clube.", en: "Fans' flags and banners show the club's main colour and crest." },
    ],
  },
  {
    version: "7.8.13",
    date: "2026-10-28",
    time: "17:07",
    items: [
      { pt: "Jogo ao vivo de um amigo: depois de uma atualização do servidor o placar volta sozinho no minuto seguinte, e reagir a ele não mostra mais a mensagem de convite inválido.", en: "A friend's live game: after a server update the score comes back by itself on the next minute, and reacting to it no longer shows the invalid invite message." },
    ],
  },
  {
    version: "7.8.12",
    date: "2026-10-28",
    time: "16:57",
    items: [
      { pt: "Torcida nova: cada torcedor é uma pessoa, com rosto, cabelo e a camisa do time, e se mexe de forma suave e independente.", en: "New crowd: every fan is a person, with a face, hair and the team shirt, moving smoothly on his own." },
      { pt: "Na ola e no gol os torcedores levantam os braços e os cachecóis; parte da torcida balança bandeirinhas e grupos seguram bandeirões que ondulam sobre a arquibancada.", en: "On the wave and on a goal the fans raise their arms and scarves; some wave small flags and groups hold up big banners rippling over the stand." },
    ],
  },
  {
    version: "7.8.11",
    date: "2026-10-28",
    time: "16:42",
    items: [
      { pt: "Partida: o fôlego aparece só nos seus jogadores.", en: "Match: stamina shows only on your players." },
      { pt: "Torcida mais animada: os setores pulam juntos no ritmo do canto, a ola passa mais vezes e bandeiras grandes tremulam nas arquibancadas da casa.", en: "Livelier crowd: sections jump together to the chant, the wave comes round more often and big flags wave over the home stands." },
    ],
  },
  {
    version: "7.8.10",
    date: "2026-10-28",
    time: "16:33",
    items: [
      { pt: "Visual da partida refinado: gramado com textura, linhas de cal mais finas, gols com rede e bandeirinhas de escanteio.", en: "Refined match look: textured grass, finer chalk lines, goals with nets and corner flags." },
      { pt: "Jogadores com volume, nome numa etiqueta com a cor do time, fôlego num arco em volta do jogador e uma seta mostrando para onde ele corre.", en: "Players with depth, the name on a tag in the team colour, stamina as an arc round the player and an arrow showing where he runs." },
      { pt: "Anel dourado pulsando sob quem está com a bola e rastro da bola mais suave.", en: "A pulsing gold ring under the ball holder and a smoother ball trail." },
      { pt: "Torcida animada: a arquibancada balança e a ola dá a volta no estádio.", en: "Animated crowd: the stands sway and the Mexican wave goes round the stadium." },
    ],
  },
  {
    version: "7.8.9",
    date: "2026-10-28",
    time: "16:15",
    items: [
      { pt: "Fogos de artifício novos nos jogos grandes à noite: o foguete sobe com rastro, estoura com um clarão e abre em anéis de faíscas coloridas que piscam antes de sumir.", en: "New fireworks in big night games: the rocket climbs with a trail, bursts with a flash and opens into rings of coloured sparks that blink out." },
    ],
  },
  {
    version: "7.8.8",
    date: "2026-10-28",
    time: "16:02",
    items: [
      { pt: "Lendas: entram na lista os jogadores que se aposentam com nota 45 ou mais (antes a lista ficava vazia).", en: "Legends: the list now takes players who retire with a rating of 45 or more (it used to stay empty)." },
    ],
  },
  {
    version: "7.8.7",
    date: "2026-10-28",
    time: "15:59",
    items: [
      { pt: "Estatísticas → Aposentados: novo filtro Lendas, com quem já voltou e por quem.", en: "Stats → Retired: new Legends filter, showing who is back and with whom." },
      { pt: "Uma lenda por temporada pode voltar para a sua base com 17 anos pagando uma compensação em dinheiro, sem gastar pontos.", en: "One legend per season can come back to your academy at 17 for a cash fee, without spending points." },
    ],
  },
  {
    version: "7.8.6",
    date: "2026-10-28",
    time: "15:35",
    items: [
      { pt: "Instalações do clube: cada cartão mostra com nome o nível, a condição e a obra em andamento (quanto já foi feito e a entrega).", en: "Club facilities: each card labels the level, the condition and the works under way (how much is done and the due date)." },
      { pt: "Conquistas: a loja tem o histórico das lendas e dos jogadores criados que você comprou.", en: "Achievements: the shop lists the legends and created players you bought." },
      { pt: "Caixa de entrada: as mensagens dos olheiros têm um filtro próprio, separado de Transferências.", en: "Inbox: scouting messages have their own filter, apart from Transfers." },
    ],
  },
  {
    version: "7.8.5",
    date: "2026-10-28",
    time: "15:21",
    items: [
      {
        pt: "Jogadores vindos da base (e outros com a posição exata no cadastro) recusavam qualquer proposta com \"Elenco insuficiente para liberar o jogador\" mesmo em elencos cheios. Agora o clube vende normalmente.",
        en: "Academy players (and others listed with an exact position) refused every bid with \"Squad depth is insufficient\" even in full squads. Their clubs now sell them normally.",
      },
    ],
  },
  {
    version: "7.8.4",
    date: "2026-10-28",
    time: "15:08",
    items: [
      {
        pt: "Pênalti: o goleiro agacha, dá impulso com uma perna e levanta a outra, voa com o tronco e a cabeça indo para a bola e cai encolhendo as pernas.",
        en: "Penalties: the keeper crouches, pushes off one leg and lifts the other, flies with his torso and head going for the ball and lands curling his legs.",
      },
      {
        pt: "Na lista de inscritos, cada situação tem a sua cor: inscrito, fora da lista, livre, estrangeiro, green card e formado no clube ou no país.",
        en: "In the squad registration list every status has its own colour: registered, out, free, foreign, green card and trained at the club or in the country.",
      },
    ],
    fixes: [
      { pt: "A aba Joias dos olheiros mostra cada jogador uma vez só, com o relatório mais recente.", en: "The scouts' Gems tab shows each player once, with the newest report." },
      { pt: "Os jovens que chegam à base não repetem mais o nome de alguém do clube.", en: "New academy players no longer repeat the name of someone at the club." },
    ],
  },
  {
    version: "7.8.3",
    date: "2026-10-28",
    time: "15:00",
    items: [
      {
        pt: "Pênalti: o goleiro tem braços articulados, que descem no agacho e esticam no pulo, e o batedor balança os braços na corrida e abre para chutar. Os dois de chuteira e meião.",
        en: "Penalties: the keeper's arms bend, drop in the crouch and stretch in the dive, and the taker swings his arms on the run-up and opens them to kick. Both in boots and socks.",
      },
    ],
    fixes: [
      { pt: "No pênalti, o batedor termina ao lado da bola, não em cima dela, e a faixa verde da barra de força é sempre verde.", en: "In penalties the taker ends beside the ball, not on it, and the green zone of the power bar is always green." },
    ],
  },
  {
    version: "7.8.2",
    date: "2026-10-28",
    time: "14:44",
    items: [
      {
        pt: "Pênalti em 2D com visual novo: torcida atrás do gol nas cores dos dois times, gramado em perspectiva, rede que estufa no gol e traves com volume.",
        en: "2D penalties look new: the crowd behind the goal in both clubs' colours, grass in perspective, a net that bulges on a goal and posts with depth.",
      },
      {
        pt: "No pênalti, o goleiro balança antes da cobrança e pula de verdade, com o rosto dele; a bola faz a curva com sombra no chão, espirra na defesa e volta da trave.",
        en: "In penalties the keeper sways before the kick and really dives, with his own face; the ball curves with its shadow on the grass, spills from a save and bounces off the post.",
      },
      {
        pt: "Pênalti à noite com refletores e celulares na torcida, e o gol com a tela tremendo e confete.",
        en: "Night penalties with floodlights and phones in the crowd, and goals with a screen shake and confetti.",
      },
    ],
  },
  {
    version: "7.8.1",
    date: "2026-10-28",
    time: "14:17",
    items: [
      {
        pt: "Torres de iluminação nos cantos do estádio: apagadas de dia, acesas no fim de tarde e à noite.",
        en: "Floodlight towers in the stadium corners: off by day, on at dusk and at night.",
      },
      {
        pt: "Em jogo noturno, a torcida acende os celulares, e muito mais gente acende num gol do time da casa.",
        en: "At night games the crowd lights up their phones, and many more do at a home goal.",
      },
      {
        pt: "Jogo grande (continental, copa a partir das quartas, clássico): sinalizadores com fumaça na torcida da casa na entrada em campo e nos gols, e fogos à noite.",
        en: "Big games (continental, cup from the quarter-finals, derby): flares and smoke in the home end at kickoff and at every home goal, and fireworks at night.",
      },
    ],
  },
  {
    version: "7.8",
    date: "2026-10-28",
    time: "12:19",
    items: [
      {
        pt: "Pênaltis em 2D: você mira e solta a força para bater, e escolhe o canto para defender. Vale na disputa e nos pênaltis durante o jogo.",
        en: "2D penalties: aim and release the power bar to kick, pick a corner to save. Works in shootouts and in penalties during the match.",
      },
      {
        pt: "Na prévia da partida e na sala do jogo entre amigos, escolha entre bater os pênaltis você mesmo ou deixar no automático.",
        en: "In the match preview and in the friends' match room, choose to take the penalties yourself or leave them automatic.",
      },
      {
        pt: "Contra um amigo ao vivo, cada um bate e defende os pênaltis do próprio time.",
        en: "In a live match against a friend, each manager kicks and saves his own team's penalties.",
      },
    ],
  },
  {
    version: "7.7.3",
    date: "2026-10-28",
    time: "11:46",
    items: [
      {
        pt: "Na tela de formação, o fôlego de cada titular aparece embaixo dele no campo.",
        en: "On the formation screen, each starter's fitness shows under him on the pitch.",
      },
    ],
  },
  {
    version: "7.7.2",
    date: "2026-10-28",
    time: "11:38",
    items: [
      {
        pt: "Pontos de conquistas também pela campanha: títulos, semifinal e final continental, meta da diretoria cumprida e prêmios de técnico.",
        en: "Achievement points from the campaign too: titles, continental semi-finals and finals, the board's objective met and manager awards.",
      },
      {
        pt: "A loja vende o jogador criado e a lenda uma vez por temporada, com o preço subindo a cada compra.",
        en: "The shop sells the created player and the legend once per season, with the price rising after each purchase.",
      },
    ],
    fixes: [
      {
        pt: "O jogador pendurado agora aparece com um cartão amarelo cheio com a letra P (o texto completo ao passar o mouse).",
        en: "A player one yellow from a ban now shows a filled yellow card with the letter R (the full text on hover).",
      },
    ],
  },
  {
    version: "7.7.1",
    date: "2026-10-28",
    time: "11:21",
    items: [
      {
        pt: "Na partida, o jogador pendurado (a um amarelo da suspensão) aparece com um cartão amarelo vazado.",
        en: "In the match, a player one yellow card from a ban shows an empty yellow card.",
      },
      {
        pt: "Jogo de ida e volta de um amigo: a faixa ao vivo e o placar mostram o agregado.",
        en: "A friend's two-legged tie: the live strip and the score show the aggregate.",
      },
      {
        pt: "Obras em andamento aparecem no cartão da área com a porcentagem concluída e a data de entrega.",
        en: "Works under way show in the area's card with the percentage done and the delivery date.",
      },
      {
        pt: "Relatórios dos olheiros: filtro por olheiro e por nota, colunas ordenáveis e um jogador por linha.",
        en: "Scout reports: filter by scout and by grade, sortable columns and one player per row.",
      },
      {
        pt: "Um clube que comprou um jogador seu não o vende de volta antes de um ano.",
        en: "A club that bought one of your players will not sell him back within a year.",
      },
    ],
    fixes: [
      {
        pt: "Tela de formação mais compacta: o campo cabe na altura da janela.",
        en: "A more compact formation screen: the pitch fits the window height.",
      },
      {
        pt: "Resumo da partida mais compacto, deixando espaço para o mapa de posse.",
        en: "A more compact match summary, leaving room for the possession map.",
      },
      {
        pt: "Os dois bandeirinhas ficam colados à linha lateral; o de baixo não fica mais sobre o banco.",
        en: "Both assistant referees stand on the touchline; the bottom one no longer sits over the bench.",
      },
    ],
  },
  {
    version: "7.7",
    date: "2026-10-28",
    time: "10:55",
    items: [
      {
        pt: "Goleiro mais ativo: sai da área para cortar bolas longas quando chega antes do atacante.",
        en: "A more active goalkeeper: he leaves his box to cut out long balls when he gets there before the striker.",
      },
      {
        pt: "No 1 contra 1, o goleiro vai ao encontro do atacante e pode abafar a bola nos pés dele.",
        en: "In a one-on-one, the goalkeeper comes out at the striker and can smother the ball at his feet.",
      },
      {
        pt: "Com o time no ataque, o goleiro se adianta até perto da entrada da área.",
        en: "With his team attacking, the goalkeeper steps up toward the edge of his box.",
      },
      {
        pt: "O goleiro também sai em cruzamentos que caem fora da pequena área.",
        en: "The goalkeeper also comes for crosses that drop outside the six-yard box.",
      },
      {
        pt: "Na renovação de contrato, o salário atual aparece ao lado do pedido.",
        en: "When renewing a contract, the current wage shows next to the asking wage.",
      },
      {
        pt: "Na partida ao vivo, a faixa de cima mostra sempre os amigos da liga: o placar de quem está jogando e o próximo jogo e a data de quem não está. O gol do amigo acende a linha dele, sem balão sobre o campo.",
        en: "In the live match, the top strip always shows the league's friends: the score of those playing and the next match and date of those who are not. A friend's goal lights his line, with no popup over the pitch.",
      },
      {
        pt: "Reações aos jogos dos amigos com ícones novos e frases coloridas.",
        en: "Reactions to friends' games with new icons and coloured phrases.",
      },
    ],
    fixes: [
      {
        pt: "O placar ao vivo do amigo agora segue a ordem casa e fora, com os dois escudos.",
        en: "A friend's live score now follows the home and away order, with both crests.",
      },
      {
        pt: "Dá para comprar jogador de clube com o elenco no mínimo da posição: ele vende e contrata um substituto.",
        en: "You can buy from a club at the minimum for that position: it sells and signs a replacement.",
      },
      {
        pt: "No jogo ao vivo entre amigos, o banco volta a mostrar a posição de cada jogador (antes todos viravam ST, CM ou CB).",
        en: "In the live match between friends, the bench shows each player's position again (they all read ST, CM or CB).",
      },
      {
        pt: "No painel de substituições, zagueiros e volantes não se sobrepõem mais e a vaga de um lesionado aparece no campo.",
        en: "In the substitutions panel, centre-backs and holding midfielders no longer overlap and an injured player's empty slot shows on the pitch.",
      },
      {
        pt: "Times B e reservas não disputam mais a copa nacional.",
        en: "B and reserve teams no longer play in the national cup.",
      },
      {
        pt: "Um jogador renovado só pode renovar de novo depois de 6 meses.",
        en: "A player who just renewed can only renew again after 6 months.",
      },
      {
        pt: "Na Espanha, sul-americanos com menos de 23 anos contam como extracomunitários.",
        en: "In Spain, South Americans under 23 count as non-EU players.",
      },
      {
        pt: "O escudo novo do Athletic Club aparece para todos (o antigo ficava guardado no navegador).",
        en: "Athletic Club's new crest now shows for everyone (the old one stayed cached in the browser).",
      },
      {
        pt: "O hall da fama mostra as edições por data e esconde as que ficaram sem pontos.",
        en: "The hall of fame lists editions by date and hides the ones with no points.",
      },
    ],
  },
  {
    version: "7.6",
    date: "2026-10-27",
    time: "19:51",
    items: [
      {
        pt: "Jogo ao vivo entre dois amigos: quando o seu clube enfrenta o de outro técnico, os dois jogam a mesma partida ao mesmo tempo, cada um no comando do próprio time.",
        en: "Live match between two friends: when your club meets another manager's club, you both play the same match at the same time, each one in charge of their own team.",
      },
      {
        pt: "Sala do jogo: entre na sala e o seu amigo recebe o convite; a partida começa quando os dois clicam em Começar. Quem preferir pode simular o jogo.",
        en: "Match room: step into the room and your friend gets the invite; the match starts when both click Start. Either of you can simulate the game instead.",
      },
      {
        pt: "Cada técnico tem 3 pausas de até 30 segundos por partida para mexer no time.",
        en: "Each manager has 3 pauses of up to 30 seconds per match to change their team.",
      },
      {
        pt: "Se um dos dois cair, o auxiliar assume o time até ele voltar.",
        en: "If one of you drops out, the assistant takes over the team until they are back.",
      },
      {
        pt: "Tela inicial com amigos e convites: o painel de amigos já aparece ao entrar, e os convites para ligas ficam junto dos jogos salvos, prontos para aceitar.",
        en: "Start screen with friends and invites: the friends panel is there as soon as you sign in, and league invites sit next to your saved games, ready to accept.",
      },
    ],
    fixes: [
      {
        pt: "A partida ao vivo marcava mais gols e tinha mais chutes que a simulada com os mesmos times; agora as duas jogam igual.",
        en: "The live match had more goals and shots than the simulated one with the same teams; now both play the same.",
      },
    ],
  },
  {
    version: "7.5.4",
    date: "2026-10-27",
    time: "19:37",
    items: [
      {
        pt: "Escudos para mais 449 clubes que ainda apareciam com o brasão de cores.",
        en: "Crests for 449 more clubs that still showed the colour badge.",
      },
    ],
  },
  {
    version: "7.5.3",
    date: "2026-10-27",
    time: "17:31",
    items: [
      {
        pt: "Mundo público: quando todos os técnicos ativos ficam prontos, o mundo avança na hora, sem esperar o próximo horário.",
        en: "Public world: once every active manager is ready, the world moves on at once, without waiting for the next time slot.",
      },
      {
        pt: "Na partida, os avisos dos amigos aparecem abaixo da faixa Ao vivo, sobre o campo, e o Ao vivo pisca em vermelho.",
        en: "On the match, friends' notices show under the Live strip, over the pitch, and Live blinks red.",
      },
      {
        pt: "Clicar no amigo na faixa Ao vivo mostra o placar e os últimos lances do jogo dele: gols, expulsões, VAR, intervalo e fim.",
        en: "Clicking a friend on the Live strip shows the score and the latest moments of his match: goals, red cards, VAR, half-time and full time.",
      },
      {
        pt: "Emojis no chat com amigos.",
        en: "Emojis in the chat with friends.",
      },
    ],
    fixes: [
      {
        pt: "A aba de uma conversa minimizada ficou maior.",
        en: "A minimized chat tab is bigger.",
      },
      {
        pt: "Escudo do Athletic Club corrigido.",
        en: "Athletic Club crest fixed.",
      },
      {
        pt: "No mundo com amigos, Simular explica o que faz, e um jogo marcado para simular pode ser desfeito enquanto o dia não roda.",
        en: "In a group world, Simulate explains what it does, and a match set to be simulated can be undone until the day runs.",
      },
    ],
  },
  {
    version: "7.5.2",
    date: "2026-10-27",
    time: "07:39",
    items: [
      {
        pt: "Na partida ao vivo, o botão Amigos fica na barra de controles, ao lado de Substituições.",
        en: "On the live match, the Friends button sits in the control bar, next to Substitutions.",
      },
    ],
  },
  {
    version: "7.5.1",
    date: "2026-10-27",
    time: "07:29",
    items: [
      {
        pt: "Amigos e chat também durante a partida ao vivo.",
        en: "Friends and chat during the live match too.",
      },
      {
        pt: "Na lateral do campo, o técnico aparece só pela cabeça.",
        en: "On the touchline, the manager is shown as a head only.",
      },
    ],
    fixes: [
      {
        pt: "Entrar no mundo público pela tela inicial não pergunta mais como você quer jogar.",
        en: "Joining the public world from the start screen no longer asks how you want to play.",
      },
      {
        pt: "Botões da tela inicial alinhados.",
        en: "Start screen buttons lined up.",
      },
    ],
  },
  {
    version: "7.5",
    date: "2026-10-27",
    time: "06:43",
    items: [
      {
        pt: "Mundo público: qualquer técnico pode entrar num clube das 10 principais ligas e jogar junto com os outros.",
        en: "Public world: any manager can join a club from the 10 main leagues and play alongside the others.",
      },
      {
        pt: "O mundo público avança quatro vezes por dia (9h, 13h, 18h e 22h, horário de Brasília); no dia do seu jogo, jogue ao vivo ou simule.",
        en: "The public world moves on four times a day (9am, 1pm, 6pm and 10pm, Brasília time); on your match day, play live or simulate.",
      },
      {
        pt: "Hall da fama: cada edição do mundo público guarda os melhores técnicos.",
        en: "Hall of fame: each edition of the public world keeps its best managers.",
      },
      {
        pt: "Painel de amigos maior.",
        en: "Bigger friends panel.",
      },
    ],
  },
  {
    version: "7.4.4",
    date: "2026-10-26",
    time: "23:05",
    items: [
      {
        pt: "Partida: os técnicos à beira do campo agora parecem pessoas vistas de cima.",
        en: "Match: the managers on the touchline now look like people seen from above.",
      },
      {
        pt: "Amigos: o painel e as janelas de conversa ficaram maiores.",
        en: "Friends: the panel and the chat windows are bigger.",
      },
    ],
  },
  {
    version: "7.4.3",
    date: "2026-10-24",
    time: "21:48",
    items: [
      {
        pt: "Chuva: a bola molhada escorrega um pouco menos, e os jogos com chuva têm quase o mesmo número de gols dos outros.",
        en: "Rain: the wet ball skids a little less, and rainy games now have almost as many goals as the others.",
      },
    ],
    fixes: [
      {
        pt: "Liga de amigos: um gol anulado pelo VAR não trava mais o placar ao vivo do amigo.",
        en: "Friends' league: a goal ruled out by VAR no longer freezes your friend's live score.",
      },
      {
        pt: "Liga de amigos: os resultados dos amigos não se perdem mais quando um dia falha e é refeito.",
        en: "Friends' league: friends' results are no longer lost when a day fails and runs again.",
      },
    ],
  },
  {
    version: "7.4.2",
    date: "2026-10-23",
    time: "14:05",
    items: [
      {
        pt: "Liga de amigos: o selo com o apelido do outro técnico aparece também nos Jogos da liga, na tabela do Painel e no elenco do clube dele.",
        en: "Friends' league: the other manager's nickname badge also shows in the league Fixtures, the Dashboard table and his club's squad.",
      },
      {
        pt: "A barra superior não muda mais de tamanho enquanto a liga de amigos avança.",
        en: "The top bar no longer changes size while the friends' league advances.",
      },
      {
        pt: "Recarregar a página no meio da partida não tira mais o seu placar ao vivo da tela dos amigos.",
        en: "Reloading the page mid-match no longer hides your live score from your friends.",
      },
      {
        pt: "Duas ligas do mesmo dono mostram o seu clube ao lado do nome para não se confundirem.",
        en: "Two leagues with the same owner show your club next to the name so they don't get mixed up.",
      },
      {
        pt: "Jogo em campo neutro avisa que o clima não afeta a partida.",
        en: "A neutral venue match says the weather does not affect the game.",
      },
    ],
  },
  {
    version: "7.4.1",
    date: "2026-10-23",
    time: "13:14",
    items: [
      {
        pt: "Liga de amigos: a liga aparece como \"Liga de <apelido do dono>\" em Amigos, no chat e no convite, em vez do clube do dono.",
        en: "Friends' league: the league shows as \"<owner's nickname>'s league\" in Friends, in the chat and in the invite, instead of the owner's club.",
      },
      {
        pt: "Jogar a primeira partida sem ter salvo a tática não manda mais para a Formação: o time entra com a escalação automática.",
        en: "Playing your first match without saving tactics no longer sends you to Formation: the team starts with the automatic lineup.",
      },
      {
        pt: "O placar ao vivo dos amigos mostra o minuto do jogo andando, não só o minuto do último gol.",
        en: "Your friends' live scores show the match clock moving, not just the minute of the last goal.",
      },
      {
        pt: "O resultado provisório da partida ao vivo mostra o árbitro, e as substituições aparecem com o título certo.",
        en: "The provisional result of a live match shows the referee, and substitutions have the right heading.",
      },
    ],
  },
  {
    version: "7.4",
    date: "2026-10-19",
    items: [
      {
        pt: "Liga de amigos: o resultado de cada jogo dos amigos aparece no canto da tela assim que o dia roda.",
        en: "Friends' league: each of your friends' results shows in the corner as soon as the day is played.",
      },
      {
        pt: "Nova aba Rivais na liga: posição, forma, último resultado e próximo jogo de cada amigo, e a aba Resultados com todos os jogos.",
        en: "New Rivals tab in the league: each friend's position, form, last result and next game, plus a Results tab with every game.",
      },
      {
        pt: "Placar ao vivo dos amigos que estão jogando, inclusive numa faixa acima do campo durante a sua partida.",
        en: "Live scores of friends who are playing, including a strip above the pitch during your own match.",
      },
      {
        pt: "Resenha: reaja aos jogos dos amigos com um ícone ou uma frase pronta, que vai para o chat da liga.",
        en: "Banter: react to your friends' games with an icon or a ready line, posted to the league chat.",
      },
    ],
  },
  {
    version: "7.3",
    date: "2026-10-19",
    items: [
      {
        pt: "No primeiro acesso você escolhe seu apelido: ele fica preso à conta e é como os amigos te acham e te veem no chat.",
        en: "On your first sign-in you pick your nickname: it stays with your account and is how friends find and see you in the chat.",
      },
      {
        pt: "Amigos mais simples: só o seu apelido, e você adiciona amigos buscando o apelido deles.",
        en: "Simpler Friends: just your nickname, and you add friends by searching for theirs.",
      },
      {
        pt: "Aviso no canto da tela quando chega mensagem de um amigo ou da liga; clique para abrir a conversa.",
        en: "A popup in the corner when a friend or your league sends a message; click it to open the chat.",
      },
      {
        pt: "Liga de amigos: na classificação, seu clube fica destacado e os clubes dos outros técnicos têm o apelido deles.",
        en: "Friends' league: in the standings your club is highlighted and the other managers' clubs show their nickname.",
      },
    ],
  },
  {
    version: "7.2.1",
    date: "2026-10-19",
    items: [
      {
        pt: "Nacionalidades do novo técnico alinhadas à esquerda.",
        en: "New manager nationalities are now left-aligned.",
      },
    ],
    fixes: [
      {
        pt: "A barra superior não muda mais de tamanho ao abrir cada tela.",
        en: "The top bar no longer resizes when each screen opens.",
      },
      {
        pt: "O apelido não pode mais parecer um código de amigo (FM-...); quem tinha um assim escolhe outro ao abrir Amigos.",
        en: "Nicknames can no longer look like a friend code (FM-...); anyone with one picks a new one when opening Friends.",
      },
    ],
  },
  {
    version: "7.2",
    date: "2026-10-18",
    items: [
      {
        pt: "O clima agora influencia as partidas: chuva deixa a bola escorregadia, neve pesa o jogo, vento atrapalha as bolas altas, o calor cansa mais e o frio aumenta o risco de lesão. A prévia avisa o efeito; estádios cobertos protegem da chuva, da neve e do vento.",
        en: "Weather now affects matches: rain makes the ball slippery, snow slows the game, wind spoils high balls, heat tires players faster and cold raises the injury risk. The preview tells you the effect; covered stadiums keep out rain, snow and wind.",
      },
    ],
  },
  {
    version: "7.1.4",
    date: "2026-10-18",
    items: [
      { pt: "Nos jogos à noite, o brilho dos refletores nos cantos do campo é um degradê suave, sem os arcos marcados.", en: "In night matches, the floodlight glow in the pitch's corners is a smooth fade, without the visible arcs." },
    ],
  },
  {
    version: "7.1.3",
    date: "2026-10-17",
    items: [
      { pt: "A sombra dos jogadores ficou redonda e logo embaixo de cada um.", en: "Player shadows are now round and right under each player." },
    ],
  },
  {
    version: "7.1.2",
    date: "2026-10-17",
    items: [
      { pt: "Os jogos começam nos horários típicos de cada liga (sábado às 15:00 na Inglaterra, 15:30 na Alemanha, noites de Champions às 21:00), então o sol e a sombra batem com o horário de verdade.", en: "Matches kick off at each league's usual times (Saturday 3 pm in England, 3:30 pm in Germany, Champions League nights at 9 pm), so the sun and the shadows match the real hour." },
      { pt: "Com o sol baixo, a sombra dos jogadores fica um pouco mais comprida.", en: "With a low sun, the players' shadows get a little longer." },
    ],
  },
  {
    version: "7.1.1",
    date: "2026-10-17",
    items: [
      { pt: "Todos os clubes das principais ligas agora têm o estádio real, e a altura das arquibancadas ficou mais realista em estádios que pareciam altos demais.", en: "Every club in the main leagues now has its real stadium, and the stands' height is more realistic in grounds that looked too tall." },
      { pt: "A partida ao vivo não acumula mais memória da sombra do estádio de um jogo para outro.", en: "The live match no longer keeps the stadium shadow's memory from one match to the next." },
    ],
  },
  {
    version: "7.1",
    date: "2026-10-17",
    items: [
      { pt: "Estádios reais nas principais ligas: a sombra segue a posição de verdade do sol sobre cada estádio, pela orientação do campo, a altura das arquibancadas, a data e o horário do jogo. No inverno à tarde ela cobre quase o campo; no verão ao meio-dia fica curta.", en: "Real stadiums in the main leagues: the shadow follows the sun's true position over each ground, from the pitch's orientation, the stands' height, the date and the kickoff time. On a winter afternoon it covers most of the pitch; at a summer midday it is short." },
      { pt: "O pôr do sol de cada jogo nessas ligas é o real, e estádios com teto retrátil o fecham com chuva, neve ou frio.", en: "Each match's sunset in those leagues is the real one, and stadiums with a retractable roof close it in rain, snow or the cold." },
    ],
  },
  {
    version: "7.0",
    date: "2026-10-17",
    items: [
      { pt: "Cada estádio tem a sua sombra: o contorno da cobertura, o canto e, em alguns, a arquibancada do fundo também faz sombra. Estádios cobertos não têm sol nem chuva no gramado.", en: "Every stadium casts its own shadow: the roof line, the corner and, in some, the end stand too. Covered stadiums have no sun or rain on the pitch." },
      { pt: "A sombra do estádio tem a borda suave e cresce aos poucos até o pôr do sol; o lado ao sol fica mais claro.", en: "The stadium shadow has a soft edge and grows gradually toward sunset; the sunlit side is brighter." },
    ],
  },
  {
    version: "6.9.3",
    date: "2026-10-17",
    items: [
      { pt: "Sombra do estádio na partida como na TV: grande, de borda nítida, crescendo até o fim da tarde, com o lado ao sol mais claro.", en: "Stadium shadow in the match like on TV: large and crisp, growing toward sunset, with the sunlit side brighter." },
    ],
    fixes: [
      { pt: "As sombras dos jogadores ficaram curtas, junto ao corpo.", en: "Player shadows are now short, close to the body." },
    ],
  },
  {
    version: "6.9.2",
    date: "2026-10-17",
    items: [
      {
        pt: "Sombras dos jogadores mais naturais: suaves, curtas e afinando na ponta.",
        en: "More natural player shadows: soft, short and tapering at the tip.",
      },
    ],
  },
  {
    version: "6.9.1",
    date: "2026-10-17",
    items: [
      {
        pt: "A partida ao vivo voltou a abrir (ficava com a tela preta na 6.9).",
        en: "The live match opens again (it went black in 6.9).",
      },
    ],
  },
  {
    version: "6.9",
    date: "2026-10-16",
    items: [
      {
        pt: "A luz da partida segue o horário: sol e sombras à tarde, fim de tarde alaranjado e refletores à noite.",
        en: "The match light follows the time of day: sun and shadows in the afternoon, a golden late afternoon and floodlights at night.",
      },
      {
        pt: "Chuva e neve caem sobre o campo, e o tempo nublado deixa a luz cinzenta.",
        en: "Rain and snow fall over the pitch, and cloudy weather greys the light.",
      },
    ],
  },
  {
    version: "6.8",
    date: "2026-10-16",
    items: [
      {
        pt: "Tipos de grama: natural, híbrida ou sintética, trocados como obra na tela Clube.",
        en: "Grass types: natural, hybrid or synthetic, changed as a works in the Club screen.",
      },
      {
        pt: "Escolha o padrão de corte do gramado: listras, xadrez, diagonal ou círculos.",
        en: "Pick the pitch mowing pattern: stripes, checker, diagonal or circles.",
      },
      {
        pt: "O gramado da partida mostra o desgaste: de nítido a terra e lama.",
        en: "The match pitch shows its wear: from crisp to dirt and mud.",
      },
      {
        pt: "Tipo e condição do gramado na partida ao vivo e na prévia.",
        en: "Grass type and condition in the live match and the preview.",
      },
    ],
    fixes: [
      {
        pt: "A linha de um save com amigos na tela inicial não vaza mais por baixo do botão Continuar.",
        en: "A friends' save row on the start screen no longer runs under the Continue button.",
      },
    ],
  },
  {
    version: "6.7",
    date: "2026-10-16",
    items: [
      {
        pt: "Classificação dos técnicos na liga de amigos, por temporada, com a temporada atual ao vivo",
        en: "Managers' ranking in the friends league, by season, with the current season live",
      },
    ],
  },
  {
    version: "6.6",
    date: "2026-10-16",
    items: [
      {
        pt: "Jogo contra outro técnico da liga: a prévia completa aparece e o botão Simular joga a partida",
        en: "Match against another manager in the league: the full preview shows up and the Simulate button plays the match",
      },
      {
        pt: "Propostas de transferência e empréstimo entre técnicos da liga, com contraproposta, pela caixa de entrada",
        en: "Transfer and loan offers between managers in the league, with counter-offers, through the inbox",
      },
    ],
  },
  {
    version: "6.5.1",
    date: "2026-10-15",
    items: [
      {
        pt: "Liga de amigos: o resumo de vários dias mostra o treino e a folga de todos os dias, somados por jogador",
        en: "Friends league: the summary of several days shows the training and rest of every day, summed per player",
      },
    ],
  },
  {
    version: "6.5",
    date: "2026-10-15",
    items: [
      {
        pt: "Jogue com amigos: no novo jogo, escolha \"Com amigos\" para criar uma liga de até 8 técnicos, cada um no seu clube",
        en: "Play with friends: in a new game, pick \"With friends\" to create a league of up to 8 managers, each at their own club",
      },
      {
        pt: "Convide pelo link da liga ou pela lista de amigos; o dono começa a temporada, define o prazo, remove técnicos e pode passar a liga a outro",
        en: "Invite friends with the league link or from your friends list; the owner starts the season, sets the deadline, removes managers and can hand the league over",
      },
      {
        pt: "A liga avança sozinha: cada técnico marca até quando está pronto, joga ao vivo ou simula os próprios jogos, e quem perder o prazo tem os dias decididos pelo assistente",
        en: "The league moves on by itself: each manager marks how far they are ready, plays or simulates their own matches, and anyone who misses the deadline has those days decided by the assistant",
      },
    ],
  },
  {
    version: "6.4.1",
    date: "2026-10-15",
    items: [
      {
        pt: "Preparação do multiplayer: o mundo do save passa a guardar cada técnico à parte, pronto para receber amigos",
        en: "Multiplayer groundwork: the save's world now keeps each manager separately, ready to welcome friends",
      },
    ],
    fixes: [
      {
        pt: "O apelido escolhido fica fixo na sua conta e não pode mais ser trocado",
        en: "Your chosen nickname is now fixed to your account and can no longer be changed",
      },
    ],
  },
  {
    version: "6.4",
    date: "2026-10-14",
    items: [
      {
        pt: "Amigos na barra de baixo: escolha um apelido, adicione técnicos pelo apelido ou pelo código de amigo e veja quem está online ou jogando, com o clube",
        en: "Friends in the bottom bar: pick a nickname, add managers by nickname or friend code and see who is online or playing, with their club",
      },
      {
        pt: "Converse com seus amigos em janelas de chat que ficam abertas enquanto você joga; dá para bloquear quem incomoda",
        en: "Chat with your friends in windows that stay open while you play; you can block anyone who bothers you",
      },
    ],
  },
  {
    version: "6.3",
    date: "2026-10-14",
    items: [
      {
        pt: "Coletivas de imprensa nos momentos marcantes (clássicos, mata-matas, reta final, títulos, goleadas): suas respostas mexem na moral, na diretoria e na torcida, e o que você promete é cobrado depois",
        en: "Press conferences at key moments (derbies, knockouts, run-in, titles, heavy defeats): your answers move morale, the board and the fans, and your promises are held against you later",
      },
      {
        pt: "Página de notícias do mundo: goleadas, zebras, campeões, grandes transferências, técnicos demitidos, prêmios e a repercussão das suas coletivas",
        en: "World news page: thrashings, upsets, champions, big transfers, sacked managers, awards and how your press conferences landed",
      },
    ],
  },
  {
    version: "6.2.3",
    date: "2026-10-13",
    items: [
      {
        pt: "Nova responsabilidade na Equipe técnica: o olheiro-chefe pode montar sozinho as missões dos olheiros toda segunda, focando a posição mais carente do elenco e os países que cada olheiro conhece.",
        en: "New responsibility in the Staff screen: the chief scout can set up the scouts' missions on his own every Monday, focusing on the squad's weakest position and the countries each scout knows.",
      },
      {
        pt: "Convocação para os jogos da base com duração: próximo jogo, 3 ou 5 jogos, até você tirar ou até o jogador ganhar ritmo.",
        en: "Youth-game call-ups now have a duration: next game, 3 or 5 games, until you remove them or until the player gains match rhythm.",
      },
      {
        pt: "A lista de convocação da base fica organizada em colunas por posição.",
        en: "The youth call-up list is now organised in columns by position.",
      },
    ],
    fixes: [
      {
        pt: "O atacante sozinho na frente do goleiro agora finaliza em vez de tocar para um companheiro em posição pior.",
        en: "A striker alone in front of the goalkeeper now shoots instead of passing to a teammate in a worse position.",
      },
      {
        pt: "A aba Inscritos do elenco mostra a estrela dos jogadores.",
        en: "The squad's Registration tab now shows the players' stars.",
      },
    ],
  },
  {
    version: "6.2.2",
    date: "2026-10-12",
    items: [
      {
        pt: "As instalações de cada clube começam de acordo com o tamanho dele: clubes ricos chegam com estrutura melhor, e cada item tem o seu próprio nível.",
        en: "Each club's facilities now start according to its size: rich clubs begin with better grounds, and every item has its own level.",
      },
      {
        pt: "Na barra superior, a aba Formação vem antes de Clube.",
        en: "In the top bar, the Formation tab now comes before Club.",
      },
    ],
    fixes: [
      {
        pt: "Reformar um item quase novo não mostra mais três opções iguais de \"até 100%\".",
        en: "Repairing an almost new item no longer shows three identical \"to 100%\" options.",
      },
    ],
  },
  {
    version: "6.2.1",
    date: "2026-10-12",
    items: [
      {
        pt: "Os jogos das seleções têm mais gols, perto do futebol real, sem mudar quem costuma vencer.",
        en: "National team matches have more goals, close to real football, without changing who usually wins.",
      },
      {
        pt: "O avanço dos dias ficou mais rápido.",
        en: "Advancing days is faster.",
      },
    ],
    fixes: [
      {
        pt: "Partida pausada não volta mais a correr sozinha ao fechar o painel de substituições.",
        en: "A paused match no longer resumes by itself when you close the substitutions panel.",
      },
      {
        pt: "Copas nacionais não marcam mais fases em data FIFA nem em dia de jogo da liga.",
        en: "National cups no longer schedule rounds on FIFA dates or on league match days.",
      },
      {
        pt: "No Painel, o cartão do clube mostra o seu clube mesmo quando o próximo jogo é da seleção.",
        en: "On the Dashboard, the club card shows your club even when the next match is the national team's.",
      },
    ],
  },
  {
    version: "6.2",
    date: "2026-10-12",
    items: [
      {
        pt: "Técnico de seleção: quando uma seleção demite o técnico, ela pode convidar você, sem você deixar o seu clube. A da sua nacionalidade convida mais.",
        en: "National team coach: when a national team sacks its coach it may offer you the job, and you keep your club. Your own country is more likely to call.",
      },
      {
        pt: "Na aba Minha seleção você escolhe os 23 convocados (a sugestão chega uma semana antes), a formação, o estilo e a escalação.",
        en: "In My national team you pick the 23 called up (the suggestion arrives a week before), the formation, the style and the starting XI.",
      },
      {
        pt: "Os jogos da sua seleção param o avanço: veja ao vivo ou simule, com prorrogação e pênaltis no mata-mata.",
        en: "Your national team's games stop the advance: watch them live or simulate them, with extra time and penalties in knockout games.",
      },
      {
        pt: "A federação cobra uma meta em cada competição; falhar feio custa o cargo na seleção. Você também pode deixar a seleção quando quiser.",
        en: "The federation sets a goal for each competition; failing badly costs you the national job. You can also leave the national team at any time.",
      },
      {
        pt: "Novas conquistas: Herói nacional (vitórias com a seleção) e duas secretas.",
        en: "New achievements: National hero (wins with your national team) and two secret ones.",
      },
      {
        pt: "Os jogos salvos guardam a versão do jogo; um save de versão anterior avisa antes de carregar.",
        en: "Saved games now record the game version; a save from an earlier version warns you before loading.",
      },
    ],
  },
  {
    version: "6.1.2",
    date: "2026-10-12",
    items: [
      {
        pt: "Olheiros: cabeceio entra nos filtros de atributos e a coluna Forma mostra a fase real de cada jogador.",
        en: "Scouting: heading joins the attribute filters and the Form column shows each player's real form.",
      },
      {
        pt: "Harry Kane volta a ser tratado como craque mundial e é convocado pela Inglaterra.",
        en: "Harry Kane is rated as a world-class striker again and gets called up by England.",
      },
    ],
    fixes: [
      {
        pt: "Textos em inglês traduzidos com o jogo em português: olheiros, caixa de entrada, painel, resumo do dia, prévia da partida, renovação, extrato e transmissão (que agora diz o nome do clube).",
        en: "English texts translated when playing in Portuguese: scouting, inbox, dashboard, day summary, match preview, renewals, ledger and the commentary (which now names the club).",
      },
      {
        pt: "Datas e números no formato do seu idioma, inclusive nas instalações do clube e nas finanças.",
        en: "Dates and numbers in your language's format, including the club facilities and finances.",
      },
      {
        pt: "A lista do filtro do extrato abre escura no Windows, o gráfico de público não cria mais rolagem lateral e as abas da barra superior cabem com rótulo.",
        en: "The ledger filter list opens dark on Windows, the attendance chart no longer adds a sideways scroll and the top bar tabs keep their labels.",
      },
    ],
  },
  {
    version: "6.1.1",
    date: "2026-10-12",
    items: [
      {
        pt: "Calendário das ligas com mando alternado: nenhum time joga mais de duas rodadas seguidas em casa ou fora, e cada um faz metade dos jogos de cada turno em casa.",
        en: "League fixtures now alternate home and away: no team plays more than two rounds in a row at home or away, and every team plays half of each half-season at home.",
      },
    ],
    fixes: [
      {
        pt: "O time de um dos clubes de cada liga jogava todo o primeiro turno em casa e todo o segundo fora; agora o mando alterna.",
        en: "One club in every league played the whole first half of the season at home and the whole second half away; home and away now alternate.",
      },
      {
        pt: "Os jogos dos torneios sub-21 e sub-19 não caem mais nas datas FIFA nem durante os torneios de seleções.",
        en: "Under-21 and under-19 games no longer fall on international break dates or during national team tournaments.",
      },
    ],
  },
  {
    version: "6.1",
    date: "2026-10-12",
    items: [
      {
        pt: "Seleções nacionais: todas as seleções do mundo, com técnico, ranking da FIFA e jogos nas datas FIFA de março, junho, setembro, outubro e novembro.",
        en: "National teams: every national team of the world, with a coach, a FIFA ranking and games in the March, June, September, October and November international breaks.",
      },
      {
        pt: "Eliminatórias, Eurocopa e Copa América em 2028 e Copa do Mundo com 48 seleções em 2030, com grupos, mata-mata, artilharia e prêmios do torneio.",
        en: "Qualifiers, the Euro and the Copa América in 2028 and a 48-team World Cup in 2030, with groups, knockout rounds, top scorers and tournament awards.",
      },
      {
        pt: "As ligas, copas e continentais param nas datas FIFA e durante os torneios: algumas rodadas passam para o meio de semana.",
        en: "Leagues, cups and continental competitions stop for the international breaks and the tournaments: some rounds move to midweek.",
      },
      {
        pt: "Seus jogadores convocados ficam fora do clube durante a data FIFA: jogam pela seleção, cansam, podem se lesionar e voltam com a moral em alta; a caixa de entrada avisa a convocação e a volta.",
        en: "Your called-up players leave the club for the break: they play for their country, get tired, can get injured and come back happier; the inbox tells you when they go and come back.",
      },
      {
        pt: "Nova aba Seleções: ranking, competições com tabelas e chaveamento, e os convocados de cada seleção. A ficha do jogador mostra os jogos, gols e títulos pela seleção.",
        en: "New National teams tab: ranking, competitions with tables and brackets, and each country's squad. The player screen shows his caps, goals and titles for his country.",
      },
      {
        pt: "Uma boa campanha num torneio valoriza o jogador, e os prêmios do torneio contam para o melhor do mundo.",
        en: "A good tournament raises a player's value, and the tournament awards count for the world player of the year.",
      },
    ],
  },
  {
    version: "6.0",
    date: "2026-10-12",
    items: [
      {
        pt: "Conquistas: 93 desafios da sua carreira, de títulos e viradas a jovens da base e estádio ampliado, em bronze, prata e ouro, mais 15 conquistas secretas que só se revelam quando acontecem.",
        en: "Achievements: 93 challenges for your career, from titles and comebacks to academy graduates and a bigger stadium, in bronze, silver and gold, plus 15 secret ones revealed only when they happen.",
      },
      {
        pt: "Os pontos das conquistas liberam molduras para o rosto do técnico, selos e um título exibido no Painel e no ranking de técnicos.",
        en: "Achievement points unlock frames for your manager's face, badges and a title shown on the Dashboard and in the manager ranking.",
      },
      {
        pt: "Enfeites para o seu estádio: faixa, bandeirão e mosaico na torcida da casa nos seus jogos em casa.",
        en: "Decorations for your stadium: a banner, a giant flag and a mosaic in the home end at your home games.",
      },
      {
        pt: "Seu técnico tem cinco atributos (Motivação, Tática, Base, Negociação e Disciplina) que sobem com conquistas e títulos e mudam um pouco o dia a dia do clube.",
        en: "Your manager has five attributes (Motivation, Tactics, Youth, Negotiation and Discipline) that grow with achievements and titles and slightly shape the club's day to day.",
      },
      {
        pt: "Loja de conquistas: crie um jogador com nome, posição e nacionalidade para a sua base, ou traga de volta uma lenda aposentada do mundo, com 17 anos.",
        en: "Achievements shop: create a player with your chosen name, position and nationality for your academy, or bring back a retired world legend at 17.",
      },
    ],
  },
  {
    version: "5.9.1",
    date: "2026-10-12",
    items: [
      {
        pt: "As listas de opção (como o filtro do extrato em Finanças) abrem com o fundo escuro do jogo e o texto legível.",
        en: "Drop-down lists (like the ledger filter in Finances) open with the game's dark background and readable text.",
      },
    ],
  },
  {
    version: "5.9",
    date: "2026-10-11",
    items: [
      {
        pt: "Estatísticas: marque competições como favoritas na estrela ao lado da lista e troque entre elas com um clique.",
        en: "Stats: star your favourite competitions next to the list and switch between them with one click.",
      },
      {
        pt: "Relatório de problema: capture uma área da tela arrastando um retângulo, sem precisar salvar um print.",
        en: "Problem report: capture an area of the screen by dragging a rectangle, no saved screenshot needed.",
      },
      {
        pt: "Central de Olheiros: a busca só roda ao clicar em Pesquisar (ou Enter), os atributos ficam em grupos com valores digitados (1–100), dá para salvar quantos filtros quiser com nome, e cada linha mostra a bandeira e o escudo do clube.",
        en: "Scouting centre: the search runs only when you click Search (or press Enter), attributes are grouped with typed values (1–100), you can save as many named filters as you like, and each row shows the flag and the club crest.",
      },
      {
        pt: "Na busca do olheiro: filtro \"Cabe no orçamento\" (taxa e salário que o clube pode pagar) e o interesse de cada jogador em vir para o seu clube (Interessado, Hesitante, Não viria), pelo que o olheiro percebe.",
        en: "In the scout search: a \"Fits the budget\" filter (fee and wage your club can pay) and each player's interest in joining your club (Interested, Hesitant, Would not come), as your scout reads it.",
      },
      {
        pt: "Instalações com desenho: cada parte do estádio, do CT e da base aparece como um cartão ilustrado com nível e condição; ao escolher uma, o painel mostra a obra, o custo, o prazo e a resposta da diretoria.",
        en: "Facilities drawn: every part of the stadium, training ground and academy is an illustrated card with its level and condition; pick one to see the works, cost, time and the board's answer.",
      },
      {
        pt: "Uma obra por vez em cada área (estádio, CT e base). Obras maiores levam mais tempo e custam mais; reformas pequenas pagas na hora não entram no limite.",
        en: "One works at a time in each area (stadium, training ground, academy). Bigger works take longer and cost more; small repairs paid on the spot don't count.",
      },
      {
        pt: "História do clube com ídolos e lendas (em atividade, aposentados ou que saíram) e um quadro de fatos e curiosidades.",
        en: "Club history now has idols and legends (active, retired or gone) and a facts panel.",
      },
      {
        pt: "Na partida, o nome do estádio e o público aparecem abaixo do placar.",
        en: "In the match, the stadium name and the crowd show under the scoreboard.",
      },
      {
        pt: "A lista de jogadores ao lado do campo mostra posição, nota, fôlego, gols e assistências, e destaca quem levou cartão.",
        en: "The player list beside the pitch shows position, rating, fitness, goals and assists, and highlights booked players.",
      },
      {
        pt: "Os lances da partida podem abrir numa janela que você move e fecha.",
        en: "The match events can open in a window you move and close.",
      },
      {
        pt: "No mapa de posse, escolha o time e o período com botões lado a lado.",
        en: "On the possession map, pick the team and the period with side-by-side buttons.",
      },
      {
        pt: "Campo mais vivo: maca nas lesões, técnicos andando na área técnica, bancos de reservas, rede balançando, torcida pulando e comemoração no gol.",
        en: "A livelier pitch: a stretcher for injuries, managers pacing the technical area, benches, the net shaking, fans jumping and a goal celebration.",
      },
      {
        pt: "Depois de uma bola dividida, quem perdeu a corrida volta para a posição em vez de continuar correndo para cima de quem ficou com a bola: menos jogadores amontoados perto da bola.",
        en: "After a contested ball, the players who lost the race head back to their positions instead of running on at whoever won it: fewer players bunched around the ball.",
      },
    ],
    fixes: [
      {
        pt: "Nomes de clubes com acento e sem sufixos de dado em mais ligas (Beşiktaş, Peñarol, Atlético Madrid, León...).",
        en: "Club names with their accents and without data suffixes in more leagues (Beşiktaş, Peñarol, Atlético Madrid, León...).",
      },
    ],
  },
  {
    version: "5.8",
    date: "2026-10-11",
    items: [
      {
        pt: "O árbitro agora erra de vez em quando: pênalti inventado ou não marcado, impedimento que passa, cartão errado. Árbitros piores erram mais.",
        en: "Referees now get calls wrong now and then: a soft or missed penalty, an offside let go, the wrong card. Weaker referees make more mistakes.",
      },
      {
        pt: "VAR na 1ª divisão das 10 ligas principais, nas competições continentais e nas copas a partir das quartas: a maioria dos erros é corrigida numa revisão rápida, e um gol pode ser anulado.",
        en: "VAR in the top division of the 10 main leagues, in continental competitions and in cups from the quarter-finals: most mistakes are fixed in a quick check, and a goal can be ruled out.",
      },
      {
        pt: "Reclame com o árbitro depois de um lance contra o seu time: às vezes ele fica mais atento ao adversário, mas você pode levar cartão e ser suspenso (o auxiliar faz as substituições).",
        en: "Complain to the referee after a call against your team: sometimes he watches the opponent more closely, but you may be booked and banned (your assistant makes the substitutions).",
      },
      {
        pt: "Estatísticas → Árbitros mostra os erros por jogo e as revisões do VAR.",
        en: "Stats → Referees shows mistakes per match and VAR checks.",
      },
    ],
  },
  {
    version: "5.7.2",
    date: "2026-10-11",
    items: [
      {
        pt: "Elenco: novas colunas de jogos (J) e assistências (A), e cada sigla da tabela explicada no cabeçalho e numa legenda. A aba Inscritos lista os jogadores por posição.",
        en: "Squad: new matches played (MP) and assists (A) columns, with every column abbreviation explained in its header and in a legend. The Registration tab lists the players by position.",
      },
    ],
    fixes: [
      {
        pt: "Os pontas e laterais jogam do lado certo na partida: o da esquerda fica na esquerda nos dois tempos, também no time visitante e no adversário.",
        en: "Wingers and full-backs play on the correct side in the match: the left one stays on the left in both halves, for the away side and the opponent too.",
      },
      {
        pt: "Jogadores novos que vieram sem nacionalidade (por exemplo, três do Inter Miami) agora têm a bandeira.",
        en: "New players who came without a nationality (for example, three at Inter Miami) now have their flag.",
      },
    ],
  },
  {
    version: "5.7.1",
    date: "2026-10-09",
    items: [
      {
        pt: "MLS: volta o limite real de 8 estrangeiros, e quem tem green card conta como doméstico (3 temporadas no clube, chegada ao clube com até 21 anos ou green card próprio). O selo \"Green card\" aparece na aba Inscritos.",
        en: "MLS: back to the real limit of 8 international players, and green card holders count as domestic (3 seasons at the club, joined the club aged 21 or under, or their own green card). A \"Green card\" tag shows in the Registration tab.",
      },
    ],
  },
  {
    version: "5.7",
    date: "2026-10-09",
    items: [
      { pt: "Árbitros com nome, rosto e nacionalidade em todos os jogos; nas principais ligas, os árbitros e árbitras de verdade", en: "Referees with a name, face and nationality in every match; in the main leagues, the real referees" },
      { pt: "Cada árbitro tem um estilo: tolerante, equilibrado ou rigoroso, com mais ou menos faltas e cartões", en: "Every referee has a style: lenient, balanced or strict, with more or fewer fouls and cards" },
      { pt: "O árbitro do jogo aparece na prévia, no resumo da partida, no resultado e no campo com os bandeirinhas", en: "The match referee shows up in the preview, the match summary, the result and on the pitch with the assistants" },
      { pt: "Os melhores árbitros apitam os jogos grandes; nas copas continentais, sempre um árbitro de outro país", en: "The best referees take the big matches; in continental cups, always a referee from another country" },
      { pt: "Nova aba Árbitros em Estatísticas, com jogos e cartões por jogo de cada árbitro na temporada", en: "New Referees tab in Stats, with each referee's matches and cards per match in the season" },
    ],
  },
  {
    version: "5.6",
    date: "2026-10-09",
    items: [
      { pt: "Jogo da liga que cairia no mesmo dia ou colado em um jogo de copa ou continental do clube é remarcado para o meio de semana livre mais próximo", en: "A league match that would fall on the same day as, or right next to, a club's cup or continental match is moved to the nearest free midweek day" },
      { pt: "Aviso na caixa de entrada quando um jogo do seu clube muda de data, e \"Remarcado de…\" na prévia, na semana do Painel e na tabela de jogos", en: "An inbox message when one of your club's matches changes date, and \"Rescheduled from…\" in the preview, the Dashboard week and the fixtures list" },
      { pt: "Os clubes do mundo começam com o técnico atual de cada um", en: "Clubs around the world start with their current head coach" },
    ],
    fixes: [
      { pt: "Técnicos desatualizados corrigidos: o PSG é de Luis Enrique, não mais de Carlo Ancelotti", en: "Outdated head coaches fixed: PSG is managed by Luis Enrique, no longer Carlo Ancelotti" },
    ],
  },
  {
    version: "5.5",
    date: "2026-10-09",
    items: [
      { pt: "Inscrição por competição: cada clube tem uma lista de inscritos na liga, na copa e no torneio continental, com as regras de cada lugar (limite de estrangeiros, mínimo de formados no clube ou no país, sub-21 livres)", en: "Registration per competition: every club has a squad list for the league, the cup and the continental tournament, with each one's rules (foreign player limit, minimum of home-grown players, under-21s free)" },
      { pt: "A lista só muda com a janela de transferências aberta (no torneio continental, também antes de cada fase); quem chega fora do prazo espera a próxima janela", en: "The list only changes with the transfer window open (in the continental tournament, also before each stage); a player arriving after the deadline waits for the next window" },
      { pt: "A inscrição é automática e você ajusta na nova aba Inscritos do Elenco: incluir, tirar ou voltar ao automático", en: "Registration is automatic and you adjust it on the Squad's new Registration tab: add, remove or go back to automatic" },
      { pt: "Um jogador não inscrito sai da escalação com aviso na prévia da partida; no Brasileirão vale o limite de 9 estrangeiros relacionados por jogo", en: "An unregistered player leaves the lineup with a warning on the match preview; in the Brasileirão the limit of 9 foreign players named per match applies" },
    ],
  },
  {
    version: "5.4.4",
    date: "2026-10-09",
    items: [
      { pt: "As abas da barra superior mostram de novo os nomes quando há espaço", en: "The top bar tabs show their names again when there is room" },
      { pt: "Na partida, quando um jogador seu se lesiona, o jogo pausa e você escolhe quem entra", en: "In the match, when one of your players gets injured, the game pauses and you choose who comes on" },
    ],
  },
  {
    version: "5.4.3",
    date: "2026-10-09",
    items: [
      { pt: "Barra superior com ícones maiores e coloridos, mais fáceis de reconhecer", en: "Top bar with bigger, coloured icons that are easier to recognise" },
      { pt: "A barra inferior mostra quantas pessoas estão jogando agora", en: "The bottom bar shows how many people are playing right now" },
      { pt: "Na partida, um setor do estádio em obra aparece vazio e como canteiro de obras", en: "In the match, a stand under construction shows empty, as a building site" },
      { pt: "Abrir o relato de problema durante a partida pausa o jogo", en: "Opening the problem report during a match pauses the game" },
    ],
    fixes: [
      { pt: "As assistências no resultado da partida não parecem mais uma inicial antes do nome", en: "Assists on the match result no longer look like an initial before the name" },
      { pt: "A posição de cada jogador na partida é a mesma do elenco", en: "Each player's position in the match is the same as in the squad" },
      { pt: "As abas da barra superior voltam a mostrar os nomes ao sair da partida", en: "The top bar tabs show their names again after leaving a match" },
    ],
  },
  {
    version: "5.4.2",
    date: "2026-10-09",
    items: [
      { pt: "As notas dos jogadores foram reajustadas posição por posição: goleiros, defensores, meias e atacantes mantêm o nível de cada setor da liga", en: "Player ratings were readjusted position by position: goalkeepers, defenders, midfielders and forwards keep the level of each line of their league" },
    ],
    fixes: [
      { pt: "Os gols por partida voltaram ao normal nas ligas: o Brasileirão deixou de ter jogos com gols demais", en: "Goals per match are back to normal across the leagues: the Brasileirão no longer has too many goals" },
    ],
  },
  {
    version: "5.4.1",
    date: "2026-10-09",
    items: [
      { pt: "Na partida, os lances do Resumo ficam sempre visíveis, com rolagem própria; o mapa de posse foi para baixo deles e pode ser recolhido", en: "In the match, the Summary's events are always visible, with their own scroll; the possession map moved below them and can be collapsed" },
      { pt: "O Resumo da partida mostra os escudos dos clubes no lugar dos nomes, com o mandante à esquerda", en: "The match Summary shows the club crests instead of the names, with the home side on the left" },
    ],
    fixes: [
      { pt: "Uma falha do servidor ao abrir a prévia ou a partida mostra uma mensagem de erro legível, em vez de um erro de leitura", en: "A server failure when opening the match preview or the match shows a readable error message instead of a parsing error" },
    ],
  },
  {
    version: "5.4",
    date: "2026-10-09",
    items: [
      { pt: "Torneios sub-21 e sub-19 em cada país, com os clubes da primeira divisão, jogados no meio da semana", en: "Under-21 and under-19 tournaments in every country, with the top-flight clubs, played midweek" },
      { pt: "Jovens da base e reservas sem minutos jogam esses torneios: evoluem, ganham ritmo e reclamam menos da falta de jogos", en: "Academy youngsters and reserves without minutes play these tournaments: they improve, get match fitness and complain less about missing games" },
      { pt: "Nova aba Base na tela de Ligas, com tabela, resultados por rodada, artilheiros e melhores notas", en: "New Youth tab on the Leagues screen, with the table, results by round, top scorers and best ratings" },
      { pt: "Jogos da base do seu clube na semana do Painel e na ficha do jogador", en: "Your club's youth games in the Dashboard week and on the player profile" },
      { pt: "Convoque até 11 jogadores para o próximo jogo de cada torneio na aba Base do Elenco", en: "Call up to 11 players for the next game of each tournament on the Squad's Youth tab" },
    ],
  },
  {
    version: "5.3.1",
    date: "2026-10-08",
    items: [
      { pt: "Nomes dos clubes do Brasil e de Portugal com acentos e sem sufixos (São Paulo, Grêmio, Atlético Mineiro, Vitória de Guimarães) (#121)", en: "Brazilian and Portuguese club names now have their accents and no stray suffixes (São Paulo, Grêmio, Atlético Mineiro, Vitória de Guimarães) (#121)" },
    ],
  },
  {
    version: "5.3",
    date: "2026-10-08",
    items: [
      { pt: "Substituições num mini campo: toque num titular e num reserva para trocar, com o banco ordenado por posição", en: "Substitutions on a mini pitch: tap a starter and a substitute to swap them, with the bench sorted by position" },
      { pt: "Toque em dois titulares para trocá-los de posição na partida, sem gastar substituição", en: "Tap two starters to swap their positions during the match, without using a substitution" },
      { pt: "Até 3 cobradores por bola parada, em ordem: cobra o primeiro que estiver em campo", en: "Up to 3 takers per set piece, in order: the first one on the pitch takes it" },
    ],
    fixes: [
      { pt: "Equipe técnica: os efeitos aparecem em texto claro (\"Evolução dos jogadores +6%\", \"Duração das lesões −8%\"), comparados a um profissional médio de 3 estrelas", en: "Coaching staff: effects now read in plain words (\"Player development +6%\", \"Injury duration −8%\"), compared with an average 3-star professional" },
      { pt: "As estrelas da comissão ficam alinhadas entre as linhas, com nota inteira ou com meia estrela", en: "Coaching staff stars now line up across rows, with whole or half-star ratings" },
    ],
  },
  {
    version: "5.2",
    date: "2026-10-08",
    items: [
      { pt: "A partida ganhou árbitro e bandeirinhas, os técnicos à beira do campo e animações de chute de longe, cabeçada e defesa", en: "Matches now show the referee and assistants, both managers on the touchline and animations for long shots, headers and saves" },
      { pt: "Estádio em volta do campo, com a torcida dos dois times proporcional ao público do jogo", en: "A stadium around the pitch, with both sets of fans filling it in proportion to the crowd" },
      { pt: "Clássicos e mata-matas de copa e continental atraem mais público no seu estádio", en: "Derbies and cup or continental knockout ties draw bigger crowds to your stadium" },
    ],
  },
  {
    version: "5.1",
    date: "2026-10-08",
    items: [
      { pt: "Nova aba Clube na barra superior com as instalações do clube (estádio, centro de treinamento e base); Finanças fica só com o dinheiro (#120)", en: "New Club tab in the top bar with the club's facilities (stadium, training ground and academy); Finances keeps only the money (#120)" },
      { pt: "Instalações vivas: gramado, assentos, estrutura, campos de treino, academia, piscina, fisioterapia, refeitório e base, cada um com nível de 1 a 10 e condição que se desgasta com o tempo, os jogos e os treinos", en: "Living facilities: pitch, seats, structure, training pitches, gym, pool, physio room, canteen and academy, each with a level from 1 to 10 and a condition that wears with time, games and training" },
      { pt: "Reforme, reconstrua ou melhore cada item: reformas pequenas o clube paga na hora; as grandes passam pela diretoria", en: "Repair, rebuild or upgrade each item: the club pays small repairs at once; the big works go to the board" },
      { pt: "Gramado ruim causa mais lesões, também nos jogos fora de casa; o jardineiro cuida dos gramados", en: "A bad pitch causes more injuries, away games included; the groundskeeper looks after the pitches" },
      { pt: "CT e base mal cuidados pesam na evolução, na recuperação, na duração das lesões e na safra", en: "A neglected training ground and academy weigh on development, recovery, injury length and the youth intake" },
      { pt: "Jogadores pedem mais para vir a um clube com estrutura ruim, e os muito ambiciosos recusam", en: "Players ask for more to join a club with poor facilities, and the very ambitious refuse" },
    ],
    fixes: [
      { pt: "Na Comissão de Transferências, clique no cabeçalho de uma coluna para ordenar a lista inteira de profissionais livres (clique de novo para inverter)", en: "In the Transfers staff tab, click a column header to sort the whole list of free professionals (click again to reverse)" },
      { pt: "Novo jogo: nacionalidades do técnico alinhadas e em ordem alfabética; o aviso de demissão agora explica que você recebe propostas de outros clubes", en: "New game: the manager's nationalities are aligned and in alphabetical order; the sacking note now explains that you get offers from other clubs" },
    ],
  },
  {
    version: "5.0",
    date: "2026-10-08",
    items: [
      { pt: "Cada olheiro conhece melhor alguns países: o dele, os vizinhos e os que visitou nas missões — e lá encontra mais e erra menos", en: "Each scout knows some countries better: his own, its neighbours and the ones he visited on missions — and there he finds more and errs less" },
      { pt: "Clique no olheiro para ver no mapa-múndi o que ele conhece de cada país", en: "Click a scout to see on the world map what he knows of each country" },
      { pt: "Ao criar uma missão, veja o quanto o olheiro conhece o destino e o ritmo dele lá", en: "When creating a mission, see how well the scout knows the destination and his pace there" },
      { pt: "A comissão técnica agora vem de todos os países do jogo, quase toda do país do clube", en: "Coaching staff now come from every country in the game, mostly from the club's own country" },
    ],
  },
  {
    version: "4.9",
    date: "2026-10-08",
    items: [
      { pt: "Na partida, um mapa de calor mostra onde a bola esteve com o seu time e com o adversário, nos últimos 10 minutos ou no jogo todo", en: "In the match, a heat map shows where the ball was with your team and with the opponent, in the last 10 minutes or the whole match" },
      { pt: "Mude o estilo tático e as instruções da equipe (pressão, linha, largura, construção) durante a partida, na aba Tática das substituições; a tática salva não muda", en: "Change the tactical style and team instructions (pressing, line, width, build-up) during the match, in the Tactics tab of substitutions; your saved tactics stay the same" },
    ],
  },
  {
    version: "4.8",
    date: "2026-10-08",
    items: [
      { pt: "Prêmios de fim de temporada em todas as ligas: melhor jogador, revelação, artilheiro, melhor goleiro, seleção, melhor técnico e gol da temporada", en: "End-of-season awards in every league: player, young player, top scorer, goalkeeper, team of the season, manager and goal of the season" },
      { pt: "Melhor jogador e melhor técnico do mundo, todo janeiro", en: "World player and manager of the year, every January" },
      { pt: "Premiados ficam mais valorizados e mais procurados por clubes grandes; aba Prêmios em Estatísticas e filtro no olheiro", en: "Award winners are worth more and wanted by bigger clubs; Awards tab in Stats and a scout filter" },
    ],
  },
  {
    version: "4.7.1",
    date: "2026-10-08",
    items: [
      { pt: "Painel com o rosto do técnico do mesmo tamanho do escudo; notas da partida em ordem de posição; ficha do jogador com os dados reorganizados, salário mensal em euro e data de fim do contrato; descrições dos atributos e a explicação da evolução agora em português", en: "Dashboard shows the manager's face at the same size as the crest; match ratings listed by position; player profile with reordered facts, monthly salary in euros and contract end date; attribute descriptions and the development explanation are now translated" },
    ],
  },
  {
    version: "4.7",
    date: "2026-10-08",
    items: [
      { pt: "Comissão técnica completa: preparador de goleiros, treinadores de área, médico, analista e jardineiro, com estrelas, atributos e contratos", en: "Full coaching staff: goalkeeping coach, area coaches, doctor, analyst and groundskeeper, with stars, attributes and contracts" },
      { pt: "Sete áreas de treino: o goleiro passa a evoluir reflexo e impulsão; força e fôlego também evoluem", en: "Seven training areas: goalkeepers now develop reflexes and jumping; strength and stamina develop too" },
      { pt: "Busque profissionais livres na aba Comissão de Transferências", en: "Find free staff in the Staff tab of Transfers" },
      { pt: "Rostos para a comissão técnica e para os técnicos do ranking; no novo jogo, monte o rosto do seu técnico (pele, cabelo, barba e óculos) ou sorteie outro", en: "Faces for the coaching staff and the managers in the ranking; in a new game, build your manager's face (skin, hair, beard and glasses) or shuffle for another" },
    ],
    fixes: [
      { pt: "Jogos à noite não aparecem mais com sol, e o painel, a prévia e o resultado mostram o mesmo horário e o mesmo clima", en: "Night matches no longer show sunshine, and the dashboard, preview and result share the same kickoff time and weather" },
    ],
  },
  {
    version: "4.6.1",
    date: "2026-10-08",
    items: [
      {
        pt: "Ficha do jogador: posição, pé, idade, nacionalidade, nascimento e altura agora aparecem em cartões lado a lado, mais fáceis de ler.",
        en: "Player profile: position, foot, age, nationality, date of birth and height now show as side-by-side cards, easier to read.",
      },
    ],
  },
  {
    version: "4.6",
    date: "2026-10-07",
    items: [
      { pt: "O diretor cuida das renovações e das conversas de contrato; você escolhe quem cuida disso na Equipe técnica", en: "The director handles renewals and contract talks; choose who handles them in the Staff screen" },
      { pt: "Escolha quais notícias chegam à caixa de entrada no botão Preferências", en: "Choose which news reaches your inbox with the Preferences button" },
      { pt: "Na partida, os jogadores aparecem com o nome de camisa", en: "In the match, players are shown with their shirt name" },
    ],
    fixes: [
      { pt: "Lista da Evolução em ordem de campo, com filtro por posição", en: "Development list in pitch order, with a position filter" },
      { pt: "Trocar o papel de um jogador no elenco não recarrega mais a ficha", en: "Changing a player's squad role no longer reloads the profile" },
    ],
  },
  {
    version: "4.5",
    date: "2026-10-07",
    items: [
      { pt: "Notas e posições de todos os jogadores revisadas com dados reais do mercado", en: "Every player's rating and position reviewed with real market data" },
      { pt: "Valor de mercado dos jogadores mais próximo do real", en: "Player market values closer to the real ones" },
      { pt: "Atributos de 0 a 100, com cores por faixa", en: "Attributes from 0 to 100, colour-coded by range" },
      { pt: "Data de nascimento, altura e nacionalidade na ficha do jogador", en: "Date of birth, height and nationality on the player profile" },
      { pt: "Os jogadores evoluem ponto a ponto", en: "Players now develop point by point" },
      { pt: "O resumo do treino mostra os atributos que mudaram", en: "The training summary shows which attributes changed" },
    ],
  },
  {
    version: "4.4.9",
    date: "2026-10-07",
    items: [
      { pt: "Últimos jogos em cores: vitória verde, empate amarelo e derrota vermelha", en: "Recent form in colours: green win, yellow draw, red loss" },
      { pt: "Escudos escuros, como o da Juventus, visíveis no fundo escuro", en: "Dark crests, like Juventus', readable on the dark background" },
    ],
  },
  {
    version: "4.4.8",
    date: "2026-10-07",
    items: [
      { pt: "Colunas do elenco e do olheiro alinhadas com os títulos", en: "Squad and scout columns line up with their headers" },
    ],
  },
  {
    version: "4.4.7",
    date: "2026-10-07",
    items: [
      { pt: "Indicações do olheiro-chefe com relatório e link para a ficha do jogador", en: "Chief scout picks come with a report and a link to the player" },
    ],
  },
  {
    version: "4.4.6",
    date: "2026-10-07",
    items: [
      { pt: "Escanteios, faltas e laterais: os jogadores andam até a posição em vez de pular", en: "Corners, free kicks and throw-ins: players walk into position instead of jumping" },
    ],
  },
  {
    version: "4.4.5",
    date: "2026-10-07",
    items: [
      { pt: "Jogando fora de casa, o time da casa aparece à esquerda, como na TV", en: "When playing away, the home side is shown on the left, like on TV" },
    ],
    fixes: [
      { pt: "Botões técnicos removidos da tela da partida", en: "Technical buttons removed from the match screen" },
    ],
  },
  {
    version: "4.4.4",
    date: "2026-10-07",
    items: [
      { pt: "Carreira do jogador com cartões, lesões e dias fora por temporada", en: "Player career with cards, injuries and days out per season" },
    ],
  },
  {
    version: "4.4.3",
    date: "2026-10-07",
    items: [
      { pt: "Seletor de idioma (EN / PT) na tela inicial e na barra inferior", en: "Language switch (EN / PT) on the start screen and the bottom bar" },
    ],
    fixes: [
      { pt: "Abas de todas as telas no mesmo estilo", en: "Tabs look the same on every screen" },
      { pt: "Lista de jogadores ao lado do campo da partida mais legível", en: "Easier-to-read player list beside the match pitch" },
      { pt: "Colunas do elenco e do olheiro alinhadas com os títulos", en: "Squad and scout columns line up with their headers" },
    ],
  },
  {
    version: "4.4.2",
    date: "2026-10-07",
    items: [
      { pt: "Jogadores e nomes menores no campo da partida", en: "Smaller players and names on the match pitch" },
      { pt: "Nome da competição na tela da partida", en: "Competition name on the match screen" },
      { pt: "Bandeira da nacionalidade de cada jogador no elenco", en: "Each player's nationality flag in the squad" },
      { pt: "Filtros por tema na caixa de entrada", en: "Topic filters in the inbox" },
      { pt: "Salve até 3 escalações na tela de Formação e troque entre elas", en: "Save up to 3 lineups on the Formation screen and switch between them" },
      { pt: "Aba Profundidade no elenco: veja quem joga em cada posição e onde falta gente", en: "Depth tab in the squad: see who plays each position and where you are short" },
      { pt: "Defina o preço pedido ao colocar um jogador à venda", en: "Set an asking price when you list a player for sale" },
    ],
    fixes: [
      { pt: "Notas e posições do elenco do São Paulo corrigidas", en: "São Paulo squad ratings and positions corrected" },
    ],
  },
  {
    version: "4.4.1",
    date: "2026-10-06",
    items: [
      { pt: "Bola nova no campo da partida", en: "New ball on the match pitch" },
    ],
    fixes: [
      { pt: "Partida ao vivo mais suave, sem trancos nas velocidades 2× e 4×", en: "Smoother live match, no stutter at 2× and 4× speed" },
    ],
  },
  {
    version: "4.4",
    date: "2026-10-06",
    items: [
      { pt: "Campo da partida renovado: gramado listrado, sombras e bola de verdade que sobe nos cruzamentos", en: "Refreshed match pitch: striped grass, shadows and a real ball that rises on crosses" },
      { pt: "Cada jogador mostra o fôlego, o cartão amarelo e quem está com a bola", en: "Every player shows stamina, yellow cards and who has the ball" },
      { pt: "Lances marcados no gramado: chutes, defesas, gols, faltas, cartões e impedimentos", en: "Plays marked on the pitch: shots, saves, goals, fouls, cards and offsides" },
    ],
  },
  {
    version: "4.3.1",
    date: "2026-10-06",
    items: [
      { pt: "Olheiros: a busca ordena e filtra pelo que você vê de cada jogador (o meio da faixa), e o salário de quem você conhece pouco aparece em faixa, como o valor.", en: "Scouting: the search sorts and filters by what you see of each player (the middle of the range), and the wage of little-known players shows as a range, like the value." },
    ],
    fixes: [
      { pt: "Trocar de aba na Central de Olheiros ficou instantâneo: a busca não é refeita ao voltar.", en: "Switching tabs in the Scouting centre is now instant: the search is not redone when you come back." },
    ],
  },
  {
    version: "4.3",
    date: "2026-10-06",
    items: [
      { pt: "Central de Olheiros: o que você sabe de cada jogador de fora agora depende de quanto ele foi observado. Desconhecidos aparecem com faixas largas e atributos ocultos; quanto mais observado, mais exato.", en: "Scouting centre: what you know about each outside player now depends on how much he has been watched. Unknown players show wide ranges and hidden attributes; the more he is watched, the more exact he gets." },
      { pt: "Missões de observação: mande o olheiro-chefe e até 4 olheiros de campo para um país, uma liga, um continente, um jogador ou os jovens de um país, com foco por posição e idade. As viagens aparecem nas Finanças.", en: "Scouting missions: send your chief scout and up to 4 field scouts to a country, a league, a continent, a player or a country's youth, with a focus on position and age. Travel costs show up in Finances." },
      { pt: "Relatórios com nota de A a E, joias escondidas pelo mundo e as indicações do olheiro-chefe todo mês.", en: "Reports graded A to E, hidden gems around the world and your chief scout's picks every month." },
      { pt: "Lista de observação: marque até 50 jogadores com a estrela e receba avisos quando ficarem à venda, com contrato acabando, livres ou mudarem de clube.", en: "Shortlist: star up to 50 players and get told when they go on sale, near the end of their contract, become free agents or move clubs." },
      { pt: "Jovens sem clube encontrados nas missões podem entrar direto na sua base, pagando uma compensação de formação.", en: "Club-less youngsters found on missions can join your academy straight away for a training compensation." },
    ],
  },
  {
    version: "4.2",
    date: "2026-10-06",
    items: [
      { pt: "Personalidade dos jogadores: todo jogador tem ambição, lealdade, profissionalismo e temperamento, mostrados em faixas na ficha (com um resumo ao lado do nome). De outros clubes, o que você vê depende do seu olheiro-chefe.", en: "Player personality: every player has ambition, loyalty, professionalism and temperament, shown as bands on the player screen (with a summary next to the name). For other clubs, what you see depends on your chief scout." },
      { pt: "O profissional evolui um pouco mais rápido e segura a forma por mais tempo; o desleixado, o contrário.", en: "Professionals develop a little faster and keep their level longer; sloppy players the opposite." },
      { pt: "Cabeças quentes fazem mais faltas e levam mais cartões; os calmos, menos.", en: "Hot-heads commit more fouls and pick up more cards; calm players fewer." },
      { pt: "A moral reage à personalidade: o pavio curto reage mais forte, o ambicioso cobra minutos e um clube maior, o leal perdoa promessas quebradas mas sente mais ser posto à venda.", en: "Morale follows personality: short fuses react more strongly, ambitious players want minutes and a bigger club, loyal ones forgive broken promises but hate being put up for sale." },
      { pt: "Salários e transferências: o ambicioso pede mais e pode recusar um clube bem menor, o leal aceita menos para renovar com o clube de tantos anos e para jogar no país dele; a renovação e a contratação explicam o pedido.", en: "Wages and transfers: ambitious players ask for more and may refuse a much smaller club, loyal ones accept less to renew with their long-time club or to play in their own country; renewals and signings explain the demand." },
    ],
  },
  {
    version: "4.1.2",
    date: "2026-10-06",
    items: [
      { pt: "Substituições ao vivo: arraste o reserva sobre o titular (ou o titular sobre o reserva) para fazer a troca.", en: "Live substitutions: drag a substitute onto a starter (or a starter onto a substitute) to make the change." },
    ],
  },
  {
    version: "4.1.1",
    date: "2026-10-06",
    items: [
      { pt: "Na Formação, clicar em outro jogador já mostra as instruções dele. Para trocar dois jogadores de lugar, arraste um sobre o outro.", en: "On the Formation screen, clicking another player now shows his instructions straight away. To swap two players, drag one onto the other." },
    ],
  },
  {
    version: "4.1",
    date: "2026-10-05",
    items: [
      { pt: "Instruções individuais: escolha a função de cada posição na tela de táticas (lateral que apoia, fica ou é invertido, zagueiro que sai na marcação, na sobra ou com bola, volante fixo ou que chega, meia de ligação, meia que chega na área, meia armador, segundo atacante, meia por dentro, ponta por dentro, centroavante de área ou pivô) e quanto cada jogador pressiona.", en: "Player instructions: pick each position's role on the tactics screen (overlapping, holding or inverted full-back, stopper, cover or ball-playing centre-back, anchor or box-to-box midfielder, link midfielder, box crasher, playmaker, shadow striker, inside midfielder, inside forward, poacher or target man) and how much each player presses." },
      { pt: "Marcação individual: na prévia da partida (ou ao vivo), escolha até 2 jogadores para seguir um adversário, com um botão para marcar o melhor jogador deles.", en: "Man-marking: in the match preview (or live), pick up to 2 players to follow an opponent, with a button to mark their best player." },
      { pt: "Durante a partida, a nova aba Instruções do painel de substituições muda funções, pressão e marcação só para aquele jogo.", en: "During a match, the new Instructions tab in the substitutions panel changes roles, pressing and marking for that match only." },
    ],
  },
  {
    version: "4.0.4",
    date: "2026-10-05",
    items: [
      { pt: "Ainda mais rostos parecidos com os jogadores reais: cerca de 2.400 nas principais ligas, agora com MLS, Portugal e Eredivisie mais completas.", en: "Even more faces that look like the real players: about 2,400 across the main leagues, with MLS, Portugal and the Eredivisie now more complete." },
    ],
  },
  {
    version: "4.0.3",
    date: "2026-10-05",
    items: [
      { pt: "Mais rostos parecidos com os jogadores reais: agora são cerca de 1.750 nas principais ligas, incluindo quase todos os 300 melhores do mundo.", en: "More faces that look like the real players: about 1,750 across the main leagues now, including almost all of the world's top 300." },
    ],
  },
  {
    version: "4.0.2",
    date: "2026-10-05",
    items: [
      { pt: "A bola dos gols ganhou um desenho novo, em traços com os gomos da bola de verdade.", en: "The goal football has a new look, drawn in lines with the panels of a real ball." },
    ],
  },
  {
    version: "4.0.1",
    date: "2026-10-05",
    items: [
      { pt: "Rostos mais parecidos com os jogadores de verdade: mais de mil craques das principais ligas (Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Brasileirão, Portugal, Eredivisie, Argentina e MLS) agora têm o tom de pele, o cabelo e a barba próximos do real.", en: "Faces that look more like the real players: over a thousand players from the main leagues (Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Brasileirão, Portugal, Eredivisie, Argentina and MLS) now have skin tone, hair and beard close to the real thing." },
    ],
  },
  {
    version: "4.0",
    date: "2026-10-05",
    items: [
      { pt: "Janelas de transferência: cada país tem uma janela na pré-temporada e outra no meio da temporada. Compras e empréstimos só com a janela aberta; jogadores livres podem ser contratados a qualquer momento. A tela de Transferências mostra a janela do seu país e uma aba com as janelas de todos.", en: "Transfer windows: every country has a pre-season window and a mid-season one. Purchases and loans only while the window is open; free agents can be signed at any time. The Transfers screen shows your country's window and a tab with every country's windows." },
      { pt: "Pré-contrato: um jogador com contrato acabando nos próximos seis meses pode assinar com você sem taxa, mesmo com a janela fechada. Ele chega no fim da temporada dele.", en: "Pre-contracts: a player whose contract ends in the next six months can sign with you for free, even with the window closed. He joins at the end of his season." },
      { pt: "Concorrência: outros clubes podem entrar na disputa pelo jogador que você negocia. O clube vendedor pede pelo menos o que o rival ofereceu, e o jogador escolhe entre os clubes pelo salário, pelo tamanho do clube e pela chance de jogar. Se você não cobrir a oferta no prazo, ele vai para o rival.", en: "Competition: other clubs can join the race for the player you are negotiating. The selling club asks for at least what the rival offered, and the player chooses between the clubs by the wage, the size of the club and the chance to play. If you do not match the offer in time, he joins the rival." },
      { pt: "Técnicos da IA agora são demitidos por maus resultados e substituídos por técnicos sem clube. Todo técnico tem a sua carreira no ranking, com o motivo de cada saída, e há um filtro de técnicos livres.", en: "AI managers are now sacked after bad results and replaced by managers without a club. Every manager shows his career in the ranking, with the reason he left each club, and there is a filter for free managers." },
      { pt: "Seu contrato de técnico: salário semanal no extrato, duração e renovação oferecida pela diretoria. Sem renovação, o contrato acaba e você fica livre para outras propostas; demitido, você recebe uma multa. Trocar de clube no meio do contrato custa uma compensação ao clube novo.", en: "Your manager's contract: a weekly wage in the ledger, a length and a renewal offered by the board. Without a renewal the contract ends and you are free for other offers; sacked, you get a payoff. Leaving mid-contract costs your new club a compensation." },
      { pt: "Ao trocar de clube, o seu antigo clube contrata um técnico novo, como qualquer clube da liga, e você recebe as notícias de demissões e contratações de técnicos da sua liga.", en: "When you change club, your old club hires a new manager like any other club, and you get the news of manager sackings and hirings in your league." },
    ],
  },
  {
    version: "3.9.5",
    date: "2026-10-05",
    items: [
      { pt: "A bola de futebol dos gols ganhou um contorno branco e não se mistura mais com o fundo escuro.", en: "The goal football now has a white rim and no longer blends into the dark background." },
    ],
  },
  {
    version: "3.9.4",
    date: "2026-10-05",
    items: [
      { pt: "Os gols agora aparecem com uma bola de futebol de verdade no resultado e na partida, no lugar do ícone laranja.", en: "Goals now show a real football in the result and the match, instead of the orange icon." },
    ],
  },
  {
    version: "3.9.3",
    date: "2026-10-05",
    items: [
      { pt: "O cartão amarelo agora é amarelo de verdade na partida, no resumo e no resultado.", en: "The yellow card is now a real yellow in the match, the summary and the result." },
    ],
    fixes: [
      { pt: "Ordenar pelo salário no elenco e no olheiro agora segue o valor, do mais caro ao mais barato e ao contrário.", en: "Sorting by salary in the squad and scout lists now follows the amount, highest to lowest and back." },
    ],
  },
  {
    version: "3.9.2",
    date: "2026-10-05",
    items: [
      { pt: "O elenco do seu clube agora vai até 36 jogadores, para você poder contratar logo no começo sem precisar vender antes.", en: "Your club's squad now holds up to 36 players, so you can sign players right from the start without selling first." },
    ],
  },
  {
    version: "3.9.1",
    date: "2026-10-05",
    items: [
      { pt: "Na Formação, arraste um jogador sobre outro para trocá-los, ou um reserva até o campo. Para substituir um titular, arraste-o e pare sobre a aba Reservas.", en: "On the Formation screen, drag a player onto another to swap them, or a substitute onto the pitch. To take a starter off, drag him and hold over the Bench tab." },
    ],
    fixes: [
      { pt: "As estrelas dos craques agora aparecem também na lista do elenco e nos destaques do Painel, iguais às da ficha do jogador.", en: "Star players now show their star in the squad list and the Dashboard highlights too, the same as on the player profile." },
      { pt: "Ordenar o elenco pela posição agrupa goleiros, defensores, meias e atacantes, e cada posição dentro deles.", en: "Sorting the squad by position now groups goalkeepers, defenders, midfielders and forwards, and each position within them." },
    ],
  },
  {
    version: "3.9",
    date: "2026-10-05",
    items: [
      { pt: "Instalações: nova aba em Finanças com o seu estádio visto de cima. Clique num setor para ampliá-lo (de 1 a 10 mil lugares), veja o custo, o prazo e a nova capacidade e peça a obra à diretoria.", en: "Facilities: a new tab in Finances with your stadium seen from above. Click a stand to expand it (1,000 to 10,000 seats), see the cost, the duration and the new capacity, and ask the board for the works." },
      { pt: "O público agora depende da procura: seguidores, divisão, humor da torcida e a fase da temporada. Um gráfico mostra o público de cada jogo em casa contra a capacidade e a demanda, e o conforto do estádio deixa o ingresso mais caro.", en: "The crowd now depends on demand: followers, division, the fans' mood and the stage of the season. A chart shows the crowd of every home game against the capacity and the demand, and stadium comfort raises the ticket price." },
      { pt: "Centro de treinamento e base em cinco níveis: o CT melhora a recuperação, reduz lesões no treino e acelera a evolução; a base traz safras melhores, maiores e com mais chance de promessa.", en: "Training ground and academy in five levels: the training ground improves recovery, cuts training injuries and speeds up development; the academy brings better, bigger intakes with more wonderkids." },
      { pt: "A diretoria decide cada obra pela confiança e pelo saldo, e quando está muito satisfeita paga parte do custo. As obras são pagas em parcelas mensais; o Painel mostra as obras em andamento e a prévia da partida mostra o público esperado.", en: "The board decides every project from its confidence and the balance, and pays part of the cost when it is very happy. Works are paid in monthly instalments; the Dashboard shows the works in progress and the match preview the expected crowd." },
    ],
  },
  {
    version: "3.8",
    date: "2026-10-05",
    items: [
      { pt: "Moral dos jogadores: cada jogador do seu elenco tem moral e um papel (craque, titular, rodízio, reserva ou promessa). Jogar menos do que espera, perder e ser posto à venda sem pedir derrubam a moral; vencer, marcar e jogar bem levantam.", en: "Player morale: every player in your squad has a morale and a role (key player, starter, rotation, backup or prospect). Playing less than he expects, losing and being listed without asking bring it down; winning, scoring and playing well lift it." },
      { pt: "A moral conta em campo, no desenvolvimento e no contrato: um jogador feliz rende um pouco mais e evolui mais rápido; um insatisfeito pede salário maior, e um revoltado pede para sair.", en: "Morale counts on the pitch, in development and in contracts: a happy player performs a little better and improves faster; an unhappy one asks for a higher wage, and a furious one asks to leave." },
      { pt: "Conversas: os jogadores pedem para conversar pela caixa de entrada (minutos, contrato, proposta de outro clube, chance no time). Prometa minutos, uma saída ou a renovação, elogie ou recuse. O jogo cobra as promessas.", en: "Talks: players ask to talk through your inbox (minutes, contract, another club's bid, a chance in the team). Promise minutes, a move or a renewal, praise or refuse. The game holds you to your promises." },
      { pt: "Coluna Moral e filtro de insatisfeitos no elenco, moral com a tendência da semana e papel editável na ficha do jogador, e os pedidos de conversa e promessas no cartão Atenção do painel.", en: "Morale column and an unhappy filter in the squad, morale with the weekly trend and an editable role on the player screen, and talk requests and promises in the dashboard's Attention card." },
    ],
  },
  {
    version: "3.7",
    date: "2026-10-05",
    items: [
      { pt: "Negociação: o clube vendedor pode fazer uma contraproposta. Você tem 3 rodadas por dia por jogador, e uma oferta muito baixa encerra a conversa por duas semanas.", en: "Negotiation: the selling club can make a counter-offer. You get 3 rounds a day per player, and a very low offer ends the talks for two weeks." },
      { pt: "Cláusula de venda futura: ofereça 10%, 20% ou 30% de uma venda futura para pagar menos agora, ou peça a cláusula quando vender. Ela é paga na próxima venda do jogador.", en: "Sell-on clause: offer 10%, 20% or 30% of a future sale to pay less now, or ask for one when you sell. It is paid on the player's next sale." },
      { pt: "Os jogadores que você coloca à venda não são mais vendidos sozinhos: os clubes mandam propostas para a caixa de entrada e você aceita, recusa ou contrapropõe.", en: "Players you list for sale are no longer sold on their own: clubs send proposals to your inbox and you accept, refuse or counter." },
      { pt: "Empréstimos: peça jogadores emprestados pagando parte do salário, ou coloque os seus para empréstimo. Eles voltam sozinhos no fim do prazo, e o elenco mostra quem está emprestado.", en: "Loans: borrow players paying part of their wage, or offer yours on loan. They come back on their own when the loan ends, and the squad shows who is on loan." },
    ],
  },
  {
    version: "3.6",
    date: "2026-10-04",
    items: [
      { pt: "História do clube: aba \"História\" no elenco de qualquer clube, com títulos, temporadas, artilheiros, jogadores com mais jogos e recordes desde o começo da carreira.", en: "Club history: a \"History\" tab in any club's squad screen, with titles, seasons, top scorers, most appearances and records since the career began." },
      { pt: "Recordes do clube: maior vitória e derrota, mais gols numa temporada, melhor posição, maior invencibilidade, contratação e venda recordes. A caixa de entrada avisa quando um recorde do seu clube cai.", en: "Club records: biggest win and defeat, most goals in a season, highest finish, longest unbeaten run, record signing and sale. Your inbox tells you when one of your club's records falls." },
    ],
  },
  {
    version: "3.5",
    date: "2026-10-04",
    items: [
      { pt: "Convites de clubes: com boa reputação (ranking, diretoria, títulos), outros clubes fazem propostas no fim da temporada e, para quem vai muito bem, no meio dela.", en: "Job offers: with a good reputation (ranking, board, titles), other clubs make you offers at the end of the season and, if you are doing very well, halfway through it." },
      { pt: "Aceite uma proposta e assuma o novo clube sem começar outro jogo: elenco, orçamento, equipe técnica e diretoria do clube novo.", en: "Accept an offer and take over the new club without starting a new game: its squad, budget, staff and board." },
      { pt: "Demitido não é mais o fim: você fica sem clube, continua avançando os dias e recebe propostas de clubes menores a cada duas semanas.", en: "Being sacked is no longer the end: you stay without a club, keep advancing the days and get offers from smaller clubs every two weeks." },
      { pt: "Sua reputação aparece no Painel, e o ranking de técnicos mostra os clubes por onde você passou.", en: "Your reputation shows on the dashboard, and the manager ranking lists the clubs you have managed." },
    ],
  },
  {
    version: "3.4.7",
    date: "2026-10-04",
    items: [
      { pt: "A barra superior mostra os nomes das abas de novo logo que o jogo abre (às vezes ficava só com os ícones).", en: "The top bar shows the tab names again as soon as the game opens (it sometimes stayed icons only)." },
    ],
    fixes: [
      { pt: "Nome do Vasco da Gama corrigido (novos jogos).", en: "Vasco da Gama's name fixed (new games)." },
    ],
  },
  {
    version: "3.4.6",
    date: "2026-10-04",
    items: [
      { pt: "Na partida ao vivo, os cartões dos dois lados ficam colados no campo, sem espaço vazio entre eles.", en: "In the live match, the side cards sit right next to the pitch, with no empty gap." },
    ],
  },
  {
    version: "3.4.5",
    date: "2026-10-04",
    items: [
      { pt: "Resumo da partida ao vivo com números e textos maiores, no mesmo tamanho da lista de jogadores.", en: "Live match Summary with bigger numbers and labels, the same size as the player list." },
    ],
  },
  {
    version: "3.4.4",
    date: "2026-10-04",
    items: [
      { pt: "Na partida ao vivo, o Resumo tem a mesma largura e o mesmo visual do cartão do time do outro lado.", en: "In the live match, the Summary has the same width and look as the team card on the other side." },
    ],
  },
  {
    version: "3.4.3",
    date: "2026-10-04",
    items: [
      { pt: "Na partida ao vivo, quem foi substituído ou se lesionou continua no fim da lista, com seus gols, assistências e cartões.", en: "In the live match, substituted and injured players stay at the end of the list, with their goals, assists and cards." },
    ],
  },
  {
    version: "3.4.2",
    date: "2026-10-04",
    items: [
      {
        pt: "O jogo carrega mais rápido: cada tela baixa bem menos coisa ao abrir.",
        en: "The game loads faster: every screen downloads far less when it opens.",
      },
    ],
    fixes: [
      {
        pt: "Todos os valores aparecem em euros, inclusive nas transferências e nas propostas por jogadores.",
        en: "Every amount is shown in euros, including transfers and player offers.",
      },
      {
        pt: "Saldo negativo escrito do jeito certo (−€1.2M) na barra inferior e nas finanças.",
        en: "Negative balances are written the right way (−€1.2M) in the bottom bar and in finances.",
      },
      {
        pt: "Na partida ao vivo, a escalação mostra gols, assistências e cartões de cada jogador, e as cores de times de uniforme escuro (como o preto do Botafogo) aparecem direito.",
        en: "In the live match, the lineup shows each player's goals, assists and cards, and teams with dark kits (like Botafogo's black) show their colour properly.",
      },
    ],
  },
  {
    version: "3.4.1",
    date: "2026-10-04",
    items: [
      {
        pt: "Resultados das outras ligas mais fiéis ao jogo de verdade: gols, cartões, escanteios e lesões em volume parecido com o das partidas que você assiste.",
        en: "Results in the other leagues are closer to the real matches: goals, cards, corners and injuries in volumes similar to the matches you watch.",
      },
    ],
  },
  {
    version: "3.4",
    date: "2026-10-03",
    items: [
      {
        pt: "Formações mais equilibradas: nenhuma vence as outras só pelo desenho, e o 4-3-3 deixou de ser a mais fraca.",
        en: "More evenly balanced formations: none beats the others on shape alone, and the 4-3-3 is no longer the weakest.",
      },
      {
        pt: "Os times se deslocam juntos para o lado da bola ao defender, e os atacantes de lado fecham na área quando o ataque chega.",
        en: "Teams shift together toward the ball when defending, and wide forwards close in on the box when the attack arrives.",
      },
      {
        pt: "A largura da equipe volta a valer no ataque: fechada aproxima os jogadores do meio, aberta espalha até as pontas.",
        en: "Team width counts in attack again: narrow brings players into the middle, wide spreads them to the flanks.",
      },
      {
        pt: "Os adversários usam mais formações (três zagueiros, dois atacantes) conforme o elenco que têm.",
        en: "Opponents use more formations (back three, two strikers) to suit the squad they have.",
      },
    ],
  },
  {
    version: "3.3.7",
    date: "2026-10-03",
    items: [
      { pt: "O card do próximo jogo mostra o estádio e a capacidade, o horário e o tempo previsto para a partida.", en: "The next match card shows the stadium and its capacity, the kick-off time and the weather forecast." },
    ],
    fixes: [
      { pt: "Os títulos das telas seguem o mesmo padrão, com a palavra principal em destaque azul.", en: "Screen titles follow the same style, with the key word highlighted in blue." },
      { pt: "Equipe técnica: nomes do mercado em negrito como no resto do jogo e o botão Demitir alinhado ao card.", en: "Staff: market names in bold like the rest of the game, and the Dismiss button lined up with the card." },
      { pt: "O card do próximo jogo fica centralizado, sem o espaço vazio acima dos últimos resultados.", en: "The next match card is centred, without the empty gap above the last results." },
    ],
  },
  {
    version: "3.3.6",
    date: "2026-10-03",
    items: [
      { pt: "Passar o mouse num país da lista destaca o país no mapa, e passar o mouse no mapa destaca o país na lista.", en: "Hovering a country in the list highlights it on the map, and hovering the map highlights the country in the list." },
    ],
    fixes: [
      { pt: "O card do novo jogo mantém o mesmo tamanho ao escolher o país.", en: "The new game card keeps the same size when you pick a country." },
    ],
  },
  {
    version: "3.3.5",
    date: "2026-10-03",
    items: [
      { pt: "Novo jogo cabe na tela: a lista de países, a de clubes e o perfil rolam por dentro, e o botão de começar fica sempre à vista.", en: "New game fits the screen: the country list, the club list and the profile scroll inside, and the start button is always in view." },
    ],
    fixes: [
      { pt: "O campo do nome do técnico não mostra mais as sugestões de preenchimento do navegador.", en: "The manager name field no longer shows the browser's autofill suggestions." },
    ],
  },
  {
    version: "3.3.4",
    date: "2026-10-03",
    items: [
      { pt: "Crédito do desenvolvedor (westlab.dev) na barra inferior.", en: "Developer credit (westlab.dev) in the bottom bar." },
    ],
    fixes: [
      { pt: "Barra inferior maior e mais legível: texto e ícones maiores, com mais espaço entre os itens.", en: "Bigger, more legible bottom bar: larger text and icons, with more space between items." },
    ],
  },
  {
    version: "3.3.3",
    date: "2026-10-03",
    items: [
      { pt: "Prévia e resultado da partida com texto maior.", en: "Match preview and result with larger text." },
    ],
    fixes: [
      { pt: "Barra superior reorganizada: abas no centro e os controles do dia (data, treino ou folga, avançar até o jogo, Continuar) separados à direita.", en: "Top bar reorganised: tabs in the centre and the day controls (date, training or rest, skip to the match, Continue) set apart on the right." },
      { pt: "O aviso de versão nova agora fica na barra de baixo, ao lado da versão.", en: "The new version notice now sits in the bottom bar, next to the version." },
    ],
  },
  {
    version: "3.3.2",
    date: "2026-10-03",
    items: [
      { pt: "Partida ao vivo: bolinhas maiores em telas grandes e contorno claro para uniformes da cor do gramado.", en: "Live match: bigger dots on large screens and a light outline for kits the colour of the grass." },
    ],
    fixes: [
      { pt: "Atualizar a página durante a partida não reinicia mais o jogo.", en: "Refreshing the page during a match no longer restarts it." },
      { pt: "Removida a linha branca solta no canto do campo.", en: "Removed the stray white line in the corner of the pitch." },
    ],
  },
  {
    version: "3.3.1",
    date: "2026-10-03",
    items: [
      { pt: "Partida ao vivo: os jogadores aparecem com o rosto nas bolinhas, um pouco maiores.", en: "Live match: players show their faces inside slightly bigger dots." },
    ],
    fixes: [
      { pt: "Placar da partida sempre centralizado.", en: "Match scoreboard always centred." },
      { pt: "Menu superior e barra inferior alinhados com o conteúdo.", en: "Top menu and bottom bar aligned with the content." },
    ],
  },
  {
    version: "3.3",
    date: "2026-10-03",
    items: [
      {
        pt: "17 formações para escolher: chegam 4-4-1-1, 4-3-2-1, 3-4-2-1, 3-4-1-2, 5-4-1, 5-2-3 e o losango, e todas as formações antigas ficam liberadas na tática, na partida ao vivo e no laboratório.",
        en: "17 formations to choose from: 4-4-1-1, 4-3-2-1, 3-4-2-1, 3-4-1-2, 5-4-1, 5-2-3 and the diamond arrive, and every older formation is now available in tactics, the live match and the lab.",
      },
      {
        pt: "Os adversários variam a formação conforme o elenco que têm.",
        en: "Opponents vary their formation to suit the squad they have.",
      },
    ],
  },
  {
    version: "3.2",
    date: "2026-10-03",
    items: [
      {
        pt: "Diretoria e torcida de verdade: a confiança sobe e desce com resultados, posição na tabela, títulos, finanças e vendas de ídolos, com seta de tendência no painel.",
        en: "A real board and fans: confidence rises and falls with results, league position, titles, finances and idol sales, with a trend arrow on the dashboard.",
      },
      {
        pt: "Meta da temporada definida pela diretoria (título, vaga continental, metade de cima, meio da tabela ou fugir do rebaixamento); diretoria satisfeita paga bônus no fim da temporada.",
        en: "A season objective set by the board (title, continental place, top half, mid-table or avoiding relegation); a happy board pays a bonus at the end of the season.",
      },
      {
        pt: "Torcida animada enche o estádio: a bilheteria e o ganho de seguidores acompanham o humor da torcida.",
        en: "Happy fans fill the stadium: gate revenue and follower growth follow the fans' mood.",
      },
      {
        pt: "Novo jogo com a opção \"Pode ser demitido\": com ela ligada, a diretoria avisa, dá ultimato e pode demitir você.",
        en: "New game option \"Can be sacked\": when on, the board warns you, gives an ultimatum and can sack you.",
      },
    ],
  },
  {
    version: "3.1.4",
    date: "2026-10-03",
    items: [
      {
        pt: "Tela em peça única: as colunas laterais saíram e toda tela usa a largura inteira.",
        en: "One-piece screens: the side columns are gone and every screen uses the full width.",
      },
      {
        pt: "Clube e agenda da semana agora são cartões do painel; clique num dia de treino ou descanso para trocar.",
        en: "Club and week schedule are now dashboard cards; click a training or rest day to switch it.",
      },
    ],
  },
  {
    version: "3.1.3",
    date: "2026-10-03",
    items: [
      {
        pt: "Novo painel inicial: próximo jogo e últimos resultados, tabela da liga, alertas (lesões, suspensões, cansaço, contratos, base), destaques da temporada, mensagens recentes e finanças da semana.",
        en: "New home dashboard: next match and recent results, league table, alerts (injuries, bans, fatigue, contracts, academy), season highlights, recent messages and the week's finances.",
      },
      {
        pt: "Painel e Elenco agora são abas separadas no menu: a tabela completa do elenco fica no Elenco.",
        en: "Dashboard and Squad are now separate menu tabs: the full squad table lives in Squad.",
      },
    ],
  },
  {
    version: "3.1.2",
    date: "2026-10-03",
    items: [
      { pt: "Mapa-múndi maior no novo jogo.", en: "Bigger world map in the new game." },
      { pt: "Tela inicial e criação do técnico no mesmo padrão visual do jogo.", en: "Start screen and manager creation now match the game's visual style." },
    ],
    fixes: [
      { pt: "Largura das telas padronizada: todas usam o mesmo espaço.", en: "Screen widths standardised: every screen uses the same space." },
      { pt: "Botão de virar o card na partida voltou a funcionar, e o placar saiu de cima do nome do time.", en: "The flip button on the live match card works again, and the score no longer sits on the team name." },
      { pt: "Avisos da partida não cobrem mais o placar.", en: "Match notices no longer cover the scoreboard." },
    ],
  },
  {
    version: "3.1.1",
    date: "2026-10-03",
    items: [
      { pt: "Visual revisado em todas as telas: títulos, rótulos, números e botões de opção no mesmo padrão e mais legíveis.", en: "Visual pass on every screen: titles, labels, numbers and option buttons now share one style and are easier to read." },
      { pt: "Rostos dos jogadores também no resumo do dia, no desenvolvimento e nas bolinhas da formação.", en: "Player faces now also show in the day summary, development and on the formation pitch." },
      { pt: "Partida ao vivo: vire o card para ver o time adversário; escanteios e tiros livres no resumo.", en: "Live match: flip the card to see the opponent; corners and free kicks in the summary." },
    ],
    fixes: [
      { pt: "Notas dos jogadores apagadas na prévia da partida.", en: "Faded player ratings in the match preview." },
      { pt: "Escudos cortados no painel do clube.", en: "Cropped crests on the club dashboard." },
    ],
  },
  {
    version: "3.1",
    date: "2026-10-03",
    items: [
      { pt: "Novo jogo: escolha o país clicando no mapa-múndi.", en: "New game: pick your country by clicking on the world map." },
      { pt: "Os jogadores ganharam rosto, com a camisa do clube, na ficha e no painel.", en: "Players now have faces, wearing their club's shirt, on their profile and the dashboard." },
      { pt: "Nova aba \"Em breve\" nas novidades, com o que vem por aí.", en: "New \"Coming soon\" tab in What's new, showing what's on the way." },
    ],
  },
  {
    version: "3.0",
    date: "2026-10-03",
    items: [
      { pt: "Escanteios de verdade: os zagueiros sobem para a área, a defesa marca homem a homem e o cobrador escolhe primeiro pau, marca do pênalti, segundo pau ou a cobrança curta.", en: "Proper corners: centre-backs go up, the defence marks man to man and the taker picks the near post, the penalty spot, the far post or a short one." },
      { pt: "Faltas perto da área viram chute direto por cima da barreira; mais longe ou de lado, cruzamento na área.", en: "Free kicks near the box are shot directly over the wall; further out or from wide, they are crossed into the box." },
      { pt: "Escolha os cobradores de escanteio, falta e pênalti na tela de táticas (ou deixe no automático).", en: "Pick your corner, free-kick and penalty takers on the tactics screen (or leave them on automatic)." },
      { pt: "Laterais agora vão só para quem está perto.", en: "Throw-ins now only reach nearby team-mates." },
      { pt: "Novas estatísticas de partida: escanteios, faltas diretas e gols de bola parada.", en: "New match stats: corners, direct free kicks and set-piece goals." },
    ],
  },
  {
    version: "2.9",
    date: "2026-10-03",
    items: [
      { pt: "Treino de estilos de jogo: o time ganha familiaridade com cada estilo e joga melhor o que treina.", en: "Playing-style training: your team builds familiarity with each style and plays the one it trains better." },
      { pt: "Foco de estilo no treino: escolha o estilo a treinar (ou deixe no automático, que treina o estilo da tática); bola longa e linha alta também podem ser treinadas.", en: "Style focus in training: pick the style to drill (or leave it on auto, which drills your tactics style); long balls and the high line can be trained too." },
      { pt: "Barras de familiaridade na tela de táticas; um bom auxiliar técnico acelera o treino.", en: "Familiarity bars on the tactics screen; a good assistant speeds up training." },
      { pt: "A pressão alta cansa um pouco mais o time.", en: "A high press tires your team a little more." },
    ],
  },
  {
    version: "2.8",
    date: "2026-10-02",
    items: [
      { pt: "Jogo aéreo: cruzamentos na área, disputas pelo alto e gols de cabeça.", en: "Aerial play: crosses into the box, aerial duels and headed goals." },
      { pt: "Lançamentos longos por cima da defesa, mais frequentes no jogo direto.", en: "Long balls over the defence, more frequent with direct play." },
      { pt: "Goleiros saem para agarrar ou socar as bolas altas perto do gol.", en: "Keepers come out to catch or punch high balls near goal." },
      { pt: "O cabeceio agora conta: quem cabeceia bem ganha mais bolas pelo alto e marca mais de cabeça.", en: "Heading now matters: good headers win more balls in the air and score more headers." },
      { pt: "Novas estatísticas de partida: cruzamentos, disputas aéreas, gols de cabeça e lançamentos.", en: "New match stats: crosses, aerial duels, headed goals and long balls." },
    ],
  },
  {
    version: "2.7",
    date: "2026-10-02",
    items: [
      { pt: "Faltas, cartões amarelos e vermelhos, tiros livres e pênaltis durante as partidas.", en: "Fouls, yellow and red cards, free kicks and penalties during matches." },
      { pt: "Suspensões: vermelho tira o jogador do próximo jogo, e a cada 5 amarelos ele cumpre um jogo. Você recebe um aviso na caixa de entrada.", en: "Suspensions: a red card rules the player out of the next match, and every 5 yellow cards cost one match. You get a note in your inbox." },
      { pt: "Jogadores suspensos aparecem marcados no elenco e na formação e não podem ser escalados.", en: "Suspended players are marked in the squad and formation screens and can't be picked." },
      { pt: "Partida ao vivo: avisos de impedimento, falta perigosa, cartão e pênalti, e o novo painel \"Resumo\" com as estatísticas dos dois times e os lances com o minuto.", en: "Live match: notices for offside, dangerous fouls, cards and penalties, and the new \"Summary\" panel with both teams' stats and the key moments with the minute." },
      { pt: "Cartões, faltas e impedimentos também na tela de resultado.", en: "Cards, fouls and offsides on the result screen too." },
      { pt: "Estatísticas: ranking geral com todas as ligas e seletor agrupado por continente e país.", en: "Stats: an all-leagues ranking and a selector grouped by continent and country." },
      { pt: "Testers podem enviar um report durante a partida.", en: "Testers can send a report during a match." },
      { pt: "Formação: reservas ordenados por linha, posição e nota.", en: "Formation: substitutes sorted by line, position and rating." },
    ],
  },
  {
    version: "2.6",
    date: "2026-10-02",
    items: [
      { pt: "Ranking de técnicos: títulos de liga, copa, continentais e acessos valem pontos, pesados pela força do país.", en: "Manager ranking: league, cup and continental titles and promotions earn points, weighted by the country's strength." },
      { pt: "Nova aba \"Técnicos\" em Estatísticas, com o mundo inteiro ou só o seu país, e os títulos de cada técnico.", en: "New \"Managers\" tab in Stats, for the whole world or just your country, with each manager's titles." },
      { pt: "Sua posição no ranking aparece no painel do clube.", en: "Your ranking position shows on the club dashboard." },
    ],
  },
  {
    version: "2.5",
    date: "2026-10-02",
    items: [
      { pt: "Ficha do jogador com a carreira: temporada a temporada, clube, jogos, gols, assistências, nota e títulos.", en: "Player profile shows the career: season by season, club, games, goals, assists, rating and titles." },
      { pt: "Quem troca de clube no meio da temporada guarda a passagem pelo clube anterior.", en: "Players who move mid-season keep their spell at the previous club." },
      { pt: "Nova aba \"Aposentados\" em Estatísticas, com a carreira de cada jogador que pendurou as chuteiras.", en: "New \"Retired\" tab in Stats, with the career of every player who hung up his boots." },
    ],
  },
  {
    version: "2.4.1",
    date: "2026-10-01",
    items: [
      { pt: "Correções na partida ao vivo.", en: "Live match fixes." },
    ],
    fixes: [
      { pt: "A partida não trava mais com a bola parada sozinha no campo.", en: "Matches no longer freeze with the ball sitting alone on the pitch." },
      { pt: "Jogadores não conduzem mais colados na linha lateral nem pela linha de fundo ao lado da trave.", en: "Players no longer carry hugging the touchline or along the goal line next to the post." },
      { pt: "A mensagem \"Carregando o resultado da partida\" aparece no fim do jogo.", en: "The \"Loading match result\" message shows at full time." },
    ],
  },
  {
    version: "2.4",
    date: "2026-10-01",
    items: [
      { pt: "Jogadores de 34 anos ou mais podem se aposentar no fim da temporada, em todos os clubes e também entre os sem clube. Quem passa dos 40 sempre pendura as chuteiras.", en: "Players aged 34 or older can retire at the end of the season, at every club and among free agents too. Anyone past 40 always hangs up the boots." },
      { pt: "Quando alguém do seu elenco se aposenta, você recebe uma mensagem com os jogos e gols da última temporada.", en: "When someone from your squad retires, you get a message with last season's games and goals." },
      { pt: "Se uma lenda do seu clube se aposentar (entre os 50 melhores do mundo), você pode aceitar que ela renasça na base, aos 17 anos, com o mesmo estilo de jogo.", en: "If a legend of your club retires (among the world's 50 best), you can let them be reborn in the academy at 17, with the same style of play." },
      { pt: "O craque renascido evolui mais rápido até os 23 anos e ganha uma estrela própria no elenco e na base.", en: "The reborn star develops faster until 23 and gets a star of their own in the squad and academy." },
    ],
  },
  {
    version: "2.3",
    date: "2026-10-01",
    items: [
      { pt: "Nova aba Base no elenco: todo fim de temporada chegam de 3 a 5 jovens de 16 e 17 anos, e você escolhe quem promover ao time principal ou dispensar.", en: "New Academy tab on the squad screen: every season end brings 3 to 5 youngsters aged 16 and 17, and you choose who to promote to the first team or release." },
      { pt: "A lista mostra a posição, a idade, o nível atual e uma faixa de potencial. Quem chega aos 19 anos sem ser promovido deixa a base.", en: "The list shows position, age, current level and a potential range. Anyone who turns 19 without a promotion leaves the academy." },
      { pt: "Um bom auxiliar técnico melhora o nível dos jovens que chegam, e uma promessa rara aparece de vez em quando.", en: "A good assistant coach raises the level of incoming youngsters, and a rare prospect shows up now and then." },
      { pt: "Os clubes rivais também renovam seus elencos com a própria base.", en: "Rival clubs also refresh their squads with their own academy players." },
    ],
    fixes: [
      { pt: "Notas altas demais para atacantes em jogos de ligas que você não acompanha.", en: "Too many very high ratings for forwards in leagues you do not follow." },
    ],
  },
  {
    version: "2.2",
    date: "2026-10-01",
    items: [
      { pt: "Nova tela Equipe técnica: auxiliar técnico, preparador físico e olheiro-chefe, cada um com nota de 1 a 10.", en: "New Technical staff screen: assistant coach, fitness coach and chief scout, each rated 1 to 10." },
      { pt: "O auxiliar técnico acelera (ou atrasa) a evolução dos jogadores.", en: "The assistant coach speeds up (or slows down) player development." },
      { pt: "O preparador físico melhora a recuperação do elenco e reduz o risco de lesão.", en: "The fitness coach improves squad recovery and lowers injury risk." },
      { pt: "O olheiro-chefe define quão exatos são os atributos que você vê de jogadores de outros clubes: com um olheiro fraco, o overall aparece como uma faixa.", en: "The chief scout sets how accurate the attributes of other clubs' players look: with a weak scout, the overall shows as a range." },
      { pt: "Todo começo de semana há cinco candidatos por função no mercado de profissionais. Os salários da equipe entram no extrato.", en: "Every week there are five candidates per role on the staff market. Staff wages appear in the ledger." },
    ],
  },
  {
    version: "2.1.1",
    date: "2026-10-01",
    items: [
      { pt: "O estilo Posse volta a criar chances de gol como os outros estilos.", en: "The Possession style creates chances again, like the other styles." },
      { pt: "Jogadores não correm mais pela linha de fundo em direção ao gol: preferem driblar para dentro ou passar.", en: "Players no longer run along the goal line toward goal: they cut inside or pass instead." },
      { pt: "Jogadores maiores e mais fáceis de ver durante a partida.", en: "Bigger, easier-to-see players during matches." },
      { pt: "Os painéis da partida mostram o nome dos clubes, e o placar fica legível mesmo com uniformes escuros.", en: "Match panels show the club names, and the score is readable even with dark kits." },
      { pt: "Ao fim do jogo, a tela de espera agora diz que está carregando o resultado da partida.", en: "After the final whistle, the waiting screen now says it is loading the match result." },
    ],
  },
  {
    version: "2.1",
    date: "2026-10-01",
    items: [
      { pt: "Arraste jogadores na tela de formação para trocá-los, entre o campo e o banco.", en: "Drag players on the formation screen to swap them, between the pitch and the bench." },
      { pt: "Formação livre: edite o desenho do time arrastando as posições numa grade de zonas.", en: "Free formation: edit your team's shape by dragging positions on a zone grid." },
      { pt: "As quatro instruções (pressão, linha, largura e saída de bola) agora podem ser ajustadas uma a uma.", en: "The four instructions (pressing, line, width and build-up) can now be adjusted one by one." },
    ],
  },
  {
    version: "2.0",
    date: "2026-10-01",
    items: [
      {
        pt: "Posições detalhadas: cada jogador tem uma posição natural (zagueiro, lateral, volante, ponta...), mostrada no elenco com cor própria.",
        en: "Detailed positions: every player now has a natural position (centre-back, full-back, defensive midfielder, winger...), shown in the squad with its own colour.",
      },
      {
        pt: "Na ficha do jogador, um campinho mostra onde ele joga bem, onde se adapta e onde precisa treinar.",
        en: "On the player page, a small pitch shows where he plays well, where he adapts and where he needs training.",
      },
      {
        pt: "Jogar fora da posição agora custa rendimento, e a tela de formação avisa quando um titular está mal encaixado.",
        en: "Playing out of position now costs performance, and the formation screen warns when a starter is a poor fit.",
      },
    ],
  },
  {
    version: "1.9.1",
    date: "2026-10-01",
    items: [
      { pt: "Novo jogo começa pela criação do técnico", en: "New game starts with creating your manager" },
    ],
    fixes: [
      { pt: "Fontes e visual uniformes em todas as telas", en: "Uniform fonts and look on every screen" },
      { pt: "Escudos e bandeiras maiores na escolha do clube", en: "Bigger crests and flags when choosing a club" },
    ],
  },
  {
    version: "1.9",
    date: "2026-10-01",
    items: [
      { pt: "Novo visual dentro do jogo", en: "New in-game look" },
      { pt: "Novo jogo em uma tela", en: "New game on a single screen" },
    ],
    fixes: [
      { pt: "Aviso de tela pequena só abaixo de 1024×600", en: "Small-screen notice only below 1024×600" },
    ],
  },
  {
    version: "1.8",
    date: "2026-10-01",
    items: [
      {
        pt: "Nova tela Stats: artilheiros, assistências, melhor nota e mais jogos de qualquer liga, copa ou competição continental, e os números do seu elenco.",
        en: "New Stats screen: top scorers, assists, best rating and most appearances for any league, cup or continental competition, plus your own squad's numbers.",
      },
      {
        pt: "Estrelas coloridas ao lado do nome: dourada para o top 25 do mundo, azul para quem está em grande fase e verde para os prodígios.",
        en: "Coloured stars next to names: gold for the world's top 25, blue for players in great form and green for prodigies.",
      },
    ],
    fixes: [
      {
        pt: "O extrato do clube e a mensagem de prêmio da liga agora aparecem no idioma escolhido.",
        en: "The club ledger and the league prize message now show in the chosen language.",
      },
    ],
  },
  {
    version: "1.7",
    date: "2026-09-30",
    items: [
      {
        pt: "Contratos: cada jogador tem salário fixo e data de fim, e você pode renovar na ficha do jogador",
        en: "Contracts: every player has a fixed wage and an end date, and you can renew from the player page",
      },
      {
        pt: "Jogadores livres: quem fica sem contrato aparece nos Olheiros e pode ser contratado sem taxa",
        en: "Free agents: players without a contract show up in Scout and can be signed with no fee",
      },
      {
        pt: "Ao comprar um jogador você negocia salário e anos de contrato",
        en: "When buying a player you now negotiate his wage and contract length",
      },
      {
        pt: "Os clubes da IA mantêm elencos completos de uma temporada para a outra",
        en: "AI clubs keep full squads from one season to the next",
      },
    ],
  },
  {
    version: "1.6",
    date: "2026-09-30",
    items: [
      {
        pt: "Rotação: a prévia da partida sugere poupar titulares cansados, e você aplica ou ignora",
        en: "Rotation: the match preview suggests resting tired starters, and you can apply or ignore it",
      },
      {
        pt: "Novo assistente nas táticas: escala o time por fôlego automaticamente",
        en: "New assistant in tactics: picks your lineup by fitness automatically",
      },
    ],
  },
  {
    version: "1.5.2",
    date: "2026-09-30",
    items: [
      {
        pt: "Novo visual da página inicial, do login e da tela inicial",
        en: "New look for the landing page, login and start screen",
      },
    ],
  },
  {
    version: "1.5.1",
    date: "2026-09-28",
    items: [
      {
        pt: "Escudos corrigidos (Figueirense, Athletic Club, entre outros)",
        en: "Fixed several club crests (Figueirense, Athletic Club, and others)",
      },
      {
        pt: "Excluir um jogo salvo agora pede confirmação",
        en: "Deleting a saved game now asks for confirmation",
      },
    ],
  },
  {
    version: "1.5",
    date: "2026-09-28",
    items: [
      {
        pt: "Lesões: jogadores podem se machucar em partidas e em treinos pesados, ficando fora por dias, semanas ou meses",
        en: "Injuries: players can get hurt in matches and heavy training, and sit out for days, weeks or months",
      },
      {
        pt: "Um jogador lesionado não entra em campo, e a prévia da partida avisa quando isso acontece na sua escalação",
        en: "An injured player can't be selected, and the match preview warns when this happens in your lineup",
      },
    ],
    fixes: [
      {
        pt: "Nível dos jogadores de ligas menores corrigido",
        en: "Fixed player levels in smaller leagues",
      },
      {
        pt: "Jovens promissores deixaram de nascer, por engano, como o melhor jogador do elenco",
        en: "Fixed promising youngsters mistakenly starting out as the best player in the squad",
      },
    ],
  },
  {
    version: "1.4.1",
    date: "2026-09-28",
    items: [
      {
        pt: "Report: anexe uma imagem (arquivo ou Ctrl+V)",
        en: "Report: attach an image (file or Ctrl+V)",
      },
    ],
    fixes: [
      {
        pt: "Etiquetas técnicas (run, mark, press…) escondidas na lista de jogadores da partida",
        en: "Technical labels (run, mark, press…) hidden in the match player list",
      },
      {
        pt: "Opção 'Ajuste' removida do report (igual a 'Melhoria')",
        en: "'Tweak' option removed from the report (same as 'Improvement')",
      },
    ],
  },
  {
    version: "1.4",
    date: "2026-09-28",
    items: [
      {
        pt: "Fôlego e carga: jogadores se cansam com jogos seguidos e recuperam nos dias de folga",
        en: "Stamina and load: players tire with back-to-back matches and recover on rest days",
      },
      {
        pt: "A IA poupa titulares cansados",
        en: "The AI rests tired starters",
      },
      {
        pt: "Aviso na prévia quando um titular está cansado",
        en: "Match preview warns when a starter is tired",
      },
    ],
    fixes: [
      {
        pt: "Placar invisível para times de camisa preta no resultado",
        en: "Score invisible for black-kit teams on the result screen",
      },
      {
        pt: "Telas de intervalo e fim de jogo em 4× demoravam demais (agora com barra de progresso)",
        en: "Half-time and full-time screens lingered at 4× (now with a progress bar)",
      },
    ],
  },
  {
    version: "1.3",
    date: "2026-09-27",
    items: [
      { pt: "Salários realistas", en: "Realistic wages" },
      {
        pt: "Extrato do clube com todas as entradas e saídas",
        en: "Club statement with every income and expense",
      },
      {
        pt: "Prêmios por posição na liga e por fase na copa e nas continentais",
        en: "Prize money for league position and for each cup and continental round",
      },
      {
        pt: "Bilheteria também em jogos de copa e continentais",
        en: "Gate revenue in cup and continental matches too",
      },
    ],
    fixes: [
      {
        pt: "Laterais e alas direitos e esquerdos invertidos na tela de táticas",
        en: "Left and right full-backs/wing-backs swapped on the tactics screen",
      },
    ],
  },
  {
    version: "1.2",
    date: "2026-09-27",
    items: [
      {
        pt: "Champions League, Europa League, Libertadores e Sul-Americana",
        en: "Champions League, Europa League, Copa Libertadores and Copa Sudamericana",
      },
      {
        pt: "Mata-mata em ida e volta com placar agregado",
        en: "Two-legged knockout ties with aggregate score",
      },
      {
        pt: "Resultados das outras ligas mais realistas",
        en: "More realistic results in the other leagues",
      },
    ],
  },
  {
    version: "1.1",
    date: "2026-09-26",
    items: [
      {
        pt: "Copa nacional em todos os países, com prorrogação e pênaltis",
        en: "A national cup in every country, with extra time and penalties",
      },
      {
        pt: "Aba Copa na tela de ligas",
        en: "Cup tab on the leagues screen",
      },
    ],
  },
  {
    version: "1.0",
    date: "2026-09-25",
    items: [
      {
        pt: "Mundo aberto: 60 países, 83 ligas e elencos 2026/27",
        en: "Open world: 60 countries, 83 leagues and 2026/27 squads",
      },
      { pt: "Acesso e rebaixamento", en: "Promotion and relegation" },
      {
        pt: "Mercado de transferências dos clubes da IA",
        en: "AI clubs' transfer market",
      },
      { pt: "Finanças do clube", en: "Club finances" },
    ],
  },
];

const [latest] = changelog;
if (!latest) {
  throw new Error("changelog: must contain at least one entry");
}

export const CURRENT_VERSION = latest.version;

/**
 * "Em breve" / "Coming soon": what the next stages bring, in player-facing words. Replaced at every
 * roadmap stage (items move to a changelog entry once shipped) — see .claude/rules/changelog.md.
 */
export const upcoming: ChangelogText[] = [
  { pt: "Estilo de jogo próprio para os clubes de cada país (a Bundesliga mais pressão e jogo direto)", en: "A playing style of their own for each country's clubs (the Bundesliga pressing more and playing more direct)" },
  { pt: "Mais movimentos dos jogadores na partida", en: "More player moves in the match" },
  { pt: "Mais jogos no salão de jogos do técnico", en: "More games in the manager's games hall" },
  { pt: "Correções e ajustes pedidos pelos testers", en: "Fixes and tweaks asked for by testers" },
];
