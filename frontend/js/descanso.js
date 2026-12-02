/* =====================================================
   DESCANSO.JS — RF13
   - Pausa curta (5 min) sempre disponível.
   - Pausa longa (15, 20 ou 30 min) só depois de 4 blocos
     de foco seguidos; ao terminá-la o ciclo recomeça.
   - O horário de fim fica salvo: sair e voltar não zera.
   ===================================================== */

(function () {
  var dados = exigirLogin();
  if (!dados) return;
  var banco = dados.banco;
  var usuario = dados.usuario;

  var relogio = document.getElementById("relogio-descanso");
  var tempo = document.getElementById("tempo-descanso");
  var estado = document.getElementById("estado-pausa");
  var dica = document.getElementById("dica-pausa");
  var botoes = document.querySelectorAll("[data-minutos-pausa]");
  var longaLiberada = podePausaLonga(usuario);
  var avisou = false;

  // Blocos do ciclo atual (0 a 4)
  var blocos = Math.min(usuario.blocosSeguidos, REGRAS.blocosParaPausaLonga);
  document.querySelectorAll("#blocos-ciclo span").forEach(function (quadrado, i) {
    quadrado.classList.toggle("feito", i < blocos);
  });
  document.getElementById("legenda-ciclo").textContent = "BLOCO " + blocos + " DE " + REGRAS.blocosParaPausaLonga;

  if (longaLiberada) dica.textContent = "4 blocos seguidos! Escolha uma pausa longa de 15 a 30 minutos.";

  botoes.forEach(function (botao) {
    var minutos = Number(botao.getAttribute("data-minutos-pausa"));
    var bloqueado = minutos > REGRAS.pausaCurta && !longaLiberada;
    if (bloqueado) botao.classList.add("aba-bloqueada");

    botao.addEventListener("click", function (evento) {
      evento.preventDefault();
      if (bloqueado) {
        mostrarAviso("PAUSA LONGA BLOQUEADA", "Conclua 4 blocos de foco seguidos para liberar.", "erro");
        return;
      }
      iniciarPausa(usuario, minutos);
      salvarBanco(banco);
      desenhar();
    });
  });

  // Começa a pausa automaticamente ao abrir a tela
  if (!usuario.pausa) {
    iniciarPausa(usuario, longaLiberada ? REGRAS.pausasLongas[0] : REGRAS.pausaCurta);
    salvarBanco(banco);
  }

  function desenhar() {
    var pausa = usuario.pausa;
    if (!pausa) return;
    var total = pausa.minutos * 60;
    var restantes = Math.max(0, Math.ceil((pausa.fim - Date.now()) / 1000));

    tempo.textContent = formatarTempo(restantes);
    relogio.style.setProperty("--progresso", (restantes / total).toFixed(4));
    estado.textContent = pausa.tipo === "LONGA" ? "☕ PAUSA LONGA · " + pausa.minutos + " MIN" : "☕ PAUSA CURTA · 5 MIN";
    botoes.forEach(function (b) {
      b.classList.toggle("aba-ativa", Number(b.getAttribute("data-minutos-pausa")) === pausa.minutos);
    });

    if (restantes === 0 && !avisou) {
      avisou = true;
      if (usuario.preferencias.avisoPausa) notificar("Fim da pausa", "Hora de voltar para a batalha!");
      if (usuario.preferencias.som) tocarSom();
      mostrarAviso("FIM DA PAUSA", "Hora de voltar para a batalha!");
    }
  }

  function sairDaPausa() {
    terminarPausa(usuario);
    salvarBanco(banco);
    window.location.href = "missoes.html";
  }

  document.getElementById("botao-pular").addEventListener("click", sairDaPausa);
  document.getElementById("botao-proximo").addEventListener("click", sairDaPausa);

  desenhar();
  setInterval(desenhar, 250);
})();
