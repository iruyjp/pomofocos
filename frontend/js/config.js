/* =====================================================
   CONFIG.JS
   Configurações que mudam de um ambiente para outro.

   LOGIN COM GOOGLE (RF19 / ator A06):
   1. Acesse https://console.cloud.google.com → APIs e serviços
      → Credenciais → Criar credenciais → ID do cliente OAuth
      → Tipo: Aplicativo da Web.
   2. Em "Origens JavaScript autorizadas" coloque o endereço
      onde o app roda, por exemplo:
        http://localhost:5500   (Live Server do VS Code)
        https://pomofocos.vercel.app   (produção)
   3. Copie o "ID do cliente" e cole abaixo, entre as aspas.

   Sem o ID, o botão do Google aparece, mas avisa que o
   login com Google ainda não foi configurado. O login por
   e-mail e senha continua funcionando (mitigação do RMMM).
   ===================================================== */

var CONFIG = {
  googleClientId: ""
};
