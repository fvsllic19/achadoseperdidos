# Implementation Plan: Sistema de Achados e Perdidos Universitário

**Branch**: `001-sistema-achados-perdidos` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-sistema-achados-perdidos/spec.md` and Constitution v2.0.0 from `.specify/memory/constitution.md`.

---

## Summary

Reorganizar o backend Spring Boot existente (`achadoseperdidos/`) em uma estrutura de monorepositório (`backend/`, `frontend/` e `docker-compose.yml` na raiz), migrar a persistência de MySQL para **PostgreSQL** (incluindo `data.sql` idempotente com sincronização de sequências), evoluir os filtros de objetos para **filtros dinâmicos combináveis com Spring Data JPA `Specification`**, adicionar **CORS** em `SecurityConfig`, configurar **OpenAPI/Swagger com `@SecurityScheme` Bearer JWT**, suportar cadastro público de usuário (`USUARIO`) para a tela de Cadastro, construir a aplicação web **React + Vite + TypeScript** em `frontend/` com controle de acesso por papel e orquestrar toda a solução em **3 contêineres** (`postgres` com volume, `backend` e `frontend` com Nginx) via `docker-compose.yml`.

---

## Technical Context

**Language/Version**: Backend Java 17 (Spring Boot `4.2.0`); Frontend TypeScript 5 (`strict: true`) com React 18/19 e Vite 6 (Node.js 20 LTS no build).

**Primary Dependencies**:
- Backend: `spring-boot-starter-webmvc`, `spring-boot-starter-data-jpa`, `spring-boot-starter-validation`, `spring-boot-starter-oauth2-resource-server` (Spring Security + Nimbus JOSE/JWT `HS256`), `org.postgresql:postgresql`, `org.springdoc:springdoc-openapi-starter-webmvc-ui:2.8.9`, `lombok`.
- Frontend: `react`, `react-dom`, `react-router-dom`, `axios` (ou cliente HTTP tipado com interceptors Bearer JWT), `vite`, `@vitejs/plugin-react`, `typescript`.
- Infraestrutura: `postgres:16-alpine`, `eclipse-temurin:17-jdk-alpine` / `17-jre-alpine`, `node:20-alpine`, `nginx:1.27-alpine`, Docker Compose v2.

**Storage**: PostgreSQL 16 (`achadoseperdidos`, volume Docker persistente `postgres_data`), mapeado via Spring Data JPA / Hibernate (`ddl-auto=update`) e carga inicial idempotente (`data.sql` com `ON CONFLICT DO NOTHING` + `setval`).

**Testing**:
- Backend: `spring-boot-starter-webmvc-test`, `spring-boot-starter-security-test`, `spring-boot-starter-data-jpa-test`, H2 em modo `PostgreSQL` para execução rápida offline via `./mvnw test`.
- Frontend: checagem estrita de tipos (`npx tsc --noEmit`) e build de produção (`npm run build`), além de validação E2E ponta a ponta via Docker Compose ([quickstart.md](quickstart.md)).

**Target Platform**: Contêineres Linux via Docker Compose (`postgres`, `backend`, `frontend`) e browsers modernos (desktop e mobile).

**Project Type**: Web application full-stack em monorepositório (`backend/` + `frontend/` + `docker-compose.yml`).

**Performance Goals**: 95% das listagens paginadas e consultas com filtros dinâmicos respondendo em menos de 1 segundo para acervos de até 10.000 objetos, sempre paginadas no servidor (`Pageable`).

**Constraints**: Stateless JWT (`HS256`, `3600s`), RBAC rigoroso (`ADMIN` vs. `USUARIO`), zero segredos reais versionados, zero exposição direta de entidades JPA, disparo do Observer exclusivamente em `TransactionPhase.AFTER_COMMIT`, subida reproduzível com `docker compose up --build`.

**Scale/Scope**: Acervo universitário até 10.000 objetos, 2 papéis autenticados (`USUARIO`, `ADMIN`), 10 endpoints REST principais e 5 fluxos/telas web completos.

---

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-evaluated after Phase 1 design against `.specify/memory/constitution.md` (v2.0.0).*

| Princípio (Constituição v2.0.0) | Pré-Design | Pós-Design | Evidência de Conformidade |
|---------------------------------|------------|------------|---------------------------|
| **I. Camadas RESTful (`Controller`, `Service`, `Repository`, `Model`) + Padrões Repository/Service** | PASS | PASS | `backend/` mantém pacotes `controller`, `service`, `repository`, `model` e `GlobalExceptionHandler`; filtros movidos para `ObjetoSpecification` + `ObjetoService`, removendo lógica condicional do `ObjetoController`. |
| **II. Contratos Explícitos via Padrão DTO e Validação** | PASS | PASS | Todas as entradas/saídas usam DTOs (`LoginRequestDTO`, `RegisterRequestDTO`, `LoginResponseDTO`, `CategoriaDTO`, `ObjetoRequestDTO`, `ObjetoResponseDTO`) com `@Valid`; `Usuario.senha` e `Objeto.responsavel` nunca expostos. |
| **III. Spring Data JPA e PostgreSQL** | PASS | PASS | Troca completa de `mysql-connector-j` para `org.postgresql:postgresql`, URL JDBC PostgreSQL externalizada e `data.sql` migrado para `ON CONFLICT (id) DO NOTHING` + `setval`. |
| **IV. Spring Security Stateless, JWT, RBAC e CORS** | PASS | PASS | `SessionCreationPolicy.STATELESS`, `HS256`, BCrypt, RBAC `ADMIN`/`USUARIO`, `POST /auth/register` sempre atribuindo `USUARIO`, CORS explícito via `CorsConfigurationSource` em `SecurityConfig`. |
| **V. Padrão Observer (`AFTER_COMMIT`)** | PASS | PASS | `ObjetoService.atualizar` publica `ObjetoDevolvidoEvent` apenas em `DISPONIVEL -> DEVOLVIDO`; `ObjetoObserver` mantém `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`. |
| **VI. Filtros Dinâmicos Combináveis, Paginação e OpenAPI Bearer** | PASS | PASS | `ObjetoRepository` estende `JpaSpecificationExecutor<Objeto>`, `ObjetoSpecification` compõe filtros com `Specification.allOf(...)`, `Pageable` mantido e `OpenApiConfig` adiciona `@SecurityScheme` Bearer JWT. |
| **VII. Frontend React + Vite + TypeScript (`frontend/`)** | PASS | PASS | SPA em `frontend/` com TypeScript `strict`, rotas protegidas por papel (`ProtectedRoute` / `AdminRoute`), telas de Login, Cadastro, Listagem com filtros dinâmicos, Cadastro/Edição e Devolução, `VITE_API_URL` externalizada. |
| **VIII. Monorepositório e Docker Compose (3 contêineres)** | PASS | PASS | Raiz com `backend/`, `frontend/`, `docker-compose.yml` (`postgres` com volume e `healthcheck`, `backend` e `frontend` com Nginx) e `.env.example`. |

**Resultado dos Portões**: Todos os 8 princípios **APROVADOS** (sem violações).

---

## Project Structure

### Documentation (this feature)

```text
specs/001-sistema-achados-perdidos/
├── plan.md              # Este plano técnico
├── research.md          # Decisões técnicas e alternativas avaliadas (Phase 0)
├── data-model.md        # Modelo PostgreSQL, DTOs, Specifications e estados (Phase 1)
├── quickstart.md        # Guia executável de subida e validação E2E (Phase 1)
├── contracts/
│   └── openapi.yaml     # Contrato OpenAPI 3.0.3 com Bearer JWT (Phase 1)
├── checklists/
│   └── requirements.md  # Checklist de qualidade da especificação
└── tasks.md             # Lista de tarefas (gerada posteriormente por /speckit-tasks)
```

### Source Code (repository root)

```text
docker-compose.yml                                 # Orquestração dos 3 contêineres (postgres, backend, frontend)
.env.example                                       # Modelo de variáveis de ambiente (sem segredos reais)

