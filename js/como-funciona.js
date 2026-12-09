/* ==============================================================================
   PDH - Portal de Descoberta Histórica
   Arquivo: js/como-funciona.js
   Descrição: Animação discreta e escalonada de entrada na seção "Como o PDH funciona"
   ============================================================================== */

/**
 * Inicializa a animação escalonada de entrada dos cards da seção "Como o PDH funciona",
 * respeitando a preferência de movimento reduzido do sistema operacional.
 */
export function initComoFuncionaAnimation() {
    const listaPassos = document.querySelector('.como-funciona-steps');
    if (!listaPassos) return;

    const passos = Array.from(listaPassos.querySelectorAll('.como-funciona-step'));
    if (passos.length === 0) return;

    const prefereMovimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefereMovimentoReduzido || !('IntersectionObserver' in window)) {
        passos.forEach((passo) => passo.classList.add('is-visible'));
        return;
    }

    listaPassos.classList.add('is-animated');

    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;

                passos.forEach((passo, indice) => {
                    const atrasoMs = indice * 120;
                    passo.style.transitionDelay = `${atrasoMs}ms`;
                    passo.classList.add('is-visible');

                    // Remove o atraso após a entrada para manter o :hover imediato
                    window.setTimeout(() => {
                        passo.style.transitionDelay = '';
                    }, atrasoMs + 450);
                });

                obs.unobserve(entry.target);
            });
        },
        { threshold: 0.15 }
    );

    observer.observe(listaPassos);
}
