import { useLayoutEffect, useRef } from 'react';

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
  const dialogo = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const elemento = dialogo.current;
    if (!aberto || !elemento) return;
    const focoAnterior = document.activeElement;
    elemento.showModal();
    return () => {
      const focoNoDialogo = elemento.contains(document.activeElement) || document.activeElement === document.body;
      elemento.close();
      if (focoNoDialogo && focoAnterior instanceof HTMLElement) focoAnterior.focus({ preventScroll: true });
    };
  }, [aberto, fechar]);

  if (!aberto) return null;
  return (
    <dialog
      ref={dialogo}
      className="camada-fundo"
      aria-labelledby="como-ler-titulo"
      onCancel={(e) => { e.preventDefault(); fechar(); }}
      onClick={(e) => { if (e.target === e.currentTarget) fechar(); }}
    >
      <div className="camada">
        <h2 id="como-ler-titulo" className="serif">Como ler</h2>
        <ul className="avisos">
          {AVISOS.map((a) => <li key={a}>{a}</li>)}
        </ul>
        <button type="button" className="botao" autoFocus onClick={fechar}>Fechar</button>
      </div>
    </dialog>
  );
}
