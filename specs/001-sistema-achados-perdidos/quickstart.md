# Quickstart & Validation Guide: Sistema de Achados e Perdidos Universitário

**Feature**: `001-sistema-achados-perdidos` | **Contracts**: [openapi.yaml](contracts/openapi.yaml) | **Data Model**: [data-model.md](data-model.md)

Este guia descreve os cenários executáveis para validar o sistema completo após a implementação (monorepositório `backend/` + `frontend/` + `docker-compose.yml`).

---

## 1. Pré-requisitos

- **Execução integrada (recomendada)**: Docker Desktop / Docker Engine com `docker compose` v2+.
- **Execução local isolada (opcional)**:
  - Java 17+ (para `backend/` via Maven Wrapper `./mvnw` ou `.\mvnw.cmd`)
  - Node.js 20+ e npm (para `frontend/`)
  - PostgreSQL 16+ acessível na porta `5432`

---

## 2. Configuração de Ambiente

Na raiz do monorepositório, crie `.env` a partir de `.env.example` definindo:

- `POSTGRES_DB=achadoseperdidos`
- `POSTGRES_USER=postgres`
- `POSTGRES_PASSWORD=<senha-local-segura>`
- `JWT_SECRET=<chave-base64-minimo-32-bytes>`
- `CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173`
- `VITE_API_URL=/api` (em Docker com proxy Nginx) ou `http://localhost:8080` (em dev local)

---

## 3. Subida Completa com Docker Compose (3 Contêineres)

Execute a partir da raiz do monorepositório:

```bash
docker compose up --build -d
docker compose ps
```

**Resultados esperados**:
1. Serviço `postgres` atinge status `healthy` (`pg_isready`) com volume persistente `postgres_data`.
2. Serviço `backend` inicia somente após `postgres` saudável, cria/atualiza o schema JPA e executa `data.sql` sem erros (incluindo ajuste de sequências `IDENTITY`).
3. Serviço `frontend` (Nginx) serve a aplicação React em `http://localhost:3000` e faz proxy de `/api/*` para `backend:8080`.
4. Swagger UI acessível em `http://localhost:8080/swagger-ui.html`.

---

## 4. Cenários de Validação Ponta a Ponta

### Cenário A — Swagger/OpenAPI com Autenticação Bearer
1. Abra `http://localhost:8080/swagger-ui.html`.
2. Execute `POST /auth/login` com a conta `ADMIN` seed (`admin@universidade.com`).
3. Copie o `token` retornado, clique em **Authorize** (`bearerAuth`) e cole o token.
4. Execute `GET /objetos` diretamente pelo Swagger UI.
- **Esperado**: resposta `200 OK` com página contendo os 4 objetos iniciais (`Celular`, `Carteira`, `Chave`, `Mochila`).

### Cenário B — Filtros Dinâmicos Combináveis (`GET /objetos`)
Com token `ADMIN`:
1. Chame `GET /objetos?situacao=DISPONIVEL&categoriaId=3`.
   - **Esperado**: retorna apenas `Carteira` (exclui `Chave`, que é da categoria `3` mas está `DEVOLVIDO`).
2. Chame `GET /objetos?nome=cel&situacao=DISPONIVEL&dataEncontrado=2026-12-01&localEncontrado=bib`.
   - **Esperado**: retorna apenas `Celular`, comprovando combinação simultânea de 4 filtros.
3. Chame `GET /objetos?nome=cel&situacao=DEVOLVIDO`.
   - **Esperado**: `200 OK` com `content: []` e `totalElements: 0`.

### Cenário C — Cadastro de Usuário, RBAC e Fluxo `USUARIO` na Interface Web
1. Acesse `http://localhost:3000/cadastro` e crie uma nova conta (`novoaluno@universidade.com`).
   - **Esperado**: `POST /auth/register` retorna `201 Created` com papel `USUARIO`, autentica automaticamente e abre `/objetos`.
2. Verifique na tela `/objetos`:
   - Apenas objetos `DISPONIVEL` aparecem;
   - Controles administrativos (Novo Objeto, Editar, Devolver, Excluir) ficam ocultos;
   - Acesso manual a `/objetos/novo` é bloqueado/redirecionado pelo controle de papel;
   - Chamada direta a `POST /objetos` ou `GET /objetos` com esse token retorna `403 Forbidden`.

### Cenário D — Ciclo de Vida Completo `ADMIN` + Evento Observer Pós-Commit
1. Faça logout e entre em `http://localhost:3000/login` como `admin@universidade.com`.
2. Cadastre um novo objeto em `/objetos/novo` (ex.: `"Carregador USB-C"`, categoria `Eletronicos`, situação `DISPONIVEL`).
   - **Esperado**: `201 Created` sem colisão de ID com o seed (`id >= 5`), objeto aparece imediatamente na listagem.
3. Edite o objeto em `/objetos/:id/editar` mantendo `DISPONIVEL`.
   - **Esperado**: `200 OK`, nenhum evento de devolução nos logs (`docker compose logs backend`).
4. Use a ação **Marcar como Devolvido** (alteração de status `DISPONIVEL → DEVOLVIDO`).
   - **Esperado**: `200 OK`, situação atualizada na tela e registro de `ObjetoObserver` (`Objeto devolvido: ...`) emitido nos logs do `backend` após commit.
5. Remova o objeto de teste com confirmação.
   - **Esperado**: `204 No Content` e item removido da tabela.

### Cenário E — Persistência em Volume e Idempotência no Reinício
```bash
docker compose down
docker compose up -d
```
- **Esperado**: dados gravados no PostgreSQL permanecem intactos, `data.sql` não gera erro de chave duplicada e não duplica usuários/categorias/objetos.

---

## 5. Verificação de Builds e Testes Automatizados

- **Backend**:
  ```bash
  cd backend
  ./mvnw test
  ```
  *(Windows PowerShell: `.\mvnw.cmd test`)* — valida testes de contexto, autenticação, RBAC, filtros combináveis (`Specification`), validações de DTO e evento Observer.
- **Frontend**:
  ```bash
  cd frontend
  npm ci
  npx tsc --noEmit
  npm run build
  ```
  — valida checagem estrita de tipos TypeScript e geração do bundle de produção Vite.
