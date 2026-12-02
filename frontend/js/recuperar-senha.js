/* =====================================================
   RECUPERAR-SENHA.JS — RF11
   Passo 1: gera um código de 6 dígitos (vale 30 min).
   Passo 2: confere o código e salva a senha nova.
   Sem servidor de e-mail, o código aparece na tela
   ("modo de demonstração"). No sistema real ele vai por
   e-mail e esta caixa não existe.
   ===================================================== */

(function () {
  var passoEmail = document.getElementById("passo-email");
  var passoCodigo = document.getElementById("passo-codigo");
  var erroEmail = document.getElementById("erro-email");
  var erroCodigo = document.getElementById("erro-codigo");
  var emailInformado = "";

  passoEmail.addEventListener("submit", function (evento) {
    evento.preventDefault();
    emailInformado = document.getElementById("campo-email").value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInformado)) return mostrarErro(erroEmail, "Digite um e-mail válido.");

    var banco = lerBanco();
    var usuario = banco.usuarios.find(function (u) { return u.email === emailInformado; });
    if (usuario) {
      var codigo = String(Math.floor(100000 + Math.random() * 900000));
      usuario.recuperacao = { codigo: codigo, expiraEm: Date.now() + 30 * 60 * 1000 };
      salvarBanco(banco);
      document.getElementById("codigo-demonstracao").textContent = codigo;
      document.getElementById("caixa-demonstracao").classList.remove("escondido");
    }

    // Mesma tela exista ou não a conta
    passoEmail.classList.add("escondido");
    passoCodigo.classList.remove("escondido");
    document.getElementById("campo-codigo").focus();
  });

  passoCodigo.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var codigo = document.getElementById("campo-codigo").value.trim();
    var senha = document.getElementById("campo-nova-senha").value;

    var banco = lerBanco();
    var usuario = banco.usuarios.find(function (u) { return u.email === emailInformado; });
    var valido = usuario && usuario.recuperacao &&
      usuario.recuperacao.codigo === codigo && usuario.recuperacao.expiraEm > Date.now();

    if (!valido) return mostrarErro(erroCodigo, "Código inválido ou vencido.");
    if (senha.length < 6) return mostrarErro(erroCodigo, "A senha precisa ter no mínimo 6 caracteres.");

    usuario.sal = gerarSal();
    gerarHashDaSenha(usuario.sal, senha).then(function (hash) {
      usuario.senhaHash = hash;
      usuario.recuperacao = null;
      salvarBanco(banco);
      window.location.href = "index.html?aviso=senha";
    });
  });
})();
