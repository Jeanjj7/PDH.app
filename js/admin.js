/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/admin.js
 * Descrição: Painel do Curador/Admin (CRUD de patrimônios, moderação de denúncias, upload no Storage e segurança)
 */

import { supabase, isSupabaseReady, setSupabaseCredentials } from './supabaseClient.js';
import { getCurrentUser, signOut, onAuthSessionChange } from './auth.js';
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
    const loadingEl = document.getElementById('admin-loading');
    const panelContainer = document.getElementById('admin-panel-content');

    // 1. Requisito 6: Demonstração / Supabase não configurado
    if (!isSupabaseReady()) {
        window.location.replace('login.html');
        return;
    }

    // 2. Requisito 4: Proteção do Painel
    // Verifica sessão e papel de admin na tabela administrador com ativo = true
    try {
        const user = await getCurrentUser();

        // Se não houver sessão ou não for admin ativo, redireciona para o login ANTES de renderizar dados
        if (!user || !user.isAdmin) {
            window.location.replace('login.html');
            return;
        }

        // Sessão de admin validada: exibe painel e oculta loading
        if (loadingEl) loadingEl.style.display = 'none';
        if (panelContainer) panelContainer.style.display = 'block';

        // Identificação do curador logado
        const adminNomeEl = document.getElementById('admin-user-name');
        if (adminNomeEl) {
            adminNomeEl.textContent = `${user.nome} (${user.cargo})`;
        }

        // Botão Sair no cabeçalho do painel
        const btnLogout = document.getElementById('btn-admin-logout');
        if (btnLogout) {
            btnLogout.addEventListener('click', (e) => {
                e.preventDefault();
                signOut();
            });
        }

        // Expiração de sessão: escuta eventos de autenticação
        onAuthSessionChange((event, session) => {
            if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
                window.location.replace('login.html?expired=1');
            }
        });

        // Configuração de Abas
        configurarAbas();

        // Carrega listas e tabelas protegidas pela RLS
        await carregarTabelaPatrimonios();
        await carregarTabelaDenuncias();
        await configurarFormularioPatrimonio();
        configurarAbaConfiguracao();

    } catch (err) {
        console.error('Erro na validação administrativa:', err);
        window.location.replace('login.html');
    }
}

/**
 * Gerenciamento de abas do painel
 */
function configurarAbas() {
    const tabs = document.querySelectorAll('.admin-tab-btn');
    const tabPanes = document.querySelectorAll('.admin-tab-pane');

    tabs.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            tabs.forEach(t => {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            const targetPane = document.getElementById(targetId);
            if (targetPane) targetPane.classList.add('active');
        });
    });
}

/**
 * Tabela e CRUD de Patrimônios (RF08, RF09, RF10)
 */
