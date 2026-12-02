/* =====================================================
   COMUM.JS
   Funções usadas por várias telas:
   proteger páginas, botão voltar, cartão do personagem,
   avisos, janelas de confirmação, som e notificações.
   ===================================================== */

/* -----------------------------------------------------
   1. PROTEÇÃO DAS PÁGINAS
   Páginas do jogo só abrem com alguém logado. Se a conta
   ainda não tem personagem, vai para a escolha (etapa 2).
   ----------------------------------------------------- */
function exigirLogin(opcoes) {
  opcoes = opcoes || {};
  var banco = lerBanco();
  var usuario = buscarUsuario(banco, idDoUsuarioLogado());

  if (!usuario || usuario.bloqueado) {
    sairDaConta();
    window.location.replace("index.html");
    return null;
  }
  if (opcoes.precisaPersonagem !== false && !usuario.personagemId) {
    window.location.replace("personagens.html");
    return null;
  }

  usuario.ultimoAcesso = Date.now();
  salvarBanco(banco);
  return { banco: banco, usuario: usuario };
}

/* Quem já está logado não precisa ver login/cadastro */
function redirecionarSeLogado() {
  var banco = lerBanco();
  var usuario = buscarUsuario(banco, idDoUsuarioLogado());
  if (usuario && !usuario.bloqueado) {
    window.location.replace(usuario.personagemId ? "missoes.html" : "personagens.html");
    return true;
  }
  return false;
}

/* -----------------------------------------------------
   2. BOTÃO VOLTAR
   Todo botão .botao-voltar tem data-voltar com a página
   de destino (sempre a tela "de cima" no fluxo).
   ----------------------------------------------------- */
function configurarBotaoVoltar() {
  document.querySelectorAll(".botao-voltar").forEach(function (botao) {
    botao.addEventListener("click", function () {
      var destino = botao.getAttribute("data-voltar");
      if (destino) window.location.href = destino;
      else history.back();
    });
  });
}

/* -----------------------------------------------------
   2b. SAIR DO POMOFÓCOS (RF18)
   Todo botão com data-sair pede confirmação antes de sair.
   Se houver batalha em andamento, sair conta como desistência:
   a sessão é interrompida e perde 10 XP (regra 4.3).
   ----------------------------------------------------- */
function pedirParaSair() {
  var banco = lerBanco();
  var idUsuario = idDoUsuarioLogado();
  var sessao = idUsuario ? sessaoAtiva(banco, idUsuario) : null;

  abrirJanela({
    icone: "🚪",
    titulo: "SAIR DO POMOFÓCOS?",
    texto: sessao
      ? "Você tem uma batalha em andamento. Se sair agora, ela será interrompida e o monstro escapa."
      : "Seu progresso fica salvo na sua conta. Para voltar, é só entrar de novo.",
    destaque: sessao ? "−" + REGRAS.penalidadeDesistencia + " XP" : null,
    detalhe: sessao ? "Sair com uma sessão ativa conta como desistência (o XP nunca fica negativo)." : null,
    confirmar: "SIM, SAIR",
    cancelar: "CONTINUAR AQUI",
    aoConfirmar: function () {
      if (sessao) {
        interromperSessao(banco, sessao);
        salvarBanco(banco);
      }
      sairDaConta();
      window.location.href = "index.html?aviso=saiu";
    }
  });
}

function configurarBotaoSair() {
  document.querySelectorAll("[data-sair]").forEach(function (botao) {
    botao.addEventListener("click", pedirParaSair);
  });
}

/* -----------------------------------------------------
   3. CARTÃO "PERSONAGEM ATIVO" (retrato, nível, XP)
   Preenche qualquer elemento com os data-atributos abaixo.
   ----------------------------------------------------- */
function preencherPersonagem(usuario, raiz) {
  raiz = raiz || document;
  var personagem = buscarPersonagem(usuario.personagemId);
  var nivel = nivelDoXp(usuario.xp);
  var xpNivel = xpDentroDoNivel(usuario.xp);

  raiz.querySelectorAll("[data-retrato]").forEach(function (img) {
    img.src = personagem.imagem;
    img.alt = personagem.nome;
  });
  raiz.querySelectorAll("[data-nome-personagem]").forEach(function (el) { el.textContent = personagem.nome; });
  raiz.querySelectorAll("[data-titulo-nivel]").forEach(function (el) { el.textContent = personagem.titulo + " · LV " + nivel; });
  raiz.querySelectorAll("[data-xp]").forEach(function (el) { el.textContent = xpNivel + "/" + REGRAS.xpPorNivel + " XP"; });
  raiz.querySelectorAll("[data-barra-xp]").forEach(function (el) { el.style.width = (xpNivel / REGRAS.xpPorNivel) * 100 + "%"; });
}

/* Cor do slime de cada missão */
function pintarMonstro(img, missao) {
  img.style.filter = missao.matiz ? "hue-rotate(" + missao.matiz + "deg)" : "";
  img.alt = missao.nome;
}

/* -----------------------------------------------------
   4. AVISO RÁPIDO (aparece no topo e some sozinho)
   ----------------------------------------------------- */
