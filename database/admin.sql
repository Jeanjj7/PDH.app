-- ==============================================================================
-- PDH - Portal de Descoberta Histórica
-- Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
-- Arquivo: database/admin.sql
-- Descrição: Configuração de Administrador, Função is_admin() e Políticas RLS
-- ==============================================================================

-- 1. TABELA ADMINISTRADOR
-- Vinculado diretamente ao Supabase Auth (auth.users).
-- RN02: Não permite cadastro ou autopromoção pública.
CREATE TABLE IF NOT EXISTS public.administrador (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    cargo VARCHAR(100) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT true,
    data_cadastro TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    ultimo_acesso TIMESTAMPTZ
);

-- Garante colunas caso a tabela já existisse em versão anterior
ALTER TABLE public.administrador ADD COLUMN IF NOT EXISTS email VARCHAR(255);
ALTER TABLE public.administrador ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.administrador ADD COLUMN IF NOT EXISTS ultimo_acesso TIMESTAMPTZ;

COMMENT ON TABLE public.administrador IS 'Curadores e administradores autorizados do portal PDH';

-- Índice para busca rápida de status ativo
CREATE INDEX IF NOT EXISTS idx_administrador_ativo ON public.administrador (id, ativo);

-- 2. FUNÇÃO SECURITY DEFINER: public.is_admin()
-- search_path fixo para segurança contra path hijacking
-- Retorna TRUE SOMENTE se auth.uid() existir na tabela administrador com ativo = true
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.administrador 
        WHERE id = auth.uid()
          AND ativo = true
    );
$$;

COMMENT ON FUNCTION public.is_admin() IS 'Verifica com search_path seguro se o usuário autenticado é admin ativo';

-- 3. HABILITAÇÃO DE ROW LEVEL SECURITY (RLS)
ALTER TABLE IF EXISTS public.administrador ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.cidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categoria ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.patrimonio ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.foto ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.transporte ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.denuncia_vandalismo ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 4. POLÍTICAS RLS: TABELA ADMINISTRADOR
-- A tabela administrador só pode ser lida pelo próprio admin ativo.
-- NINGUÉM pode inserir, editar ou promover admin via API pública (sem política de INSERT).
-- ==============================================================================
DROP POLICY IF EXISTS "Admins podem visualizar perfis administrativos" ON public.administrador;
DROP POLICY IF EXISTS "Admin pode ler seu próprio registro" ON public.administrador;
CREATE POLICY "Admin pode ler seu próprio registro"
ON public.administrador FOR SELECT
TO authenticated
USING (id = auth.uid() AND ativo = true);

DROP POLICY IF EXISTS "Admin pode atualizar seu próprio último acesso" ON public.administrador;
CREATE POLICY "Admin pode atualizar seu próprio último acesso"
ON public.administrador FOR UPDATE
TO authenticated
USING (id = auth.uid() AND ativo = true)
WITH CHECK (id = auth.uid());

-- ==============================================================================
-- 5. POLÍTICAS RLS: PATRIMÔNIO (RF08, RF09, RF10, RN01, RN02)
-- Leitura pública para registros ativos; admin vê todos.
-- Escrita (INSERT, UPDATE, DELETE) restrita a public.is_admin().
-- ==============================================================================
DROP POLICY IF EXISTS "Patrimônios ativos são visíveis ao público ou todos para admins" ON public.patrimonio;
CREATE POLICY "Patrimônios ativos são visíveis ao público ou todos para admins"
ON public.patrimonio FOR SELECT
USING (ativo = true OR public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores cadastram patrimônios" ON public.patrimonio;
CREATE POLICY "Apenas administradores cadastram patrimônios"
ON public.patrimonio FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores editam patrimônios" ON public.patrimonio;
CREATE POLICY "Apenas administradores editam patrimônios"
ON public.patrimonio FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores removem ou inativam patrimônios" ON public.patrimonio;
CREATE POLICY "Apenas administradores removem ou inativam patrimônios"
ON public.patrimonio FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 6. POLÍTICAS RLS: FOTO (RN03, RNF05)
-- Leitura pública para fotos de patrimônios ativos. Escrita restrita a public.is_admin().
-- ==============================================================================
DROP POLICY IF EXISTS "Fotos de patrimônios ativos são públicas" ON public.foto;
CREATE POLICY "Fotos de patrimônios ativos são públicas"
ON public.foto FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.patrimonio p
        WHERE p.id_patrimonio = foto.id_patrimonio
        AND (p.ativo = true OR public.is_admin())
    )
);

DROP POLICY IF EXISTS "Apenas administradores gerenciam fotos" ON public.foto;
CREATE POLICY "Apenas administradores gerenciam fotos"
ON public.foto FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ==============================================================================
-- 7. POLÍTICAS RLS: TRANSPORTE
-- Leitura pública; escrita restrita a public.is_admin().
-- ==============================================================================
DROP POLICY IF EXISTS "Informações de transporte são públicas" ON public.transporte;
CREATE POLICY "Informações de transporte são públicas"
ON public.transporte FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.patrimonio p
        WHERE p.id_patrimonio = transporte.id_patrimonio
        AND (p.ativo = true OR public.is_admin())
    )
);

