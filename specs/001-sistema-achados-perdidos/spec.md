# Feature Specification: Sistema de Achados e Perdidos Universitário

**Feature Branch**: `001-sistema-achados-perdidos`

**Created**: 2026-12-07

**Status**: Draft

**Constitution Reference**: `.specify/memory/constitution.md` (v2.0.0)

**Input**: User description: "Leia os controllers, DTOs, modelos e regras de segurança atuais em achadoseperdidos/ e crie a especificação completa do sistema de Achados e Perdidos em spec.md (alinhada à constituição v2.0.0). Documente: 1) Descrição do problema e solução; 2) Papéis de usuário identificados no Spring Security; 3) De 3 a 5 histórias de usuário por papel no formato 'Como [papel], quero [objetivo] para [benefício]', cada uma com critérios de aceitação verificáveis e cenários BDD (Dado-Quando-Então); 4) Requisitos funcionais e não funcionais, incluindo a interface web em React, migração para PostgreSQL, filtros dinâmicos combináveis e execução via Docker Compose."

---

## 1. Descrição do Problema e Solução

### Problema

Em ambientes universitários com grande circulação diária de estudantes, docentes e servidores (bibliotecas, cantinas, estacionamentos e salas de aula), o registro e a localização de itens perdidos frequentemente dependem de controles manuais, planilhas dispersas ou atendimento presencial sem consulta prévia. Isso gera:

- Dificuldade para a comunidade universitária saber se um objeto perdido foi entregue ao setor responsável;
- Falta de padronização na categorização, descrição, local e data em que cada item foi encontrado;
- Ausência de rastreabilidade sobre o responsável pelo cadastro e sobre o momento em que um item muda de disponível para devolvido;
- Baixa produtividade operacional quando o setor administrativo precisa localizar objetos por múltiplos critérios (nome, situação, data ou categoria) sem filtros combináveis;
- Barreiras de implantação e uso quando a aplicação existe apenas como API local sem interface web, presa a dialeto específico de banco local e sem ambiente reproduzível em contêineres.

### Solução Proposta

Entregar o **Sistema de Achados e Perdidos Universitário** como uma solução full-stack em monorepositório (`backend/`, `frontend/` e `docker-compose.yml` na raiz), alinhada à Constituição v2.0.0:

- **Backend RESTful em Camadas (`backend/`)**: API Spring Boot organizada em `Controller`, `Service`, `Repository` e `Model`, aplicando os padrões **Repository**, **Service**, **DTO** e **Observer**, com autenticação stateless via JWT, autorização por papéis (Spring Security), filtros dinâmicos combináveis com paginação, migração completa para **PostgreSQL** e documentação interativa **Swagger/OpenAPI** com suporte a autenticação **Bearer**.
- **Interface Web (`frontend/`)**: aplicação SPA em **React + Vite + TypeScript** que oferece login autenticado, consulta de objetos disponíveis e busca por nome para usuários comuns, além de painel administrativo completo para gestão do ciclo de vida dos objetos com filtros combináveis.
- **Orquestração Completa (`docker-compose.yml`)**: execução padronizada na raiz do projeto com **3 contêineres** (`postgres`, `backend` e `frontend`), permitindo iniciar todo o ambiente funcional com um único comando.

---

## 2. Papéis de Usuário Identificados no Spring Security

A análise das regras de autorização em `SecurityConfig`, do enum `Perfil` e de `UsuarioDetailsService` identifica **dois papéis autenticados** (`ROLE_USUARIO` e `ROLE_ADMIN`), além do acesso público restrito para autenticação e documentação:

| Papel | Autoridade Spring Security | Descrição | Capacidades e Restrições |
|-------|----------------------------|-----------|--------------------------|
| **Visitante (Não autenticado)** | Nenhuma (`permitAll` limitado) | Qualquer pessoa antes do login | Pode apenas autenticar-se (`POST /auth/login`) e visualizar a documentação Swagger/OpenAPI (`/swagger-ui.html`, `/swagger-ui/**`, `/v3/api-docs/**`). Qualquer outra rota retorna `401 Unauthorized`. |
| **`USUARIO` (Usuário Comum)** | `ROLE_USUARIO` | Estudante, docente ou servidor da universidade (ex.: `usuario@universidade.com`) | Pode autenticar-se com e-mail/senha, listar objetos com situação `DISPONIVEL` de forma paginada (`GET /objetos/disponiveis`), pesquisar objetos por nome (`GET /objetos/buscar?nome=...`) e consultar categorias (`GET /categorias`, `GET /categorias/{id}`). Recebe `403 Forbidden` em rotas administrativas de objetos. |
| **`ADMIN` (Administrador)** | `ROLE_ADMIN` | Responsável pelo setor de Achados e Perdidos (ex.: `admin@universidade.com`) | Possui todas as permissões de `USUARIO` e acesso exclusivo à gestão completa de objetos: listar todos os itens com paginação e filtros dinâmicos combináveis (`GET /objetos`), consultar detalhes por ID (`GET /objetos/{id}`), cadastrar novos objetos (`POST /objetos`), atualizar dados e marcar devolução disparando o Observer (`PUT /objetos/{id}`) e remover registros (`DELETE /objetos/{id}`). |

---

## 3. User Scenarios & Testing *(mandatory)*

As histórias abaixo estão organizadas pelos papéis autenticados identificados no Spring Security (**4 histórias para `USUARIO`** e **5 histórias para `ADMIN`**), no formato *"Como [papel], quero [objetivo] para [benefício]"*, cada uma testável de forma independente com critérios de aceitação verificáveis e cenários BDD.

