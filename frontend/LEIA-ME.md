# PomoFócos — sistema funcionando

O app segue o **Documento de Requisitos (DRPS)** atualizado, que está na pasta `documento/`. O app agora **funciona de verdade**: cria conta, salva tudo e começa **zerado** (nível 1, 0 XP, mochila vazia, estatísticas em zero). XP, nível, itens e estatísticas só mudam quando você conclui ou desiste de uma missão.

## Como abrir

Abra o `index.html` no navegador (Chrome ou Edge). Se o navegador bloquear o salvamento ao abrir direto do arquivo, use a extensão **Live Server** do VS Code.

Os dados ficam salvos **no navegador deste computador** (localStorage), porque ainda não existe servidor. Os arquivos `js/armazenamento.js` e `js/jogo.js` foram feitos para serem trocados pela API (Node + Prisma, como no documento) sem mexer nas telas.

## Estrutura

```
*.html             → uma tela por arquivo
css/base.css       → cores, fontes e componentes comuns (botão voltar, janelas, avisos…)
css/<tela>.css     → estilo de cada tela
js/config.js       → configurações (ID do Google)
js/google.js       → entrar/cadastrar com o Google (RF19)
js/armazenamento.js→ "banco de dados" (contas, tarefas, sessões, missões, auditoria)
js/jogo.js         → regras de negócio (XP, nível, recompensas, conquistas, pausas)
js/comum.js        → voltar, proteção de páginas, avisos, janelas, notificações
js/<tela>.js       → comportamento de cada tela
img/  fontes/      → imagens e fontes (funcionam sem internet)
```

## Fluxo

Login → Cadastro (etapa 1) → Personagem (etapa 2) → Missões (etapa 3) → Foco → Vitória → Descanso → Missões

- **Sem a barra falsa do celular** (hora, sinal, wi-fi e bateria): o próprio celular já mostra isso.
- **Toda tela tem o botão ‹ (voltar)**, menos o login, que é a primeira tela.
- **Navegação em todas as telas do jogo:** MISSÕES · FOCO · INVENTÁRIO · CONQUISTAS.
- **Desistir de uma missão leva direto às estatísticas** (Conquistas), com o aviso da sessão interrompida.
- **Perfil:** clique na marca **POMOFÓCOS**. Lá ficam as notificações, a troca de senha, o download dos dados, a exclusão da conta e o botão de sair.
- **Sair do PomoFócos (RF18):** o botão vermelho com a seta (canto superior direito de todas as telas do jogo) pede confirmação e volta para o login. Se houver uma batalha em andamento, sair conta como desistência: a sessão é interrompida e você perde 10 XP (o XP nunca fica negativo).

## Login com Google (RF19)

Os botões **Continuar com o Google** estão no login e no cadastro, com o logo “G” colorido do Google. Se o e-mail da conta Google já tiver uma conta no PomoFócos, o Google é **vinculado** a ela, sem perder o progresso. Se não tiver, uma conta nova é criada, zerada.

Para funcionar de verdade:
1. No Google Cloud Console, crie um **ID do cliente OAuth** do tipo **Aplicativo da Web**.
2. Em **Origens JavaScript autorizadas**, coloque o endereço do app, por exemplo `http://localhost:5500` (Live Server) ou o endereço do Vercel.
3. Cole o ID em `js/config.js` → `googleClientId`.
4. Abra o app por esse endereço `http://…`. O Google não funciona abrindo o arquivo direto (`file://`).

Sem o ID, o botão aparece, mas avisa que o login com Google não foi configurado. O login por usuário e senha continua funcionando, que é a mitigação prevista na gestão de riscos (RMMM).

No sistema final, o backend precisa **conferir o token do Google** com a biblioteca `google-auth-library` antes de aceitar o login.

## Regras do documento (seção 4.3) aplicadas

| Regra | Onde |
|---|---|
| Escolher personagem de início | personagens.html |
| Escolher tarefa (criar, editar, excluir — RF02) | missoes.html |
| Tempo de 25 a 100 min (RF13) | missoes.html |
| 10 XP a cada 25 min concluídos | jogo.js → `xpDaSessao` |
| Só sessão concluída gera XP; desistir tira 10 XP | jogo.js → `concluirSessao` / `interromperSessao` |
| 100 XP = 1 nível; cada nível dá uma recompensa | jogo.js + inventário |
| A cada 10 níveis libera personagem (Cavaleira no 10, Nyx no 20) | jogo.js → `PERSONAGENS` |
| Não pode ter duas sessões ativas | missoes.js (janela "Batalha em andamento") |
| Sequência diária só sobe com sessão concluída | jogo.js |
| Pausa de 5 min; pausa longa de 15–30 min após 4 blocos | descanso.html |
| Cronômetro em tempo real que não se perde ao fechar o app (RF04) | foco.js |
| Notificação e som ao terminar (RF10) | foco.js / descanso.js / perfil |
| Recuperar senha (RF11) | recuperar-senha.html |
| Conta bloqueada não entra (RF14) | login.js |
| 5 senhas erradas = login bloqueado por 15 min (RMMM) | login.js e admin-login.js |
| Alerta de início e de fim da sessão (ator A02) | foco.js |
| Animação ao subir de nível (T10) | vitoria.js |

## Área da equipe (não tem link no app)

Endereço: `admin-login.html`
E-mail: **admin@pomofocos.app** · Senha: **PomoFocos@2026** (troquem antes de publicar)

No painel, os dados mostrados são os reais:

- relatórios por período, RF16 e RF17 (usuários ativos, sessões concluídas e interrompidas, abandono, missões);
- usuários, RF14 e RF15: bloquear, desbloquear, resetar XP e excluir (cada ação pede motivo);
- missões, RF21: criar, editar, arquivar e excluir (testes T05, T06 e T07);
- recompensas, RF22: cadastrar, editar e excluir os itens de cada nível;
- regras de recompensa, RF23: XP por bloco, penalidade, XP por nível e pausa curta (com botão para voltar aos valores do documento);
- auditoria, RF27: tudo o que a equipe fez.

## "Modo de demonstração"

Sem servidor de e-mail, o **código da recuperação de senha** e o **código 2FA** aparecem na própria tela, numa caixa tracejada. No sistema real eles chegam por e-mail ou pelo app autenticador, e essa caixa deve ser removida.

## Para zerar tudo

No navegador, abra as ferramentas do desenvolvedor (F12) e vá em **Application → Local Storage**. Apague a chave `pomofocos-banco-v1`.

## Documento de requisitos (pasta `documento/`)

- `DRPS-PomoFocos-com-alteracoes.docx`: o documento com **os acréscimos marcados** (controle de alterações do Word). Revisem e aceitem ou recusem cada um.
- `DRPS-PomoFocos-final.docx` e `DRPS-PomoFocos-final.pdf`: a versão final, já sem marcações.

**Os diagramas (imagens) não foram redesenhados.** Ainda precisam receber o que foi acrescentado:
- casos de uso: Google, logout, pausar, desistir, perfil e as funções do administrador;
- classes e DER: `google_id`, `personagem`, `log_auditoria`, `regra_recompensa`.
