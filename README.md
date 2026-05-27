# Tutor Fiscal — Módulo de Compras

Mini-sistema full-stack de gestão de **solicitações de compra**, com autenticação,
dashboard analítico e fluxo decisório (aprovar / rejeitar). Construído do zero,
sem frameworks de backend e sem bibliotecas de estado global.

| Camada | Tecnologia |
| --- | --- |
| Frontend | React 18 + TypeScript + Vite |
| Estilização | Tailwind CSS + shadcn/ui (paleta corporativa Tutor Fiscal) |
| Roteamento | React Router DOM v7 |
| Formulários | React Hook Form + Zod |
| Backend | PHP 8.x — MVC nativo (sem Laravel/Symfony) |
| Banco | MySQL 8.0+ (PDO + prepared statements) |
| Comunicação | `fetch` nativo · POST `FormData` → respostas JSON padronizadas |

---

## 1. Pré-requisitos

- **PHP 8.1+** com a extensão **`pdo_mysql`** habilitada
  (no `php.ini`, garanta a linha `extension=pdo_mysql` sem o `;`).
- **MySQL 8.0+** (ou Docker — ver abaixo).
- **Node.js 18+** e **npm**.

---

## 2. Banco de Dados

O script completo (schema + seed) está em [`migrations/001_schema.sql`](migrations/001_schema.sql).
Ele cria o banco `tutor_fiscal`, as três tabelas com chaves estrangeiras e
insere um usuário e solicitações de exemplo.

**Opção A — MySQL local:**

```bash
mysql -u root -p < migrations/001_schema.sql
```

**Opção B — Docker (sem instalar MySQL):**

```bash
docker run -d --name tf-mysql -e MYSQL_ROOT_PASSWORD=root123 -p 3307:3306 mysql:8.0
# aguarde ~30s e carregue o schema:
docker exec -i tf-mysql mysql -uroot -proot123 < migrations/001_schema.sql
```

> Para remover depois: `docker rm -f tf-mysql`.

### Credenciais do usuário seed

| E-mail | Senha |
| --- | --- |
| `maria@tutorfiscal.com.br` | `senha123` |

---

## 3. Backend (API PHP)

```bash
cd backend
cp .env.example .env          # ajuste DB_HOST/DB_PORT/DB_USER/DB_PASS conforme seu ambiente
php -S localhost:8000 -t public
```

A API ficará disponível em `http://localhost:8000`. As variáveis sensíveis ficam
em `backend/.env` (fora do versionamento — ver [`.env.example`](backend/.env.example)).

> Usando o Docker da Opção B, defina no `.env`: `DB_PORT=3307` e `DB_PASS=root123`.

### Endpoints (todos `POST`, respostas JSON)

| Rota | Auth | Descrição |
| --- | :---: | --- |
| `/auth/login` | — | Valida credenciais e inicia a sessão. |
| `/auth/logout` | — | Encerra a sessão ativa. |
| `/auth/me` | — | Dados do usuário autenticado (ou 401). |
| `/solicitacao/resumo` | ✅ | Somatório por status (KPIs do dashboard). |
| `/solicitacao/listar` | ✅ | Listagem paginada (`pagina`, `busca`, `status`). |
| `/solicitacao/obter` | ✅ | Solicitação completa por `id`, com itens. |
| `/solicitacao/criar` | ✅ | Criação atômica (solicitação + itens). |
| `/solicitacao/decidir` | ✅ | `aprovar`/`rejeitar` (só se status = `pendente`). |

**Envelope padronizado:**
`{ "ok": true, "dados": ... }` · `{ "ok": false, "erro": "...", "campos"?: {...} }`

---

## 4. Frontend (React)

```bash
cd frontend
cp .env.example .env          # VITE_API_URL=/api (usa o proxy do Vite)
npm install
npm run dev
```

Acesse `http://localhost:5173`. O Vite faz proxy de `/api/*` para o backend em
`localhost:8000` (ver [`vite.config.ts`](frontend/vite.config.ts)), mantendo o
cookie de sessão como *same-origin*.

Build de produção: `npm run build` (executa `tsc` + bundle Vite).

---

## 5. Autenticação

A persistência de sessão usa a **sessão nativa do PHP** com um cookie
`httpOnly` (`SameSite`/`Secure` em produção). Escolhi essa abordagem por ser a
mais simples e segura para um SPA que conversa com um backend em origem
controlada: o cookie carrega apenas o identificador de sessão — **nunca**
dados sensíveis ou credenciais —, e o estado de verdade vive no servidor. No
login, o ID de sessão é regenerado (`session_regenerate_id`) para mitigar
*session fixation*. A validação no PHP é feita em **dupla camada**: tudo o que o
Zod valida no cliente é revalidado no servidor (tipos, obrigatoriedade,
tamanhos, enums e regras de itens) antes de qualquer escrita; senhas usam
`password_hash`/`password_verify` (bcrypt) e falhas retornam mensagem genérica
("E-mail ou senha inválidos") para não revelar quais e-mails existem. No
**React Router v7**, a proteção é declarativa: um componente `ProtectedRoute`
consulta `/auth/me` ao montar e redireciona não autenticados para `/login`,
enquanto um `PublicOnlyRoute` blinda a tela de login de usuários já logados
(redirecionando ao dashboard). Toda rota funcional do backend ainda revalida a
sessão no servidor — o guard do front é conveniência de UX, não a barreira de
segurança. **Para produção em larga escala**, eu evoluiria para: armazenamento
de sessões fora do disco do app (Redis) para permitir escala horizontal *stateless*,
HTTPS obrigatório com cookies `Secure`+`SameSite=Strict`, rotação/expiração de
sessão e *rate limiting* no login (proteção contra força bruta), além de
*headers* de segurança (HSTS, CSP) e auditoria de logins.

