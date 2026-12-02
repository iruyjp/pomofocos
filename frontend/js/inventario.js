/* =====================================================
   INVENTARIO.JS — tela 11 · Inventário (RF08)
   Cada recompensa ocupa um espaço. Itens que o jogador
   ainda não ganhou aparecem como "Bloqueado" com o nível
   em que liberam. Conta nova = mochila vazia.
   ===================================================== */

(function () {
  var dados = exigirLogin();
  if (!dados) return;
  var banco = dados.banco;
  var usuario = dados.usuario;

  var grade = document.getElementById("grade-itens");
  var nomeDestaque = document.getElementById("nome-item-destaque");
  var descricaoDestaque = document.getElementById("descricao-item-destaque");
  var selo = document.getElementById("selo-item");

  // Itens ganhos na última vitória recebem o selo "NOVO"
  var ultima = banco.sessoes.filter(function (s) { return s.usuarioId === usuario.id && s.status === "CONCLUIDA"; }).pop();
  var novos = ultima ? ["pocao"].concat(ultima.recompensasNovas || []) : [];

  preencherPersonagem(usuario);

  var recompensas = banco.recompensas.slice().sort(function (a, b) { return a.nivel - b.nivel; });
  var ocupados = recompensas.filter(function (r) { return usuario.itens[r.id] > 0; }).length;
  document.getElementById("espacos-mochila").textContent =
    "MOCHILA · " + ocupados + "/" + recompensas.length + " ESPAÇOS OCUPADOS";

  function nomeComQuantidade(r) {
    var qtd = usuario.itens[r.id] || 0;
    return qtd > 1 || r.id === "pocao" ? r.nome + " ×" + qtd : r.nome;
  }

  function mostrarDetalhe(r) {
    var tem = usuario.itens[r.id] > 0;
    nomeDestaque.textContent = tem ? nomeComQuantidade(r).toUpperCase() : r.nome.toUpperCase() + " 🔒";
    descricaoDestaque.textContent = tem
      ? r.descricao
      : (r.nivel === 0 ? "Conclua uma missão para ganhar." : "Libera ao chegar no nível " + r.nivel + ".");
    var ehNovo = tem && novos.indexOf(r.id) >= 0;
    selo.textContent = "NOVO";
    selo.classList.toggle("escondido", !ehNovo);
  }

  var primeiroGanho = null;
  recompensas.forEach(function (r) {
    var tem = usuario.itens[r.id] > 0;
    var espaco = document.createElement("button");
    espaco.type = "button";
    espaco.className = "espaco-item" + (tem ? "" : " bloqueado");

    var emoji = document.createElement("span");
    emoji.className = "emoji";
    emoji.textContent = tem ? r.emoji : "🔒";
    var nome = document.createElement("span");
    nome.className = "nome-item";
    nome.textContent = tem ? (r.id === "pocao" ? "Poção ×" + usuario.itens.pocao : r.nome) : (r.nivel ? "Nível " + r.nivel : "Bloqueado");

    espaco.appendChild(emoji);
    espaco.appendChild(nome);
    espaco.addEventListener("click", function () {
      grade.querySelectorAll(".espaco-item").forEach(function (e) { e.classList.remove("selecionado"); });
      espaco.classList.add("selecionado");
      mostrarDetalhe(r);
    });
    grade.appendChild(espaco);
    if (tem && !primeiroGanho) primeiroGanho = espaco;
  });

  if (primeiroGanho) {
    primeiroGanho.click();
  } else {
    nomeDestaque.textContent = "MOCHILA VAZIA";
    descricaoDestaque.textContent = "Conclua sua primeira missão para ganhar uma Poção de foco. Cada nível novo libera um equipamento.";
  }
})();
