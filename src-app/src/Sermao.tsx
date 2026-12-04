import { Ref, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ABAS, AbaId, BLOCOS, SERMOES, Sermao, TITULO_DESCRITIVO, placar, placarBloco } from './data';
import { Anel, Marca, Md, VOZ_NOME, Voz, useMovimentoReduzido } from './ui';
import { ir } from './rota';

const VOZES: Voz[] = ['sp', 'cl'];

/* ---------- Navegação ---------- */

function Nav({ atual, aba, listaRef }: { atual: number; aba: AbaId; listaRef: Ref<HTMLUListElement> }) {
  const ant = SERMOES[atual - 1];
  const prox = SERMOES[atual + 1];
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
          <ul ref={listaRef} className="pilulas">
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
  return (
    <span className="mini">
      <Marca voz={voz} />
      <span className="sr">{VOZ_NOME[voz]}</span>
      <span className={`mini-trilha${p ? '' : ' tracejada'}`}>
        {p && (
          <span className={`mini-barra mini-${voz}`} style={{ width: `${p.pct}%` }} />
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
            <span className="ponto-cheio" style={{ animationDelay: `${i * 35}ms` }}>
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
      {aberto && (
        <div className="expande">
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
        </div>
      )}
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
            {aberto && (
              <div className="expande">
                <ul className="criterios">
                  {b.criterios.map((_, ci) => (
                    <CriterioLinha key={ci} s={s} k={bi * 4 + ci} />
                  ))}
                </ul>
              </div>
            )}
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
        {vereditos && (
          <div className="expande">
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
          </div>
        )}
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

const PAINEIS = { sintese: Sintese, notas: Notas, pastores: Pastores, ias: Ias, resumo: Resumo };

function mostrarNaFaixa(faixa: HTMLElement, item: HTMLElement) {
  const inicio = item.offsetLeft;
  const fim = inicio + item.offsetWidth;
  const direita = faixa.scrollLeft + faixa.clientWidth;
  if (inicio < faixa.scrollLeft) faixa.scrollLeft = inicio;
  else if (fim > direita) faixa.scrollLeft = fim - faixa.clientWidth;
}

/* ---------- Tela ---------- */

export function SermaoTela({ id, aba, direcao }: { id: string; aba: AbaId; direcao: string }) {
  const reduzir = useMovimentoReduzido();
  const atual = SERMOES.findIndex((x) => x.id === id);
  const s = SERMOES[atual];
  const ant = SERMOES[atual - 1];
  const prox = SERMOES[atual + 1];
  const sp = placar(s.sp);
  const cl = placar(s.cl);
  const toque = useRef<{ x: number; y: number } | null>(null);

  const abas = useRef<HTMLDivElement>(null);
  const pilulas = useRef<HTMLUListElement>(null);
  const painel = useRef<HTMLElement>(null);
  const abaAnterior = useRef({ id, aba });

  useLayoutEffect(() => {
    const lista = abas.current;
    const selecionada = lista?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!lista || !selecionada) return;
    mostrarNaFaixa(lista, selecionada);
    if (lista.contains(document.activeElement)) selecionada.focus({ preventScroll: true });

    const anterior = abaAnterior.current;
    abaAnterior.current = { id, aba };
    if (reduzir || anterior.id !== id || anterior.aba === aba) return;
    const origem = lista.querySelector<HTMLElement>(`#aba-${anterior.aba}`);
    const sublinhado = selecionada.querySelector('.sublinhado');
    if (!origem || !sublinhado?.animate) return;
    const deslocamento = origem.offsetLeft - selecionada.offsetLeft;
    const escala = (origem.offsetWidth - 16) / (selecionada.offsetWidth - 16);
    const transicao = sublinhado.animate(
      [{ transform: `translateX(${deslocamento}px) scaleX(${escala})` }, { transform: 'none' }],
      { duration: 220, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
    return () => transicao.cancel();
  }, [aba, id, reduzir]);

  useLayoutEffect(() => {
    const lista = pilulas.current;
    const selecionada = lista?.querySelector<HTMLElement>('[aria-current="page"]');
    if (lista && selecionada) mostrarNaFaixa(lista, selecionada);
  }, [id]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'ArrowLeft' && ant) ir(`#/sermao/${ant.id}/${aba}`);
      else if (e.key === 'ArrowRight' && prox) ir(`#/sermao/${prox.id}/${aba}`);
      else if (e.key === 'Escape') ir('#/');
      else if (/^[1-5]$/.test(e.key)) {
        if (painel.current?.contains(document.activeElement)) {
          abas.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
        }
        ir(`#/sermao/${s.id}/${ABAS[Number(e.key) - 1].id}`);
      }
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [s, ant, prox, aba]);

  const Painel = PAINEIS[aba];

  return (
    <div
      className="tela-sermao"
      onTouchStart={(e) => {
        toque.current = null;
        if (e.touches.length !== 1 || (e.target as Element).closest('.pilulas, .abas')) return;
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
      <Nav atual={atual} aba={aba} listaRef={pilulas} />
      <main key={id} className={`pagina sermao entra-${direcao}`}>
        <header className="cab">
          <p className="cab-texto">{s.texto}</p>
          <h1 className="serif cab-nome" tabIndex={-1}>{s.nome}</h1>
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
          <p className="faixa">
            Gravação começou ~5 min depois: Introdução e D.C. não gravados. Nota sobre 55.
          </p>
        )}

        <div
          ref={abas}
          className="abas"
          role="tablist"
          aria-label="Abas do sermão"
          onKeyDown={(e) => {
            const atual = ABAS.findIndex((a) => a.id === aba);
            const ultima = ABAS.length - 1;
            const destinos: Record<string, number> = {
              ArrowLeft: (atual + ultima) % ABAS.length,
              ArrowRight: (atual + 1) % ABAS.length,
              Home: 0,
              End: ultima,
            };
            const destino = destinos[e.key];
            if (typeof destino !== 'number' || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            ir(`#/sermao/${id}/${ABAS[destino].id}`);
          }}
        >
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
              {a.id === aba && <span className="sublinhado" aria-hidden="true" />}
            </button>
          ))}
        </div>

        <section
          ref={painel}
          key={aba}
          id="painel"
          role="tabpanel"
          aria-labelledby={`aba-${aba}`}
          data-aba={aba}
          className="painel"
          tabIndex={0}
        >
          <Painel s={s} />
        </section>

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
      </main>
    </div>
  );
}
