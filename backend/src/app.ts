import express from "express";
import cors from "cors";
import tasksRoutes from "./routes/tasks.routes";
import focusRoutes from "./routes/focus.routes";
import playerRoutes from "./routes/player.routes";
import adminRoutes from "./routes/admin.routes";
import authRoutes from "./routes/auth.routes";
import { errorHandler } from "./middlewares/error.middleware";

export const app = express();
app.disable("x-powered-by");
// A API recebe as chamadas por proxies (Vercel -> Render). Sem isto, req.ip é o IP
// do proxy e o limite de tentativas de login vira um limite único para todos os usuários.
const trustProxy = Number(process.env.TRUST_PROXY ?? 2);
app.set("trust proxy", Number.isInteger(trustProxy) && trustProxy >= 0 ? trustProxy : 2);
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));
app.get(["/health", "/api/health"], (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/tarefas",tasksRoutes);
app.use("/api/sessoes",focusRoutes);
app.use("/api/jogador",playerRoutes);
app.use("/api/admin",adminRoutes);
app.use((_req, res) => res.status(404).json({ error: "Rota não encontrada" }));
app.use(errorHandler);
