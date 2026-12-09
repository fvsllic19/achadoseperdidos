<!--
Sync Impact Report
==================
- Version change: 1.0.0 → 2.0.0 (MAJOR — redefinição do SGBD obrigatório de MySQL para PostgreSQL, reestruturação para monorepositório backend/ + frontend/, exigência de filtros dinâmicos combináveis, OpenAPI com autenticação Bearer e orquestração obrigatória com Docker Compose de 3 contêineres)
- Modified principles:
  - I. Arquitetura em Camadas RESTful (Controller, Service, Repository e Model) → atualizado para o módulo `backend/` no monorepositório, reforçando explicitamente os padrões Repository e Service
  - II. Contratos Explícitos via DTOs e Validação na Fronteira → mantido com reforço explícito ao padrão DTO
  - III. Persistência Relacional com Spring Data JPA e Carga Inicial Idempotente → III. Persistência com Spring Data JPA e PostgreSQL (substituição obrigatória de MySQL por PostgreSQL e dialeto SQL compatível)
  - IV. Segurança Stateless com JWT e Autorização por Papéis (RBAC) → expandido para exigir política CORS explícita compatível com o módulo `frontend/`
  - V. Desacoplamento por Eventos de Domínio (Padrão Observer) → mantido
  - VI. Consultas Paginadas, Filtros e Documentação OpenAPI/Swagger → VI. Filtros Dinâmicos Combináveis, Paginação e OpenAPI/Swagger com Bearer Auth (filtros combináveis obrigatórios e `@SecurityScheme` Bearer JWT obrigatório)
- Added principles:
  - VII. Frontend Web Desacoplado em React, Vite e TypeScript (`frontend/`)
  - VIII. Monorepositório e Orquestração Completa via Docker Compose
- Added/Updated sections:
  - Arquitetura de Monorepositório e Stack Obrigatória (substituindo Arquitetura Atual e Restrições Técnicas)
  - Fluxo de Desenvolvimento e Portões de Qualidade (atualizado para fluxo Docker Compose, backend e frontend)
- Removed sections:
  - Subseção "Lacunas e Divergências Registradas na Auditoria Inicial" substituída por "Estado de Transição do Repositório" para rastrear o alinhamento do código legado à v2.0.0
- Templates verificados (não alterados por Scope Guard):
  - .specify/templates/plan-template.md (alinhado com Option 2: `backend/` + `frontend/` e Constitution Check)
  - .specify/templates/spec-template.md (compatível)
  - .specify/templates/tasks-template.md (alinhado com convenção Web app `backend/src/` e `frontend/src/`)
- Follow-up TODOs:
  - Nenhum placeholder pendente. A migração física do código atual (`achadoseperdidos/` com MySQL) para atender às regras v2.0.0 (`backend/` PostgreSQL, `frontend/` React/Vite/TS, filtros combináveis, OpenAPI Bearer e `docker-compose.yml` na raiz) deverá ser conduzida via especificações e planos SpecKit.
  - Nota: este relatório HTML é temporário para revisão humana e deve ser removido antes do commit final.
-->

# Achados e Perdidos Constitution

## Core Principles

### I. Arquitetura em Camadas RESTful (Controller, Service, Repository e Model)

O serviço backend em `backend/` (Java 17+, Spring Boot, pacote raiz `com.universidade.achadoseperdidos`) DEVE manter separação estrita de responsabilidades em quatro camadas e aplicar explicitamente os padrões **Repository** e **Service**:

- **Controller** (`controller`): `AuthController`, `CategoriaController`, `ObjetoController` e futuros controladores DEVEM restringir-se ao roteamento HTTP, validação de entrada (`@Valid`), leitura de parâmetros/`Principal` e delegação aos serviços. Controllers NÃO DEVEM acessar repositórios diretamente nem conter regras de negócio.
- **Service** (`service`): padrão **Service** obrigatório; `AuthService`, `CategoriaService`, `ObjetoService` e futuros serviços DEVEM concentrar toda lógica de negócio, fronteiras transacionais (`@Transactional` e `@Transactional(readOnly = true)`), orquestração entre repositórios e publicação de eventos de domínio.
- **Repository** (`repository`): padrão **Repository** obrigatório; `UsuarioRepository`, `CategoriaRepository`, `ObjetoRepository` e futuros repositórios DEVEM estender `JpaRepository` (e `JpaSpecificationExecutor` quando houver filtros dinâmicos) encapsulando exclusivamente o acesso a dados.
- **Model** (`model` e `model.enums`): `Usuario`, `Categoria`, `Objeto`, `Perfil` e `Situacao` DEVEM modelar exclusivamente o domínio persistido, sem dependências da camada web.
- **Tratamento Centralizado de Exceções** (`service.exception`): exceções de domínio (`RecursoNaoEncontradoException`, `RegraNegocioException`) e falhas de validação (`MethodArgumentNotValidException`) DEVEM ser tratadas centralmente por `GlobalExceptionHandler` (`@RestControllerAdvice`), retornando status HTTP semânticos (`400`, `404`, `401`, `403`).

