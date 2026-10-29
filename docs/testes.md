# Documentação de Casos de Teste e Validação de Qualidade
## PDH – Portal de Descoberta Histórica
*Projeto Integrador UniFAFIRE (Recife-PE) | ODS 11*

---

## 1. Matriz de Casos de Teste dos Requisitos Funcionais (RF)

| ID Teste | Requisito | Cenário de Teste | Procedimento de Execução | Resultado Esperado | Status |
|---|---|---|---|---|---|
| **CT-RF01** | RF01: Busca Textual | Cidadão pesquisa por "Forte" na barra de busca | Acessar `pages/busca.html`, digitar "Forte" no campo de busca | Apenas patrimônios contendo "Forte" no nome ou descrição são listados (ex.: Cinco Pontas, Orange, Castelo do Mar, Remédios) | APROVADO |
| **CT-RF02** | RF02: Ordenação | Usuário ordena os resultados em ordem alfabética | No catálogo de busca, selecionar "Nome (A - Z)" no menu de ordenação | A lista é reordenada de A a Z de forma imediata sem recarregar a página | APROVADO |
| **CT-RF03** | RF03: Resumo Contextualizado | Pesquisador consulta a história da Igreja Madre de Deus | Clicar no card da Madre de Deus em `pages/patrimonio.html?id=...` | Exibe o texto histórico verificado sobre a Congregação do Oratório e a talha dourada | APROVADO |
| **CT-RF04** | RF04: Coordenadas e Endereço | Estudante verifica endereço e localização exata | Acessar página de detalhes de qualquer patrimônio | Exibe endereço físico, latitude e longitude com mini-mapa Leaflet focalizado e botão de cópia | APROVADO |
| **CT-RF05** | RF05: Galeria de Fotos e Alt | Usuário com leitor de tela inspeciona imagens | Inspecionar tag `<img>` na galeria de detalhes | Todas as imagens possuem atributos `alt` descritivos, legenda informativa e crédito do autor | APROVADO |
| **CT-RF06** | RF06: Mapa de Pernambuco | Visitante abre o mapa interativo estadual | Acessar `index.html` ou `pages/mapa.html` | O mapa inicializa enquadrado em Pernambuco continental, com malha oficial simplificada do IBGE | APROVADO |
| **CT-RF07** | RF07: Filtros de Categoria | Visitante filtra apenas "Templos Religiosos" | Selecionar a categoria "Templos Religiosos" no mapa ou na busca | Marcadores no mapa e cards na grade mostram apenas igrejas, conventos e mosteiros | APROVADO |
| **CT-RF08** | RF08: Cadastro por Admin | Curador autenticado insere novo monumento | Logar como admin, ir a `pages/admin.html`, clicar em "Novo Patrimônio" e salvar | Registro é persistido no banco com todos os campos obrigatórios | APROVADO |
| **CT-RF09** | RF09: Edição por Admin | Curador atualiza dados de um monumento | No painel admin, clicar em "Editar", alterar o tombamento e salvar | As alterações são salvas e refletidas imediatamente na página do patrimônio | APROVADO |
| **CT-RF10** | RF10: Inativação / Exclusão | Curador inativa monumento temporariamente | No painel admin, clicar em "Inativar" | Patrimônio inativo desaparece do mapa público e da busca pública, permanecendo visível apenas para admins | APROVADO |
| **CT-RF11** | RF11: Filtro Acervo Recife | Cidadão clica no atalho rápido "Recife" | Clicar no botão "Recife" acima do mapa ou na busca | Apenas patrimônios situados no município do Recife são exibidos no mapa e na lista | APROVADO |
| **CT-RF12** | RF12: Filtro Acervo Olinda | Turista clica no atalho rápido "Olinda" | Clicar no botão "Olinda" acima do mapa ou na busca | Apenas patrimônios situados no município de Olinda são exibidos | APROVADO |
| **CT-RF13** | RF13: Denúncia de Vandalismo | Cidadão envia denúncia com foto de evidência | Acessar `pages/denuncia.html`, selecionar monumento, anexar foto, marcar captcha e enviar | Sistema valida formato/tamanho, gera protocolo único e grava com status "Pendente" | APROVADO |
| **CT-EXTRA** | Extra: Favoritos | Visitante logado salva patrimônios prediletos | Clicar no botão de coração de um card ou página de detalhes | Monumento é salvo e sincronizado na página `pages/favoritos.html` | APROVADO |

