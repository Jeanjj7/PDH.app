-- ==============================================================================
-- PDH - Portal de Descoberta Histórica
-- Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
-- Arquivo: database/functions.sql
-- Descrição: Funções RPC para registro anônimo e ranking de visualizações
-- ==============================================================================

-- 1. FUNÇÃO RPC: registrar_visualizacao
-- Insere uma linha anônima no log e incrementa o contador em public.patrimonio.
-- Executada como SECURITY DEFINER para que visitantes não precisem de UPDATE direto.
CREATE OR REPLACE FUNCTION public.registrar_visualizacao(p_patrimonio_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
    IF p_patrimonio_id IS NULL THEN
        RETURN;
    END IF;

    -- Garante que apenas patrimônios existentes e publicados recebam contagem
    IF EXISTS (
        SELECT 1
        FROM public.patrimonio
        WHERE id_patrimonio = p_patrimonio_id
          AND ativo = true
    ) THEN
        INSERT INTO public.visualizacoes_log (patrimonio_id)
        VALUES (p_patrimonio_id);

        UPDATE public.patrimonio
        SET visualizacoes = COALESCE(visualizacoes, 0) + 1
        WHERE id_patrimonio = p_patrimonio_id
          AND ativo = true;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_visualizacao(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_visualizacao(UUID) TO anon, authenticated;

-- 2. FUNÇÃO RPC: patrimonios_mais_vistos
-- Retorna o ranking de patrimônios publicados (ativo = true) para 'semana', 'mes' ou 'todos'.
CREATE OR REPLACE FUNCTION public.patrimonios_mais_vistos(
    p_periodo TEXT DEFAULT 'todos',
    p_limite INT DEFAULT 6
)
RETURNS TABLE (
    id_patrimonio UUID,
    nome VARCHAR,
    cidade VARCHAR,
    categoria VARCHAR,
    slug_categoria VARCHAR,
    foto_principal TEXT,
    texto_alternativo VARCHAR,
    visualizacoes BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
STABLE
AS $$
DECLARE
    v_limite INT := LEAST(GREATEST(COALESCE(p_limite, 6), 1), 24);
    v_periodo TEXT := LOWER(TRIM(COALESCE(p_periodo, 'todos')));
    v_inicio TIMESTAMPTZ;
BEGIN
    IF v_periodo IN ('semana', 'mes') THEN
        v_inicio := CASE
            WHEN v_periodo = 'semana' THEN timezone('utc'::text, now()) - INTERVAL '7 days'
            ELSE timezone('utc'::text, now()) - INTERVAL '30 days'
        END;

        RETURN QUERY
        SELECT
            p.id_patrimonio,
            p.nome,
            c.nome AS cidade,
            cat.nome AS categoria,
            cat.slug AS slug_categoria,
            (
                SELECT f.url_imagem
                FROM public.foto f
                WHERE f.id_patrimonio = p.id_patrimonio
                ORDER BY f.ordem ASC, f.criado_em ASC
                LIMIT 1
            ) AS foto_principal,
            (
                SELECT f.texto_alternativo
                FROM public.foto f
                WHERE f.id_patrimonio = p.id_patrimonio
                ORDER BY f.ordem ASC, f.criado_em ASC
                LIMIT 1
            ) AS texto_alternativo,
            COUNT(l.id)::BIGINT AS visualizacoes
        FROM public.patrimonio p
        INNER JOIN public.cidade c ON c.id_cidade = p.id_cidade
        INNER JOIN public.categoria cat ON cat.id_categoria = p.id_categoria
        INNER JOIN public.visualizacoes_log l ON l.patrimonio_id = p.id_patrimonio
        WHERE p.ativo = true
          AND l.visto_em >= v_inicio
        GROUP BY p.id_patrimonio, p.nome, p.visualizacoes, c.nome, cat.nome, cat.slug
        HAVING COUNT(l.id) > 0
        ORDER BY COUNT(l.id) DESC, p.visualizacoes DESC, p.nome ASC
        LIMIT v_limite;
    ELSE
        RETURN QUERY
        SELECT
            p.id_patrimonio,
            p.nome,
            c.nome AS cidade,
            cat.nome AS categoria,
            cat.slug AS slug_categoria,
            (
                SELECT f.url_imagem
                FROM public.foto f
                WHERE f.id_patrimonio = p.id_patrimonio
                ORDER BY f.ordem ASC, f.criado_em ASC
                LIMIT 1
            ) AS foto_principal,
            (
                SELECT f.texto_alternativo
                FROM public.foto f
                WHERE f.id_patrimonio = p.id_patrimonio
                ORDER BY f.ordem ASC, f.criado_em ASC
                LIMIT 1
            ) AS texto_alternativo,
            COALESCE(p.visualizacoes, 0)::BIGINT AS visualizacoes
        FROM public.patrimonio p
        INNER JOIN public.cidade c ON c.id_cidade = p.id_cidade
        INNER JOIN public.categoria cat ON cat.id_categoria = p.id_categoria
        WHERE p.ativo = true
          AND COALESCE(p.visualizacoes, 0) > 0
        ORDER BY p.visualizacoes DESC, p.nome ASC
        LIMIT v_limite;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.patrimonios_mais_vistos(TEXT, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.patrimonios_mais_vistos(TEXT, INT) TO anon, authenticated;
