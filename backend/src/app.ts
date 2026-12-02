import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes";
import sessaoRoutes from "./routes/sessao.routes";
import { errorHandler } from "./middlewares/error.middleware";

export const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));
app.get(["/health", "/api/health"], (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
// Legacy mock disabled until authenticated, persisted session implementation.
app.use((_req, res) => res.status(404).json({ error: "Rota não encontrada" }));
app.use(errorHandler);
