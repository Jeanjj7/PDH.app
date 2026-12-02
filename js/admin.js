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

let fotosDoFormulario = [];
let renderFotosFormulario = () => {};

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

    // Elementos da gestão de fotos
    const inputMultiFotos = document.getElementById('patrimonio-fotos-input');
    const btnAdicionarFotos = document.getElementById('btn-adicionar-fotos');
    const btnAdicionarFotoUrl = document.getElementById('btn-adicionar-foto-url');
    const statusFotosEl = document.getElementById('fotos-upload-status');
    const containerFotosEl = document.getElementById('container-fotos-patrimonio');

    function escapeHtml(text) {
        if (!text) return '';
        return text.toString()
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    renderFotosFormulario = function() {
        if (!containerFotosEl) return;

        if (fotosDoFormulario.length === 0) {
            containerFotosEl.innerHTML = `
                <div style="text-align: center; padding: var(--space-6); color: var(--color-text-muted); border: 2px dashed var(--color-border); border-radius: var(--radius-md); background: var(--color-surface);">
                    <p style="margin: 0; font-size: 0.92rem;">Nenhuma foto adicionada ainda.</p>
                    <p style="margin: 4px 0 0 0; font-size: 0.82rem;">Clique em <strong>"Adicionar fotos"</strong> para carregar imagens locais (JPG, PNG ou WebP até 5 MB).</p>
                </div>
            `;
            return;
        }

        containerFotosEl.innerHTML = fotosDoFormulario.map((f, idx) => `
            <div class="foto-card-admin" data-id="${f.id}" style="border: 2px solid ${f.isCapa ? 'var(--color-primary)' : 'var(--color-border)'};">
                
                <!-- Miniatura e Seleção de Capa -->
                <div class="foto-card-thumb-col">
                    <div class="foto-card-thumb-box">
                        <img src="${f.previewUrl || f.url}" alt="${escapeHtml(f.texto_alternativo || 'Foto ' + (idx + 1))}" style="width: 100%; height: 100%; aspect-ratio: 16/9; object-fit: cover; display: block;" onerror="this.onerror=null; this.src='../assets/img/placeholder-patrimonio.png';">
                    </div>
                    <div style="margin-top: 6px;">
                        ${f.isCapa 
                            ? '<span class="badge badge-heritage" style="font-size: 0.75rem; display: inline-block;">★ Foto de Capa</span>' 
                            : `<button type="button" class="btn btn-outline btn-sm btn-definir-capa" data-id="${f.id}" style="font-size: 0.75rem; padding: 2px 8px;">Definir Capa</button>`
                        }
                    </div>
                </div>

                <!-- Campos de Metadados Obrigatórios e Acessíveis -->
                <div class="foto-card-fields">
                    <div class="form-group" style="margin-bottom: 0;">
                        <label class="form-label" style="font-size: 0.8rem; margin-bottom: 2px;">Legenda da Imagem:</label>
                        <input type="text" class="form-control form-control-sm input-foto-legenda" data-id="${f.id}" value="${escapeHtml(f.legenda || '')}" placeholder="Ex.: Fachada frontal...">
                    </div>
                    <div class="form-group" style="margin-bottom: 0;">
                        <label class="form-label" style="font-size: 0.8rem; margin-bottom: 2px;">Texto Alternativo (alt) <span class="required" aria-hidden="true">*</span>:</label>
                        <input type="text" class="form-control form-control-sm input-foto-alt" data-id="${f.id}" value="${escapeHtml(f.texto_alternativo || '')}" placeholder="Descrição acessível para leitor de tela..." required>
                    </div>
                    <div class="form-group" style="margin-bottom: 0; grid-column: 1 / -1;">
                        <label class="form-label" style="font-size: 0.8rem; margin-bottom: 2px;">Crédito / Autor da Foto:</label>
                        <input type="text" class="form-control form-control-sm input-foto-credito" data-id="${f.id}" value="${escapeHtml(f.autor_credito || '')}" placeholder="Ex.: IPHAN / Curadoria PDH">
                    </div>
                </div>

                <!-- Botão Excluir -->
                <div class="foto-card-actions">
                    <button type="button" class="btn btn-danger btn-sm btn-excluir-foto" data-id="${f.id}" title="Excluir esta foto" style="padding: 6px 10px;">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        <span class="sr-only">Excluir</span>
                    </button>
                </div>
            </div>
        `).join('');

        // Sincroniza campos de texto com fotosDoFormulario
        containerFotosEl.querySelectorAll('.input-foto-legenda').forEach(input => {
            input.addEventListener('input', () => {
                const item = fotosDoFormulario.find(f => f.id === input.getAttribute('data-id'));
                if (item) item.legenda = input.value;
            });
        });

        containerFotosEl.querySelectorAll('.input-foto-alt').forEach(input => {
            input.addEventListener('input', () => {
                const item = fotosDoFormulario.find(f => f.id === input.getAttribute('data-id'));
                if (item) item.texto_alternativo = input.value;
            });
        });

        containerFotosEl.querySelectorAll('.input-foto-credito').forEach(input => {
            input.addEventListener('input', () => {
                const item = fotosDoFormulario.find(f => f.id === input.getAttribute('data-id'));
                if (item) item.autor_credito = input.value;
            });
        });

        // Evento: Definir Foto de Capa
        containerFotosEl.querySelectorAll('.btn-definir-capa').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-id');
                fotosDoFormulario.forEach(f => {
                    f.isCapa = (f.id === targetId);
                });
                renderFotosFormulario();
            });
        });

        // Evento: Excluir Foto
        containerFotosEl.querySelectorAll('.btn-excluir-foto').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-id');
                const eraCapa = fotosDoFormulario.find(f => f.id === targetId)?.isCapa;
                fotosDoFormulario = fotosDoFormulario.filter(f => f.id !== targetId);
                if (eraCapa && fotosDoFormulario.length > 0) {
                    fotosDoFormulario[0].isCapa = true;
                }
                renderFotosFormulario();
            });
        });
    };

    // Botão "Adicionar fotos": aciona o seletor de arquivos múltiplos
    if (btnAdicionarFotos && inputMultiFotos) {
        btnAdicionarFotos.addEventListener('click', () => {
            inputMultiFotos.click();
        });

        inputMultiFotos.addEventListener('change', (e) => {
            const files = Array.from(e.target.files || []);
            if (files.length === 0) return;

            const formatosValidos = ['image/jpeg', 'image/png', 'image/webp'];
            const erros = [];
            const nomePatrimonio = document.getElementById('patrimonio-nome')?.value?.trim() || 'Patrimônio';

            files.forEach(file => {
                const ext = file.name.split('.').pop().toLowerCase();
                const isFormatOk = formatosValidos.includes(file.type) || ['jpg', 'jpeg', 'png', 'webp'].includes(ext);

                if (!isFormatOk) {
                    erros.push(`"${file.name}": Formato inválido. Use JPG, PNG ou WebP.`);
                    return;
                }

                if (file.size > 5 * 1024 * 1024) {
                    erros.push(`"${file.name}": Arquivo maior que 5 MB.`);
                    return;
                }

                const previewUrl = URL.createObjectURL(file);
                fotosDoFormulario.push({
                    id: 'f_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                    id_foto: null,
                    file: file,
                    url: '',
                    previewUrl: previewUrl,
                    legenda: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '),
                    texto_alternativo: `Fotografia de ${nomePatrimonio}`,
                    autor_credito: 'Curadoria PDH',
                    isCapa: fotosDoFormulario.length === 0
                });
            });

            inputMultiFotos.value = '';

            if (erros.length > 0) {
                alert('Avisos ao carregar imagens:\n' + erros.join('\n'));
            }

            renderFotosFormulario();
        });
    }

    // Botão "+ Adicionar por URL / Pasta"
    if (btnAdicionarFotoUrl) {
        btnAdicionarFotoUrl.addEventListener('click', () => {
            const url = prompt('Digite a URL pública ou caminho da foto (ex.: Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_1.jpg ou assets/img/...):');
            if (!url || !url.trim()) return;

            const urlLimpa = url.trim();
            const nomePatrimonio = document.getElementById('patrimonio-nome')?.value?.trim() || 'Patrimônio';

            fotosDoFormulario.push({
                id: 'f_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                id_foto: null,
                file: null,
                url: urlLimpa,
                previewUrl: urlLimpa,
                legenda: nomePatrimonio,
                texto_alternativo: `Fotografia oficial de ${nomePatrimonio}`,
                autor_credito: 'Acervo Oficial',
                isCapa: fotosDoFormulario.length === 0
            });

            renderFotosFormulario();
        });
    }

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

    function fecharModal() {
        if (modal) modal.style.display = 'none';
        if (form) form.reset();
        fotosDoFormulario = [];
        if (statusFotosEl) {
            statusFotosEl.style.display = 'none';
            statusFotosEl.textContent = '';
        }
        renderFotosFormulario();
    }

    if (btnNovo && modal) {
        btnNovo.addEventListener('click', () => {
            fecharModal();
            document.getElementById('patrimonio-id').value = '';
            document.getElementById('modal-patrimonio-titulo').textContent = 'Cadastrar Novo Patrimônio';
            renderFotosFormulario();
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

            // Validação estrita de campos obrigatórios (RN03, RN04, RNF05)
            if (!nome || !id_cidade || !id_categoria || isNaN(latitude) || isNaN(longitude) || !resumo_historico || !fonte_bibliografica || !endereco) {
                alert('Todos os campos obrigatórios marcados com * devem ser preenchidos (incluindo fonte institucional oficial).');
                return;
            }

            // Validação de fotos
            if (fotosDoFormulario.length === 0) {
                alert('Adicione ao menos uma foto para o patrimônio (clique em "Adicionar fotos").');
                return;
            }

            // Validação de texto alternativo WCAG AA
            const fotosSemAlt = fotosDoFormulario.filter(f => !f.texto_alternativo || !f.texto_alternativo.trim());
            if (fotosSemAlt.length > 0) {
                alert('O Texto Alternativo (alt) é obrigatório para acessibilidade (WCAG AA) em todas as fotos adicionadas.');
                return;
            }

            // Garante que há ao menos uma foto de capa
            if (!fotosDoFormulario.some(f => f.isCapa)) {
                fotosDoFormulario[0].isCapa = true;
            }

            btnSalvar.disabled = true;
            btnSalvar.textContent = 'Enviando fotos e salvando...';
            if (statusFotosEl) {
                statusFotosEl.style.display = 'block';
                statusFotosEl.style.background = 'rgba(217, 119, 6, 0.15)';
                statusFotosEl.style.color = 'var(--color-primary-dark)';
                statusFotosEl.textContent = 'Enviando fotos para o Supabase Storage e salvando no acervo...';
            }

            try {
                // 1. Upload de novas fotos para o Supabase Storage bucket 'patrimonios'
                for (let i = 0; i < fotosDoFormulario.length; i++) {
                    const f = fotosDoFormulario[i];
                    if (f.file && isSupabaseReady()) {
                        const ext = f.file.name.split('.').pop().toLowerCase();
                        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;
                        const filePath = `monumentos/${fileName}`;

                        const { error: uploadError } = await supabase.storage
                            .from('patrimonios')
                            .upload(filePath, f.file, {
                                cacheControl: '3600',
                                upsert: false
                            });

                        if (uploadError) {
                            console.warn('Erro no upload para storage:', uploadError);
                            f.url = f.previewUrl || '';
                        } else {
                            const { data: pubData } = supabase.storage
                                .from('patrimonios')
                                .getPublicUrl(filePath);
                            f.url = pubData.publicUrl;
                        }
                    } else if (!f.url && f.previewUrl) {
                        f.url = f.previewUrl;
                    }
                }

                // 2. Foto de capa principal
                const fotoCapa = fotosDoFormulario.find(f => f.isCapa) || fotosDoFormulario[0];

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
                    foto_url: fotoCapa.url,
                    foto_alt: fotoCapa.texto_alternativo,
                    foto_credito: fotoCapa.autor_credito,
                    fotos: fotosDoFormulario,
                    ativo: true
                });

                fecharModal();
                await carregarTabelaPatrimonios();
                alert('Patrimônio e galeria de fotos salvos com sucesso no acervo!');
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

    // Popula fotos existentes do patrimônio no formulário
    const fotosPatrimonio = [];
    const fotosBD = p.fotos || p.foto || [];

    if (Array.isArray(fotosBD) && fotosBD.length > 0) {
        fotosBD.forEach((f, idx) => {
            fotosPatrimonio.push({
                id: 'f_' + Math.random().toString(36).substring(2, 9),
                id_foto: f.id_foto || null,
                url: f.url_imagem,
                previewUrl: f.url_imagem,
                file: null,
                legenda: f.legenda || '',
                texto_alternativo: f.texto_alternativo || `Fotografia oficial de ${p.nome}`,
                autor_credito: f.autor_credito || '',
                isCapa: idx === 0 || f.ordem === 0
            });
        });
    } else if (p.foto_principal) {
        fotosPatrimonio.push({
            id: 'f_capa',
            id_foto: null,
            url: p.foto_principal,
            previewUrl: p.foto_principal,
            file: null,
            legenda: p.legenda_foto || p.nome,
            texto_alternativo: p.texto_alternativo || `Fotografia oficial de ${p.nome}`,
            autor_credito: p.credito_foto || 'Curadoria PDH',
            isCapa: true
        });
    }

    if (fotosPatrimonio.length > 0 && !fotosPatrimonio.some(f => f.isCapa)) {
        fotosPatrimonio[0].isCapa = true;
    }

    fotosDoFormulario = fotosPatrimonio;
    renderFotosFormulario();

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
