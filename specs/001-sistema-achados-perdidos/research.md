# Phase 0 Research: Sistema de Achados e Perdidos Universitário

**Feature**: `001-sistema-achados-perdidos` | **Date**: 2026-12-07 | **Constitution**: v2.0.0

Este documento consolida todas as decisões técnicas para reorganizar o repositório atual (`achadoseperdidos/`) em um monorepositório conforme a Constituição v2.0.0 (`backend/`, `frontend/`, `docker-compose.yml`), migrar para PostgreSQL, adicionar filtros dinâmicos combináveis, autenticação Bearer no OpenAPI, CORS, interface web React + Vite + TypeScript e orquestração em 3 contêineres.

---

## 1. Reorganização do Monorepositório (`achadoseperdidos/` → `backend/`)

- **Decision**: Mover integralmente o módulo Maven atual de `achadoseperdidos/` para `backend/` na raiz do repositório, mantendo a estrutura de pacotes Java `com.universidade.achadoseperdidos.*`, o Maven Wrapper (`mvnw`, `mvnw.cmd`, `.mvn/`) e `pom.xml`, e remover o diretório legado `achadoseperdidos/` após validação.
- **Rationale**: Alinha fisicamente o projeto ao Princípio VIII da Constituição v2.0.0 e à convenção *Web application* (`backend/` + `frontend/`), evitando ambiguidade de nomes (`achadoseperdidos/achadoseperdidos/`) em scripts de build, Dockerfiles e CI.
- **Alternatives considered**:
  - *Manter `achadoseperdidos/` e criar apenas `frontend/` ao lado*: rejeitado por violar o Princípio VIII e dificultar a leitura do `docker-compose.yml` e do `plan.md`.
  - *Converter em projeto multi-módulo Maven gerenciando o frontend via `frontend-maven-plugin`*: rejeitado por acoplar ciclos de build Java e Node/Vite e contrariar a separação em contêineres independentes.

---

## 2. Migração de MySQL para PostgreSQL e `data.sql` Idempotente

- **Decision**:
  1. Substituir `com.mysql:mysql-connector-j` por `org.postgresql:postgresql` (`<scope>runtime</scope>`) no `backend/pom.xml`, adicionando `com.h2database:h2` em `<scope>test</scope>` (modo `MODE=PostgreSQL`) para testes unitários/WebMvc/JPA rápidos sem dependência externa.
  2. Configurar `backend/src/main/resources/application.properties` com variáveis de ambiente e defaults locais seguros:
     - `spring.datasource.url=${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/achadoseperdidos}`
     - `spring.datasource.username=${SPRING_DATASOURCE_USERNAME:postgres}`
     - `spring.datasource.password=${SPRING_DATASOURCE_PASSWORD:${DB_PASSWORD:}}`
     - `spring.datasource.driver-class-name=org.postgresql.Driver`
     - `spring.jpa.hibernate.ddl-auto=update`
     - `spring.jpa.defer-datasource-initialization=true`
     - `spring.sql.init.mode=always`
  3. Reescrever `backend/src/main/resources/data.sql` usando sintaxe nativa do PostgreSQL (`INSERT INTO ... ON CONFLICT (id) DO NOTHING;`) e sincronizar as sequências `IDENTITY` ao final com `SELECT setval(pg_get_serial_sequence('<table>', 'id'), COALESCE((SELECT MAX(id) FROM <table>), 1), true);` para `usuarios`, `categorias` e `objetos`.
- **Rationale**: `INSERT IGNORE` causa erro de sintaxe no PostgreSQL. Além disso, no PostgreSQL a inserção de IDs explícitos (`1..4`) não avança a sequência `IDENTITY`, o que provocaria falha de chave primária duplicada no primeiro `POST /objetos` ou `POST /auth/register` caso `setval(...)` não fosse executado.
- **Alternatives considered**:
  - *Adotar Flyway/Liquibase agora*: descartado nesta etapa para manter simplicidade (YAGNI) e compatibilidade direta com `spring.jpa.hibernate.ddl-auto=update` + `data.sql` já utilizados pelo backend; pode ser evoluído em feature futura se necessário.
  - *Remover IDs fixos do `data.sql`*: rejeitado porque o seed de `objetos` referencia `categoria_id` e `usuario_id` conhecidos e a idempotência com `ON CONFLICT (id) DO NOTHING` fica mais simples e determinística.

---

## 3. Filtros Dinâmicos Combináveis com JPA `Specification`

