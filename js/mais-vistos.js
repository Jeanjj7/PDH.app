/* ==============================================================================
   PDH - Portal de Descoberta Histórica
   Arquivo: js/mais-vistos.js
   Descrição: Controlador da seção "Patrimônios Mais Vistos" na página inicial
   ============================================================================== */

import { getPatrimoniosMaisVistos } from './patrimonios.js';
import { getCityColor } from './config.js';

const formatadorNumero = new Intl.NumberFormat('pt-BR');

function escapeHtml(texto) {
    return String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatarVisualizacoes(total) {
    const qtd = Math.max(0, Number(total) || 0);
    const numero = formatadorNumero.format(qtd);
    return qtd === 1 ? `${numero} visualização` : `${numero} visualizações`;
}

function renderSkeletons(container) {
    container.setAttribute('aria-busy', 'true');
    const itens = Array.from({ length: 6 }, (_, idx) => {
        const destaqueClass = idx === 0 ? ' mais-vistos-item--destaque' : '';
        return `
            <li class="mais-vistos-item${destaqueClass}" aria-hidden="true">
                <div class="mais-vistos-card mais-vistos-card--skeleton">
                    <div class="mais-vistos-media mais-vistos-skeleton-box"></div>
                    <div class="mais-vistos-body">
                        <div class="mais-vistos-skeleton-line mais-vistos-skeleton-line--sm"></div>
                        <div class="mais-vistos-skeleton-line mais-vistos-skeleton-line--lg"></div>
                        <div class="mais-vistos-skeleton-line mais-vistos-skeleton-line--md"></div>
                        <div class="mais-vistos-skeleton-btn"></div>
                    </div>
                </div>
            </li>
        `;
    }).join('');

    container.innerHTML = `<ol class="mais-vistos-grid">${itens}</ol>`;
}

function renderEmpty(container) {
    container.setAttribute('aria-busy', 'false');
    container.innerHTML = `
        <div class="mais-vistos-empty" role="status">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
                stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                <circle cx="12" cy="12" r="3" />
            </svg>
            <p class="mais-vistos-empty-title">Ainda não há visualizações registradas.</p>
            <p class="mais-vistos-empty-text">Explore o mapa ou o acervo para começar a descobrir os monumentos de Pernambuco.</p>
        </div>
    `;
}

function renderRanking(container, lista) {
    container.setAttribute('aria-busy', 'false');

    const itensHtml = lista.map((item, idx) => {
        const posicao = idx + 1;
        const destaqueClass = posicao === 1 ? ' mais-vistos-item--destaque' : '';
        const corCidade = getCityColor(item.cidade);
        const nomeSeguro = escapeHtml(item.nome);
        const cidadeSegura = escapeHtml(item.cidade || 'Pernambuco');
        const altSeguro = escapeHtml(item.texto_alternativo || `Fotografia de ${item.nome}`);
        const fotoSegura = escapeHtml(item.foto_principal || 'assets/img/placeholder-patrimonio.png');
        const idSeguro = encodeURIComponent(item.id_patrimonio);
        const viewsTexto = formatarVisualizacoes(item.visualizacoes);

        return `
            <li class="mais-vistos-item${destaqueClass}">
                <article class="mais-vistos-card">
                    <div class="mais-vistos-media">
                        <img src="${fotoSegura}" alt="${altSeguro}" class="mais-vistos-img" loading="lazy"
                            onerror="this.onerror=null; this.src='assets/img/placeholder-patrimonio.png';">
                        <span class="mais-vistos-medalha" aria-hidden="true">#${posicao}</span>
                    </div>
                    <div class="mais-vistos-body">
                        <div class="mais-vistos-meta">
                            <span class="mais-vistos-city" style="background-color: ${corCidade};">
                                ${cidadeSegura}
                            </span>
                            <span class="mais-vistos-views">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                                <span>${viewsTexto}</span>
                            </span>
                        </div>
                        <h3 class="mais-vistos-card-title">
                            <span class="sr-only">${posicao}º lugar: </span>${nomeSeguro}
                        </h3>
                        <a href="pages/patrimonio.html?id=${idSeguro}" class="btn btn-primary mais-vistos-btn">
                            Conhecer
                        </a>
                    </div>
                </article>
            </li>
        `;
    }).join('');

    container.innerHTML = `<ol class="mais-vistos-grid">${itensHtml}</ol>`;
}

/**
 * Inicializa as abas de período e o carregamento do ranking de patrimônios mais vistos
 */
export function initMaisVistos() {
    const secao = document.getElementById('mais-vistos');
    const container = document.getElementById('mais-vistos-conteudo');
    if (!secao || !container) return;

    const abas = Array.from(secao.querySelectorAll('.mais-vistos-tab[data-periodo]'));
    let requisicaoAtual = 0;

    async function carregarPeriodo(periodo) {
        const idReq = ++requisicaoAtual;
        renderSkeletons(container);

        const lista = await getPatrimoniosMaisVistos(periodo, 6);
        if (idReq !== requisicaoAtual) return;

        if (!lista || lista.length === 0) {
            renderEmpty(container);
            return;
        }

        renderRanking(container, lista);
    }

    function ativarAba(abaSelecionada, focar = false) {
        abas.forEach((aba) => {
            const ativa = aba === abaSelecionada;
            aba.classList.toggle('is-active', ativa);
            aba.setAttribute('aria-selected', ativa ? 'true' : 'false');
            aba.setAttribute('tabindex', ativa ? '0' : '-1');
        });
        if (focar) {
            abaSelecionada.focus();
        }
        const periodo = abaSelecionada.dataset.periodo || 'semana';
        carregarPeriodo(periodo);
    }

    abas.forEach((aba, idx) => {
        aba.addEventListener('click', () => {
            if (aba.getAttribute('aria-selected') === 'true') return;
            ativarAba(aba);
        });

        aba.addEventListener('keydown', (e) => {
            let novoIdx = null;
            if (e.key === 'ArrowRight') novoIdx = (idx + 1) % abas.length;
            else if (e.key === 'ArrowLeft') novoIdx = (idx - 1 + abas.length) % abas.length;
            else if (e.key === 'Home') novoIdx = 0;
            else if (e.key === 'End') novoIdx = abas.length - 1;

            if (novoIdx !== null) {
                e.preventDefault();
                ativarAba(abas[novoIdx], true);
            }
        });
    });

    const abaInicial = abas.find((a) => a.getAttribute('aria-selected') === 'true') || abas[0];
    if (abaInicial) {
        carregarPeriodo(abaInicial.dataset.periodo || 'semana');
    } else {
        carregarPeriodo('semana');
    }
}
