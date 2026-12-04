import { CSSProperties, useRef, useState } from 'react';
import { RANKING, SERMOES, Sermao, fmt0, fmt1, media, placar } from './data';
import { Contagem, Marca } from './ui';
import { ir } from './rota';

function Linha({ s, pos, i, selecionada, selecionar }: {
  s: Sermao; pos: number; i: number; selecionada: boolean; selecionar: () => void;
}) {
  const [hover, setHover] = useState(false);
  const [foco, setFoco] = useState(false);
  const toque = useRef(false);
  const ativa = hover || foco || selecionada;
  const sp = placar(s.sp);
  const cl = placar(s.cl);
  const m = media(s);
  const atraso = 0.15 + i * 0.06;
  const abrir = () => ir(`#/sermao/${s.id}/sintese`);

  return (
    <li className="rk-item" style={{ '--atraso': `${atraso}s` } as CSSProperties}>
      <button
        type="button"
        className={`rk-linha${ativa ? ' ativa' : ''}`}
        data-sermao={s.id}
        onPointerDown={(e) => (toque.current = e.pointerType === 'touch')}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={(e) => setFoco(e.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFoco(false)}
        onClick={(e) => {
          // no toque: o 1º toque destaca, o 2º abre
          if (e.detail && toque.current && !selecionada) {
            selecionar();
            return;
          }
          abrir();
        }}
      >
        <span className="rk-pos serif num">{pos}</span>
        <span className="rk-quem">
          <span className="rk-nome">
            {s.nome}
            {sp.max === 55 && <span className="selo">sobre 55</span>}
          </span>
          <span className="rk-texto">{s.texto}</span>
        </span>
        <span className="rk-trilha" aria-hidden="true">
          <span className="rk-barra" style={{ width: `${m}%` }} />
          <span className="rk-marca" style={{ '--posicao': `${sp.pct}%` } as CSSProperties}>
            <Marca voz="sp" size={12} />
          </span>
          <span className="rk-marca" style={{ '--posicao': `${cl.pct}%` } as CSSProperties}>
            <Marca voz="cl" size={12} />
          </span>
        </span>
        <Contagem className="rk-media" valor={m} formatar={fmt1} atraso={atraso} />
        {ativa && (
          <span className="rk-extra num">
            <Marca voz="sp" /> Spurgeon {sp.total}/{sp.max} ({fmt0(sp.pct)}%) · <Marca voz="cl" /> Claude{' '}
            {cl.total}/{cl.max} ({fmt0(cl.pct)}%)
          </span>
        )}
      </button>
    </li>
  );
}

export function Noite({ abrirComoLer }: { abrirComoLer: () => void }) {
  const [selecionada, setSelecionada] = useState<string>();
  return (
    <main className="pagina noite">
      <header>
        <p className="rotulo">Formação ministerial · 3/12/2026</p>
        <h1 className="serif titulo-noite" tabIndex={-1}>Uma noite, cinco púlpitos</h1>
        <p className="subtitulo">Tiago 4.13–5.20 · avaliação de Spurgeon e Claude e o retorno dos pastores</p>
      </header>

      <ol className="ranking" aria-label="Ranking">
        {RANKING.map((s, i) => (
          <Linha
            key={s.id}
            s={s}
            pos={i + 1}
            i={i}
            selecionada={selecionada === s.id}
            selecionar={() => setSelecionada(s.id)}
          />
        ))}
      </ol>

      <p className="rodape-noite">
        <button type="button" className="link" onClick={abrirComoLer}>
          Como ler
        </button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="link" onClick={() => ir(`#/sermao/${SERMOES[0].id}/sintese`)}>
          Começar pelo 1º texto
        </button>
      </p>
    </main>
  );
}
