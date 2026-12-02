import { randomBytes, createHash } from "crypto";
import bcrypt from "bcrypt";
import { prisma } from "../config/database";
import { ApiError, emailValido, senhaValida } from "./auth.service";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export async function solicitarReset(emailInput:unknown){
 const email=emailValido(emailInput);
 const webhook=process.env.RESET_MAIL_WEBHOOK;
 const key=process.env.RESET_MAIL_KEY;
 const frontend=process.env.RESET_FRONTEND_URL;
 if(!webhook || !key || !frontend) throw new ApiError(503,"Recuperação temporariamente indisponível");
 const u=await prisma.usuario.findUnique({where:{email}});
 if(!u || u.bloqueado)return;
 const token=randomBytes(32).toString("hex");
 const row=await prisma.tokenRedefinicao.create({data:{usuarioId:u.id,tokenHash:hash(token),expiraEm:new Date(Date.now()+30*60*1000)}});
 const url=new URL(frontend);url.searchParams.set("token",token);
 try{
 const response=await fetch(webhook,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({to:u.email,resetUrl:url.toString()}),signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw new Error("Falha de entrega");
 }catch{await prisma.tokenRedefinicao.delete({where:{id:row.id}});console.error("Falha no serviço de email");}
}
export async function redefinirSenha(token:unknown,senhaInput:unknown){
 if(typeof token!=="string" || !/^[a-f0-9]{64}$/.test(token))throw new ApiError(400,"Token inválido");
 const senhaHash=await bcrypt.hash(senhaValida(senhaInput),12);
 await prisma.$transaction(async tx=>{
 const row=await tx.tokenRedefinicao.findUnique({where:{tokenHash:hash(token)}});
 if(!row)throw new ApiError(400,"Token inválido ou expirado");
 const u=await tx.usuario.updateMany({where:{id:row.usuarioId,bloqueado:false},data:{tokenVersao:{increment:1},senhaHash}});
 if(u.count!==1)throw new ApiError(400,"Token inválido");
 const claimed=await tx.tokenRedefinicao.updateMany({where:{id:row.id,usadoEm:null,expiraEm:{gt:new Date()}},data:{usadoEm:new Date()}});
 if(claimed.count!==1)throw new ApiError(400,"Token inválido ou expirado");
 await tx.tokenRedefinicao.updateMany({where:{usuarioId:row.usuarioId,usadoEm:null},data:{usadoEm:new Date()}});
 });
}
