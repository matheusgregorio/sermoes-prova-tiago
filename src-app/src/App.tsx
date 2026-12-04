import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ABAS, AbaId, SERMOES } from './data';
import { Noite } from './Noite';
import { SermaoTela } from './Sermao';
import { ComoLer } from './ComoLer';
import { EASE } from './ui';

export type Rota = { tela: 'noite' } | { tela: 'sermao'; id: string; aba: AbaId };

function lerRota(): Rota {
  const m = window.location.hash.match(/^#\/sermao\/([^/]+)(?:\/([^/]+))?/);
  if (m && SERMOES.some((s) => s.id === m[1])) {
    const aba = (ABAS.find((a) => a.id === m[2])?.id ?? 'sintese') as AbaId;
    return { tela: 'sermao', id: m[1], aba };
  }
  return { tela: 'noite' };
}

const idx = (r: Rota) => (r.tela === 'noite' ? -1 : SERMOES.findIndex((s) => s.id === r.id));

export function App() {
  const [rota, setRota] = useState<Rota>(lerRota);
  const [dir, setDir] = useState(1);
  const [comoLer, setComoLer] = useState(false);
  const anterior = useRef(rota);
  const reduce = useReducedMotion();

  useEffect(() => {
    const on = () => {
      const nova = lerRota();
      const a = idx(anterior.current);
      const b = idx(nova);
      if (a !== b) {
        setDir(b > a ? 1 : -1);
        window.scrollTo?.(0, 0);
      }
      anterior.current = nova;
      setRota(nova);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const chave = rota.tela === 'noite' ? 'noite' : `sermao-${rota.id}`;
  const dx = reduce ? 0 : 48;

  return (
    <>
      <AnimatePresence mode="wait" custom={dir} initial={false}>
        <motion.div
          key={chave}
          custom={dir}
          variants={{
            entra: (d: number) => ({ x: d * dx, opacity: 0 }),
            fica: { x: 0, opacity: 1 },
            sai: (d: number) => ({ x: -d * dx, opacity: 0 }),
          }}
          initial="entra"
          animate="fica"
          exit="sai"
          transition={reduce ? { duration: 0 } : { duration: 0.35, ease: EASE }}
        >
          {rota.tela === 'noite' ? (
            <Noite abrirComoLer={() => setComoLer(true)} />
          ) : (
            <SermaoTela id={rota.id} aba={rota.aba} />
          )}
        </motion.div>
      </AnimatePresence>
      <ComoLer aberto={comoLer} fechar={() => setComoLer(false)} />
    </>
  );
}
