/* =====================================================
   ADMIN-PAINEL.JS
   Painel da equipe trabalhando com os dados reais:
   RF16/RF17 relatórios por período · RF14 bloquear,
   desbloquear e excluir · RF15 resetar XP · RF21 missões
   (criar, editar, excluir) · RF22 recompensas · RF23 regras
   de recompensa · RF27 auditoria (toda ação vira registro).
   ===================================================== */

(function () {
  var admin = adminLogado();
  if (!admin) {
    window.location.replace("admin-login.html");
    return;
  }

  var banco = lerBanco();
  document.getElementById("admin-logado").textContent = admin.email + " · 2FA ATIVO";

  document.getElementById("sair-admin").addEventListener("click", function () {
    sairDoAdmin();
    window.location.href = "admin-login.html";
  });

  /* ---------- Abas ---------- */
  var abas = document.querySelectorAll("[data-alvo]");
  abas.forEach(function (aba) {
    aba.addEventListener("click", function (evento) {
      evento.preventDefault();
      abas.forEach(function (outra) {
        outra.classList.remove("aba-ativa");
        document.getElementById(outra.getAttribute("data-alvo")).classList.add("escondido");
      });
      aba.classList.add("aba-ativa");
      document.getElementById(aba.getAttribute("data-alvo")).classList.remove("escondido");
    });
  });

  function celula(linha, texto) {
    var td = document.createElement("td");
    td.textContent = texto;
    linha.appendChild(td);
    return td;
  }

  function selo(texto, classe) {
    var span = document.createElement("span");
    span.className = "estado" + (classe ? " " + classe : "");
    span.textContent = texto;
    return span;
  }

  /* ---------- Relatórios (RF16 e RF17) ---------- */
  var campoDe = document.getElementById("data-de");
  var campoAte = document.getElementById("data-ate");
  campoAte.value = dataLocal(Date.now());
  campoDe.value = dataLocal(Date.now() - 29 * 24 * 60 * 60 * 1000);

  function desenharRelatorios() {
    var de = campoDe.value || "0000-00-00";
    var ate = campoAte.value || "9999-99-99";
    var periodo = banco.sessoes.filter(function (s) {
      if (s.status === "ATIVA") return false;
      var dia = dataLocal(s.fim);
      return dia >= de && dia <= ate;
    });
    var concluidas = periodo.filter(function (s) { return s.status === "CONCLUIDA"; }).length;
    var interrompidas = periodo.length - concluidas;
    var ativos = {};
    periodo.forEach(function (s) { ativos[s.usuarioId] = true; });

    document.getElementById("rel-ativos").textContent = Object.keys(ativos).length;
    document.getElementById("rel-concluidas").textContent = concluidas;
    document.getElementById("rel-interrompidas").textContent = interrompidas;
    document.getElementById("rel-abandono").textContent = periodo.length ? Math.round((interrompidas / periodo.length) * 100) + "%" : "0%";

    var corpo = document.getElementById("rel-missoes");
    corpo.innerHTML = "";
    var linhas = banco.missoes.map(function (m) {
      var daMissao = periodo.filter(function (s) { return s.missaoId === m.id; });
      var ok = daMissao.filter(function (s) { return s.status === "CONCLUIDA"; }).length;
      return { nome: m.nome, ok: ok, falhou: daMissao.length - ok, total: daMissao.length };
    }).sort(function (a, b) { return b.ok - a.ok; });

    linhas.forEach(function (l) {
      var tr = document.createElement("tr");
      celula(tr, l.nome);
      celula(tr, l.ok);
      celula(tr, l.falhou);
      celula(tr, l.total ? Math.round((l.falhou / l.total) * 100) + "%" : "—");
      corpo.appendChild(tr);
    });
  }

  campoDe.addEventListener("change", desenharRelatorios);
  campoAte.addEventListener("change", desenharRelatorios);

  /* ---------- Usuários (RF14 e RF15) ---------- */
  function confirmarAcao(titulo, texto, rotulo, acao) {
    abrirJanela({
      icone: "⚠️",
      titulo: titulo,
      texto: texto,
      campoMotivo: "Motivo (obrigatório)",
      confirmar: rotulo,
      cancelar: "CANCELAR",
      aoConfirmar: acao
    });
  }

  function desenharUsuarios() {
    var corpo = document.getElementById("tabela-usuarios");
    corpo.innerHTML = "";

    if (banco.usuarios.length === 0) {
      var vazio = document.createElement("tr");
      var td = celula(vazio, "Nenhum usuário cadastrado ainda.");
      td.colSpan = 6;
      corpo.appendChild(vazio);
      return;
    }

    banco.usuarios.forEach(function (u) {
      var tr = document.createElement("tr");
      var nome = celula(tr, u.nome);
      var detalhe = document.createElement("small");
      detalhe.textContent = "@" + u.usuario + " · " + u.email;
      nome.appendChild(document.createElement("br"));
      nome.appendChild(detalhe);

      var status = document.createElement("td");
      status.appendChild(u.bloqueado ? selo("BLOQUEADO", "estado-rosa") : selo("ATIVO"));
      tr.appendChild(status);
      celula(tr, nivelDoXp(u.xp));
      celula(tr, u.xp);
      celula(tr, banco.sessoes.filter(function (s) { return s.usuarioId === u.id; }).length);

      var acoes = document.createElement("td");
      acoes.className = "celula-acoes";

      function botao(texto, perigo, aoClicar) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "botao-mini" + (perigo ? " perigo" : "");
        b.textContent = texto;
        b.addEventListener("click", aoClicar);
        acoes.appendChild(b);
      }

      botao(u.bloqueado ? "DESBLOQUEAR" : "BLOQUEAR", false, function () {
        confirmarAcao(u.bloqueado ? "DESBLOQUEAR CONTA?" : "BLOQUEAR CONTA?",
          "@" + u.usuario + (u.bloqueado ? " volta a poder entrar." : " não vai conseguir entrar no app."),
          u.bloqueado ? "DESBLOQUEAR" : "BLOQUEAR",
          function (motivo) {
            u.bloqueado = !u.bloqueado;
            registrarAuditoria(banco, admin.email, u.bloqueado ? "BLOQUEAR" : "DESBLOQUEAR", "@" + u.usuario + " · " + motivo);
            salvarETudo();
          });
      });

      botao("RESETAR XP", false, function () {
        confirmarAcao("RESETAR XP?", "O XP e o nível de @" + u.usuario + " voltam para zero. O inventário é mantido.", "RESETAR",
          function (motivo) {
            u.xp = 0;
            registrarAuditoria(banco, admin.email, "RESET_XP", "@" + u.usuario + " · " + motivo);
            salvarETudo();
          });
      });

      botao("EXCLUIR", true, function () {
        confirmarAcao("EXCLUIR CONTA?", "Apaga @" + u.usuario + ", as tarefas e as sessões. Não dá para desfazer.", "EXCLUIR",
          function (motivo) {
            banco.usuarios = banco.usuarios.filter(function (x) { return x.id !== u.id; });
            banco.tarefas = banco.tarefas.filter(function (t) { return t.usuarioId !== u.id; });
            banco.sessoes = banco.sessoes.filter(function (s) { return s.usuarioId !== u.id; });
            registrarAuditoria(banco, admin.email, "EXCLUIR_USUARIO", "@" + u.usuario + " · " + motivo);
            salvarETudo();
          });
      });

      tr.appendChild(acoes);
      corpo.appendChild(tr);
    });
  }

  function botaoMini(container, texto, perigo, aoClicar) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "botao-mini" + (perigo ? " perigo" : "");
    b.textContent = texto;
    b.addEventListener("click", aoClicar);
    container.appendChild(b);
  }

  /* ---------- Missões (RF21 · testes T05, T06, T07) ---------- */
  var formularioMissao = document.getElementById("formulario-missao");
  var campoCor = document.getElementById("missao-cor");
  var previa = document.getElementById("previa-cor");
  var missaoEmEdicao = null;

  campoCor.addEventListener("input", function () {
    previa.style.filter = "hue-rotate(" + campoCor.value + "deg)";
  });

  function limparFormularioMissao() {
    missaoEmEdicao = null;
    formularioMissao.reset();
    previa.style.filter = "";
    document.getElementById("titulo-formulario-missao").textContent = "NOVA MISSÃO";
    document.getElementById("cancelar-missao").classList.add("escondido");
    mostrarErro(document.getElementById("erro-missao"), "");
  }

  document.getElementById("cancelar-missao").addEventListener("click", limparFormularioMissao);

  function desenharMissoes() {
    var corpo = document.getElementById("tabela-missoes");
    corpo.innerHTML = "";
    banco.missoes.forEach(function (m) {
      var tr = document.createElement("tr");
      var nome = document.createElement("td");
      var img = document.createElement("img");
      img.src = "img/slime-da-distracao.png";
      img.className = "previa-slime";
      pintarMonstro(img, m);
      nome.appendChild(img);
      nome.appendChild(document.createTextNode(" " + m.nome));
      tr.appendChild(nome);
      celula(tr, m.nivelMinimo);

      var status = document.createElement("td");
      status.appendChild(m.status === "PUBLICADA" ? selo("PUBLICADA") : selo("ARQUIVADA", "estado-lilas"));
      tr.appendChild(status);

      var acoes = document.createElement("td");
      acoes.className = "celula-acoes";
      var publicadas = banco.missoes.filter(function (x) { return x.status === "PUBLICADA"; });

      botaoMini(acoes, "EDITAR", false, function () {
        missaoEmEdicao = m.id;
        document.getElementById("missao-nome").value = m.nome;
        document.getElementById("missao-nivel").value = m.nivelMinimo;
        campoCor.value = m.matiz;
        previa.style.filter = "hue-rotate(" + m.matiz + "deg)";
        document.getElementById("titulo-formulario-missao").textContent = "EDITAR MISSÃO";
        document.getElementById("cancelar-missao").classList.remove("escondido");
        document.getElementById("missao-nome").focus();
      });

      botaoMini(acoes, m.status === "PUBLICADA" ? "ARQUIVAR" : "PUBLICAR", false, function () {
        if (m.status === "PUBLICADA" && publicadas.length === 1) {
          return mostrarAviso("NÃO DÁ PARA ARQUIVAR", "O app precisa de pelo menos uma missão publicada.", "erro");
        }
        m.status = m.status === "PUBLICADA" ? "ARQUIVADA" : "PUBLICADA";
        registrarAuditoria(banco, admin.email, m.status === "PUBLICADA" ? "MISSAO_PUBLICAR" : "MISSAO_ARQUIVAR", m.nome);
        salvarETudo();
      });

      botaoMini(acoes, "EXCLUIR", true, function () {
        if (m.status === "PUBLICADA" && publicadas.length === 1) {
          return mostrarAviso("NÃO DÁ PARA EXCLUIR", "O app precisa de pelo menos uma missão publicada.", "erro");
        }
        var ativa = banco.sessoes.some(function (s) { return s.missaoId === m.id && s.status === "ATIVA"; });
        if (ativa) return mostrarAviso("MISSÃO EM USO", "Há um jogador lutando contra este monstro agora.", "erro");
        confirmarAcao("EXCLUIR MISSÃO?", m.nome + " sai do banco. As sessões antigas continuam nas estatísticas como \"Missão removida\".", "EXCLUIR",
          function (motivo) {
            banco.missoes = banco.missoes.filter(function (x) { return x.id !== m.id; });
            registrarAuditoria(banco, admin.email, "MISSAO_EXCLUIR", m.nome + " · " + motivo);
            if (missaoEmEdicao === m.id) limparFormularioMissao();
            salvarETudo();
          });
      });

      tr.appendChild(acoes);
      corpo.appendChild(tr);
    });
  }

  formularioMissao.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var erro = document.getElementById("erro-missao");
    var nome = document.getElementById("missao-nome").value.trim();
    var nivel = Number(document.getElementById("missao-nivel").value);
    if (!nome) return mostrarErro(erro, "Dê um nome ao monstro.");
    if (!(nivel >= 1 && nivel <= 99)) return mostrarErro(erro, "O nível mínimo vai de 1 a 99.");

    if (missaoEmEdicao) {
      var m = buscarMissao(banco, missaoEmEdicao);
      m.nome = nome;
      m.nivelMinimo = nivel;
      m.matiz = Number(campoCor.value);
      registrarAuditoria(banco, admin.email, "MISSAO_EDITAR", nome);
      mostrarAviso("MISSÃO ATUALIZADA", nome);
    } else {
      banco.missoes.push({ id: gerarId(banco, "m"), nome: nome, nivelMinimo: nivel, matiz: Number(campoCor.value), status: "PUBLICADA" });
      registrarAuditoria(banco, admin.email, "MISSAO_CRIAR", nome);
      mostrarAviso("MISSÃO CRIADA", nome + " já aparece para os jogadores.");
    }
    limparFormularioMissao();
    salvarETudo();
  });

  /* ---------- Recompensas (RF22) ---------- */
  var formularioRecompensa = document.getElementById("formulario-recompensa");
  var recompensaEmEdicao = null;

  function limparFormularioRecompensa() {
    recompensaEmEdicao = null;
    formularioRecompensa.reset();
    document.getElementById("titulo-formulario-recompensa").textContent = "NOVO ITEM";
    document.getElementById("cancelar-recompensa").classList.add("escondido");
    document.getElementById("recompensa-nivel").disabled = false;
    mostrarErro(document.getElementById("erro-recompensa"), "");
  }

  document.getElementById("cancelar-recompensa").addEventListener("click", limparFormularioRecompensa);

  function desenharRecompensas() {
    var corpo = document.getElementById("tabela-recompensas");
    corpo.innerHTML = "";
    banco.recompensas.slice().sort(function (a, b) { return a.nivel - b.nivel; }).forEach(function (r) {
      var tr = document.createElement("tr");
      celula(tr, r.emoji + " " + r.nome);
      celula(tr, r.nivel === 0 ? "cada missão" : "nível " + r.nivel);
      celula(tr, banco.usuarios.filter(function (u) { return u.itens[r.id] > 0; }).length);

      var acoes = document.createElement("td");
      acoes.className = "celula-acoes";
      botaoMini(acoes, "EDITAR", false, function () {
        recompensaEmEdicao = r.id;
        document.getElementById("recompensa-nome").value = r.nome;
        document.getElementById("recompensa-emoji").value = r.emoji;
        document.getElementById("recompensa-nivel").value = r.nivel || 2;
        document.getElementById("recompensa-nivel").disabled = r.id === "pocao";
        document.getElementById("recompensa-descricao").value = r.descricao;
        document.getElementById("titulo-formulario-recompensa").textContent = "EDITAR ITEM";
        document.getElementById("cancelar-recompensa").classList.remove("escondido");
      });
      if (r.id !== "pocao") {
        botaoMini(acoes, "EXCLUIR", true, function () {
          confirmarAcao("EXCLUIR ITEM?", r.nome + " deixa de ser entregue nos próximos níveis. Quem já ganhou continua com ele.", "EXCLUIR",
            function (motivo) {
              banco.recompensas = banco.recompensas.filter(function (x) { return x.id !== r.id; });
              registrarAuditoria(banco, admin.email, "ITEM_EXCLUIR", r.nome + " · " + motivo);
              salvarETudo();
            });
        });
      }
      tr.appendChild(acoes);
      corpo.appendChild(tr);
    });
  }

  formularioRecompensa.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var erro = document.getElementById("erro-recompensa");
    var nome = document.getElementById("recompensa-nome").value.trim();
    var emoji = document.getElementById("recompensa-emoji").value.trim() || "🎁";
    var nivel = Number(document.getElementById("recompensa-nivel").value);
    var descricao = document.getElementById("recompensa-descricao").value.trim() || "Recompensa de nível.";
    if (!nome) return mostrarErro(erro, "Dê um nome ao item.");

    if (recompensaEmEdicao) {
      var r = banco.recompensas.find(function (x) { return x.id === recompensaEmEdicao; });
      r.nome = nome;
      r.emoji = emoji;
      r.descricao = descricao;
      if (r.id !== "pocao") r.nivel = nivel;
      registrarAuditoria(banco, admin.email, "ITEM_EDITAR", nome);
    } else {
      if (!(nivel >= 2 && nivel <= 99)) return mostrarErro(erro, "O nível vai de 2 a 99.");
      banco.recompensas.push({ id: gerarId(banco, "r"), nome: nome, emoji: emoji, nivel: nivel, descricao: descricao });
      registrarAuditoria(banco, admin.email, "ITEM_CRIAR", nome + " · nível " + nivel);
    }
    limparFormularioRecompensa();
    salvarETudo();
    mostrarAviso("ITEM SALVO", nome);
  });

  /* ---------- Regras de recompensa (RF23) ---------- */
  var REGRAS_DO_DOCUMENTO = { xpPorBloco: 10, penalidadeDesistencia: 10, xpPorNivel: 100, pausaCurta: 5 };
  var camposRegras = {
    xpPorBloco: document.getElementById("regra-xp"),
    penalidadeDesistencia: document.getElementById("regra-penalidade"),
    xpPorNivel: document.getElementById("regra-nivel"),
    pausaCurta: document.getElementById("regra-pausa")
  };

  function desenharRegras() {
    var atuais = Object.assign({}, REGRAS_DO_DOCUMENTO, banco.regras || {});
    Object.keys(camposRegras).forEach(function (chave) { camposRegras[chave].value = atuais[chave]; });
  }

  function salvarRegras(valores, acao) {
    banco.regras = valores;
    registrarAuditoria(banco, admin.email, acao, Object.keys(valores).map(function (k) { return k + "=" + valores[k]; }).join(" · "));
    salvarETudo();
    mostrarAviso("REGRAS SALVAS", "Valem a partir das próximas sessões.");
  }

  document.getElementById("formulario-regras").addEventListener("submit", function (evento) {
    evento.preventDefault();
    var valores = {};
    var invalido = Object.keys(camposRegras).some(function (chave) {
      var campo = camposRegras[chave];
      var numero = Number(campo.value);
      valores[chave] = numero;
      return !(numero >= Number(campo.min) && numero <= Number(campo.max));
    });
    if (invalido) return mostrarAviso("VALOR INVÁLIDO", "Confira os números das regras.", "erro");
    salvarRegras(valores, "REGRAS_ALTERAR");
  });

  document.getElementById("restaurar-regras").addEventListener("click", function () {
    salvarRegras(Object.assign({}, REGRAS_DO_DOCUMENTO), "REGRAS_RESTAURAR");
  });

  /* ---------- Auditoria (RF27) ---------- */
  function desenharAuditoria() {
    var lista = document.getElementById("lista-auditoria");
    lista.innerHTML = "";
    if (banco.auditoria.length === 0) {
      var vazio = document.createElement("li");
      vazio.textContent = "Nenhum registro ainda.";
      lista.appendChild(vazio);
      return;
    }
    banco.auditoria.slice(0, 40).forEach(function (r) {
      var li = document.createElement("li");
      var erro = /FALHOU|EXCLUIR|RESET|BLOQUEAR|REGRAS_ALTERAR/.test(r.acao);
      li.appendChild(selo(r.acao, erro ? "estado-rosa" : ""));
      li.appendChild(document.createTextNode(" " + r.admin + " · " + r.alvo + " "));
      var quando = document.createElement("small");
      quando.textContent = new Date(r.quando).toLocaleString("pt-BR");
      li.appendChild(quando);
      lista.appendChild(li);
    });
  }

  function salvarETudo() {
    salvarBanco(banco);
    desenharRelatorios();
    desenharUsuarios();
    desenharMissoes();
    desenharRecompensas();
    desenharRegras();
    desenharAuditoria();
  }

  salvarETudo();
})();