### Histórias do Papel `USUARIO` (Usuário Comum — `ROLE_USUARIO`)

---

#### User Story 1 (`US-U1`) — Autenticação na Plataforma (Priority: P1)

> **Como** usuário da universidade (`USUARIO`), **quero** autenticar-me com meu e-mail e senha institucionais **para** acessar com segurança o catálogo de objetos encontrados.

**Why this priority**: A autenticação stateless é pré-requisito para todas as consultas protegidas tanto na API quanto na interface web.

**Independent Test**: Submeter credenciais válidas e inválidas pela tela de login ou pela rota de autenticação e verificar a emissão de token válido por 3600 segundos, o carregamento do papel do usuário e a rejeição de credenciais incorretas.

**Critérios de Aceitação Verificáveis**:
- CA-U1.1: Credenciais válidas (`email` e `senha`) retornam token JWT com tempo de expiração de `3600` segundos e liberam acesso às telas e rotas permitidas ao papel `USUARIO`.
- CA-U1.2: Campos obrigatórios ausentes (`email` ou `senha` nulos/vazios) são rejeitados com erro de validação `400 Bad Request` e feedback claro na interface web.
- CA-U1.3: E-mail inexistente ou senha incorreta resultam em falha de autenticação (`401 Unauthorized`) sem exposição de detalhes sensíveis.
- CA-U1.4: Token expirado ou adulterado invalida a sessão e exige novo login.

**Acceptance Scenarios (BDD)**:
1. **Dado** que possuo uma conta ativa com papel `USUARIO` (`usuario@universidade.com`), **Quando** informo meu e-mail e senha corretos no login, **Então** o sistema autentica minhas credenciais, emite um token JWT válido por 3600 segundos e direciona-me para a área de consulta de objetos disponíveis.
2. **Dado** que estou na tela de login, **Quando** envio e-mail ou senha incorretos, **Então** o sistema recusa o acesso com resposta `401 Unauthorized` e exibe mensagem amigável de credenciais inválidas sem conceder token.
3. **Dado** que estou na tela de login, **Quando** tento autenticar sem preencher o e-mail ou a senha, **Então** a operação é bloqueada com indicação explícita dos campos obrigatórios (`400 Bad Request`).
4. **Dado** que meu token JWT expirou ou foi alterado, **Quando** tento consultar qualquer recurso protegido, **Então** o sistema limpa o contexto de segurança, responde `401 Unauthorized` e redireciona a interface web para o login.

---

#### User Story 2 (`US-U2`) — Consulta Paginada de Objetos Disponíveis (Priority: P1)

> **Como** usuário da universidade (`USUARIO`), **quero** visualizar de forma paginada todos os objetos atualmente disponíveis **para** verificar se o item que perdi foi entregue ao setor de achados e perdidos.

**Why this priority**: Representa o principal valor entregue ao usuário final — descobrir rapidamente se seu pertence está disponível para retirada.

**Independent Test**: Autenticar como `USUARIO`, acessar a listagem de objetos disponíveis com parâmetros de página e tamanho e confirmar que apenas itens com situação `DISPONIVEL` são exibidos com seus dados públicos e categoria.

**Critérios de Aceitação Verificáveis**:
- CA-U2.1: A listagem retorna exclusivamente objetos com `situacao = DISPONIVEL`, nunca exibindo itens já `DEVOLVIDO`.
- CA-U2.2: Cada item apresenta `id`, `nome`, `descricao`, `localEncontrado`, `dataEncontrado`, `situacao` e `categoria` (`id`, `nome`, `descricao`), sem expor dados do usuário `responsavel` nem senhas.
- CA-U2.3: A resposta respeita paginação (`page`, `size`, `sort`, total de elementos e total de páginas) e a interface web permite navegar entre páginas.

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `USUARIO` e existem 3 objetos `DISPONIVEL` e 1 objeto `DEVOLVIDO` cadastrados, **Quando** acesso a listagem de objetos disponíveis, **Então** visualizo apenas os 3 objetos com situação `DISPONIVEL`, acompanhados de local, data e categoria.
2. **Dado** que existem mais objetos disponíveis do que o tamanho configurado por página, **Quando** solicito a segunda página de resultados, **Então** o sistema retorna o próximo lote de itens com metadados corretos de paginação.
3. **Dado** que não há nenhum objeto com situação `DISPONIVEL`, **Quando** acesso a listagem de disponíveis, **Então** recebo uma página vazia com status `200 OK` e a interface web exibe estado vazio informativo.

---

#### User Story 3 (`US-U3`) — Busca de Objetos pelo Nome (Priority: P1)

> **Como** usuário da universidade (`USUARIO`), **quero** pesquisar objetos pelo nome (mesmo parcial e sem diferenciar maiúsculas de minúsculas) **para** localizar rapidamente um item específico que perdi no campus.

**Why this priority**: Permite busca direta sem precisar percorrer páginas extensas do acervo.

**Independent Test**: Autenticar como `USUARIO` e executar buscas com termo parcial em diferentes caixas tipográficas, termo inexistente e termo em branco.