backend/                                           # Reorganizado a partir de achadoseperdidos/
├── Dockerfile                                     # Multi-stage: Temurin 17 JDK -> JRE (usuário não-root)
├── .dockerignore
├── mvnw
├── mvnw.cmd
├── .mvn/
├── pom.xml                                        # PostgreSQL runtime + H2 test (sem mysql-connector-j)
└── src/
    ├── main/
    │   ├── java/com/universidade/achadoseperdidos/
    │   │   ├── AchadoseperdidosApplication.java
    │   │   ├── config/
    │   │   │   └── OpenApiConfig.java             # @OpenAPIDefinition + @SecurityScheme HTTP Bearer JWT
    │   │   ├── controller/
    │   │   │   ├── AuthController.java            # POST /auth/login, POST /auth/register
    │   │   │   ├── CategoriaController.java       # GET /categorias, GET /categorias/{id}
    │   │   │   └── ObjetoController.java          # GET /objetos (filtros combináveis), /disponiveis, /buscar, CRUD
    │   │   ├── dto/
    │   │   │   ├── CategoriaDTO.java
    │   │   │   ├── LoginRequestDTO.java
    │   │   │   ├── LoginResponseDTO.java          # token, expiresIn, email, role
    │   │   │   ├── ObjetoRequestDTO.java
    │   │   │   ├── ObjetoResponseDTO.java
    │   │   │   └── RegisterRequestDTO.java        # Cadastro público (papel USUARIO fixo no backend)
    │   │   ├── model/
    │   │   │   ├── Categoria.java
    │   │   │   ├── Objeto.java
    │   │   │   ├── Usuario.java
    │   │   │   └── enums/
    │   │   │       ├── Perfil.java
    │   │   │       └── Situacao.java
    │   │   ├── observer/
    │   │   │   ├── ObjetoDevolvidoEvent.java
    │   │   │   └── ObjetoObserver.java            # @TransactionalEventListener(AFTER_COMMIT)
    │   │   ├── repository/
    │   │   │   ├── CategoriaRepository.java
    │   │   │   ├── ObjetoRepository.java          # extends JpaRepository + JpaSpecificationExecutor
    │   │   │   ├── UsuarioRepository.java
    │   │   │   └── spec/
    │   │   │       └── ObjetoSpecification.java   # Predicados dinâmicos combináveis (Specification.allOf)
    │   │   ├── security/
    │   │   │   ├── PasswordConfig.java
    │   │   │   ├── SecurityConfig.java            # Stateless JWT + RBAC + CorsConfigurationSource + /auth/register
    │   │   │   ├── UsuarioDetailsService.java
    │   │   │   └── jwt/
    │   │   │       ├── JwtAuthenticationFilter.java
    │   │   │       └── JwtService.java
    │   │   └── service/
    │   │       ├── AuthService.java               # login + registrar (BCrypt + Perfil.USUARIO)
    │   │       ├── CategoriaService.java
    │   │       ├── ObjetoService.java             # listarComFiltros, listarDisponiveisComFiltros, CRUD + Observer
    │   │       └── exception/
    │   │           ├── GlobalExceptionHandler.java
    │   │           ├── RecursoNaoEncontradoException.java
    │   │           └── RegraNegocioException.java
    │   └── resources/
    │       ├── application.properties             # PostgreSQL + JWT + CORS externalizados por env vars
    │       └── data.sql                           # Seed idempotente PostgreSQL (ON CONFLICT + setval)
    └── test/
        ├── resources/
        │   └── application-test.properties        # H2 em modo PostgreSQL + jwt.secret de teste
        └── java/com/universidade/achadoseperdidos/
            ├── AchadoseperdidosApplicationTests.java
            ├── controller/
            │   ├── AuthControllerTest.java
            │   └── ObjetoControllerSecurityTest.java
            ├── repository/
            │   └── ObjetoSpecificationTest.java
            └── service/
                └── ObjetoObserverIntegrationTest.java

