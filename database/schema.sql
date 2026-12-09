-- ==============================================================================
-- PDH - Portal de Descoberta Histórica
-- Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
-- Arquivo: database/schema.sql
-- Descrição: Estrutura relacional do banco de dados PostgreSQL / Supabase
-- ==============================================================================

-- Habilita extensão para geração de UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Limpeza preventiva de tabelas caso seja reexecutado (ordem inversa de dependências)
DROP TABLE IF EXISTS public.visualizacoes_log CASCADE;
DROP TABLE IF EXISTS public.favorito CASCADE;
DROP TABLE IF EXISTS public.denuncia_vandalismo CASCADE;
DROP TABLE IF EXISTS public.administrador CASCADE;
DROP TABLE IF EXISTS public.transporte CASCADE;
DROP TABLE IF EXISTS public.foto CASCADE;
DROP TABLE IF EXISTS public.patrimonio CASCADE;
DROP TABLE IF EXISTS public.categoria CASCADE;
DROP TABLE IF EXISTS public.cidade CASCADE;

-- 1. TABELA CIDADE
-- RNF07: Arquitetura expansível para qualquer município de Pernambuco e do Brasil
CREATE TABLE public.cidade (
    id_cidade UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(100) NOT NULL,
    estado VARCHAR(2) NOT NULL DEFAULT 'PE',
    descricao_geral TEXT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_cidade_nome_estado UNIQUE (nome, estado)
);

COMMENT ON TABLE public.cidade IS 'Municípios com patrimônios catalogados no PDH';

