import { ErrorRequestHandler } from "express";

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) { next(err); return; }
  const status = err.status === 400 ? 400 : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 400 ? "Requisição inválida" : "Erro interno do servidor" });
};
