import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useT } from './ui';

const AVISOS = [
  'Rubrica: 4 blocos × 4 critérios, notas de 0 a 5, máximo 80.',
  'A Entrega não é avaliada por IA.',
  'Spurgeon e Claude avaliaram de forma independente, sem ver o feedback dos pastores.',
  'Os pastores não deram nota.',
  'Ramon: nota sobre 55; Introdução e D.C. não gravados.',
  'Média do ranking = média das duas porcentagens.',
  'Títulos descritivos: Matheus, Ramon e Widdemberg.',
  'Textos a partir de transcrições automáticas.',
];

export function ComoLer({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const t = useT();
  const reduce = useReducedMotion();
  const botao = useRef<HTMLButtonElement>(null);
  const antes = useRef<Element | null>(null);

  useEffect(() => {
    if (!aberto) return;
    antes.current = document.activeElement;
    botao.current?.focus();
    // trava a rolagem da página por baixo (compensa a largura da barra de rolagem)
    const b = document.body;
    const barra = window.innerWidth - document.documentElement.clientWidth;
    const prev = { overflow: b.style.overflow, paddingRight: b.style.paddingRight };
    b.style.overflow = 'hidden';
    if (barra > 0) b.style.paddingRight = `${barra}px`;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        fechar();
      } else if (e.key === 'Tab') {
        // o único elemento focável é "Fechar": o foco fica preso na camada
        e.preventDefault();
        botao.current?.focus();
      }
    };
    window.addEventListener('keydown', tecla, true);
    return () => {
      window.removeEventListener('keydown', tecla, true);
      b.style.overflow = prev.overflow;
      b.style.paddingRight = prev.paddingRight;
      (antes.current as HTMLElement | null)?.focus?.({ preventScroll: true });
    };
  }, [aberto, fechar]);

  return (
    <AnimatePresence>
      {aberto && (
        <motion.div
          className="camada-fundo"
          onClick={fechar}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={t(0.2)}
        >
          <motion.div
            className="camada"
            role="dialog"
            aria-modal="true"
            aria-labelledby="como-ler-titulo"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: reduce ? 0 : 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : 24 }}
            transition={t(0.3)}
          >
            <h2 id="como-ler-titulo" className="serif">
              Como ler
            </h2>
            <ul className="avisos">
              {AVISOS.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <button ref={botao} type="button" className="botao" onClick={fechar}>
              Fechar
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
