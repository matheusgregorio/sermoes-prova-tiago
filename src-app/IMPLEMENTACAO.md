# Implementação — "Uma noite, cinco púlpitos"

## O que foi feito
- Stack do CONCEITO: React 18 + Vite + TypeScript, framer-motion, um `src/styles.css` com variáveis CSS, vite-plugin-singlefile, fontes do sistema, rotas por hash (`#/`, `#/sermao/<id>/<aba>`).
- `scripts/extract.mjs` (roda no `npm run build`) junta `sermoes-curado.json`, as justificativas e o veredito de Spurgeon (`spurgeon/dados.json`) e os de Claude (`claude/*.md`; lê os 3 formatos: `— N.`, `: N.`/`não gravado` e a tabela achatada). Confere as 32 notas por sermão com `sp`/`cl` e **o build falha se alguma não bater**. Também falha se aparecer "meu sermão", "pregador não identificado" ou "ia te dar" nos dados.
- Tela 1 (ranking pela média das duas porcentagens), Tela 2 (navegação fixa, anéis, 5 abas, notas expansíveis por bloco e critério, "divergem", Vereditos, rodapé anterior/próximo), camada "Como ler" (Esc, clique fora, "Fechar"; folha inferior no celular). Teclado ←/→, 1–5, Esc; swipe no celular. As animações seguem o CONCEITO; com `prefers-reduced-motion` tudo aparece direto (0 ms).
- `scripts/check-dist.mjs` falha se `dist-final/` tiver algo além de `index.html` ou se houver `src`/`href`/`url()` externo, `<link>`, `@import`, `fetch` ou `import()` dinâmico.

## Desvios e escolhas onde o CONCEITO é omisso
- Modo escuro: o CONCEITO só define fundo e texto. Azul e terracota foram clareados (#7FA7D1 / #DD8D68) para manter contraste AA. No claro, as cores são as do CONCEITO. Textos pequenos ficam em tinta, e a cor fica nos marcadores e barras, porque #B5603A sobre papel dá cerca de 4,2:1.
- Toque numa linha do ranking: o 1º toque destaca e mostra o detalhe; o 2º abre o sermão. No mouse, o hover destaca e o clique abre.
- Setas e anterior/próximo não dão a volta: ficam desativados no 1º e no 5º sermão.
- Ao trocar de sermão, a aba atual é mantida.
- Rótulos dos blocos: "Introdução", "Sentença de transição", "Exposição", "Conclusão", com os nomes de critério da lista do CONCEITO (D.C. = "D.C. (Da Capo)").
- Os textos de "Como ler" são os avisos listados no CONCEITO, redigidos como frases curtas.
- O verificador do dist aceita as URLs que o React traz como strings (namespaces `http://www.w3.org/...` e o link de erro do React). Nenhuma delas gera requisição. O polyfill de modulepreload do Vite (que usava `fetch`) foi desligado.

## Testes
- `npm run build`: extract ok (notas conferidas), `tsc` ok, Vite ok, check-dist ok. `dist-final/index.html` é um arquivo único de cerca de 383 KB.
- `npm test` (jsdom, `scripts/smoke.mjs`): **176 verificações ok, 0 falhas**. O teste percorre as 25 rotas sermão×aba e a noite. Confere que não há "meu sermão", "pregador não identificado" nem "ia te dar"; que a aba Pastores não tem `x/y`, `%` ou nota; que Ramon mostra "não gravado", "/55", a faixa, "12/15 · D.C. não gravado", a barra tracejada e nenhum `0/x`. Confere ainda: ranking Marcos 86,3 · Widdemberg 76,3 · Matheus 75,6 · Leandro 72,5 · Ramon 68,2 (com e sem animação), hover, Como ler, justificativas, "divergem", Vereditos, "(título descritivo)", teclado e ausência de erros de script.
- Observação: o jsdom não executa `<script type="module">`, então o teste avalia o script inline depois de carregar o DOM. A aparência não foi conferida num navegador real.

## Fluidez (revisão)
- Animações só com `transform`/`opacity`: barras com `scaleX`, marcadores com `translateX` sobre uma pista do tamanho da trilha, sublinhado das abas por transform (sem `layoutId`), pontinhos com animação CSS.
- Contagens (`Contador` em `ui.tsx`) escrevem direto no DOM, sem re-render por quadro.
- Linha extra do ranking com espaço reservado (sem layout shift no hover). Toque: o mouseenter e o focus emulados são ignorados, para o 1º toque só destacar.
- Troca de tela: saída de 140 ms + entrada de 280 ms. A navegação de sermões fica fixa e só o conteúdo desliza. A rolagem volta ao topo depois da saída e o foco vai ao título da nova tela.
