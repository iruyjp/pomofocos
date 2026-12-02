/* =====================================================
   ARMAZENAMENTO.JS
   O "banco de dados" do PomoFócos.
   Enquanto não existe servidor (Node + Prisma, como diz o
   documento), tudo fica salvo no localStorage do navegador.
   Quando o backend existir, basta trocar as funções deste
   arquivo por chamadas à API — as telas não mudam.
   ===================================================== */

var CHAVE_BANCO = "pomofocos-banco-v1";
var CHAVE_LOGIN = "pomofocos-usuario-logado";
var CHAVE_ADMIN = "pomofocos-admin-logado";

/* -----------------------------------------------------
   1. DADOS INICIAIS
   O sistema começa vazio: nenhum usuário, nenhuma sessão.
   Só existem as missões (monstros), as recompensas e a
   conta do administrador (criada pela equipe).
   ----------------------------------------------------- */
function criarBancoInicial() {
  return {
    versao: 1,
    proximoId: 1,
    usuarios: [],
    tarefas: [],
    sessoes: [],
    auditoria: [],

    // Conta da equipe. Senha: PomoFocos@2026 (troque em produção!)
    administradores: [
      {
        id: "adm-1",
        email: "admin@pomofocos.app",
        sal: "pomofocos-admin",
        senhaHash: "1e3406bd355d031a2552b23be35f0421fb1979e52269a62cdac67ee0563c173b",
        tentativasErradas: 0,
        bloqueadoAte: 0
      }
    ],

    // Monstros (RF12 / RF20). "matiz" muda a cor do slime.
    missoes: [
      { id: "m1", nome: "Slime da distração", nivelMinimo: 1, matiz: 0, status: "PUBLICADA" },
      { id: "m2", nome: "Slime da procrastinação", nivelMinimo: 3, matiz: 110, status: "PUBLICADA" },
      { id: "m3", nome: "Slime do celular", nivelMinimo: 5, matiz: 200, status: "PUBLICADA" },
      { id: "m4", nome: "Rei Slime da preguiça", nivelMinimo: 8, matiz: 300, status: "PUBLICADA" }
    ],

    // Recompensas por nível (regra: "conforme sobe de nível,
    // adquire uma recompensa"). A poção vem de cada missão vencida.
    recompensas: [
      { id: "pocao", nome: "Poção de foco", emoji: "🧪", nivel: 0, descricao: "Ganha a cada missão concluída. Consumível guardado na sua mochila." },
      { id: "espada", nome: "Espada", emoji: "⚔️", nivel: 2, descricao: "Recompensa do nível 2. Corta distrações pela raiz." },
      { id: "escudo", nome: "Escudo", emoji: "🛡️", nivel: 3, descricao: "Recompensa do nível 3. Bloqueia notificações inúteis." },
      { id: "grimorio", nome: "Grimório", emoji: "📖", nivel: 4, descricao: "Recompensa do nível 4. Guarda o saber das suas missões." },
      { id: "anel", nome: "Anel", emoji: "💍", nivel: 5, descricao: "Recompensa do nível 5. Brilha com a sua constância." },
      { id: "arco", nome: "Arco", emoji: "🏹", nivel: 6, descricao: "Recompensa do nível 6. Mira certeira nas tarefas." },
      { id: "cristal", nome: "Cristal", emoji: "💎", nivel: 7, descricao: "Recompensa do nível 7. Energia pura de foco." },
      { id: "elmo", nome: "Elmo", emoji: "⛑️", nivel: 8, descricao: "Recompensa do nível 8. Protege a mente cansada." },
      { id: "coroa", nome: "Coroa", emoji: "👑", nivel: 9, descricao: "Recompensa do nível 9. Para quem domina o próprio tempo." }
    ]
  };
}

/* -----------------------------------------------------
   2. LER E SALVAR
   ----------------------------------------------------- */
function lerBanco() {
  try {
    var texto = localStorage.getItem(CHAVE_BANCO);
    if (texto) return JSON.parse(texto);
  } catch (erro) {
    console.warn("Não foi possível ler os dados salvos:", erro);
  }
  var banco = criarBancoInicial();
  salvarBanco(banco);
  return banco;
}

function salvarBanco(banco) {
  localStorage.setItem(CHAVE_BANCO, JSON.stringify(banco));
}

function gerarId(banco, prefixo) {
  var id = prefixo + "-" + banco.proximoId;
  banco.proximoId += 1;
  return id;
}

/* -----------------------------------------------------
   3. SENHAS
   A senha nunca é guardada: guardamos só um "hash"
   SHA-256 de (sal + senha). No servidor real use bcrypt.
   ----------------------------------------------------- */
function gerarSal() {
  var bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}

function gerarHashDaSenha(sal, senha) {
  var dados = new TextEncoder().encode(sal + ":" + senha);
  return crypto.subtle.digest("SHA-256", dados).then(function (resultado) {
    return Array.from(new Uint8Array(resultado), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  });
}

/* -----------------------------------------------------
   4. USUÁRIO LOGADO
   ----------------------------------------------------- */
function idDoUsuarioLogado() {
  return localStorage.getItem(CHAVE_LOGIN);
}

function entrarComo(idUsuario) {
  localStorage.setItem(CHAVE_LOGIN, idUsuario);
}

function sairDaConta() {
  localStorage.removeItem(CHAVE_LOGIN);
}

function buscarUsuario(banco, idUsuario) {
  return banco.usuarios.find(function (u) { return u.id === idUsuario; }) || null;
}

/* -----------------------------------------------------
   5. ADMINISTRADOR LOGADO (expira em 30 min sem uso)
   ----------------------------------------------------- */
var MINUTOS_SESSAO_ADMIN = 30;

function adminLogado() {
  try {
    var dados = JSON.parse(sessionStorage.getItem(CHAVE_ADMIN));
    if (dados && dados.expiraEm > Date.now()) {
      dados.expiraEm = Date.now() + MINUTOS_SESSAO_ADMIN * 60 * 1000;
      sessionStorage.setItem(CHAVE_ADMIN, JSON.stringify(dados));
      return dados;
    }
  } catch (erro) { /* sem sessão */ }
  sessionStorage.removeItem(CHAVE_ADMIN);
  return null;
}

function entrarComoAdmin(email) {
  sessionStorage.setItem(CHAVE_ADMIN, JSON.stringify({
    email: email,
    expiraEm: Date.now() + MINUTOS_SESSAO_ADMIN * 60 * 1000
  }));
}

function sairDoAdmin() {
  sessionStorage.removeItem(CHAVE_ADMIN);
}

/* -----------------------------------------------------
   6. AUDITORIA (RF27) — só inclui, nunca edita nem apaga
   ----------------------------------------------------- */
function registrarAuditoria(banco, admin, acao, alvo) {
  banco.auditoria.unshift({
    quando: Date.now(),
    admin: admin,
    acao: acao,
    alvo: alvo || "—"
  });
}