function mostrarAviso(titulo, texto, tipo) {
  var aviso = document.createElement("div");
  aviso.className = "aviso" + (tipo ? " aviso-" + tipo : "");
  aviso.setAttribute("role", "status");

  var forte = document.createElement("strong");
  forte.textContent = titulo;
  aviso.appendChild(forte);

  if (texto) {
    var p = document.createElement("p");
    p.textContent = texto;
    aviso.appendChild(p);
  }

  var fechar = document.createElement("button");
  fechar.type = "button";
  fechar.className = "fechar-aviso";
  fechar.setAttribute("aria-label", "Fechar aviso");
  fechar.textContent = "✕";
  fechar.addEventListener("click", function () { aviso.remove(); });
  aviso.appendChild(fechar);

  (document.querySelector(".tela-celular") || document.body).appendChild(aviso);
  setTimeout(function () { aviso.classList.add("saindo"); }, 6000);
  setTimeout(function () { aviso.remove(); }, 6500);
}

/* -----------------------------------------------------
   5. JANELA DE CONFIRMAÇÃO (mesmo visual da tela 08)
   opcoes: { icone, titulo, texto, destaque, detalhe,
             confirmar, cancelar, aoConfirmar, aoCancelar,
             campoMotivo, classe }
   ----------------------------------------------------- */
function abrirJanela(opcoes) {
  var tela = document.querySelector(".tela-celular") || document.body;

  var fundo = document.createElement("div");
  fundo.className = "janela-fundo";

  var janela = document.createElement("div");
  janela.className = "janela" + (opcoes.classe ? " " + opcoes.classe : "");
  janela.setAttribute("role", "dialog");
  janela.setAttribute("aria-modal", "true");

  function adicionar(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    janela.appendChild(el);
    return el;
  }

  if (opcoes.icone) adicionar("span", "janela-icone", opcoes.icone);
  adicionar("h2", "janela-titulo", opcoes.titulo);
  if (opcoes.texto) adicionar("p", "janela-texto", opcoes.texto);

  if (opcoes.destaque) {
    var caixa = adicionar("div", "janela-destaque");
    var forte = document.createElement("strong");
    forte.textContent = opcoes.destaque;
    caixa.appendChild(forte);
    if (opcoes.detalhe) {
      var p = document.createElement("p");
      p.textContent = opcoes.detalhe;
      caixa.appendChild(p);
    }
  }

  var campoMotivo = null;
  if (opcoes.campoMotivo) {
    var entrada = adicionar("div", "entrada");
    campoMotivo = document.createElement("input");
    campoMotivo.type = "text";
    campoMotivo.placeholder = opcoes.campoMotivo;
    entrada.appendChild(campoMotivo);
  }

  var botaoConfirmar = adicionar("button", "botao-principal", opcoes.confirmar || "CONFIRMAR");
  botaoConfirmar.type = "button";
  var botaoCancelar = adicionar("button", "botao-contorno", opcoes.cancelar || "CANCELAR");
  botaoCancelar.type = "button";

  function fechar() {
    fundo.remove();
    janela.remove();
  }

  botaoConfirmar.addEventListener("click", function () {
    if (campoMotivo && campoMotivo.value.trim() === "") {
      campoMotivo.focus();
      return;
    }
    fechar();
    if (opcoes.aoConfirmar) opcoes.aoConfirmar(campoMotivo ? campoMotivo.value.trim() : null);
  });

  botaoCancelar.addEventListener("click", function () {
    fechar();
    if (opcoes.aoCancelar) opcoes.aoCancelar();
  });

  tela.appendChild(fundo);
  tela.appendChild(janela);
  botaoConfirmar.focus();
  return fechar;
}

/* -----------------------------------------------------
   6. SOM E NOTIFICAÇÕES (RF10)
   ----------------------------------------------------- */
function pedirPermissaoDeNotificacao() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

function notificar(titulo, corpo) {
  if ("Notification" in window && Notification.permission === "granted") {
    try { new Notification(titulo, { body: corpo, icon: "img/slime-da-distracao.png" }); } catch (e) { /* alguns navegadores bloqueiam */ }
  }
}

function tocarSom() {
  try {
    var contexto = new (window.AudioContext || window.webkitAudioContext)();
    [523, 659, 784].forEach(function (frequencia, i) {
      var oscilador = contexto.createOscillator();
      var volume = contexto.createGain();
      oscilador.type = "square";
      oscilador.frequency.value = frequencia;
      volume.gain.value = 0.05;
      oscilador.connect(volume);
      volume.connect(contexto.destination);
      oscilador.start(contexto.currentTime + i * 0.15);
      oscilador.stop(contexto.currentTime + i * 0.15 + 0.12);
    });
  } catch (e) { /* sem som disponível */ }
}

/* -----------------------------------------------------
   7. UTILITÁRIOS
   ----------------------------------------------------- */
function formatarTempo(segundos) {
  return String(Math.floor(segundos / 60)).padStart(2, "0") + ":" + String(segundos % 60).padStart(2, "0");
}

function lerParametro(nome) {
  return new URLSearchParams(window.location.search).get(nome);
}

function mostrarErro(elemento, mensagem) {
  elemento.textContent = mensagem;
  elemento.classList.toggle("escondido", !mensagem);
}

document.addEventListener("DOMContentLoaded", configurarBotaoVoltar);
document.addEventListener("DOMContentLoaded", configurarBotaoSair);
