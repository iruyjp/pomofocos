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

Depois das migrações, rode `node prisma/seed.js` para criar missões, recompensas, personagens e conquistas. Sem isso a tela de personagens mostra "catálogo indisponível" e nenhuma conquista é liberada.

Em produção atrás de proxies (Vercel → Render), `TRUST_PROXY` define quantos saltos de proxy confiar para descobrir o IP real do usuário (padrão 2).

`src/app.ts` configura Express; `src/server.ts` inicia o servidor; `src/config/database.ts` centraliza Prisma; `src/middlewares/error.middleware.ts` trata erros. A modelagem existente foi preservada.

Não versione o arquivo `.env`.
