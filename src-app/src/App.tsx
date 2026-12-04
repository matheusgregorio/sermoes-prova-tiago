import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ABAS, AbaId, SERMOES } from './data';
import { Noite } from './Noite';
import { SermaoTela } from './Sermao';
import { ComoLer } from './ComoLer';

type Rota = { tela: 'noite' } | { tela: 'sermao'; id: string; aba: AbaId };

function lerRota(): Rota {
  const m = window.location.hash.match(/^#\/sermao\/([^/]+)(?:\/([^/]+))?\/?$/);
  if (m && SERMOES.some((s) => s.id === m[1])) {
    const aba = ABAS.find((a) => a.id === m[2])?.id ?? 'sintese';
    return { tela: 'sermao', id: m[1], aba };
  }
  return { tela: 'noite' };
}

const idx = (r: Rota) => (r.tela === 'noite' ? -1 : SERMOES.findIndex((s) => s.id === r.id));

export function App() {
  const [{ rota, direcao }, setPagina] = useState(() => ({ rota: lerRota(), direcao: 'esquerda' }));
  const [comoLer, setComoLer] = useState(false);
  const fecharComoLer = useCallback(() => setComoLer(false), []);
  const conteudo = useRef<HTMLDivElement>(null);
  const atual = idx(rota);
  const anterior = useRef(atual);

  useEffect(() => {
    const on = () => {
      fecharComoLer();
      const rota = lerRota();
      setPagina((pagina) => {
        const origem = idx(pagina.rota);
        const destino = idx(rota);
        const direcao = destino === origem ? pagina.direcao : destino < origem ? 'direita' : 'esquerda';
        return { rota, direcao };
      });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, [fecharComoLer]);

  useLayoutEffect(() => {
    if (anterior.current === atual) return;
    anterior.current = atual;
    window.scrollTo(0, 0);
    conteudo.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [atual]);

  return (
    <>
      <div ref={conteudo}>
        {rota.tela === 'noite' ? (
          <Noite abrirComoLer={() => setComoLer(true)} />
        ) : (
          <SermaoTela id={rota.id} aba={rota.aba} direcao={direcao} />
        )}
      </div>
      <ComoLer aberto={comoLer} fechar={fecharComoLer} />
    </>
  );
}