- **Decision**:
  1. Estender `ObjetoRepository` com `JpaSpecificationExecutor<Objeto>` (além de `JpaRepository<Objeto, Long>`).
  2. Criar `com.universidade.achadoseperdidos.repository.spec.ObjetoSpecification` com predicados composáveis utilizando `Specification.allOf(...)` (evitando `Specification.where(null)`, depreciado no Spring Data JPA 3.5+/4.x):
     - `nome`: `LOWER(nome) LIKE %termo%` (quando não nulo e não em branco)
     - `situacao`: `situacao = :situacao` (quando não nulo)
     - `dataEncontrado`: `dataEncontrado = :data` (quando não nulo)
     - `categoriaId`: `categoria.id = :categoriaId` (quando não nulo)
     - `localEncontrado`: `LOWER(localEncontrado) LIKE %termo%` (quando não nulo e não em branco)
  3. Substituir os ramos `if` mutuamente exclusivos em `ObjetoController.listar(...)` por delegação única para `objetoService.listarComFiltros(nome, situacao, dataEncontrado, categoriaId, localEncontrado, pageable)`.
  4. Estender opcionalmente `GET /objetos/disponiveis` para também aceitar os filtros opcionais (`nome`, `categoriaId`, `localEncontrado`, `dataEncontrado`) sempre forçando `Situacao.DISPONIVEL` no servidor, mantendo retrocompatibilidade total quando chamado sem filtros.
- **Rationale**: Satisfaz o Princípio VI (filtros dinâmicos combináveis sem descartar parâmetros), preserva a arquitetura limpa (`Controller` sem lógica condicional de consulta) e aproveita o suporte nativo do Spring Data JPA com `Pageable`.
- **Alternatives considered**:
  - *JPQL `@Query` com `(:param IS NULL OR ...)`*: rejeitado porque o PostgreSQL frequentemente exige `CAST` explícito em parâmetros nulos com `LOWER(...)` e torna a manutenção mais frágil do que `Specification`.
  - *QueryDSL*: rejeitado por adicionar geração de código (`apt`/Q-classes) desnecessária para um domínio com 3 entidades.

---

## 4. CORS no `SecurityConfig` e `@SecurityScheme` JWT no OpenAPI

- **Decision**:
  1. Criar `com.universidade.achadoseperdidos.config.OpenApiConfig` com `@OpenAPIDefinition(info = @Info(...), security = @SecurityRequirement(name = "bearerAuth"))` e `@SecurityScheme(name = "bearerAuth", type = SecuritySchemeType.HTTP, scheme = "bearer", bearerFormat = "JWT")`. As rotas públicas em `AuthController` mantêm `@SecurityRequirements` vazio para aparecerem destrancadas no Swagger UI.
  2. Configurar CORS em `SecurityConfig` via `.cors(Customizer.withDefaults())` e `@Bean CorsConfigurationSource`, lendo a propriedade `app.cors.allowed-origins=${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://localhost:3000,http://localhost}`, permitindo métodos `GET, POST, PUT, DELETE, OPTIONS` e cabeçalhos `Authorization, Content-Type, Accept`.
- **Rationale**: Permite testar todas as rotas protegidas diretamente no Swagger UI via botão **Authorize** e habilita o consumo da API pelo `frontend/` tanto em desenvolvimento (`Vite :5173`) quanto em Docker (`Nginx :80`/`:3000`) sem erros de preflight CORS.
- **Alternatives considered**:
  - *`@CrossOrigin(origins = "*")` em cada Controller*: rejeitado por espalhar política de segurança nos Controllers e conflitar com a cadeia do Spring Security em preflight `OPTIONS`.

---

## 5. Suporte à Tela de Cadastro de Usuário (`POST /auth/register`) e Metadados de Sessão

- **Decision**:
  1. Adicionar `POST /auth/register` em `AuthController` (`permitAll()` em `SecurityConfig`, `@SecurityRequirements` vazio) recebendo `RegisterRequestDTO` (`email` `@NotBlank @Email @Size(max=255)` e `senha` `@NotBlank @Size(min=6, max=100)`).
  2. `AuthService.registrar(...)` valida unicidade do e-mail (lançando `RegraNegocioException("E-mail já cadastrado")` → `400 Bad Request`), codifica a senha com `PasswordEncoder` (BCrypt), atribui **sempre** `Perfil.USUARIO` (nunca aceitando perfil informado pelo cliente), persiste via `UsuarioRepository` e retorna `201 Created` com `LoginResponseDTO` (token JWT já emitido para login imediato).
  3. Enriquecer `LoginResponseDTO` com `email` e `role` (além dos campos já existentes `token` e `expiresIn`), mantendo retrocompatibilidade total para clientes que leem apenas `token`/`expiresIn`.
- **Rationale**: O usuário solicitou explicitamente a tela de **Cadastro** no `frontend/`. Fornecer `POST /auth/register` restrito ao papel `USUARIO` viabiliza a tela de ponta a ponta sem risco de escalonamento de privilégio para `ADMIN`, e incluir `email`/`role` em `LoginResponseDTO` simplifica o controle de acesso por papel no React sem parsing frágil de JWT no cliente.
- **Alternatives considered**:
  - *Tela de Cadastro apenas simulada no frontend*: rejeitado porque quebraria o fluxo real de autenticação e testes E2E.
  - *Permitir seleção de papel (`ADMIN`/`USUARIO`) no formulário público*: rejeitado por falha grave de segurança (escalonamento de privilégio).

---

## 6. Arquitetura do Frontend (`frontend/` — React + Vite + TypeScript)