async function carregarTabelaPatrimonios() {
    const tbody = document.getElementById('tabela-patrimonios-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 20px;">Carregando registros...</td></tr>`;

    try {
        // Busca TODOS os patrimônios (ativos e inativos)
        const patrimonios = await getPatrimonios({ apenasAtivos: false });

        if (!patrimonios || patrimonios.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 20px;">Nenhum patrimônio cadastrado.</td></tr>`;
            return;
        }

        tbody.innerHTML = patrimonios.map(p => `
            <tr>
                <td>
                    <img src="${p.foto_principal || '../assets/img/placeholder-patrimonio.png'}" 
                         alt="${p.texto_alternativo || p.nome}" 
                         style="width: 48px; height: 48px; border-radius: var(--radius-sm); object-fit: cover;"
                         onerror="this.onerror=null; this.src='../assets/img/placeholder-patrimonio.png';">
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
                    ${typeof p.latitude === 'number' ? p.latitude.toFixed(4) : p.latitude}, 
                    ${typeof p.longitude === 'number' ? p.longitude.toFixed(4) : p.longitude}
                </td>
                <td>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                        <button class="btn btn-outline btn-sm btn-editar" data-id="${p.id_patrimonio}" title="Editar este patrimônio">
                            Editar
                        </button>
                        <button class="btn btn-outline btn-sm btn-toggle-ativo" data-id="${p.id_patrimonio}" data-status="${p.ativo}" title="${p.ativo ? 'Inativar este patrimônio' : 'Ativar este patrimônio'}">
                            ${p.ativo ? 'Inativar' : 'Ativar'}
                        </button>
                        <button class="btn btn-danger btn-sm btn-excluir" data-id="${p.id_patrimonio}" title="Excluir este patrimônio">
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
                btn.disabled = true;
                try {
                    await toggleAtivoPatrimonio(id, !statusAtual);
                    await carregarTabelaPatrimonios();
                } catch (err) {
                    alert('Erro ao alterar status: ' + (err.message || 'Permissão negada pela RLS.'));
                }
            });
        });

        tbody.querySelectorAll('.btn-excluir').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.getAttribute('data-id');
                if (confirm('Tem certeza de que deseja excluir permanentemente este patrimônio histórico?')) {
                    btn.disabled = true;
                    try {
                        await excluirPatrimonio(id);
                        await carregarTabelaPatrimonios();
                    } catch (err) {
                        alert('Erro ao excluir: ' + (err.message || 'Permissão negada pela RLS.'));
                    }
                }
            });
        });

    } catch (e) {
        console.error('Erro ao carregar patrimônios no painel:', e);
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--color-danger); padding: 20px;">Erro ao carregar acervo: ${e.message}</td></tr>`;
    }
}

/**
 * Modal e Formulário de Cadastro/Edição de Patrimônio
 */
async function configurarFormularioPatrimonio() {
    const modal = document.getElementById('modal-patrimonio');
    const form = document.getElementById('form-patrimonio');
    const btnNovo = document.getElementById('btn-novo-patrimonio');
    const btnFechar = document.getElementById('btn-fechar-modal-patrimonio');
    const btnCancelar = document.getElementById('btn-cancelar-modal-patrimonio');
    const btnSalvar = document.getElementById('btn-salvar-patrimonio');

    const selectCidade = document.getElementById('patrimonio-cidade');
    const selectCategoria = document.getElementById('patrimonio-categoria');

    const fotoFileInput = document.getElementById('patrimonio-foto-file');
    const fotoUrlInput = document.getElementById('patrimonio-foto-url');
    const uploadStatus = document.getElementById('upload-status');
    const previewContainer = document.getElementById('foto-preview-container');
    const previewImg = document.getElementById('patrimonio-foto-preview');

    // Popula selects de Cidade e Categoria
    if (selectCidade) {
        try {
            const cidades = await getCidades();
            selectCidade.innerHTML = `<option value="">Selecione o Município...</option>` + 
                cidades.map(c => `<option value="${c.id_cidade}">${c.nome} - PE</option>`).join('');
        } catch (e) {
            console.warn('Erro ao carregar cidades para select:', e);
        }
    }

    if (selectCategoria) {
        try {
            const categorias = await getCategorias();
            selectCategoria.innerHTML = `<option value="">Selecione a Categoria...</option>` + 
                categorias.map(cat => `<option value="${cat.id_categoria}">${cat.nome}</option>`).join('');
        } catch (e) {
            console.warn('Erro ao carregar categorias para select:', e);
        }
    }

    // Pré-visualização da URL
    if (fotoUrlInput) {
        fotoUrlInput.addEventListener('input', () => {
            const url = fotoUrlInput.value.trim();
            if (url && previewContainer && previewImg) {
                previewImg.src = url;
                previewContainer.style.display = 'flex';
            } else if (previewContainer) {
                previewContainer.style.display = 'none';
            }
        });
    }

    // Upload de arquivo para Supabase Storage (Bucket patrimonios)
    if (fotoFileInput) {
        fotoFileInput.addEventListener('change', async () => {
            const file = fotoFileInput.files[0];
            if (!file) return;

            // Validação de tipo e tamanho
            const formatosValidos = ['image/jpeg', 'image/png', 'image/webp'];
            if (!formatosValidos.includes(file.type)) {
                uploadStatus.style.color = 'var(--color-danger)';
                uploadStatus.textContent = 'Formato inválido. Use JPG, PNG ou WebP.';
                fotoFileInput.value = '';
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                uploadStatus.style.color = 'var(--color-danger)';
                uploadStatus.textContent = 'Arquivo muito grande. O limite máximo é 5 MB.';
                fotoFileInput.value = '';
                return;
            }

            uploadStatus.style.color = 'var(--color-text-muted)';
            uploadStatus.textContent = 'Enviando foto para o Supabase Storage...';

            try {
                const ext = file.name.split('.').pop().toLowerCase();
                const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;
                const filePath = `monumentos/${fileName}`;

                const { data, error } = await supabase.storage
                    .from('patrimonios')
                    .upload(filePath, file, {
                        cacheControl: '3600',
                        upsert: false
                    });

                if (error) throw error;

                const { data: publicUrlData } = supabase.storage
                    .from('patrimonios')
                    .getPublicUrl(filePath);

                fotoUrlInput.value = publicUrlData.publicUrl;
                uploadStatus.style.color = 'var(--color-success)';
                uploadStatus.textContent = 'Upload concluído com sucesso!';

                if (previewContainer && previewImg) {
                    previewImg.src = publicUrlData.publicUrl;
                    previewContainer.style.display = 'flex';
                }
            } catch (err) {
                console.error('Falha no upload para o Storage:', err);
                uploadStatus.style.color = 'var(--color-danger)';
                uploadStatus.textContent = 'Erro no upload: ' + (err.message || 'Verifique a política do bucket patrimonios');
            }
        });
    }

    function fecharModal() {
        if (modal) modal.style.display = 'none';
        if (form) form.reset();
        if (uploadStatus) uploadStatus.textContent = '';
        if (previewContainer) previewContainer.style.display = 'none';
    }

    if (btnNovo && modal) {
        btnNovo.addEventListener('click', () => {
            fecharModal();
            document.getElementById('patrimonio-id').value = '';
            document.getElementById('modal-patrimonio-titulo').textContent = 'Cadastrar Novo Patrimônio';
            modal.style.display = 'flex';
        });
    }

    if (btnFechar) btnFechar.addEventListener('click', fecharModal);
    if (btnCancelar) btnCancelar.addEventListener('click', fecharModal);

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

            // Validação estrita de campos obrigatórios (RN03, RN04, RNF05)
            if (!nome || !id_cidade || !id_categoria || isNaN(latitude) || isNaN(longitude) || !resumo_historico || !fonte_bibliografica || !endereco || !foto_url || !foto_alt) {
                alert('Todos os campos obrigatórios marcados com * devem ser preenchidos (incluindo fonte institucional e foto com texto alternativo para acessibilidade).');
                return;
            }

            btnSalvar.disabled = true;
            btnSalvar.textContent = 'Salvando...';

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

                fecharModal();
                await carregarTabelaPatrimonios();
                alert('Patrimônio salvo com sucesso no acervo!');
            } catch (err) {
                console.error('Erro ao salvar patrimônio:', err);
                alert('Erro ao salvar no banco de dados: ' + (err.message || 'Verifique suas permissões de administrador (RLS).'));
            } finally {
                btnSalvar.disabled = false;
                btnSalvar.textContent = 'Salvar no Acervo';
            }
        });
    }
}

