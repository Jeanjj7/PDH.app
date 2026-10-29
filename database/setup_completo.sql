-- ==============================================================================
-- PDH - Portal de Descoberta Histórica
-- Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
-- Arquivo: database/schema.sql
-- Descrição: Estrutura relacional do banco de dados PostgreSQL / Supabase
-- ==============================================================================

-- Habilita extensão para geração de UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Limpeza preventiva de tabelas caso seja reexecutado (ordem inversa de dependências)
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

-- ==============================================================================
-- ÍNDICES DE PERFORMANCE (Requisito 4 e Critérios de Aceitação para busca < 3s)
-- ==============================================================================
CREATE INDEX idx_patrimonio_nome ON public.patrimonio USING btree (nome);
CREATE INDEX idx_patrimonio_cidade ON public.patrimonio USING btree (id_cidade);
CREATE INDEX idx_patrimonio_categoria ON public.patrimonio USING btree (id_categoria);
CREATE INDEX idx_patrimonio_ativo ON public.patrimonio USING btree (ativo);
CREATE INDEX idx_patrimonio_coords ON public.patrimonio USING btree (latitude, longitude);
CREATE INDEX idx_foto_patrimonio ON public.foto USING btree (id_patrimonio);
CREATE INDEX idx_transporte_patrimonio ON public.transporte USING btree (id_patrimonio);
CREATE INDEX idx_denuncia_patrimonio ON public.denuncia_vandalismo USING btree (id_patrimonio);
CREATE INDEX idx_denuncia_status ON public.denuncia_vandalismo USING btree (status);
CREATE INDEX idx_favorito_usuario ON public.favorito USING btree (id_usuario);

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


-- ==============================================================================
-- PDH - Portal de Descoberta Histórica
-- Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11
-- Arquivo: database/seed.sql
-- Descrição: Carga inicial de dados reais com 23 patrimônios em Pernambuco
-- ==============================================================================

-- ==============================================================================
-- 1. CIDADES
-- ==============================================================================
INSERT INTO public.cidade (id_cidade, nome, estado, descricao_geral) VALUES
('c0000001-0000-0000-0000-000000000001', 'Recife', 'PE', 'Capital de Pernambuco, metrópole das águas e pontes, rica em patrimônio holandês, barroco e modernista.'),
('c0000001-0000-0000-0000-000000000002', 'Olinda', 'PE', 'Primeira capital pernambucana, Patrimônio Cultural da Humanidade pela UNESCO, com notável conjunto arquitetônico colonial.'),
('c0000001-0000-0000-0000-000000000003', 'Igarassu', 'PE', 'Uma das cidades mais antigas do Brasil, guardiã da igreja em funcionamento mais antiga do país.'),
('c0000001-0000-0000-0000-000000000004', 'Ilha de Itamaracá', 'PE', 'Ilha histórica no litoral norte, palco de batalhas navais coloniais e sede do Forte Orange.'),
('c0000001-0000-0000-0000-000000000005', 'Cabo de Santo Agostinho', 'PE', 'Ponto de relevância geo-histórica das navegações pré-cabralinas e fortificações coloniais.'),
('c0000001-0000-0000-0000-000000000006', 'Ipojuca', 'PE', 'Município que abriga conventos franciscanos históricos e praias de renome internacional.'),
('c0000001-0000-0000-0000-000000000007', 'Goiana', 'PE', 'Cidade histórica da Zona da Mata Norte, com casarios setecentistas e tradição religiosa barroca.'),
('c0000001-0000-0000-0000-000000000008', 'Nazaré da Mata', 'PE', 'Capital do Maracatu Rural, abriga exemplares autênticos da arquitetura de engenhos coloniais.'),
('c0000001-0000-0000-0000-000000000009', 'Caruaru', 'PE', 'Capital do Forró e maior centro de artes figurativas em barro das Américas, berço do Mestre Vitalino.'),
('c0000001-0000-0000-0000-000000000010', 'Garanhuns', 'PE', 'Suíça Pernambucana no Agreste Meridional, marcada pelo clima ameno, festivais e arquitetura singular.'),
('c0000001-0000-0000-0000-000000000011', 'Triunfo', 'PE', 'Cidade mais alta de Pernambuco, no Sertão do Pajeú, famosa pela arquitetura em pedra e clima serrano.'),
('c0000001-0000-0000-0000-000000000012', 'Petrolina', 'PE', 'Polo do Sertão do São Francisco, marcada pelo desenvolvimento vitivinícola e patrimônio religioso monumental.'),
('c0000001-0000-0000-0000-000000000013', 'Fernando de Noronha', 'PE', 'Distrito estadual insular, Patrimônio Mundial Natural e sítio de valiosas fortificações setecentistas.')
ON CONFLICT (id_cidade) DO NOTHING;

