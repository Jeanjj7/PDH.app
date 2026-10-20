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
| **CT-RF06** | RF06: Mapa de Pernambuco | Visitante abre o mapa interativo estadual | Acessar `index.html` ou `pages/mapa.html` | O mapa inicializa enquadrado em Pernambuco (SW [-9.5, -41.4] e NE [-7.2, -34.8]), com contorno GeoJSON em Turquesa Recife | APROVADO |
| **CT-RF07** | RF07: Filtros de Categoria | Visitante filtra apenas "Templos Religiosos" | Selecionar a categoria "Templos Religiosos" no mapa ou na busca | Marcadores no mapa e cards na grade mostram apenas igrejas, conventos e mosteiros | APROVADO |
| **CT-RF08** | RF08: Cadastro por Admin | Curador autenticado insere novo monumento | Logar como admin, ir a `pages/admin.html`, clicar em "Novo Patrimônio" e salvar | Registro é persistido no banco com todos os campos obrigatórios | APROVADO |
| **CT-RF09** | RF09: Edição por Admin | Curador atualiza dados de um monumento | No painel admin, clicar em "Editar", alterar o tombamento e salvar | As alterações são salvas e refletidas imediatamente na página do patrimônio | APROVADO |
| **CT-RF10** | RF10: Inativação / Exclusão | Curador inativa monumento temporariamente | No painel admin, clicar em "Inativar" | Patrimônio inativo desaparece do mapa público e da busca pública, permanecendo visível apenas para admins | APROVADO |
| **CT-RF11** | RF11: Filtro Acervo Recife | Cidadão clica no atalho rápido "Recife" | Clicar no botão "Recife" acima do mapa ou na busca | Apenas patrimônios situados no município do Recife são exibidos no mapa e na lista | APROVADO |
| **CT-RF12** | RF12: Filtro Acervo Olinda | Turista clica no atalho rápido "Olinda" | Clicar no botão "Olinda" acima do mapa ou na busca | Apenas patrimônios situados no município de Olinda são exibidos | APROVADO |
| **CT-RF13** | RF13: Denúncia de Vandalismo | Cidadão envia denúncia com foto de evidência | Acessar `pages/denuncia.html`, selecionar monumento, anexar foto, marcar captcha e enviar | Sistema valida formato/tamanho, gera protocolo único e grava com status "Pendente" | APROVADO |
| **CT-EXTRA** | Extra: Favoritos | Visitante logado salva patrimônios prediletos | Clicar no botão de coração de um card ou página de detalhes | Monumento é salvo e sincronizado na página `pages/favoritos.html` | APROVADO |

---

## 2. Testes dos Requisitos Não-Funcionais (RNF)

| ID Teste | Requisito | Verificação | Critério de Aceitação |
|---|---|---|---|
| **CT-RNF01** | Limpa e Zero Treinamento | Usabilidade da interface sem manuais | Acesso direto ao mapa, busca e denúncia na navbar |
| **CT-RNF02** | Mobile-First | Redimensionamento em viewport de 360px a 1920px | Layouts flexíveis, menus gaveta e mapa ajustado a 100vh em celulares |
| **CT-RNF03** | Tempo de Resposta < 3s | Performance com imagens WebP e bundles enxutos | Carregamento da página e consultas aos patrimônios abaixo de 1 segundo |
| **CT-RNF04** | Segurança Supabase RLS | Tentativa de inserção/alteração direta por cliente anônimo | Bloqueado pelo PostgreSQL via RLS (`WITH CHECK (public.is_admin())`) |
| **CT-RNF05** | Acessibilidade WCAG AA | Navegação completa por teclado e leitores de tela | Foco visível (`:focus-visible`), aria-labels e contraste de cor > 4.5:1 |
| **CT-RNF06** | LGPD e Privacidade | Envio de denúncia e consulta ao mapa | Zero exigência de dados sensíveis; geolocalização não gravada |
| **CT-RNF07** | Expansão Municipal | Cadastro de cidades do interior (Petrolina, Triunfo, Caruaru) | Suporte dinâmico à tabela `cidade` sem refatoração de código |

---

## 3. Testes das Regras de Negócio (RN)

| ID | Regra | Como Testar | Resultado Esperado |
|---|---|---|---|
| **RN01** | Consulta gratuita sem login | Acessar mapa e catálogo sem estar autenticado | Navegação 100% liberada |
| **RN02** | Exclusividade de Admin | Tentar acessar `pages/admin.html` sem perfil de curador | Bloqueio imediato pelo `auth.js` e pelas policies SQL de RLS |
| **RN03** | Campos Obrigatórios | Tentar salvar monumento sem foto ou sem texto alternativo | Validador do formulário impede envio e destaca campo pendente |
| **RN04** | Fonte Oficial Obrigatória | Verificar se há registro sem citação bibliográfica no seed | Todos os 23 patrimônios possuem menção explícita ao IPHAN, Fundarpe ou acervo oficial |

---

## 4. Checklist de Testes de Acessibilidade (Lighthouse / WAVE)

- [x] Contraste mínimo de 4.5:1 entre texto e fundo (Azul PDH `#122B49` sobre Areia `#F7F4EE` atinge ratio 13.5:1).
- [x] Todas as imagens possuem o atributo `alt` preenchido com descrição objetiva para leitores de tela.
- [x] O elemento `<a href="#conteudo-principal" class="skip-link">` permite pular direto para o conteúdo.
- [x] O foco é claramente visível em todos os botões e links através da regra `:focus-visible`.
- [x] Marcadores do Leaflet possuem atributos `keyboard: true` e `title` para navegação por teclado (Tab / Enter).
- [x] Popups do mapa fecham com tecla `Esc` e possuem botões de ação com foco acessível.
