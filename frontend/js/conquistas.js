/* =====================================================
   CONQUISTAS.JS — tela 12 · Conquistas e estatísticas (RF09)
   Tudo é calculado das sessões salvas: conta nova = zero.
   Se veio de uma desistência, mostra o aviso da sessão
   interrompida no topo.
   ===================================================== */

(function () {
  var dados = exigirLogin();
  if (!dados) return;
  var banco = dados.banco;
  var usuario = dados.usuario;

  var est = estatisticasDoUsuario(banco, usuario);
  var nivel = nivelDoXp(usuario.xp);
  var xpNivel = xpDentroDoNivel(usuario.xp);

  /* ---------- Aviso de desistência ---------- */
  var idDesistencia = lerParametro("desistencia");
  if (idDesistencia) {
    var interrompida = banco.sessoes.find(function (s) { return s.id === idDesistencia; });
    if (interrompida) {
      var minutosFeitos = Math.floor(interrompida.segundosFocados / 60);
      mostrarAviso(
        "SESSÃO INTERROMPIDA · " + interrompida.xpGanho + " XP",
        "Você focou " + minutosFeitos + " de " + interrompida.minutos + " minutos. O monstro escapou e nenhum item foi ganho.",
        "erro"
      );
    }
  }

  /* ---------- Conquistas ---------- */
  var lista = document.getElementById("lista-conquistas");
  var desbloqueadas = 0;

  CONQUISTAS.forEach(function (c) {
    var valor = Math.min(c.medir(est), c.meta);
    var feita = valor >= c.meta;
    if (feita) desbloqueadas += 1;

    var item = document.createElement("li");
    item.className = "cartao conquista" + (feita ? " desbloqueada" : "");

    var emoji = document.createElement("span");
    emoji.className = "emoji";
    emoji.textContent = feita ? "🏆" : "🔒";

    var criterio = document.createElement("div");
    criterio.className = "criterio";
    var nome = document.createElement("strong");
    nome.textContent = c.nome;
    var descricao = document.createElement("span");
    descricao.className = "descricao";
    descricao.textContent = c.descricao;
    var andamento = document.createElement("span");
    andamento.className = "andamento";
    andamento.textContent = (feita ? "✓ " : "") + valor + "/" + c.meta + " " + c.unidade + " · " + (feita ? "desbloqueada" : "bloqueada");

    criterio.appendChild(nome);
    criterio.appendChild(descricao);
    criterio.appendChild(andamento);
    item.appendChild(emoji);
    item.appendChild(criterio);
    lista.appendChild(item);
  });

  document.getElementById("resumo-conquistas").textContent = desbloqueadas + " DE " + CONQUISTAS.length + " DESBLOQUEADAS";
  document.getElementById("porcentagem-conquistas").textContent = Math.round((desbloqueadas / CONQUISTAS.length) * 100) + "%";

  /* ---------- Nível e números ---------- */
  document.getElementById("level").textContent = "LEVEL " + nivel;
  document.getElementById("xp-level").textContent = xpNivel + "/" + REGRAS.xpPorNivel + " XP";
  document.getElementById("barra-level").style.width = xpNivel + "%";
  document.getElementById("falta-nivel").textContent = xpNivel + "% PARA O NÍVEL " + (nivel + 1);
  document.getElementById("metrica-sessoes").textContent = est.total;
  document.getElementById("metrica-minutos").textContent = est.minutos;
  document.getElementById("metrica-conclusao").textContent = est.conclusao + "%";
  document.getElementById("metrica-sequencia").textContent = est.sequencia + (est.sequencia === 1 ? " DIA" : " DIAS");

  /* ---------- Gráfico dos últimos 7 dias ---------- */
  var maior = Math.max.apply(null, est.ultimos7Dias.map(function (d) { return d.minutos; }).concat([1]));
  var barras = document.getElementById("barras-dias");
  est.ultimos7Dias.forEach(function (dia) {
    var li = document.createElement("li");
    li.style.setProperty("--v", (dia.minutos / maior).toFixed(3));
    li.title = dia.minutos + " min";
    var barra = document.createElement("i");
    var letra = document.createElement("b");
    letra.textContent = dia.letra;
    li.appendChild(barra);
    li.appendChild(letra);
    barras.appendChild(li);
  });
})();
