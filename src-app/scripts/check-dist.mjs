// Falha se dist-final/index.html não for único e autônomo.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-final');
const arquivos = readdirSync(out);
const erros = [];
if (arquivos.join() !== 'index.html') erros.push(`dist-final deve conter só index.html; contém: ${arquivos.join(', ')}`);
const html = readFileSync(join(out, 'index.html'), 'utf8');

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
const estilos = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
const marcacao = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '<script>').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style>');

// 1) marcação: nenhum atributo src/href (salvo âncora/data:), nenhum <link>, todo <script> inline
for (const m of marcacao.matchAll(/\b(src|href)\s*=\s*["']?([^"'\s>]*)/gi)) {
  if (!m[2].startsWith('#') && !m[2].startsWith('data:')) erros.push(`${m[1]} externo na marcação: ${m[2]}`);
}
if (/<link\b/i.test(marcacao)) erros.push('há <link> no HTML');
for (const s of scripts) if (/\bsrc\s*=/.test(s[0].slice(0, s[0].indexOf('>')))) erros.push('<script src> externo');

// 2) CSS: url() só data:/#, sem @import
for (const css of estilos) {
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)/gi)) {
    if (!m[1].startsWith('data:') && !m[1].startsWith('#')) erros.push(`url() externo no CSS: ${m[1]}`);
  }
  if (/@import/i.test(css)) erros.push('@import no CSS');
}

// 3) JS: toda URL literal precisa ser identificador de namespace XML ou link de documentação de erro do React
//    (são strings, nunca requisições). Qualquer outra URL falha.
const PERMITIDAS = [/^http:\/\/www\.w3\.org\//, /^https:\/\/(reactjs\.org|react\.dev)\/(docs\/error-decoder|errors)/];
for (const s of scripts) {
  for (const m of s[1].matchAll(/(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^"'`\s)]*/gi)) {
    if (!/^https?:/.test(m[0])) continue;
    if (!PERMITIDAS.some((re) => re.test(m[0]))) erros.push(`URL no JS: ${m[0]}`);
  }
  if (/\bfetch\s*\(|XMLHttpRequest|\bimport\s*\(\s*["'`]/.test(s[1])) erros.push('requisição/import dinâmico no JS');
}

if (erros.length) {
  console.error('check-dist: FALHOU\n - ' + erros.join('\n - '));
  process.exit(1);
}
console.log(`check-dist: ok, dist-final/index.html único (${(html.length / 1024).toFixed(0)} KB), sem src/href/url externos.`);