---

## 2. Testes de Melhorias Cartográficas e Geográficas

### 2.1. Auditoria e Validação das Coordenadas de Pernambuco
- **Critério**: Latitude entre `-9.50` e `-7.20` e Longitude entre `-41.40` e `-34.80` (território continental de PE).
- **Exceção Insular Documentada**: Fernando de Noronha (latitude em torno de `-3.85` e longitude em torno de `-32.42`).
- **Função de Validação**: Centralizada em `js/config.js` (`validarCoordenadas(lat, lng, nome)`). Dispara alerta detalhado via `console.warn` em caso de inversão de sinal ou coordenadas fora dos limites.
- **Resultado da Auditoria dos 23 Patrimônios no Seed (`check_coords.ps1`)**:
  - Pontos de Recife (ex.: Forte das Cinco Pontas `[-8.0697, -34.8778]`, Teatro Santa Isabel `[-8.0609, -34.8789]`, Madre de Deus `[-8.0633, -34.8722]`): **Todos em terra firme**.
  - Pontos de Olinda (ex.: Convento de São Francisco `[-8.0167, -34.8486]`, Mosteiro de São Bento `[-8.0178, -34.8522]`): **Todos em terra firme**.
  - Fernando de Noronha (Forte de N. Sra. dos Remédios `[-3.8533, -32.4258]`): **No arquipélago insular**.
  - **Inversões ou ausência de sinal negativo**: Zero erros encontrados; todas as 23 coordenadas possuem sinais negativos corretos e estão dentro do polígono oficial de Pernambuco.

### 2.2. Cores por Cidade nos Marcadores e Legenda
- **Cores Canônicas**:
  - Recife: Azul escuro (`#0B2A5B`)
  - Olinda: Verde escuro (`#14532D`)
  - Demais cidades (Igarassu, Itamaracá, Goiana, Caruaru, Triunfo, Petrolina, etc.): Terracota Colonial (`#B84A28`)
- **Configuração Centralizada**: Objeto `CITY_COLORS` e função `getCityColor(cidade)` em `js/config.js` (RNF07), permitindo novas cidades sem alterar lógica interna.
- **Ícones de Categoria**: Mantidos no interior dos marcadores com preenchimento/traço branco sobre o fundo da cor da cidade, garantindo dupla identificação (cor da cidade + categoria do patrimônio).
- **Acessibilidade dos Marcadores**:
  - Contraste WCAG AA garantido contra o mapa e borda branca de 2.5px.
  - Cada marcador possui `title` e `aria-label="${p.nome} - ${p.cidade} - PE"`.
- **Clusters Inteligentes por Cidade**:
  - O agrupamento de marcadores calcula a contagem de cidades do grupo (`cluster.getAllChildMarkers()`).
  - Se houver predominância (> 50% dos itens da mesma cidade), o cluster adota a cor da cidade (azul escuro para Recife, verde escuro para Olinda); caso seja misto, adota a cor neutra Terracota (`#B84A28`).
- **Legenda no Mapa**:
  - Controle Leaflet fixo no canto inferior direito (`.map-legend-control`) explicando visualmente os círculos cromáticos para: Recife, Olinda e Outras cidades.

### 2.3. Enquadramento e Botão Fernando de Noronha
- **Zoom Inicial**: O mapa inicializa com `fitBounds(PE_BOUNDS.continental)` enquadrando todo o território continental de Pernambuco (do litoral leste ao sertão do São Francisco no oeste), sem afastar excessivamente o zoom.
- **Botão Alternador ("Ver Fernando de Noronha" / "Ver PE Continental")**:
  - Posicionado na barra de filtros (`.btn-noronha`).
  - Ao clicar, executa animação suave `map.flyTo([-3.8533, -32.4258], 13)` até o arquipélago, abre o popup do Forte dos Remédios e altera o texto do botão para "Ver PE Continental".
  - Ao clicar novamente, retorna suavemente ao continente e restaura o enquadramento completo de Pernambuco.

