# PomoFocos API

## Execução local

Requisitos: Node.js 20+, npm e PostgreSQL.

```bash
npm install
```

Copie `.env.example` para `.env` (PowerShell: `Copy-Item .env.example .env`). Configure DATABASE_URL com um banco PostgreSQL existente, JWT_SECRET com um segredo forte e CORS_ORIGIN com a origem do frontend.

```bash
npx prisma generate
npx prisma validate
npx prisma migrate dev
npm run build
npm run dev
```

GET http://localhost:3333/api/health retorna `{"status":"ok"}`. Esta rota verifica o servidor HTTP, não a conexão ao banco.

A rota legada `/sessoes/:id/concluir` e seu alias `/api/sessoes/:id/concluir` ainda são protótipos sem persistência ou autenticação. Não utilizar em produção.

`src/app.ts` configura Express; `src/server.ts` inicia o servidor; `src/config/database.ts` centraliza Prisma; `src/middlewares/error.middleware.ts` trata erros. A modelagem existente foi preservada.

Não versione o arquivo `.env`.
