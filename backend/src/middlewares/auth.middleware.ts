import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database";
import { secret } from "../services/auth.service";
export const autenticar:RequestHandler=async(req,res,next)=>{
  const token=req.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if(!token){res.status(401).json({error:"Autenticação necessária"});return;}
  let payload:jwt.JwtPayload;
  try { const p=jwt.verify(token,secret(),{algorithms:["HS256"],issuer:"pomofocos",audience:"pomofocos-api"}); if(typeof p==="string" || p.tipo!=="usuario" || !p.sub) throw new Error(); payload=p; }
  catch {res.status(401).json({error:"Token inválido ou expirado"});return;}
  try {const u=await prisma.usuario.findUnique({where:{id:payload.sub},select:{id:true,bloqueado:true,tokenVersao:true}});if(!u || u.bloqueado || u.tokenVersao!==payload.versao){res.status(401).json({error:"Acesso inválido"});return;}res.locals.usuarioId=u.id;next();}catch(e){next(e);}
};