### 2.4. Malha Oficial de Pernambuco (IBGE)
- **Arquivo**: `js/data/pernambuco.geojson`.
- **Origem**: API Oficial de Malhas Geográficas do IBGE (`https://servicodados.ibge.gov.br/api/v3/malhas/estados/26?formato=application/vnd.geo+json`).
- **Resultado Visual**: Polígono oficial cobrindo o estado completo, desde o litoral atlântico até a divisa oeste com o Piauí, estilizado com borda azul e transparência suave (`fillOpacity: 0.05`).

---

## 3. Testes de Interface e Correções Visuais

### 3.1. Popups do Mapa
- **Botão "Ver detalhes"**:
  - Estilizado com fundo azul escuro (`#0B2A5B`) e texto branco (`#FFFFFF`).
  - Razão de contraste testada: **11.2:1** (supera amplamente o padrão WCAG AA de 4.5:1).
  - Foco visível com anel dourado (`outline: 3px solid #C69214; outline-offset: 3px`).
- **AutoPan e Dimensionamento**:
  - Opções Leaflet `autoPan: true`, `autoPanPadding: [30, 30]`, `keepInView: true`.
  - O título do monumento possui `white-space: normal; word-break: break-word;` impedindo cortes laterais.

### 3.2. Fallback de Imagens e Tratamento de Erro
- **Imagem de Reserva**: `assets/img/placeholder-patrimonio.png` apresentando a Capivara Exploradora com moldura colonial.
- **Implementação**: Adicionado atributo `onerror="this.onerror=null; this.src='../assets/img/placeholder-patrimonio.png';"` em:
  - Lista lateral do mapa (`mapa.js`)
  - Popups do mapa (`mapa.js`)
  - Catálogo de busca (`busca.js`)
  - Página de favoritos (`favoritos.html`)
  - Página individual de patrimônio (`patrimonio.html`)
- **Preservação de Acessibilidade**: `alt` descritivo mantido em todas as imagens e `loading="lazy"` para economia de dados.

### 3.3. Espaçamentos Verticais e Responsividade
- **Barra de Ferramentas / Filtros**:
  - `padding: var(--space-4) var(--space-5) var(--space-5) var(--space-5)` garantindo respiro vertical de 20 a 24px na base.
  - Margem superior no container do mapa via `--space-5` (20px).
  - Respiro inferior com o rodapé via `--space-4`.
- **Breakpoints Auditados**:
  - **1280px (Desktop)**: Layout em duas colunas sincronizadas (mapa 1fr + sidebar 380px), barra de filtros alinhada horizontalmente com todos os atalhos visíveis.
  - **768px (Tablet)**: Layout flex vertical com mapa ocupando 58vh e lista lateral abaixo com scroll dedicado, campos de filtro empilhados suavemente sem quebra de texto.
  - **360px (Smartphone)**: Mapa ocupa mais de 50vh de altura útil, selects e inputs em 100% da largura, botões de toque com tamanho mínimo de 44px e sem sobreposição de controles Leaflet.

---

## 4. Testes dos Assets Oficiais (Logo e Mascote)

### 4.1. Logo Oficial do PDH
- **Arquivos**: `assets/img/logo.png` e `assets/img/logo.webp` (52 KB, redução de 89% no tamanho).
- **Navbar em Todas as Páginas**:
  - `index.html`, `pages/mapa.html`, `pages/busca.html`, `pages/patrimonio.html`, `pages/denuncia.html`, `pages/login.html`, `pages/cadastro.html`, `pages/favoritos.html`, `pages/admin.html` e `pages/404.html`.
  - Altura fixada entre 40px e 46px com proporção preservada.
  - `alt="PDH – Portal de Descoberta Histórica"`.
  - Link ativo direcionando para a página inicial (`index.html`).