**Justificativa**: Fronteiras rígidas entre apresentação, negócio e persistência evitam acoplamento acidental, facilitam testes isolados por camada e mantêm contratos REST previsíveis.

### II. Contratos Explícitos via Padrão DTO e Validação na Fronteira

A API REST NÃO DEVE expor entidades JPA diretamente em corpos de requisição ou resposta. Toda entrada e saída HTTP DEVE seguir o padrão **DTO** no pacote `dto` (`LoginRequestDTO`, `LoginResponseDTO`, `CategoriaDTO`, `ObjetoRequestDTO`, `ObjetoResponseDTO` e equivalentes):

- A conversão de entidades para DTOs de resposta DEVE ocorrer por métodos de fábrica explícitos (`fromEntity(...)`) ou mapeadores dedicados, omitindo atributos sensíveis ou internos fora do contrato (como `Usuario.senha` e o vínculo interno `Objeto.responsavel` quando não requerido pela API).
- Todo DTO de entrada DEVE declarar restrições com Jakarta Bean Validation (`@NotNull`, `@NotBlank`, `@Size`, `@PastOrPresent`, etc.) acionadas com `@Valid` na borda do Controller.
- Alterações em campos de DTOs DEVEM manter compatibilidade entre a API `backend/` e os tipos TypeScript do `frontend/`.

**Justificativa**: O padrão DTO previne vazamento de credenciais ou grafos ORM preguiçosos e protege consumidores de alterações internas no esquema de banco de dados.

### III. Persistência com Spring Data JPA e PostgreSQL

A persistência relacional DEVE utilizar **Spring Data JPA / Hibernate** sobre **PostgreSQL** (`org.postgresql:postgresql`, JDBC `jdbc:postgresql://...`):

