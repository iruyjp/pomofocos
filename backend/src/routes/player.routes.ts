import {Router,RequestHandler} from "express";
import {prisma} from "../config/database";
import {autenticar} from "../middlewares/auth.middleware";
import {ApiError} from "../services/auth.service";
const r=Router();r.use(autenticar);
const wrap=(f:RequestHandler):RequestHandler=>(q,s,n)=>{Promise.resolve(f(q,s,n)).catch(n);};
r.get("/missoes",wrap(async(_q,s)=>{s.json(await prisma.missao.findMany({where:{ativa:true},include:{recompensas:true},orderBy:{duracaoMin:"asc"}}));}));
r.get("/inventario",wrap(async(_q,s)=>{s.json(await prisma.itemInventario.findMany({where:{usuarioId:s.locals.usuarioId},include:{recompensa:true}}));}));
r.get("/personagens",wrap(async(_q,s)=>{s.json(await prisma.personagem.findMany({orderBy:{nome:"asc"}}));}));
// Nível mínimo para cada personagem (regra 9: a cada 10 níveis libera um novo). Igual a PERSONAGENS em frontend/js/jogo.js.
const NIVEL_PERSONAGEM:Record<string,number>={cavaleira:10,nyx:20};
r.patch("/personagem",wrap(async(q,s)=>{if(typeof q.body?.id!=="string"||!(await prisma.personagem.findUnique({where:{id:q.body.id}})))throw new ApiError(404,"Personagem não encontrado");const u=await prisma.usuario.findUniqueOrThrow({where:{id:s.locals.usuarioId},select:{nivel:true}});if(u.nivel<(NIVEL_PERSONAGEM[q.body.id]??1))throw new ApiError(403,"Personagem bloqueado para o seu nível");await prisma.usuario.update({where:{id:s.locals.usuarioId},data:{personagemId:q.body.id}});s.status(204).end();}));
r.get("/conquistas",wrap(async(_q,s)=>{s.json(await prisma.conquista.findMany({include:{usuarios:{where:{usuarioId:s.locals.usuarioId},select:{obtidaEm:true}}}}));}));
r.get("/configuracao",wrap(async(_q,s)=>{s.json(await prisma.configuracao.upsert({where:{usuarioId:s.locals.usuarioId},create:{usuarioId:s.locals.usuarioId},update:{}}));}));
r.patch("/configuracao",wrap(async(q,s)=>{const b=q.body??{},d:{tempoFoco?:number;tempoPausa?:number;som?:boolean;notificacoes?:boolean}={};if(b.tempoFoco!==undefined){if(![25,50,75,100].includes(b.tempoFoco))throw new ApiError(400,"Foco inválido");d.tempoFoco=b.tempoFoco;}if(b.tempoPausa!==undefined){if(!Number.isInteger(b.tempoPausa)||b.tempoPausa<5||b.tempoPausa>15)throw new ApiError(400,"Pausa inválida");d.tempoPausa=b.tempoPausa;}for(const k of ["som","notificacoes"] as const)if(b[k]!==undefined){if(typeof b[k]!=="boolean")throw new ApiError(400,"Configuração inválida");d[k]=b[k];}s.json(await prisma.configuracao.upsert({where:{usuarioId:s.locals.usuarioId},create:{usuarioId:s.locals.usuarioId,...d},update:d}));}));
r.get("/dashboard",wrap(async(_q,s)=>{const usuarioId=s.locals.usuarioId;const [u,stats,tarefas,recentes]=await Promise.all([prisma.usuario.findUniqueOrThrow({where:{id:usuarioId},select:{xp:true,nivel:true,streak:true}}),prisma.sessaoFoco.aggregate({where:{usuarioId,estado:{in:["concluida","interrompida"]}},_sum:{focoSegundos:true,xpGerado:true},_count:true}),prisma.tarefa.groupBy({by:["status"],where:{usuarioId},_count:true}),prisma.sessaoFoco.findMany({where:{usuarioId,finalizadaEm:{not:null}},orderBy:{finalizadaEm:"desc"},take:30,select:{finalizadaEm:true,focoSegundos:true,xpGerado:true,estado:true}})]);s.json({progresso:u,total:stats,tarefas,recentes});}));
export default r;
