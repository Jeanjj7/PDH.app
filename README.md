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
├── .env.example                 # Exemplo de configuração de variáveis públicas
├── README.md                    # Documentação do projeto em português
├── database/                    # Scripts SQL para o banco de dados Supabase
│   ├── schema.sql               # Definição das tabelas, constraints e índices
│   ├── policies.sql             # Políticas completas de RLS (Row Level Security)
│   └── seed.sql                 # Carga de dados reais com 23 patrimônios em PE
├── pages/                       # Páginas da aplicação web
│   ├── mapa.html                # Mapa dedicado de Pernambuco em tela cheia (100vh)
│   ├── busca.html               # Catálogo de busca com filtros e ordenação
│   ├── patrimonio.html          # Detalhes, fotos, coordenadas e transporte
│   ├── denuncia.html            # Canal de comunicação de danos com protocolo LGPD
│   ├── login.html               # Login de visitantes e curadores
│   ├── cadastro.html            # Cadastro de visitantes para favoritos
│   ├── favoritos.html           # Gestão de patrimônios favoritados pelo usuário
│   └── admin.html               # Painel administrativo: CRUD e moderação
├── css/                         # Design System e estilos modulares
│   ├── variables.css            # Tokens de cor, tipografia e espaçamento
│   ├── base.css                 # Reset, tipografia e acessibilidade WCAG
│   ├── components.css           # Header, cards, badges, botões e mascote
│   └── map.css                  # Estilização do Leaflet, popups e clusters
├── js/                          # Módulos JavaScript (ES Modules)
│   ├── supabaseClient.js        # Inicialização do cliente Supabase com fallback
│   ├── auth.js                  # Controle de autenticação e sessão
│   ├── patrimonios.js           # Serviços de consulta, CRUD e favoritos
│   ├── mapa.js                  # Inicialização do Leaflet e marcadores
│   ├── filtros.js               # Gerenciador reativo de filtros
│   ├── busca.js                 # Lógica da página de pesquisa avançada
│   ├── denuncias.js             # Validação de evidência, rate limit e protocolo
│   ├── admin.js                 # Controle do painel curatorial
│   └── data/                    # Dados locais de resiliência e georreferenciamento
│       ├── localSeed.js         # Coleção espelho dos patrimônios para uso offline
│       └── pernambuco.geojson   # Contorno vetorial geográfico de Pernambuco
└── docs/                        # Documentação técnica e de testes
    └── testes.md                # Matriz de casos de teste, RF, RNF e RN
```

---

## 4. Passo a Passo de Configuração no Supabase

### Passo 1: Criar o Projeto no Supabase
1. Acesse [supabase.com](https://supabase.com) e crie uma conta gratuita.
2. Clique em **"New Project"**, defina o nome (ex.: `pdh-pe`) e uma senha forte para o banco de dados. Escolha a região mais próxima (ex.: `sa-east-1` - São Paulo).

### Passo 2: Executar os Scripts SQL no SQL Editor
No painel do Supabase, acesse a aba **SQL Editor** no menu lateral esquerdo e execute os scripts na ordem abaixo:
1. Abra o arquivo `database/schema.sql`, cole todo o conteúdo no editor e clique em **Run**.
2. Abra o arquivo `database/policies.sql`, cole o conteúdo e clique em **Run** para ativar o **Row Level Security (RLS)** em todas as tabelas.
3. Abra o arquivo `database/seed.sql`, cole o conteúdo e clique em **Run** para carregar os 23 patrimônios históricos reais de Pernambuco.

### Passo 3: Configurar os Buckets de Storage
Na aba **Storage** do Supabase:
1. Clique em **"New Bucket"** e crie um bucket chamado `patrimonios`:
   - Marque a opção **Public bucket** (fotos dos monumentos são públicas).
2. Crie outro bucket chamado `denuncias`:
   - Mantenha **Private bucket** (evidências de vandalismo são restritas à moderação).

### Passo 4: Criar o Usuário Administrador de Forma Segura (RN02)
> **Atenção:** Em conformidade com a regra de negócio **RN02**, administradores **NUNCA** são criados por cadastro público na página web.

Para criar o primeiro curador administrativo:
1. No painel do Supabase, vá em **Authentication > Users** e clique em **"Add user" > "Create user"**.
2. Digite o e-mail: `admin@pdh.pe.gov.br` e defina uma senha segura.
3. Copie o **User UID** gerado (formato UUID).
4. Volte ao **SQL Editor** e execute o comando abaixo, substituindo pelo UID copiado:

```sql
INSERT INTO public.administrador (id, nome, cargo)
VALUES (
    'COLE_AQUI_O_UID_DO_USUARIO_CRIADO',
    'Prof. Curador Histórico',
    'Curador de Patrimônio UniFAFIRE'
);
```

### Passo 5: Conectar as Credenciais no Front-end
Você pode conectar suas credenciais do Supabase de duas formas fáceis:
- **Pela Interface Web**: Faça login no portal, acesse `pages/admin.html`, clique na aba **"Conectar Supabase Remoto"**, insira sua **URL** e **Anon Key** e clique em salvar.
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

## 6. Funcionalidades e Requisitos Implementados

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

## 7. Identidade Visual e Mascote

- **Logotipo**: Lente investigativa integrada a traços clássicos e pórticos históricos em SVG.
- **Mascote**: Capivara Exploradora (utilizada em SVG nos estados vazios de busca e ilustrações de ajuda).
- **Paleta de Cores**:
  - `Azul PDH`: `#122B49`
  - `Ouro Patrimônio`: `#C69214`
  - `Terracota Colonial`: `#B84A28`
  - `Turquesa Recife`: `#0D828A`
  - `Areia Histórica`: `#F7F4EE`

---

## 8. Contribuições e Licença

Desenvolvido para o **Projeto Integrador UniFAFIRE (Recife-PE)**.  
Distribuído sob licença educacional e acadêmica aberta.
