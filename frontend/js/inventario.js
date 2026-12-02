/* =====================================================
   INVENTARIO.JS — tela 11 · Inventário (RF08)
   Grade 3 × 3 igual ao layout original: cada recompensa
   ocupa um espaço com emoji + nome. Recompensas que o
   jogador ainda não ganhou aparecem com cadeado, e os
   espaços que sobram ficam bloqueados.
   Dados: /jogador/missoes (catálogo) + /jogador/inventario.
   ===================================================== */

(async () => {
  const $ = (id) => document.getElementById(id);
  const grade = $("grade-itens");
  const nomeDestaque = $("nome-item-destaque");
  const descricaoDestaque = $("descricao-item-destaque");
  const selo = $("selo-item");
  const TOTAL_ESPACOS = 9;

  if (!sessionStorage.getItem("pomoToken")) { location.replace("index.html"); return; }

  nomeDestaque.textContent = "CARREGANDO INVENTÁRIO";
  descricaoDestaque.textContent = "Consultando o servidor...";

  // Emoji de cada recompensa, pelo nome (o servidor não guarda ícone)
  const EMOJIS = [
    [/po[cç][aã]o/i, "🧪"], [/espada/i, "⚔️"], [/escudo/i, "🛡️"], [/coroa/i, "👑"],
    [/grim[oó]rio|tomo|livro/i, "📖"], [/anel/i, "💍"], [/arco/i, "🏹"],
    [/cristal|gema/i, "💎"], [/elmo/i, "⛑️"], [/amuleto/i, "📿"], [/bota/i, "🥾"]
  ];
  const emojiDe = (nome) => (EMOJIS.find(([re]) => re.test(nome)) || [null, "🎁"])[1];
  const nomeCurto = (nome) => nome.split(" ")[0];

  try {
    const [itens, missoes] = await Promise.all([
      apiPomo("/jogador/inventario"),
      apiPomo("/jogador/missoes").catch(() => [])
    ]);
    if (!Array.isArray(itens)) throw new Error("Formato de inventário inválido");

    // Catálogo: recompensas das missões, na ordem das missões, mais itens que o
    // jogador já tem e que não estão em nenhuma missão ativa.
    const quantidade = new Map(itens.filter((i) => i.recompensa).map((i) => [i.recompensa.id, i.quantidade || 0]));
    const catalogo = [];
    const vistos = new Set();
    for (const m of missoes) {
      for (const r of m.recompensas || []) {
        if (vistos.has(r.id)) continue;
        vistos.add(r.id);
        catalogo.push({ ...r, missao: m.nome });
      }
    }
    for (const i of itens) {
      if (i.recompensa && !vistos.has(i.recompensa.id)) { vistos.add(i.recompensa.id); catalogo.push(i.recompensa); }
    }

    const ocupados = catalogo.filter((r) => quantidade.get(r.id) > 0).length;
    $("espacos-mochila").textContent = "MOCHILA · " + ocupados + "/" + TOTAL_ESPACOS + " ESPAÇOS OCUPADOS";

    function mostrarDetalhe(r) {
      const qtd = quantidade.get(r.id) || 0;
      if (qtd > 0) {
        nomeDestaque.textContent = (r.nome + (qtd > 1 ? " ×" + qtd : "")).toUpperCase();
        descricaoDestaque.textContent = "Recompensa " + (r.raridade || "") +
          (r.missao ? " de " + r.missao + "." : ".") + " Você tem " + qtd + (qtd > 1 ? " unidades." : " unidade.");
        selo.textContent = (r.raridade || "").toUpperCase();
        selo.classList.toggle("escondido", !r.raridade);
      } else {
        nomeDestaque.textContent = r.nome.toUpperCase() + " 🔒";
        descricaoDestaque.textContent = r.missao ? "Vença " + r.missao + " para ganhar." : "Conclua missões para ganhar.";
        selo.classList.add("escondido");
      }
    }

    grade.replaceChildren();
    let primeiroGanho = null;

    for (const r of catalogo.slice(0, TOTAL_ESPACOS)) {
      const qtd = quantidade.get(r.id) || 0;
      const tem = qtd > 0;
      const espaco = document.createElement("button");
      espaco.type = "button";
      espaco.className = "espaco-item" + (tem ? "" : " bloqueado");
      espaco.title = r.nome;

      const emoji = document.createElement("span");
      emoji.className = "emoji";
      emoji.textContent = tem ? emojiDe(r.nome) : "🔒";
      const nome = document.createElement("span");
      nome.className = "nome-item";
      nome.textContent = tem ? nomeCurto(r.nome) + (qtd > 1 ? " ×" + qtd : "") : "Bloqueado";

      espaco.append(emoji, nome);
      espaco.onclick = () => {
        grade.querySelectorAll(".espaco-item").forEach((e) => e.classList.remove("selecionado"));
        espaco.classList.add("selecionado");
        mostrarDetalhe(r);
      };
      grade.append(espaco);
      if (tem && !primeiroGanho) primeiroGanho = espaco;
    }

    // Espaços vazios até completar a grade 3 × 3
    for (let i = catalogo.length; i < TOTAL_ESPACOS; i++) {
      const vazio = document.createElement("button");
      vazio.type = "button";
      vazio.className = "espaco-item bloqueado";
      vazio.disabled = true;
      vazio.innerHTML = '<span class="emoji">🔒</span><span class="nome-item">Bloqueado</span>';
      grade.append(vazio);
    }

    if (primeiroGanho) {
      primeiroGanho.click();
    } else {
      nomeDestaque.textContent = "MOCHILA VAZIA";
      descricaoDestaque.textContent = "Conclua sua primeira missão para ganhar uma recompensa.";
      selo.classList.add("escondido");
    }
  } catch (e) {
    nomeDestaque.textContent = "NÃO FOI POSSÍVEL CARREGAR";
    descricaoDestaque.textContent = e.message;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "botao-contorno";
    b.textContent = "TENTAR NOVAMENTE";
    b.onclick = () => location.reload();
    grade.replaceChildren(b);
  }

  try {
    const u = await apiPomo("/auth/perfil");
    if (u) preencherPersonagem(u);
  } catch (e) {
    console.warn("Perfil:", e.message);
  }
})();
