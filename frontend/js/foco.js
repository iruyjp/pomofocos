/* =====================================================
   FOCO.JS — telas 05 a 08 · Sessão de foco
   RF04 cronômetro em tempo real (conta pelo horário de fim
        salvo, então fechar e abrir o app não perde a sessão)
   RF05 registra a sessão como concluída ou interrompida
   RF10 avisa (notificação + som) quando termina
   RF25 pausar/retomar · RF26 desistir: tira 10 XP e leva às estatísticas.
   ===================================================== */

(function () {
  var dados = exigirLogin();
  if (!dados) return;
  var banco = dados.banco;
  var usuario = dados.usuario;

  var sessao = sessaoAtiva(banco, usuario.id);

  if (!sessao) {
    document.getElementById("sem-sessao").classList.remove("escondido");
    return;
  }

  // Terminou enquanto o app estava fechado
  if (!sessao.pausadaEm && segundosRestantes(sessao) === 0) {
    finalizarComVitoria();
    return;
  }

  var missao = missaoDaSessao(banco, sessao.missaoId);
  var total = sessao.minutos * 60;

  var tela = document.getElementById("tela-foco");
  var relogio = document.getElementById("relogio");
  var tempoRestante = document.getElementById("tempo-restante");
  var tempoLegenda = document.getElementById("tempo-legenda");
  var estado = document.getElementById("estado-sessao");
  var dica = document.getElementById("dica-cronometro");
  var info = document.getElementById("info-sessao");
  var textoVida = document.getElementById("texto-vida");
  var barraVida = document.getElementById("barra-vida");
  var rodape = document.getElementById("texto-rodape");
  var botaoPausar = document.getElementById("botao-pausar");

  document.getElementById("com-sessao").classList.remove("escondido");
  document.getElementById("acoes-sessao").classList.remove("escondido");
  preencherPersonagem(usuario);
  pintarMonstro(document.getElementById("imagem-monstro"), missao);
  document.getElementById("nome-monstro").textContent = missao.nome;
  document.getElementById("nivel-monstro").textContent = "MONSTRO · NÍVEL " + missao.nivelMinimo;
  document.getElementById("nome-tarefa").textContent = sessao.tarefaNome;

  // Ator A02: alerta de INÍCIO da sessão (só uma vez por sessão)
  if (!sessao.avisoInicio) {
    sessao.avisoInicio = true;
    salvarBanco(banco);
    if (usuario.preferencias.avisoFoco) {
      notificar("Batalha iniciada!", sessao.minutos + " min de foco contra o " + missao.nome + ".");
    }
  }

  function desenhar() {
    var restantes = segundosRestantes(sessao);
    var fracao = restantes / total;
    var vida = Math.round(fracao * 100);
    var feitos = total - restantes;
    var pausada = !!sessao.pausadaEm;

    tempoRestante.textContent = formatarTempo(restantes);
    relogio.style.setProperty("--progresso", fracao.toFixed(4));
    textoVida.textContent = vida + "% PV";
    barraVida.style.width = vida + "%";

    tela.classList.toggle("sessao-pausada", pausada);
    botaoPausar.textContent = pausada ? "▶️ RETOMAR" : "PAUSAR";

    if (pausada) {
      estado.textContent = "SESSÃO PAUSADA";
      tempoLegenda.textContent = "TEMPO CONGELADO";
      dica.textContent = "Respire. Seu progresso está preservado.";
      info.textContent = "PAUSA NA BATALHA";
      rodape.textContent = "O tempo e a vida do monstro não mudam na pausa.";
    } else {
      estado.textContent = "● FOCO EM ANDAMENTO";
      tempoLegenda.textContent = "DE " + sessao.minutos + " MINUTOS";
      dica.textContent = "Cada minuto de foco reduz a vida do monstro.";
      info.textContent = fracao <= 0.5 ? "METADE DO CAMINHO" : "SESSÃO DE " + sessao.minutos + " MIN";
      rodape.textContent = feitos < 60
        ? "O monstro perde vida conforme você mantém o foco."
        : Math.floor(feitos / 60) + "min" + String(feitos % 60).padStart(2, "0") + "s de foco · " + (100 - vida) + "% da batalha concluída";
    }

    if (!pausada && restantes === 0) finalizarComVitoria();
  }

  /* ---------- Pausar / retomar ---------- */
  botaoPausar.addEventListener("click", function () {
    if (sessao.pausadaEm) retomarSessao(sessao);
    else pausarSessao(sessao);
    salvarBanco(banco);
    desenhar();
  });

  /* ---------- Desistir (tela 08) → estatísticas ---------- */
  document.getElementById("botao-desistir").addEventListener("click", function () {
    var concluido = 1 - segundosRestantes(sessao) / total;
    abrirJanela({
      icone: "⚠️",
      titulo: "DESISTIR DA SESSÃO?",
      texto: (concluido >= 0.5 ? "Você está na metade da batalha. " : "") +
        "Desistir encerra este ciclo e o " + missao.nome + " não será derrotado.",
      destaque: "−" + Math.min(REGRAS.penalidadeDesistencia, usuario.xp) + " XP · NENHUM ITEM",
      detalhe: "A sessão fica registrada como interrompida. Seu inventário atual não muda.",
      confirmar: "MANTER SESSÃO",
      cancelar: "SIM, DESISTIR",
      aoCancelar: function () {
        interromperSessao(banco, sessao);
        salvarBanco(banco);
        window.location.href = "conquistas.html?desistencia=" + sessao.id;
      }
    });
  });

  /* ---------- Fim da sessão ---------- */
  var finalizando = false;
  function finalizarComVitoria() {
    if (finalizando) return;
    finalizando = true;
    var concluida = concluirSessao(banco, sessao);
    salvarBanco(banco);
    if (usuario.preferencias.avisoFoco) notificar("Vitória! Monstro derrotado", "+" + concluida.xpGanho + " XP. Hora da pausa.");
    if (usuario.preferencias.som) tocarSom();
    window.location.href = "vitoria.html?sessao=" + concluida.id;
  }

  desenhar();
  setInterval(desenhar, 250);
})();
