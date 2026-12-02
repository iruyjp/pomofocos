# Banco de dados — etapa 02

## Implantação em desenvolvimento
Configure DATABASE_URL no .env. Execute na pasta backend:
```sh
npm install
npx prisma validate
npx prisma migrate dev --name etapa_02 --create-only
```
Antes de aplicar, acrescente o conteúdo de constraints.sql ao final do migration.sql recém-gerado (uma única vez). Revise a migration, especialmente se já houver dados: sessões antigas fora das durações aprovadas e missões antigas com faixas precisam de uma estratégia de migração explícita. Não aceite reset de banco com dados importantes.
```sh
npx prisma migrate dev
npx prisma generate
node prisma/seed.js
npm run build
```
Versione a migration gerada e use prisma migrate deploy nos demais ambientes. A migration ainda precisa ser gerada e testada em PostgreSQL; não use db push como substituto das restrições SQL.

## Decisões
- Duração de foco: 25/50/75/100 minutos; pausas não contam para XP. Pausas de 5–15 minutos.
- Missao representa o monstro; não duplicamos a entidade. Código estável identifica slime, golem, dragao e lich.
- Administrador opcional para permitir catálogo inicial sem criar credenciais padrão.
- Personagem e Conquista têm estrutura inicial; catálogo e critérios aguardam validação das telas.
- TokenRedefinicao armazena hash do token, não o token em claro.
- Seed idempotente, não sobrescreve edições administrativas.
- XP parcial a partir de 50%, bônus de missão 20%, streak 5% por dia até 50%, níveis contínuos.
- Lich exige três missões distintas concluídas no mesmo dia. Definir fuso horário de referência antes da implementação.
- A API deverá validar propriedade da tarefa, tempo efetivo, transições, missão ativa e desbloqueio do chefe. Finalização, XP e inventário devem ocorrer em uma transação idempotente. A sessão pausada continua ativa. Não confiar em XP ou tempo informado pelo cliente.
- Ainda não implementadas as regras transacionais, autenticação, recuperação de senha ou catálogo de personagens/conquistas. O endpoint legado é mock.
