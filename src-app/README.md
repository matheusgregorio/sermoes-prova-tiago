# Uma noite, cinco púlpitos — código-fonte

Painel dos sermões prova (série em Tiago). React 18 + Vite + TypeScript + framer-motion, gerado como um único HTML (vite-plugin-singlefile).

## Como gerar

```bash
cd src-app
npm install
npm run build        # extrai o conteúdo de material/, checa tipos, gera dist-final/index.html
cp dist-final/index.html ../index.html
```

O GitHub Pages serve o `index.html` da raiz do repositório (branch `main`). `spurgeon.html` só redireciona para ele.
Não há GitHub Actions: o HTML gerado é commitado à mão na raiz.

- `material/conteudo/`: fontes do conteúdo (avaliações, resumos, feedback dos pastores).
- `src/`: aplicação React. `scripts/`: extração, checagem do build e smoke test.
- `CONCEITO.md` e `IMPLEMENTACAO.md`: decisões de design e implementação.