- As entidades DEVEM declarar mapeamento explícito de tabelas (`usuarios`, `categorias`, `objetos`), chaves primárias `GenerationType.IDENTITY` e enumerações persistidas como texto (`@Enumerated(EnumType.STRING)`).
- Scripts SQL de inicialização ou seed (ex.: `data.sql` ou migrações SQL dedicadas) DEVEM utilizar exclusivamente dialeto compatível com **PostgreSQL** e garantir idempotência (por exemplo, `INSERT ... ON CONFLICT DO NOTHING`), sendo PROIBIDO usar sintaxe proprietária de outros SGBDs (como `INSERT IGNORE` do MySQL).
- Credenciais, host e nome do banco DEVEM ser externalizados via variáveis de ambiente (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` ou equivalentes), sendo PROIBIDO versionar senhas reais em texto claro.

**Justificativa**: Padronizar PostgreSQL como SGBD único elimina divergências de dialeto SQL entre ambiente local, testes e produção em contêineres.

### IV. Segurança Stateless com Spring Security, JWT e Controle de Papéis (RBAC)

A autenticação e a autorização DEVEM operar exclusivamente com **Spring Security** em modo stateless (`SessionCreationPolicy.STATELESS`), com CSRF desabilitado para a API REST:

- **JWT** (`security.jwt`): `JwtService` DEVE assinar e validar tokens via `NimbusJwtEncoder` e `NimbusJwtDecoder` com algoritmo `HMAC-SHA256` (`HS256`), emissor `"achados-e-perdidos"`, expiração configurada (`3600` segundos), claim `roles` e segredo Base64 fornecido por `${JWT_SECRET}`.
- **Filtro de Autenticação**: `JwtAuthenticationFilter` (`OncePerRequestFilter`) DEVE extrair o token do cabeçalho `Authorization: Bearer <token>`, carregar `UserDetails` via `UsuarioDetailsService` e popular o `SecurityContextHolder` antes de `UsernamePasswordAuthenticationFilter`. Tokens inválidos, expirados ou de usuários inexistentes DEVEM limpar o contexto e retornar `401 Unauthorized`.
- **Senhas**: senhas DEVEM ser armazenadas exclusivamente como hash BCrypt (`PasswordConfig` / `BCryptPasswordEncoder`) e autenticadas via `DaoAuthenticationProvider`.
- **Autorização por Papéis (RBAC)** (`SecurityConfig`, `@EnableMethodSecurity`):
  - **Público (`permitAll`)**: `POST /auth/login`, `/swagger-ui.html`, `/swagger-ui/**`, `/v3/api-docs/**`.
  - **Papéis `ADMIN` ou `USUARIO`**: `GET /objetos/disponiveis`, `GET /objetos/buscar`, `GET /categorias`, `GET /categorias/**`.
  - **Papel exclusivo `ADMIN`**: gestão completa de objetos sob `/objetos` e `/objetos/**` (`GET /objetos`, `GET /objetos/{id}`, `POST /objetos`, `PUT /objetos/{id}`, `DELETE /objetos/{id}`).
  - Toda rota não listada DEVE exigir autenticação (`anyRequest().authenticated()`), respondendo `401` para não autenticados e `403` para acesso negado.
- **CORS**: `SecurityConfig` DEVE declarar configuração explícita de CORS permitindo a origem configurada do `frontend/`, métodos HTTP necessários e o cabeçalho `Authorization`.

**Justificativa**: Segurança stateless com RBAC centralizado e CORS explícito protege todos os recursos da API enquanto viabiliza integração segura com a SPA em React.

### V. Desacoplamento por Eventos de Domínio (Padrão Observer)

Reações secundárias a transições críticas de estado de domínio DEVEM implementar o padrão **Observer** por meio de eventos de aplicação do Spring (`ApplicationEventPublisher` e ouvintes no pacote `observer`):

- Ao atualizar um `Objeto`, `ObjetoService` DEVE publicar `ObjetoDevolvidoEvent` (payload imutável com `id` e `nome`) exclusivamente quando ocorrer a transição `Situacao.DISPONIVEL` → `Situacao.DEVOLVIDO`.
- Ouvintes de eventos como `ObjetoObserver` DEVEM ser anotados com `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)`, garantindo execução somente após a confirmação da transação no PostgreSQL.
- Novas reações à devolução (notificações, auditoria, logs estruturados ou integrações) DEVEM ser introduzidas como novos ouvintes desacoplados sem acoplar efeitos colaterais em `ObjetoService`.

**Justificativa**: O disparo pós-commit impede notificações inconsistentes em caso de rollback e mantém a lógica de negócio aberta à extensão.

### VI. Filtros Dinâmicos Combináveis, Paginação e OpenAPI/Swagger com Bearer Auth

Consultas de coleção DEVEM suportar paginação e composição dinâmica de filtros, e toda a API DEVE ser documentada e testável via Swagger/OpenAPI autenticado:

- **Paginação**: endpoints de listagem (`GET /objetos`, `GET /objetos/disponiveis` e equivalentes) DEVEM aceitar `Pageable` e retornar `Page<ObjetoResponseDTO>`.
- **Filtros Dinâmicos Combináveis**: `GET /objetos` (e futuras buscas avançadas) DEVE combinar simultaneamente qualquer subconjunto de parâmetros opcionais informados (como `nome`, `situacao`, `dataEncontrado`, `categoriaId` ou `localEncontrado`) por meio de **Spring Data JPA `Specification`** (`JpaSpecificationExecutor`) ou Criteria API. É PROIBIDO limitar filtros opcionais a ramos `if` mutuamente exclusivos que descartem critérios adicionais.
- **Swagger/OpenAPI com Autenticação Bearer**: o backend DEVE expor documentação OpenAPI 3 via `springdoc-openapi-starter-webmvc-ui` (`/swagger-ui.html`, `/v3/api-docs/**`), com anotações `@Tag`, `@Operation` e `@SecurityRequirements` (em rotas públicas), e DEVE declarar configuração global (`OpenApiConfig`) com `@SecurityScheme` do tipo HTTP `bearer` (`bearerFormat = "JWT"`), habilitando o botão **Authorize** no Swagger UI para testes diretos de rotas protegidas.

**Justificativa**: Filtros combináveis entregam busca real para operação diária, enquanto OpenAPI com Bearer Auth torna a documentação viva e executável para desenvolvimento e QA.

### VII. Frontend Web Desacoplado em React, Vite e TypeScript (`frontend/`)

A interface web do sistema DEVE residir em `frontend/` e ser construída com **React**, **Vite** e **TypeScript**:

- O projeto `frontend/` DEVE utilizar TypeScript com tipagem estrita para modelos, DTOs de requisição/resposta e estados de autenticação, mantendo alinhamento direto com o contrato OpenAPI do `backend/`.
- Toda comunicação com o backend DEVE ocorrer exclusivamente via API REST JSON, enviando `Authorization: Bearer <token>` em requisições autenticadas e tratando respostas `401` e `403` de forma previsível na interface (ex.: redirecionamento para login ou feedback de permissão).
- A interface DEVE respeitar os papéis do usuário (`ADMIN` e `USUARIO`) na exibição de rotas e ações administrativas (cadastro, edição, devolução e remoção de objetos), sem jamais substituir a validação de autorização no backend.
- A URL base da API DEVE ser configurável via variável de ambiente Vite (`VITE_API_URL`) ou proxy reverso no contêiner, sendo PROIBIDO fixar endereços absolutos de máquina local no código-fonte.

**Justificativa**: Separar a SPA em React/Vite/TypeScript garante produtividade de interface, segurança de tipos em tempo de compilação e independência de ciclo de build em relação ao Spring Boot.

### VIII. Monorepositório e Orquestração Completa via Docker Compose

O repositório DEVE seguir a estrutura de **monorepositório** com `backend/`, `frontend/` e `docker-compose.yml` na raiz, garantindo execução reproduzível de ponta a ponta:

- `docker-compose.yml` na raiz DEVE orquestrar exatamente os **3 contêineres** da solução em rede compartilhada:
  1. **`postgres`**: instância PostgreSQL com volume persistente de dados, `healthcheck` ativo (`pg_isready`) e credenciais/banco configurados por variáveis de ambiente.
  2. **`backend`**: imagem construída via `backend/Dockerfile`, dependente da saúde de `postgres` (`depends_on` com `condition: service_healthy`), configurada para conectar-se ao serviço `postgres` pela rede Docker e com segredos injetados por ambiente (`JWT_SECRET`, credenciais do banco).
  3. **`frontend`**: imagem construída via `frontend/Dockerfile` (build multi-stage Vite/TypeScript servido por servidor web como Nginx), dependente de `backend` e configurada para consumir a API do backend.
- A execução de `docker compose up --build` na raiz do monorepositório DEVE subir os 3 serviços operacionais sem etapas manuais de criação de schema ou carga inicial de dados.

**Justificativa**: A orquestração unificada em 3 contêineres elimina problemas de "funciona na minha máquina" e padroniza o ambiente de desenvolvimento, demonstração e avaliação.

## Arquitetura de Monorepositório e Stack Obrigatória

### Stack Técnica Obrigatória

- **Backend (`backend/`)**: Java 17+, Spring Boot, Spring Web MVC, Spring Data JPA, Spring Security + OAuth2 Resource Server (Nimbus JWT `HS256`), Jakarta Bean Validation, `springdoc-openapi-starter-webmvc-ui` (OpenAPI 3 + Bearer Auth), driver `org.postgresql:postgresql`, Maven Wrapper (`mvnw` / `mvnw.cmd`).
- **Banco de Dados (`postgres`)**: PostgreSQL (porta interna `5432`, persistência em volume Docker, inicialização idempotente).
- **Frontend (`frontend/`)**: React, Vite, TypeScript (`strict`), consumo REST com Bearer JWT.
- **Orquestração (raiz)**: `docker-compose.yml` com serviços `postgres`, `backend` e `frontend`, além de `.env.example` documentando variáveis obrigatórias sem segredos reais.

```text
achadoseperdidos/                          # Raiz do monorepositório
├── docker-compose.yml                     # Orquestração dos 3 contêineres: postgres, backend, frontend
├── .env.example                           # Modelo de variáveis de ambiente (sem segredos reais)
├── .specify/                              # Governança, templates e scripts SpecKit
├── backend/                               # API RESTful Spring Boot (Maven)
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/universidade/achadoseperdidos/
│       │   │   ├── AchadoseperdidosApplication.java
│       │   │   ├── config/                # OpenApiConfig (Bearer Auth), configurações auxiliares
│       │   │   ├── controller/            # AuthController, CategoriaController, ObjetoController
│       │   │   ├── dto/                   # Login*DTO, CategoriaDTO, Objeto*DTO
│       │   │   ├── model/                 # Usuario, Categoria, Objeto + enums/ (Perfil, Situacao)
│       │   │   ├── observer/              # ObjetoDevolvidoEvent, ObjetoObserver
│       │   │   ├── repository/            # *Repository + Specifications para filtros combináveis
│       │   │   ├── security/              # SecurityConfig (RBAC + CORS), PasswordConfig, jwt/
│       │   │   └── service/               # AuthService, CategoriaService, ObjetoService + exception/
│       │   └── resources/
│       │       ├── application.properties # Configuração externalizada para PostgreSQL e JWT
│       │       └── data.sql               # Seed idempotente compatível com PostgreSQL
│       └── test/
│           └── java/com/universidade/achadoseperdidos/
└── frontend/                              # Aplicação Web React + Vite + TypeScript
    ├── Dockerfile
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── components/
        ├── pages/
        ├── services/                      # Cliente HTTP REST + gerenciamento de Bearer JWT
        └── types/                         # Tipos TypeScript alinhados aos DTOs da API
```

### Estado de Transição do Repositório

Na data desta emenda (`2026-12-07`), o repositório ainda contém o backend legado em `achadoseperdidos/` configurado para MySQL, sem `frontend/`, sem `docker-compose.yml`, sem filtros combináveis via `Specification` e sem `OpenApiConfig` com Bearer Auth. Toda nova especificação (`/speckit-specify`) e plano (`/speckit-plan`) DEVE tomar esta constituição v2.0.0 como arquitetura-alvo obrigatória e planejar explicitamente o alinhamento incremental dos módulos até a conformidade plena.

## Fluxo de Desenvolvimento e Portões de Qualidade

- **Execução Integrada**: O fluxo principal de validação DEVE ser `docker compose up --build` na raiz, verificando saúde do contêiner `postgres`, inicialização da API `backend` com Swagger UI acessível e funcionamento da interface `frontend`.
- **Execução Local Isolada**:
  - `backend/`: `./mvnw spring-boot:run` (ou `.\mvnw.cmd spring-boot:run`) apontando para instância PostgreSQL com variáveis de ambiente definidas.
  - `frontend/`: `npm install` e `npm run dev` com `VITE_API_URL` apontando para o backend local.
- **Portão de Conformidade Constitucional**: Todo plano técnico gerado com `/speckit-plan` DEVE validar a seção *Constitution Check* contra os Princípios I a VIII antes de iniciar pesquisa ou implementação.
- **Portão de Qualidade e Testes**:
  - **Backend**: alterações em regras de negócio, filtros dinâmicos combináveis, segurança JWT/RBAC, CORS, persistência PostgreSQL ou eventos Observer DEVEM ser acompanhadas de testes automatizados (unitários e/ou integração com os starters de teste Spring Boot).
  - **Frontend**: o build de produção (`npm run build`) e a checagem de tipos TypeScript (`tsc --noEmit`) DEVEM passar sem erros antes da entrega.
  - **Segurança e Segredos**: nenhuma senha real ou chave `JWT_SECRET` de produção DEVE ser versionada no repositório; usar exclusivamente variáveis de ambiente e `.env.example`.

## Governance

Esta constituição é a fonte autoritativa de governança arquitetural do projeto **Achados e Perdidos** e prevalece sobre convenções informais ou configurações legadas do repositório:

- **Procedimento de Emenda**: Alterações nesta constituição DEVEM ser propostas formalmente via `/speckit-constitution`, com justificativa técnica, atualização de versão semântica e atualização da data `Last Amended`.
- **Política de Versionamento Semântico**:
  - **MAJOR**: Remoção ou redefinição incompatível de princípios fundamentais (ex.: mudança de SGBD, estrutura de repositório, modelo de segurança ou arquitetura em camadas).
  - **MINOR**: Adição de novo princípio, nova capacidade arquitetural compatível ou expansão material de diretrizes existentes.
  - **PATCH**: Clarificações textuais, correções de redação ou refinamentos sem alteração de requisitos normativos.
- **Revisão de Conformidade**: Todas as especificações, planos, tarefas e revisões de código DEVEM verificar aderência aos Princípios I a VIII. Qualquer exceção temporária DEVE ser registrada e justificada na tabela *Complexity Tracking* do plano correspondente.

**Version**: 2.0.0 | **Ratified**: 2026-12-07 | **Last Amended**: 2026-12-07
