require("dotenv/config");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const catalogo = [
  ["slime", "Slime da Procrastinação", "Fácil", 25, "Poção de Foco", "comum"],
  ["golem", "Golem da Distração", "Médio", 50, "Escudo do Silêncio", "raro"],
  ["dragao", "Dragão do Prazo", "Difícil", 75, "Espada da Disciplina", "raro"],
  ["lich", "Lich do Deadline", "Chefe", 100, "Coroa da Constância", "lendário"]
];
// Os ids precisam ser iguais aos de PERSONAGENS em frontend/js/jogo.js,
// que usa o id para achar classe, descrição e nível de desbloqueio.
const personagens = [
  ["deusa", "Deusa Suprema", "img/deusa-suprema.png"],
  ["anemo", "Anemo", "img/anemo.png"],
  ["hydro", "Hydro", "img/hydro.png"],
  ["cavaleira", "Cavaleira", "img/cavaleira.png"],
  ["nyx", "Nyx", "img/nyx.png"]
];
// Os códigos são os que src/routes/focus.routes.ts concede ao concluir sessões.
const conquistas = [
  ["primeira", "Primeira vitória", "Conclua seu primeiro ciclo e derrote um monstro."],
  ["cacador", "Caçador de distrações", "Derrote 5 monstros ao concluir ciclos de foco."],
  ["aco", "Foco de aço", "Conclua 3 ciclos de 25 minutos sem pausar."],
  ["jornada", "Jornada constante", "Complete ao menos 1 ciclo por dia, por 7 dias seguidos."]
];
async function main() {
  await prisma.$transaction(async tx => {
    for (const [codigo, nome, dificuldade, duracao, item, raridade] of catalogo) {
      const missao = await tx.missao.upsert({ where: { codigo }, update: {}, create: { codigo, nome, dificuldade, duracaoMin: duracao, duracaoMax: duracao } });
      await tx.recompensa.upsert({ where: { codigo }, update: {}, create: { codigo, nome: item, raridade, missaoId: missao.id } });
    }
    for (const [id, nome, imagem] of personagens) {
      await tx.personagem.upsert({ where: { id }, update: { nome, imagem }, create: { id, nome, imagem } });
    }
    for (const [codigo, nome, descricao] of conquistas) {
      await tx.conquista.upsert({ where: { codigo }, update: { nome, descricao }, create: { codigo, nome, descricao } });
    }
  });
}
main().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => prisma.$disconnect());
