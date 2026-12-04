# Ficha do jogador em uma tela

Pedido do usuário, inspirado na ficha do FM27. Mock aprovado em 2026-12-04 (`Desktop/fm-ficha/ficha-visao-geral.png`, opção B). Só tela: nada muda no motor, no quickSim, em `/test` nem em `/lab`.

## Objetivo

A ficha de hoje (`PlayerScreen` + `PlayerCard layout="wide"`) é uma coluna longa: quadros grandes, barras de atributo iguais, campinho grande, sem estrelas por função. A nova ficha cabe numa tela (1440 × 800) na aba Visão geral, e o resto vai para abas.

## Topo (faixa única)

- Rosto 80px, nome com os selos de sempre (estrela, lenda, criado, renascido, emprestado, em adaptação, personalidade), escudo e nome do clube (link), bandeira e nacionalidade (duas com a segunda nacionalidade), posição natural, pé, idade com a data de nascimento, altura; lesão e suspensão numa linha abaixo.
- À direita, em linha: valor, salário por mês, fim do contrato, fôlego (com o indicador de carga), cada um com rótulo de 13px e número `font-display`; os `title` de dica de hoje continuam. Depois o anel de OVR (com a faixa do olheiro).
- O cartão de empréstimo (`LoanedInCard`) fica acima da faixa, só para jogador emprestado ao clube.

## Abas (`SegmentedTabs`, `?tab=` na URL; padrão `overview`)

| Aba | Conteúdo |
|---|---|
| Visão geral (`overview`) | Atributos, temporada, funções, campinho; o bloco do olheiro (`PlayerKnowledgePanel`) quando o jogador é de outro clube |
| Contrato e moral (`contract`) | Renovar, rescindir, listas de venda e empréstimo (`ListToggles`), oferta, moral e conversa (`PlayerMoralePanel`), papel no elenco, `ForeignCheckLine`, `StarLimitLine` |
| Desenvolvimento (`development`) | Personalidade, trabalho de mentalidade (`MentoringPanel`), prestígio (`StandingPanel`), jogos da base (`YouthSeasonLine`) |
| Histórico (`history`) | Carreira (`CareerTable`), seleção (`NationalCareerLine`), prêmios (`PlayerAwards`) |

Um `?action=renew` ou `?action=talk` abre a aba Contrato e moral. Valor desconhecido de `tab` = Visão geral.

## Visão geral

**Atributos em três colunas** (Técnico, Mental, Físico), uma linha de 34px por atributo: nome em `text-sm`, número 0–100 (`attrDisplay`) em `font-display` com a cor de `attributeTextClass` (bandas vermelho, amarelo, verde que já existem). Sem barra.
- Técnico: finalização, drible, passe, desarme, cabeceio. Mental: visão, pressão, decisão, calma, ousadia, antecipação (as quatro mentais só com `SHOW_MENTAL`, ligado). Físico: velocidade, aceleração, força, fôlego, salto.
- Goleiro: a coluna Técnico vira Goleiro (reflexo, salto, passe); salto sai do Físico.
- Destaque: os atributos com peso ≥ 0,8 × o maior peso no `attrWeights` da posição natural (`preferredRole`) ganham fundo `bg-primary/12` e nome em negrito. Legenda numa linha embaixo: "Os que mais pesam na posição dele (<posição>)".
- Olheiro: atributo em faixa mostra "48–61", oculto mostra "?" (`statNoise`, `hiddenAttrs`, como o `StatBar` de hoje); faixa e "?" nunca destacam cor.

**Temporada** (embaixo dos atributos, dentro do mesmo cartão): jogos, gols, assistências, nota média e as últimas 5 notas (`seasonLog`: `appearances`, `goals`, `assists`, `avgRating`, `recentRatings`), cada nota com `ratingTextClass10`. Sem jogos: "Ainda não jogou nesta temporada".

**Funções** (coluna da direita, 420px): as posições em que ele é natural ou adequado (`positionAptitudes`), natural primeiro, depois por estrelas, até 6; nome da posição por extenso, a aptidão em texto e 0,5 a 5 estrelas. Linha embaixo: "Comparado aos seus titulares". Sem clube (técnico desempregado): a lista sem estrelas.

**Campinho** (`PositionPitch`) embaixo das funções, menor (altura ~190px).

## Estrelas por função (puro, com teste)

`src/Domain/positions/roleStars.ts`:

```
roleStars(player, squadPlayers, role):
  v   = slotValue(player, role)
  ref = max(slotValue(p, role)) entre squadPlayers sem o próprio jogador (elenco profissional do clube do técnico)
  estrelas = clamp(round2((3 + (v − ref) / STAR_STEP)), 0.5, 5)      STAR_STEP = 0,4; round2 = meia estrela
```

- Igual ao melhor do elenco na posição = 3 estrelas; para um jogador do próprio clube a comparação é com os outros, então mostra se ele seria o titular.
- Sem ninguém no elenco que sirva (ref inexistente): 5 estrelas se natural, senão pela regra contra 0.
- Olheiro incerto (`statNoise ≥ 0,5`): calcula com os atributos vistos − ruído e + ruído e mostra a faixa ("★★–★★★★"); atributos ocultos contam pelo meio da escala.
- Constantes em `ROLE_STARS` no mesmo arquivo. Calculado no cliente com o elenco de `useGameSave()`.

## Arquivos

- `src/Domain/positions/roleStars.ts` (+ teste).
- `src/GameInterface/Player/` (novo): `PlayerHeader.tsx`, `PlayerAttributes.tsx`, `PlayerRoles.tsx`, `PlayerSeason.tsx`; `PlayerScreen.tsx` monta as abas.
- `PlayerCard` mantém o modo `narrow` (Painel); o modo `wide` sai quando ninguém mais o usa.
- i18n `playerScreen.tabs.*`, `playerScreen.roles.*`, `playerScreen.season.*`, `playerScreen.keyAttrs` (en, pt-BR).

## Testes

- `roleStars.test.ts`: igual ao titular = 3; +0,4 = 4; limites 0,5 e 5; jogador do próprio clube não se compara consigo; faixa com ruído.
- `bun run ui:audit` sem violações; render real no dev (ficha de um jogador próprio, de outro clube com olheiro incerto e de um goleiro) antes de publicar.

## Limitações

- As estrelas comparam só com o elenco atual; não sabem de lesões nem da formação.
- A divisão Técnico / Mental / Físico é nossa (pressão e visão no Mental).
