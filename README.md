# Sistema de Achados e Perdidos Universitário

Aplicação web **full-stack** em monorepositório para registro, consulta e gestão de objetos encontrados em ambiente universitário.

A solução combina um backend RESTful em **Java 17 + Spring Boot 4 + PostgreSQL** (com segurança stateless JWT, controle de acesso por papéis, filtros dinâmicos combináveis com Spring Data JPA `Specification`, padrão **Observer** pós-commit e documentação **OpenAPI/Swagger** com autenticação Bearer), uma interface SPA em **React + Vite + TypeScript (`strict`)** servida por **Nginx**, e orquestração completa via **Docker Compose** com 3 contêineres.

---

## Estrutura do Monorepositório

```text
achadoseperdidos/
├── docker-compose.yml          # Orquestração dos 3 contêineres: postgres, backend, frontend
├── .env.example                # Modelo de variáveis de ambiente (sem segredos reais)
├── README.md                   # Documentação do projeto
├── backend/                    # API RESTful Spring Boot (Java 17 + Maven Wrapper)
│   ├── Dockerfile              # Multi-stage: Temurin 17 JDK -> JRE Alpine (não-root)
│   ├── pom.xml                 # Spring Web MVC, Data JPA, Security/JWT, PostgreSQL, OpenAPI
│   └── src/
│       ├── main/java/com/universidade/achadoseperdidos/
│       │   ├── config/         # OpenApiConfig (@SecurityScheme HTTP Bearer JWT)
│       │   ├── controller/     # AuthController, CategoriaController, ObjetoController
│       │   ├── dto/            # Contratos de entrada/saída com Jakarta Validation
│       │   ├── model/          # Entidades JPA (Usuario, Categoria, Objeto) e enums
│       │   ├── observer/       # ObjetoDevolvidoEvent e ObjetoObserver (AFTER_COMMIT)
│       │   ├── repository/     # Repositórios Spring Data JPA + ObjetoSpecification
│       │   ├── security/       # SecurityConfig (JWT Stateless + RBAC + CORS)
│       │   └── service/        # Regras de negócio, transações e GlobalExceptionHandler
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── data.sql        # Carga inicial idempotente para PostgreSQL (ON CONFLICT + setval)
│       └── test/               # Testes automatizados (Auth, RBAC, Specification, Observer)
├── frontend/                   # SPA React + Vite + TypeScript (strict: true)
│   ├── Dockerfile              # Multi-stage: Node 20 -> Nginx 1.27 Alpine
│   ├── nginx.conf              # Fallback SPA (try_files) + proxy reverso /api/ -> backend:8080
│   └── src/
│       ├── components/         # Navbar, ProtectedRoute, AdminRoute, ObjetoFilterBar, Pagination, DevolucaoModal
│       ├── contexts/           # AuthContext (sessão JWT, papéis e expiração)
│       ├── pages/              # LoginPage, RegisterPage, ObjetosListPage, ObjetoFormPage, AcessoNegadoPage
│       ├── services/           # Cliente Axios com interceptor Bearer/401 e serviços REST
│       └── types/              # Contratos TypeScript alinhados ao OpenAPI
└── specs/                      # Especificações, plano técnico, contratos OpenAPI e tarefas (SpecKit)
```

---

## Arquitetura e Destaques Técnicos

- **Backend em Camadas (`Controller` → `Service` → `Repository` → `Model`)**: aplicação explícita dos padrões **Repository**, **Service**, **DTO** e **Observer**.
- **PostgreSQL 16 + Seed Idempotente**: `data.sql` utiliza `INSERT ... ON CONFLICT (id) DO NOTHING` e sincronização de sequências `setval(pg_get_serial_sequence(...))`, preservando dados entre reinícios sem erros de chave duplicada.
- **Segurança Stateless JWT + RBAC + CORS**: autenticação via `HS256` (expiração de `3600s`), senhas em BCrypt, papéis `ADMIN` e `USUARIO` e política CORS explícita em `SecurityConfig`.
- **Filtros Dinâmicos Combináveis**: `GET /objetos` e `GET /objetos/disponiveis` utilizam `JpaSpecificationExecutor` (`ObjetoSpecification`) para combinar simultaneamente `nome`, `situacao`, `dataEncontrado`, `categoriaId` e `localEncontrado` com paginação (`Pageable`).
- **Padrão Observer (`AFTER_COMMIT`)**: a transição `DISPONIVEL → DEVOLVIDO` em `PUT /objetos/{id}` publica `ObjetoDevolvidoEvent`, processado pelo `ObjetoObserver` somente após confirmação da transação no banco.
- **Frontend SPA React + Vite + TypeScript**: rotas protegidas por autenticação e papel (`ProtectedRoute` e `AdminRoute`), telas de Login, Cadastro, Listagem com filtros combináveis e paginação, Cadastro/Edição de objeto e modal dedicado de confirmação de devolução (`DevolucaoModal`).

