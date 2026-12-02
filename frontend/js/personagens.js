(async function(){
const token=sessionStorage.getItem("pomoToken");
if(!token){location.replace("index.html");return;}
const lista=document.getElementById("lista-personagens"),btn=document.getElementById("botao-confirmar"),modelo=document.getElementById("modelo-personagem");
btn.disabled=true;
try{
const [usuario,catalogo]=await Promise.all([apiPomo("/auth/perfil"),apiPomo("/jogador/personagens")]);
if(!catalogo.length){mostrarAviso("CATÁLOGO INDISPONÍVEL","O banco ainda não possui personagens cadastrados.","erro");return;}
let escolhido=usuario.personagemId||catalogo[0].id;
function desenhar(){lista.replaceChildren();for(const p of catalogo){const item=modelo.content.firstElementChild.cloneNode(true);const visual=PERSONAGENS.find(x=>x.id===p.id)||{};item.querySelector("img").src=p.imagem||visual.imagem||"";item.querySelector("img").alt=p.nome;item.querySelector(".nome").textContent=p.nome;item.querySelector(".classe").textContent=visual.classe||"Personagem";item.querySelector(".descricao").textContent=visual.descricao||"";item.classList.toggle("selecionado",p.id===escolhido);item.querySelector(".marcador-selecao").textContent=p.id===escolhido?"✓":"";item.onclick=()=>{escolhido=p.id;desenhar();};lista.append(item);}}
desenhar();btn.disabled=false;btn.onclick=async()=>{btn.disabled=true;try{await apiPomo("/jogador/personagem","PATCH",{id:escolhido});location.href="missoes.html";}catch(e){mostrarAviso("ERRO",e.message,"erro");btn.disabled=false;}};
}catch(e){mostrarAviso("ERRO AO CARREGAR",e.message,"erro");}
})();