/* =====================================================
   PERSONAGENS.JS — tela 03 · Personagem inicial
   - Mostra os 5 personagens. Os bloqueados mostram o nível
     em que liberam (a cada 10 níveis).
   - No primeiro acesso é a "etapa 2 de 3"; depois serve
     para trocar de personagem (o XP é da conta).
   ===================================================== */

(function () {
  var sessao = exigirLogin({ precisaPersonagem: false });
  if (!sessao) return;
  var banco = sessao.banco;
  var usuario = sessao.usuario;

  var lista = document.getElementById("lista-personagens");
  var modelo = document.getElementById("modelo-personagem");
  var botaoConfirmar = document.getElementById("botao-confirmar");
  var botaoVoltar = document.getElementById("botao-voltar-personagem");
  var escolhido = usuario.personagemId || "deusa";

  // Primeiro acesso: "voltar" sai da conta e volta ao login
  if (!usuario.personagemId) {
    botaoVoltar.setAttribute("data-voltar", "index.html?aviso=saiu");
    botaoVoltar.addEventListener("click", sairDaConta, true);
  } else {
    document.getElementById("info-cabecalho").textContent = "TROCAR PERSONAGEM";
  }

  function desenhar() {
    lista.innerHTML = "";
    PERSONAGENS.forEach(function (p) {
      var liberado = usuario.personagensLiberados.indexOf(p.id) >= 0;
      var item = modelo.content.firstElementChild.cloneNode(true);
      var selecionado = liberado && p.id === escolhido;

      item.querySelector(".retrato-grande").src = p.imagem;
      item.querySelector(".retrato-grande").alt = p.nome;
      item.querySelector(".nome").textContent = p.nome;
      item.querySelector(".classe").textContent = selecionado ? p.classe + " · selecionada" : p.classe;
      item.querySelector(".descricao").textContent = liberado ? p.descricao : "Libera ao chegar no nível " + p.nivel + ".";

      if (selecionado) {
        item.classList.add("selecionado");
        item.querySelector(".marcador-selecao").textContent = "✓";
      }
      if (!liberado) {
        item.classList.add("bloqueado");
        item.querySelector(".marcador-selecao").textContent = "🔒";
      } else {
        item.addEventListener("click", function () {
          escolhido = p.id;
          desenhar();
        });
      }
      lista.appendChild(item);
    });
  }

  botaoConfirmar.addEventListener("click", function () {
    var primeiraVez = !usuario.personagemId;
    usuario.personagemId = escolhido;
    salvarBanco(banco);
    window.location.href = primeiraVez ? "missoes.html" : "missoes.html?aviso=personagem";
  });

  desenhar();
})();