**Critérios de Aceitação Verificáveis**:
- CA-U3.1: A busca localiza correspondências parciais por nome sem diferenciar maiúsculas de minúsculas (ex.: `"cel"` ou `"CELULAR"` encontra `"Celular"`).
- CA-U3.2: Quando o termo pesquisado está vazio ou contém apenas espaços, a requisição é rejeitada com `400 Bad Request` (`"Informe o nome do objeto"`) e a interface web orienta o preenchimento antes de consultar.
- CA-U3.3: Quando nenhum objeto corresponde ao termo informado, o sistema retorna feedback explícito de ausência de resultados (`"Objeto não encontrado"` / mensagem de nenhum item encontrado na interface web).

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `USUARIO` e existe o objeto `"Mochila"` cadastrado, **Quando** pesquiso pelo termo `"moch"`, **Então** o sistema retorna o objeto `"Mochila"` com sua descrição, local, data, situação e categoria.
2. **Dado** que estou autenticado como `USUARIO`, **Quando** pesquiso por `"Guarda-chuva"` e não há item compatível, **Então** o sistema informa claramente que nenhum objeto foi encontrado.
3. **Dado** que estou autenticado como `USUARIO`, **Quando** envio uma busca com o parâmetro `nome` em branco (`"   "`), **Então** o sistema rejeita a solicitação com status `400 Bad Request` e mensagem `"Informe o nome do objeto"`.

---

#### User Story 4 (`US-U4`) — Consulta de Categorias e Isolamento de Permissões (Priority: P2)

> **Como** usuário da universidade (`USUARIO`), **quero** consultar as categorias de objetos cadastradas enquanto permaneço impedido de alterar registros **para** compreender a classificação dos itens com a garantia de que o acervo não sofre modificações indevidas.

**Why this priority**: Complementa a experiência de navegação do usuário comum e garante o cumprimento estrito do controle de acesso por papéis (RBAC).

**Independent Test**: Autenticar como `USUARIO`, consultar a lista e o detalhe de categorias (`200 OK` e `404` para ID inexistente) e tentar acionar rotas administrativas de objetos (`403 Forbidden`).

**Critérios de Aceitação Verificáveis**:
- CA-U4.1: `USUARIO` pode listar todas as categorias e consultar uma categoria específica pelo ID.
- CA-U4.2: Consultar uma categoria com ID inexistente retorna `404 Not Found` (`"Categoria não encontrada"`).
- CA-U4.3: Qualquer tentativa de `USUARIO` acessar `GET /objetos`, `GET /objetos/{id}`, `POST /objetos`, `PUT /objetos/{id}` ou `DELETE /objetos/{id}` retorna `403 Forbidden`.
- CA-U4.4: Na interface web, botões e rotas administrativas (cadastrar, editar, devolver, remover) ficam ocultos/bloqueados para o papel `USUARIO`.

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `USUARIO` e existem 4 categorias iniciais cadastradas, **Quando** consulto a listagem de categorias, **Então** o sistema retorna todas as 4 categorias com `id`, `nome` e `descricao`.
2. **Dado** que estou autenticado como `USUARIO`, **Quando** consulto a categoria de ID `999` inexistente, **Então** o sistema retorna `404 Not Found` com a mensagem `"Categoria não encontrada"`.
3. **Dado** que estou autenticado como `USUARIO`, **Quando** tento cadastrar, editar, remover ou listar administrativamente um objeto, **Então** o backend bloqueia a operação com `403 Forbidden` e a interface web não exibe controles administrativos.

---

### Histórias do Papel `ADMIN` (Administrador — `ROLE_ADMIN`)

---

#### User Story 5 (`US-A1`) — Cadastro de Novo Objeto Encontrado (Priority: P1)

> **Como** administrador (`ADMIN`), **quero** cadastrar um novo objeto encontrado informando nome, descrição, local, data, situação e categoria **para** registrá-lo oficialmente no acervo sob minha responsabilidade e disponibilizá-lo para consulta.

**Why this priority**: Sem o cadastro de novos itens encontrados pelo administrador, o acervo não se mantém vivo nem atualizado.

**Independent Test**: Autenticar como `ADMIN`, criar um objeto válido (recebendo `201 Created`) e validar rejeições para campos obrigatórios ausentes, data futura e categoria inexistente.

**Critérios de Aceitação Verificáveis**:
- CA-A1.1: O cadastro válido persiste o objeto no PostgreSQL, associa automaticamente o usuário autenticado (`Principal`) como `responsavel` e retorna `201 Created` com `ObjetoResponseDTO` (sem expor `responsavel`).
- CA-A1.2: Validações obrigatórias na fronteira: `nome` obrigatório (máx. 100), `descricao` opcional (máx. 255), `localEncontrado` obrigatório (máx. 255), `dataEncontrado` obrigatória e não futura (`@PastOrPresent`), `situacao` obrigatória (`DISPONIVEL` ou `DEVOLVIDO`) e `categoriaId` obrigatória.
- CA-A1.3: Informar `categoriaId` inexistente retorna `404 Not Found` (`"Categoria não encontrada"`).
- CA-A1.4: Na interface web, o formulário administrativo valida os campos antes do envio e exibe mensagens de erro por campo retornadas pelo backend.

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `ADMIN` e existe a categoria `1` (`Eletronicos`), **Quando** cadastro o objeto `"Fone Bluetooth"` encontrado na `"Biblioteca"` na data atual com situação `DISPONIVEL` e categoria `1`, **Então** o sistema persiste o item vinculado ao meu usuário como responsável e retorna `201 Created` com os dados do objeto criado.
2. **Dado** que estou autenticado como `ADMIN`, **Quando** tento cadastrar um objeto com `dataEncontrado` no futuro ou `nome` em branco, **Então** o sistema rejeita a requisição com `400 Bad Request` detalhando cada campo inválido.
3. **Dado** que estou autenticado como `ADMIN`, **Quando** tento cadastrar um objeto informando `categoriaId = 999` inexistente, **Então** o sistema responde `404 Not Found` com `"Categoria não encontrada"` e não cria o registro.

