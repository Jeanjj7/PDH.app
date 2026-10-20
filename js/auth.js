/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/auth.js
 * Descrição: Autenticação, controle de sessão Supabase Auth e verificação de Admin
 */

import { supabase, isSupabaseReady } from './supabaseClient.js';

// Chave para persistência de sessão de teste local quando Supabase remoto não estiver configurado
const LOCAL_AUTH_KEY = 'PDH_LOCAL_AUTH_USER';

/**
 * Retorna o usuário atualmente logado
 */
export async function getCurrentUser() {
    if (isSupabaseReady()) {
        try {
            const { data: { user }, error } = await supabase.auth.getUser();
            if (error || !user) return null;

            // Busca se o usuário é administrador
            const { data: adminData } = await supabase
                .from('administrador')
                .select('nome, cargo')
                .eq('id', user.id)
                .maybeSingle();

            return {
                id: user.id,
                email: user.email,
                nome: adminData?.nome || user.user_metadata?.nome || user.email.split('@')[0],
                isAdmin: Boolean(adminData),
                cargo: adminData?.cargo || 'Cidadão / Visitante'
            };
        } catch (e) {
            console.error('Erro ao verificar usuário Supabase:', e);
            return null;
        }
    }

    // Modo de teste local
    const saved = localStorage.getItem(LOCAL_AUTH_KEY);
    return saved ? JSON.parse(saved) : null;
}

/**
 * Verifica se o usuário atual possui permissão de administrador
 */
export async function checkIsAdmin() {
    const user = await getCurrentUser();
    return Boolean(user && user.isAdmin);
}

/**
 * Realiza Login no Supabase Auth
 */
export async function signIn(email, password) {
    if (isSupabaseReady()) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });
        if (error) throw error;
        return data.user;
    }

    // Modo local / demonstração
    if (email === 'admin@pdh.pe.gov.br' && password === 'admin123') {
        const adminUser = {
            id: 'a0000001-0000-0000-0000-000000000001',
            email: 'admin@pdh.pe.gov.br',
            nome: 'Curador Geral PDH',
            isAdmin: true,
            cargo: 'Curador de Patrimônio'
        };
        localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(adminUser));
        return adminUser;
    } else if (email && password.length >= 6) {
        const normalUser = {
            id: 'u0000001-0000-0000-0000-000000000001',
            email,
            nome: email.split('@')[0],
            isAdmin: false,
            cargo: 'Estudante / Pesquisador'
        };
        localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(normalUser));
        return normalUser;
    } else {
        throw new Error('E-mail ou senha inválidos. (Para teste de admin: admin@pdh.pe.gov.br / admin123)');
    }
}

/**
 * Realiza Cadastro no Supabase Auth (Cidadão / Estudante)
 * Nota: RN02 - Admins NUNCA são criados pelo cadastro público
 */
export async function signUp(email, password, nome) {
    if (isSupabaseReady()) {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: { nome }
            }
        });
        if (error) throw error;
        return data.user;
    }

    const newUser = {
        id: 'u_' + Date.now(),
        email,
        nome: nome || email.split('@')[0],
        isAdmin: false,
        cargo: 'Cidadão / Visitante'
    };
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(newUser));
    return newUser;
}

/**
 * Encerra a sessão
 */
export async function signOut() {
    if (isSupabaseReady()) {
        await supabase.auth.signOut();
    }
    localStorage.removeItem(LOCAL_AUTH_KEY);
    window.location.reload();
}

/**
 * Atualiza o cabeçalho de todas as páginas com os links de autenticação
 */
export async function initAuthNav() {
    const user = await getCurrentUser();
    const navActions = document.querySelector('.nav-actions');
    const mobileNavList = document.querySelector('.mobile-nav-list');

    // Determina caminho base para páginas internas
    const isPagesDir = window.location.pathname.includes('/pages/');
    const basePath = isPagesDir ? '' : 'pages/';
    const rootPath = isPagesDir ? '../' : '';

    if (!navActions) return;

    if (user) {
        navActions.innerHTML = `
            <div style="display:flex; align-items:center; gap: 8px;">
                <a href="${basePath}favoritos.html" class="btn btn-outline btn-sm" title="Meus Favoritos">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                    <span class="sr-only">Favoritos</span>
                </a>
                ${user.isAdmin ? `
                    <a href="${basePath}admin.html" class="btn btn-gold btn-sm" title="Painel Administrativo">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20m-7-7 7-7 7 7"/></svg>
                        Painel Curador
                    </a>
                ` : ''}
                <span style="font-size: 0.88rem; font-weight: 600; color: var(--color-primary-dark); display:none; @media(min-width: 1024px){ display:inline; }">
                    ${user.nome}
                </span>
                <button id="btn-logout" class="btn btn-outline btn-sm" title="Sair da conta">Sair</button>
            </div>
        `;

        const logoutBtn = document.getElementById('btn-logout');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => signOut());
        }
    } else {
        navActions.innerHTML = `
            <a href="${basePath}login.html" class="btn btn-outline btn-sm">Entrar</a>
            <a href="${basePath}cadastro.html" class="btn btn-primary btn-sm">Cadastre-se</a>
        `;
    }

    // Configura gaveta mobile
    const mobileToggle = document.querySelector('.mobile-toggle');
    const mobileDrawer = document.querySelector('.mobile-drawer');
    if (mobileToggle && mobileDrawer) {
        mobileToggle.addEventListener('click', () => {
            const isOpen = mobileDrawer.classList.toggle('open');
            mobileToggle.setAttribute('aria-expanded', isOpen);
        });
    }
}
