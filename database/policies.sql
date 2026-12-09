-- ==============================================================================
-- PDH - Portal de Descoberta Histórica
-- Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
-- Arquivo: database/policies.sql
-- Descrição: Políticas de Segurança em Nível de Linha (RLS - Row Level Security)
-- ==============================================================================

-- 1. HABILITAÇÃO DO RLS EM TODAS AS TABELAS (RNF04)
ALTER TABLE public.cidade ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categoria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patrimonio ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foto ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transporte ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.administrador ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.denuncia_vandalismo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorito ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visualizacoes_log ENABLE ROW LEVEL SECURITY;

-- 2. FUNÇÃO AUXILIAR PARA CHECAGEM DE PAPEL DE ADMINISTRADOR
-- Executada como SECURITY DEFINER para checar na tabela administrador sem recursão
-- search_path fixo em public, auth contra sequestro de schema
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = 'public, auth'
STABLE
AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.administrador 
        WHERE id = auth.uid()
          AND ativo = true
    );
$$;

-- ==============================================================================
-- POLÍTICAS: CIDADE (Leitura pública irrestrita, escrita apenas admin)
-- ==============================================================================
CREATE POLICY "Cidades são visíveis publicamente"
ON public.cidade FOR SELECT
USING (true);

CREATE POLICY "Apenas administradores podem inserir cidades"
ON public.cidade FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores podem atualizar cidades"
ON public.cidade FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores podem deletar cidades"
ON public.cidade FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- POLÍTICAS: CATEGORIA (Leitura pública irrestrita, escrita apenas admin)
-- ==============================================================================
CREATE POLICY "Categorias são visíveis publicamente"
ON public.categoria FOR SELECT
USING (true);

CREATE POLICY "Apenas administradores podem inserir categorias"
ON public.categoria FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores podem atualizar categorias"
ON public.categoria FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores podem deletar categorias"
ON public.categoria FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- POLÍTICAS: PATRIMÔNIO (RN01, RN02, RF08, RF09, RF10)
-- Visitantes veem apenas registros ativos. Administradores veem todos e gerenciam CRUD.
-- ==============================================================================
CREATE POLICY "Patrimônios ativos são visíveis ao público ou todos para admins"
ON public.patrimonio FOR SELECT
USING (ativo = true OR public.is_admin());

CREATE POLICY "Apenas administradores cadastram patrimônios"
ON public.patrimonio FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores editam patrimônios"
ON public.patrimonio FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores removem ou inativam patrimônios"
ON public.patrimonio FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- POLÍTICAS: FOTO (RN03, RNF05)
-- Fotos visíveis para patrimônios ativos. Escrita exclusiva para administradores.
-- ==============================================================================
CREATE POLICY "Fotos de patrimônios ativos são públicas"
ON public.foto FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.patrimonio p
        WHERE p.id_patrimonio = foto.id_patrimonio
        AND (p.ativo = true OR public.is_admin())
    )
);

CREATE POLICY "Apenas administradores gerenciam fotos"
ON public.foto FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ==============================================================================
-- POLÍTICAS: TRANSPORTE
-- ==============================================================================
CREATE POLICY "Informações de transporte são públicas"
ON public.transporte FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.patrimonio p
        WHERE p.id_patrimonio = transporte.id_patrimonio
        AND (p.ativo = true OR public.is_admin())
    )
);

CREATE POLICY "Apenas administradores gerenciam transporte"
ON public.transporte FOR ALL
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ==============================================================================
-- POLÍTICAS: ADMINISTRADOR
-- A tabela administrador só pode ser lida pelo próprio admin ativo.
-- Ninguém pode inserir, editar cargo ou se autopromover pela API pública (sem política de INSERT).
-- ==============================================================================
CREATE POLICY "Admin pode ler seu próprio registro"
ON public.administrador FOR SELECT
TO authenticated
USING (id = auth.uid() AND ativo = true);

CREATE POLICY "Admin pode atualizar seu próprio último acesso"
ON public.administrador FOR UPDATE
TO authenticated
USING (id = auth.uid() AND ativo = true)
WITH CHECK (id = auth.uid());

-- ==============================================================================
-- POLÍTICAS: DENÚNCIA DE VANDALISMO (RF13, RN06 - LGPD)
-- Qualquer cidadão (anônimo ou autenticado) pode registrar denúncia sem login.
-- Somente administradores podem visualizar, moderar e atualizar o status.
-- ==============================================================================
CREATE POLICY "Qualquer visitante pode enviar denúncia de dano/vandalismo"
ON public.denuncia_vandalismo FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Apenas administradores visualizam denúncias"
ON public.denuncia_vandalismo FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY "Apenas administradores moderam e alteram status de denúncias"
ON public.denuncia_vandalismo FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Apenas administradores removem registros de denúncias"
ON public.denuncia_vandalismo FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- POLÍTICAS: FAVORITO (Extra - Cidadão autenticado)
-- Usuário só tem acesso aos seus próprios patrimônios salvos.
-- ==============================================================================
CREATE POLICY "Usuário autenticado visualiza seus próprios favoritos"
ON public.favorito FOR SELECT
TO authenticated
USING (id_usuario = auth.uid());

CREATE POLICY "Usuário autenticado adiciona favoritos para si"
ON public.favorito FOR INSERT
TO authenticated
WITH CHECK (id_usuario = auth.uid());

CREATE POLICY "Usuário autenticado remove seus próprios favoritos"
ON public.favorito FOR DELETE
TO authenticated
USING (id_usuario = auth.uid());

-- ==============================================================================
-- POLÍTICAS: VISUALIZACOES_LOG (Escrita apenas via função RPC SECURITY DEFINER)
-- Nenhum usuário comum pode inserir, atualizar ou apagar diretamente no log.
-- A leitura do ranking ocorre via função RPC pública patrimonios_mais_vistos().
-- ==============================================================================
CREATE POLICY "Apenas administradores visualizam logs brutos de visualização"
ON public.visualizacoes_log FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE POLICY "Apenas administradores removem logs brutos de visualização"
ON public.visualizacoes_log FOR DELETE
TO authenticated
USING (public.is_admin());

-- ==============================================================================
-- POLÍTICAS DE SUPABASE STORAGE (Buckets: 'patrimonios' e 'denuncias')
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('patrimonios', 'patrimonios', true) ON CONFLICT (id) DO UPDATE SET public = true;
INSERT INTO storage.buckets (id, name, public) VALUES ('denuncias', 'denuncias', false) ON CONFLICT (id) DO UPDATE SET public = false;

CREATE POLICY "Fotos de patrimônios são públicas no storage"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'patrimonios');

CREATE POLICY "Apenas administradores fazem upload de fotos no storage"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'patrimonios' AND public.is_admin());

CREATE POLICY "Apenas administradores atualizam fotos no storage"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'patrimonios' AND public.is_admin())
WITH CHECK (bucket_id = 'patrimonios' AND public.is_admin());

CREATE POLICY "Apenas administradores deletam fotos no storage"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'patrimonios' AND public.is_admin());
