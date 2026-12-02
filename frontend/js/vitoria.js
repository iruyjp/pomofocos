/* =====================================================
   VITORIA.JS — tela 09 · Vitória
   Mostra o resultado REAL da sessão que acabou:
   XP ganho, tempo, tarefa, conquista nova e, se subiu de
   nível, a janela de "VOCÊ EVOLUIU!" com as recompensas.
   ===================================================== */

(function () {
  var dados = exigirLogin();
  if (!dados) return;
  var banco = dados.banco;
  var usuario = dados.usuario;

  // Sessão informada na URL ou a última concluída
  var idSessao = lerParametro("sessao");
  var minhas = banco.sessoes.filter(function (s) { return s.usuarioId === usuario.id && s.status === "CONCLUIDA"; });
  var sessao = minhas.find(function (s) { return s.id === idSessao; }) || minhas[minhas.length - 1];

  if (!sessao) {
    window.location.replace("missoes.html");
    return;
  }

  var missao = missaoDaSessao(banco, sessao.missaoId);

  preencherPersonagem(usuario);
  pintarMonstro(document.getElementById("imagem-monstro"), missao);
  document.getElementById("nome-monstro").textContent = missao.nome;
  document.getElementById("minutos-concluidos").textContent = sessao.minutos + "/" + sessao.minutos + " MIN · CONCLUÍDO";
  document.getElementById("nome-tarefa").textContent = sessao.tarefaNome;
  document.getElementById("xp-ganho").textContent = "+" + sessao.xpGanho + " XP";

  if (sessao.conquistasNovas && sessao.conquistasNovas.length) {
    var conquista = CONQUISTAS.find(function (c) { return c.id === sessao.conquistasNovas[0]; });
    document.getElementById("nome-conquista").textContent = conquista.nome.toUpperCase();
    document.getElementById("faixa-conquista").classList.remove("escondido");
  }

  // Subiu de nível? (RF07, regras 7, 8 e 9)
  var chaveVista = "pomofocos-levelup-visto-" + sessao.id;
  if (sessao.nivelDepois > sessao.nivelAntes && !sessionStorage.getItem(chaveVista)) {
    sessionStorage.setItem(chaveVista, "1");

    var premios = (sessao.recompensasNovas || []).map(function (id) {
      var r = banco.recompensas.find(function (x) { return x.id === id; });
      return r ? r.emoji + " " + r.nome : id;
    });
    var personagens = (sessao.personagensNovos || []).map(function (id) { return "Personagem " + buscarPersonagem(id).nome; });
    var tudo = premios.concat(personagens);

    // T10: "exibir animação de evolução e atualizar nível"
    abrirJanela({
      classe: "janela-evolucao",
      icone: "✨",
      titulo: "VOCÊ EVOLUIU! LV " + sessao.nivelDepois,
      texto: "Você subiu do nível " + sessao.nivelAntes + " para o " + sessao.nivelDepois + ".",
      destaque: tudo.length ? "RECOMPENSA: " + tudo.join(" · ") : "Continue para ganhar mais itens!",
      detalhe: personagens.length ? "Um personagem novo foi liberado na tela de personagens." : "Já está guardada no seu inventário.",
      confirmar: "CONTINUAR",
      cancelar: personagens.length ? "VER PERSONAGENS" : "VER INVENTÁRIO",
      aoCancelar: function () {
        window.location.href = personagens.length ? "personagens.html" : "inventario.html";
      }
    });
  }
})();
