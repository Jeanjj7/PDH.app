/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/auth.js
 * Descrição: Autenticação, controle de sessão Supabase Auth, verificação de Admin e RLS
 */

import { supabase, isSupabaseReady } from './supabaseClient.js';

/**
 * Retorna o usuário atualmente logado e seu papel no sistema
 * RN02: O papel de admin NUNCA é lido de user_metadata, apenas da tabela administrador com ativo = true
 */
export async function getCurrentUser() {
    if (!isSupabaseReady()) {
        return null;
    }

    try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !session || !session.user) {
            return null;
        }

        const user = session.user;

        // Consulta estrita na tabela administrador com ativo = true
        const { data: adminData, error: adminErr } = await supabase
            .from('administrador')
            .select('id, nome, email, cargo, ativo, ultimo_acesso')
            .eq('id', user.id)
            .eq('ativo', true)
            .maybeSingle();

        const isAdmin = Boolean(adminData && adminData.ativo === true);

        return {
            id: user.id,
            email: user.email,
            nome: adminData?.nome || user.user_metadata?.nome || user.email.split('@')[0],
            isAdmin,
            cargo: adminData?.cargo || 'Cidadão / Visitante',
            ativo: adminData ? adminData.ativo : false,
            ultimo_acesso: adminData?.ultimo_acesso || null
        };
    } catch (e) {
        console.error('Erro ao verificar usuário no Supabase:', e);
        return null;
    }
}

/**
 * Verifica se o usuário atual possui permissão de administrador ativo
 */
export async function checkIsAdmin() {
    const user = await getCurrentUser();
    return Boolean(user && user.isAdmin);
}

/**
 * Realiza Login no Supabase Auth
 * - Usa supabase.auth.signInWithPassword
 * - Mensagens de erro genéricas ("E-mail ou senha inválidos")
 * - Atualiza ultimo_acesso do admin na tabela administrador
 * - Retorna { user, isAdmin, redirectUrl }
 */
export async function signIn(email, password) {
    if (!isSupabaseReady()) {
        throw new Error('Painel administrativo requer a configuração do Supabase');
    }

    if (!email || !password) {
        throw new Error('Informe o e-mail e a senha');
    }

    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password
    });

    if (error) {
        console.warn('PDH Auth: Falha de login:', error.message);
        // Mensagem de erro clara e genérica para segurança contra enumeração de usuários
        throw new Error('E-mail ou senha inválidos');
    }

    const authUser = data.user;

    // Consulta estrita na tabela administrador
    const { data: adminData } = await supabase
        .from('administrador')
        .select('id, nome, cargo, ativo')
        .eq('id', authUser.id)
        .eq('ativo', true)
        .maybeSingle();

    const isAdmin = Boolean(adminData && adminData.ativo === true);

    if (isAdmin) {
        // Atualiza ultimo_acesso do admin no login
        try {
            await supabase
                .from('administrador')
                .update({ ultimo_acesso: new Date().toISOString() })
                .eq('id', authUser.id);
        } catch (updateErr) {
            console.warn('PDH Auth: Falha ao atualizar ultimo_acesso:', updateErr);
        }
    }

    return {
        id: authUser.id,
        email: authUser.email,
        nome: adminData?.nome || authUser.user_metadata?.nome || authUser.email.split('@')[0],
        isAdmin,
        cargo: adminData?.cargo || 'Cidadão / Visitante',
        redirectUrl: isAdmin ? 'admin.html' : 'favoritos.html'
    };
}

/**
 * Cadastro público de novos usuários (Visitante / Estudante)
 * Cria apenas usuários comuns em auth.users, NUNCA na tabela administrador
 */
export async function signUp(email, password, nome) {
    if (!isSupabaseReady()) {
        throw new Error('O cadastro de visitantes requer a configuração do Supabase.');
    }

    const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
            data: { nome: nome ? nome.trim() : '' }
        }
    });

    if (error) {
        throw new Error(error.message || 'Erro ao realizar cadastro.');
    }

    return data.user;
}

/**
 * Solicitação de recuperação de senha via e-mail
 */
export async function resetPassword(email) {
    if (!isSupabaseReady()) {
        throw new Error('Painel administrativo requer a configuração do Supabase');
    }

    if (!email) {
        throw new Error('Informe o e-mail cadastrado');
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + window.location.pathname
    });

    if (error) {
        console.warn('Erro ao solicitar recuperação de senha:', error.message);
        throw new Error('Não foi possível enviar o e-mail de recuperação. Tente novamente mais tarde.');
    }

    return true;
}

/**
 * Encerra a sessão do usuário
 */
export async function signOut() {
    if (isSupabaseReady()) {
        try {
            await supabase.auth.signOut();
        } catch (e) {
            console.warn('Erro ao encerrar sessão Supabase:', e);
        }
    }
    // Determina o caminho para a página de login
    const isPagesDir = window.location.pathname.includes('/pages/');
    window.location.href = isPagesDir ? 'login.html' : 'pages/login.html';
}

/**
 * Monitora mudanças na sessão e expiração de token
 */
export function onAuthSessionChange(callback) {
    if (isSupabaseReady()) {
        return supabase.auth.onAuthStateChange((event, session) => {
            if (callback) callback(event, session);
        });
    }
    return { data: { subscription: { unsubscribe: () => {} } } };
}

