import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RANKING, SERMOES, Sermao, fmt0, fmt1, media, placar } from './data';
import { Marca, useCount, useT } from './ui';
import { ir } from './rota';

function Linha({ s, pos, i }: { s: Sermao; pos: number; i: number }) {
  const t = useT();
  const [ativa, setAtiva] = useState(false);
  const toque = useRef(false);
  const sp = placar(s.sp);
  const cl = placar(s.cl);
  const m = media(s);
  const atraso = 0.15 + i * 0.06;
  const n = useCount(m, 0.6, atraso);
  const abrir = () => ir(`#/sermao/${s.id}/sintese`);

  return (
    <motion.li
      className="rk-item"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={t(0.4, atraso)}
    >
      <button
        type="button"
        className={`rk-linha${ativa ? ' ativa' : ''}`}
        data-sermao={s.id}
        onPointerDown={(e) => (toque.current = e.pointerType === 'touch')}
        onMouseEnter={() => setAtiva(true)}
        onMouseLeave={() => setAtiva(false)}
        onFocus={() => setAtiva(true)}
        onBlur={() => setAtiva(false)}
        onClick={() => {
          // no toque: o 1º toque destaca, o 2º abre
          if (toque.current && !ativa) {
            setAtiva(true);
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
          <motion.span
            className="rk-barra"
            initial={{ width: '0%' }}
            animate={{ width: `${m}%` }}
            transition={t(0.6, atraso)}
          />
          <motion.span
            className="rk-marca"
            initial={{ left: '0%' }}
            animate={{ left: `${sp.pct}%` }}
            transition={t(0.6, atraso + 0.05)}
          >
            <Marca voz="sp" size={12} />
          </motion.span>
          <motion.span
            className="rk-marca"
            initial={{ left: '0%' }}
            animate={{ left: `${cl.pct}%` }}
            transition={t(0.6, atraso + 0.1)}
          >
            <Marca voz="cl" size={12} />
          </motion.span>
        </span>
        <span className="rk-media num">{fmt1(n)}%</span>
        <AnimatePresence initial={false}>
          {ativa && (
            <motion.span
              className="rk-extra num"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={t(0.25)}
            >
              <span className="rk-extra-in">
                <Marca voz="sp" /> Spurgeon {sp.total}/{sp.max} ({fmt0(sp.pct)}%) · <Marca voz="cl" /> Claude{' '}
                {cl.total}/{cl.max} ({fmt0(cl.pct)}%)
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </motion.li>
  );
}

export function Noite({ abrirComoLer }: { abrirComoLer: () => void }) {
  const t = useT();
  return (
    <main className="pagina noite">
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={t(0.5)}>
        <p className="rotulo">Formação ministerial · 3/12/2026</p>
        <h1 className="serif titulo-noite">Uma noite, cinco púlpitos</h1>
        <p className="subtitulo">Tiago 4.13–5.20 · avaliação de Spurgeon e Claude e o retorno dos pastores</p>
      </motion.header>

      <ol className="ranking" aria-label="Ranking">
        {RANKING.map((s, i) => (
          <Linha key={s.id} s={s} pos={i + 1} i={i} />
        ))}
      </ol>

      <motion.p className="rodape-noite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={t(0.4, 0.5)}>
        <button type="button" className="link" onClick={abrirComoLer}>
          Como ler
        </button>
        <span aria-hidden="true"> · </span>
        <button type="button" className="link" onClick={() => ir(`#/sermao/${SERMOES[0].id}/sintese`)}>
          Começar pelo 1º texto
        </button>
      </motion.p>
    </main>
  );
}
