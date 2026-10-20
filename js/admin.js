/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/admin.js
 * Descrição: Painel do Curador/Admin (CRUD de patrimônios, moderação de denúncias e segurança)
 */

import { supabase, isSupabaseReady, setSupabaseCredentials } from './supabaseClient.js';
import { checkIsAdmin, getCurrentUser } from './auth.js';
import { 
    getPatrimonios, 
    getCidades, 
    getCategorias, 
    salvarPatrimonio, 
    toggleAtivoPatrimonio, 
    excluirPatrimonio, 
    getPatrimonioById 
} from './patrimonios.js';

export async function initAdminPage() {
    const authContainer = document.getElementById('admin-auth-guard');
    const panelContainer = document.getElementById('admin-panel-content');

    // 1. Verificação de permissões de administrador
    const isAdmin = await checkIsAdmin();
    const user = await getCurrentUser();

    if (!isAdmin) {
        if (authContainer) authContainer.style.display = 'block';
        if (panelContainer) panelContainer.style.display = 'none';
        return;
    }

    if (authContainer) authContainer.style.display = 'none';
    if (panelContainer) panelContainer.style.display = 'block';

    // Exibe identificação do curador logado
    const adminNomeEl = document.getElementById('admin-user-name');
    if (adminNomeEl) adminNomeEl.textContent = `${user.nome} (${user.cargo})`;

    // Elementos de abas
    const tabs = document.querySelectorAll('.admin-tab-btn');
    const tabPanes = document.querySelectorAll('.admin-tab-pane');

    tabs.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            tabs.forEach(t => t.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(targetId)?.classList.add('active');
        });
    });

    // 2. Carrega listas e tabelas
    await carregarTabelaPatrimonios();
    await carregarTabelaDenuncias();
    configurarFormularioPatrimonio();
    configurarAbaConfiguracao();
}

/**
 * Tabela e CRUD de Patrimônios
 */
async function carregarTabelaPatrimonios() {
    const tbody = document.getElementById('tabela-patrimonios-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 20px;">Carregando registros...</td></tr>`;

    // Busca TODOS os patrimônios (ativos e inativos)
    const patrimonios = await getPatrimonios({ apenasAtivos: false });

    if (patrimonios.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 20px;">Nenhum patrimônio cadastrado.</td></tr>`;
        return;
    }

    tbody.innerHTML = patrimonios.map(p => `
        <tr>
            <td>
                <img src="${p.foto_principal || 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?auto=format&fit=crop&w=100&q=80'}" 
                     alt="${p.texto_alternativo || p.nome}" 
                     style="width: 48px; height: 48px; border-radius: var(--radius-sm); object-fit: cover;">
            </td>
            <td>
                <strong>${p.nome}</strong><br>
                <small style="color: var(--color-text-muted);">${p.endereco}</small>
            </td>
            <td>${p.cidade}</td>
            <td><span class="badge badge-category">${p.categoria}</span></td>
            <td>
                <span class="badge ${p.ativo ? 'badge-heritage' : 'badge-status'}">
                    ${p.ativo ? 'Ativo' : 'Inativo'}
                </span>
            </td>
            <td style="font-size: 0.85rem; color: var(--color-text-muted);">
                ${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}
            </td>
            <td>
                <div style="display: flex; gap: 6px;">
                    <button class="btn btn-outline btn-sm btn-editar" data-id="${p.id_patrimonio}" title="Editar">
                        Editar
                    </button>
                    <button class="btn btn-outline btn-sm btn-toggle-ativo" data-id="${p.id_patrimonio}" data-status="${p.ativo}" title="${p.ativo ? 'Inativar' : 'Ativar'}">
                        ${p.ativo ? 'Inativar' : 'Ativar'}
                    </button>
                    <button class="btn btn-danger btn-sm btn-excluir" data-id="${p.id_patrimonio}" title="Excluir">
                        Excluir
                    </button>
                </div>
            </td>
        </tr>
    `).join('');

    // Eventos de Ação
    tbody.querySelectorAll('.btn-editar').forEach(btn => {
        btn.addEventListener('click', () => abrirModalEdicao(btn.getAttribute('data-id')));
    });

    tbody.querySelectorAll('.btn-toggle-ativo').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            const statusAtual = btn.getAttribute('data-status') === 'true';
            await toggleAtivoPatrimonio(id, !statusAtual);
            await carregarTabelaPatrimonios();
        });
    });

    tbody.querySelectorAll('.btn-excluir').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            if (confirm('Tem certeza de que deseja excluir permanentemente este patrimônio histórico?')) {
                await excluirPatrimonio(id);
                await carregarTabelaPatrimonios();
            }
        });
    });
}

/**
 * Modal e Formulário de Cadastro/Edição de Patrimônio
 */
