/* =====================================================
   LOGIN.JS — tela 02 · Login (index.html) · RF01
   Confere usuário (ou e-mail) e senha.
   Conta bloqueada pelo administrador não entra (RF14).
   ===================================================== */

(function () {
  if (redirecionarSeLogado()) return;

  var formulario = document.getElementById("formulario-login");
  var campoUsuario = document.getElementById("campo-usuario");
  var campoSenha = document.getElementById("campo-senha");
  var erro = document.getElementById("erro-login");

  // Mensagem vinda de outra tela (ex.: conta excluída)
  var aviso = lerParametro("aviso");
  if (aviso === "saiu") mostrarAviso("ATÉ LOGO!", "Você saiu da sua conta.");
  if (aviso === "excluida") mostrarAviso("CONTA EXCLUÍDA", "Seus dados foram apagados deste aparelho.");
  if (aviso === "senha") mostrarAviso("SENHA ALTERADA", "Entre com a sua nova senha.");

  // RF19: botão "Continuar com o Google"
  configurarBotaoGoogle("botao-google", erro);

  var MAX_TENTATIVAS = 5;
  var MINUTOS_BLOQUEIO = 15;

  formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    mostrarErro(erro, "");

    var login = campoUsuario.value.trim().toLowerCase();
    var senha = campoSenha.value;
    if (!login || !senha) {
      mostrarErro(erro, "Preencha o usuário e a senha.");
      return;
    }

    var banco = lerBanco();
    var usuario = banco.usuarios.find(function (u) { return u.usuario === login || u.email === login; });

    // Mesma mensagem para usuário inexistente ou senha errada
    // (assim ninguém descobre quais contas existem)
    if (!usuario) {
      mostrarErro(erro, "Usuário ou senha incorretos.");
      return;
    }

    // Proteção contra força bruta (RMMM): 5 erros = 15 min bloqueado
    if (usuario.loginBloqueadoAte && usuario.loginBloqueadoAte > Date.now()) {
      var faltam = Math.ceil((usuario.loginBloqueadoAte - Date.now()) / 60000);
      mostrarErro(erro, "Muitas tentativas erradas. Tente de novo em " + faltam + " min.");
      return;
    }

    // Conta criada pelo Google ainda sem senha
    if (!usuario.senhaHash) {
      mostrarErro(erro, "Esta conta usa o Google. Toque em \"Continuar com o Google\" ou crie uma senha em \"Esqueci minha senha\".");
      return;
    }

    gerarHashDaSenha(usuario.sal, senha).then(function (hash) {
      if (hash !== usuario.senhaHash) {
        usuario.tentativasErradas = (usuario.tentativasErradas || 0) + 1;
        if (usuario.tentativasErradas >= MAX_TENTATIVAS) {
          usuario.tentativasErradas = 0;
          usuario.loginBloqueadoAte = Date.now() + MINUTOS_BLOQUEIO * 60 * 1000;
          salvarBanco(banco);
          mostrarErro(erro, "Muitas tentativas erradas. Login bloqueado por " + MINUTOS_BLOQUEIO + " minutos.");
          return;
        }
        salvarBanco(banco);
        mostrarErro(erro, "Usuário ou senha incorretos.");
        return;
      }
      usuario.tentativasErradas = 0;
      usuario.loginBloqueadoAte = 0;
      salvarBanco(banco);
      if (usuario.bloqueado) {
        mostrarErro(erro, "Esta conta foi bloqueada pela equipe. Fale com o suporte.");
        return;
      }
      entrarComo(usuario.id);
      window.location.href = usuario.personagemId ? "missoes.html" : "personagens.html";
    });
  });
})();