---

#### User Story 6 (`US-A2`) — Listagem Administrativa com Filtros Dinâmicos Combináveis e Consulta por ID (Priority: P1)

> **Como** administrador (`ADMIN`), **quero** listar todos os objetos (disponíveis e devolvidos) com paginação, combinar múltiplos filtros simultaneamente e consultar detalhes por ID **para** localizar e auditar qualquer registro do acervo com precisão.

**Why this priority**: Substitui os filtros mutuamente exclusivos atuais por filtros dinâmicos combináveis (exigência da Constituição v2.0.0), essenciais para a operação administrativa em escala.

**Independent Test**: Autenticar como `ADMIN`, consultar `GET /objetos` sem filtros, com um filtro isolado e com múltiplos filtros combinados simultaneamente (`nome` + `situacao` + `dataEncontrado` + `categoriaId` / `localEncontrado`), além de consultar `GET /objetos/{id}` válido e inexistente.

**Critérios de Aceitação Verificáveis**:
- CA-A2.1: A listagem administrativa retorna itens de todas as situações (`DISPONIVEL` e `DEVOLVIDO`) em formato paginado (`Page<ObjetoResponseDTO>`).
- CA-A2.2: Todos os parâmetros opcionais informados (`nome`, `situacao`, `dataEncontrado`, `categoriaId`, `localEncontrado`) são aplicados **simultaneamente** (conjunção lógica AND) via filtros dinâmicos combináveis, mantendo total compatibilidade quando apenas um ou nenhum filtro é enviado.
- CA-A2.3: Filtros textuais (`nome`, `localEncontrado`) ignoram maiúsculas/minúsculas e aceitam correspondência parcial.
- CA-A2.4: A consulta por ID (`GET /objetos/{id}`) retorna `200 OK` com o objeto correspondente ou `404 Not Found` (`"Objeto não encontrado"`) para ID inexistente.
- CA-A2.5: O painel administrativo web permite preencher, combinar e limpar todos os filtros de forma interativa com atualização paginada da tabela.

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `ADMIN` e existem objetos `"Carteira"` (`DISPONIVEL`, `2026-12-02`, categoria `Acessorios`) e `"Chave"` (`DEVOLVIDO`, `2026-12-03`, categoria `Acessorios`), **Quando** filtro simultaneamente por `situacao=DISPONIVEL` e `categoriaId=3`, **Então** o sistema retorna exclusivamente `"Carteira"`.
2. **Dado** que estou autenticado como `ADMIN`, **Quando** filtro simultaneamente por `nome="cel"`, `situacao=DISPONIVEL` e `dataEncontrado=2026-12-01`, **Então** o sistema combina todos os três critérios e retorna apenas os registros que satisfazem todas as condições.
3. **Dado** que estou autenticado como `ADMIN`, **Quando** consulto o objeto pelo ID `1`, **Então** recebo `200 OK` com todos os detalhes do objeto; **E Quando** consulto o ID `9999` inexistente, **Então** recebo `404 Not Found` com `"Objeto não encontrado"`.

---

#### User Story 7 (`US-A3`) — Atualização de Objeto e Registro de Devolução com Evento Observer (Priority: P1)

> **Como** administrador (`ADMIN`), **quero** editar os dados de um objeto e alterar sua situação de `DISPONIVEL` para `DEVOLVIDO` **para** manter o registro atualizado e disparar automaticamente a notificação de devolução após a confirmação no banco de dados.

**Why this priority**: Encerra o ciclo de vida principal do domínio (entrega do item ao dono) e valida o padrão arquitetural **Observer** exigido pela constituição.

**Independent Test**: Autenticar como `ADMIN`, atualizar dados de um objeto mantendo `DISPONIVEL` (sem disparo de evento), alterar de `DISPONIVEL` para `DEVOLVIDO` (verificando disparo pós-commit de `ObjetoDevolvidoEvent`) e atualizar um objeto já `DEVOLVIDO` (sem re-disparo duplicado).

**Critérios de Aceitação Verificáveis**:
- CA-A3.1: A atualização válida altera `nome`, `descricao`, `localEncontrado`, `dataEncontrado`, `situacao` e `categoria`, aplicando as mesmas regras de validação do cadastro e retornando `200 OK`.
- CA-A3.2: Exclusivamente na transição `Situacao.DISPONIVEL` → `Situacao.DEVOLVIDO`, o sistema publica `ObjetoDevolvidoEvent` contendo `id` e `nome` do objeto.
- CA-A3.3: O ouvinte `ObjetoObserver` executa somente após o commit bem-sucedido da transação (`AFTER_COMMIT`); em caso de erro/rollback na persistência, nenhuma notificação é emitida.
- CA-A3.4: Atualizar um objeto que já estava `DEVOLVIDO` (mantendo `DEVOLVIDO`) ou que permanece `DISPONIVEL` NÃO dispara `ObjetoDevolvidoEvent`.
- CA-A3.5: Na interface web, o administrador dispõe de ação direta para editar o objeto e marcar como devolvido com confirmação visual.

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `ADMIN` e o objeto ID `1` (`"Celular"`) está com situação `DISPONIVEL`, **Quando** atualizo sua situação para `DEVOLVIDO` com dados válidos, **Então** o sistema persiste a alteração no PostgreSQL, retorna `200 OK` e, após o commit da transação, dispara `ObjetoDevolvidoEvent` processado pelo `ObjetoObserver`.
2. **Dado** que o objeto ID `3` (`"Chave"`) já está com situação `DEVOLVIDO`, **Quando** edito sua descrição mantendo a situação `DEVOLVIDO`, **Então** o sistema atualiza a descrição com sucesso e NÃO dispara novamente o evento de devolução.
3. **Dado** que tento atualizar o objeto ID `1` para `DEVOLVIDO` informando uma `categoriaId` inexistente, **Quando** a requisição é processada, **Então** a operação falha com `404 Not Found`, a transação sofre rollback e o `ObjetoObserver` NÃO é acionado.

