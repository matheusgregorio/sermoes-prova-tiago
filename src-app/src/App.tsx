import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { ABAS, AbaId, SERMOES } from './data';
import { Noite } from './Noite';
import { SermaoTela } from './Sermao';
import { ComoLer } from './ComoLer';
import { EASE } from './ui';
import { marcarNavegacao } from './rota';

export type Rota = { tela: 'noite' } | { tela: 'sermao'; id: string; aba: AbaId };

function lerRota(): Rota {
  const m = window.location.hash.match(/^#\/sermao\/([^/]+)(?:\/([^/]+))?/);
  if (m && SERMOES.some((s) => s.id === m[1])) {
    const aba = (ABAS.find((a) => a.id === m[2])?.id ?? 'sintese') as AbaId;
    return { tela: 'sermao', id: m[1], aba };
  }
  return { tela: 'noite' };
}

const hashDe = (r: Rota) => (r.tela === 'noite' ? '#/' : `#/sermao/${r.id}/${r.aba}`);

/** Corrige hashes incompletos ou inválidos (ex.: "#/sermao/x", "#/lixo") sem criar entrada no histórico. */
function normalizar(r: Rota) {
  const h = hashDe(r);
  if (window.location.hash !== h) {
    try {
      history.replaceState(null, '', h);
    } catch {
      /* file:// em navegadores antigos: ignora */
    }
  }
}

const idx = (r: Rota) => (r.tela === 'noite' ? -1 : SERMOES.findIndex((s) => s.id === r.id));

const topo = () => window.scrollTo?.(0, 0);

export function App() {
  const [rota, setRota] = useState<Rota>(() => {
    const r = lerRota();
    normalizar(r);
    return r;
  });
  const [dir, setDir] = useState(1);
  const [comoLer, setComoLer] = useState(false);
  const anterior = useRef(rota);
  const reduce = useReducedMotion();

  useEffect(() => {
    const on = () => {
      const nova = lerRota();
      normalizar(nova);
      const a = idx(anterior.current);
      const b = idx(nova);
      if (a !== b) {
        setDir(b > a ? 1 : -1);
        marcarNavegacao();
      }
      anterior.current = nova;
      setRota(nova);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const abrirComoLer = useCallback(() => setComoLer(true), []);
  const fecharComoLer = useCallback(() => setComoLer(false), []);

  const tela = rota.tela;
  const dx = reduce ? 0 : 40;

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        {/* Troca entre "A noite" e a tela de sermão. A troca de um sermão para outro
            acontece dentro de SermaoTela, para a barra de navegação ficar parada. */}
        <AnimatePresence mode="wait" custom={dir} initial={false} onExitComplete={topo}>
          <motion.div
            key={tela}
            custom={dir}
            variants={{
              entra: (d: number) => ({ x: d * dx, opacity: 0 }),
              fica: { x: 0, opacity: 1, transition: reduce ? { duration: 0 } : { duration: 0.28, ease: EASE } },
              sai: (d: number) => ({
                x: (-d * dx) / 2,
                opacity: 0,
                transition: reduce ? { duration: 0 } : { duration: 0.14, ease: 'easeIn' },
              }),
            }}
            initial="entra"
            animate="fica"
            exit="sai"
          >
            {rota.tela === 'noite' ? (
              <Noite abrirComoLer={abrirComoLer} />
            ) : (
              <SermaoTela id={rota.id} aba={rota.aba} dir={dir} />
            )}
          </motion.div>
        </AnimatePresence>
        <ComoLer aberto={comoLer} fechar={fecharComoLer} />
      </div>
    </MotionConfig>
  );
}