async function configurarFormularioPatrimonio() {
    const modal = document.getElementById('modal-patrimonio');
    const form = document.getElementById('form-patrimonio');
    const btnNovo = document.getElementById('btn-novo-patrimonio');
    const btnFechar = document.getElementById('btn-fechar-modal-patrimonio');

    // Popula selects de Cidade e Categoria
    const selectCidade = document.getElementById('patrimonio-cidade');
    const selectCategoria = document.getElementById('patrimonio-categoria');

    if (selectCidade) {
        const cidades = await getCidades();
        selectCidade.innerHTML = `<option value="">Selecione o Município...</option>` + 
            cidades.map(c => `<option value="${c.id_cidade}">${c.nome} - PE</option>`).join('');
    }

    if (selectCategoria) {
        const categorias = await getCategorias();
        selectCategoria.innerHTML = `<option value="">Selecione a Categoria...</option>` + 
            categorias.map(cat => `<option value="${cat.id_categoria}">${cat.nome}</option>`).join('');
    }

    if (btnNovo && modal) {
        btnNovo.addEventListener('click', () => {
            form.reset();
            document.getElementById('patrimonio-id').value = '';
            document.getElementById('modal-patrimonio-titulo').textContent = 'Cadastrar Novo Patrimônio';
            modal.style.display = 'flex';
        });
    }

    if (btnFechar && modal) {
        btnFechar.addEventListener('click', () => {
            modal.style.display = 'none';
        });
    }

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('patrimonio-id').value;
            const nome = document.getElementById('patrimonio-nome').value.trim();
            const id_cidade = document.getElementById('patrimonio-cidade').value;
            const id_categoria = document.getElementById('patrimonio-categoria').value;
            const resumo_historico = document.getElementById('patrimonio-resumo').value.trim();
            const fonte_bibliografica = document.getElementById('patrimonio-fonte').value.trim();
            const endereco = document.getElementById('patrimonio-endereco').value.trim();
            const latitude = parseFloat(document.getElementById('patrimonio-lat').value);
            const longitude = parseFloat(document.getElementById('patrimonio-lng').value);
            const ano_construcao = parseInt(document.getElementById('patrimonio-ano').value) || null;
            const tombamento = document.getElementById('patrimonio-tombamento').value.trim();
            const foto_url = document.getElementById('patrimonio-foto-url').value.trim();
            const foto_alt = document.getElementById('patrimonio-foto-alt').value.trim();

            // RN03: Validação de campos obrigatórios
            if (!nome || !id_cidade || !id_categoria || isNaN(latitude) || isNaN(longitude) || !resumo_historico || !fonte_bibliografica || !endereco || !foto_url || !foto_alt) {
                alert('Todos os campos marcados com * são obrigatórios (incluindo fonte institucional e foto com texto alternativo para acessibilidade).');
                return;
            }

            try {
                await salvarPatrimonio({
                    id_patrimonio: id || undefined,
                    nome,
                    id_cidade,
                    id_categoria,
                    resumo_historico,
                    fonte_bibliografica,
                    endereco,
                    latitude,
                    longitude,
                    ano_construcao,
                    tombamento,
                    foto_url,
                    foto_alt,
                    ativo: true
                });

                modal.style.display = 'none';
                form.reset();
                await carregarTabelaPatrimonios();
                alert('Patrimônio salvo com sucesso no acervo!');
            } catch (err) {
                console.error('Erro ao salvar patrimônio:', err);
                alert('Erro ao salvar no banco de dados. Verifique suas permissões de administrador.');
            }
        });
    }
}

async function abrirModalEdicao(id) {
    const p = await getPatrimonioById(id);
    if (!p) return;

    const modal = document.getElementById('modal-patrimonio');
    document.getElementById('patrimonio-id').value = p.id_patrimonio;
    document.getElementById('patrimonio-nome').value = p.nome;
    document.getElementById('patrimonio-cidade').value = p.id_cidade || '';
    document.getElementById('patrimonio-categoria').value = p.id_categoria || '';
    document.getElementById('patrimonio-resumo').value = p.resumo_historico;
    document.getElementById('patrimonio-fonte').value = p.fonte_bibliografica;
    document.getElementById('patrimonio-endereco').value = p.endereco;
    document.getElementById('patrimonio-lat').value = p.latitude;
    document.getElementById('patrimonio-lng').value = p.longitude;
    document.getElementById('patrimonio-ano').value = p.ano_construcao || '';
    document.getElementById('patrimonio-tombamento').value = p.tombamento || '';
    document.getElementById('patrimonio-foto-url').value = p.foto_principal || '';
    document.getElementById('patrimonio-foto-alt').value = p.texto_alternativo || '';

    document.getElementById('modal-patrimonio-titulo').textContent = 'Editar Patrimônio Histórico';
    modal.style.display = 'flex';
}

