/* =====================================================
   GOOGLE.JS — Entrar / cadastrar com o Google (RF19)
   Usa o Google Identity Services (botão oficial do Google).

   Como funciona:
   - O Google devolve um "token de identidade" (JWT) com o
     id da conta Google (sub), e-mail e nome.
   - Se já existe conta com esse id Google → entra.
   - Se existe conta com o mesmo e-mail → VINCULA o Google
     a essa conta e entra (a pessoa não perde o progresso).
   - Se não existe → cria a conta zerada e vai escolher o
     personagem (etapa 2).
   IMPORTANTE: no sistema real o backend precisa CONFERIR a
   assinatura do token com a biblioteca google-auth-library
   antes de confiar nele. Aqui, sem servidor, só lemos os dados.
   ===================================================== */

function lerTokenGoogle(token) {
  var parte = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  var json = decodeURIComponent(atob(parte).split("").map(function (c) {
    return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
  }).join(""));
  return JSON.parse(json);
}

/* Cria um nome de usuário a partir do e-mail (ex.: mari.souza → mari.souza2) */
function usuarioLivre(banco, email) {
  var base = email.split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 16) || "jogador";
  if (base.length < 3) base = base + "123";
  var candidato = base;
  var numero = 2;
  while (banco.usuarios.some(function (u) { return u.usuario === candidato; })) {
    candidato = base + numero;
    numero += 1;
  }
  return candidato;
}

function entrarComGoogle(resposta, elementoErro) {
  var dados = lerTokenGoogle(resposta.credential);
  if (!dados.email || dados.email_verified === false) {
    mostrarErro(elementoErro, "Sua conta Google precisa ter um e-mail confirmado.");
    return;
  }

  var banco = lerBanco();
  var email = dados.email.toLowerCase();
  var usuario = banco.usuarios.find(function (u) { return u.googleId === dados.sub; });
  var vinculou = false;

  if (!usuario) {
    usuario = banco.usuarios.find(function (u) { return u.email === email; });
    if (usuario) {
      usuario.googleId = dados.sub;   // vincula o Google à conta existente
      vinculou = true;
    }
  }

  if (!usuario) {
    usuario = criarUsuario(banco, {
      nome: dados.name || email.split("@")[0],
      email: email,
      usuario: usuarioLivre(banco, email),
      sal: null,
      senhaHash: null   // conta só com Google (pode criar senha em "Esqueci minha senha")
    });
    usuario.googleId = dados.sub;
  }

  if (usuario.bloqueado) {
    salvarBanco(banco);
    mostrarErro(elementoErro, "Esta conta foi bloqueada pela equipe. Fale com o suporte.");
    return;
  }

  salvarBanco(banco);
  entrarComo(usuario.id);
  var destino = usuario.personagemId ? "missoes.html" : "personagens.html";
  window.location.href = destino + (vinculou ? "?aviso=google" : "");
}

/* Logo "G" do Google em 4 cores (SVG oficial do botão de login) */
var ICONE_GOOGLE = '<svg class="icone-google" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';

/* Coloca o botão do Google dentro do elemento indicado */
function configurarBotaoGoogle(idDoContainer, elementoErro) {
  var container = document.getElementById(idDoContainer);
  if (!container) return;

  var podeUsar = CONFIG.googleClientId && location.protocol !== "file:";

  // Sem configuração: botão que explica o que falta
  if (!podeUsar) {
    var botao = document.createElement("button");
    botao.type = "button";
    botao.className = "botao-google";
    botao.innerHTML = ICONE_GOOGLE + ' Continuar com o Google';
    botao.addEventListener("click", function () {
      mostrarAviso(
        "GOOGLE NÃO CONFIGURADO",
        location.protocol === "file:"
          ? "Abra o app por um endereço http (ex.: Live Server) e coloque o ID do Google em js/config.js."
          : "Coloque o ID do cliente OAuth do Google em js/config.js (veja o LEIA-ME).",
        "erro"
      );
    });
    container.appendChild(botao);
    return;
  }

  // Com configuração: carrega o botão oficial do Google
  var script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  script.onload = function () {
    google.accounts.id.initialize({
      client_id: CONFIG.googleClientId,
      callback: function (resposta) { entrarComGoogle(resposta, elementoErro); }
    });
    google.accounts.id.renderButton(container, {
      theme: "filled_black",
      size: "large",
      shape: "rectangular",
      text: "continue_with",
      width: Math.min(container.clientWidth || 310, 400),
      locale: "pt-BR"
    });
  };
  script.onerror = function () {
    mostrarErro(elementoErro, "Não foi possível falar com o Google agora. Entre com usuário e senha.");
  };
  document.head.appendChild(script);
}