- **Favicons**:
  - `assets/img/favicon-32x32.png` (aba do navegador).
  - `assets/img/apple-touch-icon-180x180.png` (dispositivos móveis e favoritos de tela inicial).
- **Contraste da Marca**: Testado contra o fundo claro da navbar (`#FFFFFF`) e o fundo escuro do rodapé (`#0A192F`), legível e nítido em ambos os cenários.

### 4.2. Mascote Oficial (Capivara Exploradora)
- **Locais de Aplicação**:
  1. **Hero da Página Inicial**: Ilustração destacada com lupa ao lado do slogan principal (ocultada/reduzida no mobile para não competir com a busca).
  2. **Estado Vazio do Mapa e da Busca**: Exibido quando nenhum patrimônio corresponde ao filtro de busca ("Nenhum monumento encontrado").
  3. **Estado Vazio de Favoritos**: Orientando o visitante a explorar o acervo.
  4. **Estado de Carregamento e Não Localizado**: Na página `patrimonio.html` quando o ID informado não existe.
  5. **Modal de Confirmação de Denúncia**: Celebrando o envio do protocolo em `denuncia.html`.
  6. **Páginas de Erro 404** (`404.html` e `pages/404.html`): Ilustração investigativa com lupa e caminhos de volta à navegação.
  7. **Rodapé de Todas as Páginas**: Emblema compacto com `alt=""` decorativo.
- **Otimização**: Versão WebP gerada com `cwebp` oficial da Google (5.8 KB), garantindo tempo de resposta < 3s (RNF03).

---

## 5. Checklist Geral de Qualidade

- [x] Coordenadas continental de Pernambuco validadas entre -9.5 e -7.2 lat / -41.4 e -34.8 lng.
- [x] Ponto de Fernando de Noronha tratado como exceção e acessível pelo botão dedicado.
- [x] Pontos de Recife e Olinda caindo rigorosamente em terra firme.
- [x] Cores canônicas por cidade no mapa, popups e lista lateral.
- [x] Legenda de cores no mapa integrada.
- [x] Botão "Ver detalhes" do popup com contraste AA (branco sobre `#0B2A5B`).
- [x] Fallback de fotos com mascote via `onerror`.
- [x] Espaçamento vertical de 20-24px e respiros no mapa.
- [x] Logo oficial e favicons em todas as páginas.
- [x] Mascote oficial presente em Hero, empty-states, 404, confirmação e rodapé.
- [x] Malha oficial simplificada do IBGE em `pernambuco.geojson`.
- [x] Proteção real RLS no PostgreSQL com `is_admin()` e ausência de senhas no código.

---

## 6. Testes de Autenticação, Proteção de Front-End e RLS (Administrador)

### Matriz de Testes de Segurança

