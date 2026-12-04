# Spurgeon v4 — "Uma noite, cinco púlpitos"
Conceito e design escritos pelo Spurgeon. A implementação deve segui-lo FIELMENTE, sem redesenhar.

## Princípio
Clareza acima de tudo. Cada tela responde a UMA pergunta. Pouca informação por tela; o resto aparece só quando o leitor pede. Nada aparece duas vezes. Avisos metodológicos ficam num lugar só ("Como ler").

## Stack (decidida)
React 18 + Vite + TypeScript, `framer-motion` para animações, CSS próprio (um arquivo `styles.css` com variáveis CSS; sem Tailwind, sem biblioteca de UI), `vite-plugin-singlefile` para gerar UM `index.html` com tudo embutido. Fontes do sistema (sem download). Roteamento por hash (`#/`, `#/sermao/<id>/<aba>`), para abrir direto do disco. Build final em `dist-final/index.html` (não usar `dist` como destino final). Nenhuma requisição externa.

## Fonte de conteúdo (não inventar nada)
- `material/conteudo/sermoes-curado.json`: fonte PRINCIPAL e já curada (síntese de 3 linhas, resumo curto e partes, pastores, IAs × pastores, notas por critério de Spurgeon `sp` e Claude `cl` na ordem dos 16 critérios; `null` = não gravado). Usar os textos como estão.
- Justificativas por critério e vereditos: Spurgeon em `material/conteudo/spurgeon/dados.json` (avaliacoes.spurgeon.blocos.*.criterios[].justificativa e veredito); Claude nos `material/conteudo/claude/*.md` (extrair fielmente nota e justificativa de cada critério e o veredito; os 5 arquivos têm formatos diferentes). Conferir no build que as notas extraídas batem com `sp`/`cl` do JSON curado; se não baterem, o build falha.
- Ordem dos 16 critérios: Introdução (Gancho/ilustração, Necessidade ou questão, Direção do sermão, Ponte para o texto); Sentença de transição (Fidelidade ao texto, Clareza e concisão, Palavra-chave, Formulação memorável); Exposição (Estrutura e progressão, Exegese, Contexto, Reflexão teológica); Conclusão (D.C. (Da Capo), Cristo e evangelho, Aplicação ética concreta, Alcance a quem não crê).
- Nenhum texto de conteúdo novo além dos rótulos de interface listados aqui.

## Regras
Pastores nunca têm nota, porcentagem, estrela ou posição. Ramon (Tg 5.13–18): Introdução e D.C. = "não gravado" (nunca 0), total sobre 55. Nomes: Leandro, Marcos, Matheus, Ramon, Widdemberg. Nenhum "meu sermão"; ninguém é o dono. Não mostrar comentários informais do tipo "ia te dar 10".

