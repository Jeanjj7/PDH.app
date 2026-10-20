/**
 * PDH - Portal de Descoberta Histórica
 * Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
 * Arquivo: js/supabaseClient.js
 * Descrição: Cliente de conexão ao Supabase com fallback inteligente para dados locais
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// 1. Obtenção segura das chaves (via config global, localStorage ou fallback)
const getEnvConfig = () => {
    // Permite que o usuário defina suas credenciais pelo window.PDH_CONFIG ou localStorage
    const saved = localStorage.getItem('PDH_SUPABASE_CONFIG');
    const localConfig = saved ? JSON.parse(saved) : {};

    const url = window.PDH_CONFIG?.SUPABASE_URL || localConfig.SUPABASE_URL || '';
    const key = window.PDH_CONFIG?.SUPABASE_ANON_KEY || localConfig.SUPABASE_ANON_KEY || '';

    return {
        url: url.trim(),
        key: key.trim(),
        isConfigured: Boolean(url && key && !url.includes('seu-projeto'))
    };
};

const config = getEnvConfig();

// 2. Instanciação do cliente Supabase
export let supabase = null;

if (config.isConfigured) {
    try {
        supabase = createClient(config.url, config.key, {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        });
        console.info('PDH: Conectado ao Supabase com sucesso.');
    } catch (err) {
        console.warn('PDH: Falha ao inicializar cliente Supabase. Operando em modo de dados locais.', err);
        supabase = null;
    }
} else {
    console.info('PDH: Supabase não configurado no cliente. Operando com dados locais integrados.');
}

export const isSupabaseReady = () => Boolean(supabase);

/**
 * Permite ao curador/administrador salvar a configuração do Supabase diretamente pelo navegador
 */
export const setSupabaseCredentials = (url, anonKey) => {
    if (!url || !anonKey) {
        localStorage.removeItem('PDH_SUPABASE_CONFIG');
        window.location.reload();
        return;
    }
    localStorage.setItem('PDH_SUPABASE_CONFIG', JSON.stringify({
        SUPABASE_URL: url.trim(),
        SUPABASE_ANON_KEY: anonKey.trim()
    }));
    window.location.reload();
};
