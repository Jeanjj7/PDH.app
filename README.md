# PDH – Portal de Descoberta Histórica
> *"Descubra a história. Explore o patrimônio."*

[![UniFAFIRE](https://img.shields.io/badge/Projeto%20Integrador-UniFAFIRE-blue.svg)](https://unifafire.edu.br)
[![ODS 11](https://img.shields.io/badge/ONU%20ODS%2011-Cidades%20Sustent%C3%A1veis-orange.svg)](https://brasil.un.org/pt-br/sdgs/11)
[![WCAG AA](https://img.shields.io/badge/Acessibilidade-WCAG%202.1%20AA-green.svg)](https://www.w3.org/WAI/WCAG21/quickref/)
[![Stack](https://img.shields.io/badge/Front--End-Vanilla%20ES%20Modules-yellow.svg)]()
[![BaaS](https://img.shields.io/badge/Back--End-Supabase%20%7C%20PostgreSQL-3ECF8E.svg)](https://supabase.com)

---

## 1. Visão Geral do Projeto

O **PDH (Portal de Descoberta Histórica)** é uma plataforma web responsiva, inclusiva e acessível desenvolvida no âmbito do **Projeto Integrador do UniFAFIRE (Recife-PE)**, alinhada à **Meta 11.4 do Objetivo de Desenvolvimento Sustentável da ONU (ODS 11 - Cidades e Comunidades Sustentáveis)**.

### O Problema
Informações sobre monumentos, fortes, igrejas e sítios históricos em Pernambuco encontram-se dispersas entre acervos fechados, portais governamentais de difícil navegação e guias desatualizados. Isso desestimula saídas pedagógicas de escolas, visitas turísticas conscientes e dificulta o reporte rápido de atos de vandalismo aos órgãos competentes.

### A Solução
O PDH centraliza o conhecimento histórico com rigor curatorial e fontes oficiais (IPHAN, Fundarpe), oferecendo:
- **Mapa Interativo do Estado de Pernambuco** em Leaflet com agrupamento inteligente de pontos (clusters), contorno vetorial do estado e geolocalização acessível.
- **Catálogo de Patrimônios com Pesquisa Textual** e filtros rápidos para Recife, Olinda e municípios do Agreste, Sertão e Zona da Mata.
- **Fichas Detalhadas de Monumentos** contendo histórico contextualizado, coordenadas oficiais, galeria com textos alternativos (WCAG AA) e modais de mobilidade urbana (ônibus, metrô, ciclovia, estacionamento).
- **Canal Aberto de Denúncia de Vandalismo** sem coleta de dados pessoais (em estrita conformidade com a LGPD), com validação anti-spam e geração de protocolo para acompanhamento.
- **Área Administrativa para Curadores** com proteção de segurança por Row Level Security (RLS) no PostgreSQL.

---

## 2. Tecnologias Utilizadas (Stack)

- **Front-end**: HTML5 Semântico, CSS3 Moderno (design system próprio com variáveis CSS, responsividade Mobile-First, flexbox/grid e contraste testado) e JavaScript Moderno (ES Modules). *Zero dependência de frameworks pesados.*
- **Back-end & BaaS**: **Supabase** (PostgreSQL 15+, Supabase Auth, Storage e RLS em todas as tabelas).
- **Mapas e Georreferenciamento**: **Leaflet** + **OpenStreetMap** (sem APIs pagas) + **Leaflet.markercluster** + GeoJSON com o contorno de Pernambuco.
- **Sem Java Spring Boot nem MySQL**, atendendo estritamente às especificações do projeto.

---

## 3. Estrutura de Pastas

```
testepdh/
├── index.html                   # Página Inicial com Mapa Integrado e Destaques
├── 404.html                     # Página 404 de erro com Mascote Capivara
├── .env.example                 # Exemplo de configuração de variáveis públicas
├── README.md                    # Documentação do projeto em português
├── assets/                      # Identidade visual oficial e mascote
│   └── img/
│       ├── logo.png / .webp     # Logo oficial circular do PDH (WebP otimizado)
│       ├── mascote.png / .webp  # Mascote Capivara Exploradora com lupa
│       ├── favicon-32x32.png    # Favicon para abas do navegador
│       ├── apple-touch-icon.png # Ícone 180x180 para dispositivos móveis
│       └── placeholder-patrimonio.png # Imagem de reserva para fallback onerror
├── database/                    # Scripts SQL para o banco de dados Supabase
│   ├── schema.sql               # Definição das tabelas, constraints e índices
│   ├── policies.sql             # Políticas completas de RLS (Row Level Security)
│   ├── admin.sql                # Configuração do Administrador, is_admin() e RLS
│   └── seed.sql                 # Carga de dados reais com 23 patrimônios em PE
├── pages/                       # Páginas da aplicação web
│   ├── mapa.html                # Mapa dedicado de Pernambuco em tela cheia (100vh)
│   ├── busca.html               # Catálogo de busca com filtros e ordenação
│   ├── patrimonio.html          # Detalhes, fotos, coordenadas e transporte
│   ├── denuncia.html            # Canal de comunicação de danos com protocolo LGPD
│   ├── login.html               # Login de visitantes e curadores
│   ├── cadastro.html            # Cadastro de visitantes para favoritos
│   ├── favoritos.html           # Gestão de patrimônios favoritados pelo usuário
│   ├── admin.html               # Painel administrativo: CRUD e moderação
│   └── 404.html                 # Página 404 na subpasta pages/
├── css/                         # Design System e estilos modulares
│   ├── variables.css            # Tokens de cor, tipografia e espaçamento
│   ├── base.css                 # Reset, tipografia e acessibilidade WCAG
│   ├── components.css           # Header, cards, badges, botões e mascote
│   └── map.css                  # Estilização do Leaflet, popups e clusters
├── js/                          # Módulos JavaScript (ES Modules)
│   ├── config.js                # Cores por cidade (RNF07), limites de PE e validação
│   ├── supabaseClient.js        # Inicialização do cliente Supabase com fallback
│   ├── auth.js                  # Controle de autenticação e sessão
│   ├── patrimonios.js           # Serviços de consulta, CRUD e favoritos
│   ├── mapa.js                  # Leaflet, cores por cidade, clusters e Noronha
│   ├── filtros.js               # Gerenciador reativo de filtros
│   ├── busca.js                 # Lógica da página de pesquisa avançada
│   ├── denuncias.js             # Validação de evidência, rate limit e protocolo
│   ├── admin.js                 # Controle do painel curatorial
│   └── data/                    # Dados locais de resiliência e georreferenciamento
│       ├── localSeed.js         # Coleção espelho dos patrimônios para uso offline
│       └── pernambuco.geojson   # Malha oficial simplificada do IBGE (UF 26)
└── docs/                        # Documentação técnica e de testes
    └── testes.md                # Matriz de casos de teste, RF, RNF, RN e cartografia
```

---

## 4. Passo a Passo de Configuração no Supabase

### Passo 1: Criar o Projeto no Supabase
1. Acesse [supabase.com](https://supabase.com) e crie uma conta gratuita.
2. Clique em **"New Project"**, defina o nome (ex.: `pdh-pe`) e uma senha forte para o banco de dados. Escolha a região mais próxima (ex.: `sa-east-1` - São Paulo).

### Passo 2: Executar os Scripts SQL no SQL Editor
No painel do Supabase, acesse a aba **SQL Editor** no menu lateral esquerdo e execute os scripts na ordem abaixo:
1. Abra o arquivo `database/schema.sql`, cole todo o conteúdo no editor e clique em **Run** (criação das tabelas e índices).
2. Abra o arquivo `database/policies.sql` (ou `database/admin.sql`), cole o conteúdo e clique em **Run** para ativar o **Row Level Security (RLS)**, a função `public.is_admin()` e as permissões de Storage.
3. Abra o arquivo `database/seed.sql`, cole o conteúdo e clique em **Run** para carregar os 23 patrimônios históricos reais de Pernambuco.

### Passo 3: Configurar os Buckets de Storage
O script `database/admin.sql` já cria e configura as políticas dos buckets automaticamente. Certifique-se apenas de que constam no menu **Storage**:
1. Bucket `patrimonios`: **Public bucket** (fotos públicas; upload e exclusão restritos a administradores via `is_admin()`).
2. Bucket `denuncias`: **Private bucket** (evidências de vandalismo restritas à moderação administrativa).

### Passo 4: Criar o Primeiro Administrador de Forma Segura (Sem Senha no Código)
> **Atenção:** Em estrita conformidade com a regra de negócio **RN02**, administradores **NUNCA** são criados por cadastro público na página web (`pages/cadastro.html`), e nenhuma senha de administrador é gravada no código. O papel de admin nunca utiliza `user_metadata` (editável pelo próprio usuário), sendo validado unicamente pela tabela `administrador` via `public.is_admin()`.

Siga este procedimento seguro:
1. **(a) Criar o usuário no painel do Supabase:**
   - Acesse **Authentication > Users** no painel do seu projeto Supabase.
   - Clique em **"Add user" > "Create user"**.
   - Defina o e-mail e uma senha forte de sua escolha (ex.: seu e-mail institucional ou pessoal).
   - Marque a opção de confirmação automática de e-mail (Auto Confirm User), se desejar login imediato.
2. **(b) Promover o usuário criado a Administrador via SQL:**
   - Acesse o **SQL Editor** no painel do Supabase.
   - Execute o SQL abaixo substituindo o placeholder `'SEU_EMAIL_AQUI'` pelo e-mail exato cadastrado no passo anterior:

```sql
-- Insere o usuário na tabela administrador vinculando ao seu UID em auth.users
INSERT INTO public.administrador (id, nome, email, cargo, ativo)
SELECT 
    id,
    'Curador Geral PDH',
    email,
    'Curador de Patrimônio UniFAFIRE',
    true
FROM auth.users
WHERE email = 'SEU_EMAIL_AQUI'
ON CONFLICT (id) DO UPDATE 
SET ativo = true,
    email = EXCLUDED.email;
```

Pronto! Agora este usuário possui acesso administrativo real, protegido por Row Level Security no banco de dados e reconhecido pelo painel em `pages/admin.html`.

### Passo 5: Conectar as Credenciais no Front-end
Você pode conectar suas credenciais do Supabase de duas formas:
- **Pela Interface Web**: Acesse `pages/login.html` ou `pages/admin.html`, insira sua **URL** e **Anon Key** na aba "Conectar Supabase Remoto" e salve.
- **Ou via código**: Copie `.env.example` para `.env` ou defina as credenciais em `window.PDH_CONFIG` no `index.html`.

---

## 5. Como Rodar o Projeto Localmente

Por utilizar **ES Modules modernos (`import/export`)**, a aplicação deve ser servida via protocolo HTTP local (evitando restrições de CORS do protocolo `file://`).

### Opção A: Usando Python (Recomendado)
Se tiver Python instalado, abra o terminal na pasta do projeto e execute:
```bash
# Python 3
python -m http.server 3000
```
Em seguida, abra o navegador em: [http://localhost:3000](http://localhost:3000)

### Opção B: Usando Node.js / npx serve
```bash
npx serve .
```

### Opção C: Extensão Live Server (VS Code)
Abra a pasta no VS Code, clique com o botão direito no `index.html` e selecione **"Open with Live Server"**.

---

## 6. Como Adicionar Novas Fotos aos Patrimônios (Modo Demonstração)

Você pode adicionar novas fotos a qualquer monumento de forma simples e direta, sem precisar de banco de dados remoto:

1. **Passo 1 (Salvar a imagem):** Coloque o arquivo de imagem (`.jpg`, `.png` ou `.webp`, até 5 MB) dentro da pasta `assets/img/patrimonios/NOME-DO-PATRIMONIO/` (ou em qualquer subpasta dentro de `assets/img/patrimonios/`).
2. **Passo 2 (Registrar a foto):** Abra o arquivo `js/data/fotos.js` e acrescente uma linha no array `FOTOS_EXTRAS`:
   ```javascript
   {
       patrimonio: "castelo-sao-joao-brennand", // nome, slug ou UUID do monumento
       arquivo: "assets/img/patrimonios/NOME-DO-PATRIMONIO/sua-foto.jpg",
       legenda: "Legenda descritiva da foto",
       alt: "Texto alternativo acessível para leitor de tela (WCAG AA)",
       credito: "Nome do autor ou acervo institucional"
   }
   ```
3. **Passo 3 (Visualizar na galeria):** Abra ou recarregue a página do patrimônio no navegador (`pages/patrimonio.html?id=...`). A nova foto será carregada automaticamente na galeria com miniatura clicável (suporte de até 12 fotos) e na visualização principal em proporção 16/9 com ajuste cover!

---

## 7. Funcionalidades e Requisitos Implementados

### Requisitos Funcionais (RF)
- [x] **RF01**: Pesquisa textual rápida por palavras-chave com debounce.
- [x] **RF02**: Ordenação de resultados por relevância, alfabética (A-Z/Z-A) e data de construção.
- [x] **RF03**: Resumo histórico contextualizado e validado para todos os patrimônios.
- [x] **RF04**: Endereço oficial e coordenadas geográficas exatas com mini-mapa focalizado.
- [x] **RF05**: Galeria de fotos em alta resolução com legendas, créditos e atributo `alt` detalhado.
- [x] **RF06**: Mapa interativo de Pernambuco com Leaflet, OpenStreetMap, clusters e popups informativos.
- [x] **RF07**: Categorização tipológica com ícones SVG acessíveis (Fortificações, Templos, Casarios, Pontes, Museus, Praças).
- [x] **RF08**: Cadastro de novos patrimônios exclusivo para administradores autenticados.
- [x] **RF09**: Edição de dados de patrimônios existente por administradores.
- [x] **RF10**: Inativação (soft delete) e exclusão física de registros por curadores.
- [x] **RF11**: Atalho de 1 clique para filtro exclusivo do acervo de **Recife**.
- [x] **RF12**: Atalho de 1 clique para filtro exclusivo do acervo de **Olinda**.
- [x] **RF13**: Canal aberto de comunicação de danos/vandalismo com upload de evidência, validação e protocolo.
- [x] **Extra**: Sistema de favoritos com login e sincronização de acervo pessoal.

### Requisitos Não-Funcionais (RNF) & Regras de Negócio (RN)
- [x] **RNF01**: Interface limpa e intuitiva, que dispensa qualquer treinamento.
- [x] **RNF02**: Arquitetura Mobile-First totalmente responsiva de 360px a 4K.
- [x] **RNF03**: Alta performance com carregamento de telas em menos de 1 segundo.
- [x] **RNF04**: Segurança robusta com Supabase Auth e RLS ativado em 100% das tabelas.
- [x] **RNF05**: Acessibilidade WCAG 2.1 AA (contraste 13.5:1, foco visível `:focus-visible`, links de salto e navegação por teclado).
- [x] **RNF06**: Conformidade estrita com a LGPD (denúncia anônima sem dados sensíveis e geolocalização não gravada).
- [x] **RNF07**: Código e banco de dados prontos para expansão para todos os 184 municípios de Pernambuco.
- [x] **RN01**: Consulta ao mapa, acervo e história 100% livre e sem exigência de cadastro.
- [x] **RN02**: Criação de administradores bloqueada para formulários públicos.
- [x] **RN03**: Exigência de todos os campos obrigatórios (nome, cidade, categoria, coordenadas, fonte e foto com `alt`).
- [x] **RN04**: Todo resumo histórico referencia a fonte bibliográfica institucional oficial (IPHAN/Fundarpe).

---

## 8. Identidade Visual, Mascote e Georreferenciamento

- **Logo Oficial**: Emblema circular oficial com a Capivara Exploradora sob a lupa, pontes e arquitetura colonial de Pernambuco. Otimizada em WebP (52 KB) e PNG com fallback `<picture>`, mantendo proporção e contraste na navbar e no rodapé.
- **Mascote Oficial**: Capivara Exploradora de cartola, casaco verde e lupa. Presente no Hero da página inicial, estados vazios de busca e mapa, telas de carregamento/não localizado, confirmação de denúncia, página 404 e rodapé.
- **Favicons**: Gerados nos padrões web `favicon-32x32.png` e `apple-touch-icon-180x180.png`.
- **Cores Canônicas por Cidade nos Marcadores**:
  - `Recife`: Azul Escuro (`#0B2A5B`)
  - `Olinda`: Verde Escuro (`#14532D`)
  - `Demais Cidades`: Terracota Colonial (`#B84A28`)
  - `Fernando de Noronha`: Turquesa Recife (`#0D828A`)
  - Centralizadas em `js/config.js` (RNF07) com clusters de cor predominante.
- **Malha Territorial Oficial do IBGE**:
  - Arquivo: `js/data/pernambuco.geojson`.
  - Malha estadual simplificada oficial baixada via API de Serviços de Dados do IBGE (`https://servicodados.ibge.gov.br/api/v3/malhas/estados/26?formato=application/vnd.geo+json`).
  - Representa a faixa contínua integral de Pernambuco, do litoral atlântico até a divisa com o Piauí.
  - Zoom inicial continental (`fitBounds`) com botão dedicado para transição suave a **Fernando de Noronha**.

---

## 9. Contribuições e Licença

Desenvolvido para o **Projeto Integrador UniFAFIRE (Recife-PE)**.  
Open-source sob licença acadêmica. Sinta-se livre para clonar, testar e expandir!
Distribuído sob licença educacional e acadêmica aberta.