---

#### User Story 8 (`US-A4`) — Remoção de Objeto Cadastrado (Priority: P2)

> **Como** administrador (`ADMIN`), **quero** remover um objeto cadastrado indevidamente ou duplicado **para** manter a integridade e a limpeza da base de achados e perdidos.

**Why this priority**: Completa as operações administrativas CRUD necessárias para correção de erros operacionais.

**Independent Test**: Autenticar como `ADMIN`, remover um objeto existente (verificando `204 No Content` e exclusão definitiva na consulta subsequente) e tentar remover um ID inexistente (`404 Not Found`).

**Critérios de Aceitação Verificáveis**:
- CA-A4.1: A remoção de objeto existente exclui o registro do PostgreSQL e retorna `204 No Content` sem corpo.
- CA-A4.2: A tentativa de remover um ID inexistente retorna `404 Not Found` (`"Objeto não encontrado"`).
- CA-A4.3: Na interface web, a exclusão exige confirmação explícita do administrador antes de enviar a requisição e atualiza a listagem automaticamente após sucesso.

**Acceptance Scenarios (BDD)**:
1. **Dado** que estou autenticado como `ADMIN` e existe o objeto ID `4` (`"Mochila"`), **Quando** confirmo sua remoção, **Então** o sistema exclui o registro, retorna `204 No Content` e o item deixa de aparecer nas listagens.
2. **Dado** que estou autenticado como `ADMIN`, **Quando** solicito a remoção do objeto ID `9999` inexistente, **Então** o sistema responde `404 Not Found` com `"Objeto não encontrado"`.

---

#### User Story 9 (`US-A5`) — Documentação Interativa com Bearer Auth e Execução Integrada via Docker Compose (Priority: P2)

> **Como** administrador (`ADMIN`) e responsável técnico pela operação, **quero** testar endpoints protegidos diretamente no Swagger/OpenAPI usando token Bearer e subir todo o sistema (banco, API e interface web) via Docker Compose **para** garantir implantação padronizada, auditável e reproduzível.

**Why this priority**: Materializa os pilares operacionais obrigatórios da Constituição v2.0.0 (PostgreSQL + OpenAPI Bearer + Docker Compose de 3 contêineres).

**Independent Test**: Executar `docker compose up --build` na raiz com ambiente limpo, confirmar saúde dos 3 contêineres (`postgres`, `backend`, `frontend`), autenticar-se no Swagger UI via botão **Authorize** (`Bearer`) e validar acesso simultâneo pela interface web React.

**Critérios de Aceitação Verificáveis**:
- CA-A5.1: `docker compose up --build` na raiz inicia os 3 contêineres (`postgres`, `backend`, `frontend`) em ordem controlada (`backend` aguarda `postgres` saudável), com carga inicial de dados idempotente no PostgreSQL.
- CA-A5.2: Reiniciar os contêineres preserva os dados gravados no volume persistente do PostgreSQL e não gera erros de duplicidade no script de carga inicial.
- CA-A5.3: O Swagger UI (`/swagger-ui.html`) exibe o botão **Authorize** para autenticação HTTP Bearer JWT, permitindo invocar rotas protegidas após informar o token obtido em `POST /auth/login`.

**Acceptance Scenarios (BDD)**:
1. **Dado** que o ambiente não possui contêineres em execução e as variáveis de ambiente estão configuradas a partir de `.env.example`, **Quando** executo `docker compose up --build` na raiz do repositório, **Então** os contêineres `postgres`, `backend` e `frontend` sobem saudáveis, o banco recebe os dados iniciais sem erros e tanto a interface web quanto a API respondem normalmente.
2. **Dado** que acesso `/swagger-ui.html` no navegador, **Quando** obtenho um token JWT em `POST /auth/login` e configuro esse token no diálogo **Authorize** (Bearer), **Então** consigo executar diretamente endpoints protegidos como `GET /objetos` e `POST /objetos` recebendo respostas autenticadas.
3. **Dado** que cadastrei um novo objeto no sistema em execução via Docker Compose, **Quando** reinicio os contêineres (`docker compose down` seguido de `docker compose up`), **Então** o objeto cadastrado permanece salvo no PostgreSQL e os registros iniciais não são duplicados.

---

### Edge Cases

