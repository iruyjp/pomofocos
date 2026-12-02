/* =====================================================
   JOGO.JS
   Regras de negócio do PomoFócos (documento de requisitos,
   seção 4.3 "Funcionamento do sistema XP"):
     - sessão de 25 a 100 minutos (RF13);
     - cada 25 min concluídos = 10 XP (RN 4 e 5);
     - desistir = perde 10 XP (RN 6);
     - a cada 100 XP sobe de nível (RN 7);
     - cada nível novo dá uma recompensa (RN 8);
     - a cada 10 níveis libera um personagem (RN 9);
     - só uma sessão ativa por vez (RN 10);
     - sequência diária só sobe com sessão concluída.
   ===================================================== */

var REGRAS = {
  minutosPermitidos: [25, 50, 75, 100],
  xpPorBloco: 10,          // 10 XP a cada 25 minutos
  minutosPorBloco: 25,
  penalidadeDesistencia: 10,
  xpPorNivel: 100,
  pausaCurta: 5,
  pausasLongas: [15, 20, 25, 30],
  blocosParaPausaLonga: 4
};

/* O administrador pode ajustar alguns valores (ator A05:
   "gerencia regras de recompensa"). Os valores acima são os
   do documento e valem enquanto ninguém mudar. O tempo de
   25 a 100 minutos não pode ser alterado. */
var REGRAS_EDITAVEIS = ["xpPorBloco", "penalidadeDesistencia", "xpPorNivel", "pausaCurta"];

(function aplicarRegrasSalvas() {
  try {
    var salvo = JSON.parse(localStorage.getItem(CHAVE_BANCO));
    if (salvo && salvo.regras) {
      REGRAS_EDITAVEIS.forEach(function (chave) {
        if (typeof salvo.regras[chave] === "number") REGRAS[chave] = salvo.regras[chave];
      });
    }
  } catch (erro) { /* usa os valores do documento */ }
})();

/* Personagens. Os três primeiros são livres para começar;
   os outros são liberados a cada 10 níveis. */
var PERSONAGENS = [
  { id: "deusa", nome: "Deusa Suprema", classe: "Celestial", titulo: "LUZ CELESTIAL", imagem: "img/deusa-suprema.png", nivel: 1,
    descricao: "Fortalece o foco passivo e bônus de ouro nos Pomodoros." },
  { id: "anemo", nome: "Anemo", classe: "Maga do Vento", titulo: "VENTO ARCANO", imagem: "img/anemo.png", nivel: 1,
    descricao: "Converte pausas rápidas em rajadas que reduzem cooldowns." },
  { id: "hydro", nome: "Hydro", classe: "Sacerdotisa da Água", titulo: "MARÉ SAGRADA", imagem: "img/hydro.png", nivel: 1,
    descricao: "Cura o cansaço mental gerado por distrações pesadas e redes." },
  { id: "cavaleira", nome: "Cavaleira", classe: "Defensora", titulo: "ESCUDO DE AÇO", imagem: "img/cavaleira.png", nivel: 10,
    descricao: "Barreira contra notificações. Reduz a perda de vida." },
  { id: "nyx", nome: "Nyx", classe: "Vilã / Distorção", titulo: "DISTORÇÃO", imagem: "img/nyx.png", nivel: 20,
    descricao: "Dobra o XP, mas perder o foco traz penalidades de vida." }
];

/* Conquistas (tela 12) */
var CONQUISTAS = [
  { id: "primeira", nome: "Primeira vitória", descricao: "Conclua seu primeiro ciclo e derrote um monstro.", meta: 1, unidade: "ciclo",
    medir: function (est) { return est.concluidas; } },
  { id: "cacador", nome: "Caçador de distrações", descricao: "Derrote 5 monstros ao concluir ciclos de foco.", meta: 5, unidade: "monstros",
    medir: function (est) { return est.concluidas; } },
  { id: "aco", nome: "Foco de aço", descricao: "Conclua 3 ciclos de 25 minutos sem pausar.", meta: 3, unidade: "ciclos",
    medir: function (est) { return est.semPausa25; } },
  { id: "jornada", nome: "Jornada constante", descricao: "Complete ao menos 1 ciclo por dia, por 7 dias seguidos.", meta: 7, unidade: "dias",
    medir: function (est) { return est.maiorSequencia; } }
];

