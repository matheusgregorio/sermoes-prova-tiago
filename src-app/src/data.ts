import raw from './data.json';

export type Nota = number | null;

export interface Criterio {
  bloco: string;
  nome: string;
  spJust: string;
  clJust: string;
}

export interface Sermao {
  id: string;
  nome: string;
  texto: string;
  titulo: string;
  sp: Nota[];
  cl: Nota[];
  sintese: string[];
  resumo: string;
  partes: string[];
  fortes: string[];
  melhorar: string[];
  fecha: string[];
  resp: string;
  conv: string[];
  div: string[];
  soP: string[];
  soIA: string[];
  criterios: Criterio[];
  vereditos: { sp: string; cl: string };
}

export interface Bloco {
  id: string;
  nome: string;
  criterios: string[];
}

export const BLOCOS = raw.blocos as Bloco[];
/** Ordem bíblica (ordem do JSON curado). */
export const SERMOES = raw.sermoes as Sermao[];

export const TITULO_DESCRITIVO = new Set(['matheus', 'ramon', 'widdemberg']);

export interface Placar {
  total: number;
  max: number;
  pct: number;
}

export function placar(notas: Nota[]): Placar {
  const validas = notas.filter((n): n is number => n !== null);
  const total = validas.reduce((a, b) => a + b, 0);
  const max = validas.length * 5;
  return { total, max, pct: max ? (total / max) * 100 : 0 };
}

export function placarBloco(notas: Nota[], bi: number): Placar | null {
  const fatia = notas.slice(bi * 4, bi * 4 + 4);
  if (fatia.every((n) => n === null)) return null;
  return placar(fatia);
}

export const media = (s: Sermao) => (placar(s.sp).pct + placar(s.cl).pct) / 2;

/** Ranking pela média das duas porcentagens. */
export const RANKING = [...SERMOES].sort((a, b) => media(b) - media(a));

export const fmt1 = (n: number) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
export const fmt0 = (n: number) => String(Math.round(n));

export const ABAS = [
  { id: 'sintese', nome: 'Síntese' },
  { id: 'notas', nome: 'Notas' },
  { id: 'pastores', nome: 'Pastores' },
  { id: 'ias', nome: 'IAs × pastores' },
  { id: 'resumo', nome: 'Resumo' },
] as const;
export type AbaId = (typeof ABAS)[number]['id'];