-- 2. TABELA CATEGORIA
-- Categorias canônicas: Fortificações, Templos Religiosos, Casarios Coloniais, Pontes, Museus, Praças
CREATE TABLE public.categoria (
    id_categoria UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(80) NOT NULL UNIQUE,
    descricao TEXT,
    icone_svg TEXT,
    slug VARCHAR(80) NOT NULL UNIQUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.categoria IS 'Classificação tipológica dos patrimônios históricos';

-- 3. TABELA PATRIMONIO
-- Entidade central do acervo. RN03: Exige nome, cidade, categoria, coordenadas e fontes (RN04)
CREATE TABLE public.patrimonio (
    id_patrimonio UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome VARCHAR(200) NOT NULL,
    resumo_historico TEXT NOT NULL,
    fonte_bibliografica TEXT NOT NULL,
    endereco VARCHAR(300) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    ano_construcao INTEGER,
    tombamento VARCHAR(150),
    ativo BOOLEAN NOT NULL DEFAULT true,
    destaque BOOLEAN NOT NULL DEFAULT false,
    visualizacoes INTEGER NOT NULL DEFAULT 0 CHECK (visualizacoes >= 0),
    id_cidade UUID NOT NULL REFERENCES public.cidade(id_cidade) ON DELETE RESTRICT,
    id_categoria UUID NOT NULL REFERENCES public.categoria(id_categoria) ON DELETE RESTRICT,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT chk_coordenadas_validas CHECK (
        latitude BETWEEN -90.0 AND 90.0 AND
        longitude BETWEEN -180.0 AND 180.0
    )
);

COMMENT ON TABLE public.patrimonio IS 'Monumentos e bens de valor histórico, cultural e arquitetônico';

-- 4. TABELA FOTO
-- RN03 e RNF05: Obrigatoriedade de texto alternativo para acessibilidade (WCAG AA)
CREATE TABLE public.foto (
    id_foto UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    url_imagem TEXT NOT NULL,
    legenda VARCHAR(250),
    texto_alternativo VARCHAR(300) NOT NULL,
    autor_credito VARCHAR(150),
    ordem INTEGER NOT NULL DEFAULT 0,
    id_patrimonio UUID NOT NULL REFERENCES public.patrimonio(id_patrimonio) ON DELETE CASCADE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.foto IS 'Galeria de fotos em alta resolução dos patrimônios';

-- 5. TABELA TRANSPORTE
-- Acessibilidade urbana e mobilidade para os visitantes e estudantes
CREATE TABLE public.transporte (
    id_transporte UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    modal VARCHAR(30) NOT NULL CHECK (modal IN ('Ônibus', 'Metrô', 'Ciclovia', 'Estacionamento')),
    itinerario_linhas TEXT NOT NULL,
    id_patrimonio UUID NOT NULL REFERENCES public.patrimonio(id_patrimonio) ON DELETE CASCADE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.transporte IS 'Opções e linhas de transporte para acesso aos patrimônios';

-- 6. TABELA ADMINISTRADOR
-- Vinculado diretamente ao Supabase Auth (auth.users). Não permite cadastro público (RN02).
CREATE TABLE public.administrador (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    cargo VARCHAR(100) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT true,
    data_cadastro TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    ultimo_acesso TIMESTAMPTZ
);

COMMENT ON TABLE public.administrador IS 'Curadores e administradores autorizados do portal PDH';

-- 7. TABELA DENUNCIA_VANDALISMO
-- Canal de denúncia cidadã com protocolo e respeito à LGPD (sem dados pessoais obrigatórios)
CREATE TABLE public.denuncia_vandalismo (
    id_denuncia UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    protocolo VARCHAR(20) NOT NULL UNIQUE,
    descricao_dano TEXT NOT NULL,
    foto_evidencia_url TEXT,
    data_registro TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    status VARCHAR(20) NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Em_Analise', 'Encaminhada', 'Concluida')),
    observacoes_moderacao TEXT,
    id_patrimonio UUID NOT NULL REFERENCES public.patrimonio(id_patrimonio) ON DELETE CASCADE,
    id_moderador UUID REFERENCES public.administrador(id) ON DELETE SET NULL,
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.denuncia_vandalismo IS 'Registros de danos e depredações ao patrimônio histórico';

-- 8. TABELA FAVORITO
-- Recurso para cidadãos/estudantes cadastrados salvarem seus monumentos prediletos
CREATE TABLE public.favorito (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_usuario UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    id_patrimonio UUID NOT NULL REFERENCES public.patrimonio(id_patrimonio) ON DELETE CASCADE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    CONSTRAINT uq_usuario_patrimonio UNIQUE (id_usuario, id_patrimonio)
);

COMMENT ON TABLE public.favorito IS 'Patrimônios favoritos de usuários autenticados';

-- 9. TABELA VISUALIZACOES_LOG (LGPD: sem IP, user-agent ou id de usuário)
CREATE TABLE public.visualizacoes_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patrimonio_id UUID NOT NULL REFERENCES public.patrimonio(id_patrimonio) ON DELETE CASCADE,
    visto_em TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

COMMENT ON TABLE public.visualizacoes_log IS 'Registro anônimo de visualizações para ranking semanal e mensal (compatível com LGPD)';

-- ==============================================================================
-- ÍNDICES DE PERFORMANCE (Requisito 4 e Critérios de Aceitação para busca < 3s)
-- ==============================================================================
CREATE INDEX idx_patrimonio_nome ON public.patrimonio USING btree (nome);
CREATE INDEX idx_patrimonio_cidade ON public.patrimonio USING btree (id_cidade);
CREATE INDEX idx_patrimonio_categoria ON public.patrimonio USING btree (id_categoria);
CREATE INDEX idx_patrimonio_ativo ON public.patrimonio USING btree (ativo);
CREATE INDEX idx_patrimonio_visualizacoes ON public.patrimonio USING btree (visualizacoes DESC);
CREATE INDEX idx_patrimonio_coords ON public.patrimonio USING btree (latitude, longitude);
CREATE INDEX idx_foto_patrimonio ON public.foto USING btree (id_patrimonio);
CREATE INDEX idx_transporte_patrimonio ON public.transporte USING btree (id_patrimonio);
CREATE INDEX idx_denuncia_patrimonio ON public.denuncia_vandalismo USING btree (id_patrimonio);
CREATE INDEX idx_denuncia_status ON public.denuncia_vandalismo USING btree (status);
CREATE INDEX idx_favorito_usuario ON public.favorito USING btree (id_usuario);
CREATE INDEX idx_visualizacoes_log_patrimonio ON public.visualizacoes_log USING btree (patrimonio_id);
CREATE INDEX idx_visualizacoes_log_visto_em ON public.visualizacoes_log USING btree (visto_em DESC);

-- Trigger para atualização automática da coluna atualizado_em
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.atualizado_em = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_patrimonio_updated_at
BEFORE UPDATE ON public.patrimonio
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_denuncia_updated_at
BEFORE UPDATE ON public.denuncia_vandalismo
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