/* -----------------------------------------------------
   1. CÁLCULOS SIMPLES
   ----------------------------------------------------- */
function xpDaSessao(minutos) {
  return (minutos / REGRAS.minutosPorBloco) * REGRAS.xpPorBloco;
}

function nivelDoXp(xp) {
  return Math.floor(xp / REGRAS.xpPorNivel) + 1;
}

function xpDentroDoNivel(xp) {
  return xp % REGRAS.xpPorNivel;
}

function buscarPersonagem(id) {
  return PERSONAGENS.find(function (p) { return p.id === id; }) || PERSONAGENS[0];
}

function buscarMissao(banco, id) {
  return banco.missoes.find(function (m) { return m.id === id; }) || null;
}

/* Missão de uma sessão antiga que o administrador excluiu */
function missaoDaSessao(banco, id) {
  return buscarMissao(banco, id) || { id: id, nome: "Missão removida", nivelMinimo: 1, matiz: 0 };
}

function dataLocal(momento) {
  var d = new Date(momento);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function diaAnterior(textoData) {
  var partes = textoData.split("-");
  var d = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]) - 1);
  return dataLocal(d.getTime());
}

/* -----------------------------------------------------
   2. NOVO USUÁRIO (tudo zerado)
   ----------------------------------------------------- */
function criarUsuario(banco, dados) {
  var usuario = {
    id: gerarId(banco, "u"),
    nome: dados.nome,
    email: dados.email.toLowerCase(),
    usuario: dados.usuario.toLowerCase(),
    sal: dados.sal,
    senhaHash: dados.senhaHash,
    criadoEm: Date.now(),
    ultimoAcesso: Date.now(),
    bloqueado: false,
    personagemId: null,
    personagensLiberados: ["deusa", "anemo", "hydro"],
    xp: 0,
    nivelMaximo: 1,
    itens: {},                 // { pocao: 0, espada: 1, ... }
    blocosSeguidos: 0,         // para liberar a pausa longa
    pausa: null,               // { tipo, minutos, fim }
    sequencia: { dias: 0, maior: 0, ultimoDia: null },
    preferencias: { avisoFoco: true, avisoPausa: true, lembrete: false, som: true },
    recuperacao: null
  };
  banco.usuarios.push(usuario);
  return usuario;
}

/* Sequência que vale hoje (zera se ficou um dia sem concluir) */
function sequenciaAtual(usuario) {
  var hoje = dataLocal(Date.now());
  var ultimo = usuario.sequencia.ultimoDia;
  if (ultimo === hoje || ultimo === diaAnterior(hoje)) return usuario.sequencia.dias;
  return 0;
}

/* -----------------------------------------------------
   3. SESSÕES
   ----------------------------------------------------- */
function sessaoAtiva(banco, idUsuario) {
  return banco.sessoes.find(function (s) {
    return s.usuarioId === idUsuario && s.status === "ATIVA";
  }) || null;
}

function segundosRestantes(sessao) {
  if (sessao.pausadaEm) return sessao.restanteAoPausar;
  return Math.max(0, Math.ceil((sessao.fimPrevisto - Date.now()) / 1000));
}

