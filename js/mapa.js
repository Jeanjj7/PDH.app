/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/mapa.js
 * Descrição: Inicialização do Mapa Leaflet do Estado de Pernambuco, GeoJSON, Clusters e Marcadores
 */

import { getPatrimonios } from './patrimonios.js';

// Coordenadas canônicas do Estado de Pernambuco
const PE_CENTER = [-8.4, -37.9];
const PE_ZOOM_INIT = 7;
const PE_BOUNDS = [
    [-9.5, -41.4], // SW: Fronteira Petrolina/Afrânio/Bahia
    [-7.2, -34.8]  // NE: Litoral Norte / Goiana / Itamaracá
];
const PE_MAX_BOUNDS = [
    [-11.5, -43.5],
    [-5.0, -32.0]
];

export class MapaPDH {
    constructor({ containerId = 'mapa-interativo', sidebarListId = 'mapa-sidebar-list', counterId = 'mapa-contador' } = {}) {
        this.containerId = containerId;
        this.sidebarListId = sidebarListId;
        this.counterId = counterId;
        this.map = null;
        this.clusterGroup = null;
        this.geoJsonLayer = null;
        this.userLocationMarker = null;
        this.markersMap = new Map(); // id_patrimonio -> Leaflet Marker
        this.patrimonios = [];
    }

