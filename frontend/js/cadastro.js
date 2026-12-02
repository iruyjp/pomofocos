/* =====================================================
   CADASTRO.JS — tela 01 · Cadastro (cadastro.html) · RF01
   Valida os campos, impede e-mail/usuário repetido,
   cria a conta zerada (nível 1, 0 XP) e já entra nela.
   ===================================================== */

(function () {
  if (redirecionarSeLogado()) return;

  var formulario = document.getElementById("formulario-cadastro");
  var erro = document.getElementById("erro-cadastro");

  // RF19: cadastrar com o Google (cria a conta ou vincula pelo e-mail)
  configurarBotaoGoogle("botao-google", erro);

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    mostrarErro(erro, "");

    var nome = document.getElementById("campo-nome").value.trim();
    var email = document.getElementById("campo-email").value.trim().toLowerCase();
    var usuario = document.getElementById("campo-usuario").value.trim().toLowerCase();
    var senha = document.getElementById("campo-senha").value;

    if (!nome || !email || !usuario || !senha) return mostrarErro(erro, "Preencha todos os campos.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return mostrarErro(erro, "Digite um e-mail válido.");
    if (!/^[a-z0-9_.]{3,20}$/.test(usuario)) return mostrarErro(erro, "O usuário deve ter de 3 a 20 letras, números, ponto ou _.");
    if (senha.length < 6) return mostrarErro(erro, "A senha precisa ter no mínimo 6 caracteres.");

    var banco = lerBanco();
    if (banco.usuarios.some(function (u) { return u.email === email; })) return mostrarErro(erro, "Este e-mail já tem uma conta.");
    if (banco.usuarios.some(function (u) { return u.usuario === usuario; })) return mostrarErro(erro, "Este nome de usuário já está em uso.");

    var sal = gerarSal();
    gerarHashDaSenha(sal, senha).then(function (hash) {
      var novo = criarUsuario(banco, { nome: nome, email: email, usuario: usuario, sal: sal, senhaHash: hash });
      salvarBanco(banco);
      entrarComo(novo.id);
      window.location.href = "personagens.html";
    });
  });
})();
