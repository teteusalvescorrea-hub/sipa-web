// 18/11/2026 (pedido do usuário): o "Reagendar esta aula" das mensagens automáticas (aviso de cancelamento, aula
// confirmada ou antecipada, "Mensagem da diretoria" no chat) abre minhas-aulas.html#reagendar=<id da aula>.
// Em Minhas aulas: com a aula na lista e o botão "Reagendar aula" do cartão (de Minhas aulas), abre o reagendamento dela;
// sem ele (a aula já foi cancelada pela autoescola e o crédito voltou), vai para a agenda escolher o novo horário,
// com um aviso de qual aula está sendo reagendada.
const PADRAO=/^#reagendar=([0-9A-Za-z-]{8,64})$/;
export const idReagendar=(hash=location.hash)=>{const m=PADRAO.exec(hash||'');return m?m[1]:null;};
const limparHash=()=>{try{history.replaceState(null,'',location.pathname+location.search);}catch{}};
const seletor=id=>'[data-aula-local="'+(window.CSS?.escape?CSS.escape(id):id)+'"]';
// O botão de reagendar do cartão: o marcado com data-reagendar (ou data-reagendar-aula) ou o que diz "Reagendar".
export function botaoReagendar(card){
 if(!card)return null;
 return card.querySelector('[data-reagendar],[data-reagendar-aula]')||[...card.querySelectorAll('button,a')].find(b=>/^\s*reagendar/i.test(b.textContent||''))||null;
}
function esperarCartao(id,ms=4000){
 return new Promise(resolve=>{
  const achar=()=>document.querySelector(seletor(id));let n=achar();if(n)return resolve(n);
  const obs=new MutationObserver(()=>{n=achar();if(n){obs.disconnect();clearTimeout(t);resolve(n);}});
  obs.observe(document.body,{childList:true,subtree:true});const t=setTimeout(()=>{obs.disconnect();resolve(null);},ms);
 });
}
const quandoDa=aula=>{const inicio=aula?.inicio?new Date(aula.inicio):null;return inicio&&!isNaN(inicio)?' de '+inicio.toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit'})+' às '+inicio.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'}):'';};
function avisar(id,texto){
 document.querySelectorAll('[data-reagendar-aviso]').forEach(n=>n.remove());
 const aviso=document.createElement('p');aviso.className='dashboard-notice';aviso.dataset.reagendarAviso=id;aviso.setAttribute('role','status');aviso.textContent=texto;
 document.querySelector('main')?.prepend(aviso);return aviso;
}
// Minhas aulas: trata o hash ao abrir a página e quando ele muda (o aviso aberto aqui mesmo só troca o hash). dados: os
// do painel (dados.aulas): sem o botão no cartão, só a aula cancelada (status 2, o crédito voltou) vai para a agenda; a
// realizada, a falta, a que já passou ou a que não está mais na lista ficam com o aviso de que não dá mais para reagendar.
export function tratarLinkReagendar({irPara=url=>location.assign(url),dados=null}={}){
 async function tratar(){
  const id=idReagendar();if(!id)return;limparHash();
  const card=await esperarCartao(id),botao=botaoReagendar(card);
  if(botao&&!botao.disabled&&!botao.hidden){
   // O cartão pode estar em outra aba (Confirmadas é a padrão); o botão funciona igual.
   card.scrollIntoView?.({block:'center',behavior:'smooth'});botao.click();return 'cartao';
  }
  const aula=dados?(dados.aulas||[]).find(a=>String(a.id)===id):undefined;
  if(dados&&Number(aula?.status)!==2){avisar(id,'A aula'+quandoDa(aula)+' não pode mais ser reagendada.');return 'aviso';}
  irPara('agendamento.html#reagendar='+encodeURIComponent(id));return 'agenda';
 }
 window.addEventListener('hashchange',tratar);
 return tratar();
}
// Agenda (agendamento.html#reagendar=<id>): o aviso no topo, com o dia e a hora da aula, se ela estiver nos dados.
export function avisoReagendarNaAgenda(dados){
 const id=idReagendar();if(!id)return null;limparHash();
 const aula=(dados?.aulas||[]).find(a=>String(a.id)===id);
 return avisar(id,'Reagendar a aula'+quandoDa(aula)+': escolha abaixo o novo horário.');
}
