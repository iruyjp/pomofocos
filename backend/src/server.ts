import "dotenv/config";
import { app } from "./app";
import { prisma } from "./config/database";

import { secret } from "./services/auth.service";
secret();
const port = Number(process.env.PORT || 3333);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida");
const server = app.listen(port, () => console.log(`PomoFocos API rodando na porta ${port}`));
const shutdown = () => server.close(() => { void prisma.$disconnect().catch(console.error); });
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
