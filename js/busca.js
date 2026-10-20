/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/busca.js
 * Descrição: Lógica da página de busca textual, filtros avançados, ordenação e cards
 */

import { getPatrimonios, getFavoritos, toggleFavorito, getCidades, getCategorias } from './patrimonios.js';
import { setupFiltros } from './filtros.js';

export async function initBuscaPage() {
    const gridEl = document.getElementById('grid-resultados');
    const cidadeSelect = document.getElementById('filtro-cidade');
    const categoriaSelect = document.getElementById('filtro-categoria');
    const contadorEl = document.getElementById('contador-patrimonios');

    // Popula selects dinamicamente
    if (cidadeSelect) {
        const cidades = await getCidades();
        cidades.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.nome;
            opt.textContent = `${c.nome} (${c.estado || 'PE'})`;
            cidadeSelect.appendChild(opt);
        });
    }

    if (categoriaSelect) {
        const categorias = await getCategorias();
        categorias.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.slug || cat.nome;
            opt.textContent = cat.nome;
            categoriaSelect.appendChild(opt);
        });
    }

    // Lê parâmetros da URL
    const urlParams = new URLSearchParams(window.location.search);
    const termoInicial = urlParams.get('q') || '';
    const cidadeInicial = urlParams.get('cidade') || '';
    const categoriaInicial = urlParams.get('categoria') || '';

    let favoritosIds = await getFavoritos();

    async function carregarResultados(filtros) {
        if (gridEl) {
            gridEl.innerHTML = `
                <div class="skeleton" style="height: 320px; border-radius: var(--radius-lg);"></div>
                <div class="skeleton" style="height: 320px; border-radius: var(--radius-lg);"></div>
                <div class="skeleton" style="height: 320px; border-radius: var(--radius-lg);"></div>
            `;
        }

        const resultados = await getPatrimonios({ ...filtros, apenasAtivos: true });

        if (contadorEl) {
            contadorEl.textContent = resultados.length === 1 
                ? '1 patrimônio encontrado' 
                : `${resultados.length} patrimônios encontrados`;
        }

        if (!gridEl) return;

        if (resultados.length === 0) {
            gridEl.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <svg class="capivara-mascote" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <ellipse cx="50" cy="55" rx="35" ry="25" fill="#B84A28" opacity="0.8"/>
                        <circle cx="70" cy="40" r="16" fill="#C69214"/>
                        <circle cx="76" cy="38" r="3" fill="#122B49"/>
                        <circle cx="75" cy="48" r="4" fill="#122B49"/>
                        <ellipse cx="68" cy="28" rx="4" ry="7" fill="#B84A28"/>
                    </svg>
                    <h3 class="empty-state-title">Nenhum patrimônio encontrado</h3>
                    <p class="empty-state-desc">Não encontramos monumentos para os critérios pesquisados. Tente buscar por outros termos ou limpar os filtros.</p>
                    <button id="btn-limpar-filtros" class="btn btn-outline">Limpar Filtros</button>
                </div>
            `;
            document.getElementById('btn-limpar-filtros')?.addEventListener('click', () => {
                filtrosController.definirFiltros({ search: '', cidade: '', categoria: '', order: 'relevance' });
            });
            return;
        }

        gridEl.innerHTML = resultados.map(p => {
            const isFav = favoritosIds.includes(p.id_patrimonio);
            const isPages = window.location.pathname.includes('/pages/');
            const detalhePath = isPages ? 'patrimonio.html' : 'pages/patrimonio.html';

            return `
                <article class="patrimonio-card" data-id="${p.id_patrimonio}">
                    <div class="patrimonio-card-media">
                        <img src="${p.foto_principal || 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80'}" 
                             alt="${p.texto_alternativo || `Foto de ${p.nome}`}" 
                             class="patrimonio-card-img" 
                             loading="lazy">
                        <div class="patrimonio-card-badges">
                            <span class="badge badge-category">${p.categoria}</span>
                            <button class="patrimonio-fav-btn ${isFav ? 'active' : ''}" 
                                    data-fav-id="${p.id_patrimonio}"
                                    aria-label="${isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                            </button>
                        </div>
                    </div>
                    <div class="patrimonio-card-body">
                        <div class="patrimonio-card-meta">
                            <span class="badge badge-city">${p.cidade} - PE</span>
                            ${p.ano_construcao ? `<span>• Ano ${p.ano_construcao}</span>` : ''}
                        </div>
                        <h3 class="patrimonio-card-title">
                            <a href="${detalhePath}?id=${p.id_patrimonio}">${p.nome}</a>
                        </h3>
                        <p class="patrimonio-card-summary">${p.resumo_historico}</p>
                        <div class="patrimonio-card-footer">
                            <span style="font-size: 0.8rem; color: var(--color-gold-dark); font-weight: 600;">
                                ${p.tombamento ? p.tombamento : 'Patrimônio Catalogado'}
                            </span>
                            <a href="${detalhePath}?id=${p.id_patrimonio}" class="btn btn-outline btn-sm">
                                Explorar
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
                            </a>
                        </div>
                    </div>
                </article>
            `;
        }).join('');

        // Eventos de favoritar
        gridEl.querySelectorAll('.patrimonio-fav-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const id = btn.getAttribute('data-fav-id');
                const agoraFavorito = await toggleFavorito(id);
                btn.classList.toggle('active', agoraFavorito);
                btn.querySelector('svg').setAttribute('fill', agoraFavorito ? 'currentColor' : 'none');
                favoritosIds = await getFavoritos();
            });
        });
    }

    const filtrosController = setupFiltros({
        searchInputId: 'filtro-busca',
        cidadeSelectId: 'filtro-cidade',
        categoriaSelectId: 'filtro-categoria',
        orderSelectId: 'filtro-ordem',
        btnRecifeId: 'btn-filtro-recife',
        btnOlindaId: 'btn-filtro-olinda',
        btnTodosId: 'btn-filtro-todos',
        contadorId: 'contador-patrimonios',
        onFilterChange: carregarResultados
    });

    // Inicia com os filtros da URL se houver
    filtrosController.definirFiltros({
        search: termoInicial,
        cidade: cidadeInicial,
        categoria: categoriaInicial
    });
}