- **Token ausente, expirado ou malformado**: Requisições a rotas protegidas sem cabeçalho `Authorization: Bearer <token>` ou com assinatura/emissor inválidos DEVEM retornar `401 Unauthorized` e limpar qualquer contexto de autenticação.
- **Escalonamento de privilégio horizontal/vertical**: Um usuário `ROLE_USUARIO` tentando acessar diretamente URLs administrativas na API ou digitando rotas administrativas no navegador DEVE receber `403 Forbidden` (API) e redirecionamento/bloqueio visual (frontend).
- **Data futura no cadastro/edição**: Informar `dataEncontrado` posterior à data corrente DEVE falhar na validação (`400 Bad Request`, `"A data não pode ser futura"`).
- **Busca com string vazia ou espaços**: `GET /objetos/buscar?nome=` ou `?nome=%20%20` DEVE retornar `400 Bad Request` (`"Informe o nome do objeto"`).
- **Combinação de filtros sem correspondência**: Combinar múltiplos filtros em `GET /objetos` sem nenhum item aderente DEVE retornar página vazia (`content: []`, `totalElements: 0`) com status `200 OK`.
- **Devolução repetida ou rollback**: Atualizar um item já `DEVOLVIDO` ou sofrer falha transacional durante a atualização NÃO DEVE disparar `ObjetoDevolvidoEvent`.
- **Inicialização concorrente em contêineres**: Se o `backend` tentar iniciar antes do `postgres` aceitar conexões, o `healthcheck` + `depends_on: service_healthy` DEVE segurar a inicialização evitando falhas de boot.
- **Reinicialização com `data.sql` no PostgreSQL**: A execução repetida do script SQL inicial não pode falhar por violação de chave primária nem utilizar sintaxe incompatível com PostgreSQL (`INSERT IGNORE`).

---

## 4. Requirements *(mandatory)*

### Functional Requirements

#### Autenticação, Sessão e Autorização (RBAC)
- **FR-001**: O sistema MUST autenticar usuários via `POST /auth/login` recebendo `email` e `senha` obrigatórios e retornando `token` JWT e `expiresIn` (`3600` segundos) em caso de credenciais válidas.
- **FR-002**: O sistema MUST armazenar senhas exclusivamente em formato hash BCrypt e validar credenciais contra a tabela `usuarios`.
- **FR-003**: O sistema MUST validar o cabeçalho `Authorization: Bearer <token>` em todas as rotas protegidas de forma stateless (sem sessão HTTP), validando assinatura `HS256`, emissor `"achados-e-perdidos"` e expiração, retornando `401 Unauthorized` para tokens ausentes, inválidos ou expirados.
- **FR-004**: O sistema MUST impor controle de acesso por papéis (`ADMIN` e `USUARIO`):
  - Público: `POST /auth/login`, `/swagger-ui.html`, `/swagger-ui/**`, `/v3/api-docs/**`.
  - `ADMIN` e `USUARIO`: `GET /objetos/disponiveis`, `GET /objetos/buscar`, `GET /categorias`, `GET /categorias/**`.
  - Exclusivo `ADMIN`: `GET /objetos`, `GET /objetos/{id}`, `POST /objetos`, `PUT /objetos/{id}`, `DELETE /objetos/{id}`.
- **FR-005**: O sistema MUST retornar `403 Forbidden` quando um usuário autenticado tentar acessar recurso fora das permissões do seu papel.

#### Gestão e Consulta de Objetos e Categorias
- **FR-006**: O sistema MUST permitir a `USUARIO` e `ADMIN` listar objetos com `situacao = DISPONIVEL` de forma paginada (`GET /objetos/disponiveis`).
- **FR-007**: O sistema MUST permitir a `USUARIO` e `ADMIN` pesquisar objetos pelo nome de forma parcial e case-insensitive (`GET /objetos/buscar?nome=...`), rejeitando nomes vazios/em branco com `400 Bad Request` (`"Informe o nome do objeto"`).
- **FR-008**: O sistema MUST permitir a `USUARIO` e `ADMIN` listar todas as categorias (`GET /categorias`) e buscar categoria por ID (`GET /categorias/{id}`), retornando `404 Not Found` quando inexistente.
- **FR-009**: O sistema MUST permitir exclusivamente a `ADMIN` cadastrar novos objetos (`POST /objetos`), validando obrigatoriedade e limites (`nome` máx. 100, `descricao` máx. 255, `localEncontrado` máx. 255, `dataEncontrado` passada ou presente, `situacao` e `categoriaId` obrigatórios), vinculando o usuário autenticado como `responsavel` e retornando `201 Created`.
- **FR-010**: O sistema MUST permitir exclusivamente a `ADMIN` consultar qualquer objeto por ID (`GET /objetos/{id}`), atualizar objetos existentes (`PUT /objetos/{id}`) e remover objetos (`DELETE /objetos/{id}` retornando `204 No Content`), retornando `404 Not Found` para IDs inexistentes.
- **FR-011**: O sistema MUST trafegar exclusivamente DTOs (`LoginRequestDTO`, `LoginResponseDTO`, `CategoriaDTO`, `ObjetoRequestDTO`, `ObjetoResponseDTO`) na borda HTTP, omitindo `Usuario.senha` e o relacionamento interno `Objeto.responsavel` nas respostas de objetos.
- **FR-012**: O sistema MUST tratar centralmente erros de recurso não encontrado (`404`), regras de negócio (`400`) e validações de DTO (`400` com mapa campo → mensagem).

