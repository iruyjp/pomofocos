require("dotenv/config");
const {PrismaClient}=require("@prisma/client");
const bcrypt=require("bcrypt");
const p=new PrismaClient();
async function main(){const email=process.env.ADMIN_EMAIL?.trim().toLowerCase(),senha=process.env.ADMIN_PASSWORD;if(!email||!senha||senha.length<12||Buffer.byteLength(senha)>72)throw new Error("Configure ADMIN_EMAIL e ADMIN_PASSWORD (12–72 bytes)");await p.administrador.create({data:{nome:"Administrador",email,senhaHash:await bcrypt.hash(senha,12)}});}
main().catch(e=>{console.error(e.code||e.message);process.exitCode=1;}).finally(()=>p.$disconnect());
