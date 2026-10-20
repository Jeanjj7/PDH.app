/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/filtros.js
 * Descrição: Controle e sincronização de filtros (cidade, categoria, texto e ordenação)
 */

export function setupFiltros({
    searchInputId = 'filtro-busca',
    cidadeSelectId = 'filtro-cidade',
    categoriaSelectId = 'filtro-categoria',
    orderSelectId = 'filtro-ordem',
    btnRecifeId = 'btn-filtro-recife',
    btnOlindaId = 'btn-filtro-olinda',
    btnTodosId = 'btn-filtro-todos',
    contadorId = 'contador-patrimonios',
    onFilterChange = () => {}
} = {}) {
    const searchInput = document.getElementById(searchInputId);
    const cidadeSelect = document.getElementById(cidadeSelectId);
    const categoriaSelect = document.getElementById(categoriaSelectId);
    const orderSelect = document.getElementById(orderSelectId);
    const btnRecife = document.getElementById(btnRecifeId);
    const btnOlinda = document.getElementById(btnOlindaId);
    const btnTodos = document.getElementById(btnTodosId);
    const contador = document.getElementById(contadorId);

    const estadoFiltros = {
        search: '',
        cidade: '',
        categoria: '',
        order: 'relevance'
    };

    let debounceTimer = null;

    const notificarMudanca = () => {
        onFilterChange({ ...estadoFiltros });
    };

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                estadoFiltros.search = e.target.value;
                notificarMudanca();
            }, 250);
        });
    }

    if (cidadeSelect) {
        cidadeSelect.addEventListener('change', (e) => {
            estadoFiltros.cidade = e.target.value;
            atualizarBotoesCidade(estadoFiltros.cidade);
            notificarMudanca();
        });
    }

    if (categoriaSelect) {
        categoriaSelect.addEventListener('change', (e) => {
            estadoFiltros.categoria = e.target.value;
            notificarMudanca();
        });
    }

    if (orderSelect) {
        orderSelect.addEventListener('change', (e) => {
            estadoFiltros.order = e.target.value;
            notificarMudanca();
        });
    }

    // Botão Exclusivo Recife (RF11)
    if (btnRecife) {
        btnRecife.addEventListener('click', () => {
            estadoFiltros.cidade = 'Recife';
            if (cidadeSelect) cidadeSelect.value = 'Recife';
            atualizarBotoesCidade('Recife');
            notificarMudanca();
        });
    }

    // Botão Exclusivo Olinda (RF12)
    if (btnOlinda) {
        btnOlinda.addEventListener('click', () => {
            estadoFiltros.cidade = 'Olinda';
            if (cidadeSelect) cidadeSelect.value = 'Olinda';
            atualizarBotoesCidade('Olinda');
            notificarMudanca();
        });
    }

    // Botão Todos
    if (btnTodos) {
        btnTodos.addEventListener('click', () => {
            estadoFiltros.cidade = '';
            if (cidadeSelect) cidadeSelect.value = '';
            atualizarBotoesCidade('');
            notificarMudanca();
        });
    }

    function atualizarBotoesCidade(cidadeAtiva) {
        const botoes = [btnRecife, btnOlinda, btnTodos].filter(Boolean);
        botoes.forEach(b => b.classList.remove('btn-primary', 'btn-gold'));
        
        if (cidadeAtiva === 'Recife' && btnRecife) {
            btnRecife.classList.add('btn-gold');
        } else if (cidadeAtiva === 'Olinda' && btnOlinda) {
            btnOlinda.classList.add('btn-gold');
        } else if (!cidadeAtiva && btnTodos) {
            btnTodos.classList.add('btn-primary');
        }
    }

    return {
        atualizarContador: (total) => {
            if (contador) {
                const texto = total === 1 ? '1 patrimônio exibido' : `${total} patrimônios exibidos`;
                contador.textContent = texto;
            }
        },
        definirFiltros: (novosFiltros) => {
            Object.assign(estadoFiltros, novosFiltros);
            if (searchInput && novosFiltros.search !== undefined) searchInput.value = novosFiltros.search;
            if (cidadeSelect && novosFiltros.cidade !== undefined) cidadeSelect.value = novosFiltros.cidade;
            if (categoriaSelect && novosFiltros.categoria !== undefined) categoriaSelect.value = novosFiltros.categoria;
            atualizarBotoesCidade(estadoFiltros.cidade);
            notificarMudanca();
        }
    };
}