- **Decision**:
  - **Tooling**: Vite + React 18/19 + TypeScript (`strict: true`), React Router (`react-router-dom`), cliente HTTP tipado com Axios (interceptors para injetar `Authorization: Bearer <token>` e redirecionar para `/login` em `401`).
  - **Estilização**: CSS modular limpo (ou Tailwind CSS leve — escolha padrão: CSS moderno com variáveis de design em `src/styles/` para zero complexidade extra de build e visual responsivo consistente).
  - **Telas e Fluxos**:
    1. **Login** (`/login`): autenticação com `POST /auth/login`, feedback de erro e link para Cadastro.
    2. **Cadastro** (`/cadastro`): registro de conta `USUARIO` com `POST /auth/register`, validação de senha e confirmação, login automático após criação.
    3. **Listagem de Objetos com Filtros Dinâmicos** (`/objetos`):
       - Para `ADMIN`: consome `GET /objetos` com barra de filtros combináveis (`nome`, `situacao`, `dataEncontrado`, `categoriaId`, `localEncontrado`), paginação, botão limpar filtros e ações rápidas (Novo, Editar, Marcar Devolvido, Excluir).
       - Para `USUARIO`: consome `GET /objetos/disponiveis` (com filtros combináveis sobre itens disponíveis) e suporte à busca rápida por nome, exibindo categorias e detalhes sem ações administrativas.
    4. **Cadastro / Edição de Objeto** (`/objetos/novo` e `/objetos/:id/editar`, restrita a `ADMIN`): formulário validado alinhado ao `ObjetoRequestDTO` (`nome`, `descricao`, `localEncontrado`, `dataEncontrado` <= hoje, `situacao`, `categoriaId` carregado de `GET /categorias`), exibindo erros de campo retornados pelo `GlobalExceptionHandler`.
    5. **Alteração de Status / Devolução** (`DevolucaoModal` acessível na listagem e edição, restrita a `ADMIN`): fluxo dedicado para transicionar `DISPONIVEL → DEVOLVIDO` via `PUT /objetos/{id}`, confirmando a ação e destacando que a devolução dispara a notificação Observer pós-commit.
    6. **Controle de Acesso por Papel**: `AuthContext` + `ProtectedRoute` (exige sessão autenticada) + `AdminRoute` (exige `role === 'ADMIN'`, exibindo página/aviso de acesso negado para `USUARIO`).
- **Rationale**: Cobre 100% das telas solicitadas, respeita os Princípios II, IV e VII da constituição e mantém arquitetura modular e fortemente tipada.
- **Alternatives considered**:
  - *Next.js / SSR*: rejeitado porque a constituição determina explicitamente React + Vite + TypeScript servido de forma estática por Nginx em contêiner próprio.

---

## 7. Infraestrutura Docker (`backend/Dockerfile`, `frontend/Dockerfile` com Nginx e `docker-compose.yml`)

- **Decision**:
  1. **`backend/Dockerfile`**: multi-stage build:
     - Stage `build`: `eclipse-temurin:17-jdk-alpine`, copia `.mvn`, `mvnw`, `pom.xml`, baixa dependências (`./mvnw dependency:go-offline`), copia `src/` e gera o JAR (`./mvnw clean package -DskipTests`).
     - Stage `runtime`: `eclipse-temurin:17-jre-alpine`, usuário não-root, copia `app.jar`, expõe porta `8080`, `ENTRYPOINT ["java", "-jar", "app.jar"]`.
  2. **`frontend/Dockerfile` + `frontend/nginx.conf`**: multi-stage build:
     - Stage `build`: `node:20-alpine`, `npm ci`, recebe `ARG VITE_API_URL=/api`, executa `npm run build`.
     - Stage `runtime`: `nginx:1.27-alpine`, copia `dist/` para `/usr/share/nginx/html` e `nginx.conf` com:
       - `try_files $uri $uri/ /index.html;` (suporte a rotas SPA do React Router);
       - `location /api/ { proxy_pass http://backend:8080/; ... }` (proxy reverso para o backend na rede Docker, mantendo suporte também a chamadas diretas em `http://localhost:8080` via CORS).
  3. **`docker-compose.yml` (raiz)**: orquestra exatamente 3 serviços (`postgres`, `backend`, `frontend`) na rede `achadoseperdidos-net`:
     - `postgres`: `postgres:16-alpine`, volume nomeado `postgres_data:/var/lib/postgresql/data`, `healthcheck` com `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}`, porta `${POSTGRES_PORT:-5432}:5432`.
     - `backend`: `build: ./backend`, `depends_on: postgres: condition: service_healthy`, porta `${BACKEND_PORT:-8080}:8080`, variáveis `SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/${POSTGRES_DB}`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`.
     - `frontend`: `build: ./frontend`, `depends_on: [backend]`, porta `${FRONTEND_PORT:-3000}:80`.
  4. **`.env.example` (raiz)**: documenta todas as variáveis necessárias com valores de exemplo seguros para desenvolvimento local.
- **Rationale**: Atende integralmente ao Princípio VIII da Constituição v2.0.0, garante imagens leves com multi-stage build, persistência real no PostgreSQL e roteamento SPA + API sem atritos no navegador.
- **Alternatives considered**:
  - *Servir frontend com `vite preview` em produção*: rejeitado porque o requisito explicita **Nginx** e `vite preview` não é recomendado para produção em contêiner.
