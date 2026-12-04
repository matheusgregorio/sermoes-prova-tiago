import { RefObject, useEffect } from 'react';

export const ir = (hash: string) => {
  if (window.location.hash !== hash) window.location.hash = hash;
};

/** Fica true depois da primeira troca de tela (na carga inicial não movemos o foco). */
let navegou = false;
export const marcarNavegacao = () => {
  navegou = true;
};

/**
 * Depois de uma troca de tela, o elemento focado costuma ter sumido do DOM e o foco
 * cai no <body>. Leva o foco ao título da nova tela, sem rolar, para quem usa teclado
 * ou leitor de tela não ficar perdido.
 */
export function useFocoAoEntrar(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!navegou) return;
    const a = document.activeElement;
    if (!a || a === document.body) ref.current?.focus({ preventScroll: true });
  }, [ref]);
}
