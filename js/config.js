/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/config.js
 * Descrição: Configurações unificadas do sistema, mapeamento de cores por cidade e validação de limites territoriais
 */

// 1. CORES POR CIDADE (RNF07 - Arquitetura expansível sem alterar a lógica do mapa)
export const CITY_COLORS = {
    'Recife': '#0B2A5B',   // Azul escuro canônico para Recife
    'Olinda': '#14532D',   // Verde escuro histórico para Olinda
    'default': '#B84A28'   // Terracota Colonial para demais cidades de Pernambuco
};

/**
 * Retorna a cor associada a uma cidade
 * @param {string} cidade Nome do município
 * @returns {string} Código hexadecimal da cor
 */
export function getCityColor(cidade) {
    if (!cidade) return CITY_COLORS['default'];
    return CITY_COLORS[cidade] || CITY_COLORS['default'];
}

// 2. LIMITES TERRITORIAIS OFICIAIS DE PERNAMBUCO
export const PE_BOUNDS = {
    // Território continental de Pernambuco para enquadramento inicial preciso
    continental: [
        [-9.5, -41.4], // SW: Divisa com Bahia e Piauí (Petrolina / Afrânio)
        [-7.2, -34.8]  // NE: Litoral Norte (Itamaracá / Goiana)
    ],
    // Arquipélago de Fernando de Noronha (território insular)
    noronha: {
        center: [-3.847520, -32.411130],
        zoom: 14
    },
    // Limites máximos de navegação permitidos
    maxBounds: [
        [-11.5, -43.5],
        [-3.0, -31.5]
    ]
};

/**
 * Validação rigorosa de coordenadas nos limites do Estado de Pernambuco
 * Identifica pontos no mar ou invertidos e registra no console.
 * @param {number} lat Latitude
 * @param {number} lng Longitude
 * @param {string} nome Nome do patrimônio para log
 * @returns {boolean} True se dentro dos limites válidos
 */
export function validarCoordenadas(lat, lng, nome = '') {
    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) {
        console.warn(`[PDH Alerta de Coordenadas] O patrimônio "${nome}" possui coordenadas inválidas ou não numéricas: Lat=${lat}, Lng=${lng}`);
        return false;
    }

    // Exceção territorial insular documentada: Fernando de Noronha (aprox. -3.85, -32.42)
    const isNoronha = (lat >= -4.0 && lat <= -3.7 && lng >= -32.5 && lng <= -32.3);

    // Limites oficiais do território continental de Pernambuco:
    // Latitude entre -9.5 e -7.2 | Longitude entre -41.4 e -34.8
    const isContinental = (lat >= -9.5 && lat <= -7.2 && lng >= -41.4 && lng <= -34.8);

    if (isNoronha || isContinental) {
        return true;
    }

    console.warn(`[PDH Alerta de Coordenadas] O patrimônio "${nome}" está fora dos limites territoriais oficiais de Pernambuco! Lat=${lat}, Lng=${lng}. Verifique se as coordenadas estão invertidas ou sem sinal negativo.`);
    return false;
}
