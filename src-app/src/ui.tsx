import { CSSProperties, Fragment, ReactNode, useEffect, useRef, useSyncExternalStore } from 'react';
import { animate } from 'framer-motion';
import { fmt0 } from './data';

const EASE = [0.22, 1, 0.36, 1] as const;

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function observarMovimento(onChange: () => void) {
  motionQuery.addEventListener('change', onChange);
  return () => motionQuery.removeEventListener('change', onChange);
}

export function useMovimentoReduzido() {
  return useSyncExternalStore(observarMovimento, () => motionQuery.matches);
}

export function Contagem({ valor, formatar, atraso, className }: {
  valor: number;
  formatar: (valor: number) => string;
  atraso: number;
  className: string;
}) {
  const reduzir = useMovimentoReduzido();
  const visual = useRef<HTMLSpanElement>(null);
  const final = `${formatar(valor)}%`;

  useEffect(() => {
    const elemento = visual.current;
    if (!elemento) return;
    elemento.textContent = final;
    if (reduzir) return;
    elemento.textContent = `${formatar(0)}%`;
    const controle = animate(0, valor, {
      duration: 0.5, delay: atraso, ease: EASE,
      onUpdate: (v) => {
        const texto = `${formatar(v)}%`;
        if (elemento.textContent !== texto) elemento.textContent = texto;
      },
    });
    return () => controle.stop();
  }, [valor, formatar, atraso, final, reduzir]);

  return (
    <span className="contagem num">
      <span className="sr">{final}</span>
      <span className={className} ref={visual} aria-hidden="true">{final}</span>
    </span>
  );
}

export type Voz = 'sp' | 'cl';
export const VOZ_NOME: Record<Voz, string> = { sp: 'Spurgeon', cl: 'Claude' };

/** Marcador de voz: círculo (Spurgeon) ou losango (Claude). Cor E forma. */
export function Marca({ voz, size = 10, vazio = false }: { voz: Voz; size?: number; vazio?: boolean }) {
  const cls = `marca marca-${voz}${vazio ? ' vazio' : ''}`;
  return (
    <svg className={cls} width={size} height={size} viewBox="0 0 10 10" aria-hidden="true" focusable="false">
      {voz === 'sp' ? <circle cx="5" cy="5" r="4.2" /> : <path d="M5 0.6 L9.4 5 L5 9.4 L0.6 5 Z" />}
    </svg>
  );
}

/** Anel com traço que se desenha e número que conta. */
export function Anel({ voz, pct, total, max }: { voz: Voz; pct: number; total: number; max: number }) {
  const R = 52;
  return (
    <div className={`anel anel-${voz}`}>
      <svg viewBox="0 0 120 120" className="anel-svg" aria-hidden="true">
        <circle cx="60" cy="60" r={R} className="anel-trilha" />
        <circle
          cx="60"
          cy="60"
          r={R}
          className="anel-traco"
          transform="rotate(-90 60 60)"
          pathLength={100}
          style={{ '--nota': pct } as CSSProperties}
        />
      </svg>
      <div className="anel-centro">
        <Contagem className="anel-pct" valor={pct} formatar={fmt0} atraso={0.1} />
        <span className="anel-frac num">
          {total}/{max}
        </span>
      </div>
      <div className="anel-voz">
        <Marca voz={voz} /> {VOZ_NOME[voz]}
      </div>
    </div>
  );
}

function inline(s: string): ReactNode[] {
  // **negrito** e *itálico*
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    out.push(m[1] ? <strong key={k++}>{m[1]}</strong> : <em key={k++}>{m[2]}</em>);
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

/** Markdown mínimo das justificativas: parágrafos, listas "- ", *itálico*. */
export function Md({ text }: { text: string }) {
  const linhas = text.split('\n');
  const blocos: ReactNode[] = [];
  let lista: string[] = [];
  let par: string[] = [];
  const flush = () => {
    if (par.length) blocos.push(<p key={blocos.length}>{inline(par.join(' '))}</p>);
    if (lista.length)
      blocos.push(
        <ul key={blocos.length}>
          {lista.map((l, i) => (
            <li key={i}>{inline(l)}</li>
          ))}
        </ul>,
      );
    par = [];
    lista = [];
  };
  for (const l of linhas) {
    if (/^- /.test(l)) {
      if (par.length) {
        const p = par;
        par = [];
        blocos.push(<p key={blocos.length}>{inline(p.join(' '))}</p>);
      }
      lista.push(l.slice(2));
    } else if (l.trim() === '') flush();
    else {
      if (lista.length) flush();
      par.push(l.trim());
    }
  }
  flush();
  return <Fragment>{blocos}</Fragment>;
}
