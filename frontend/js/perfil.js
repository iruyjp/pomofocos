/* =====================================================
   PERFIL.JS
   - Preferências de notificação (RF10) salvas na conta
   - Alterar senha · baixar os dados (LGPD)
   - Excluir conta (apaga tarefas e sessões junto)
   - Sair da conta (RF18)
   ===================================================== */

(function () {
  var dados = exigirLogin();
  if (!dados) return;
  var banco = dados.banco;
  var usuario = dados.usuario;

  preencherPersonagem(usuario);
  document.getElementById("nome-usuario").textContent = usuario.nome;
  document.getElementById("email-usuario").textContent = "@" + usuario.usuario;
  document.getElementById("nivel-usuario").textContent = "LV " + nivelDoXp(usuario.xp);
  document.getElementById("status-google").textContent = usuario.googleId ? "Conta Google vinculada ✓" : "Google não vinculado";
  if (!usuario.senhaHash) document.getElementById("senha-atual").placeholder = "Conta Google: deixe em branco";

  /* ---------- Notificações ---------- */
  document.querySelectorAll("[data-preferencia]").forEach(function (chave) {
    var nome = chave.getAttribute("data-preferencia");
    chave.checked = !!usuario.preferencias[nome];
    chave.addEventListener("change", function () {
      usuario.preferencias[nome] = chave.checked;
      salvarBanco(banco);
      if (chave.checked && nome !== "som") pedirPermissaoDeNotificacao();
    });
  });

  /* ---------- Alterar senha ---------- */
  var formularioSenha = document.getElementById("formulario-senha");
  var erroSenha = document.getElementById("erro-senha");

  document.getElementById("abrir-senha").addEventListener("click", function () {
    formularioSenha.classList.toggle("escondido");
  });

  formularioSenha.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var atual = document.getElementById("senha-atual").value;
    var nova = document.getElementById("senha-nova").value;
    if (nova.length < 6) return mostrarErro(erroSenha, "A nova senha precisa ter no mínimo 6 caracteres.");

    // Conta criada só com o Google ainda não tem senha atual
    var conferirAtual = usuario.senhaHash ? gerarHashDaSenha(usuario.sal, atual) : Promise.resolve(null);
    conferirAtual.then(function (hash) {
      if (usuario.senhaHash && hash !== usuario.senhaHash) return mostrarErro(erroSenha, "A senha atual está errada.");
      usuario.sal = gerarSal();
      return gerarHashDaSenha(usuario.sal, nova).then(function (novoHash) {
        usuario.senhaHash = novoHash;
        salvarBanco(banco);
        formularioSenha.reset();
        formularioSenha.classList.add("escondido");
        mostrarErro(erroSenha, "");
        mostrarAviso("SENHA ALTERADA", "Use a nova senha no próximo login.");
      });
    });
  });

  /* ---------- Baixar dados (LGPD) ---------- */
  document.getElementById("baixar-dados").addEventListener("click", function () {
    var copia = JSON.parse(JSON.stringify(usuario));
    delete copia.senhaHash;
    delete copia.sal;
    delete copia.recuperacao;
    var pacote = {
      conta: copia,
      tarefas: banco.tarefas.filter(function (t) { return t.usuarioId === usuario.id; }),
      sessoes: banco.sessoes.filter(function (s) { return s.usuarioId === usuario.id; })
    };
    var arquivo = new Blob([JSON.stringify(pacote, null, 2)], { type: "application/json" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(arquivo);
    link.download = "pomofocos-meus-dados.json";
    link.click();
    URL.revokeObjectURL(link.href);
  });

  /* ---------- Excluir conta ---------- */
  document.getElementById("excluir-conta").addEventListener("click", function () {
    abrirJanela({
      icone: "⚠️",
      titulo: "EXCLUIR CONTA?",
      texto: "Isto apaga sua conta, suas tarefas, sessões, XP e inventário. Não dá para desfazer.",
      confirmar: "MANTER CONTA",
      cancelar: "SIM, EXCLUIR",
      aoCancelar: function () {
        banco.usuarios = banco.usuarios.filter(function (u) { return u.id !== usuario.id; });
        banco.tarefas = banco.tarefas.filter(function (t) { return t.usuarioId !== usuario.id; });
        banco.sessoes = banco.sessoes.filter(function (s) { return s.usuarioId !== usuario.id; });
        salvarBanco(banco);
        sairDaConta();
        window.location.href = "index.html?aviso=excluida";
      }
    });
  });

  /* ---------- Sair ---------- */
  // Mesmo comportamento do botão do topo (confirmação + sessão ativa)
  document.getElementById("botao-sair").addEventListener("click", pedirParaSair);
})();
