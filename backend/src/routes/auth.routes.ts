import { Router, RequestHandler } from "express";
import { cadastrar, entrar, nomeValido, perfil } from "../services/auth.service";
import { autenticar } from "../middlewares/auth.middleware";
import { prisma } from "../config/database";
import { solicitarReset, redefinirSenha } from "../services/reset.service";
const router=Router();
// Basic per-process throttling; replace with shared store before multi-instance deploy.
const hits=new Map<string,{count:number,until:number}>();
router.use((req,res,next)=>{
 if(req.method!=="POST"){next();return;}
 const now=Date.now(), key=req.ip??"unknown";
 for(const [k,v] of hits)if(v.until<=now)hits.delete(k);
 if(!hits.has(key)&&hits.size>=10000){res.status(429).json({error:"Tente novamente mais tarde"});return;}
 const v=hits.get(key)??{count:0,until:now+60000};v.count++;hits.set(key,v);
 if(v.count>10){res.status(429).json({error:"Tente novamente mais tarde"});return;}next();
});
const wrap=(fn:RequestHandler):RequestHandler=>(req,res,next)=>{Promise.resolve(fn(req,res,next)).catch(next);};
router.post("/cadastro",wrap(async(req,res)=>{res.status(201).json(await cadastrar(req.body??{}));}));
router.post("/login",wrap(async(req,res)=>{res.json(await entrar(req.body??{}));}));
router.get("/perfil",autenticar,wrap(async(_req,res)=>{res.json(await prisma.usuario.findUnique({where:{id:res.locals.usuarioId},select:perfil}));}));
router.patch("/perfil",autenticar,wrap(async(req,res)=>{res.json(await prisma.usuario.update({where:{id:res.locals.usuarioId},data:{nome:nomeValido(req.body?.nome)},select:perfil}));}));
router.post("/recuperar-senha",wrap(async(req,res)=>{await solicitarReset(req.body?.email);res.status(202).json({mensagem:"Se a conta existir, enviaremos instruções."});}));
router.post("/redefinir-senha",wrap(async(req,res)=>{await redefinirSenha(req.body?.token,req.body?.senha);res.status(204).end();}));
export default router;