frontend/                                          # Nova SPA React + Vite + TypeScript
├── Dockerfile                                     # Multi-stage: Node 20 build -> Nginx 1.27 Alpine
├── .dockerignore
├── nginx.conf                                     # SPA fallback (try_files) + proxy /api/ -> backend:8080
├── index.html
├── package.json
├── tsconfig.json                                  # strict: true
├── vite.config.ts                                 # Dev proxy /api -> http://localhost:8080
└── src/
    ├── main.tsx
    ├── App.tsx                                    # Rotas com ProtectedRoute e AdminRoute
    ├── styles/
    │   └── global.css                             # Layout responsivo e componentes base
    ├── types/
    │   ├── auth.ts                                # Perfil, LoginRequest, RegisterRequest, LoginResponse
    │   └── objeto.ts                              # Situacao, Categoria, ObjetoRequest, ObjetoResponse, PageResponse, ObjetoFilters
    ├── services/
    │   ├── api.ts                                 # Cliente Axios com Bearer interceptor e tratamento 401
    │   ├── authService.ts                         # login, register
    │   ├── categoriaService.ts                    # listar, buscarPorId
    │   └── objetoService.ts                       # listarAdmin, listarDisponiveis, buscarPorNome, buscarPorId, criar, atualizar, remover
    ├── contexts/
    │   └── AuthContext.tsx                        # Estado da sessão (token, email, role, isAdmin, login, register, logout)
    ├── components/
    │   ├── Navbar.tsx                             # Navegação adaptada ao papel (ADMIN vs USUARIO) + logout
    │   ├── ProtectedRoute.tsx                     # Exige autenticação (redireciona /login)
    │   ├── AdminRoute.tsx                         # Exige role === 'ADMIN' (exibe 403/redireciona)
    │   ├── ObjetoFilterBar.tsx                    # Filtros dinâmicos combináveis + botão limpar
    │   ├── Pagination.tsx                         # Navegação de páginas (page/size/totalPages)
    │   └── DevolucaoModal.tsx                     # Modal dedicado de alteração de status DISPONIVEL -> DEVOLVIDO
    └── pages/
        ├── LoginPage.tsx                          # Tela de Login
        ├── RegisterPage.tsx                       # Tela de Cadastro de Usuário (USUARIO)
        ├── ObjetosListPage.tsx                    # Listagem com filtros dinâmicos + ações por papel
        ├── ObjetoFormPage.tsx                     # Cadastro (/objetos/novo) e Edição (/objetos/:id/editar) [ADMIN]
        └── AcessoNegadoPage.tsx                   # Feedback claro quando USUARIO acessa rota ADMIN
