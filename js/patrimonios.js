/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/patrimonios.js
 * Descrição: Serviços de consulta, CRUD e persistência de patrimônios e favoritos
 */

import { supabase, isSupabaseReady } from './supabaseClient.js';
import { getCurrentUser } from './auth.js';
import { PATRIMONIOS_LOCAL, CIDADES_LOCAL, CATEGORIAS_LOCAL } from './data/localSeed.js';

const FAVORITOS_LOCAL_KEY = 'PDH_FAVORITOS_LOCAL';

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

            let resultados = (data || []).map(p => ({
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
                slug_categoria: p.categoria?.slug || 'geral',
                icone_svg: p.categoria?.icone_svg,
                foto_principal: p.foto?.[0]?.url_imagem || '',
                texto_alternativo: p.foto?.[0]?.texto_alternativo || `Foto de ${p.nome}`,
                legenda_foto: p.foto?.[0]?.legenda || '',
                credito_foto: p.foto?.[0]?.autor_credito || '',
                fotos: p.foto || [],
                transportes: p.transporte || []
            }));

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

    // Consulta sobre os dados locais
    let resultados = [...PATRIMONIOS_LOCAL];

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
                    slug_categoria: data.categoria?.slug || 'geral',
                    foto_principal: data.foto?.[0]?.url_imagem || '',
                    texto_alternativo: data.foto?.[0]?.texto_alternativo || `Foto de ${data.nome}`,
                    legenda_foto: data.foto?.[0]?.legenda || '',
                    credito_foto: data.foto?.[0]?.autor_credito || '',
                    fotos: data.foto || [],
                    transportes: data.transporte || []
                };
            }
        } catch (e) {
            console.warn('Erro ao consultar patrimônio no Supabase:', e);
        }
    }

    return PATRIMONIOS_LOCAL.find(p => p.id_patrimonio === id) || null;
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

            // Se possuir foto, insere na tabela foto
            if (dados.foto_url && data[0]?.id_patrimonio) {
                await supabase.from('foto').insert([{
                    url_imagem: dados.foto_url,
                    legenda: dados.nome,
                    texto_alternativo: dados.foto_alt || `Fotografia de ${dados.nome}`,
                    autor_credito: dados.foto_credito || 'Curadoria PDH',
                    id_patrimonio: data[0].id_patrimonio
                }]);
            }
            return data[0];
        }
    }

    // Modo local para teste
    if (dados.id_patrimonio) {
        const idx = PATRIMONIOS_LOCAL.findIndex(p => p.id_patrimonio === dados.id_patrimonio);
        if (idx !== -1) {
            PATRIMONIOS_LOCAL[idx] = { ...PATRIMONIOS_LOCAL[idx], ...dados };
            return PATRIMONIOS_LOCAL[idx];
        }
    } else {
        const novo = {
            id_patrimonio: 'p_' + Date.now(),
            ...dados,
            foto_principal: dados.foto_url || '',
            texto_alternativo: dados.foto_alt || dados.nome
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
