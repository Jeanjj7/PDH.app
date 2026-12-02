/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/mapa.js
 * Descrição: Inicialização do Mapa Leaflet, Malha IBGE, Cores por Cidade, Legenda, Clusters e Botão Noronha
 */

import { getPatrimonios } from './patrimonios.js';
import { CITY_COLORS, getCityColor, PE_BOUNDS, validarCoordenadas } from './config.js';

export class MapaPDH {
    constructor({ containerId = 'mapa-interativo', sidebarListId = 'mapa-sidebar-list', counterId = 'mapa-contador' } = {}) {
        this.containerId = containerId;
        this.sidebarListId = sidebarListId;
        this.counterId = counterId;
        this.map = null;
        this.clusterGroup = null;
        this.geoJsonLayer = null;
        this.legendControl = null;
        this.userLocationMarker = null;
        this.markersMap = new Map(); // id_patrimonio -> Leaflet Marker
        this.patrimonios = [];
        this.isNoronhaActive = false;
    }

    async init() {
        const container = document.getElementById(this.containerId);
        if (!container) return;

        // 1. Inicializa instância do Leaflet focando em Pernambuco Continental
        this.map = L.map(this.containerId, {
            center: [-8.4, -37.5],
            zoom: 7,
            minZoom: 6,
            maxZoom: 18,
            maxBounds: PE_BOUNDS.maxBounds,
            maxBoundsViscosity: 0.8
        });

        // Enquadra perfeitamente o território continental
        this.map.fitBounds(PE_BOUNDS.continental, { padding: [30, 30] });

        // 2. Camada de Azulejos (Tiles) OpenStreetMap com atribuição visível
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> | PDH UniFAFIRE',
            maxZoom: 19
        }).addTo(this.map);

        // 3. Grupo de Clusters com cor da cidade predominante
        if (typeof L.markerClusterGroup === 'function') {
            this.clusterGroup = L.markerClusterGroup({
                showCoverageOnHover: false,
                maxClusterRadius: 40,
                spiderfyOnMaxZoom: true,
                iconCreateFunction: (cluster) => {
                    const markers = cluster.getAllChildMarkers();
                    const count = cluster.getChildCount();

                    // Identifica a cidade predominante no cluster
                    const cityCounts = {};
                    markers.forEach(m => {
                        const cidade = m.options.cidadeNome || 'Outras';
                        cityCounts[cidade] = (cityCounts[cidade] || 0) + 1;
                    });

                    let cidadePredominante = 'default';
                    let maxCount = 0;
                    for (const [cidade, qtd] of Object.entries(cityCounts)) {
                        if (qtd > maxCount) {
                            maxCount = qtd;
                            cidadePredominante = cidade;
                        }
                    }

                    const clusterBgColor = getCityColor(cidadePredominante);

                    return L.divIcon({
                        html: `
                            <div class="pdh-cluster" style="background-color: ${clusterBgColor}; width: 42px; height: 42px;" role="img" aria-label="Grupo de ${count} patrimônios em ${cidadePredominante}">
                                <span>${count}</span>
                            </div>
                        `,
                        className: 'custom-cluster-icon',
                        iconSize: L.point(42, 42),
                        iconAnchor: [21, 21]
                    });
                }
            });
            this.map.addLayer(this.clusterGroup);
        }

        // 4. Carrega Malha Oficial do IBGE (Pernambuco - UF 26)
        await this.carregarContornoPernambuco();

        // 5. Adiciona Legenda de Cores no Mapa (Recife, Olinda, Outras cidades)
        this.adicionarLegendaCores();

        // 6. Configura controles de Localização e Botão Fernando de Noronha
        this.configurarBotaoLocalizacao();
        this.configurarBotaoNoronha();

        // 7. Carrega os patrimônios iniciais
        await this.atualizarPatrimonios();

        // 8. Recalcula dimensões do Leaflet ao redimensionar ou girar a tela
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (this.map) {
                    this.map.invalidateSize({ animate: false });
                }
            }, 150);
        });
    }

    async carregarContornoPernambuco() {
        try {
            const isPages = window.location.pathname.includes('/pages/');
            const geojsonPath = isPages ? '../js/data/pernambuco.geojson' : 'js/data/pernambuco.geojson';
            
            const response = await fetch(geojsonPath);
            if (!response.ok) throw new Error('Não foi possível carregar GeoJSON oficial do IBGE');
            const data = await response.json();

            this.geoJsonLayer = L.geoJSON(data, {
                style: {
                    color: '#0B2A5B',       // Borda nítida em Azul PDH
                    weight: 2,
                    opacity: 0.85,
                    fillColor: '#0D828A',   // Preenchimento suave em Turquesa Recife
                    fillOpacity: 0.08
                }
            }).addTo(this.map);
        } catch (err) {
            console.info('PDH: Operando sem camada GeoJSON de contorno.', err);
        }
    }

    adicionarLegendaCores() {
        this.legendControl = L.control({ position: 'bottomright' });
        this.legendControl.onAdd = () => {
            const div = L.DomUtil.create('div', 'map-legend-control');
            div.innerHTML = `
                <div class="map-legend-title">Cores por Município</div>
                <div class="map-legend-item">
                    <span class="map-legend-dot" style="background-color: ${CITY_COLORS['Recife']};"></span>
                    <span>Recife</span>
                </div>
                <div class="map-legend-item">
                    <span class="map-legend-dot" style="background-color: ${CITY_COLORS['Olinda']};"></span>
                    <span>Olinda</span>
                </div>
                <div class="map-legend-item">
                    <span class="map-legend-dot" style="background-color: ${CITY_COLORS['default']};"></span>
                    <span>Demais Cidades (PE)</span>
                </div>
            `;
            return div;
        };
        this.legendControl.addTo(this.map);
    }

    async atualizarPatrimonios(filtros = {}) {
        const todos = await getPatrimonios({ ...filtros, apenasAtivos: true });
        
        // Validação preventiva das coordenadas
        this.patrimonios = todos.filter(p => {
            return validarCoordenadas(p.latitude, p.longitude, p.nome);
        });

        this.renderizarMarcadores();
        this.renderizarListaLateral();
        this.atualizarContador();
    }

    renderizarMarcadores() {
        if (this.clusterGroup) {
            this.clusterGroup.clearLayers();
        } else {
            this.markersMap.forEach(m => this.map.removeLayer(m));
        }
        this.markersMap.clear();

        const isPages = window.location.pathname.includes('/pages/');
        const detalhePath = isPages ? 'patrimonio.html' : 'pages/patrimonio.html';
        const placeholderImg = isPages ? '../assets/img/placeholder-patrimonio.png' : 'assets/img/placeholder-patrimonio.png';

        const latLngs = [];

        this.patrimonios.forEach(p => {
            if (!p.latitude || !p.longitude) return;

            const latLng = [p.latitude, p.longitude];
            // Para não desviar o zoom continental para o meio do oceano, só inclui pontos continentais nos bounds
            if (p.cidade !== 'Fernando de Noronha') {
                latLngs.push(latLng);
            }

            // Cor por cidade definida via js/config.js
            const corCidade = getCityColor(p.cidade);
            const iconSvg = p.icone_svg || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>';

            // Marcador acessível com contraste AA e ícone da categoria preservado
            const customIcon = L.divIcon({
                className: 'custom-pdh-icon-wrapper',
                html: `
                    <div class="pdh-marker-icon" 
                         style="background-color: ${corCidade};" 
                         role="img" 
                         aria-label="${p.nome} (${p.cidade}) - Categoria: ${p.categoria}">
                        ${iconSvg}
                    </div>
                `,
                iconSize: [40, 40],
                iconAnchor: [20, 20],
                popupAnchor: [0, -22]
            });

            const marker = L.marker(latLng, {
                icon: customIcon,
                title: `${p.nome} - ${p.cidade}`,
                alt: `Patrimônio ${p.nome} em ${p.cidade}`,
                keyboard: true,
                cidadeNome: p.cidade
            });

            // Card do Popup com botão legível em contraste alto (branco sobre azul escuro) e autoPan ativado
            const popupHtml = `
                <div class="popup-card">
                    <div class="popup-card-img-wrap">
                        <img src="${p.foto_principal || placeholderImg}" 
                             alt="${p.texto_alternativo || `Foto de ${p.nome}`}" 
                             class="popup-card-img" 
                             loading="lazy"
                             onerror="this.onerror=null; this.src='${placeholderImg}';">
                        <span class="badge badge-category popup-card-badge">${p.categoria}</span>
                    </div>
                    <div class="popup-card-body">
                        <div class="popup-card-meta">
                            <span class="badge badge-city">${p.cidade} - PE</span>
                            ${p.ano_construcao ? `<span class="patrimonio-card-year">Ano ${p.ano_construcao}</span>` : ''}
                        </div>
                        <h3 class="popup-card-title">${p.nome}</h3>
                        <p class="popup-card-desc">${p.resumo_historico}</p>
                        <div class="popup-card-footer">
                            <a href="${detalhePath}?id=${p.id_patrimonio}" class="popup-btn-detalhes" aria-label="Ver detalhes de ${p.nome}">
                                Ver detalhes
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
                            </a>
                        </div>
                    </div>
                </div>
            `;

            const isCompactScreen = window.innerWidth <= 480;
            marker.bindPopup(popupHtml, { 
                maxWidth: isCompactScreen ? 260 : 320,
                autoPan: true,
                autoPanPaddingTopLeft: isCompactScreen ? [48, 16] : [50, 30],
                autoPanPaddingBottomRight: isCompactScreen ? [16, 16] : [30, 30]
            });

            if (this.clusterGroup) {
                this.clusterGroup.addLayer(marker);
            } else {
                marker.addTo(this.map);
            }

            this.markersMap.set(p.id_patrimonio, marker);
        });

        // Reenquadra suavemente se houver pontos continentais filtrados
        if (latLngs.length > 0 && !this.isNoronhaActive) {
            const bounds = L.latLngBounds(latLngs);
            this.map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
        }
    }

    renderizarListaLateral() {
        const sidebar = document.getElementById(this.sidebarListId);
        if (!sidebar) return;

        const isPages = window.location.pathname.includes('/pages/');
        const placeholderImg = isPages ? '../assets/img/placeholder-patrimonio.png' : 'assets/img/placeholder-patrimonio.png';
        const mascoteImg = isPages ? '../assets/img/mascote.jpg' : 'assets/img/mascote.jpg';

        if (this.patrimonios.length === 0) {
            sidebar.innerHTML = `
                <div class="empty-state" style="padding: var(--space-6); margin: var(--space-4);">
                    <img src="${mascoteImg}" alt="" class="capivara-mascote-img" width="100" height="118">
                    <h3 class="empty-state-title" style="font-size: 1.15rem;">Nenhum patrimônio encontrado</h3>
                    <p class="empty-state-desc" style="font-size: 0.88rem;">Tente ajustar os filtros por cidade ou categoria.</p>
                </div>
            `;
            return;
        }

        sidebar.innerHTML = this.patrimonios.map(p => {
            return `
                <div class="map-sidebar-item" 
                     data-id="${p.id_patrimonio}" 
                     tabindex="0" 
                     role="button" 
                     aria-label="Selecionar monumento ${p.nome} em ${p.cidade}">
                    <img src="${p.foto_principal || placeholderImg}" 
                         alt="${p.texto_alternativo || `Foto de ${p.nome}`}" 
                         class="map-sidebar-thumb" 
                         loading="lazy"
                         onerror="this.onerror=null; this.src='${placeholderImg}';">
                    <div class="map-sidebar-content">
                        <div style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
                            <span class="badge badge-city badge-city--sm">
                                ${p.cidade}
                            </span>
                            <span class="badge badge-category" style="font-size: 0.7rem; padding: 1px 6px;">
                                ${p.categoria}
                            </span>
                        </div>
                        <h4 class="map-sidebar-title" title="${p.nome}">${p.nome}</h4>
                        <span class="map-sidebar-city">
                            ${p.ano_construcao ? `Ano ${p.ano_construcao}` : 'Patrimônio Histórico'}
                        </span>
                    </div>
                </div>
            `;
        }).join('');

        // Sincronização: hover/focus destaca marcador, clique abre popup
        sidebar.querySelectorAll('.map-sidebar-item').forEach(item => {
            const id = item.getAttribute('data-id');
            const marker = this.markersMap.get(id);

            const destacarMarcador = () => {
                if (marker) {
                    const iconEl = marker.getElement();
                    if (iconEl) iconEl.querySelector('.pdh-marker-icon')?.classList.add('highlight');
                }
            };

            const removerDestaque = () => {
                if (marker) {
                    const iconEl = marker.getElement();
                    if (iconEl) iconEl.querySelector('.pdh-marker-icon')?.classList.remove('highlight');
                }
            };

            item.addEventListener('mouseenter', destacarMarcador);
            item.addEventListener('mouseleave', removerDestaque);
            item.addEventListener('focus', destacarMarcador);
            item.addEventListener('blur', removerDestaque);

            item.addEventListener('click', () => {
                if (marker) {
                    if (this.clusterGroup) {
                        this.clusterGroup.zoomToShowLayer(marker, () => {
                            marker.openPopup();
                        });
                    } else {
                        this.map.setView(marker.getLatLng(), 15);
                        marker.openPopup();
                    }
                }
            });

            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    item.click();
                }
            });
        });
    }

    atualizarContador() {
        const counterEl = document.getElementById(this.counterId);
        if (counterEl) {
            const total = this.patrimonios.length;
            counterEl.textContent = total === 1 ? '1 patrimônio exibido' : `${total} patrimônios exibidos`;
        }
    }

    configurarBotaoNoronha() {
        const btnNoronha = document.getElementById('btn-ver-noronha');
        if (!btnNoronha) return;

        btnNoronha.addEventListener('click', () => {
            if (!this.isNoronhaActive) {
                // Move o mapa para Fernando de Noronha
                this.isNoronhaActive = true;
                this.map.flyTo(PE_BOUNDS.noronha.center, PE_BOUNDS.noronha.zoom, { duration: 1.8 });
                btnNoronha.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/></svg>
                    Ver PE Continental
                `;
                btnNoronha.setAttribute('title', 'Retornar ao território continental de Pernambuco');

                // Abre popup do Forte dos Remédios após o voo
                setTimeout(() => {
                    const noronhaMarker = this.markersMap.get('ba000001-0000-0000-0000-000000000023') || this.markersMap.get('p0000001-0000-0000-0000-000000000023');
                    if (noronhaMarker) {
                        if (this.clusterGroup) {
                            this.clusterGroup.zoomToShowLayer(noronhaMarker, () => noronhaMarker.openPopup());
                        } else {
                            noronhaMarker.openPopup();
                        }
                    }
                }, 1900);
            } else {
                // Retorna ao continente
                this.isNoronhaActive = false;
                this.map.fitBounds(PE_BOUNDS.continental, { padding: [30, 30] });
                btnNoronha.innerHTML = `
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24m5.66 5.66 4.24 4.24"/></svg>
                    Ver Fernando de Noronha
                `;
                btnNoronha.setAttribute('title', 'Visualizar o patrimônio no arquipélago de Fernando de Noronha');
            }
        });
    }

    configurarBotaoLocalizacao() {
        const btnLoc = document.getElementById('btn-minha-localizacao');
        if (!btnLoc) return;

        btnLoc.addEventListener('click', () => {
            if (!('geolocation' in navigator)) {
                alert('A geolocalização não é suportada pelo seu navegador.');
                return;
            }

            btnLoc.disabled = true;
            btnLoc.innerHTML = `<span>Localizando...</span>`;

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    btnLoc.disabled = false;
                    btnLoc.innerHTML = `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="12 8 8 12 12 16 16 12 12 8"/></svg>
                        Minha Localização
                    `;

                    const { latitude, longitude, accuracy } = position.coords;
                    const userPos = [latitude, longitude];

                    if (this.userLocationMarker) {
                        this.map.removeLayer(this.userLocationMarker);
                    }

                    this.userLocationMarker = L.layerGroup([
                        L.circle(userPos, { radius: accuracy / 2, color: '#0D828A', fillOpacity: 0.15 }),
                        L.circleMarker(userPos, { radius: 8, fillColor: '#0D828A', color: '#FFFFFF', weight: 2.5, fillOpacity: 1 })
                            .bindPopup('<b>Você está aqui</b><br><small>Posição aproximada para explorar patrimônios próximos.</small>')
                    ]).addTo(this.map);

                    this.map.setView(userPos, 14, { animate: true });
                },
                (error) => {
                    btnLoc.disabled = false;
                    btnLoc.innerHTML = `
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="12 8 8 12 12 16 16 12 8"/></svg>
                        Minha Localização
                    `;
                    alert('Não foi possível obter sua localização. Verifique as permissões do navegador.');
                },
                { enableHighAccuracy: true, timeout: 8000 }
            );
        });
    }
}
