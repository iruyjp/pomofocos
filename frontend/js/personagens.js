(async function () {
  const token = sessionStorage.getItem("pomoToken");
  if (!token) { location.replace("index.html"); return; }

  const lista = document.getElementById("lista-personagens");
  const btn = document.getElementById("botao-confirmar");
  const modelo = document.getElementById("modelo-personagem");
  btn.disabled = true;

  try {
    const [usuario, catalogo] = await Promise.all([apiPomo("/auth/perfil"), apiPomo("/jogador/personagens")]);
    if (!catalogo.length) {
      mostrarAviso("CATÁLOGO INDISPONÍVEL", "O banco ainda não possui personagens cadastrados.", "erro");
      return;
    }

    const nivelUsuario = usuario.nivel || 1;
    const visualDe = (p) => PERSONAGENS.find((x) => x.id === p.id) || {};
    // Regra 9: personagens com nível mínimo maior que o do jogador ficam bloqueados.
    const liberado = (p) => nivelUsuario >= (visualDe(p).nivel || 1);
    const ordem = (p) => { const i = PERSONAGENS.findIndex((x) => x.id === p.id); return i < 0 ? 999 : i; };
    catalogo.sort((a, b) => ordem(a) - ordem(b));

    let escolhido = usuario.personagemId;
    if (!catalogo.some((p) => p.id === escolhido && liberado(p))) {
      escolhido = (catalogo.find(liberado) || catalogo[0]).id;
    }

    function desenhar() {
      lista.replaceChildren();
      for (const p of catalogo) {
        const item = modelo.content.firstElementChild.cloneNode(true);
        const visual = visualDe(p);
        const aberto = liberado(p);
        const img = item.querySelector("img");
        img.src = p.imagem || visual.imagem || "";
        img.alt = p.nome;
        item.querySelector(".nome").textContent = visual.nome || p.nome;
        item.querySelector(".classe").textContent = visual.classe || "Personagem";
        item.querySelector(".descricao").textContent = aberto
          ? (visual.descricao || "")
          : "Libera no nível " + visual.nivel + ".";
        item.classList.toggle("selecionado", p.id === escolhido);
        item.classList.toggle("bloqueado", !aberto);
        item.querySelector(".marcador-selecao").textContent =
          !aberto ? "🔒" : p.id === escolhido ? "✓" : "";
        if (aberto) item.onclick = () => { escolhido = p.id; desenhar(); };
        lista.append(item);
      }
    }

    desenhar();
    btn.disabled = false;
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        await apiPomo("/jogador/personagem", "PATCH", { id: escolhido });
        location.href = "missoes.html";
      } catch (e) {
        mostrarAviso("ERRO", e.message, "erro");
        btn.disabled = false;
      }
    };
  } catch (e) {
    mostrarAviso("ERRO AO CARREGAR", e.message, "erro");
  }
})();