/**
 * Garante área de ações dentro da gaveta mobile e preenche opções padrão imediatamente
 */
function ensureMobileDrawerActions(basePath) {
    const mobileDrawer = document.querySelector('.mobile-drawer');
    if (!mobileDrawer) return null;

    let mobileActions = mobileDrawer.querySelector('.mobile-nav-actions');
    if (!mobileActions) {
        mobileActions = document.createElement('div');
        mobileActions.className = 'mobile-nav-actions';
        mobileDrawer.appendChild(mobileActions);
    }

    if (!mobileActions.innerHTML.trim()) {
        mobileActions.innerHTML = `
            <a href="${basePath}login.html" class="btn btn-outline btn-sm">Entrar</a>
            <a href="${basePath}cadastro.html" class="btn btn-primary btn-sm">Cadastre-se</a>
        `;
        mobileActions.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                mobileDrawer.classList.remove('open');
                const toggle = document.querySelector('.mobile-toggle');
                if (toggle) toggle.setAttribute('aria-expanded', 'false');
                document.body.classList.remove('mobile-menu-open');
            });
        });
    }

    return mobileActions;
}

/**
 * Configura comportamento acessível e responsivo do menu hambúrguer em todas as páginas
 */
function setupMobileNav() {
    const mobileToggle = document.querySelector('.mobile-toggle');
    const mobileDrawer = document.querySelector('.mobile-drawer');
    if (!mobileToggle || !mobileDrawer || mobileToggle.dataset.bound === 'true') return;

    mobileToggle.dataset.bound = 'true';

    const isPagesDir = window.location.pathname.includes('/pages/');
    const basePath = isPagesDir ? '' : 'pages/';
    ensureMobileDrawerActions(basePath);

    const closeDrawer = () => {
        mobileDrawer.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('mobile-menu-open');
    };

    mobileToggle.addEventListener('click', () => {
        const isOpen = mobileDrawer.classList.toggle('open');
        mobileToggle.setAttribute('aria-expanded', String(isOpen));
        document.body.classList.toggle('mobile-menu-open', isOpen);
    });

    // Fecha a gaveta ao clicar em qualquer link de navegação móvel
    mobileDrawer.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', closeDrawer);
    });

    // Fecha a gaveta com a tecla Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileDrawer.classList.contains('open')) {
            closeDrawer();
            mobileToggle.focus();
        }
    });

    // Fecha automaticamente se a tela for redimensionada para desktop (>= 901px)
    const desktopMq = window.matchMedia('(min-width: 901px)');
    const handleResize = (e) => {
        if (e.matches && mobileDrawer.classList.contains('open')) {
            closeDrawer();
        }
    };
    if (desktopMq.addEventListener) {
        desktopMq.addEventListener('change', handleResize);
    }
}

// Inicializa o menu mobile assim que o DOM estiver pronto, antes mesmo da checagem de sessão
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupMobileNav);
    } else {
        setupMobileNav();
    }
}

/**
 * Atualiza o cabeçalho de todas as páginas com os links de autenticação
 * Navbar:
 * - Admin logado: vira "Painel" e "Sair"
 * - Usuário comum logado: vira "Minha conta" e "Sair"
 * - Deslogado: "Entrar" e "Cadastre-se"
 */
export async function initAuthNav() {
    // Inicializa menu hambúrguer imediatamente, independente da rede/Supabase
    setupMobileNav();

    const user = await getCurrentUser();
    const navActions = document.querySelector('.nav-actions');

    // Determina caminho base para links dependendo da pasta atual
    const isPagesDir = window.location.pathname.includes('/pages/');
    const basePath = isPagesDir ? '' : 'pages/';

    let actionsHtml = '';
    if (user) {
        if (user.isAdmin) {
            actionsHtml = `
                <a href="${basePath}admin.html" class="btn btn-gold btn-sm" id="nav-btn-painel" title="Painel Administrativo">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                    Painel
                </a>
                <button class="btn btn-outline btn-sm btn-logout-action" title="Sair da conta">Sair</button>
            `;
        } else {
            actionsHtml = `
                <a href="${basePath}favoritos.html" class="btn btn-outline btn-sm" id="nav-btn-conta" title="Minha Conta e Favoritos">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                    Minha conta
                </a>
                <button class="btn btn-outline btn-sm btn-logout-action" title="Sair da conta">Sair</button>
            `;
        }
    } else {
        actionsHtml = `
            <a href="${basePath}login.html" class="btn btn-outline btn-sm">Entrar</a>
            <a href="${basePath}cadastro.html" class="btn btn-primary btn-sm">Cadastre-se</a>
        `;
    }

    if (navActions) {
        navActions.innerHTML = user
            ? `<div style="display: flex; align-items: center; gap: 8px;">${actionsHtml}</div>`
            : actionsHtml;
    }

    // Sincroniza ações de autenticação dentro da gaveta mobile para telas pequenas
    const mobileActions = ensureMobileDrawerActions(basePath);
    if (mobileActions) {
        mobileActions.innerHTML = actionsHtml;
    }

    document.querySelectorAll('.btn-logout-action').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            signOut();
        });
    });
}