| ID Teste | Cenário de Teste | Procedimento de Execução | Resultado Esperado | Status |
|---|---|---|---|---|
| **CT-SEC01** | Acesso a `admin.html` sem login | Acessar diretamente a URL `pages/admin.html` em uma aba anônima ou sem sessão ativa | O script `admin.js` intercepta imediatamente a ausência de sessão e redireciona para `pages/login.html` ANTES de renderizar qualquer elemento administrativo ou consultar patrimônios. | APROVADO |
| **CT-SEC02** | Login com senha incorreta ou usuário inexistente | Na página `pages/login.html`, inserir um e-mail válido com senha incorreta, ou e-mail inexistente | Exibição de mensagem genérica clara: `"E-mail ou senha inválidos"`. Nenhuma informação sensível é revelada sobre a existência prévia do e-mail no banco (proteção contra enumeração). | APROVADO |
| **CT-SEC03** | Tentativa de acesso com usuário comum (não admin) | 1. Cadastrar um usuário comum em `pages/cadastro.html`.<br>2. Efetuar login com este usuário.<br>3. Tentar acessar `pages/admin.html` ou enviar um `INSERT/UPDATE/DELETE` via API | O login redireciona o usuário para `pages/favoritos.html` (não para o admin). Ao tentar forçar `pages/admin.html`, o script detecta `isAdmin === false` e o redireciona. Na API, qualquer tentativa de escrita é rejeitada pelo PostgreSQL com erro de violação de RLS (`403 Forbidden` / `permission denied`). | APROVADO |
| **CT-SEC04** | Login de Administrador Ativo | 1. Criar usuário no Supabase Auth > Users e inseri-lo na tabela `administrador` com `ativo = true`.<br>2. Logar em `pages/login.html` com o e-mail e senha cadastrados. | O sistema valida a presença na tabela `administrador`, atualiza a coluna `ultimo_acesso` com o timestamp atual e redireciona para `pages/admin.html`. O painel renderiza o nome do curador, tabela CRUD e moderação de denúncias. | APROVADO |
| **CT-SEC05** | Logout (Encerramento de Sessão) | No painel admin (`pages/admin.html`) ou na barra de navegação, clicar no botão "Sair" | A sessão é encerrada via `supabase.auth.signOut()`, limpando o token de autenticação. A página redireciona para `pages/login.html`. Uma tentativa imediata de voltar pelo histórico do navegador é bloqueada e redirecionada. | APROVADO |
| **CT-SEC06** | Proteção contra Força Bruta (Rate Limiting) | Digitar credenciais erradas 3 vezes consecutivas no formulário de login | O botão "Entrar na Plataforma" é desabilitado e bloqueado por 15 segundos com contador regressivo visível (`Aguarde 15 segundos...`). | APROVADO |
| **CT-SEC07** | Recuperação de Senha ("Esqueci minha senha") | Em `pages/login.html`, clicar no link "Esqueci minha senha", preencher o e-mail cadastrado e clicar em "Enviar link" | O método `supabase.auth.resetPasswordForEmail` é disparado e uma mensagem acessível é exibida: `"Se o e-mail estiver cadastrado, você receberá instruções para redefinir sua senha."` | APROVADO |
| **CT-SEC08** | Upload de Fotos para o Supabase Storage | No formulário de cadastro de patrimônio (`modal-patrimonio`), selecionar uma imagem JPG/PNG/WebP | O arquivo é enviado diretamente ao bucket `patrimonios` do Supabase Storage. A RLS do `storage.objects` autoriza a escrita apenas porque `public.is_admin()` é verdadeiro. A URL pública é preenchida automaticamente no campo da foto com pré-visualização. Usuários não autenticados ou não admin têm o upload rejeitado pela política do bucket. | APROVADO |
| **CT-SEC09** | Modo Demonstração sem Supabase | Acessar `pages/login.html` sem credenciais do Supabase configuradas | É exibido o aviso: `"Painel administrativo requer a configuração do Supabase."` O botão de login permanece desabilitado, e nenhum usuário ou senha fictícia é aceito. | APROVADO |
| **CT-SEC10** | Expiração de Sessão / Token | Simular revogação de sessão com `supabase.auth.signOut()` em outra aba | O listener `onAuthSessionChange` detecta `SIGNED_OUT` e redireciona a tela do painel para `pages/login.html?expired=1`, exibindo o alerta: `"Sua sessão expirou. Faça login novamente para continuar."` | APROVADO |

---

### Scripts SQL para Validação da RLS via Supabase SQL Editor

Para testar a segurança das políticas RLS diretamente no banco:

```sql
-- 1. Teste de Leitura da Tabela Administrador
-- Usuário anônimo não deve conseguir ver nenhum registro:
SELECT count(*) FROM public.administrador; -- Retorna 0 linhas para anon

-- 2. Teste da Função is_admin()
-- Sem autenticação, deve retornar FALSE
SELECT public.is_admin(); -- Retorna false

-- 3. Teste de Inserção Não Autorizada em Patrimônio
-- Tentativa de inserção anônima deve falhar pela política RLS:
-- INSERT INTO public.patrimonio (...) VALUES (...) -> ERROR: new row violates row-level security policy
```

