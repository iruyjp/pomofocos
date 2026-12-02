import { ErrorRequestHandler } from "express";
import { ApiError } from "../services/auth.service";
export const errorHandler:ErrorRequestHandler=(err,_req,res,next)=>{
 if(res.headersSent){next(err);return;}
 if(err instanceof ApiError){res.status(err.status).json({error:err.message});return;}
 if(err.status===400 || err.status===413){res.status(err.status).json({error:"Requisição inválida"});return;}
 console.error("Erro interno",err?.code??err?.name);
 res.status(500).json({error:"Erro interno do servidor"});
};