/**
 * Moderação de Denúncias de Vandalismo
 */
async function carregarTabelaDenuncias() {
    const tbody = document.getElementById('tabela-denuncias-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 20px;">Carregando denúncias...</td></tr>`;

    let denuncias = [];

    if (isSupabaseReady()) {
        try {
            const { data, error } = await supabase
                .from('denuncia_vandalismo')
                .select(`
                    id_denuncia,
                    protocolo,
                    descricao_dano,
                    foto_evidencia_url,
                    data_registro,
                    status,
                    patrimonio:id_patrimonio (nome, cidade:id_cidade (nome))
                `)
                .order('data_registro', { ascending: false });

            if (!error && data) {
                denuncias = data.map(d => ({
                    id_denuncia: d.id_denuncia,
                    protocolo: d.protocolo,
                    descricao_dano: d.descricao_dano,
                    foto_evidencia_url: d.foto_evidencia_url,
                    data_registro: d.data_registro,
                    status: d.status,
                    patrimonio_nome: d.patrimonio?.nome || 'Patrimônio não identificado',
                    cidade_nome: d.patrimonio?.cidade?.nome || 'Recife'
                }));
            }
        } catch (e) {
            console.warn('Erro ao buscar denúncias no Supabase:', e);
        }
    } else {
        denuncias = JSON.parse(localStorage.getItem('PDH_DENUNCIAS_LOCAL') || '[]');
    }

    if (denuncias.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 20px;">Nenhuma denúncia pendente de análise no momento.</td></tr>`;
        return;
    }

    tbody.innerHTML = denuncias.map(d => `
        <tr>
            <td><strong>${d.protocolo}</strong></td>
            <td>${new Date(d.data_registro).toLocaleDateString('pt-BR')}</td>
            <td>${d.patrimonio_nome || 'Patrimônio Catalogado'}</td>
            <td style="max-width: 280px; font-size: 0.9rem;">${d.descricao_dano}</td>
            <td>
                ${d.foto_evidencia_url ? `
                    <a href="${d.foto_evidencia_url}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                        Ver Evidência
                    </a>
                ` : '<span style="color: var(--color-text-muted);">Sem foto</span>'}
            </td>
            <td>
                <select class="form-control select-status-denuncia" data-id="${d.id_denuncia}" style="padding: 4px 8px; font-size: 0.85rem;">
                    <option value="Pendente" ${d.status === 'Pendente' ? 'selected' : ''}>Pendente</option>
                    <option value="Em_Analise" ${d.status === 'Em_Analise' ? 'selected' : ''}>Em Análise</option>
                    <option value="Encaminhada" ${d.status === 'Encaminhada' ? 'selected' : ''}>Encaminhada (IPHAN/Fundarpe)</option>
                    <option value="Concluida" ${d.status === 'Concluida' ? 'selected' : ''}>Concluída / Restaurada</option>
                </select>
            </td>
        </tr>
    `).join('');

    tbody.querySelectorAll('.select-status-denuncia').forEach(select => {
        select.addEventListener('change', async (e) => {
            const id = select.getAttribute('data-id');
            const novoStatus = e.target.value;

            if (isSupabaseReady()) {
                await supabase.from('denuncia_vandalismo').update({ status: novoStatus }).eq('id_denuncia', id);
            } else {
                const lista = JSON.parse(localStorage.getItem('PDH_DENUNCIAS_LOCAL') || '[]');
                const item = lista.find(d => d.id_denuncia === id);
                if (item) {
                    item.status = novoStatus;
                    localStorage.setItem('PDH_DENUNCIAS_LOCAL', JSON.stringify(lista));
                }
            }
            alert(`Status do protocolo atualizado para "${novoStatus}".`);
        });
    });
}

/**
 * Aba de Configuração do Supabase
 */
function configurarAbaConfiguracao() {
    const formConfig = document.getElementById('form-config-supabase');
    const inputUrl = document.getElementById('config-supabase-url');
    const inputKey = document.getElementById('config-supabase-key');
    const statusEl = document.getElementById('config-status-msg');

    const saved = localStorage.getItem('PDH_SUPABASE_CONFIG');
    if (saved) {
        const { SUPABASE_URL, SUPABASE_ANON_KEY } = JSON.parse(saved);
        if (inputUrl) inputUrl.value = SUPABASE_URL || '';
        if (inputKey) inputKey.value = SUPABASE_ANON_KEY || '';
    }

    if (formConfig) {
        formConfig.addEventListener('submit', (e) => {
            e.preventDefault();
            const url = inputUrl.value.trim();
            const key = inputKey.value.trim();
            setSupabaseCredentials(url, key);
        });
    }
}
