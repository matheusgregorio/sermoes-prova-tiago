// Extrai justificativas e vereditos (Spurgeon: dados.json; Claude: claude/*.md),
// confere as notas com sp/cl de sermoes-curado.json e grava src/data.json.
// Falha (exit 1) se qualquer nota não bater.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'material', 'conteudo');
const curado = JSON.parse(readFileSync(join(dir, 'sermoes-curado.json'), 'utf8'));
const dados = JSON.parse(readFileSync(join(dir, 'spurgeon', 'dados.json'), 'utf8'));

const BLOCOS = [
  { id: 'introducao', nome: 'Introdução', criterios: ['Gancho/ilustração', 'Necessidade ou questão', 'Direção do sermão', 'Ponte para o texto'] },
  { id: 'transicao', nome: 'Sentença de transição', criterios: ['Fidelidade ao texto', 'Clareza e concisão', 'Palavra-chave', 'Formulação memorável'] },
  { id: 'exposicao', nome: 'Exposição', criterios: ['Estrutura e progressão', 'Exegese', 'Contexto', 'Reflexão teológica'] },
  { id: 'conclusao', nome: 'Conclusão', criterios: ['D.C. (Da Capo)', 'Cristo e evangelho', 'Aplicação ética concreta', 'Alcance a quem não crê'] },
];

const CLAUDE_MD = {
  leandro: 'leandro-tiago-4-13-17.md',
  marcos: 'marcos-tiago-5-1-6.md',
  matheus: 'matheus-tiago-5-7-11.md',
  ramon: 'sermao4-tiago-5-13-18.md',
  widdemberg: 'sermao5-tiago-5-19-20.md',
};

const erros = [];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
// "D.C. — 5", "D.C. (retomada da introdução)", "Gancho / ilustração" → chave comparável
const chave = (s) => {
  const n = norm(s.replace(/\(.*?\)|\[.*?\]/g, ''));
  return n;
};
const CHAVES = BLOCOS.flatMap((b) => b.criterios.map(chave));

/** Parte 1 do .md do Claude → { criterios: [{nota, just}] x16, veredito } */
function parseClaude(md) {
  // só a Parte 1 (Avaliação)
  const fim = md.search(/^#*\s*Parte 2/m);
  const parte1 = (fim > 0 ? md.slice(0, fim) : md).replace(/\r/g, '');
  const linhas = parte1.split('\n');
  const crit = new Array(16).fill(null);
  let veredito = null;

  // Formato A/B: "- **Nome — 4.** texto" | "- **Nome: 3.** texto" | "- **Nome:** não gravado. texto"
  const reBullet = /^- \*\*(.+?)(?:\s+—\s+(\d)\.|:\s*(\d)\.|:)\*\*\s*(.*)$/;
  let i = 0;
  while (i < linhas.length) {
    const l = linhas[i];
    const m = l.match(reBullet);
    if (m) {
      const nome = m[1];
      const nota = m[2] ?? m[3];
      const corpo = [m[4]];
      i++;
      // continuação: linhas recuadas ou vazias seguidas de recuadas
      while (i < linhas.length) {
        const n = linhas[i];
        if (/^\s+\S/.test(n)) { corpo.push(n.replace(/^\s{2}/, '')); i++; continue; }
        if (n.trim() === '' && i + 1 < linhas.length && /^\s+\S/.test(linhas[i + 1])) { corpo.push(''); i++; continue; }
        break;
      }
      const idx = CHAVES.indexOf(chave(nome));
      if (idx >= 0) {
        let just = corpo.join('\n').trim();
        let notaNum = nota !== undefined ? Number(nota) : null;
        if (notaNum === null) {
          if (!/^não gravad/i.test(just)) erros.push(`Claude: critério sem nota e sem "não gravado": ${nome}`);
        }
        crit[idx] = { nota: notaNum, just };
      }
      continue;
    }
    const v = l.match(/^\*\*Veredito:\*\*\s*(.+)$/);
    if (v) veredito = v[1].trim();
    if (/^(#+\s*)?Veredito\s*$/.test(l.trim())) {
      let j = i + 1;
      while (j < linhas.length && linhas[j].trim() === '') j++;
      veredito = linhas[j].trim();
    }
    i++;
  }

  // Formato C (tabela achatada): "Critério / Nota / Justificativa" e depois trincas nome / nota / texto
  if (crit.every((c) => c === null)) {
    for (let k = 0; k < linhas.length - 2; k++) {
      const idx = CHAVES.indexOf(chave(linhas[k]));
      if (idx >= 0 && /^\s*\d\s*$/.test(linhas[k + 1])) {
        crit[idx] = { nota: Number(linhas[k + 1].trim()), just: linhas[k + 2].trim() };
        k += 2;
      }
    }
  }
  return { crit, veredito };
}

const sermoes = curado.map((s) => {
  const sp = dados.find((d) => d.textoBiblico.split(' (')[0] === s.texto);
  if (!sp) { erros.push(`dados.json sem sermão para ${s.texto}`); return null; }
  const av = sp.avaliacoes.spurgeon;
  const spCrit = BLOCOS.flatMap((b) => av.blocos[b.id].criterios);
  const cl = parseClaude(readFileSync(join(dir, 'claude', CLAUDE_MD[s.id]), 'utf8'));

  const criterios = [];
  BLOCOS.forEach((b, bi) => b.criterios.forEach((nome, ci) => {
    const k = bi * 4 + ci;
    const a = spCrit[k];
    const c = cl.crit[k];
    if (!a || chave(a.criterio) !== chave(nome)) erros.push(`${s.id}: Spurgeon critério ${k} (${a?.criterio}) ≠ ${nome}`);
    if (!c) { erros.push(`${s.id}: Claude critério ${nome} não encontrado`); return; }
    if ((a?.nota ?? null) !== s.sp[k]) erros.push(`${s.id}: ${nome} Spurgeon extraído ${a?.nota} ≠ curado ${s.sp[k]}`);
    if (c.nota !== s.cl[k]) erros.push(`${s.id}: ${nome} Claude extraído ${c.nota} ≠ curado ${s.cl[k]}`);
    criterios.push({ bloco: b.id, nome, spJust: a?.justificativa ?? '', clJust: c.just });
  }));
  if (!av.veredito) erros.push(`${s.id}: veredito Spurgeon ausente`);
  if (!cl.veredito) erros.push(`${s.id}: veredito Claude ausente`);

  return { ...s, criterios, vereditos: { sp: av.veredito, cl: cl.veredito } };
});

// nada proibido em texto que vai para a interface
const PROIBIDO = [/meu serm[aã]o/i, /pregador não identificado/i, /ia te dar/i];
const texto = JSON.stringify(sermoes);
for (const re of PROIBIDO) if (re.test(texto)) erros.push(`texto proibido nos dados: ${re}`);

if (erros.length) {
  console.error('extract: FALHOU\n - ' + erros.join('\n - '));
  process.exit(1);
}
writeFileSync(join(root, 'src', 'data.json'), JSON.stringify({ blocos: BLOCOS, sermoes }, null, 1));
console.log(`extract: ok, ${sermoes.length} sermões, 16 critérios cada; notas conferidas com sp/cl.`);