function iniciarSessao(banco, usuario, missao, tarefa, minutos) {
  if (sessaoAtiva(banco, usuario.id)) {
    return { erro: "Você já tem uma sessão ativa. Só dá para lutar contra um monstro por vez." };
  }
  if (REGRAS.minutosPermitidos.indexOf(minutos) < 0) {
    return { erro: "A sessão precisa ter entre 25 e 100 minutos." };
  }
  if (!tarefa) return { erro: "Escolha ou crie uma tarefa antes de começar." };
  if (missao.nivelMinimo > nivelDoXp(usuario.xp)) {
    return { erro: "Esta missão libera no nível " + missao.nivelMinimo + "." };
  }

  var agora = Date.now();
  var sessao = {
    id: gerarId(banco, "s"),
    usuarioId: usuario.id,
    missaoId: missao.id,
    tarefaId: tarefa.id,
    tarefaNome: tarefa.nome,
    minutos: minutos,
    inicio: agora,
    fimPrevisto: agora + minutos * 60 * 1000,
    pausadaEm: null,
    restanteAoPausar: null,
    pausas: 0,
    status: "ATIVA"
  };
  usuario.pausa = null;
  banco.sessoes.push(sessao);
  return { sessao: sessao };
}

function pausarSessao(sessao) {
  if (sessao.pausadaEm) return;
  sessao.restanteAoPausar = segundosRestantes(sessao);
  sessao.pausadaEm = Date.now();
  sessao.pausas += 1;
}

function retomarSessao(sessao) {
  if (!sessao.pausadaEm) return;
  sessao.fimPrevisto = Date.now() + sessao.restanteAoPausar * 1000;
  sessao.pausadaEm = null;
  sessao.restanteAoPausar = null;
}

/* Missão concluída: XP, nível, recompensas, personagens,
   poção, tarefa, sequência e conquistas novas. */
function concluirSessao(banco, sessao) {
  var usuario = buscarUsuario(banco, sessao.usuarioId);
  var conquistasAntes = conquistasDesbloqueadas(banco, usuario);
  var nivelAntes = nivelDoXp(usuario.xp);

  var xpGanho = xpDaSessao(sessao.minutos);
  usuario.xp += xpGanho;
  var nivelDepois = nivelDoXp(usuario.xp);

  // Recompensa de cada nível alcançado pela primeira vez
  var recompensasNovas = [];
  var personagensNovos = [];
  for (var nivel = usuario.nivelMaximo + 1; nivel <= nivelDepois; nivel++) {
    banco.recompensas.forEach(function (r) {
      if (r.nivel === nivel) {
        usuario.itens[r.id] = (usuario.itens[r.id] || 0) + 1;
        recompensasNovas.push(r.id);
      }
    });
    PERSONAGENS.forEach(function (p) {
      if (p.nivel === nivel && usuario.personagensLiberados.indexOf(p.id) < 0) {
        usuario.personagensLiberados.push(p.id);
        personagensNovos.push(p.id);
      }
    });
  }
  usuario.nivelMaximo = Math.max(usuario.nivelMaximo, nivelDepois);

  // Poção de foco da missão
  usuario.itens.pocao = (usuario.itens.pocao || 0) + 1;

  // Tarefa ganha um pomodoro
  var tarefa = banco.tarefas.find(function (t) { return t.id === sessao.tarefaId; });
  if (tarefa) tarefa.pomodoros += 1;

  // Ciclo para a pausa longa
  usuario.blocosSeguidos += 1;

  // Sequência diária
  var hoje = dataLocal(Date.now());
  if (usuario.sequencia.ultimoDia !== hoje) {
    usuario.sequencia.dias = usuario.sequencia.ultimoDia === diaAnterior(hoje) ? usuario.sequencia.dias + 1 : 1;
    usuario.sequencia.ultimoDia = hoje;
    usuario.sequencia.maior = Math.max(usuario.sequencia.maior, usuario.sequencia.dias);
  }

  sessao.status = "CONCLUIDA";
  sessao.fim = Date.now();
  sessao.segundosFocados = sessao.minutos * 60;
  sessao.xpGanho = xpGanho;
  sessao.nivelAntes = nivelAntes;
  sessao.nivelDepois = nivelDepois;
  sessao.recompensasNovas = recompensasNovas;
  sessao.personagensNovos = personagensNovos;

  var conquistasDepois = conquistasDesbloqueadas(banco, usuario);
  sessao.conquistasNovas = conquistasDepois.filter(function (id) { return conquistasAntes.indexOf(id) < 0; });
  return sessao;
}

