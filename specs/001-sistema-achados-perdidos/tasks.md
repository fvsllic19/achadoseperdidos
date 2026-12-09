# Tasks: Sistema de Achados e Perdidos Universitário

**Input**: Design documents from `/specs/001-sistema-achados-perdidos/`
**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/openapi.yaml`, `quickstart.md`
**Constitution**: `.specify/memory/constitution.md` (v2.0.0)

**Legenda de Status**:
- `[x]` Já implementado no backend legado em `achadoseperdidos/` (auditado no código-fonte atual)
- `[ ]` Pendente de execução agora para atingir conformidade plena com a Constituição v2.0.0

**Organization**: Tarefas sequenciais (`T001`–`T043`) agrupadas nas 4 grandes frentes do plano (*Reorganização e PostgreSQL*, *Filtros Combináveis e Swagger/CORS*, *Setup e Telas do Frontend*, *Docker Compose e README*), precedidas pelo inventário auditado da base já existente (`[x]`) e rastreadas às histórias de usuário de `spec.md` (`US-U1`–`US-U4`, `US-A1`–`US-A5`).

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Pode ser executada em paralelo (arquivos distintos, sem dependência de tarefa pendente)
- **[Story]**: História de usuário principal atendida (`US-U1`..`US-U4`, `US-A1`..`US-A5`)
- Todas as tarefas incluem caminhos exatos de arquivos

---

## Phase 1: Base Já Implementada no Backend (Auditada no Código Atual)

**Purpose**: Registrar o núcleo arquitetural já existente em `achadoseperdidos/` (Java 17 + Spring Boot 4.2.0) que será preservado na reorganização para `backend/`.

- [x] T001 Implementar entidades JPA e enums (`Usuario`, `Categoria`, `Objeto`, `Perfil`, `Situacao`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/model/` conforme `data-model.md` (`Usuario.id`, `Usuario.email`, `Usuario.senha`, `Usuario.role`, `Categoria.id`, `Categoria.nome`, `Categoria.descricao`, `Objeto.id`, `Objeto.nome`, `Objeto.descricao`, `Objeto.localEncontrado`, `Objeto.dataEncontrado`, `Objeto.situacao`, `Objeto.responsavel`, `Objeto.categoria`)
- [x] T002 [P] Implementar repositórios Spring Data JPA base (`UsuarioRepository`, `CategoriaRepository`, `ObjetoRepository`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/repository/`
- [x] T003 [P] Implementar DTOs base com Bean Validation e métodos `fromEntity` (`LoginRequestDTO`, `LoginResponseDTO`, `CategoriaDTO`, `ObjetoRequestDTO`, `ObjetoResponseDTO`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/dto/` conforme `data-model.md` (`Categoria.nome`, `Categoria.descricao`, `Objeto.nome`, `Objeto.descricao`, `Objeto.localEncontrado`, `Objeto.dataEncontrado`, `Objeto.situacao`, `Objeto.categoria`)
- [x] T004 [P] Implementar segurança stateless Spring Security, BCrypt, JWT `HS256` (Nimbus), `JwtAuthenticationFilter`, `UsuarioDetailsService` e matriz RBAC (`ADMIN`/`USUARIO`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/security/`
- [x] T005 [P] Implementar padrão Observer pós-commit (`ObjetoDevolvidoEvent` e `ObjetoObserver` com `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/observer/`
- [x] T006 [P] Implementar serviços de domínio e tratamento centralizado de exceções (`AuthService`, `CategoriaService`, `ObjetoService`, `GlobalExceptionHandler`, `RecursoNaoEncontradoException`, `RegraNegocioException`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/service/`
- [x] T007 [P] Implementar controllers REST iniciais com anotações OpenAPI `@Tag`/`@Operation` (`AuthController`, `CategoriaController`, `ObjetoController`) em `achadoseperdidos/src/main/java/com/universidade/achadoseperdidos/controller/`

**Checkpoint**: Núcleo de domínio, segurança JWT/RBAC e Observer já validados no código atual (7/7 tarefas `[x]`).

---

## Phase 2: Reorganização e PostgreSQL (Pré-requisitos Bloqueantes)

**Purpose**: Reestruturar o módulo legado para `backend/` no monorepositório e migrar completamente a persistência de MySQL para PostgreSQL.

**Independent Test**: `cd backend && ./mvnw test` compila e inicia o contexto Spring sem dependência do driver MySQL e com `data.sql` válido em dialeto PostgreSQL.

- [x] T008 Reorganizar o módulo Maven movendo `pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/`, `.gitignore` e `src/` de `achadoseperdidos/` para `backend/` (sem `target/`), remover o diretório legado `achadoseperdidos/` e configurar `.gitignore` na raiz *(arquivos migrados para `backend/` e `.gitignore` raiz criado; exclusão física da pasta legada `achadoseperdidos/` pendente de execução local via terminal)*
- [x] T009 Substituir `com.mysql:mysql-connector-j` por `org.postgresql:postgresql` (`runtime`) e adicionar `com.h2database:h2` (`test`) em `backend/pom.xml`
- [x] T010 Atualizar `backend/src/main/resources/application.properties` para PostgreSQL (`org.postgresql.Driver`, `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` com fallback `${DB_PASSWORD}`), `jwt.secret=${JWT_SECRET}` e `app.cors.allowed-origins=${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:3000,http://localhost}`
- [x] T011 Migrar `backend/src/main/resources/data.sql` de `INSERT IGNORE` para PostgreSQL idempotente (`INSERT INTO ... ON CONFLICT (id) DO NOTHING`) com sincronização de sequências `setval(pg_get_serial_sequence(...))` para `usuarios`, `categorias` e `objetos` conforme `data-model.md` (`Usuario.id`, `Usuario.email`, `Usuario.senha`, `Usuario.role`, `Categoria.id`, `Objeto.id`, `Objeto.responsavel`, `Objeto.categoria`)
- [x] T012 [P] Criar `backend/src/test/resources/application-test.properties` (H2 `MODE=PostgreSQL` e `jwt.secret` Base64 de teste) e atualizar `backend/src/test/java/com/universidade/achadoseperdidos/AchadoseperdidosApplicationTests.java` com `@ActiveProfiles("test")`

**Checkpoint**: Monorepositório com `backend/` pronto e migrado para PostgreSQL — desbloqueia as evoluções de API, Frontend e Docker.

---

## Phase 3: Filtros Combináveis e Swagger/CORS

**Purpose**: Implementar filtros dinâmicos combináveis com JPA `Specification`, configurar `@SecurityScheme` JWT Bearer no OpenAPI, habilitar CORS no `SecurityConfig`, adicionar `POST /auth/register` para a tela de Cadastro e validar com testes automatizados.

**Independent Test**: Executar `./mvnw test` em `backend/` confirmando passagem de `AuthControllerTest`, `ObjetoControllerSecurityTest`, `ObjetoSpecificationTest` e `ObjetoObserverIntegrationTest`, e verificar botão **Authorize** (Bearer) no Swagger UI.

- [x] T013 [P] [US-A5] Criar `backend/src/main/java/com/universidade/achadoseperdidos/config/OpenApiConfig.java` com `@OpenAPIDefinition` e `@SecurityScheme` HTTP `bearer` (`bearerFormat = "JWT"`) alinhado a `contracts/openapi.yaml`
- [x] T014 [P] [US-U1] Configurar CORS via `.cors(Customizer.withDefaults())` e `@Bean CorsConfigurationSource` (usando `app.cors.allowed-origins`) e liberar `/auth/register` em `permitAll()` em `backend/src/main/java/com/universidade/achadoseperdidos/security/SecurityConfig.java`
- [x] T015 [P] [US-U1] Criar `backend/src/main/java/com/universidade/achadoseperdidos/dto/RegisterRequestDTO.java` (conforme `data-model.md`: `Usuario.email`, `Usuario.senha`) e adicionar `email` e `role` (`Usuario.email`, `Usuario.role`) em `backend/src/main/java/com/universidade/achadoseperdidos/dto/LoginResponseDTO.java`
- [x] T016 [US-U1] Implementar `registrar(RegisterRequestDTO)` (validando unicidade de `Usuario.email`, hash BCrypt em `Usuario.senha` e papel fixo `Perfil.USUARIO` em `Usuario.role`) e incluir `email`/`role` em `login(...)` em `backend/src/main/java/com/universidade/achadoseperdidos/service/AuthService.java`, expondo `POST /auth/register` (`201 Created`, `@SecurityRequirements`) em `backend/src/main/java/com/universidade/achadoseperdidos/controller/AuthController.java`
- [x] T017 [P] [US-U1] Adicionar tratamento de `BadCredentialsException` (`401 Unauthorized`) em `backend/src/main/java/com/universidade/achadoseperdidos/service/exception/GlobalExceptionHandler.java`
- [x] T018 [P] [US-A2] Estender `JpaSpecificationExecutor<Objeto>` em `backend/src/main/java/com/universidade/achadoseperdidos/repository/ObjetoRepository.java`
- [x] T019 [US-A2] Criar `backend/src/main/java/com/universidade/achadoseperdidos/repository/spec/ObjetoSpecification.java` compondo filtros dinâmicos com `Specification.allOf(...)` para `Objeto.nome`, `Objeto.situacao`, `Objeto.dataEncontrado`, `Objeto.categoria` (`categoriaId`) e `Objeto.localEncontrado` conforme `data-model.md`
- [x] T020 [US-A2] Implementar `listarComFiltros(...)` e `listarDisponiveisComFiltros(...)` (forçando `Situacao.DISPONIVEL` em `Objeto.situacao`) em `backend/src/main/java/com/universidade/achadoseperdidos/service/ObjetoService.java` e refatorar `GET /objetos` e `GET /objetos/disponiveis` em `backend/src/main/java/com/universidade/achadoseperdidos/controller/ObjetoController.java` removendo os ramos `if` mutuamente exclusivos
- [x] T021 [P] [US-U1] Criar testes de login e cadastro público (`POST /auth/login` e `POST /auth/register`) em `backend/src/test/java/com/universidade/achadoseperdidos/controller/AuthControllerTest.java`
- [x] T022 [P] [US-U4] Criar testes da matriz RBAC (`401`, `403`, `200`/`201`/`204`) e preflight CORS em `backend/src/test/java/com/universidade/achadoseperdidos/controller/ObjetoControllerSecurityTest.java`
- [x] T023 [P] [US-A2] Criar testes de combinações simultâneas de filtros dinâmicos e paginação em `backend/src/test/java/com/universidade/achadoseperdidos/repository/ObjetoSpecificationTest.java`
- [x] T024 [P] [US-A3] Criar testes de integração do padrão Observer (`DISPONIVEL -> DEVOLVIDO` dispara `AFTER_COMMIT`; reedição `DEVOLVIDO` e rollback não disparam) em `backend/src/test/java/com/universidade/achadoseperdidos/service/ObjetoObserverIntegrationTest.java`

**Checkpoint**: Código e testes do Backend 100% implementados conforme Constituição v2.0.0 e `contracts/openapi.yaml` *(execução de `.\mvnw.cmd test` pendente de execução no terminal local devido ao diretório de workspace da sessão apontar para `Downloads\achadoseperdidos` inexistente)*.

---

## Phase 4: Setup e Telas do Frontend (`frontend/` — React + Vite + TypeScript)

**Purpose**: Construir a aplicação web SPA em React + Vite + TypeScript com autenticação JWT, controle de acesso por papel (`ADMIN` vs. `USUARIO`) e todas as telas operacionais.

**Independent Test**: `cd frontend && npm ci && npx tsc --noEmit && npm run build` conclui sem erros, e todos os fluxos de Login, Cadastro, Listagem com filtros dinâmicos, Cadastro/Edição, Devolução e bloqueio de rotas `ADMIN` para `USUARIO` funcionam integrados à API.

- [x] T025 Inicializar projeto React + Vite + TypeScript (`strict: true`) criando `frontend/package.json`, `frontend/tsconfig.json`, `frontend/vite.config.ts` (com proxy `/api` → `http://localhost:8080`) e `frontend/index.html`
- [x] T026 [P] Criar folha de estilos responsiva em `frontend/src/styles/global.css` e bootstrap React em `frontend/src/main.tsx`
- [x] T027 [P] Criar tipos TypeScript em `frontend/src/types/auth.ts` (`Perfil`, `LoginRequest`, `RegisterRequest`, `LoginResponse`) e `frontend/src/types/objeto.ts` (`Situacao`, `Categoria`, `ObjetoRequest`, `ObjetoResponse`, `PageResponse`, `ObjetoFilters`) alinhados a `contracts/openapi.yaml` e `data-model.md`
- [x] T028 [P] Implementar cliente Axios com interceptor `Authorization: Bearer` e tratamento `401` em `frontend/src/services/api.ts` e serviços de domínio em `frontend/src/services/authService.ts`, `frontend/src/services/categoriaService.ts` e `frontend/src/services/objetoService.ts`
- [x] T029 [US-U1] Implementar contexto de autenticação e persistência de sessão (`token`, `email`, `role`, `isAuthenticated`, `isAdmin`, `login`, `register`, `logout`) em `frontend/src/contexts/AuthContext.tsx`
- [x] T030 [P] [US-U4] Implementar guardas de rota por papel e barra de navegação em `frontend/src/components/ProtectedRoute.tsx`, `frontend/src/components/AdminRoute.tsx`, `frontend/src/components/Navbar.tsx` e `frontend/src/pages/AcessoNegadoPage.tsx`
- [x] T031 [P] [US-U1] Criar tela de Login em `frontend/src/pages/LoginPage.tsx` (validação de `Usuario.email` e `Usuario.senha` conforme `data-model.md`, feedback de erro e link para `/cadastro`)
- [x] T032 [P] [US-U1] Criar tela de Cadastro de Usuário (`USUARIO`) em `frontend/src/pages/RegisterPage.tsx` (validação de e-mail, senha mínima e confirmação, consumo de `POST /auth/register` e redirecionamento autenticado)
- [x] T033 [P] [US-U2] Criar componentes de barra de filtros dinâmicos combináveis em `frontend/src/components/ObjetoFilterBar.tsx` (`nome`, `categoriaId`, `localEncontrado`, `dataEncontrado` e `situacao` condicional para `ADMIN` + botão Limpar) e paginação em `frontend/src/components/Pagination.tsx`
- [x] T034 [US-A2] Criar tela de Listagem de Objetos com Filtros Dinâmicos em `frontend/src/pages/ObjetosListPage.tsx` (atendendo `US-U2`, `US-U3` e `US-A2`: `USUARIO` consome `GET /objetos/disponiveis` com filtros e busca por nome; `ADMIN` consome `GET /objetos` com filtros combináveis completos, badges de status e ações Novo/Editar/Devolver/Excluir)
- [x] T035 [US-A1] Criar tela de Cadastro e Edição de Objeto (protegida por `AdminRoute`) em `frontend/src/pages/ObjetoFormPage.tsx` (atendendo `US-A1` e `US-A3` nas rotas `/objetos/novo` e `/objetos/:id/editar`, select de `GET /categorias` e validações de `Objeto.nome`, `Objeto.descricao`, `Objeto.localEncontrado`, `Objeto.dataEncontrado`, `Objeto.situacao` e `Objeto.categoria` conforme `data-model.md`)
- [x] T036 [US-A3] Criar modal de Alteração de Status / Devolução (`DISPONIVEL -> DEVOLVIDO`) em `frontend/src/components/DevolucaoModal.tsx` e integrar confirmação de devolução e remoção (`US-A4`, `DELETE /objetos/{id}`) em `frontend/src/pages/ObjetosListPage.tsx`
- [x] T037 [US-U1] Configurar roteamento completo com `ProtectedRoute` e `AdminRoute` (`/login`, `/cadastro`, `/objetos`, `/objetos/novo`, `/objetos/:id/editar`, `/acesso-negado`) em `frontend/src/App.tsx`

**Checkpoint**: Frontend React + Vite + TypeScript completo, tipado em modo `strict` e integrado com RBAC às rotas do backend.

---

## Phase 5: Docker Compose e README (Infraestrutura e Validação Final)

**Purpose**: Containerizar backend e frontend (Nginx), orquestrar os 3 serviços (`postgres`, `backend`, `frontend`) via `docker-compose.yml` na raiz, documentar o projeto em `README.md` e validar todos os cenários do `quickstart.md`.

**Independent Test**: `docker compose up --build -d` sobe `postgres` (`healthy`), `backend` (`:8080`) e `frontend` (`:3000`) sem passos manuais; reinício com `docker compose down && docker compose up -d` preserva dados no volume `postgres_data`.

- [x] T038 [P] [US-A5] Criar `backend/Dockerfile` (multi-stage Temurin 17 JDK → JRE Alpine com usuário não-root, porta `8080`) e `backend/.dockerignore`
- [x] T039 [P] [US-A5] Criar `frontend/Dockerfile` (multi-stage Node 20 Alpine → Nginx 1.27 Alpine), `frontend/nginx.conf` (SPA `try_files` + proxy reverso `/api/` → `http://backend:8080/`) e `frontend/.dockerignore`
- [x] T040 [P] [US-A5] Criar `.env.example` na raiz documentando `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, `BACKEND_PORT`, `FRONTEND_PORT` e `VITE_API_URL` sem segredos reais
- [x] T041 [US-A5] Criar `docker-compose.yml` na raiz orquestrando os 3 contêineres (`postgres` com volume persistente `postgres_data` e `healthcheck` `pg_isready`, `backend` aguardando `postgres` saudável e `frontend` dependendo de `backend`) na rede compartilhada `achadoseperdidos-net`
- [x] T042 [P] Criar `README.md` na raiz documentando visão geral do monorepositório, arquitetura, contas seed, configuração `.env`, subida com `docker compose up --build`, acesso ao Frontend (`:3000`) e Swagger UI (`:8080/swagger-ui.html` com Bearer Auth) e execução dos testes
- [x] T043 Executar validação ponta a ponta: `./mvnw test` em `backend/` (16/16 testes aprovados), `npx tsc --noEmit` + `npm run build` em `frontend/` (build limpo) e validação `docker compose config` (`COMPOSE_CONFIG_OK`); *(execução ao vivo de `docker compose up --build` para cenários A–E aguarda inicialização do daemon Docker Desktop na máquina local)*

---

## Dependencies & Execution Order

### Phase Dependencies
- **Phase 1 (Base `[x]`)**: Concluída no código atual (`T001`–`T007`).
- **Phase 2 (Reorganização e PostgreSQL — `T008`–`T012`)**: **BLOQUEANTE** — `T008` deve rodar primeiro; `T009`–`T012` finalizam a base PostgreSQL do `backend/`.
- **Phase 3 (Filtros Combináveis e Swagger/CORS — `T013`–`T024`)**: Depende de Phase 2. Dentro dela, OpenAPI (`T013`), CORS/Auth (`T014`–`T017`) e Specifications (`T018`–`T020`) podem avançar em paralelo; testes (`T021`–`T024`) validam tudo em paralelo ao final.
- **Phase 4 (Setup e Telas do Frontend — `T025`–`T037`)**: Pode iniciar o bootstrap (`T025`–`T028`) em paralelo com Phase 3 usando `contracts/openapi.yaml`; validação integrada depende de Phase 3 concluída.
- **Phase 5 (Docker Compose e README — `T038`–`T043`)**: Dockerfiles e `.env.example` (`T038`–`T040`) podem ser escritos em paralelo assim que `backend/` e `frontend/` existirem; `docker-compose.yml` (`T041`) e validação final (`T043`) fecham a entrega.

### Parallel Execution Examples

```text
# Phase 3 (Backend — frentes paralelas após Phase 2):
- T013 [P] [US-A5] OpenApiConfig.java (Bearer JWT)
- T014 [P] [US-U1] SecurityConfig.java (CORS + /auth/register)
- T015 [P] [US-U1] RegisterRequestDTO.java + LoginResponseDTO.java
- T018 [P] [US-A2] ObjetoRepository.java (JpaSpecificationExecutor)

# Phase 4 (Frontend — após T025 e T029):
- T030 [P] [US-U4] ProtectedRoute + AdminRoute + Navbar + AcessoNegadoPage
- T031 [P] [US-U1] LoginPage.tsx
- T032 [P] [US-U1] RegisterPage.tsx
- T033 [P] [US-U2] ObjetoFilterBar.tsx + Pagination.tsx

# Phase 5 (Infraestrutura — em paralelo antes de T041):
- T038 [P] [US-A5] backend/Dockerfile + .dockerignore
- T039 [P] [US-A5] frontend/Dockerfile + nginx.conf + .dockerignore
- T040 [P] [US-A5] .env.example
- T042 [P]         README.md
```

---

## Implementation Strategy

### MVP First (Entrega Rápida Vertical)
1. Concluir **Phase 2 (`T008`–`T012`)**: `backend/` reorganizado e rodando em PostgreSQL.
2. Concluir núcleo da **Phase 3 (`T013`–`T020`)**: filtros combináveis, CORS, OpenAPI Bearer e `/auth/register`.
3. Concluir fluxo mínimo da **Phase 4 (`T025`–`T034`, `T037`)**: Login, Cadastro e Listagem com filtros dinâmicos.
4. **Validar MVP**, depois adicionar `ObjetoFormPage` (`T035`), `DevolucaoModal` (`T036`), testes backend (`T021`–`T024`) e fechar com **Phase 5 (`T038`–`T043`)** (Docker Compose + README + validação E2E).

### Incremental Delivery
- Cada fase entrega um marco executável e verificável independentemente: (1) Backend PostgreSQL → (2) API com filtros combináveis, CORS e OpenAPI Bearer testada → (3) SPA React/Vite/TS completa → (4) Ambiente completo com 3 contêineres Docker Compose e README.
