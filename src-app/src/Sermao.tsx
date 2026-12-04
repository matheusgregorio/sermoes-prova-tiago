import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ABAS, AbaId, BLOCOS, SERMOES, Sermao, TITULO_DESCRITIVO, placar, placarBloco } from './data';
import { Anel, EASE, Marca, Md, VOZ_NOME, Voz, useT } from './ui';
import { ir, useFocoAoEntrar } from './rota';

const VOZES: Voz[] = ['sp', 'cl'];

function Expande({ children, className }: { children: ReactNode; className?: string }) {
  const t = useT();
  return (
    <motion.div
      className={`expande ${className ?? ''}`}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={t(0.3)}
    >
      {children}
    </motion.div>
  );
}

/* ---------- Navegação ---------- */

/**
 * Numa fileira com rolagem horizontal (pílulas e abas no celular), traz o item marcado
 * para a vista só se ele estiver cortado, sem rolar a página.
 */
function centralizar(lista: HTMLElement | null, sel: string, suave: boolean) {
  if (!lista || lista.scrollWidth <= lista.clientWidth) return;
  const el = lista.querySelector<HTMLElement>(sel);
  if (!el) return;
  const margem = 24;
  const ini = el.offsetLeft;
  const fim = ini + el.offsetWidth;
  let alvo: number | null = null;
  if (ini < lista.scrollLeft) alvo = ini - margem;
  else if (fim > lista.scrollLeft + lista.clientWidth) alvo = fim - lista.clientWidth + margem;
  if (alvo === null) return;
  lista.scrollTo({ left: Math.max(0, alvo), behavior: suave ? 'smooth' : 'auto' });
}