DROP POLICY IF EXISTS "Apenas administradores gerenciam transporte" ON public.transporte;
CREATE POLICY "Apenas administradores gerenciam transporte"
ON public.transporte FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ==============================================================================
-- 8. POLÍTICAS RLS: CIDADE E CATEGORIA
-- Leitura pública irrestrita; escrita restrita a public.is_admin().
-- ==============================================================================
DROP POLICY IF EXISTS "Cidades são visíveis publicamente" ON public.cidade;
CREATE POLICY "Cidades são visíveis publicamente"
ON public.cidade FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Apenas administradores podem inserir cidades" ON public.cidade;
CREATE POLICY "Apenas administradores podem inserir cidades"
ON public.cidade FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores podem atualizar cidades" ON public.cidade;
CREATE POLICY "Apenas administradores podem atualizar cidades"
ON public.cidade FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores podem deletar cidades" ON public.cidade;
CREATE POLICY "Apenas administradores podem deletar cidades"
ON public.cidade FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Categorias são visíveis publicamente" ON public.categoria;
CREATE POLICY "Categorias são visíveis publicamente"
ON public.categoria FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Apenas administradores podem inserir categorias" ON public.categoria;
CREATE POLICY "Apenas administradores podem inserir categorias"
ON public.categoria FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores podem atualizar categorias" ON public.categoria;
CREATE POLICY "Apenas administradores podem atualizar categorias"
ON public.categoria FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores podem deletar categorias" ON public.categoria;
CREATE POLICY "Apenas administradores podem deletar categorias"
ON public.categoria FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 9. POLÍTICAS RLS: DENÚNCIA DE VANDALISMO (RF13, RN06 - LGPD)
-- Qualquer cidadão (anônimo ou autenticado) pode registrar denúncia sem login.
-- Somente administradores ativos podem visualizar, moderar e atualizar status.
-- ==============================================================================
DROP POLICY IF EXISTS "Qualquer visitante pode enviar denúncia de dano/vandalismo" ON public.denuncia_vandalismo;
CREATE POLICY "Qualquer visitante pode enviar denúncia de dano/vandalismo"
ON public.denuncia_vandalismo FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Apenas administradores visualizam denúncias" ON public.denuncia_vandalismo;
CREATE POLICY "Apenas administradores visualizam denúncias"
ON public.denuncia_vandalismo FOR SELECT
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores moderam e alteram status de denúncias" ON public.denuncia_vandalismo;
CREATE POLICY "Apenas administradores moderam e alteram status de denúncias"
ON public.denuncia_vandalismo FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Apenas administradores removem registros de denúncias" ON public.denuncia_vandalismo;
CREATE POLICY "Apenas administradores removem registros de denúncias"
ON public.denuncia_vandalismo FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- 10. POLÍTICAS DE SUPABASE STORAGE (Bucket: 'patrimonios')
-- Imagens de patrimônio são públicas para visualização, mas escrita exclusiva admin.
-- ==============================================================================
DO $$
BEGIN
    -- Criação dos buckets caso não existam
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('patrimonios', 'patrimonios', true)
    ON CONFLICT (id) DO UPDATE SET public = true;

    INSERT INTO storage.buckets (id, name, public)
    VALUES ('denuncias', 'denuncias', false)
    ON CONFLICT (id) DO UPDATE SET public = false;

    -- Leitura pública de fotos de patrimônio no storage
    EXECUTE 'DROP POLICY IF EXISTS "Fotos de patrimônios são públicas no storage" ON storage.objects';
    EXECUTE 'CREATE POLICY "Fotos de patrimônios são públicas no storage" ON storage.objects FOR SELECT TO public USING (bucket_id = ''patrimonios'')';

    -- Escrita de fotos de patrimônio exclusiva para admin ativo
    EXECUTE 'DROP POLICY IF EXISTS "Apenas administradores fazem upload de fotos no storage" ON storage.objects';
    EXECUTE 'CREATE POLICY "Apenas administradores fazem upload de fotos no storage" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = ''patrimonios'' AND public.is_admin())';

    EXECUTE 'DROP POLICY IF EXISTS "Apenas administradores atualizam fotos no storage" ON storage.objects';
    EXECUTE 'CREATE POLICY "Apenas administradores atualizam fotos no storage" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = ''patrimonios'' AND public.is_admin()) WITH CHECK (bucket_id = ''patrimonios'' AND public.is_admin())';

    EXECUTE 'DROP POLICY IF EXISTS "Apenas administradores deletam fotos no storage" ON storage.objects';
    EXECUTE 'CREATE POLICY "Apenas administradores deletam fotos no storage" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = ''patrimonios'' AND public.is_admin())';
EXCEPTION WHEN OTHERS THEN
    -- Ignora caso o usuário não tenha privilégios diretos no schema storage
    RAISE NOTICE 'Políticas de storage ignoradas por restrição de permissão: %', SQLERRM;
END $$;

-- ==============================================================================
-- 11. INSTRUÇÃO PARA CRIAÇÃO DO PRIMEIRO ADMINISTRADOR
-- (Executar após criar o usuário no Supabase Auth > Users)
-- Substitua 'SEU_EMAIL_AQUI' pelo e-mail criado no painel.
-- ==============================================================================
/*
INSERT INTO public.administrador (id, nome, email, cargo, ativo)
SELECT 
    id,
    'Nome do Curador',
    email,
    'Curador Geral do PDH',
    true
FROM auth.users
WHERE email = 'SEU_EMAIL_AQUI'
ON CONFLICT (id) DO UPDATE 
SET ativo = true,
    email = EXCLUDED.email;
*/
