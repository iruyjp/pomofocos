# API PomoFocos
Base http://localhost:3333/api. JSON; Bearer JWT nas rotas protegidas. Consulte AUTH.md para autenticação.
 
| Método | Rota | Corpo |
|---|---|---|
| GET | /health | — |
| GET | /tarefas?status=pendente | — |
| POST | /tarefas | titulo, descricao?, status? |
| GET/PATCH/DELETE | /tarefas/:id | PATCH: titulo?, descricao?, status? |
| GET | /sessoes | — |
| POST | /sessoes | duracaoMin, tarefaId?, missaoId? |
| POST | /sessoes/:id/pausar | duracaoMin |
| POST | /sessoes/:id/retomar | — |
| POST | /sessoes/:id/concluir | — |
| POST | /sessoes/:id/interromper | — |
| GET | /jogador/missoes | — |
| GET | /jogador/inventario | — |
| GET | /jogador/personagens | — |
| PATCH | /jogador/personagem | id |
| GET | /jogador/conquistas | — |
| GET/PATCH | /jogador/configuracao | PATCH: tempoFoco?, tempoPausa?, som?, notificacoes? |
| GET | /jogador/dashboard | — |
| POST | /admin/login | email, senha |
| GET | /admin/usuarios | — |
| PATCH | /admin/usuarios/:id/bloqueio | bloqueado |
| GET | /admin/missoes | — |
| PATCH | /admin/missoes/:id | ativa |
| GET | /admin/recompensas | — |
| PATCH | /admin/recompensas/:id | nome, raridade |

Admin: configure ADMIN_EMAIL e ADMIN_PASSWORD temporariamente no ambiente e execute node prisma/create-admin.js. Remova as credenciais do ambiente depois. JWT administrativo tem audiência separada.
 
## Decisões e limites
- Fuso padrão America/Campo_Grande, configurável. Tempo calculado no servidor por relógio e pausas registradas; não comprova atenção real. Pausa manual pode terminar antes/depois da duração planejada.
- XP e recompensas são transacionais; bloqueio por usuário serializa operações de sessão. Lich é verificado ao iniciar. Repetição de conclusão não concede XP novamente.
- Personagens e conquistas têm consulta/seleção, mas catálogo e critérios de desbloqueio ainda não definidos. Administração de missões/recompensas limitada a consulta e edição, sem CRUD completo.
- Listas têm limites fixos, sem paginação. Dashboard retorna totais e 30 sessões recentes, sem agregação semanal.
- Frontend não integrado; Swagger e testes automatizados pendentes. Não usar em produção antes de validar.
 
## Validação
Em banco descartável, siga prisma/README.md, incluindo constraints.sql, gere migration com schema final, rode seed, prisma generate, npm run build e npm run dev. Teste isolamento entre usuários, concorrência de sessões, XP parcial, repetição de conclusão, pausas, virada de dia, Lich, tokens de usuário/admin, reset de senha e bloqueio. Não foi possível executar esses testes nesta entrega.