```

**Structure Decision**: Estrutura de monorepositório Web Application (`backend/` + `frontend/` + `docker-compose.yml` na raiz), atendendo integralmente ao Princípio VIII da Constituição v2.0.0 e eliminando o aninhamento legado `achadoseperdidos/achadoseperdidos/`.

---

## Detailed Workstreams

### Pilar 1 — Reorganização `achadoseperdidos/` → `backend/`
1. Mover todo o conteúdo do módulo Maven (`pom.xml`, `mvnw`, `mvnw.cmd`, `.mvn/`, `.gitignore`, `src/`) de `achadoseperdidos/` para `backend/`, excluindo artefatos compilados (`target/`).
2. Remover o diretório legado `achadoseperdidos/` após confirmar integridade dos arquivos movidos em `backend/`.
3. Atualizar `.gitignore` (raiz e `backend/`) para ignorar `target/`, `node_modules/`, `dist/` e `.env` (preservando `.env.example`).

### Pilar 2 — Ajustes no `backend/`
1. **Migração PostgreSQL (`pom.xml` e `application.properties`)**:
   - Substituir `com.mysql:mysql-connector-j` por `org.postgresql:postgresql` (`runtime`); adicionar `com.h2database:h2` (`test`).
   - Configurar `application.properties` para driver `org.postgresql.Driver` e URL/credenciais parametrizadas (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` com fallback para `DB_PASSWORD`), mantendo `spring.jpa.hibernate.ddl-auto=update`, `spring.jpa.defer-datasource-initialization=true`, `spring.sql.init.mode=always`, `jwt.secret=${JWT_SECRET}` e `app.cors.allowed-origins=${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:3000,http://localhost}`.