async function abrirModalEdicao(id) {
    const p = await getPatrimonioById(id);
    if (!p) {
        alert('Patrimônio não localizado.');
        return;
    }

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

    const previewContainer = document.getElementById('foto-preview-container');
    const previewImg = document.getElementById('patrimonio-foto-preview');
    if (p.foto_principal && previewContainer && previewImg) {
        previewImg.src = p.foto_principal;
        previewContainer.style.display = 'flex';
    }

    document.getElementById('modal-patrimonio-titulo').textContent = 'Editar Patrimônio Histórico';
    modal.style.display = 'flex';
}

/**
 * Moderação de Denúncias de Vandalismo (RF13, RN06)
 */
async function carregarTabelaDenuncias() {
    const tbody = document.getElementById('tabela-denuncias-body');
    if (!tbody) return;

    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 20px;">Carregando denúncias...</td></tr>`;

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

        if (error) throw error;

        if (!data || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 20px;">Nenhuma denúncia pendente de análise no momento.</td></tr>`;
            return;
        }

        tbody.innerHTML = data.map(d => `
            <tr>
                <td><strong>${d.protocolo}</strong></td>
                <td>${new Date(d.data_registro).toLocaleDateString('pt-BR')}</td>
                <td>${d.patrimonio?.nome || 'Patrimônio Catalogado'}</td>
                <td style="max-width: 280px; font-size: 0.9rem;">${d.descricao_dano}</td>
                <td>
                    ${d.foto_evidencia_url ? `
                        <a href="${d.foto_evidencia_url}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">
                            Ver Evidência
                        </a>
                    ` : '<span style="color: var(--color-text-muted);">Sem foto</span>'}
                </td>
                <td>
                    <select class="form-control select-status-denuncia" data-id="${d.id_denuncia}" style="padding: 4px 8px; font-size: 0.85rem;" aria-label="Status da denúncia ${d.protocolo}">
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
                select.disabled = true;

                try {
                    const { error: updateError } = await supabase
                        .from('denuncia_vandalismo')
                        .update({ status: novoStatus })
                        .eq('id_denuncia', id);

                    if (updateError) throw updateError;
                    alert(`Status do protocolo atualizado para "${novoStatus}".`);
                } catch (err) {
                    alert('Erro ao atualizar status da denúncia: ' + (err.message || 'Permissão negada pela RLS.'));
                } finally {
                    select.disabled = false;
                }
            });
        });

    } catch (e) {
        console.error('Erro ao buscar denúncias:', e);
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--color-danger); padding: 20px;">Falha ao carregar denúncias: ${e.message}</td></tr>`;
    }
}

/**
 * Aba de Configuração do Supabase
 */
function configurarAbaConfiguracao() {
    const formConfig = document.getElementById('form-config-supabase');
    const inputUrl = document.getElementById('config-supabase-url');
    const inputKey = document.getElementById('config-supabase-key');
    const btnReset = document.getElementById('btn-reset-config');

    const saved = localStorage.getItem('PDH_SUPABASE_CONFIG');
    if (saved) {
        try {
            const { SUPABASE_URL, SUPABASE_ANON_KEY } = JSON.parse(saved);
            if (inputUrl) inputUrl.value = SUPABASE_URL || '';
            if (inputKey) inputKey.value = SUPABASE_ANON_KEY || '';
        } catch (e) {
            console.warn('Erro ao ler configuração do Supabase:', e);
        }
    }

    if (formConfig) {
        formConfig.addEventListener('submit', (e) => {
            e.preventDefault();
            const url = inputUrl.value.trim();
            const key = inputKey.value.trim();
            setSupabaseCredentials(url, key);
        });
    }

    if (btnReset) {
        btnReset.addEventListener('click', () => {
            if (confirm('Deseja limpar as credenciais salvas do Supabase no navegador?')) {
                localStorage.removeItem('PDH_SUPABASE_CONFIG');
                window.location.reload();
            }
        });
    }
}
