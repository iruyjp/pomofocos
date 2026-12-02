import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { prisma } from "../config/database";
export const perfil = { id:true, nome:true, email:true, xp:true, nivel:true, streak:true, personagemId:true, criadoEm:true } as const;
export class ApiError extends Error { constructor(public status:number, message:string){super(message);} }
export function secret():string {
  const s=process.env.JWT_SECRET;
  if(!s || s.length<32 || /^(troque|substitua)/i.test(s)) throw new Error("Configure JWT_SECRET forte");
  return s;
}
export function emailValido(v:unknown):string {
  if(typeof v!=="string" || v.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())) throw new ApiError(400,"Email inválido");
  return v.trim().toLowerCase();
}
export function nomeValido(v:unknown):string {
  if(typeof v!=="string" || !v.trim() || v.trim().length>100) throw new ApiError(400,"Nome inválido");
  return v.trim();
}
export function senhaValida(v:unknown):string {
  if(typeof v!=="string" || v.length<8 || Buffer.byteLength(v)>72) throw new ApiError(400,"Senha deve ter pelo menos 8 caracteres e até 72 bytes");
  return v;
}
export async function cadastrar(body:Record<string,unknown>) {
  const nome=nomeValido(body.nome), email=emailValido(body.email), senha=senhaValida(body.senha);
  const senhaHash=await bcrypt.hash(senha,12);
  try { return await prisma.usuario.create({data:{nome,email,senhaHash,configuracao:{create:{}}},select:perfil}); }
  catch(e){if((e as {code?:string}).code==="P2002") throw new ApiError(409,"Email já cadastrado"); throw e;}
}
export async function entrar(body:Record<string,unknown>) {
  const email=emailValido(body.email), senha=senhaValida(body.senha);
  const u=await prisma.usuario.findUnique({where:{email}});
  if(!u || !(await bcrypt.compare(senha,u.senhaHash)) || u.bloqueado) throw new ApiError(401,"Credenciais inválidas");
  const token=jwt.sign({tipo:"usuario",versao:u.tokenVersao},secret(),{subject:u.id,algorithm:"HS256",expiresIn:"1h",issuer:"pomofocos",audience:"pomofocos-api"});
  return {token,usuario:await prisma.usuario.findUnique({where:{id:u.id},select:perfil})};
}
