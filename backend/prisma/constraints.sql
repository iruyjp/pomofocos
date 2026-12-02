-- Apply once to the generated migration, before deploying it.
CREATE UNIQUE INDEX "SessaoFoco_uma_ativa_por_usuario" ON "SessaoFoco" ("usuarioId") WHERE "estado" IN ('em_andamento', 'pausada');
ALTER TABLE "SessaoFoco" ADD CONSTRAINT "sessao_duracao" CHECK ("duracaoMin" IN (25,50,75,100)), ADD CONSTRAINT "sessao_estado" CHECK ("estado" IN ('em_andamento','pausada','concluida','interrompida')), ADD CONSTRAINT "sessao_foco" CHECK ("focoSegundos" BETWEEN 0 AND "duracaoMin"*60), ADD CONSTRAINT "sessao_xp" CHECK ("xpGerado" >= 0);
ALTER TABLE "Configuracao" ADD CONSTRAINT "config_foco" CHECK ("tempoFoco" IN (25,50,75,100)), ADD CONSTRAINT "config_pausa" CHECK ("tempoPausa" BETWEEN 5 AND 15);
ALTER TABLE "Pausa" ADD CONSTRAINT "pausa_duracao" CHECK ("duracaoMin" BETWEEN 5 AND 15);
ALTER TABLE "Usuario" ADD CONSTRAINT "usuario_progresso" CHECK ("xp" >= 0 AND "nivel" >= 1 AND "streak" >= 0);
ALTER TABLE "ItemInventario" ADD CONSTRAINT "inventario_quantidade" CHECK ("quantidade" > 0);
ALTER TABLE "Missao" ADD CONSTRAINT "missao_duracao" CHECK ("duracaoMin" IN (25,50,75,100) AND "duracaoMax" = "duracaoMin");
CREATE UNIQUE INDEX "Pausa_uma_aberta_por_sessao" ON "Pausa" ("sessaoId") WHERE "finalizadaEm" IS NULL;