---

## Pré-requisitos

### Execução integrada (recomendada)
- **Docker** (Docker Engine / Docker Desktop)
- **Docker Compose v2+** (`docker compose version`)

### Execução local isolada (opcional)
- **Java 17+** (utiliza o Maven Wrapper `./mvnw` ou `.\mvnw.cmd`)
- **Node.js 20+** e **npm**
- **PostgreSQL 16+** acessível localmente

---

## Variáveis de Ambiente

Crie o arquivo `.env` na raiz do repositório a partir do modelo `.env.example`:

**Linux / macOS:**
```bash
cp .env.example .env
```

**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

| Variável | Descrição | Valor padrão (`.env.example`) |
|----------|-----------|-------------------------------|
| `POSTGRES_DB` | Nome do banco de dados PostgreSQL | `achadoseperdidos` |
| `POSTGRES_USER` | Usuário do PostgreSQL | `postgres` |
| `POSTGRES_PASSWORD` | Senha do PostgreSQL *(altere em produção)* | `troque-esta-senha-local` |
| `POSTGRES_PORT` | Porta exposta do PostgreSQL no host | `5432` |
| `BACKEND_PORT` | Porta exposta da API Spring Boot no host | `8080` |
| `JWT_SECRET` | Segredo `HS256` em Base64 (mín. 32 bytes / 256 bits) | chave de desenvolvimento Base64 |
| `CORS_ALLOWED_ORIGINS` | Origens permitidas para CORS separadas por vírgula | `http://localhost:3000,http://localhost:5173,http://localhost` |
| `FRONTEND_PORT` | Porta exposta do Nginx/Frontend no host | `3000` |
| `VITE_API_URL` | URL base da API usada pelo frontend (`/api` no proxy Nginx) | `/api` |

> **Dica de segurança:** para gerar uma nova chave `JWT_SECRET` em Base64 (256 bits), execute `openssl rand -base64 32`. Nunca versione o arquivo `.env` com credenciais reais.

---

## Como Executar

### 1. Subida Completa com Docker Compose (3 Contêineres)

Na raiz do monorepositório:

```bash
docker compose up --build -d
```

Verifique o status e os logs dos serviços:

```bash
docker compose ps
docker compose logs -f backend
```

Para parar os contêineres mantendo os dados persistidos no volume `postgres_data`:

```bash
docker compose down
```

Para subir novamente com os dados preservados:

```bash
docker compose up -d
```

> Para remover também o volume do banco e reiniciar o ambiente limpo do zero: `docker compose down -v`.

---

### 2. Execução Local Isolada (Desenvolvimento)

#### Backend (`backend/`)
Com uma instância PostgreSQL em execução e as variáveis de ambiente configuradas:

**Windows (PowerShell):**
```powershell
cd backend
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:5432/achadoseperdidos"
$env:SPRING_DATASOURCE_USERNAME="postgres"
$env:SPRING_DATASOURCE_PASSWORD="troque-esta-senha-local"
$env:JWT_SECRET="dGVzdGUtc2VjcmV0LWtleS1hY2hhZG9zLWUtcGVyZGlkb3MtMjAyNg=="
.\mvnw.cmd spring-boot:run
```

**Linux / macOS:**
```bash
cd backend
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/achadoseperdidos \
SPRING_DATASOURCE_USERNAME=postgres \
SPRING_DATASOURCE_PASSWORD=troque-esta-senha-local \
JWT_SECRET=dGVzdGUtc2VjcmV0LWtleS1hY2hhZG9zLWUtcGVyZGlkb3MtMjAyNg== \
./mvnw spring-boot:run
```

#### Frontend (`frontend/`)
Em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

O servidor Vite inicia em `http://localhost:5173` com proxy automático `/api` → `http://localhost:8080`.

---

## URLs de Acesso

| Serviço | URL | Descrição |
|---------|-----|-----------|
| **Frontend (Docker / Nginx)** | http://localhost:3000 | Aplicação web SPA React (Login, Cadastro, Listagem, Gestão) |
| **Frontend (Vite Dev)** | http://localhost:5173 | Servidor de desenvolvimento local com HMR |
| **Backend API** | http://localhost:8080 | Endpoints REST da API Spring Boot |
| **Swagger UI** | http://localhost:8080/swagger-ui.html | Documentação interativa OpenAPI 3 com Bearer Auth |
| **OpenAPI JSON** | http://localhost:8080/v3/api-docs | Especificação OpenAPI 3 em JSON |

---

## Autenticação no Swagger UI (Bearer JWT)

