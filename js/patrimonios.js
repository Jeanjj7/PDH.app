/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/patrimonios.js
 * Descrição: Serviços de consulta, CRUD e persistência de patrimônios e favoritos
 */

import { supabase, isSupabaseReady } from './supabaseClient.js';
import { getCurrentUser } from './auth.js';
import { PATRIMONIOS_LOCAL, CIDADES_LOCAL, CATEGORIAS_LOCAL } from './data/localSeed.js';
import { FOTOS_EXTRAS } from './data/fotos.js';

const FAVORITOS_LOCAL_KEY = 'PDH_FAVORITOS_LOCAL';

/**
 * Mapeamento de fotografias reais e verificadas dos 23 patrimônios históricos de Pernambuco (CDN com suporte a CORS e alta resolução)
 */
export const FOTOS_PATRIMONIOS = {
    'ba000001-0000-0000-0000-000000000001': 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_2.jpg',
    'ba000001-0000-0000-0000-000000000002': 'Imagens_PDH/02_Praca_do_Marco_Zero/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000003': 'Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000004': 'Imagens_PDH/04_Museu_Cais_do_Sertao/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000005': 'Imagens_PDH/05_Igreja_da_Madre_de_Deus/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000006': 'Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000007': 'Imagens_PDH/07_Teatro_de_Santa_Isabel/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000008': 'Imagens_PDH/08_Sinagoga_Kahal_Zur_Israel/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000009': 'Imagens_PDH/09_Se_de_Olinda/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000010': 'Imagens_PDH/10_Mosteiro_Sao_Bento_Olinda/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000011': 'Imagens_PDH/11_Convento_Sao_Francisco_Olinda/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000012': 'Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000013': 'Imagens_PDH/13_Igreja_Cosme_Damiao_Igarassu/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000014': 'Imagens_PDH/14_Forte_Orange_Itamaraca/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000015': 'Imagens_PDH/15_Forte_Castelo_do_Mar/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000016': 'Imagens_PDH/16_Convento_Santo_Cristo_Ipojuca/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000017': 'Imagens_PDH/17_Igreja_Rosario_Homens_Pretos_Goiana/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000018': 'Imagens_PDH/18_Engenho_Poco_Comprido/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000019': 'Imagens_PDH/19_Casa_Museu_Mestre_Vitalino/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000020': 'Imagens_PDH/20_Castelo_Joao_Capao/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000021': 'Imagens_PDH/21_Theatro_Cinema_Guarany/foto_2.jpg',
    'ba000001-0000-0000-0000-000000000022': 'Imagens_PDH/22_Catedral_Sagrado_Coracao_Petrolina/foto_1.jpg',
    'ba000001-0000-0000-0000-000000000023': 'Imagens_PDH/23_Forte_Nossa_Senhora_dos_Remedios/foto_1.jpg'
};

