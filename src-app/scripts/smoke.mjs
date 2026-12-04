// Teste de fumaça: carrega dist-final/index.html no jsdom e percorre as rotas.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'dist-final', 'index.html'), 'utf8');
const IDS = ['leandro', 'marcos', 'matheus', 'ramon', 'widdemberg'];
const ABAS = ['sintese', 'notas', 'pastores', 'ias', 'resumo'];
const ORDEM = [
  ['Marcos', '86,3%'],
  ['Widdemberg', '76,3%'],
  ['Matheus', '75,6%'],
  ['Leandro', '72,5%'],
  ['Ramon', '68,2%'],
];

let falhas = 0;
let ok = 0;
const check = (cond, msg) => {
  if (cond) ok++;
  else {
    falhas++;
    console.error('  FALHA: ' + msg);
  }
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function abrir(reduce) {
  // jsdom não executa <script type="module">: separa o script inline e o avalia depois do DOM pronto.
  const m = html.match(/<script type="module"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('script inline não encontrado');
  const semScript = html.replace(m[0], '');
  const dom = new JSDOM(semScript, {
    url: 'http://localhost/index.html#/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  w.matchMedia = (q) => ({
    matches: reduce && /reduced-motion/.test(q),
    media: q,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    onchange: null,
    dispatchEvent: () => false,
  });
  w.scrollTo = () => {};
  // jsdom não implementa o comportamento modal nativo do Chrome.
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  w.HTMLDialogElement.prototype.close = function () { this.open = false; };
  w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  const erros = [];
  w.addEventListener('error', (e) => erros.push(e.message));
  w.eval(m[1]);
  await espera(reduce ? 150 : 1500);
  return { w, doc: w.document, erros };
}

async function ir(w, hash, ms = 200) {
  w.location.hash = hash;
  await espera(ms);
}

const corpo = (doc) => doc.body.textContent;
const ranking = (doc) =>
  [...doc.querySelectorAll('.rk-linha')].map((b) => [
    b.querySelector('.rk-nome').firstChild.textContent.trim(),
    b.querySelector('.rk-media').textContent.trim(),
  ]);

// ---- 1) com prefers-reduced-motion: percorre todas as rotas ----
console.log('Passo 1: rotas (reduced-motion)');
{
  const { w, doc, erros } = await abrir(true);
  check(doc.querySelector('h1')?.textContent === 'Uma noite, cinco púlpitos', 'título da Tela 1');
  check(JSON.stringify(ranking(doc)) === JSON.stringify(ORDEM), `ranking na ordem certa: ${JSON.stringify(ranking(doc))}`);
  const ramonLinha = doc.querySelector('.rk-linha[data-sermao="ramon"]');
  check(ramonLinha?.textContent.includes('sobre 55'), 'selo "sobre 55" no Ramon');
  check(corpo(doc).includes('Como ler') && corpo(doc).includes('Começar pelo 1º texto'), 'links da Tela 1');

  // hover mostra a linha extra
  const marcos = doc.querySelector('.rk-linha[data-sermao="marcos"]');
  marcos.dispatchEvent(new w.MouseEvent('mouseover', { bubbles: true }));
  await espera(100);
  check(marcos.textContent.replace(/\s+/g, ' ').includes('Spurgeon 68/80 (85%) · Claude 70/80 (88%)'), 'linha extra no hover');

  // Como ler abre e fecha com Esc
  [...doc.querySelectorAll('button')].find((b) => b.textContent === 'Como ler').click();
  await espera(100);
  check(!!doc.querySelector('dialog[open]'), 'camada Como ler abre');
  doc.querySelector('dialog[open]').dispatchEvent(new w.Event('cancel', { cancelable: true }));
  await espera(150);
  check(!doc.querySelector('dialog[open]'), 'Como ler fecha com Esc');

  for (const id of IDS) {
    for (const aba of ABAS) {
      await ir(w, `#/sermao/${id}/${aba}`);
      const t = corpo(doc);
      const painel = doc.querySelector('[role="tabpanel"]');
      check(painel?.getAttribute('data-aba') === aba, `${id}/${aba}: painel certo`);
      check(doc.querySelector(`[role="tab"][aria-selected="true"]`)?.id === `aba-${aba}`, `${id}/${aba}: aria-selected`);
      check(!/meu serm[aã]o/i.test(t), `${id}/${aba}: sem "meu sermão"`);
      check(!/pregador não identificado/i.test(t), `${id}/${aba}: sem "pregador não identificado"`);
      check(!/ia te dar/i.test(t), `${id}/${aba}: sem comentário informal`);
      if (aba === 'pastores') {
        const p = painel.textContent;
        check(!/\d+\s*\/\s*\d+|%|★|nota\s*\d|\d\s*pontos?\b/i.test(p), `${id}/pastores: sem dígitos de nota`);
        check(p.includes('O que os pastores disseram') && p.includes('sem nota'), `${id}/pastores: título`);
      }
      if (id === 'ramon') {
        check(t.includes('/55'), 'ramon: /55 visível');
        check(t.includes('Gravação começou ~5 min depois'), 'ramon: faixa da gravação');
        check(!/\b0\/\d+/.test(t), 'ramon: nenhum 0/x');
      }
    }
  }

  // Ramon / Notas: "não gravado", D.C., expansão e justificativas
  await ir(w, '#/sermao/ramon/notas');
  let t = corpo(doc);
  check(t.includes('não gravado'), 'ramon/notas: "não gravado"');
  check(t.includes('12/15') && t.includes('D.C. não gravado'), 'ramon/notas: Conclusão 12/15 · D.C. não gravado');
  check(doc.querySelectorAll('.mini-trilha.tracejada').length === 2, 'ramon/notas: Introdução com barra tracejada');
  doc.querySelector('[data-bloco="introducao"] .bloco-linha').click();
  await espera(150);
  check(doc.querySelectorAll('[data-bloco="introducao"] .nao-gravado').length === 8, 'ramon: 4 critérios × 2 vozes "não gravado"');

  await ir(w, '#/sermao/leandro/notas');
  doc.querySelector('[data-bloco="introducao"] .bloco-linha').click();
  await espera(150);
  doc.querySelector('[data-bloco="introducao"] .criterio-linha').click();
  await espera(150);
  const justs = doc.querySelectorAll('[data-bloco="introducao"] .just');
  check(justs.length === 2, 'leandro: duas justificativas lado a lado');
  check(justs[0]?.textContent.includes('Ivan Ilitch') && justs[1]?.textContent.includes('Tolstói'), 'leandro: textos de Spurgeon e Claude');
  doc.querySelector('[data-bloco="conclusao"] .bloco-linha').click();
  await espera(150);
  const div = [...doc.querySelectorAll('[data-bloco="conclusao"] .criterio-nome')].filter((e) => e.querySelector('.divergem'));
  check(div.length === 1 && div[0].textContent.startsWith('D.C.'), 'leandro: "divergem" só no D.C. (3 × 5)');
  [...doc.querySelectorAll('button')].find((b) => b.textContent === 'Vereditos').click();
  await espera(150);
  check(doc.querySelector('.vereditos')?.textContent.includes('Éden contra Getsêmani'), 'Vereditos aparecem');

  // títulos descritivos
  for (const id of IDS) {
    await ir(w, `#/sermao/${id}/sintese`);
    const desc = !!doc.querySelector('.descritivo');
    check(desc === ['matheus', 'ramon', 'widdemberg'].includes(id), `${id}: "(título descritivo)" correto`);
  }

  // teclado
  await ir(w, '#/sermao/marcos/sintese');
  w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'ArrowRight' }));
  await espera(200);
  check(w.location.hash === '#/sermao/matheus/sintese', 'tecla → vai ao próximo');
  w.dispatchEvent(new w.KeyboardEvent('keydown', { key: '3' }));
  await espera(200);
  check(w.location.hash === '#/sermao/matheus/pastores', 'tecla 3 troca de aba');
  w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  await espera(200);
  check(w.location.hash === '#/' && !!doc.querySelector('.ranking'), 'Esc volta à noite');

  check(erros.length === 0, `sem erros de script: ${erros.join(' | ')}`);
}

// ---- 2) com animações: a contagem termina nos valores certos ----
console.log('Passo 2: ranking com animações');
{
  const { doc, erros } = await abrir(false);
  check(JSON.stringify(ranking(doc)) === JSON.stringify(ORDEM), `ranking animado termina certo: ${JSON.stringify(ranking(doc))}`);
  check(erros.length === 0, `sem erros de script: ${erros.join(' | ')}`);
}

console.log(`\nSmoke: ${ok} verificações ok, ${falhas} falhas.`);
process.exit(falhas ? 1 : 0);