/* Desistência: sem recompensa e perde 10 XP (nunca fica negativo) */
function interromperSessao(banco, sessao) {
  var usuario = buscarUsuario(banco, sessao.usuarioId);
  var perdido = Math.min(REGRAS.penalidadeDesistencia, usuario.xp);
  usuario.xp -= perdido;
  usuario.blocosSeguidos = 0;

  sessao.status = "INTERROMPIDA";
  sessao.fim = Date.now();
  sessao.segundosFocados = sessao.minutos * 60 - segundosRestantes(sessao);
  sessao.xpGanho = -perdido;
  return sessao;
}

/* Se o tempo acabou com o app fechado, conclui sozinha */
function verificarSessaoTerminada(banco, idUsuario) {
  var sessao = sessaoAtiva(banco, idUsuario);
  if (sessao && !sessao.pausadaEm && segundosRestantes(sessao) === 0) {
    concluirSessao(banco, sessao);
    salvarBanco(banco);
    return sessao;
  }
  return null;
}

/* -----------------------------------------------------
   4. ESTATÍSTICAS E CONQUISTAS (RF09)
   ----------------------------------------------------- */
function estatisticasDoUsuario(banco, usuario) {
  var minhas = banco.sessoes.filter(function (s) { return s.usuarioId === usuario.id && s.status !== "ATIVA"; });
  var concluidas = minhas.filter(function (s) { return s.status === "CONCLUIDA"; });

  var minutosFocados = Math.floor(minhas.reduce(function (soma, s) { return soma + (s.segundosFocados || 0); }, 0) / 60);

  // Minutos focados em cada um dos últimos 7 dias
  var dias = [];
  var letras = ["D", "S", "T", "Q", "Q", "S", "S"];
  for (var i = 6; i >= 0; i--) {
    var momento = Date.now() - i * 24 * 60 * 60 * 1000;
    var data = dataLocal(momento);
    var minutosDia = minhas
      .filter(function (s) { return dataLocal(s.fim) === data; })
      .reduce(function (soma, s) { return soma + (s.segundosFocados || 0) / 60; }, 0);
    dias.push({ letra: letras[new Date(momento).getDay()], minutos: Math.round(minutosDia) });
  }

  return {
    total: minhas.length,
    concluidas: concluidas.length,
    interrompidas: minhas.length - concluidas.length,
    minutos: minutosFocados,
    conclusao: minhas.length ? Math.round((concluidas.length / minhas.length) * 100) : 0,
    sequencia: sequenciaAtual(usuario),
    maiorSequencia: usuario.sequencia.maior,
    semPausa25: concluidas.filter(function (s) { return s.minutos === 25 && s.pausas === 0; }).length,
    ultimos7Dias: dias
  };
}

function conquistasDesbloqueadas(banco, usuario) {
  var est = estatisticasDoUsuario(banco, usuario);
  return CONQUISTAS.filter(function (c) { return c.medir(est) >= c.meta; }).map(function (c) { return c.id; });
}

/* -----------------------------------------------------
   5. PAUSAS (descanso) — RF13
   ----------------------------------------------------- */
function podePausaLonga(usuario) {
  return usuario.blocosSeguidos >= REGRAS.blocosParaPausaLonga;
}

function iniciarPausa(usuario, minutos) {
  var longa = minutos > REGRAS.pausaCurta;
  usuario.pausa = { tipo: longa ? "LONGA" : "CURTA", minutos: minutos, fim: Date.now() + minutos * 60 * 1000 };
}

function terminarPausa(usuario) {
  if (usuario.pausa && usuario.pausa.tipo === "LONGA") usuario.blocosSeguidos = 0;
  usuario.pausa = null;
}