#### Filtros Dinâmicos Combináveis e Paginação
- **FR-013**: O sistema MUST suportar paginação e ordenação via `Pageable` em `GET /objetos` e `GET /objetos/disponiveis`, retornando `Page<ObjetoResponseDTO>`.
- **FR-014**: O endpoint administrativo `GET /objetos` MUST substituir a lógica atual de filtros mutuamente exclusivos por **filtros dinâmicos combináveis** (via JPA `Specification` / `JpaSpecificationExecutor`), permitindo combinar simultaneamente qualquer subconjunto de `nome` (parcial, case-insensitive), `situacao` (`DISPONIVEL` ou `DEVOLVIDO`), `dataEncontrado` (`ISO.DATE`), `categoriaId` e `localEncontrado` (parcial, case-insensitive).

#### Eventos de Domínio (Padrão Observer)
- **FR-015**: Ao atualizar um objeto cuja situação transite de `DISPONIVEL` para `DEVOLVIDO`, `ObjetoService` MUST publicar `ObjetoDevolvidoEvent` (`id`, `nome`), e `ObjetoObserver` MUST processá-lo somente após a confirmação da transação (`AFTER_COMMIT`).

#### Interface Web em React + Vite + TypeScript (`frontend/`)
- **FR-016**: O sistema MUST disponibilizar uma interface web SPA em `frontend/` (React, Vite e TypeScript estrito) integrada à API REST do `backend/` com gerenciamento de token Bearer JWT e expiração de sessão.
- **FR-017**: A interface web MUST fornecer fluxo de autenticação (login e logout), exibindo o papel do usuário autenticado e protegendo rotas conforme o perfil (`USUARIO` vs. `ADMIN`).
- **FR-018**: Para `USUARIO`, a interface web MUST oferecer visualização paginada de objetos disponíveis, barra de busca por nome, filtro/visualização de categorias e estados claros de carregamento, lista vazia e erro.
- **FR-019**: Para `ADMIN`, a interface web MUST oferecer painel de gerenciamento completo de objetos com: tabela paginada de todos os objetos, barra de **filtros dinâmicos combináveis** (com botão limpar filtros), visualização de detalhes, formulários validados de cadastro e edição, ação dedicada para marcar objeto como `DEVOLVIDO` e ação de remoção com modal/diálogo de confirmação.

#### Migração para PostgreSQL e Documentação OpenAPI
- **FR-020**: O backend MUST ser migrado de MySQL para **PostgreSQL** (`org.postgresql:postgresql`, JDBC `jdbc:postgresql://...`), preservando o mapeamento das tabelas `usuarios`, `categorias` e `objetos` com Spring Data JPA.
- **FR-021**: O script de carga inicial `data.sql` MUST ser migrado para dialeto **PostgreSQL** idempotente (ex.: `INSERT ... ON CONFLICT DO NOTHING`, acompanhado de sincronização das sequências `IDENTITY` quando IDs explícitos forem inseridos), mantendo os usuários iniciais (`admin@universidade.com` e `usuario@universidade.com`), as 4 categorias iniciais e os 4 objetos de exemplo.
- **FR-022**: O backend MUST expor documentação OpenAPI 3 (`/swagger-ui.html`, `/v3/api-docs/**`) com anotações `@Tag`/`@Operation` e classe `OpenApiConfig` definindo `@SecurityScheme` HTTP `bearer` (`JWT`) para autenticação direta no Swagger UI.

#### Monorepositório e Orquestração via Docker Compose
- **FR-023**: O repositório MUST ser estruturado em monorepositório com `backend/`, `frontend/` e `docker-compose.yml` na raiz (além de `.env.example` documentando todas as variáveis necessárias).
- **FR-024**: O arquivo `docker-compose.yml` MUST orquestrar os 3 contêineres (`postgres`, `backend`, `frontend`) em rede compartilhada, com volume persistente e `healthcheck` no `postgres`, `backend` aguardando `postgres` saudável e `frontend` servindo o build de produção conectado ao `backend`.

---

### Non-Functional Requirements

- **NFR-001 (Arquitetura e Padrões)**: O backend MUST preservar integralmente as camadas `Controller`, `Service`, `Repository` e `Model`, bem como os padrões **Repository**, **Service**, **DTO** e **Observer** definidos na Constituição v2.0.0.
- **NFR-002 (Segurança e Privacidade)**: Senhas MUST usar BCrypt; tokens JWT MUST usar `HS256` com segredo Base64 externo (`${JWT_SECRET}` >= 256 bits); credenciais reais NÃO DEVEM ser versionadas no repositório; respostas de API NÃO DEVEM vazar hashes de senha nem entidades JPA cruas.
- **NFR-003 (CORS)**: O backend MUST configurar CORS explicitamente em `SecurityConfig` para aceitar requisições da origem do `frontend/` (configurável por variável de ambiente), permitindo os métodos `GET`, `POST`, `PUT`, `DELETE`, `OPTIONS` e os cabeçalhos `Authorization` e `Content-Type`.
- **NFR-004 (Portabilidade e Reprodutibilidade via Docker)**: Toda a solução MUST subir em qualquer máquina com Docker/Docker Compose por meio de `docker compose up --build`, sem dependência de instalação local de Java, Maven, Node.js ou PostgreSQL.
- **NFR-005 (Integridade Transacional)**: Operações de escrita em objetos MUST ser atômicas (`@Transactional`) e o disparo de eventos Observer MUST ocorrer exclusivamente em `TransactionPhase.AFTER_COMMIT`.
- **NFR-006 (Idempotência de Inicialização)**: Reinicializações consecutivas dos contêineres ou da aplicação backend NÃO DEVEM falhar nem duplicar registros da carga inicial no PostgreSQL.
- **NFR-007 (Usabilidade e Responsividade)**: A interface web React/Vite/TypeScript MUST ser responsiva (desktop e dispositivos móveis), apresentar feedback visual para operações assíncronas (loading, sucesso, validação e erro HTTP) e manter textos em português consistentes com o domínio universitário.
- **NFR-008 (Qualidade de Código e Tipagem)**: O `frontend/` MUST compilar sem erros com TypeScript em modo `strict` (`tsc --noEmit` e `npm run build`); o `backend/` MUST compilar e passar nos testes automatizados via Maven Wrapper (`./mvnw test`) cobrindo autenticação, RBAC, filtros dinâmicos combináveis, validações de DTO e evento Observer.
- **NFR-009 (Desempenho Percepcionado)**: Consultas paginadas e filtradas na base universitária típica (até 10.000 objetos) MUST manter respostas rápidas com paginação obrigatória no servidor, evitando carregamento integral de tabelas em memória.

