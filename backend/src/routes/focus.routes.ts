import {Router,RequestHandler} from "express";
import {Prisma} from "@prisma/client";
import {prisma} from "../config/database";
import {autenticar} from "../middlewares/auth.middleware";
import {ApiError} from "../services/auth.service";
import {calcularXP,calcularNivel} from "../services/xp.service";
const r=Router();r.use(autenticar);
const wrap=(f:RequestHandler):RequestHandler=>(q,s,n)=>{Promise.resolve(f(q,s,n)).catch(n);};
const active=["em_andamento","pausada"];
const day=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:process.env.APP_TIMEZONE||"America/Campo_Grande",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const dayKey=(d:Date)=>{const p=new Intl.DateTimeFormat("en-US",{timeZone:process.env.APP_TIMEZONE||"America/Campo_Grande",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(d);return p.find(x=>x.type==="year")!.value+"-"+p.find(x=>x.type==="month")!.value+"-"+p.find(x=>x.type==="day")!.value;};
async function locked<T>(uid:string,fn:(tx:Prisma.TransactionClient)=>Promise<T>){return prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM "Usuario" WHERE id = ${uid} FOR UPDATE`;return fn(tx);});}
r.get("/",wrap(async(q,s)=>{s.json(await prisma.sessaoFoco.findMany({where:{usuarioId:s.locals.usuarioId},include:{pausas:true},orderBy:{iniciadaEm:"desc"},take:100}));}));
r.post("/",wrap(async(q,s)=>{const uid=s.locals.usuarioId as string,b=q.body??{};if(![25,50,75,100].includes(b.duracaoMin))throw new ApiError(400,"Duração inválida");
const result=await locked(uid,async tx=>{
if(await tx.sessaoFoco.findFirst({where:{usuarioId:uid,estado:{in:active}}}))throw new ApiError(409,"Sessão ativa");
if(b.tarefaId&&!(await tx.tarefa.findFirst({where:{id:b.tarefaId,usuarioId:uid}})))throw new ApiError(404,"Tarefa não encontrada");
if(b.missaoId){const m=await tx.missao.findFirst({where:{id:b.missaoId,ativa:true}});if(!m||m.duracaoMin!==b.duracaoMin)throw new ApiError(400,"Missão inválida");if(m.codigo==="lich"){const rows=await tx.sessaoFoco.findMany({where:{usuarioId:uid,estado:"concluida",finalizadaEm:{gte:new Date(Date.now()-48*3600000)},missao:{codigo:{in:["slime","golem","dragao"]}}},include:{missao:true}});if(new Set(rows.filter(x=>x.finalizadaEm&&dayKey(x.finalizadaEm)===dayKey(new Date())).map(x=>x.missao?.codigo)).size!==3)throw new ApiError(403,"Lich bloqueado");}}
return tx.sessaoFoco.create({data:{usuarioId:uid,duracaoMin:b.duracaoMin,tarefaId:b.tarefaId||null,missaoId:b.missaoId||null}});});s.status(201).json(result);}));
async function get(tx:Prisma.TransactionClient,uid:string,id:string){const x=await tx.sessaoFoco.findFirst({where:{id,usuarioId:uid},include:{pausas:true,missao:{include:{recompensas:true}}}});if(!x)throw new ApiError(404,"Sessão não encontrada");return x;}
function elapsed(x:Awaited<ReturnType<typeof get>>,now:Date){return Math.min(x.duracaoMin*60,Math.max(0,Math.floor((now.getTime()-x.iniciadaEm.getTime()-x.pausas.reduce((a,p)=>a+Math.max(0,(p.finalizadaEm??now).getTime()-p.iniciadaEm.getTime()),0))/1000)));}
r.post("/:id/pausar",wrap(async(q,s)=>{const uid=s.locals.usuarioId;const min=q.body?.duracaoMin;if(!Number.isInteger(min)||min<5||min>15)throw new ApiError(400,"Pausa inválida");s.json(await locked(uid,async tx=>{const x=await get(tx,uid,q.params.id);if(x.estado!=="em_andamento")throw new ApiError(409,"Sessão não está em andamento");const now=new Date();await tx.pausa.create({data:{sessaoId:x.id,duracaoMin:min,iniciadaEm:now}});return tx.sessaoFoco.update({where:{id:x.id},data:{estado:"pausada",focoSegundos:elapsed(x,now)}});}));}));
r.post("/:id/retomar",wrap(async(q,s)=>{const uid=s.locals.usuarioId;s.json(await locked(uid,async tx=>{const x=await get(tx,uid,q.params.id);if(x.estado!=="pausada")throw new ApiError(409,"Sessão não pausada");await tx.pausa.updateMany({where:{sessaoId:x.id,finalizadaEm:null},data:{finalizadaEm:new Date()}});return tx.sessaoFoco.update({where:{id:x.id},data:{estado:"em_andamento"}});}));}));
for(const action of ["concluir","interromper"]){r.post("/:id/"+action,wrap(async(q,s)=>{const uid=s.locals.usuarioId;s.json(await locked(uid,async tx=>{const x=await get(tx,uid,q.params.id);if(!active.includes(x.estado))return x;const now=new Date(),seconds=elapsed(x,now),complete=action==="concluir";if(complete&&seconds<x.duracaoMin*60)throw new ApiError(409,"Tempo de foco insuficiente");const u=await tx.usuario.findUniqueOrThrow({where:{id:uid}});const today=dayKey(now), yesterday=new Date(today+"T00:00:00Z");yesterday.setUTCDate(yesterday.getUTCDate()-1);const previous=u.ultimoDiaFoco?.toISOString().slice(0,10);const streak=previous===today||previous===yesterday.toISOString().slice(0,10)?u.streak:0;const xp=calcularXP({duracaoPlanejadaMin:x.duracaoMin,duracaoCumpridaMin:seconds/60,estado:complete?"concluida":"interrompida",temMissaoVinculada:!!x.missaoId,diasDeStreak:streak});const total=u.xp+xp;
await tx.pausa.updateMany({where:{sessaoId:x.id,finalizadaEm:null},data:{finalizadaEm:now}});
await tx.usuario.update({where:{id:uid},data:{xp:total,nivel:calcularNivel(total),...(complete?{streak:previous===today?streak:streak+1,ultimoDiaFoco:new Date(today+"T00:00:00Z")}:{})}});
if(complete&&x.missao)for(const item of x.missao.recompensas)await tx.itemInventario.upsert({where:{usuarioId_recompensaId:{usuarioId:uid,recompensaId:item.id}},create:{usuarioId:uid,recompensaId:item.id},update:{quantidade:{increment:1}}});
return tx.sessaoFoco.update({where:{id:x.id},data:{estado:complete?"concluida":"interrompida",focoSegundos:seconds,xpGerado:xp,finalizadaEm:now}});}));}));}
export default r;
