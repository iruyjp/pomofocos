import {Router,RequestHandler} from "express";
import {prisma} from "../config/database";
import {ApiError} from "../services/auth.service";
import {autenticar} from "../middlewares/auth.middleware";
const r=Router();r.use(autenticar);
const wrap=(f:RequestHandler):RequestHandler=>(q,s,n)=>{Promise.resolve(f(q,s,n)).catch(n);};
const statuses=["pendente","em_andamento","concluida"];
function data(b:any,create=false){const d:{titulo?:string;descricao?:string|null;status?:string;concluidoEm?:Date|null}={};
if(create||b.titulo!==undefined){if(typeof b.titulo!=="string"||!b.titulo.trim()||b.titulo.length>150)throw new ApiError(400,"Título inválido");d.titulo=b.titulo.trim();}
if(b.descricao!==undefined){if(b.descricao!==null&&(typeof b.descricao!=="string"||b.descricao.length>4000))throw new ApiError(400,"Descrição inválida");d.descricao=b.descricao;}
if(b.status!==undefined){if(!statuses.includes(b.status))throw new ApiError(400,"Status inválido");d.status=b.status;d.concluidoEm=b.status==="concluida"?new Date():null;}return d;}
r.get("/",wrap(async(q,s)=>{const status=q.query.status;if(status!==undefined&&(typeof status!=="string"||!statuses.includes(status)))throw new ApiError(400,"Status inválido");s.json(await prisma.tarefa.findMany({where:{usuarioId:s.locals.usuarioId,status:status as string|undefined},orderBy:{criadoEm:"desc"},take:200}));}));
r.post("/",wrap(async(q,s)=>{const d=data(q.body??{},true);s.status(201).json(await prisma.tarefa.create({data:{...d,titulo:d.titulo!,usuarioId:s.locals.usuarioId}}));}));
r.get("/:id",wrap(async(q,s)=>{const t=await prisma.tarefa.findFirst({where:{id:q.params.id,usuarioId:s.locals.usuarioId}});if(!t)throw new ApiError(404,"Tarefa não encontrada");s.json(t);}));
r.patch("/:id",wrap(async(q,s)=>{const t=await prisma.tarefa.updateMany({where:{id:q.params.id,usuarioId:s.locals.usuarioId},data:data(q.body??{})});if(!t.count)throw new ApiError(404,"Tarefa não encontrada");s.status(204).end();}));
r.delete("/:id",wrap(async(q,s)=>{const t=await prisma.tarefa.deleteMany({where:{id:q.params.id,usuarioId:s.locals.usuarioId}});if(!t.count)throw new ApiError(404,"Tarefa não encontrada");s.status(204).end();}));
export default r;
