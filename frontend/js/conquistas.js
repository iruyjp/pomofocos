(async () => {
  try {
    const [u, cs, ss] = await Promise.all([
      apiPomo("/auth/perfil"),
      apiPomo("/jogador/conquistas"),
      apiPomo("/sessoes")
    ]);
    const $ = (id) => document.getElementById(id);
    const set = (id, v) => { $(id).textContent = v; };

    // Lista de conquistas
    const done = cs.filter((c) => c.usuarios.length).length;
    for (const c of cs) {
      const li = document.createElement("li");
      li.className = "cartao conquista";
      li.textContent = (c.usuarios.length ? "🏆 " : "🔒 ") + c.nome + " — " + c.descricao;
      $("lista-conquistas").append(li);
    }
    set("resumo-conquistas", done + " DE " + cs.length + " DESBLOQUEADAS");
    set("porcentagem-conquistas", Math.round((100 * done) / (cs.length || 1)) + "%");

    // Nível: mesma progressão do servidor (100 XP para o nível 2, +50 a cada nível)
    const nivel = u.nivel || 1;
    const inicioNivel = 100 * (nivel - 1) + 25 * (nivel - 1) * (nivel - 2);
    const meta = 100 + 50 * (nivel - 1);
    const noNivel = Math.min(meta, Math.max(0, u.xp - inicioNivel));
    const pct = Math.round((100 * noNivel) / meta);
    set("level", "LEVEL " + nivel);
    set("xp-level", noNivel + "/" + meta + " XP");
    $("barra-level").style.width = pct + "%";
    set("falta-nivel", pct + "% PARA O NÍVEL " + (nivel + 1));

    // Métricas
    const ended = ss.filter((s) => ["concluida", "interrompida"].includes(s.estado));
    set("metrica-sessoes", ended.length);
    set("metrica-minutos", Math.floor(ended.reduce((a, s) => a + s.focoSegundos, 0) / 60));
    set("metrica-conclusao", Math.round((100 * ended.filter((s) => s.estado === "concluida").length) / (ended.length || 1)) + "%");
    set("metrica-sequencia", u.streak + " DIAS");

    // Gráfico: minutos de foco em cada um dos últimos 7 dias
    const diaKey = (d) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    const letras = ["D", "S", "T", "Q", "Q", "S", "S"];
    const dias = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dias.push({ key: diaKey(d), letra: letras[d.getDay()], min: 0 });
    }
    for (const s of ended) {
      if (!s.finalizadaEm) continue;
      const dia = dias.find((x) => x.key === diaKey(new Date(s.finalizadaEm)));
      if (dia) dia.min += s.focoSegundos / 60;
    }
    const max = Math.max(1, ...dias.map((d) => d.min));
    const barras = $("barras-dias");
    barras.replaceChildren();
    for (const d of dias) {
      const li = document.createElement("li");
      li.title = Math.round(d.min) + " min";
      const barra = document.createElement("i");
      barra.style.setProperty("--v", (d.min / max).toFixed(3));
      const letra = document.createElement("b");
      letra.textContent = d.letra;
      li.append(barra, letra);
      barras.append(li);
    }
  } catch (e) {
    mostrarAviso("ERRO", e.message, "erro");
  }
})();
