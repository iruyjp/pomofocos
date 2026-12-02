/* =====================================================
   MISSOES.JS — tela 04 · Escolha de missão
   RF02 tarefas (criar, editar, excluir, selecionar)
   RF12 escolher o monstro · RF13 tempo de 25 a 100 min
   RF03 iniciar a sessão (só uma ativa por vez)
   ===================================================== */

(function () {
  var sessao = exigirLogin();
  if (!sessao) return;
  var banco = sessao.banco;
  var usuario = sessao.usuario;

  // Se uma sessão terminou com o app fechado, mostra a vitória
  var terminada = verificarSessaoTerminada(banco, usuario.id);
  if (terminada) {
    window.location.replace("vitoria.html?sessao=" + terminada.id);
    return;
  }

  var minutosEscolhidos = 25;
  var tarefaEscolhida = null;
  var missoes = banco.missoes.filter(function (m) { return m.status === "PUBLICADA"; });
  var indiceMissao = 0;
  var nivel = nivelDoXp(usuario.xp);

  var botaoIniciar = document.getElementById("botao-iniciar-foco");
  var listaTarefas = document.getElementById("lista-tarefas");
  var listaVazia = document.getElementById("lista-vazia");
  var formulario = document.getElementById("formulario-tarefa");
  var campoTarefa = document.getElementById("campo-tarefa");
  var tarefaEmEdicao = null;

  preencherPersonagem(usuario);

  // Cabeçalho: "ETAPA 3 DE 3" só antes da primeira sessão
  var jaJogou = banco.sessoes.some(function (s) { return s.usuarioId === usuario.id; });
  if (jaJogou) document.getElementById("info-cabecalho").textContent = "OLÁ, " + usuario.usuario.toUpperCase();

  if (lerParametro("aviso") === "personagem") mostrarAviso("PERSONAGEM TROCADO", "Seu XP e nível continuam os mesmos.");
  if (lerParametro("aviso") === "google") mostrarAviso("GOOGLE VINCULADO", "Agora você também pode entrar com a sua conta Google.");

  /* ---------- Monstro ---------- */
  function desenharMissao() {
    var missao = missoes[indiceMissao];
    var bloqueada = missao.nivelMinimo > nivel;
    pintarMonstro(document.getElementById("imagem-monstro"), missao);
    document.getElementById("imagem-monstro").classList.toggle("monstro-bloqueado", bloqueada);
    document.getElementById("nome-monstro").textContent = missao.nome;
    document.getElementById("nivel-monstro").textContent = bloqueada
      ? "LIBERA NO NÍVEL " + missao.nivelMinimo
      : "MONSTRO · NÍVEL " + missao.nivelMinimo;
    document.getElementById("monstro-anterior").disabled = indiceMissao === 0;
    document.getElementById("monstro-seguinte").disabled = indiceMissao === missoes.length - 1;
    atualizarBotao();
  }

  document.getElementById("monstro-anterior").addEventListener("click", function () {
    if (indiceMissao > 0) { indiceMissao -= 1; desenharMissao(); }
  });
  document.getElementById("monstro-seguinte").addEventListener("click", function () {
    if (indiceMissao < missoes.length - 1) { indiceMissao += 1; desenharMissao(); }
  });

  /* ---------- Tempo de batalha ---------- */
  var opcoes = document.querySelectorAll(".opcao-duracao");
  opcoes.forEach(function (opcao) {
    opcao.addEventListener("click", function () {
      opcoes.forEach(function (outra) { outra.classList.remove("selecionada"); });
      opcao.classList.add("selecionada");
      minutosEscolhidos = Number(opcao.getAttribute("data-minutos"));
      desenharTarefas();
      atualizarBotao();
    });
  });

  /* ---------- Botão iniciar ---------- */
  function atualizarBotao() {
    var missao = missoes[indiceMissao];
    var bloqueada = missao.nivelMinimo > nivel;
    botaoIniciar.classList.toggle("desativado", bloqueada);
    botaoIniciar.textContent = bloqueada
      ? "🔒 MISSÃO DO NÍVEL " + missao.nivelMinimo
      : "▶️ INICIAR FOCO · " + minutosEscolhidos + " MIN";
    document.getElementById("texto-recompensa").textContent =
      "Recompensa ao concluir: +" + xpDaSessao(minutosEscolhidos) + " XP e Poção de foco ×1";
  }

  /* ---------- Tarefas (RF02) ---------- */
  function minhasTarefas() {
    return banco.tarefas.filter(function (t) { return t.usuarioId === usuario.id; });
  }

  function desenharTarefas() {
    var tarefas = minhasTarefas();
    if (tarefaEscolhida && !tarefas.some(function (t) { return t.id === tarefaEscolhida; })) tarefaEscolhida = null;
    if (!tarefaEscolhida && tarefas.length) tarefaEscolhida = tarefas[0].id;

    listaTarefas.innerHTML = "";
    listaVazia.classList.toggle("escondido", tarefas.length > 0);

    tarefas.forEach(function (tarefa) {
      var selecionada = tarefa.id === tarefaEscolhida;
      var item = document.createElement("li");
      item.className = "tarefa" + (selecionada ? " selecionada" : "");

      var marca = document.createElement("span");
      marca.className = "marca-tarefa";
      marca.textContent = selecionada ? "✓" : "○";

      var texto = document.createElement("div");
      texto.className = "texto-tarefa";
      var nome = document.createElement("span");
      nome.className = "nome-tarefa";
      nome.textContent = tarefa.nome;
      texto.appendChild(nome);
      if (selecionada) {
        var detalhe = document.createElement("span");
        detalhe.className = "detalhe-tarefa";
        detalhe.textContent = "Selecionada · ciclo de " + minutosEscolhidos + " minutos · " + tarefa.pomodoros + " 🍅 concluídos";
        texto.appendChild(detalhe);
      }

      var acoes = document.createElement("div");
      acoes.className = "acoes-tarefa";
      var editar = document.createElement("button");
      editar.type = "button";
      editar.textContent = "✎";
      editar.setAttribute("aria-label", "Editar tarefa");
      var excluir = document.createElement("button");
      excluir.type = "button";
      excluir.textContent = "✕";
      excluir.setAttribute("aria-label", "Excluir tarefa");
      acoes.appendChild(editar);
      acoes.appendChild(excluir);

      item.appendChild(marca);
      item.appendChild(texto);
      item.appendChild(acoes);

      item.addEventListener("click", function () {
        tarefaEscolhida = tarefa.id;
        desenharTarefas();
      });

      editar.addEventListener("click", function (evento) {
        evento.stopPropagation();
        tarefaEmEdicao = tarefa.id;
        campoTarefa.value = tarefa.nome;
        formulario.classList.remove("escondido");
        campoTarefa.focus();
      });

      excluir.addEventListener("click", function (evento) {
        evento.stopPropagation();
        abrirJanela({
          icone: "🗑️",
          titulo: "EXCLUIR TAREFA?",
          texto: "\"" + tarefa.nome + "\" sai da sua lista. As sessões já feitas continuam nas estatísticas.",
          confirmar: "EXCLUIR",
          cancelar: "CANCELAR",
          aoConfirmar: function () {
            banco.tarefas = banco.tarefas.filter(function (t) { return t.id !== tarefa.id; });
            salvarBanco(banco);
            desenharTarefas();
          }
        });
      });

      listaTarefas.appendChild(item);
    });
  }

  document.getElementById("botao-nova-tarefa").addEventListener("click", function () {
    tarefaEmEdicao = null;
    campoTarefa.value = "";
    formulario.classList.toggle("escondido");
    if (!formulario.classList.contains("escondido")) campoTarefa.focus();
  });

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var nome = campoTarefa.value.trim();
    if (!nome) return campoTarefa.focus();

    if (tarefaEmEdicao) {
      var tarefa = banco.tarefas.find(function (t) { return t.id === tarefaEmEdicao; });
      tarefa.nome = nome;
    } else {
      var nova = { id: gerarId(banco, "t"), usuarioId: usuario.id, nome: nome, pomodoros: 0, criadaEm: Date.now() };
      banco.tarefas.push(nova);
      tarefaEscolhida = nova.id;
    }
    salvarBanco(banco);
    tarefaEmEdicao = null;
    campoTarefa.value = "";
    formulario.classList.add("escondido");
    desenharTarefas();
  });

  /* ---------- Iniciar (RF03) ---------- */
  botaoIniciar.addEventListener("click", function () {
    var ativa = sessaoAtiva(banco, usuario.id);
    if (ativa) {
      // Regra: não pode ter duas sessões ativas
      abrirJanela({
        icone: "⏳",
        titulo: "BATALHA EM ANDAMENTO",
        texto: "Você já tem uma sessão de foco ativa. Só dá para lutar contra um monstro por vez.",
        destaque: ativa.tarefaNome,
        detalhe: "Faltam " + formatarTempo(segundosRestantes(ativa)) + " de " + ativa.minutos + " minutos.",
        confirmar: "VOLTAR PARA A SESSÃO",
        cancelar: "FICAR AQUI",
        aoConfirmar: function () { window.location.href = "foco.html"; }
      });
      return;
    }

    var missao = missoes[indiceMissao];
    var tarefa = banco.tarefas.find(function (t) { return t.id === tarefaEscolhida; });
    var resultado = iniciarSessao(banco, usuario, missao, tarefa, minutosEscolhidos);

    if (resultado.erro) {
      mostrarAviso("NÃO DÁ PARA COMEÇAR", resultado.erro, "erro");
      if (!tarefa) {
        formulario.classList.remove("escondido");
        campoTarefa.focus();
      }
      return;
    }

    salvarBanco(banco);
    pedirPermissaoDeNotificacao();
    window.location.href = "foco.html";
  });

  desenharMissao();
  desenharTarefas();
})();