2. **Adaptação do `data.sql` para PostgreSQL**:
   - Converter `INSERT IGNORE INTO ...` para `INSERT INTO ... ON CONFLICT (id) DO NOTHING;` nas tabelas `usuarios`, `categorias` e `objetos`.
   - Adicionar ao final as 3 chamadas `SELECT setval(pg_get_serial_sequence('<table>', 'id'), COALESCE((SELECT MAX(id) FROM <table>), 1), true);` para garantir sincronização das sequências `IDENTITY`.
3. **Filtros Dinâmicos Combináveis com JPA `Specification`**:
   - Atualizar `ObjetoRepository` para estender `JpaSpecificationExecutor<Objeto>`.
   - Implementar `ObjetoSpecification` com `Specification.allOf(...)` compondo dinamicamente `nome` (`LOWER LIKE`), `situacao` (`EQUAL`), `dataEncontrado` (`EQUAL`), `categoriaId` (`EQUAL` no join `categoria.id`) e `localEncontrado` (`LOWER LIKE`).
   - Refatorar `ObjetoService` adicionando `listarComFiltros(...)` e `listarDisponiveisComFiltros(...)` (sempre fixando `Situacao.DISPONIVEL`), substituindo os blocos `if` exclusivos em `ObjetoController.listar(...)` por uma chamada única e limpa.
4. **CORS no `SecurityConfig` e Cadastro de Usuário (`/auth/register`)**:
   - Adicionar `.cors(Customizer.withDefaults())` e `@Bean CorsConfigurationSource` em `SecurityConfig` usando `app.cors.allowed-origins`.
   - Liberar `/auth/register` em `permitAll()` ao lado de `/auth/login`.
   - Criar `RegisterRequestDTO`, implementar `AuthService.registrar(...)` (validando e-mail único, encriptando senha com BCrypt, fixando `Perfil.USUARIO`) e incluir `email` e `role` em `LoginResponseDTO` (retrocompatível).
   - Tratar `BadCredentialsException` / `AuthenticationException` com `401 Unauthorized` limpo no fluxo de login.
5. **OpenAPI/Swagger com `@SecurityScheme` JWT**:
   - Criar `config/OpenApiConfig.java` declarando `@OpenAPIDefinition(security = @SecurityRequirement(name = "bearerAuth"))` e `@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")`.
   - Confirmar `@SecurityRequirements` (vazio) em `POST /auth/login` e `POST /auth/register`.
6. **Testes Automatizados (`backend/src/test/`)**:
   - Criar `application-test.properties` (H2 PostgreSQL mode + `JWT_SECRET` de teste).
   - Cobrir: login e cadastro (`AuthControllerTest`), matriz RBAC `401`/`403`/`200` (`ObjetoControllerSecurityTest`), combinações simultâneas de filtros (`ObjetoSpecificationTest`) e disparo pós-commit/não-duplicação do `ObjetoObserver` (`ObjetoObserverIntegrationTest`).

### Pilar 3 — Criação do `frontend/` (React + Vite + TypeScript)
1. **Bootstrap do Projeto**: criar `frontend/` com Vite + React + TypeScript (`strict: true`), `react-router-dom`, `axios` e proxy de desenvolvimento em `vite.config.ts`.
2. **Camada de Tipos, Serviços e Sessão**:
   - `types/auth.ts` e `types/objeto.ts` espelhando exatamente [contracts/openapi.yaml](contracts/openapi.yaml).
   - `services/api.ts` com `baseURL = import.meta.env.VITE_API_URL || '/api'`, interceptor de requisição injetando `Authorization: Bearer <token>` e interceptor de resposta limpando sessão em `401`.
   - `contexts/AuthContext.tsx` persistindo sessão (`token`, `email`, `role`, `expiresAt`) em `localStorage`, expondo `isAuthenticated`, `isAdmin`, `login`, `register`, `logout`.
