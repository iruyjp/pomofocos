# Autenticação
Após aplicar as migrations da etapa 02 e gerar uma migration para tokenVersao, execute prisma generate, npm run build e npm run dev. Configure JWT_SECRET com 32 bytes aleatórios (node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"). Nunca versione o .env.
 
Rotas sob /api/auth:
- POST /cadastro {nome,email,senha}: 201, perfil sem hash.
- POST /login {email,senha}: 200, token JWT de 1h e perfil.
- GET /perfil: Bearer token.
- PATCH /perfil {nome}: Bearer token.
- POST /recuperar-senha {email}: 202; requer serviço de email.
- POST /redefinir-senha {token,senha}: 204; token de uso único, 30 minutos, invalida JWT anteriores.

RESET_MAIL_WEBHOOK deve apontar para um serviço confiável HTTPS que aceite POST JSON {to,resetUrl} e Authorization Bearer RESET_MAIL_KEY e efetivamente envie o email. RESET_FRONTEND_URL deve apontar para a tela de redefinição. Sem configuração, recuperação retorna 503. Não há provedor implantado neste PR.

Teste cadastro, email duplicado, login inválido, bloqueio, token expirado, perfil sem token, reset expirado/reutilizado e invalidação de JWT. Teste também concorrência no reset. Rate limit local de 10 POST/min/IP; em produção usar armazenamento compartilhado e configurar proxy confiável. HTTPS obrigatório em produção. A rota mock de sessões foi desativada até implementação persistente. Administração e edição de email não fazem parte deste PR. Não foi executado build nem teste de integração.