function Nav({ atual, aba }: { atual: number; aba: AbaId }) {
  const ant = SERMOES[atual - 1];
  const prox = SERMOES[atual + 1];
  const reduce = useReducedMotion();
  const lista = useRef<HTMLUListElement>(null);
  const primeira = useRef(true);
  useEffect(() => {
    centralizar(lista.current, '[aria-current="page"]', !reduce && !primeira.current);
    primeira.current = false;
  }, [atual, reduce]);
  return (
    <nav className="nav" aria-label="Sermões">
      <div className="nav-in">
        <button type="button" className="link nav-voltar" onClick={() => ir('#/')}>
          ← A noite
        </button>
        <div className="nav-centro">
          <button
            type="button"
            className="seta"
            aria-label={ant ? `anterior: ${ant.nome}` : 'anterior'}
            disabled={!ant}
            onClick={() => ant && ir(`#/sermao/${ant.id}/${aba}`)}
          >
            ‹
          </button>
          <ul className="pilulas" ref={lista}>
            {SERMOES.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  className={`pilula${i === atual ? ' atual' : ''}`}
                  aria-current={i === atual ? 'page' : undefined}
                  onClick={() => ir(`#/sermao/${s.id}/${aba}`)}
                >
                  {s.nome}
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="seta"
            aria-label={prox ? `próximo: ${prox.nome}` : 'próximo'}
            disabled={!prox}
            onClick={() => prox && ir(`#/sermao/${prox.id}/${aba}`)}
          >
            ›
          </button>
        </div>
      </div>
    </nav>
  );
}

/* ---------- Aba 1: Síntese ---------- */

function Sintese({ s }: { s: Sermao }) {
  return (
    <div className="sintese">
      {s.sintese.map((linha) => {
        const m = linha.match(/^([^:]+):\s*(.*)$/);
        const rotulo = m ? m[1] : '';
        const corpo = m ? m[2] : linha;
        return (
          <div className="cartao sintese-linha" key={linha}>
            <span className="sintese-rotulo">{rotulo}</span>
            <p>{corpo}</p>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Aba 2: Notas ---------- */

function MiniBarra({ voz, p }: { voz: Voz; p: { total: number; max: number; pct: number } | null }) {
  const t = useT();
  return (
    <span className="mini">
      <Marca voz={voz} />
      <span className="sr">{VOZ_NOME[voz]}</span>
      <span className={`mini-trilha${p ? '' : ' tracejada'}`}>
        {p && (
          <motion.span
            className={`mini-barra mini-${voz}`}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: p.pct / 100 }}
            transition={t(0.5, 0.1)}
          />
        )}
      </span>
      <span className="mini-num num">{p ? `${p.total}/${p.max}` : 'não gravado'}</span>
    </span>
  );
}

function Pontinhos({ voz, nota }: { voz: Voz; nota: number | null }) {
  if (nota === null) return <span className="nao-gravado">não gravado</span>;
  return (
    <span className="pontinhos" role="img" aria-label={`${VOZ_NOME[voz]} ${nota}/5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span className="ponto" key={i}>
          <Marca voz={voz} vazio />
          {i < nota && (
            <span className="ponto-cheio" style={{ animationDelay: `${50 + i * 60}ms` }}>
              <Marca voz={voz} />
            </span>
          )}
        </span>
      ))}
    </span>
  );
}

function CriterioLinha({ s, k }: { s: Sermao; k: number }) {
  const [aberto, setAberto] = useState(false);
  const c = s.criterios[k];
  const a = s.sp[k];
  const b = s.cl[k];
  const divergem = a !== null && b !== null && Math.abs(a - b) >= 2;
  const just: Record<Voz, string> = { sp: c.spJust, cl: c.clJust };
  return (
    <li className="criterio">
      <button
        type="button"
        className="criterio-linha"
        aria-expanded={aberto}
        onClick={() => setAberto((v) => !v)}
      >
        <span className="criterio-nome">
          {c.nome}
          {divergem && <span className="divergem">divergem</span>}
        </span>
        <span className="criterio-vozes">
          {VOZES.map((v) => (
            <span className="criterio-voz" key={v}>
              <Pontinhos voz={v} nota={v === 'sp' ? a : b} />
            </span>
          ))}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {aberto && (
          <Expande>
            <div className="duas">
              {VOZES.map((v) => (
                <div className={`just just-${v}`} key={v}>
                  <p className="just-voz">
                    <Marca voz={v} /> {VOZ_NOME[v]}
                  </p>
                  <Md text={just[v]} />
                </div>
              ))}
            </div>
          </Expande>
        )}
      </AnimatePresence>
    </li>
  );
}

function Notas({ s }: { s: Sermao }) {
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const [vereditos, setVereditos] = useState(false);
  return (
    <div className="notas">
      {BLOCOS.map((b, bi) => {
        const ps = placarBloco(s.sp, bi);
        const pc = placarBloco(s.cl, bi);
        const dcNaoGravado = b.id === 'conclusao' && s.sp[12] === null;
        const aberto = !!abertos[b.id];
        return (
          <section className="cartao bloco" key={b.id} data-bloco={b.id}>
            <button
              type="button"
              className="bloco-linha"
              aria-expanded={aberto}
              onClick={() => setAbertos((o) => ({ ...o, [b.id]: !o[b.id] }))}
            >
              <span className="bloco-nome serif">
                {b.nome}
                {dcNaoGravado && <span className="nota-lateral"> · D.C. não gravado</span>}
              </span>
              <span className="bloco-barras">
                <MiniBarra voz="sp" p={ps} />
                <MiniBarra voz="cl" p={pc} />
              </span>
              <span className={`chevron${aberto ? ' aberto' : ''}`} aria-hidden="true">
                ⌄
              </span>
            </button>
            <AnimatePresence initial={false}>
              {aberto && (
                <Expande>
                  <ul className="criterios">
                    {b.criterios.map((_, ci) => (
                      <CriterioLinha key={ci} s={s} k={bi * 4 + ci} />
                    ))}
                  </ul>
                </Expande>
              )}
            </AnimatePresence>
          </section>
        );
      })}
      <div className="vereditos-area">
        <button
          type="button"
          className="botao"
          aria-expanded={vereditos}
          onClick={() => setVereditos((v) => !v)}
        >
          Vereditos
        </button>
        <AnimatePresence initial={false}>
          {vereditos && (
            <Expande>
              <div className="duas vereditos">
                {VOZES.map((v) => (
                  <div className={`just just-${v}`} key={v}>
                    <p className="just-voz">
                      <Marca voz={v} /> {VOZ_NOME[v]}
                    </p>
                    <p>{s.vereditos[v]}</p>
                  </div>
                ))}
              </div>
            </Expande>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- Aba 3: Pastores ---------- */

function Pastores({ s }: { s: Sermao }) {
  return (
    <div className="pastores">
      <h2 className="serif aba-titulo">O que os pastores disseram</h2>
      <p className="aba-sub">sem nota</p>
      <div className="duas">
        <div>
          <h3 className="col-titulo">Pontos fortes</h3>
          <ul className="citacoes">
            {s.fortes.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="col-titulo">A melhorar</h3>
          <ul className="citacoes">
            {s.melhorar.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>
      <blockquote className="fecha">
        <h3 className="col-titulo">Pastor que fecha</h3>
        {s.fecha.map((x) => (
          <p className="serif" key={x}>
            {x}
          </p>
        ))}
      </blockquote>
      {s.resp && (
        <p className="resp">
          <span className="col-titulo">Resposta do pregador</span> {s.resp}
        </p>
      )}
    </div>
  );
}

/* ---------- Aba 4: IAs × pastores ---------- */

function Icone({ tipo }: { tipo: 'conv' | 'div' | 'soP' | 'soIA' }) {
  return (
    <svg className="icone" width="40" height="16" viewBox="0 0 40 16" aria-hidden="true">
      {tipo === 'conv' && (
        <>
          <line x1="8" y1="8" x2="32" y2="8" className="fio" />
          <circle cx="8" cy="8" r="4.5" className="f-sp" />
          <path d="M32 3 L37 8 L32 13 L27 8 Z" className="f-cl" />
        </>
      )}
      {tipo === 'div' && (
        <>
          <circle cx="5" cy="8" r="4.5" className="f-sp" />
          <path d="M35 3 L40 8 L35 13 L30 8 Z" className="f-cl" />
        </>
      )}
      {tipo === 'soP' && <line x1="20" y1="1" x2="20" y2="15" className="fio-pastor" />}
      {tipo === 'soIA' && (
        <>
          <circle cx="13" cy="8" r="4.5" className="f-sp" />
          <path d="M26 3 L31 8 L26 13 L21 8 Z" className="f-cl" />
        </>
      )}
    </svg>
  );
}

function Ias({ s }: { s: Sermao }) {
  const grupos = [
    { tipo: 'conv' as const, nome: 'Convergem', itens: s.conv },
    { tipo: 'div' as const, nome: 'Divergem', itens: s.div },
    { tipo: 'soP' as const, nome: 'Só os pastores viram', itens: s.soP },
    { tipo: 'soIA' as const, nome: 'Só as IAs viram', itens: s.soIA },
  ];
  return (
    <div className="ias">
      {grupos.map((g) => (
        <section className="grupo" key={g.tipo}>
          <h3 className="grupo-titulo">
            <Icone tipo={g.tipo} /> {g.nome}
          </h3>
          <ul>
            {g.itens.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/* ---------- Aba 5: Resumo ---------- */

function Resumo({ s }: { s: Sermao }) {
  return (
    <div className="resumo">
      <p className="resumo-texto">{s.resumo}</p>
      <ol className="linha-tempo">
        {s.partes.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
    </div>
  );
}

/* ---------- Abas ---------- */

/**
 * Abas com um único sublinhado que desliza via transform (translateX + scaleX),
 * medido do botão ativo. Substitui o layoutId, que media layout a cada troca e
 * se confundia quando a tela inteira estava deslizando.
 */
function Abas({ s, aba }: { s: Sermao; aba: AbaId }) {
  const lista = useRef<HTMLDivElement>(null);
  const ind = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const montou = useRef(false);

  useLayoutEffect(() => {
    const el = lista.current;
    const i = ind.current;
    if (!el || !i) return;
    const pos = () => {
      const b = el.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!b) return;
      i.style.transform = `translateX(${b.offsetLeft + 8}px) scaleX(${Math.max(0, b.offsetWidth - 16) / 100})`;
    };
    pos();
    centralizar(el, '[aria-selected="true"]', !reduce && montou.current);
    if (!montou.current) {
      // 1ª posição sem transição; depois liga a transição
      requestAnimationFrame(() => i.classList.add('pronto'));
      montou.current = true;
    }
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(pos);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aba, reduce]);

  return (
    <div className="abas" role="tablist" aria-label="Abas do sermão" ref={lista}>
      {ABAS.map((a) => (
        <button
          key={a.id}
          type="button"
          role="tab"
          id={`aba-${a.id}`}
          aria-selected={a.id === aba}
          aria-controls="painel"
          tabIndex={a.id === aba ? 0 : -1}
          className={`aba${a.id === aba ? ' atual' : ''}`}
          onClick={() => ir(`#/sermao/${s.id}/${a.id}`)}
        >
          {a.nome}
        </button>
      ))}
      <span ref={ind} className="sublinhado" aria-hidden="true" />
    </div>
  );
}

function Painel({ s, aba }: { s: Sermao; aba: AbaId }) {
  switch (aba) {
    case 'sintese':
      return <Sintese s={s} />;
    case 'notas':
      return <Notas s={s} />;
    case 'pastores':
      return <Pastores s={s} />;
    case 'ias':
      return <Ias s={s} />;
    case 'resumo':
      return <Resumo s={s} />;
  }
}

/* ---------- Tela ---------- */

/** Conteúdo de um sermão (o que desliza ao trocar de sermão). */
function Conteudo({ s, aba }: { s: Sermao; aba: AbaId }) {
  const t = useT();
  const atual = SERMOES.indexOf(s);
  const ant = SERMOES[atual - 1];
  const prox = SERMOES[atual + 1];
  const sp = placar(s.sp);
  const cl = placar(s.cl);
  const titulo = useRef<HTMLHeadingElement>(null);
  useFocoAoEntrar(titulo);

  return (
    <>
      <header className="cab">
        <p className="cab-texto">{s.texto}</p>
        <h1 ref={titulo} tabIndex={-1} className="serif cab-nome">
          {s.nome}
        </h1>
        <p className="cab-titulo">
          <em>{s.titulo}</em>
          {TITULO_DESCRITIVO.has(s.id) && <span className="descritivo"> (título descritivo)</span>}
        </p>
      </header>

      <div className="aneis">
        <Anel voz="sp" {...sp} />
        <Anel voz="cl" {...cl} />
      </div>

      {sp.max === 55 && (
        <p className="faixa">Gravação começou ~5 min depois: Introdução e D.C. não gravados. Nota sobre 55.</p>
      )}

      <Abas s={s} aba={aba} />

      {/* Troca de aba: só um fade de entrada curto (sem esperar a saída da aba anterior). */}
      <motion.section
        key={aba}
        id="painel"
        role="tabpanel"
        aria-labelledby={`aba-${aba}`}
        data-aba={aba}
        className="painel"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={t(0.18)}
      >
        <Painel s={s} aba={aba} />
      </motion.section>

      <footer className="rodape-sermao">
        {ant ? (
          <button type="button" className="link" onClick={() => ir(`#/sermao/${ant.id}/${aba}`)}>
            ‹ anterior · {ant.nome}
          </button>
        ) : (
          <span />
        )}
        {prox ? (
          <button type="button" className="link" onClick={() => ir(`#/sermao/${prox.id}/${aba}`)}>
            {prox.nome} · próximo ›
          </button>
        ) : (
          <span />
        )}
      </footer>
    </>
  );
}

const topo = () => window.scrollTo?.(0, 0);

export function SermaoTela({ id, aba, dir }: { id: string; aba: AbaId; dir: number }) {
  const reduce = useReducedMotion();
  const atual = SERMOES.findIndex((x) => x.id === id);
  const s = SERMOES[atual];
  const ant = SERMOES[atual - 1];
  const prox = SERMOES[atual + 1];
  const toque = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (document.querySelector('[role="dialog"]')) return;
      const alvo = e.target as HTMLElement | null;
      if (alvo?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowLeft' && ant) ir(`#/sermao/${ant.id}/${aba}`);
      else if (e.key === 'ArrowRight' && prox) ir(`#/sermao/${prox.id}/${aba}`);
      else if (e.key === 'Escape') ir('#/');
      else if (/^[1-5]$/.test(e.key)) ir(`#/sermao/${s.id}/${ABAS[Number(e.key) - 1].id}`);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [s, ant, prox, aba]);

  const dx = reduce ? 0 : 40;

  return (
    <div
      className="tela-sermao"
      onTouchStart={(e) => {
        const alvo = e.target as HTMLElement;
        // sem swipe com vários dedos nem sobre fileiras que rolam na horizontal (pílulas, abas)
        if (e.touches.length !== 1 || alvo.closest('.pilulas, .abas')) {
          toque.current = null;
          return;
        }
        toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchCancel={() => (toque.current = null)}
      onTouchEnd={(e) => {
        const ini = toque.current;
        toque.current = null;
        if (!ini) return;
        const dx = e.changedTouches[0].clientX - ini.x;
        const dy = e.changedTouches[0].clientY - ini.y;
        if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        if (dx < 0 && prox) ir(`#/sermao/${prox.id}/${aba}`);
        if (dx > 0 && ant) ir(`#/sermao/${ant.id}/${aba}`);
      }}
    >
      <Nav atual={atual} aba={aba} />
      <AnimatePresence mode="wait" custom={dir} initial={false} onExitComplete={topo}>
        <motion.main
          key={s.id}
          className="pagina sermao"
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
          <Conteudo s={s} aba={aba} />
        </motion.main>
      </AnimatePresence>
    </div>
  );
}
