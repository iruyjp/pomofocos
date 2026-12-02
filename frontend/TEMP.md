# Front-end temporário
Branch feature/frontend-temp. Não substituir o deploy de produção.
Com PostgreSQL e backend configurados conforme backend/prisma/README.md e AUTH.md, execute npm run dev no backend. No frontend: npm install, copie .env.example para .env, npm run dev. Abra o endereço informado pelo Vite. Configure CORS_ORIGIN no backend para a origem exata do Vite. Para deploy de preview, use uma API HTTPS acessível e CORS correspondente.
Interface de teste: cadastro, login, perfil, foco livre/missões, pausa/retomada, conclusão/desistência, tarefas, inventário e conquistas. Não simula dados. Catálogo de conquistas depende do backend. Sem recuperação de senha, seleção de personagem, administração ou gráficos nesta versão. Não reproduz fielmente Figma. Build e testes não executados.
