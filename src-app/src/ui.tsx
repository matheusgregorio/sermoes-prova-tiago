import { Fragment, ReactNode, useEffect, useRef } from 'react';
import { animate, motion, useReducedMotion } from 'framer-motion';

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Transição curta; com prefers-reduced-motion vira 0 ms. */
export function useT() {
  const reduce = useReducedMotion();
  return (duration = 0.4, delay = 0) =>
    reduce ? { duration: 0 } : { duration, delay, ease: EASE };
}

/**
 * Número que conta de 0 até o valor. Escreve direto no DOM a cada quadro (sem setState),
 * então a contagem não re-renderiza a árvore React. Sem contagem em reduced-motion.
 */
export function Contador({
  to,
  fmt,
  duration = 0.6,
  delay = 0,
}: {
  to: number;
  fmt: (n: number) => string;
  duration?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const fmtRef = useRef(fmt);
  fmtRef.current = fmt;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const f = fmtRef.current;
    if (reduce) {
      el.textContent = f(to);
      return;
    }
    el.textContent = f(0);
    const c = animate(0, to, {
      duration,
      delay,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = f(v);
      },
      onComplete: () => {
        el.textContent = f(to);
      },
    });
    return () => c.stop();
  }, [to, reduce, duration, delay]);
  return <span ref={ref}>{fmt(reduce ? to : 0)}</span>;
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
  const t = useT();
  const reduce = useReducedMotion();
  const R = 52;
  return (
    <div className={`anel anel-${voz}`}>
      <svg viewBox="0 0 120 120" className="anel-svg" aria-hidden="true">
        <circle cx="60" cy="60" r={R} className="anel-trilha" />
        <motion.circle
          cx="60"
          cy="60"
          r={R}
          className="anel-traco"
          transform="rotate(-90 60 60)"
          initial={{ pathLength: reduce ? pct / 100 : 0 }}
          animate={{ pathLength: pct / 100 }}
          transition={t(0.6, 0.1)}
        />
      </svg>
      <div className="anel-centro">
        <span className="anel-pct num">
          <Contador to={Math.round(pct)} fmt={(v) => `${Math.round(v)}%`} delay={0.1} />
        </span>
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