## Identidade visual
- Fundo papel claro (#FAF8F4), texto tinta (#1D1B18), cinzas quentes para secundário. Modo escuro automático por `prefers-color-scheme` (fundo #141311, texto #EEEAE3).
- Duas vozes, sempre com cor E forma (acessível): Spurgeon = azul-tinta #2F5D8A, marcador círculo ●; Claude = terracota #B5603A, marcador losango ◆. Pastores = sem cor de dado, texto com fio vertical cinza à esquerda (estilo citação), nunca número.
- Tipografia: títulos em serifa do sistema (`"Iowan Old Style", "Palatino Linotype", Georgia, serif`), corpo em sans do sistema (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`), números com `font-variant-numeric: tabular-nums`.
- Muito espaço em branco. Largura de leitura máx. 720 px, centralizada. Cantos 14 px, bordas 1 px suaves, sem sombras pesadas, sem gradientes, sem emojis.

## Estrutura (3 telas + 1 camada)

### Tela 1 — "A noite" (rota `#/`)
Pergunta: como foi a noite?
- Topo: rótulo pequeno "Formação ministerial · 3/12/2026"; título "Uma noite, cinco púlpitos"; subtítulo "Tiago 4.13–5.20 · avaliação de Spurgeon e Claude e o retorno dos pastores".
- **Ranking** (o centro da tela): 5 linhas, ordenadas pela média das duas porcentagens (uma casa decimal, vírgula): 1 Marcos 86,3% · 2 Widdemberg 76,3% · 3 Matheus 75,6% · 4 Leandro 72,5% · 5 Ramon 68,2% (calcular dos dados; S4 sobre 55). Cada linha: posição grande em serifa, nome, texto bíblico em cinza, uma trilha horizontal 0–100% com a barra da média (cinza-tinta) e, sobre a trilha, os dois marcadores ● Spurgeon e ◆ Claude na posição de cada porcentagem; à direita a média. Ramon tem um pequeno selo "sobre 55".
- Toque/hover numa linha: ela se destaca e mostra, numa linha extra, "Spurgeon 68/80 (85%) · Claude 70/80 (88%)". Clique abre o sermão.
- Abaixo do ranking, uma única linha discreta: "Como ler" (abre a camada) e "Começar pelo 1º texto" (abre Leandro, ordem bíblica).
- Nada mais nesta tela.

### Tela 2 — "Um sermão" (rota `#/sermao/<id>/<aba>`)
Pergunta: como foi ESTE sermão?
- Barra de navegação fixa no topo (compacta): "← A noite" à esquerda; no centro, 5 pontos/pílulas com os nomes na ordem bíblica (Leandro, Marcos, Matheus, Ramon, Widdemberg), o atual preenchido; setas ‹ › nas laterais. Teclado: ←/→ troca de sermão, 1–5 troca de aba, Esc volta à noite. No celular, swipe horizontal troca de sermão.
- Cabeçalho do sermão: texto bíblico em versalete pequeno; nome do pregador grande em serifa; título em itálico (com "(título descritivo)" em cinza para Matheus, Ramon e Widdemberg).
- Dois anéis lado a lado: ● Spurgeon e ◆ Claude, cada um com a porcentagem grande no centro e a fração embaixo ("55/80"). Os anéis se desenham ao entrar.
- Ramon: faixa discreta logo abaixo dos anéis: "Gravação começou ~5 min depois: Introdução e D.C. não gravados. Nota sobre 55." (única exceção visível ao "Como ler").
- **Abas** (uma visível por vez; sublinhado animado que desliza entre elas):
  1. **Síntese** (padrão): as 3 linhas de `sintese`, cada uma como um cartão leve com rótulo à esquerda: "Acertou", "Perdeu", "Pastores" (o rótulo é o prefixo do texto; remover o prefixo do corpo).
  2. **Notas**: 4 blocos. Cada bloco é uma linha com o nome e duas mini-barras (● e ◆) com "15/20" e "16/20"; Ramon: Introdução mostra "não gravado" com barra tracejada vazia; Conclusão "12/15 · D.C. não gravado". Clicar num bloco expande (animação de altura) os 4 critérios: nome do critério e, para cada voz, 5 pontinhos (preenchidos até a nota) ou "não gravado". Clicar num critério abre, abaixo dele, as duas justificativas lado a lado (empilhadas no celular), cada uma com seu marcador e cor. Diferenças de 2+ pontos entre as vozes ganham um pequeno sinal "divergem". No fim da aba, um botão "Vereditos" que mostra os dois vereditos.
  3. **Pastores**: título "O que os pastores disseram" com o subtítulo "sem nota". Duas colunas (empilhadas no celular): "Pontos fortes" e "A melhorar". Abaixo, em destaque tipográfico (citação com fio), "Pastor que fecha" com os itens de `fecha`. Se houver `resp`, "Resposta do pregador" em uma linha.
  4. **IAs × pastores**: quatro grupos curtos, cada um com um ícone de forma simples: "Convergem" (os dois marcadores + fio), "Divergem", "Só os pastores viram", "Só as IAs viram".
  5. **Resumo**: o parágrafo `resumo` e as `partes` como uma linha do tempo vertical (pontinhos conectados por um fio).
- Rodapé do sermão: "‹ anterior" e "próximo ›" com os nomes.

### Camada — "Como ler" (modal/folha inferior no celular)
Uma lista curta e única de avisos: rubrica (4 blocos × 4 critérios, 0–5, máx. 80); Entrega não é avaliada por IA; Spurgeon e Claude avaliaram de forma independente, sem ver o feedback dos pastores; pastores não deram nota; Ramon sobre 55, Introdução e D.C. não gravados; média do ranking = média das duas porcentagens; títulos descritivos de Matheus, Ramon e Widdemberg; textos a partir de transcrições automáticas. Fecha com Esc, clique fora ou botão "Fechar".

## Animações (de bom gosto, curtas: 200–600 ms, easing suave)
- Entrada da Tela 1: título com fade+subida; linhas do ranking entram em cascata (60 ms entre elas); barras crescem da esquerda; os marcadores ●◆ deslizam até sua posição; a média conta de 0 até o valor.
- Troca de tela/sermão: deslize horizontal na direção da navegação (próximo = vem da direita), com fade.
- Anéis: traço que se desenha + número que conta.
- Abas: sublinhado com `layoutId` (framer-motion) que desliza; conteúdo troca com fade curto.
- Expansão de bloco/critério: altura animada; pontinhos se preenchem em sequência.
- Hover: elevação leve (translateY -1px) e borda mais escura; nada piscando.
- `prefers-reduced-motion`: sem deslocamentos nem contagens; tudo aparece direto (apenas fade de 0 ms).

## Responsivo e acessibilidade
- Funciona em 360 px: ranking vira cartões empilhados com a trilha abaixo do nome; navegação de sermões vira pílulas roláveis/quebráveis; justificativas empilhadas; "Como ler" vira folha inferior.
- Foco visível em tudo, botões reais, `aria-selected` nas abas, contraste AA, cores sempre acompanhadas de forma.

## Entrega
`npm run build` gera `dist-final/index.html` único, sem `src`/`href` externos (verificar com um script que falha se houver). Um teste de fumaça (jsdom ou equivalente) que percorre as rotas e confirma: nenhum "meu sermão", nenhum "pregador não identificado", aba Pastores sem dígitos de nota, Ramon com "não gravado" e /55, ranking na ordem certa.
