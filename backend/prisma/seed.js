require("dotenv/config");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const catalogo = [
  ["slime", "Slime da Procrastinação", "Fácil", 25, "Poção de Foco", "comum"],
  ["golem", "Golem da Distração", "Médio", 50, "Escudo do Silêncio", "raro"],
  ["dragao", "Dragão do Prazo", "Difícil", 75, "Espada da Disciplina", "raro"],
  ["lich", "Lich do Deadline", "Chefe", 100, "Coroa da Constância", "lendário"]
];
async function main() {
  await prisma.$transaction(async tx => {
    for (const [codigo, nome, dificuldade, duracao, item, raridade] of catalogo) {
      const missao = await tx.missao.upsert({ where: { codigo }, update: {}, create: { codigo, nome, dificuldade, duracaoMin: duracao, duracaoMax: duracao } });
      await tx.recompensa.upsert({ where: { codigo }, update: {}, create: { codigo, nome: item, raridade, missaoId: missao.id } });
    }
  });
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