---

### Key Entities *(include if feature involves data)*

- **Usuario (`usuarios`)**: Representa contas autenticáveis no sistema. Atributos: `id` (identificador único), `email` (único, obrigatório), `senha` (hash BCrypt, obrigatório, nunca exposto em API), `role` (`Perfil`: `ADMIN` ou `USUARIO`, obrigatório).
- **Categoria (`categorias`)**: Classificação dos itens encontrados (ex.: `Eletronicos`, `Documentos`, `Acessorios`, `Materiais escolares`). Atributos: `id`, `nome` (obrigatório, máx. 100), `descricao` (opcional, máx. 255).
- **Objeto (`objetos`)**: Item encontrado nas dependências da universidade. Atributos: `id`, `nome` (obrigatório, máx. 100), `descricao` (opcional, máx. 255), `localEncontrado` (obrigatório, máx. 255), `dataEncontrado` (data, obrigatória, não futura), `situacao` (`Situacao`: `DISPONIVEL` padrão ou `DEVOLVIDO`, obrigatória), `responsavel` (relação obrigatória N:1 com `Usuario`), `categoria` (relação obrigatória N:1 com `Categoria`).
- **ObjetoDevolvidoEvent**: Evento imutável de domínio emitido na transição `DISPONIVEL` → `DEVOLVIDO`, contendo `id` e `nome` do objeto devolvido, consumido pelo `ObjetoObserver` pós-commit.

---

## 5. Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário comum consegue autenticar-se e localizar um objeto disponível pelo nome ou listagem paginada em menos de 30 segundos.
- **SC-002**: Um administrador consegue cadastrar um novo objeto encontrado e torná-lo visível na consulta de disponíveis em menos de 1 minuto.
- **SC-003**: 100% das combinações válidas de filtros administrativos (1 a 5 critérios simultâneos) retornam exclusivamente os registros que atendem a todos os critérios aplicados, com paginação consistente.
- **SC-004**: 100% das tentativas de acesso não autenticado a rotas protegidas são bloqueadas (`401`) e 100% das tentativas de acesso administrativo por usuários comuns são bloqueadas (`403`).
- **SC-005**: 100% das transições bem-sucedidas de `DISPONIVEL` para `DEVOLVIDO` disparam exatamente uma notificação pós-commit, e 0% das operações com rollback ou sem mudança de situação disparam notificações falsas.
- **SC-006**: 95% das consultas de listagem, busca e filtragem exibem resultados ao usuário em menos de 1 segundo em acervo de até 10.000 registros.
- **SC-007**: Um ambiente limpo sobe integralmente (banco de dados, serviço de negócio e interface web acessíveis e integrados) com um único comando de inicialização em menos de 3 minutos, preservando dados após reinicialização.
- **SC-008**: 100% das rotas da API estão documentadas e podem ser exercitadas diretamente pela documentação interativa autenticada sem ferramentas externas adicionais.

---

## 6. Assumptions & Scope Boundaries

### Assumptions
- Os usuários iniciais (`admin@universidade.com` e `usuario@universidade.com`), categorias iniciais (`Eletronicos`, `Documentos`, `Acessorios`, `Materiais escolares`) e objetos de demonstração presentes em `data.sql` serão mantidos na migração para PostgreSQL com a mesma semântica.
- Como o banco inicial popula IDs explícitos (`1..4`), o script de carga no PostgreSQL ajustará as sequências de autoincremento (`setval`) para que novos cadastros via `POST /objetos` não colidam com IDs existentes.
- A autenticação permanece baseada em e-mail e senha institucionais previamente cadastrados (sem SSO externo nesta fase).
- O comportamento do `ObjetoObserver` permanece desacoplado via log estruturado/notificação no servidor, pronto para futura extensão (e-mail/webhook) sem alterar `ObjetoService`.
- O endpoint `GET /objetos/buscar` continua disponível para retrocompatibilidade com clientes existentes e pode ser consumido pela interface web do `USUARIO` (que também pode oferecer filtragem amigável sobre os itens disponíveis).

### Out of Scope (para esta versão)
- Auto-cadastro público de novos usuários ou fluxo de recuperação de senha por e-mail.
- CRUD administrativo de categorias e gerenciamento de usuários pela interface web (categorias são somente leitura conforme controllers atuais).
- Upload de fotografias dos objetos ou assinatura digital do comprovante de retirada.
- Notificações por e-mail/SMS reais no `ObjetoObserver` (além do registro pós-commit desacoplado).