---

## 6. Decisões técnicas e trade-offs

- **Sem Composer no backend.** Implementei um autoloader PSR-4 nativo
  ([`backend/public/index.php`](backend/public/index.php)), carregador de `.env`
  próprio e roteador minimalista, mantendo o espírito "MVC nativo, sem
  frameworks". Camadas isoladas: `Core/` (infra), `Models/` (PDO/SQL),
  `Controllers/` (regras), `public/` (front controller).
- **PDO + prepared statements** em 100% das queries, com `ATTR_EMULATE_PREPARES = false`,
  prevenindo SQL injection.
- **Transação ACID na criação.** A solicitação e seus itens são inseridos em
  `beginTransaction`/`commit`, com `rollBack` em qualquer falha — persistência
  tudo-ou-nada.
- **Estado global sem Redux/Zustand.** O único estado verdadeiramente global é o
  usuário logado, resolvido com a **Context API** (`AuthContext`). Estado de
  telas (filtros, paginação, dados) é local a cada página.
- **Comunicação só com `fetch`.** Um cliente central ([`lib/api.ts`](frontend/src/lib/api.ts))
  encapsula POST + `FormData` + envelope `{ok,...}` + `credentials: "include"`,
  e expõe `ApiError` (com erros por campo) para o tratamento na UI.
- **Tipagem estrita.** `tsconfig` com `strict` + `noUnusedLocals`; contratos da
  API em [`types/`](frontend/src/types/index.ts), **sem uso de `any`**.
- **Busca com debounce** (400 ms) para evitar requisições repetidas; filtros de
  status e paginação remota; *skeletons* e estados de erro em todas as telas.

### Bibliotecas adicionadas (justificativa)

Todas pertencem ao ecossistema **exigido** pelo desafio (shadcn/ui, RHF+Zod,
sonner, lucide) — nenhuma substitui a stack:

- `@radix-ui/*` — primitivos *headless* sobre os quais o shadcn/ui é construído
  (Dialog, AlertDialog, Select, Label).
- `class-variance-authority`, `clsx`, `tailwind-merge`, `tailwindcss-animate` —
  utilitários padrão dos componentes shadcn/ui.
- `@hookform/resolvers` — ponte oficial entre React Hook Form e Zod.
- `sonner`, `lucide-react` — toasts e ícones explicitamente pedidos no enunciado.

### Bônus — Insights Financeiros (adição fora do escopo)

Como o Tutor Fiscal é um SaaS de gestão fiscal de **alta performance**, um painel
de compras que apenas conta solicitações entrega pouco ao gestor: o que move a
decisão é o **volume financeiro em jogo**. Por isso estendi a rota
`/solicitacao/resumo` para, na **mesma requisição**, devolver — além das contagens
por status — o **valor total aprovado**, o **valor total pendente**, o **valor
total estimado** e o **volume de insumos** solicitados, renderizados em uma segunda
malha de cards no Dashboard (com formatação BRL e ícones do `lucide-react`). A
escolha técnica foi resolver tudo em **uma única consulta SQL agregada**
(`SUM` + `CASE WHEN` sobre um `LEFT JOIN` com `solicitacao_item`, e `COUNT(DISTINCT)`
para que a multiplicação de linhas do JOIN não infle as contagens), evitando
*round-trips* extras ao banco e *over-fetching* no front — mantendo o custo de uma
única ida ao MySQL. Essa agregação transforma o Dashboard de um placar operacional
em uma ferramenta de **tomada de decisão financeira** (priorização de orçamento e
visão de exposição pendente), o que justifica o tempo extra de desenvolvimento e a
maior complexidade da query. A adição é **retrocompatível**: os quatro cards
obrigatórios continuam intactos e as novas métricas vivem em um sub-objeto
`financeiro` no envelope `{ "ok": true, "dados": { ... } }`.

### Bônus — Visualização alternativa Lista / Kanban

O Dashboard mantém a **visualização homologada do spec** (4 KPIs + tabela das
5 últimas solicitações) como padrão. Um toggle no topo permite alternar para
um **Kanban** com 3 colunas (Pendente / Aprovadas / Rejeitadas), úteis para
quando o foco do gestor é o **fluxo de aprovação** em vez do histórico recente.
A troca de visualização dispara apenas as chamadas necessárias para o modo
selecionado (lista: `resumo` + `recentes`; kanban: `resumo` + 3 paginações por
status), evitando over-fetching. Cards do Kanban mostram apenas dados reais
da solicitação (id, setor, prioridade, itens e data de criação) — sem
simulação de log de auditoria.

---

## 7. Estrutura do projeto

```
.
├── migrations/001_schema.sql      # schema MySQL + seed
├── backend/
│   ├── .env.example
│   ├── public/index.php           # front controller (autoload, CORS, rotas)
│   └── src/
│       ├── Core/                  # Env, Database (PDO), Request, Response, Session, Router, Validator
│       ├── Models/                # Usuario, Solicitacao
│       └── Controllers/           # AuthController, SolicitacaoController
└── frontend/
    └── src/
        ├── components/            # ui/ (shadcn), dashboard/, solicitacao/, routing/, Header, Logo...
        ├── context/AuthContext.tsx
        ├── pages/                 # Login, Dashboard, Solicitacoes
        ├── schemas/               # validação Zod
        ├── lib/                   # api (fetch), solicitacoes, utils
        ├── hooks/useDebounce.ts
        └── types/                 # contratos da API
```