    async init() {
        const container = document.getElementById(this.containerId);
        if (!container) return;

        // 1. Inicializa instância do Leaflet
        this.map = L.map(this.containerId, {
            center: PE_CENTER,
            zoom: PE_ZOOM_INIT,
            minZoom: 6,
            maxZoom: 18,
            maxBounds: PE_MAX_BOUNDS,
            maxBoundsViscosity: 0.8
        });

        // Enquadramento de Pernambuco ao abrir
        this.map.fitBounds(PE_BOUNDS, { padding: [20, 20] });

        // 2. Camada de Azulejos (Tiles) OpenStreetMap com atribuição visível
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> colaboradores | PDH UniFAFIRE',
            maxZoom: 19
        }).addTo(this.map);

        // 3. Grupo de Clusters (leaflet.markercluster)
        if (typeof L.markerClusterGroup === 'function') {
            this.clusterGroup = L.markerClusterGroup({
                showCoverageOnHover: false,
                maxClusterRadius: 40,
                spiderfyOnMaxZoom: true,
                iconCreateFunction: (cluster) => {
                    const count = cluster.getChildCount();
                    return L.divIcon({
                        html: `<div><span>${count}</span></div>`,
                        className: 'marker-cluster marker-cluster-small',
                        iconSize: L.point(40, 40)
                    });
                }
            });
            this.map.addLayer(this.clusterGroup);
        }

        // 4. Carrega contorno do Estado de Pernambuco via GeoJSON local
        await this.carregarContornoPernambuco();

        // 5. Configura botão de geolocalização acessível (LGPD)
        this.configurarBotaoLocalizacao();

        // 6. Carrega os patrimônios iniciais
        await this.atualizarPatrimonios();
    }

    async carregarContornoPernambuco() {
        try {
            // Caminho relativo adaptativo
            const isPages = window.location.pathname.includes('/pages/');
            const geojsonPath = isPages ? '../js/data/pernambuco.geojson' : 'js/data/pernambuco.geojson';
            
            const response = await fetch(geojsonPath);
            if (!response.ok) throw new Error('Não foi possível carregar GeoJSON de Pernambuco');
            const data = await response.json();

            this.geoJsonLayer = L.geoJSON(data, {
                style: {
                    color: '#122B49',       // Borda em Azul PDH
                    weight: 2.5,
                    opacity: 0.9,
                    fillColor: '#0D828A',   // Preenchimento em Turquesa Recife
                    fillOpacity: 0.08
                }
            }).addTo(this.map);
        } catch (err) {
            console.info('PDH: Operando sem camada GeoJSON de contorno.', err);
        }
    }

    async atualizarPatrimonios(filtros = {}) {
        this.patrimonios = await getPatrimonios({ ...filtros, apenasAtivos: true });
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

        const latLngs = [];

        this.patrimonios.forEach(p => {
            if (!p.latitude || !p.longitude) return;

            const latLng = [p.latitude, p.longitude];
            latLngs.push(latLng);

            // Ícone estilizado com SVG por categoria
            const categoriaSlug = p.slug_categoria || 'geral';
            const iconSvg = p.icone_svg || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>';

            const customIcon = L.divIcon({
                className: 'custom-pdh-icon-wrapper',
                html: `
                    <div class="pdh-marker-icon pdh-marker-${categoriaSlug}" role="img" aria-label="Marcador: ${p.nome} - Categoria ${p.categoria}">
                        ${iconSvg}
                    </div>
                `,
                iconSize: [38, 38],
                iconAnchor: [19, 19],
                popupAnchor: [0, -20]
            });

            // Marcador acessível por teclado
            const marker = L.marker(latLng, {
                icon: customIcon,
                title: `${p.nome} (${p.cidade})`,
                alt: `Patrimônio histórico ${p.nome} em ${p.cidade}`,
                keyboard: true
            });

            // Conteúdo do Popup (com foto, alt, resumo e link para detalhes)
            const popupHtml = `
                <div class="popup-card">
                    <div class="popup-card-img-wrap">
                        <img src="${p.foto_principal || 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=600&q=80'}" 
                             alt="${p.texto_alternativo || `Foto de ${p.nome}`}" 
                             class="popup-card-img" 
                             loading="lazy">
                        <span class="badge badge-category popup-card-badge">${p.categoria}</span>
                    </div>
                    <div class="popup-card-body">
                        <span class="popup-card-city">${p.cidade} - PE</span>
                        <h4 class="popup-card-title">${p.nome}</h4>
                        <p class="popup-card-desc">${p.resumo_historico}</p>
                        <div class="popup-card-footer">
                            <a href="${detalhePath}?id=${p.id_patrimonio}" class="btn btn-primary btn-sm" style="width: 100%;">
                                Ver detalhes
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14m-7-7 7 7-7 7"/></svg>
                            </a>
                        </div>
                    </div>
                </div>
            `;

            marker.bindPopup(popupHtml, { maxWidth: 300 });

            if (this.clusterGroup) {
                this.clusterGroup.addLayer(marker);
            } else {
                marker.addTo(this.map);
            }

            this.markersMap.set(p.id_patrimonio, marker);
        });

        // Reenquadra o mapa suavemente se houver pontos filtrados
        if (latLngs.length > 0) {
            const bounds = L.latLngBounds(latLngs);
            this.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
        }
    }

    renderizarListaLateral() {
        const sidebar = document.getElementById(this.sidebarListId);
        if (!sidebar) return;

        if (this.patrimonios.length === 0) {
            sidebar.innerHTML = `
                <div class="empty-state" style="padding: var(--space-6); margin: var(--space-4);">
                    <svg class="capivara-mascote" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <ellipse cx="50" cy="55" rx="35" ry="25" fill="#B84A28" opacity="0.8"/>
                        <circle cx="70" cy="40" r="16" fill="#C69214"/>
                        <circle cx="76" cy="38" r="3" fill="#122B49"/>
                        <circle cx="75" cy="48" r="4" fill="#122B49"/>
                        <ellipse cx="68" cy="28" rx="4" ry="7" fill="#B84A28"/>
                    </svg>
                    <h4 style="font-size: 1.1rem; color: var(--color-primary);">Nenhum patrimônio encontrado</h4>
                    <p style="font-size: 0.85rem; color: var(--color-text-muted);">Tente ajustar os filtros ou a busca.</p>
                </div>
            `;
            return;
        }

        const isPages = window.location.pathname.includes('/pages/');
        const detalhePath = isPages ? 'patrimonio.html' : 'pages/patrimonio.html';

        sidebar.innerHTML = this.patrimonios.map(p => `
            <div class="map-sidebar-item" 
                 data-id="${p.id_patrimonio}" 
                 tabindex="0" 
                 role="button" 
                 aria-label="Selecionar monumento ${p.nome} em ${p.cidade}">
                <img src="${p.foto_principal || 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=200&q=80'}" 
                     alt="${p.texto_alternativo || `Foto de ${p.nome}`}" 
                     class="map-sidebar-thumb" 
                     loading="lazy">
                <div class="map-sidebar-content">
                    <span class="badge badge-category" style="align-self: flex-start; font-size: 0.7rem; padding: 2px 6px;">${p.categoria}</span>
                    <h5 class="map-sidebar-title">${p.nome}</h5>
                    <span class="map-sidebar-city">${p.cidade} • ${p.ano_construcao ? p.ano_construcao : 'Histórico'}</span>
                </div>
            </div>
        `).join('');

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

                    // Marcador visual da posição do usuário (sem armazenar dados - LGPD)
                    this.userLocationMarker = L.layerGroup([
                        L.circle(userPos, { radius: accuracy / 2, color: '#0D828A', fillOpacity: 0.15 }),
                        L.circleMarker(userPos, { radius: 8, fillColor: '#0D828A', color: '#FFFFFF', weight: 2, fillOpacity: 1 })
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