3. **Telas e Controle de Acesso por Papel**:
   - **Login (`LoginPage.tsx`)**: formulário validado (`email`, `senha`), exibição de erros, redirecionamento pós-login para `/objetos` e link para `/cadastro`.
   - **Cadastro (`RegisterPage.tsx`)**: formulário de criação de conta (`email`, `senha`, `confirmarSenha`), validação mínima de 6 caracteres, tratamento de e-mail duplicado (`400`) e redirecionamento autenticado como `USUARIO`.
   - **Listagem de Objetos com Filtros Dinâmicos (`ObjetosListPage.tsx` + `ObjetoFilterBar.tsx` + `Pagination.tsx`)**:
     - Barra de filtros combináveis (`nome`, `categoriaId` carregada via `GET /categorias`, `localEncontrado`, `dataEncontrado`, e `situacao` visível para `ADMIN`), com ações **Filtrar** e **Limpar**.
     - `USUARIO` visualiza apenas itens `DISPONIVEL` (`GET /objetos/disponiveis` com filtros combináveis) e pode realizar busca rápida por nome sem exibir botões administrativos.
     - `ADMIN` visualiza todos os itens (`GET /objetos`), paginação, badge visual de status (`DISPONIVEL` / `DEVOLVIDO`) e botões de **Novo Objeto**, **Editar**, **Marcar Devolvido** e **Excluir**.
   - **Cadastro / Edição de Objeto (`ObjetoFormPage.tsx`, protegido por `AdminRoute`)**: modo criação (`/objetos/novo`) e edição (`/objetos/:id/editar` carregando `GET /objetos/{id}`), select de categorias, validação de data `<= hoje` e exibição de erros por campo do backend.
   - **Alteração de Status / Devolução (`DevolucaoModal.tsx`, exclusivo `ADMIN`)**: confirmação explícita de devolução acionando `PUT /objetos/{id}` com `situacao: "DEVOLVIDO"`, atualizando a lista e exibindo confirmação de devolução registrada.
   - **Proteção de Rotas (`ProtectedRoute.tsx`, `AdminRoute.tsx`, `AcessoNegadoPage.tsx`)**: garante que rotas autenticadas redirecionam visitantes para `/login` e rotas administrativas bloqueiam `USUARIO` com feedback claro.

### Pilar 4 — Infraestrutura Docker (`backend/Dockerfile`, `frontend/Dockerfile` + Nginx, `docker-compose.yml`)
1. **`backend/Dockerfile` + `backend/.dockerignore`**: build multi-stage Maven Wrapper (JDK 17) → runtime JRE 17 Alpine com usuário não-root, porta `8080`.
2. **`frontend/Dockerfile` + `frontend/nginx.conf` + `frontend/.dockerignore`**: build multi-stage Node 20 (`npm ci && npm run build`) → Nginx 1.27 Alpine servindo `/usr/share/nginx/html`, fallback SPA (`try_files $uri $uri/ /index.html`) e reverse proxy `/api/` → `http://backend:8080/`.
3. **`docker-compose.yml` (raiz)** + **`.env.example`**:
   - Serviço `postgres` (`postgres:16-alpine`, volume `postgres_data:/var/lib/postgresql/data`, `healthcheck` `pg_isready`, rede `achadoseperdidos-net`).
   - Serviço `backend` (`build: ./backend`, `depends_on: postgres: condition: service_healthy`, env vars PostgreSQL/JWT/CORS, porta `8080:8080`).
   - Serviço `frontend` (`build: ./frontend`, `depends_on: [backend]`, porta `3000:80`).

---

## Complexity Tracking

> Não há violações à Constituição v2.0.0. O item abaixo apenas documenta uma extensão explícita de escopo solicitada na fase de planejamento.

| Decisão | Motivo | Alternativa Rejeitada |
|---------|--------|-----------------------|
| Adição de `POST /auth/register` no `backend/` (sempre atribuindo `Perfil.USUARIO`) | Necessário para sustentar de ponta a ponta a tela **Cadastro** explicitamente solicitada no `frontend/` | Criar tela de Cadastro sem endpoint real (quebraria o fluxo E2E) ou aceitar escolha de `Perfil` no payload público (risco de escalonamento de privilégio) |