export const GALERIA_PATRIMONIOS = {
    'ba000001-0000-0000-0000-000000000001': ['Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_2.jpg', 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_3.jpg', 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_1.jpg'],
    'ba000001-0000-0000-0000-000000000002': ['Imagens_PDH/02_Praca_do_Marco_Zero/foto_1.jpg', 'Imagens_PDH/02_Praca_do_Marco_Zero/foto_2.jpg', 'Imagens_PDH/02_Praca_do_Marco_Zero/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000003': ['Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_1.jpg', 'Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_2.jpg', 'Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000004': ['Imagens_PDH/04_Museu_Cais_do_Sertao/foto_1.jpg', 'Imagens_PDH/04_Museu_Cais_do_Sertao/foto_2.jpg', 'Imagens_PDH/04_Museu_Cais_do_Sertao/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000005': ['Imagens_PDH/05_Igreja_da_Madre_de_Deus/foto_1.jpg', 'Imagens_PDH/05_Igreja_da_Madre_de_Deus/foto_2.jpg', 'Imagens_PDH/05_Igreja_da_Madre_de_Deus/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000006': ['Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_1.jpg', 'Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_2.jpg', 'Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000007': ['Imagens_PDH/07_Teatro_de_Santa_Isabel/foto_1.jpg', 'Imagens_PDH/07_Teatro_de_Santa_Isabel/foto_2.jpg', 'Imagens_PDH/07_Teatro_de_Santa_Isabel/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000008': ['Imagens_PDH/08_Sinagoga_Kahal_Zur_Israel/foto_1.jpg', 'Imagens_PDH/08_Sinagoga_Kahal_Zur_Israel/foto_2.jpg', 'Imagens_PDH/08_Sinagoga_Kahal_Zur_Israel/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000009': ['Imagens_PDH/09_Se_de_Olinda/foto_1.jpg', 'Imagens_PDH/09_Se_de_Olinda/foto_2.jpg', 'Imagens_PDH/09_Se_de_Olinda/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000010': ['Imagens_PDH/10_Mosteiro_Sao_Bento_Olinda/foto_1.jpg', 'Imagens_PDH/10_Mosteiro_Sao_Bento_Olinda/foto_2.jpg', 'Imagens_PDH/10_Mosteiro_Sao_Bento_Olinda/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000011': ['Imagens_PDH/11_Convento_Sao_Francisco_Olinda/foto_1.jpg', 'Imagens_PDH/11_Convento_Sao_Francisco_Olinda/foto_2.png', 'Imagens_PDH/11_Convento_Sao_Francisco_Olinda/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000012': ['Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_1.jpg', 'Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_2.jpg', 'Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000013': ['Imagens_PDH/13_Igreja_Cosme_Damiao_Igarassu/foto_1.jpg', 'Imagens_PDH/13_Igreja_Cosme_Damiao_Igarassu/foto_2.jpg', 'Imagens_PDH/13_Igreja_Cosme_Damiao_Igarassu/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000014': ['Imagens_PDH/14_Forte_Orange_Itamaraca/foto_1.jpg', 'Imagens_PDH/14_Forte_Orange_Itamaraca/foto_2.jpg', 'Imagens_PDH/14_Forte_Orange_Itamaraca/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000015': ['Imagens_PDH/15_Forte_Castelo_do_Mar/foto_1.jpg', 'Imagens_PDH/15_Forte_Castelo_do_Mar/foto_2.jpg', 'Imagens_PDH/15_Forte_Castelo_do_Mar/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000016': ['Imagens_PDH/16_Convento_Santo_Cristo_Ipojuca/foto_1.jpg', 'Imagens_PDH/16_Convento_Santo_Cristo_Ipojuca/foto_2.jpg', 'Imagens_PDH/16_Convento_Santo_Cristo_Ipojuca/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000017': ['Imagens_PDH/17_Igreja_Rosario_Homens_Pretos_Goiana/foto_1.jpg', 'Imagens_PDH/17_Igreja_Rosario_Homens_Pretos_Goiana/foto_2.jpg', 'Imagens_PDH/17_Igreja_Rosario_Homens_Pretos_Goiana/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000018': ['Imagens_PDH/18_Engenho_Poco_Comprido/foto_1.jpg', 'Imagens_PDH/18_Engenho_Poco_Comprido/foto_2.jpg', 'Imagens_PDH/18_Engenho_Poco_Comprido/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000019': ['Imagens_PDH/19_Casa_Museu_Mestre_Vitalino/foto_1.jpg', 'Imagens_PDH/19_Casa_Museu_Mestre_Vitalino/foto_2.jpg', 'Imagens_PDH/19_Casa_Museu_Mestre_Vitalino/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000020': ['Imagens_PDH/20_Castelo_Joao_Capao/foto_1.jpg', 'Imagens_PDH/20_Castelo_Joao_Capao/foto_2.jpg', 'Imagens_PDH/20_Castelo_Joao_Capao/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000021': ['Imagens_PDH/21_Theatro_Cinema_Guarany/foto_2.jpg', 'Imagens_PDH/21_Theatro_Cinema_Guarany/foto_3.jpg', 'Imagens_PDH/21_Theatro_Cinema_Guarany/foto_1.jpg'],
    'ba000001-0000-0000-0000-000000000022': ['Imagens_PDH/22_Catedral_Sagrado_Coracao_Petrolina/foto_1.jpg', 'Imagens_PDH/22_Catedral_Sagrado_Coracao_Petrolina/foto_2.jpg', 'Imagens_PDH/22_Catedral_Sagrado_Coracao_Petrolina/foto_3.jpg'],
    'ba000001-0000-0000-0000-000000000023': ['Imagens_PDH/23_Forte_Nossa_Senhora_dos_Remedios/foto_1.jpg', 'Imagens_PDH/23_Forte_Nossa_Senhora_dos_Remedios/foto_2.jpg', 'Imagens_PDH/23_Forte_Nossa_Senhora_dos_Remedios/foto_3.jpg']
};

export const FOTOS_CATEGORIAS = {
    'fortificacoes': 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_1.jpg',
    'templos-religiosos': 'Imagens_PDH/09_Se_de_Olinda/foto_1.jpg',
    'casarios-coloniais': 'Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_1.jpg',
    'pontes': 'Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_1.jpg',
    'museus': 'Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_1.jpg',
    'pracas': 'Imagens_PDH/02_Praca_do_Marco_Zero/foto_1.jpg',
    'geral': 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_1.jpg'
};

/**
 * Resolve a imagem real do ponto histórico diretamente do acervo local
 */
export function resolverFotoPatrimonio(url, id, slugCategoria = 'geral') {
    const isPages = typeof window !== 'undefined' && window.location.pathname.includes('/pages/');
    const prefix = isPages ? '../' : '';

    // Se temos a foto cadastrada no acervo local mapeado por ID
    if (id && FOTOS_PATRIMONIOS[id]) {
        return prefix + FOTOS_PATRIMONIOS[id];
    }

    if (url && typeof url === 'string') {
        const u = url.trim();
        // Preserva uploads do painel administrativo no bucket do Supabase
        if (u.includes('supabase.co/storage')) {
            return u;
        }
        // Suporte direto para Imagens_PDH/ e assets/
        if (u.startsWith('Imagens_PDH/') || u.startsWith('assets/')) {
            return prefix + u;
        }
        if (u.startsWith('../Imagens_PDH/') || u.startsWith('../assets/')) {
            return isPages ? u : u.replace('../', '');
        }
        // Se já for uma URL externa válida (que não seja a wikimedia com erro de hotlink)
        if (u.startsWith('http') && !u.includes('upload.wikimedia.org') && !u.includes('placeholder')) {
            return u;
        }
    }

    // Fallback por categoria temática
    if (slugCategoria && FOTOS_CATEGORIAS[slugCategoria]) {
        return prefix + FOTOS_CATEGORIAS[slugCategoria];
    }

    return prefix + 'assets/img/placeholder-patrimonio.png';
}

/**
 * Normaliza strings para casamento flexível de nomes de patrimônios
 */
export function normalizarNomePatrimonio(str) {
    if (!str) return '';
    return str
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, ' ')
        .trim();
}

/**
 * Verifica se um registro de foto corresponde a um patrimônio histórico
 * Suporta correspondência por ID, slug, nome e palavras-chave
 */
export function matchPatrimonioFoto(fotoItem, p) {
    if (!fotoItem || !p) return false;
    const ref = (fotoItem.patrimonio || '').toString().trim();
    if (!ref) return false;

    // 1. Match por ID exato
    if (p.id_patrimonio && ref.toLowerCase() === p.id_patrimonio.toLowerCase()) {
        return true;
    }

    const refNorm = normalizarNomePatrimonio(ref);
    const nomeNorm = normalizarNomePatrimonio(p.nome);
    const catNorm = normalizarNomePatrimonio(p.slug_categoria || p.categoria);

    if (refNorm === nomeNorm) return true;
    if (nomeNorm.includes(refNorm) || refNorm.includes(nomeNorm)) return true;

    // 2. Match por palavras-chave com mais de 3 letras (ex.: "brennand", "castelo", "cinco", "pontas")
    const refWords = refNorm.split(/\s+/).filter(w => w.length > 3);
    if (refWords.length > 0 && refWords.every(w => nomeNorm.includes(w) || catNorm.includes(w))) {
        return true;
    }

    return false;
}

/**
 * Retorna a lista completa de fotos (até 12 fotos) para a galeria do patrimônio
 * Unifica: Supabase (public.foto) + FOTOS_EXTRAS (js/data/fotos.js) + Imagens_PDH
 */
export function obterGaleriaCompleta(patrimonio) {
    const isPages = typeof window !== 'undefined' && window.location.pathname.includes('/pages/');
    const prefix = isPages ? '../' : '';

    const id = typeof patrimonio === 'string' ? patrimonio : patrimonio?.id_patrimonio;
    const pObj = typeof patrimonio === 'object' ? patrimonio : PATRIMONIOS_LOCAL.find(p => p.id_patrimonio === id);

    const galeria = [];
    const urlsVistas = new Set();

    function formatarUrl(url) {
        if (!url) return '';
        let u = url.trim();

        // 1. Substitui Wikimedia (bloqueada para hotlink/CORS) diretamente pela foto local verificada
        if (u.includes('upload.wikimedia.org') || u.includes('wikimedia.org')) {
            if (id && FOTOS_PATRIMONIOS[id]) {
                return prefix + FOTOS_PATRIMONIOS[id];
            }
            if (pObj?.slug_categoria && FOTOS_CATEGORIAS[pObj.slug_categoria]) {
                return prefix + FOTOS_CATEGORIAS[pObj.slug_categoria];
            }
            return prefix + 'assets/img/placeholder-patrimonio.png';
        }

        // 2. URLs válidas de storage, data-urls ou links externos
        if (u.includes('supabase.co/storage') || u.startsWith('data:image')) {
            return u;
        }

        if (u.startsWith('http')) {
            return u;
        }

        // 3. Caminhos locais
        if (u.startsWith('Imagens_PDH/') || u.startsWith('assets/')) {
            return prefix + u;
        }
        if (u.startsWith('../Imagens_PDH/') || u.startsWith('../assets/')) {
            return isPages ? u : u.replace('../', '');
        }
        return prefix + u;
    }

    function addFoto(url, legenda, alt, credito, isCapa = false) {
        if (!url) return;
        const urlFormatada = formatarUrl(url);
        if (!urlFormatada) return;

        const key = urlFormatada.toLowerCase().replace(/^\.\.\//, '');
        if (urlsVistas.has(key)) return;
        urlsVistas.add(key);

        galeria.push({
            url: urlFormatada,
            legenda: legenda || pObj?.legenda_foto || pObj?.nome || '',
            alt: alt || pObj?.texto_alternativo || `Fotografia oficial de ${pObj?.nome || 'patrimônio'}`,
            credito: credito || pObj?.credito_foto || 'Acervo Público Institucional',
            isCapa: !!isCapa
        });
    }

    // 0. Fotos adicionadas pelo usuário e salvas localmente no navegador
    if (id && typeof localStorage !== 'undefined') {
        try {
            const salvas = JSON.parse(localStorage.getItem('PDH_FOTOS_CUSTOM_' + id) || '[]');
            if (Array.isArray(salvas)) {
                salvas.forEach(f => {
                    addFoto(f.url, f.legenda, f.alt, f.credito, f.isCapa);
                });
            }
        } catch (e) {
            console.warn('Erro ao carregar fotos do localStorage:', e);
        }
    }

    // 1. Fotos cadastradas no Supabase (se houver fotos/foto no objeto)
    const fotosBD = pObj?.fotos || pObj?.foto || [];
    if (Array.isArray(fotosBD) && fotosBD.length > 0) {
        const fotosOrdenadas = [...fotosBD].sort((a, b) => (a.ordem ?? 99) - (b.ordem ?? 99));
        fotosOrdenadas.forEach((f, idx) => {
            let urlFoto = f.url_imagem;
            if (urlFoto && (urlFoto.includes('upload.wikimedia.org') || urlFoto.includes('wikimedia.org')) && id && FOTOS_PATRIMONIOS[id]) {
                urlFoto = FOTOS_PATRIMONIOS[id];
            }
            addFoto(urlFoto, f.legenda, f.texto_alternativo, f.autor_credito, (idx === 0 || f.ordem === 0) && galeria.length === 0);
        });
    }

    // 2. Fotos extras do arquivo js/data/fotos.js (Modo demonstração sem Supabase)
    if (pObj && Array.isArray(FOTOS_EXTRAS)) {
        FOTOS_EXTRAS.forEach(extra => {
            if (matchPatrimonioFoto(extra, pObj)) {
                addFoto(extra.arquivo, extra.legenda, extra.alt, extra.credito, extra.isCapa || false);
            }
        });
    }

    // 3. Foto principal cadastrada (caso ainda não esteja na lista)
    if (pObj?.foto_principal) {
        let fPrinc = pObj.foto_principal;
        if ((fPrinc.includes('upload.wikimedia.org') || fPrinc.includes('wikimedia.org')) && id && FOTOS_PATRIMONIOS[id]) {
            fPrinc = FOTOS_PATRIMONIOS[id];
        }
        addFoto(fPrinc, pObj.legenda_foto, pObj.texto_alternativo, pObj.credito_foto, galeria.length === 0);
    }

    // 4. Fotos da galeria padrão de Imagens_PDH
    if (id && GALERIA_PATRIMONIOS[id]) {
        GALERIA_PATRIMONIOS[id].forEach((fPath, idx) => {
            addFoto(fPath, `${pObj?.nome || 'Monumento'} (Foto ${idx + 1})`, `Fotografia ${idx + 1} de ${pObj?.nome || 'patrimônio'}`, 'Acervo PDH / Domínio Público', false);
        });
    }

    // Garante que haja ao menos uma capa definida
    if (galeria.length > 0 && !galeria.some(f => f.isCapa)) {
        galeria[0].isCapa = true;
    }

    // Retorna até 12 fotos para exibição rápida e responsiva
    return galeria.slice(0, 12);
}

/**
 * Salva uma nova foto adicionada pelo usuário para um patrimônio
 */
export async function salvarFotoPatrimonioUsuario(idPatrimonio, { url, file, legenda, alt, credito, isCapa = false, nomePatrimonio = '' }) {
    let finalUrl = url;

    // Se houver arquivo selecionado, converte para Data URL caso offline ou upload no Supabase se conectado
    if (file) {
        if (isSupabaseReady()) {
            try {
                const ext = file.name.split('.').pop().toLowerCase();
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;
                const filePath = `monumentos/${fileName}`;
                const { error: uploadError } = await supabase.storage.from('patrimonios').upload(filePath, file, { cacheControl: '3600', upsert: false });
                if (!uploadError) {
                    const { data: pubData } = supabase.storage.from('patrimonios').getPublicUrl(filePath);
                    finalUrl = pubData.publicUrl;
                }
            } catch (e) {
                console.warn('Falha no upload para Supabase Storage:', e);
            }
        }

        // Se o upload não tiver retornado URL (offline ou sem autenticação), gera Data URL local instantâneo
        if (!finalUrl || finalUrl === url) {
            try {
                finalUrl = await new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = (e) => resolve(e.target.result);
                    reader.onerror = () => resolve('');
                    reader.readAsDataURL(file);
                });
            } catch (e) {
                console.warn('Erro ao converter imagem em base64:', e);
            }
        }
    }

    // Tenta persistir no Supabase se logado
    if (isSupabaseReady() && finalUrl && !finalUrl.startsWith('data:image')) {
        try {
            await supabase.from('foto').insert([{
                id_patrimonio: idPatrimonio,
                url_imagem: finalUrl,
                legenda: legenda || nomePatrimonio || 'Nova Foto',
                texto_alternativo: alt || `Fotografia de ${nomePatrimonio}`,
                autor_credito: credito || 'Colaborador PDH',
                ordem: isCapa ? 0 : 10
            }]);
        } catch (e) {
            console.warn('Erro ao inserir foto no Supabase:', e);
        }
    }

    // Persiste no localStorage do navegador para carregamento instantâneo
    if (typeof localStorage !== 'undefined' && finalUrl) {
        try {
            const key = 'PDH_FOTOS_CUSTOM_' + idPatrimonio;
            const salvas = JSON.parse(localStorage.getItem(key) || '[]');
            if (isCapa) {
                salvas.forEach(s => s.isCapa = false);
            }
            salvas.unshift({
                url: finalUrl,
                legenda: legenda || nomePatrimonio,
                alt: alt || `Fotografia de ${nomePatrimonio}`,
                credito: credito || 'Colaborador PDH',
                isCapa: !!isCapa
            });
            localStorage.setItem(key, JSON.stringify(salvas));
        } catch (e) {
            console.warn('Erro ao salvar no localStorage:', e);
        }
    }

    return finalUrl;
}

/**
 * Retorna as fotos da galeria em URLs simples (compatibilidade)
 */
export function resolverGaleriaPatrimonio(id, pObj = null) {
    const lista = obterGaleriaCompleta(pObj || id);
    return lista.map(f => f.url);
}


/**
 * Consulta de patrimônios com suporte a filtros, busca e ordenação
 */
export async function getPatrimonios({ search = '', cidade = '', categoria = '', apenasAtivos = true, order = 'relevance' } = {}) {
    if (isSupabaseReady()) {
        try {
            let query = supabase
                .from('patrimonio')
                .select(`
                    id_patrimonio,
                    nome,
                    resumo_historico,
                    fonte_bibliografica,
                    endereco,
                    latitude,
                    longitude,
                    ano_construcao,
                    tombamento,
                    ativo,
                    destaque,
                    cidade:id_cidade (id_cidade, nome, estado),
                    categoria:id_categoria (id_categoria, nome, slug, icone_svg),
                    foto (id_foto, url_imagem, legenda, texto_alternativo, autor_credito, ordem),
                    transporte (id_transporte, modal, itinerario_linhas)
                `);

            if (apenasAtivos) {
                query = query.eq('ativo', true);
            }

            if (search.trim()) {
                query = query.ilike('nome', `%${search.trim()}%`);
            }

            const { data, error } = await query;
            if (error) throw error;

            let resultados = (data || []).map(p => {
                const slugCat = p.categoria?.slug || 'geral';
                const fotoReal = resolverFotoPatrimonio(p.foto?.[0]?.url_imagem, p.id_patrimonio, slugCat);

                return {
                    id_patrimonio: p.id_patrimonio,
                    nome: p.nome,
                    resumo_historico: p.resumo_historico,
                    fonte_bibliografica: p.fonte_bibliografica,
                    endereco: p.endereco,
                    latitude: p.latitude,
                    longitude: p.longitude,
                    ano_construcao: p.ano_construcao,
                    tombamento: p.tombamento,
                    ativo: p.ativo,
                    destaque: p.destaque,
                    cidade: p.cidade?.nome || 'Recife',
                    id_cidade: p.cidade?.id_cidade,
                    categoria: p.categoria?.nome || 'Histórico',
                    id_categoria: p.categoria?.id_categoria,
                    slug_categoria: slugCat,
                    icone_svg: p.categoria?.icone_svg,
                    foto_principal: fotoReal,
                    texto_alternativo: p.foto?.[0]?.texto_alternativo || `Foto de ${p.nome}`,
                    legenda_foto: p.foto?.[0]?.legenda || '',
                    credito_foto: p.foto?.[0]?.autor_credito || '',
                    fotos: p.foto || [],
                    transportes: p.transporte || []
                };
            });

            // Filtros pós-processamento de chave estrangeira caso necessário
            if (cidade) {
                resultados = resultados.filter(p => p.cidade.toLowerCase() === cidade.toLowerCase());
            }
            if (categoria) {
                resultados = resultados.filter(p => p.slug_categoria.toLowerCase() === categoria.toLowerCase() || p.categoria.toLowerCase() === categoria.toLowerCase());
            }

            return aplicarOrdenacao(resultados, order);
        } catch (e) {
            console.warn('Erro ao consultar Supabase, utilizando dados locais:', e);
        }
    }

    // Consulta sobre os dados locais com fotos reais
    let resultados = PATRIMONIOS_LOCAL.map(p => ({
        ...p,
        foto_principal: resolverFotoPatrimonio(p.foto_principal, p.id_patrimonio, p.slug_categoria)
    }));

    if (apenasAtivos) {
        resultados = resultados.filter(p => p.ativo);
    }

    if (search.trim()) {
        const termo = search.trim().toLowerCase();
        resultados = resultados.filter(p => 
            p.nome.toLowerCase().includes(termo) || 
            p.resumo_historico.toLowerCase().includes(termo) ||
            p.cidade.toLowerCase().includes(termo)
        );
    }

    if (cidade) {
        resultados = resultados.filter(p => p.cidade.toLowerCase() === cidade.toLowerCase());
    }

    if (categoria) {
        resultados = resultados.filter(p => 
            p.slug_categoria.toLowerCase() === categoria.toLowerCase() || 
            p.categoria.toLowerCase() === categoria.toLowerCase()
        );
    }

    return aplicarOrdenacao(resultados, order);
}

function aplicarOrdenacao(lista, order) {
    if (order === 'nome-asc') {
        return lista.sort((a, b) => a.nome.localeCompare(b.nome));
    } else if (order === 'nome-desc') {
        return lista.sort((a, b) => b.nome.localeCompare(a.nome));
    } else if (order === 'ano-asc') {
        return lista.sort((a, b) => (a.ano_construcao || 9999) - (b.ano_construcao || 9999));
    } else if (order === 'ano-desc') {
        return lista.sort((a, b) => (b.ano_construcao || 0) - (a.ano_construcao || 0));
    }
    // relevance / destaque
    return lista.sort((a, b) => (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0));
}

/**
 * Consulta de patrimônio por ID com todos os detalhes
 */
export async function getPatrimonioById(id) {
    if (isSupabaseReady()) {
        try {
            const { data, error } = await supabase
                .from('patrimonio')
                .select(`
                    id_patrimonio,
                    nome,
                    resumo_historico,
                    fonte_bibliografica,
                    endereco,
                    latitude,
                    longitude,
                    ano_construcao,
                    tombamento,
                    ativo,
                    destaque,
                    cidade:id_cidade (id_cidade, nome, estado),
                    categoria:id_categoria (id_categoria, nome, slug, icone_svg),
                    foto (id_foto, url_imagem, legenda, texto_alternativo, autor_credito, ordem),
                    transporte (id_transporte, modal, itinerario_linhas)
                `)
                .eq('id_patrimonio', id)
                .single();

            if (!error && data) {
                const slugCat = data.categoria?.slug || 'geral';
                const fotoReal = resolverFotoPatrimonio(data.foto?.[0]?.url_imagem, data.id_patrimonio, slugCat);
                const fotosTratadas = (data.foto || []).map(f => {
                    let u = f.url_imagem;
                    if (u && (u.includes('upload.wikimedia.org') || u.includes('wikimedia.org'))) {
                        u = FOTOS_PATRIMONIOS[data.id_patrimonio] || (FOTOS_CATEGORIAS[slugCat] || 'assets/img/placeholder-patrimonio.png');
                    }
                    return { ...f, url_imagem: u };
                });

                return {
                    id_patrimonio: data.id_patrimonio,
                    nome: data.nome,
                    resumo_historico: data.resumo_historico,
                    fonte_bibliografica: data.fonte_bibliografica,
                    endereco: data.endereco,
                    latitude: data.latitude,
                    longitude: data.longitude,
                    ano_construcao: data.ano_construcao,
                    tombamento: data.tombamento,
                    ativo: data.ativo,
                    destaque: data.destaque,
                    cidade: data.cidade?.nome || 'Recife',
                    categoria: data.categoria?.nome || 'Geral',
                    slug_categoria: slugCat,
                    foto_principal: fotoReal,
                    texto_alternativo: data.foto?.[0]?.texto_alternativo || `Foto de ${data.nome}`,
                    legenda_foto: data.foto?.[0]?.legenda || '',
                    credito_foto: data.foto?.[0]?.autor_credito || '',
                    fotos: fotosTratadas,
                    transportes: data.transporte || []
                };
            }
        } catch (e) {
            console.warn('Erro ao consultar patrimônio no Supabase:', e);
        }
    }

    const local = PATRIMONIOS_LOCAL.find(p => p.id_patrimonio === id);
    if (local) {
        const galeria = obterGaleriaCompleta(local);
        const fotoCapa = galeria.find(f => f.isCapa) || galeria[0];
        return {
            ...local,
            foto_principal: fotoCapa ? fotoCapa.url : resolverFotoPatrimonio(local.foto_principal, local.id_patrimonio, local.slug_categoria),
            texto_alternativo: fotoCapa?.alt || local.texto_alternativo || `Fotografia oficial de ${local.nome}`,
            legenda_foto: fotoCapa?.legenda || local.legenda_foto || local.nome,
            credito_foto: fotoCapa?.credito || local.credito_foto || 'Acervo Público Institucional',
            fotos: galeria.map((g, idx) => ({
                url_imagem: g.url,
                legenda: g.legenda,
                texto_alternativo: g.alt,
                autor_credito: g.credito,
                ordem: g.isCapa ? 0 : (idx + 1)
            }))
        };
    }
    return null;
}

/**
 * Obtém a lista de todas as cidades disponíveis
 */
export async function getCidades() {
    if (isSupabaseReady()) {
        try {
            const { data, error } = await supabase.from('cidade').select('*').order('nome');
            if (!error && data?.length) return data;
        } catch (e) {
            console.warn('Usando cidades locais:', e);
        }
    }
    return CIDADES_LOCAL;
}

/**
 * Obtém a lista de todas as categorias
 */
export async function getCategorias() {
    if (isSupabaseReady()) {
        try {
            const { data, error } = await supabase.from('categoria').select('*').order('nome');
            if (!error && data?.length) return data;
        } catch (e) {
            console.warn('Usando categorias locais:', e);
        }
    }
    return CATEGORIAS_LOCAL;
}

/**
 * Salvar (Inserir ou Atualizar) Patrimônio - Exclusivo Admin (RF08, RF09)
 */
export async function salvarPatrimonio(dados) {
    if (isSupabaseReady()) {
        if (dados.id_patrimonio) {
            const { data, error } = await supabase
                .from('patrimonio')
                .update({
                    nome: dados.nome,
                    resumo_historico: dados.resumo_historico,
                    fonte_bibliografica: dados.fonte_bibliografica,
                    endereco: dados.endereco,
                    latitude: dados.latitude,
                    longitude: dados.longitude,
                    ano_construcao: dados.ano_construcao,
                    tombamento: dados.tombamento,
                    ativo: dados.ativo,
                    id_cidade: dados.id_cidade,
                    id_categoria: dados.id_categoria
                })
                .eq('id_patrimonio', dados.id_patrimonio)
                .select();
            if (error) throw error;

            const idSalvo = dados.id_patrimonio;

            // Sincroniza fotos na tabela public.foto
            const fotosArray = (Array.isArray(dados.fotos) && dados.fotos.length > 0)
                ? dados.fotos
                : (dados.foto_url ? [{ url: dados.foto_url, legenda: dados.nome, texto_alternativo: dados.foto_alt, autor_credito: dados.foto_credito, isCapa: true }] : []);

            if (fotosArray.length > 0) {
                // Remove fotos antigas deste patrimônio para persistir na ordem correta
                await supabase.from('foto').delete().eq('id_patrimonio', idSalvo);

                const registros = fotosArray.map((f, idx) => ({
                    id_patrimonio: idSalvo,
                    url_imagem: f.url,
                    legenda: f.legenda || dados.nome,
                    texto_alternativo: f.texto_alternativo || `Fotografia de ${dados.nome}`,
                    autor_credito: f.autor_credito || dados.foto_credito || 'Curadoria PDH',
                    ordem: f.isCapa ? 0 : (idx + 1)
                }));

                await supabase.from('foto').insert(registros);
            }

            return data[0];
        } else {
            const { data, error } = await supabase
                .from('patrimonio')
                .insert([{
                    nome: dados.nome,
                    resumo_historico: dados.resumo_historico,
                    fonte_bibliografica: dados.fonte_bibliografica,
                    endereco: dados.endereco,
                    latitude: dados.latitude,
                    longitude: dados.longitude,
                    ano_construcao: dados.ano_construcao,
                    tombamento: dados.tombamento,
                    ativo: dados.ativo ?? true,
                    id_cidade: dados.id_cidade,
                    id_categoria: dados.id_categoria
                }])
                .select();
            if (error) throw error;

            const idNovo = data[0]?.id_patrimonio;

            // Sincroniza fotos na tabela public.foto
            const fotosArray = (Array.isArray(dados.fotos) && dados.fotos.length > 0)
                ? dados.fotos
                : (dados.foto_url ? [{ url: dados.foto_url, legenda: dados.nome, texto_alternativo: dados.foto_alt, autor_credito: dados.foto_credito, isCapa: true }] : []);

            if (fotosArray.length > 0 && idNovo) {
                const registros = fotosArray.map((f, idx) => ({
                    id_patrimonio: idNovo,
                    url_imagem: f.url,
                    legenda: f.legenda || dados.nome,
                    texto_alternativo: f.texto_alternativo || `Fotografia de ${dados.nome}`,
                    autor_credito: f.autor_credito || dados.foto_credito || 'Curadoria PDH',
                    ordem: f.isCapa ? 0 : (idx + 1)
                }));

                await supabase.from('foto').insert(registros);
            }

            return data[0];
        }
    }

    // Modo local para teste (sem Supabase)
    const fotosArray = (Array.isArray(dados.fotos) && dados.fotos.length > 0)
        ? dados.fotos
        : (dados.foto_url ? [{ url: dados.foto_url, legenda: dados.nome, texto_alternativo: dados.foto_alt, autor_credito: dados.foto_credito, isCapa: true }] : []);

    const fotoCapa = fotosArray.find(f => f.isCapa) || fotosArray[0];
    const urlCapa = fotoCapa ? fotoCapa.url : (dados.foto_url || '');
    const altCapa = fotoCapa ? fotoCapa.texto_alternativo : (dados.foto_alt || dados.nome);
    const legendaCapa = fotoCapa ? fotoCapa.legenda : dados.nome;
    const creditoCapa = fotoCapa ? fotoCapa.autor_credito : (dados.foto_credito || 'Curadoria PDH');

    if (dados.id_patrimonio) {
        const idx = PATRIMONIOS_LOCAL.findIndex(p => p.id_patrimonio === dados.id_patrimonio);
        if (idx !== -1) {
            PATRIMONIOS_LOCAL[idx] = { 
                ...PATRIMONIOS_LOCAL[idx], 
                ...dados,
                foto_principal: urlCapa || PATRIMONIOS_LOCAL[idx].foto_principal,
                texto_alternativo: altCapa,
                legenda_foto: legendaCapa,
                credito_foto: creditoCapa,
                fotos: fotosArray.map((f, i) => ({
                    url_imagem: f.url,
                    legenda: f.legenda,
                    texto_alternativo: f.texto_alternativo,
                    autor_credito: f.autor_credito,
                    ordem: f.isCapa ? 0 : (i + 1)
                }))
            };
            return PATRIMONIOS_LOCAL[idx];
        }
    } else {
        const novoId = 'p_' + Date.now();
        const novo = {
            id_patrimonio: novoId,
            ...dados,
            foto_principal: urlCapa,
            texto_alternativo: altCapa,
            legenda_foto: legendaCapa,
            credito_foto: creditoCapa,
            fotos: fotosArray.map((f, i) => ({
                url_imagem: f.url,
                legenda: f.legenda,
                texto_alternativo: f.texto_alternativo,
                autor_credito: f.autor_credito,
                ordem: f.isCapa ? 0 : (i + 1)
            }))
        };
        PATRIMONIOS_LOCAL.unshift(novo);
        return novo;
    }
}

/**
 * Inativar ou Ativar Patrimônio (RF10)
 */
export async function toggleAtivoPatrimonio(id, novoStatus) {
    if (isSupabaseReady()) {
        const { error } = await supabase
            .from('patrimonio')
            .update({ ativo: novoStatus })
            .eq('id_patrimonio', id);
        if (error) throw error;
        return true;
    }

    const p = PATRIMONIOS_LOCAL.find(item => item.id_patrimonio === id);
    if (p) {
        p.ativo = novoStatus;
        return true;
    }
    return false;
}

/**
 * Excluir Patrimônio (RF10)
 */
export async function excluirPatrimonio(id) {
    if (isSupabaseReady()) {
        const { error } = await supabase
            .from('patrimonio')
            .delete()
            .eq('id_patrimonio', id);
        if (error) throw error;
        return true;
    }

    const idx = PATRIMONIOS_LOCAL.findIndex(p => p.id_patrimonio === id);
    if (idx !== -1) {
        PATRIMONIOS_LOCAL.splice(idx, 1);
        return true;
    }
    return false;
}

/**
 * Gerenciamento de Favoritos (Requisito Extra)
 */
export async function getFavoritos() {
    const user = await getCurrentUser();
    if (!user) return [];

    if (isSupabaseReady()) {
        try {
            const { data, error } = await supabase
                .from('favorito')
                .select('id_patrimonio')
                .eq('id_usuario', user.id);
            if (!error && data) {
                return data.map(f => f.id_patrimonio);
            }
        } catch (e) {
            console.warn('Erro ao consultar favoritos:', e);
        }
    }

    const saved = localStorage.getItem(`${FAVORITOS_LOCAL_KEY}_${user.id}`);
    return saved ? JSON.parse(saved) : [];
}

export async function toggleFavorito(idPatrimonio) {
    const user = await getCurrentUser();
    if (!user) {
        alert('Faça login para salvar seus patrimônios favoritos.');
        return false;
    }

    const favs = await getFavoritos();
    const jaFavorito = favs.includes(idPatrimonio);

    if (isSupabaseReady()) {
        try {
            if (jaFavorito) {
                await supabase
                    .from('favorito')
                    .delete()
                    .eq('id_usuario', user.id)
                    .eq('id_patrimonio', idPatrimonio);
                return false;
            } else {
                await supabase
                    .from('favorito')
                    .insert([{ id_usuario: user.id, id_patrimonio: idPatrimonio }]);
                return true;
            }
        } catch (e) {
            console.warn('Erro ao salvar favorito no Supabase:', e);
        }
    }

    // Fallback local
    let novos = jaFavorito ? favs.filter(id => id !== idPatrimonio) : [...favs, idPatrimonio];
    localStorage.setItem(`${FAVORITOS_LOCAL_KEY}_${user.id}`, JSON.stringify(novos));
    return !jaFavorito;
}

const VISUALIZADOS_SESSAO_KEY = 'PDH_VISUALIZADOS_SESSAO';
const VISUALIZACOES_LOCAL_KEY = 'PDH_VISUALIZACOES_LOCAL';

/**
 * Registra uma visualização anônima de patrimônio (1x por patrimônio na sessão).
 * Ignora administradores logados e falha em silêncio para não quebrar a página.
 */
export async function registrarVisualizacao(idPatrimonio) {
    if (!idPatrimonio || typeof window === 'undefined') return;

    try {
        let visualizados = [];
        try {
            const salvo = sessionStorage.getItem(VISUALIZADOS_SESSAO_KEY);
            visualizados = salvo ? JSON.parse(salvo) : [];
            if (!Array.isArray(visualizados)) visualizados = [];
        } catch {
            visualizados = [];
        }

        if (visualizados.includes(idPatrimonio)) {
            return;
        }

        const user = await getCurrentUser().catch(() => null);
        if (user?.isAdmin) {
            return;
        }

        try {
            sessionStorage.setItem(VISUALIZADOS_SESSAO_KEY, JSON.stringify([...visualizados, idPatrimonio]));
        } catch {
            // Ignora restrições de sessionStorage
        }

        let registradoNoSupabase = false;
        if (isSupabaseReady()) {
            try {
                const { error } = await supabase.rpc('registrar_visualizacao', {
                    p_patrimonio_id: idPatrimonio
                });
                if (!error) {
                    registradoNoSupabase = true;
                }
            } catch {
                // Silêncio em caso de erro de rede/RPC
            }
        }

        // Fallback local quando offline ou enquanto a função RPC não estiver aplicada
        if (!registradoNoSupabase && typeof localStorage !== 'undefined') {
            try {
                const logLocal = JSON.parse(localStorage.getItem(VISUALIZACOES_LOCAL_KEY) || '[]');
                const lista = Array.isArray(logLocal) ? logLocal : [];
                lista.push({ id: idPatrimonio, visto_em: new Date().toISOString() });
                localStorage.setItem(VISUALIZACOES_LOCAL_KEY, JSON.stringify(lista.slice(-500)));
            } catch {
                // Silêncio em caso de erro de armazenamento
            }
        }
    } catch {
        // Ignora qualquer erro em silêncio
    }
}

/**
 * Consulta o ranking dos patrimônios mais visualizados por período ('semana', 'mes', 'todos')
 */
export async function getPatrimoniosMaisVistos(periodo = 'semana', limite = 6) {
    const periodoNormalizado = ['semana', 'mes', 'todos'].includes(periodo) ? periodo : 'todos';
    const maxItens = Math.max(1, Math.min(Number(limite) || 6, 24));

    if (isSupabaseReady()) {
        try {
            const { data, error } = await supabase.rpc('patrimonios_mais_vistos', {
                p_periodo: periodoNormalizado,
                p_limite: maxItens
            });

            if (!error && Array.isArray(data)) {
                return data.map(item => ({
                    id_patrimonio: item.id_patrimonio,
                    nome: item.nome,
                    cidade: item.cidade || 'Recife',
                    categoria: item.categoria || 'Histórico',
                    slug_categoria: item.slug_categoria || 'geral',
                    foto_principal: resolverFotoPatrimonio(
                        item.foto_principal,
                        item.id_patrimonio,
                        item.slug_categoria || 'geral'
                    ),
                    texto_alternativo: item.texto_alternativo || `Fotografia oficial de ${item.nome}`,
                    visualizacoes: Number(item.visualizacoes) || 0
                }));
            }
        } catch {
            // Cai silenciosamente para o fallback local caso a RPC ainda não exista
        }
    }

    // Fallback local usando registros de visualização armazenados no navegador
    try {
        if (typeof localStorage === 'undefined') return [];
        const logLocal = JSON.parse(localStorage.getItem(VISUALIZACOES_LOCAL_KEY) || '[]');
        if (!Array.isArray(logLocal) || logLocal.length === 0) return [];

        const agora = Date.now();
        const limiteMs = periodoNormalizado === 'semana'
            ? 7 * 24 * 60 * 60 * 1000
            : periodoNormalizado === 'mes'
                ? 30 * 24 * 60 * 60 * 1000
                : Infinity;

        const contagem = new Map();
        logLocal.forEach(entry => {
            if (!entry?.id) return;
            if (limiteMs !== Infinity) {
                const ts = Date.parse(entry.visto_em);
                if (Number.isNaN(ts) || (agora - ts) > limiteMs) return;
            }
            contagem.set(entry.id, (contagem.get(entry.id) || 0) + 1);
        });

        const ativosPorId = new Map(
            PATRIMONIOS_LOCAL
                .filter(p => p.ativo !== false)
                .map(p => [p.id_patrimonio, p])
        );

        return Array.from(contagem.entries())
            .filter(([id, total]) => total > 0 && ativosPorId.has(id))
            .map(([id, total]) => {
                const p = ativosPorId.get(id);
                return {
                    id_patrimonio: p.id_patrimonio,
                    nome: p.nome,
                    cidade: p.cidade || 'Recife',
                    categoria: p.categoria || 'Histórico',
                    slug_categoria: p.slug_categoria || 'geral',
                    foto_principal: resolverFotoPatrimonio(p.foto_principal, p.id_patrimonio, p.slug_categoria),
                    texto_alternativo: p.texto_alternativo || `Fotografia oficial de ${p.nome}`,
                    visualizacoes: total
                };
            })
            .sort((a, b) => b.visualizacoes - a.visualizacoes || a.nome.localeCompare(b.nome))
            .slice(0, maxItens);
    } catch {
        return [];
    }
}
