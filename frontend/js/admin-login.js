/* =====================================================
   ADMIN-LOGIN.JS — RF20
   1) e-mail + senha da tabela "administradores"
      (5 erros = bloqueio de 15 minutos)
   2) código de 6 dígitos (2FA). Sem servidor, o código é
      gerado aqui e mostrado na tela. No sistema real ele
      vem do app autenticador (TOTP) e é conferido no backend.
   Todo login (certo ou errado) vai para a auditoria.
   ===================================================== */

(function () {
  if (adminLogado()) {
    window.location.replace("admin-painel.html");
    return;
  }

  var etapaSenha = document.getElementById("etapa-senha");
  var etapaCodigo = document.getElementById("etapa-codigo");
  var erroAdmin = document.getElementById("erro-admin");
  var erroCodigo = document.getElementById("erro-codigo");
  var digitos = etapaCodigo.querySelectorAll(".digito-codigo");
  var codigoEsperado = null;
  var emailAdmin = null;

  etapaSenha.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var email = document.getElementById("campo-email-admin").value.trim().toLowerCase();
    var senha = document.getElementById("campo-senha-admin").value;
    var banco = lerBanco();
    var admin = banco.administradores.find(function (a) { return a.email === email; });

    if (admin && admin.bloqueadoAte > Date.now()) {
      var minutos = Math.ceil((admin.bloqueadoAte - Date.now()) / 60000);
      return mostrarErro(erroAdmin, "Acesso bloqueado. Tente de novo em " + minutos + " min.");
    }

    var hashPromessa = admin ? gerarHashDaSenha(admin.sal, senha) : Promise.resolve("");
    hashPromessa.then(function (hash) {
      if (!admin || hash !== admin.senhaHash) {
        if (admin) {
          admin.tentativasErradas += 1;
          if (admin.tentativasErradas >= 5) {
            admin.bloqueadoAte = Date.now() + 15 * 60 * 1000;
            admin.tentativasErradas = 0;
          }
        }
        registrarAuditoria(banco, email || "desconhecido", "LOGIN_FALHOU", "painel");
        salvarBanco(banco);
        return mostrarErro(erroAdmin, "E-mail ou senha incorretos.");
      }

      admin.tentativasErradas = 0;
      salvarBanco(banco);
      emailAdmin = admin.email;
      codigoEsperado = String(Math.floor(100000 + Math.random() * 900000));
      document.getElementById("codigo-2fa").textContent = codigoEsperado;
      mostrarErro(erroAdmin, "");
      etapaSenha.classList.add("escondido");
      etapaCodigo.classList.remove("escondido");
      digitos[0].focus();
    });
  });

  etapaCodigo.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var digitado = Array.from(digitos).map(function (d) { return d.value; }).join("");
    var banco = lerBanco();

    if (digitado !== codigoEsperado) {
      registrarAuditoria(banco, emailAdmin, "2FA_FALHOU", "painel");
      salvarBanco(banco);
      return mostrarErro(erroCodigo, "Código incorreto.");
    }

    registrarAuditoria(banco, emailAdmin, "LOGIN_2FA_OK", "painel");
    salvarBanco(banco);
    entrarComoAdmin(emailAdmin);
    window.location.href = "admin-painel.html";
  });

  document.getElementById("voltar-etapa-senha").addEventListener("click", function () {
    etapaCodigo.classList.add("escondido");
    etapaSenha.classList.remove("escondido");
  });

  // Cada dígito pula para o próximo campo
  digitos.forEach(function (campo, posicao) {
    campo.addEventListener("input", function () {
      campo.value = campo.value.replace(/\D/g, "");
      if (campo.value && digitos[posicao + 1]) digitos[posicao + 1].focus();
    });
    campo.addEventListener("keydown", function (evento) {
      if (evento.key === "Backspace" && !campo.value && digitos[posicao - 1]) digitos[posicao - 1].focus();
    });
  });
})();