1. Acesse **http://localhost:8080/swagger-ui.html**.
2. Abra o endpoint `POST /auth/login` (ou `POST /auth/register`), informe `email` e `senha` e execute a requisição.
3. Copie o valor do campo `token` na resposta.
4. Clique no botão **Authorize** no topo da página, cole apenas o token JWT no esquema `bearerAuth` e confirme.
5. Todas as rotas protegidas (`GET /objetos`, `POST /objetos`, `PUT /objetos/{id}`, `DELETE /objetos/{id}`, `GET /categorias`, etc.) passarão a enviar automaticamente o cabeçalho `Authorization: Bearer <token>`.

---

## Contas Seed e Credenciais de Teste

A carga inicial (`backend/src/main/resources/data.sql`) popula automaticamente 2 usuários, 4 categorias (`Eletronicos`, `Documentos`, `Acessorios`, `Materiais escolares`) e 4 objetos iniciais (`Celular`, `Carteira`, `Chave`, `Mochila`):

| Papel (`Perfil`) | E-mail | Senha | Permissões |
|------------------|--------|-------|------------|
| `ADMIN` | `admin@universidade.com` | *(hash BCrypt seed em `backend/src/main/resources/data.sql`)* | Acesso completo: listar todos os objetos com filtros dinâmicos combináveis, cadastrar, editar, marcar como devolvido e excluir objetos |
| `USUARIO` | `usuario@universidade.com` | *(hash BCrypt seed em `backend/src/main/resources/data.sql`)* | Consultar objetos `DISPONIVEL` com filtros e paginação, buscar por nome e consultar categorias (`403` em rotas administrativas) |

> Para testar rapidamente como `USUARIO` com uma senha escolhida por você, crie uma conta pela tela **Cadastro** (`http://localhost:3000/cadastro`) ou via `POST /auth/register`. Nos testes automatizados do backend (`AuthControllerTest` e `ObjetoControllerSecurityTest`), as contas de teste utilizam `senha123`.

---

## Principais Endpoints REST e RBAC

| Método | Rota | Acesso | Descrição |
|--------|------|--------|-----------|
| `POST` | `/auth/login` | Público | Autentica usuário e retorna token JWT (`expiresIn: 3600`, `email`, `role`) |
| `POST` | `/auth/register` | Público | Cria conta com perfil fixo `USUARIO` e retorna token JWT (`201 Created`) |
| `GET` | `/categorias` | `USUARIO`, `ADMIN` | Lista todas as categorias |
| `GET` | `/categorias/{id}` | `USUARIO`, `ADMIN` | Busca categoria por ID |
| `GET` | `/objetos/disponiveis` | `USUARIO`, `ADMIN` | Lista objetos `DISPONIVEL` com filtros opcionais (`nome`, `categoriaId`, `localEncontrado`, `dataEncontrado`) e paginação |
| `GET` | `/objetos/buscar?nome=...` | `USUARIO`, `ADMIN` | Pesquisa objetos pelo nome (parcial, case-insensitive) |
| `GET` | `/objetos` | Exclusivo `ADMIN` | Lista todos os objetos com filtros dinâmicos combináveis (`nome`, `situacao`, `dataEncontrado`, `categoriaId`, `localEncontrado`) e paginação |
| `GET` | `/objetos/{id}` | Exclusivo `ADMIN` | Consulta objeto por ID |
| `POST` | `/objetos` | Exclusivo `ADMIN` | Cadastra novo objeto encontrado (`201 Created`) |
| `PUT` | `/objetos/{id}` | Exclusivo `ADMIN` | Atualiza objeto e dispara `ObjetoDevolvidoEvent` (`AFTER_COMMIT`) em `DISPONIVEL → DEVOLVIDO` |
| `DELETE` | `/objetos/{id}` | Exclusivo `ADMIN` | Remove objeto cadastrado (`204 No Content`) |

---

## Testes Automatizados e Validação de Build

### Backend (JUnit 5 + Spring Boot Test + H2 em modo PostgreSQL)

**Windows (PowerShell):**
```powershell
cd backend
.\mvnw.cmd test
```

**Linux / macOS:**
```bash
cd backend
./mvnw test
```

Cobertura automatizada inclui:
- `AuthControllerTest`: login válido, `401` para credenciais inválidas, cadastro público com papel `USUARIO` e bloqueio de e-mail duplicado.
- `ObjetoControllerSecurityTest`: matriz RBAC (`401`, `403`, `200`/`201`/`204`) e preflight CORS.
- `ObjetoSpecificationTest`: combinações simultâneas de filtros dinâmicos e paginação.
- `ObjetoObserverIntegrationTest`: disparo pós-commit em `DISPONIVEL → DEVOLVIDO`, ausência de disparo duplicado e ausência de disparo em rollback.

### Frontend (TypeScript `strict` + Build de Produção Vite)

```bash
cd frontend
npm ci
npx tsc --noEmit
npm run build
```