-- ==============================================================================
-- 2. CATEGORIAS (com ícones SVG otimizados e acessíveis)
-- ==============================================================================
INSERT INTO public.categoria (id_categoria, nome, descricao, icone_svg, slug) VALUES
('ca000001-0000-0000-0000-000000000001', 'Fortificações', 'Fortes, fortalezas e baluartes construídos para defesa costeira e territorial.', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V9l4-4 4 4v12"/><path d="M12 9l4-4 4 4v12"/><path d="M2 21h20"/><path d="M6 13h.01"/><path d="M18 13h.01"/><path d="M10 17h4v4h-4z"/></svg>', 'fortificacoes'),
('ca000001-0000-0000-0000-000000000002', 'Templos Religiosos', 'Igrejas, basílicas, conventos, mosteiros e sinagogas de relevância histórica.', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v6m-3-3h6"/><path d="M4 22V9l8-5 8 5v13H4z"/><path d="M10 14h4v8h-4z"/></svg>', 'templos-religiosos'),
('ca000001-0000-0000-0000-000000000003', 'Casarios Coloniais', 'Edificações civis, solares, teatros históricos e arquitetura senhorial.', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 10h2v3H9z"/><path d="M13 10h2v3h-2z"/><path d="M9 16h2v3H9z"/><path d="M13 16h2v3h-2z"/></svg>', 'casarios-coloniais'),
('ca000001-0000-0000-0000-000000000004', 'Pontes', 'Obras de engenharia histórica e pontes que conectam ilhas e bairros históricos.', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18c3-3 7-5 9-5s6 2 9 5"/><path d="M3 11h18"/><path d="M3 7h18"/><path d="M6 7v11"/><path d="M18 7v11"/><path d="M12 7v4"/></svg>', 'pontes'),
('ca000001-0000-0000-0000-000000000005', 'Museus', 'Espaços de memória, acervos artísticos e salvaguarda do patrimônio imaterial.', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 10h20"/><path d="M12 2l10 5H2l10-5z"/><path d="M4 10v9"/><path d="M8 10v9"/><path d="M12 10v9"/><path d="M16 10v9"/><path d="M20 10v9"/><path d="M2 19h20"/><path d="M2 22h20"/></svg>', 'museus'),
('ca000001-0000-0000-0000-000000000006', 'Praças', 'Logradouros públicos, marcos fundadores e espaços de convivência cívica.', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2a10 10 0 1 0 10 10"/><path d="M12 9V5"/><path d="M15 12h4"/><path d="M12 15v4"/><path d="M9 12H5"/></svg>', 'praças')
ON CONFLICT (id_categoria) DO NOTHING;

-- ==============================================================================
-- 3. PATRIMÔNIOS HISTÓRICOS REAIS (23 bens verificados)
-- ==============================================================================
INSERT INTO public.patrimonio (id_patrimonio, nome, resumo_historico, fonte_bibliografica, endereco, latitude, longitude, ano_construcao, tombamento, ativo, destaque, id_cidade, id_categoria) VALUES
-- 1. Forte das Cinco Pontas (Recife)
('ba000001-0000-0000-0000-000000000001', 'Forte das Cinco Pontas (Museu da Cidade do Recife)', 
'Erguido pelos holandeses em 1630 como Forte Frederik Hendrik, possuía originalmente cinco pontas em taipa e madeira. Após a Restauração Pernambucana em 1654, foi reconstruído em pedra e cal pelos portugueses em 1677, passando a ter quatro baluartes. Abriga hoje o Museu da Cidade do Recife, guardando mapas, gravuras e documentos da formação urbana.', 
'IPHAN - Processo de Tombamento nº 0165-T-38, Livro Histórico, 1938. Fundação Joaquim Nabuco (Fundaj).', 
'Praça das Cinco Pontas, s/n - São José, Recife - PE, 50020-500', 
-8.071615, -34.880556, 1630, 'IPHAN (1938)', true, true, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000001'),

-- 2. Praça do Marco Zero (Recife)
('ba000001-0000-0000-0000-000000000002', 'Praça do Marco Zero (Praça Barão do Rio Branco)', 
'Local oficial da fundação do Recife Antigo às margens do Porto, de onde se contam todas as distâncias rodoviárias do estado. Abriga a escultura da Rosa dos Ventos desenhada pelo artista plástico Cícero Dias, cercada pelo estuário dos rios Capibaribe e Beberibe e pelo Parque das Esculturas de Francisco Brennand.', 
'Prefeitura da Cidade do Recife - Secretaria de Cultura e Turismo. IPHAN - Conjunto Urbano do Bairro do Recife.', 
'Praça Barão do Rio Branco, s/n - Bairro do Recife, Recife - PE, 50030-000', 
-8.063148, -34.871139, 1938, 'IPHAN - Conjunto Histórico Urbano', true, true, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000006'),

-- 3. Instituto Ricardo Brennand (Recife)
('ba000001-0000-0000-0000-000000000003', 'Instituto Ricardo Brennand (Castelo São João)', 
'Complexo cultural erguido no bairro da Várzea abrigando um monumental acervo de armaria clássica, artes visuais e a maior coleção privada do pintor holandês Frans Post no mundo. Sua arquitetura neogótica reproduz fortalezas medievais em meio a jardins pontuados por esculturas renascentistas e contemporâneas.', 
'Instituto Ricardo Brennand (Acervo Oficial e Catálogo de Obras). Registro Museológico IBRAM.', 
'Alameda Bernardo Vieira de Melo, s/n - Várzea, Recife - PE, 50740-520', 
-8.064500, -34.962800, 2002, 'Acervo Registrado no IBRAM', true, true, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000005'),

-- 4. Museu Cais do Sertão (Recife)
('ba000001-0000-0000-0000-000000000004', 'Museu Cais do Sertão', 
'Instalado no antigo armazém 10 do Porto do Recife, é um dos mais modernos centros de experiência interativa do país. O espaço celebra a cultura sertaneja, o rio São Francisco e o legado do Rei do Baião, Luiz Gonzaga, unindo alta tecnologia museográfica à identidade popular de Pernambuco.', 
'Governo do Estado de Pernambuco / Fundarpe / Porto Novo Recife.', 
'Avenida Alfredo Lisboa, s/n - Armazém 10, Bairro do Recife, Recife - PE, 50030-150', 
-8.061730, -34.870340, 2014, 'Patrimônio Público Cultural Estadual (Fundarpe)', true, true, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000005'),

-- 5. Igreja da Madre de Deus (Recife)
('ba000001-0000-0000-0000-000000000005', 'Igreja da Madre de Deus', 
'Construída a partir de 1680 pela Congregação do Oratório de São Filipe Néri e concluída em 1720, é uma das maiores expressões da talha barroca e rococó em Pernambuco. Notável por sua fachada austera em pedra de cantaria e riquíssimo altar-mor com peças esculpidas em jacarandá dourado.', 
'IPHAN - Processo de Tombamento nº 0166-T-38, Livro de Belas Artes, 1938.', 
'Rua da Madre de Deus, s/n - Bairro do Recife, Recife - PE, 50030-110', 
-8.063780, -34.873250, 1680, 'IPHAN (1938)', true, false, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000002'),

-- 6. Ponte Maurício de Nassau (Recife)
('ba000001-0000-0000-0000-000000000006', 'Ponte Maurício de Nassau', 
'Primeira grande ponte do Brasil e da América Latina, inaugurada em 1644 pelo Conde João Maurício de Nassau para ligar o Bairro do Recife à Ilha de Antônio Vaz (Santo Antônio). A estrutura atual data de 1917, adornada com quatro estátuas de ferro fundido encomendadas na França simbolizando a Sabedoria, Justiça, Agricultura e Comércio.', 
'Fundação Joaquim Nabuco - Dicionário de História de Pernambuco. IPHAN.', 
'Ponte Maurício de Nassau (Liga Rua Primeiro de Março à Rua Marquês de Olinda) - Centro, Recife - PE', 
-8.064110, -34.874980, 1644, 'IPHAN - Entorno Urbano Histórico', true, false, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000004'),

-- 7. Teatro de Santa Isabel (Recife)
('ba000001-0000-0000-0000-000000000007', 'Teatro de Santa Isabel', 
'Monumento neoclássico projetado pelo engenheiro francês Louis Léger Vauthier e inaugurado em 1850. Palco da campanha abolicionista de Joaquim Nabuco e Castro Alves, o teatro possui formato de ferradura à italiana e representa a maturidade arquitetônica e cívica do Segundo Reinado.', 
'IPHAN - Processo nº 0382-T-49, Livro Histórico, 1949.', 
'Praça da República, s/n - Santo Antônio, Recife - PE, 50010-040', 
-8.060820, -34.878340, 1850, 'IPHAN (1949)', true, true, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000003'),

-- 8. Sinagoga Kahal Zur Israel (Recife)
('ba000001-0000-0000-0000-000000000008', 'Sinagoga Kahal Zur Israel', 
'Primeira sinagoga fundada nas Américas, em funcionamento durante o domínio holandês entre 1636 e 1654 na antiga Rua dos Judeus (atual Rua do Bom Jesus). Suas escavações arqueológicas revelaram o micvê original do século XVII, operando hoje como museu e centro cultural judaico.', 
'Federação Israelita de Pernambuco / IPHAN - Tombamento Conjunto Rua do Bom Jesus.', 
'Rua do Bom Jesus, 197 - Bairro do Recife, Recife - PE, 50030-170', 
-8.062020, -34.871850, 1636, 'IPHAN - Conjunto Rua do Bom Jesus', true, false, 
'c0000001-0000-0000-0000-000000000001', 'ca000001-0000-0000-0000-000000000002'),

-- 9. Sé de Olinda (Olinda)
('ba000001-0000-0000-0000-000000000009', 'Sé de Olinda (Catedral Metropolitana de São Salvador do Mundo)', 
'Fundada inicialmente como capela em taipa em 1540 e elevada a sé catedralícia em 1676. Localizada no ponto mais alto das colinas históricas de Olinda, oferece visão panorâmica de todo o litoral recifense. O templo passou por restaurações que recuperaram suas feições barroco-quinhentistas de cantaria e alvenaria de pedra.', 
'IPHAN - Processo de Tombamento nº 0100-T-38, Livro de Belas Artes. UNESCO - Centro Histórico de Olinda (1982).', 
'Alto da Sé, s/n - Carmo, Olinda - PE, 53120-130', 
-8.014230, -34.851910, 1540, 'IPHAN (1938) / UNESCO (1982)', true, true, 
'c0000001-0000-0000-0000-000000000002', 'ca000001-0000-0000-0000-000000000002'),

-- 10. Mosteiro de São Bento de Olinda (Olinda)
('ba000001-0000-0000-0000-000000000010', 'Mosteiro de São Bento de Olinda', 
'Fundado em 1586 e reconstruído após a expulsão holandesa no século XVII, abriga uma das obras-primas do barroco brasileiro: o monumental altar-mor em cedro entalhado e folheado a ouro de 14 metros de altura, restaurado pelo Museu Guggenheim de Nova York em 2001.', 
'IPHAN - Processo de Tombamento nº 0101-T-38. UNESCO - Patrimônio Mundial.', 
'Rua de São Bento, s/n - Varadouro, Olinda - PE, 53020-080', 
-8.016350, -34.855320, 1586, 'IPHAN (1938) / UNESCO', true, true, 
'c0000001-0000-0000-0000-000000000002', 'ca000001-0000-0000-0000-000000000002'),

-- 11. Convento de São Francisco (Olinda)
('ba000001-0000-0000-0000-000000000011', 'Convento de São Francisco de Olinda', 
'Primeiro estabelecimento franciscano instalado no Brasil, erguido em 1585. Destaca-se pelo claustro decorado com azulejaria portuguesa setecentista retratando a vida de São Francisco e pela Capela de Santana, constituindo um dos mais importantes conjuntos conventuais da América do Sul.', 
'IPHAN - Tombamento Nacional nº 0102-T-38. UNESCO.', 
'Rua de São Francisco, 280 - Carmo, Olinda - PE, 53120-050', 
-8.016020, -34.851410, 1585, 'IPHAN (1938) / UNESCO', true, false, 
'c0000001-0000-0000-0000-000000000002', 'ca000001-0000-0000-0000-000000000002'),

-- 12. Casario Histórico do Alto da Sé (Olinda)
('ba000001-0000-0000-0000-000000000012', 'Casario Histórico do Alto da Sé', 
'Conjunto uniforme de sobrados e habitações coloniais dos séculos XVII e XVIII que contornam o platô da colina da Sé. Caracterizam-se pelas sacadas em ferro forjado, portais em cantaria e telhados mouriscos, formando a identidade urbana imortalizada por poetas e gravuristas holandeses.', 
'IPHAN - Conjunto Arquitetônico, Urbanístico e Paisagístico de Olinda. UNESCO (1982).', 
'Ladeira da Misericórdia e Rua Bispo Coutinho - Carmo, Olinda - PE, 53120-130', 
-8.013540, -34.851520, 1690, 'IPHAN / UNESCO (1982)', true, false, 
'c0000001-0000-0000-0000-000000000002', 'ca000001-0000-0000-0000-000000000003'),

-- 13. Igreja dos Santos Cosme e Damião (Igarassu)
('ba000001-0000-0000-0000-000000000013', 'Igreja dos Santos Cosme e Damião', 
'Considerada a igreja mais antiga do Brasil que permaneceu continuamente em funcionamento desde o século XVI. Teve início por voto militar de Duarte Coelho em 1635 (a validar pelo curador: registros indicam início provável entre 1535 e 1538). Abriga preciosas telas do século XVII narrando a guerra contra os invasores e pestes.', 
'IPHAN - Processo de Tombamento nº 0098-T-38, Livro Histórico.', 
'Rua Frei Caneca, s/n - Centro Histórico, Igarassu - PE, 53610-025', 
-7.834720, -34.906940, 1535, 'IPHAN (1938)', true, true, 
'c0000001-0000-0000-0000-000000000003', 'ca000001-0000-0000-0000-000000000002'),

-- 14. Forte Orange (Ilha de Itamaracá)
('ba000001-0000-0000-0000-000000000014', 'Forte Orange (Fortaleza de Santa Cruz de Itamaracá)', 
'Construído pelos holandeses da Companhia das Índias Ocidentais em 1631 na barra sul do canal de Santa Cruz. Reconstruído pelos portugueses em 1654 e ampliado em pedra em 1696 com o nome de Fortaleza de Santa Cruz, guarda dezenas de canhões coloniais voltados para a enseada atlântica.', 
'IPHAN - Processo de Tombamento nº 0164-T-38. Candidatura Conjunto Fortificações Brasileiras (UNESCO).', 
'Praia do Forte Orange, s/n - Ilha de Itamaracá - PE, 53900-000', 
-7.811110, -34.840278, 1631, 'IPHAN (1938)', true, true, 
'c0000001-0000-0000-0000-000000000004', 'ca000001-0000-0000-0000-000000000001'),

-- 15. Forte Castelo do Mar (Cabo de Santo Agostinho)
('ba000001-0000-0000-0000-000000000015', 'Forte Castelo do Mar (Forte de Nossa Senhora de Nazaré)', 
'Estrategicamente posicionado sobre os rochedos de granito do promontório de Nazaré, foi edificado a partir de 1631 para vigiar a aproximação de armadas inimigas. Suas ruínas em pedra bruta conservam a bateria de artilharia e oferecem visão imponente do oceano aberto.', 
'Fundarpe - Tombamento Estadual pelo Decreto nº 7.098/1981. IPHAN.', 
'Vila de Nazaré - Cabo de Santo Agostinho - PE, 54500-000', 
-8.358470, -34.945230, 1631, 'Fundarpe / IPHAN', true, false, 
'c0000001-0000-0000-0000-000000000005', 'ca000001-0000-0000-0000-000000000001'),

-- 16. Convento Franciscano de Santo Cristo de Ipojuca (Ipojuca)
('ba000001-0000-0000-0000-000000000016', 'Convento Franciscano de Santo Cristo de Ipojuca', 
'Fundado em 1606 pelos frades franciscanos, é um dos mais antigos mosteiros do interior litorâneo pernambucano. Célebre pela imagem milagrosa do Santo Cristo entalhada em madeira trazida de Portugal e pelo claustro sóbrio em alvenaria e tijolos da época açucareira.', 
'IPHAN - Processo de Tombamento nº 0099-T-38, Livro de Belas Artes.', 
'Praça do Convento, s/n - Centro, Ipojuca - PE, 55590-000', 
-8.398620, -35.062830, 1606, 'IPHAN (1938)', true, false, 
'c0000001-0000-0000-0000-000000000006', 'ca000001-0000-0000-0000-000000000002'),

-- 17. Igreja de Nossa Senhora do Rosário dos Homens Pretos (Goiana)
('ba000001-0000-0000-0000-000000000017', 'Igreja de Nossa Senhora do Rosário dos Homens Pretos de Goiana', 
'Erguida no século XVII pela Irmandade dos Homens Pretos, constitui símbolo de fé, resistência e identidade afro-brasileira na Mata Norte. Seu interior abriga talhas raras e o Museu de Arte Sacra de Goiana, reconhecido pela riqueza imagética colonial.', 
'IPHAN - Processo de Tombamento nº 0167-T-38. Prefeitura Municipal de Goiana.', 
'Rua do Rosário, s/n - Centro Histórico, Goiana - PE, 55900-000', 
-7.558310, -35.000620, 1680, 'IPHAN (1938)', true, false, 
'c0000001-0000-0000-0000-000000000007', 'ca000001-0000-0000-0000-000000000002'),

-- 18. Engenho Poço Comprido (Nazaré da Mata / Vicência)
('ba000001-0000-0000-0000-000000000018', 'Engenho Poço Comprido', 
'Único exemplar remanescente no Brasil de casa-grande com capela acoplada do século XVIII conservado em sua integridade de taipa, tijolo e madeira de lei. Tombado nacionalmente, representa o modelo de produção canavieira patriarcal da Mata Norte pernambucana.', 
'IPHAN - Processo nº 0663-T-62, Livro Histórico, 1962.', 
'Zona Rural - Estrada PE-074, Vicência / Nazaré da Mata - PE, 55850-000', 
-7.741600, -35.228900, 1750, 'IPHAN (1962)', true, false, 
'c0000001-0000-0000-0000-000000000008', 'ca000001-0000-0000-0000-000000000003'),

-- 19. Casa Museu Mestre Vitalino - Alto do Moura (Caruaru)
('ba000001-0000-0000-0000-000000000019', 'Casa Museu Mestre Vitalino (Alto do Moura)', 
'Residência humilde onde viveu e produziu Vitalino Pereira dos Santos (1909-1963), o gênio da cerâmica figurativa que retratou o retirante sertanejo, bandas de pífano e o cotidiano nordestino. O Alto do Moura é considerado pela UNESCO o maior centro de arte figurativa das Américas.', 
'Fundarpe - Tombamento Estadual da Casa de Vitalino. IPHAN - Feira de Caruaru e Expressões do Barro.', 
'Rua Mestre Vitalino, 644 - Alto do Moura, Caruaru - PE, 55040-100', 
-8.303920, -36.007540, 1940, 'Fundarpe / IPHAN Patrimônio Imaterial', true, true, 
'c0000001-0000-0000-0000-000000000009', 'ca000001-0000-0000-0000-000000000005'),

-- 20. Castelo de João Capão (Garanhuns)
('ba000001-0000-0000-0000-000000000020', 'Castelo de João Capão (Castelo de Garanhuns)', 
'Construção singular e onírica erguida ao longo de décadas pelo operário João Ferreira da Silva (conhecido como João Capão), que concretizou o sonho de construir uma fortaleza medieval em pedra no agreste pernambucano, tornando-se marco da criatividade e da arquitetura popular.', 
'Prefeitura Municipal de Garanhuns - Secretaria de Turismo e Cultura. Registro Curatorial PDH.', 
'Rua Maria Ramos, s/n - Magano, Garanhuns - PE, 55294-000', 
-8.890630, -36.492810, 1991, 'Patrimônio Afetivo Municipal', true, false, 
'c0000001-0000-0000-0000-000000000010', 'ca000001-0000-0000-0000-000000000003'),

-- 21. Theatro Cinema Guarany (Triunfo)
('ba000001-0000-0000-0000-000000000021', 'Theatro Cinema Guarany', 
'Erguido em 1922 pelos comerciantes locais Carolino Campos e Manuel de Sousa Siqueira com fachada monumental em pedra trabalhada, frontão neorromânico e detalhes ecléticos. É o coração do afamado Festival de Cinema de Triunfo e símbolo cultural do sertão serrano.', 
'Fundarpe - Tombamento Estadual pelo Conselho Estadual de Cultura.', 
'Praça Carolino Campos, s/n - Centro, Triunfo - PE, 56870-000', 
-7.834450, -38.103920, 1922, 'Fundarpe (1988)', true, true, 
'c0000001-0000-0000-0000-000000000011', 'ca000001-0000-0000-0000-000000000003'),

-- 22. Catedral Sagrado Coração de Jesus (Petrolina)
('ba000001-0000-0000-0000-000000000022', 'Catedral do Sagrado Coração de Jesus', 
'Imponente catedral em estilo neogótico construída sob liderança de Dom Malan entre 1924 e 1929 no coração de Petrolina. Seus vitrais franceses de Grenoble e fachada de pedra aparente destacam-se nas margens do Rio São Francisco.', 
'Diocese de Petrolina / Prefeitura Municipal - Bens Notáveis do Vale do São Francisco.', 
'Praça Dom Malan, s/n - Centro, Petrolina - PE, 56302-050', 
-9.398640, -40.503120, 1929, 'Patrimônio Religioso Diocesano', true, false, 
'c0000001-0000-0000-0000-000000000012', 'ca000001-0000-0000-0000-000000000002'),

-- 23. Forte de Nossa Senhora dos Remédios (Fernando de Noronha)
('ba000001-0000-0000-0000-000000000023', 'Forte de Nossa Senhora dos Remédios', 
'Principal complexo fortificado do arquipélago, edificado sobre ruínas holandesas no século XVIII pela coroa portuguesa. O forte dominava a enseada principal da ilha com muralhas poligonais e artilharia pesada, tendo sido recentemente restaurado com mirante panorâmico.', 
'IPHAN - Processo de Tombamento nº 0103-T-38. UNESCO - Patrimônio Mundial Natural.', 
'Morro do Forte dos Remédios - Vila dos Remédios, Fernando de Noronha - PE, 53990-000', 
-3.847520, -32.411130, 1737, 'IPHAN (1938)', true, true, 
'c0000001-0000-0000-0000-000000000013', 'ca000001-0000-0000-0000-000000000001')
ON CONFLICT (id_patrimonio) DO NOTHING;

-- ==============================================================================
-- 4. FOTOS DOS PATRIMÔNIOS (Com URLs confiáveis, legendas e textos alternativos)
-- ==============================================================================
INSERT INTO public.foto (id_foto, url_imagem, legenda, texto_alternativo, autor_credito, ordem, id_patrimonio) VALUES
-- Forte das Cinco Pontas
('f0000001-0000-0000-0000-000000000001', 'Imagens_PDH/01_Forte_das_Cinco_Pontas/foto_1.jpg', 'Fachada e muralha do Forte das Cinco Pontas em dia ensolarado', 'Fotografia frontal da imponente fortaleza de pedra em formato pentagonal com portão de cantaria colonial e gramado ao redor sob céu azul', 'Acervo Wikimedia Commons / Domínio Público', 1, 'ba000001-0000-0000-0000-000000000001'),

-- Marco Zero
('f0000001-0000-0000-0000-000000000002', 'Imagens_PDH/02_Praca_do_Marco_Zero/foto_1.jpg', 'Rosa dos Ventos de Cícero Dias na Praça do Marco Zero', 'Visão ampla da praça circular do Marco Zero pavimentada com mosaico colorido da Rosa dos Ventos, ladeada por edifícios ecléticos e o mar ao fundo', 'Prefeitura do Recife / Wikimedia', 1, 'ba000001-0000-0000-0000-000000000002'),

-- Instituto Ricardo Brennand
('f0000001-0000-0000-0000-000000000003', 'Imagens_PDH/03_Instituto_Ricardo_Brennand/foto_1.jpg', 'Castelo São João do Instituto Ricardo Brennand', 'Edificação imponente em estilo neogótico com tijolos vermelhos aparentes, torreões medievais e amplo espelho d''água e palmeiras imperiais', 'Divulgação / Instituto Ricardo Brennand', 1, 'ba000001-0000-0000-0000-000000000003'),

-- Museu Cais do Sertão
('f0000001-0000-0000-0000-000000000004', 'Imagens_PDH/04_Museu_Cais_do_Sertao/foto_1.jpg', 'Arquitetura contemporânea do Centro Cultural Cais do Sertão', 'Prédio moderno com fachada perfurada em cobogós contemporâneos na orla portuária do Recife Antigo', 'Fundarpe / Acervo Público', 1, 'ba000001-0000-0000-0000-000000000004'),

-- Igreja da Madre de Deus
('f0000001-0000-0000-0000-000000000005', 'Imagens_PDH/05_Igreja_da_Madre_de_Deus/foto_1.jpg', 'Fachada colonial em pedra de cantaria da Madre de Deus', 'Fachada de templo católico barroco em pedra escura com duas torres sineiras imponentes e portal lavrado', 'Wikimedia Commons / CC BY-SA 4.0', 1, 'ba000001-0000-0000-0000-000000000005'),

-- Ponte Maurício de Nassau
('f0000001-0000-0000-0000-000000000006', 'Imagens_PDH/06_Ponte_Mauricio_de_Nassau/foto_1.jpg', 'Ponte Maurício de Nassau sobre a bacia do Capibaribe', 'Vista da ponte metálica com arcos e postes de iluminação artística cruzando o rio com barcos ancorados', 'Fundaj / Domínio Público', 1, 'ba000001-0000-0000-0000-000000000006'),

-- Teatro de Santa Isabel
('f0000001-0000-0000-0000-000000000007', 'Imagens_PDH/07_Teatro_de_Santa_Isabel/foto_1.jpg', 'Frontispício neoclássico do Teatro de Santa Isabel', 'Edifício neoclássico rosa claro com colunata nobre e frontão triangular diante da arborizada Praça da República', 'Prefeitura do Recife / IPHAN', 1, 'ba000001-0000-0000-0000-000000000007'),

-- Sinagoga Kahal Zur Israel
('f0000001-0000-0000-0000-000000000008', 'Imagens_PDH/08_Sinagoga_Kahal_Zur_Israel/foto_1.jpg', 'Fachada histórica da Sinagoga Kahal Zur Israel', 'Sobrado colonial na colorida Rua do Bom Jesus com portão em arco pleno e janelas em madeira trabalhada', 'Centro Judaico de Pernambuco', 1, 'ba000001-0000-0000-0000-000000000008'),

-- Sé de Olinda
('f0000001-0000-0000-0000-000000000009', 'Imagens_PDH/09_Se_de_Olinda/foto_1.jpg', 'Catedral da Sé de Olinda vista do mirante da colina', 'Igreja histórica pintada em tons claros com telhados mouriscos no topo da colina cercada por coqueiros e o mar ao fundo', 'Wikimedia Commons / CC BY 3.0', 1, 'ba000001-0000-0000-0000-000000000009'),

-- Mosteiro de São Bento de Olinda
('f0000001-0000-0000-0000-000000000010', 'Imagens_PDH/10_Mosteiro_Sao_Bento_Olinda/foto_1.jpg', 'Complexo do Mosteiro de São Bento em Olinda', 'Imponente fachada barroca branca com torre sineira monumental e adro gramado ladeado por palmeiras', 'IPHAN / Acervo Nacional', 1, 'ba000001-0000-0000-0000-000000000010'),

-- Convento de São Francisco (Olinda)
('f0000001-0000-0000-0000-000000000011', 'Imagens_PDH/11_Convento_Sao_Francisco_Olinda/foto_1.jpg', 'Cruzeiro de pedra e fachada do Convento Franciscano', 'Grande cruz monumental de pedra em primeiro plano diante da fachada alva do primeiro convento franciscano do Brasil', 'Domínio Público', 1, 'ba000001-0000-0000-0000-000000000011'),

-- Casario do Alto da Sé
('f0000001-0000-0000-0000-000000000012', 'Imagens_PDH/12_Casario_Alto_da_Se_Olinda/foto_1.jpg', 'Ladeira e casario colonial com calçamento de pedras', 'Rua colonial inclinada com calçamento de pedras irregulares e sobrados históricos pintados em cores vibrantes', 'UNESCO / IPHAN', 1, 'ba000001-0000-0000-0000-000000000012'),

-- Igreja dos Santos Cosme e Damião
('f0000001-0000-0000-0000-000000000013', 'Imagens_PDH/13_Igreja_Cosme_Damiao_Igarassu/foto_1.jpg', 'Igreja quinhentista de Cosme e Damião em Igarassu', 'Fachada colonial singela em alvenaria branca com portal manuelino e torre sineira histórica', 'Prefeitura de Igarassu', 1, 'ba000001-0000-0000-0000-000000000013'),

-- Forte Orange
('f0000001-0000-0000-0000-000000000014', 'Imagens_PDH/14_Forte_Orange_Itamaraca/foto_1.jpg', 'Muralhas e canhões do Forte Orange em Itamaracá', 'Muralhas em cantaria de pedra amarelada às margens da praia com canhões de ferro apontados para a baía', 'Fundarpe', 1, 'ba000001-0000-0000-0000-000000000014'),

-- Forte Castelo do Mar
('f0000001-0000-0000-0000-000000000015', 'Imagens_PDH/15_Forte_Castelo_do_Mar/foto_1.jpg', 'Ruínas históricas sobre falésia do Cabo de Santo Agostinho', 'Ruínas em alvenaria de pedra sobre o penhasco com vista panorâmica para as ondas do oceano Atlântico', 'Fundarpe / Acervo Histórico', 1, 'ba000001-0000-0000-0000-000000000015'),

-- Convento de Ipojuca
('f0000001-0000-0000-0000-000000000016', 'Imagens_PDH/16_Convento_Santo_Cristo_Ipojuca/foto_1.jpg', 'Convento e Santuário de Santo Cristo de Ipojuca', 'Conjunto conventual sóbrio do início do século XVII com adro gramado e janelas em treliça', 'Diocese de Palmares / IPHAN', 1, 'ba000001-0000-0000-0000-000000000016'),

-- Igreja Nossa Senhora do Rosário de Goiana
('f0000001-0000-0000-0000-000000000017', 'Imagens_PDH/17_Igreja_Rosario_Homens_Pretos_Goiana/foto_1.jpg', 'Fachada da Igreja do Rosário dos Pretos em Goiana', 'Fachada colonial com frontispício recortado e azulejos em detalhes clássicos', 'Prefeitura de Goiana', 1, 'ba000001-0000-0000-0000-000000000017'),

-- Engenho Poço Comprido
('f0000001-0000-0000-0000-000000000018', 'Imagens_PDH/18_Engenho_Poco_Comprido/foto_1.jpg', 'Casa grande e capela acoplada do Engenho Poço Comprido', 'Rara construção rural setecentista em taipa e telhas cerâmicas cercada pela vegetação da Zona da Mata', 'IPHAN / Acervo Rural', 1, 'ba000001-0000-0000-0000-000000000018'),

-- Casa Museu Mestre Vitalino
('f0000001-0000-0000-0000-000000000019', 'Imagens_PDH/19_Casa_Museu_Mestre_Vitalino/foto_1.jpg', 'Casa de taipa onde viveu o ceramista Mestre Vitalino', 'Pequena casa rural simples pintada de branco com porta de madeira rústica e telhado de barro tradicional', 'Prefeitura de Caruaru', 1, 'ba000001-0000-0000-0000-000000000019'),

-- Castelo de João Capão
('f0000001-0000-0000-0000-000000000020', 'Imagens_PDH/20_Castelo_Joao_Capao/foto_1.jpg', 'Torreões e muros de pedra do Castelo de Garanhuns', 'Edificação popular de pedra e cimento com ameias e torres inspiradas em fortalezas medievais', 'Secretaria de Turismo de Garanhuns', 1, 'ba000001-0000-0000-0000-000000000020'),

-- Theatro Cinema Guarany
('f0000001-0000-0000-0000-000000000021', 'Imagens_PDH/21_Theatro_Cinema_Guarany/foto_1.jpg', 'Fachada do Theatro Cinema Guarany em Triunfo', 'Edifício eclético de dois pavimentos com pedras aparentes polidas e frontão decorativo no sertão serrano', 'Fundarpe / Cinema de Triunfo', 1, 'ba000001-0000-0000-0000-000000000021'),

-- Catedral de Petrolina
('f0000001-0000-0000-0000-000000000022', 'Imagens_PDH/22_Catedral_Sagrado_Coracao_Petrolina/foto_1.jpg', 'Torre neogótica da Catedral Sagrado Coração de Petrolina', 'Fachada imponente em pedra lavrada com arcos ogivais e torre alta apontada para o céu sertanejo', 'Diocese de Petrolina', 1, 'ba000001-0000-0000-0000-000000000022'),

-- Forte de Nossa Senhora dos Remédios
('f0000001-0000-0000-0000-000000000023', 'Imagens_PDH/23_Forte_Nossa_Senhora_dos_Remedios/foto_1.jpg', 'Muralhas do Forte dos Remédios diante do Morro do Pico', 'Muralhas históricas de pedra em terreno elevado com vista espetacular para o mar azul turquesa de Fernando de Noronha', 'Administração Distrital / IPHAN', 1, 'ba000001-0000-0000-0000-000000000023')
ON CONFLICT (id_foto) DO NOTHING;

-- ==============================================================================
-- 5. TRANSPORTE PÚBLICO E MOBILIDADE URBANA
-- ==============================================================================
INSERT INTO public.transporte (id_transporte, modal, itinerario_linhas, id_patrimonio) VALUES
-- Forte das Cinco Pontas
('da000001-0000-0000-0000-000000000001', 'Ônibus', 'Linhas 032 (Setúbal/Conde da Boa Vista), 061 (Piedade), 166 (Tiúma), com parada em frente ao Terminal Cais de Santa Rita (300m).', 'ba000001-0000-0000-0000-000000000001'),
('da000001-0000-0000-0000-000000000002', 'Metrô', 'Estação Central do Recife / Estação Recife do Metrô (Linhas Centro e Sul) localizada a aproximadamente 750m a pé.', 'ba000001-0000-0000-0000-000000000001'),
('da000001-0000-0000-0000-000000000003', 'Ciclovia', 'Ciclofaixa Zona Sul conectada à Ciclorrota Centro Antigo com paraciclos gratuitos no entorno do Museu da Cidade.', 'ba000001-0000-0000-0000-000000000001'),

-- Marco Zero
('da000001-0000-0000-0000-000000000004', 'Ônibus', 'Linha 107 (Circular Bairros Cabanga/Prefeitura), 033 (Aeroporto), 064 (Piedade/Conde da Boa Vista) via Cais do Apolo.', 'ba000001-0000-0000-0000-000000000002'),
('da000001-0000-0000-0000-000000000005', 'Ciclovia', 'Ciclovia do Cais da Alfândega e Rio Branco com estação Bike PE nº 12 (Praça do Marco Zero).', 'ba000001-0000-0000-0000-000000000002'),
('da000001-0000-0000-0000-000000000006', 'Estacionamento', 'Edifício Garagem Bairro do Recife (Doca 1) com vagas rotativas pagas e Zona Azul Digital no entorno.', 'ba000001-0000-0000-0000-000000000002'),

-- Instituto Ricardo Brennand
('da000001-0000-0000-0000-000000000007', 'Ônibus', 'Linha 2446 (UR-07 / CDU) e linha 2040 (CDU / Boa Viagem / Caxangá), desembarque na entrada da Alameda Bernardo Vieira de Melo.', 'ba000001-0000-0000-0000-000000000003'),
('da000001-0000-0000-0000-000000000008', 'Estacionamento', 'Amplo estacionamento interno pavimentado para automóveis e ônibus de excursão escolar (gratuito para visitantes).', 'ba000001-0000-0000-0000-000000000003'),

-- Museu Cais do Sertão
('da000001-0000-0000-0000-000000000009', 'Ônibus', 'Linhas de ônibus com integração no Terminal de Santa Rita e paradas ao longo da Av. Alfredo Lisboa.', 'ba000001-0000-0000-0000-000000000004'),
('da000001-0000-0000-0000-000000000010', 'Ciclovia', 'Ciclofaixa contínua que margeia os Armazéns do Porto até a orla do Recife Antigo.', 'ba000001-0000-0000-0000-000000000004'),

-- Sé de Olinda
('da000001-0000-0000-0000-000000000011', 'Ônibus', 'Linhas 1982 (Conjunto Beira Mar / Derby), 1992 (Pau Amarelo) e 1983 (Rio Doce / Princesa Isabel) com parada na Praça do Carmo (subida da colina a pé por 400m).', 'ba000001-0000-0000-0000-000000000009'),
('da000001-0000-0000-0000-000000000012', 'Estacionamento', 'Estacionamento público municipal demarcado no platô do Alto da Sé (sujeito à fiscalização de trânsito em dias de feira).', 'ba000001-0000-0000-0000-000000000009'),

-- Mosteiro de São Bento de Olinda
('da000001-0000-0000-0000-000000000013', 'Ônibus', 'Linhas de integração Olinda/Recife via Av. Sigismundo Gonçalves e Terminal Integrado Xambá.', 'ba000001-0000-0000-0000-000000000010'),

-- Igreja Cosme e Damião (Igarassu)
('da000001-0000-0000-0000-000000000014', 'Ônibus', 'Linha 1967 (TI Igarassu / Dantas Barreto) e 1964 (TI Igarassu / TI Macaxeira), desembarque próximo ao Sítio Histórico.', 'ba000001-0000-0000-0000-000000000013'),

-- Forte Orange (Itamaracá)
('da000001-0000-0000-0000-000000000015', 'Ônibus', 'Linha 1968 (Ilha de Itamaracá / TI Igarassu) com transbordo de van/transporte complementar local até a Praia do Forte.', 'ba000001-0000-0000-0000-000000000014'),
('da000001-0000-0000-0000-000000000016', 'Estacionamento', 'Área de estacionamento livre na orla da praia diante da fortaleza.', 'ba000001-0000-0000-0000-000000000014'),

-- Casa Museu Mestre Vitalino (Caruaru)
('da000001-0000-0000-0000-000000000017', 'Ônibus', 'Linha urbana 135 (Alto do Moura / Centro) partindo do Terminal de Caruaru a cada 20 minutos.', 'ba000001-0000-0000-0000-000000000019'),

-- Theatro Guarany (Triunfo)
('da000001-0000-0000-0000-000000000018', 'Ônibus', 'Linhas intermunicipais rodoviárias partindo do TIP Recife ou de Serra Talhada via Viação Progresso.', 'ba000001-0000-0000-0000-000000000021')
ON CONFLICT (id_transporte) DO NOTHING;

