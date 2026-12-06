// 18/11/2026 (pedido do usuário): "Reagendar aula" em Minhas aulas, ao lado do "Cancelar aula". O aluno escolhe a nova
// data, o horário livre e o instrutor (o veículo é o do instrutor naquele horário, como no agendamento). 22/11/2026
// (tarefa 4, decisão do João): só a data e o horário da MESMA aula mudam; nada é cancelado e o saldo não muda. Só vale
// dentro do prazo de cancelamento da autoescola (horas úteis): fora dele, a janela explica e não deixa seguir.
import {hojeBrasil,somarDias,formatarData,dataBrasilia,horaBrasilia} from '../../../shared/js/calendario.js';
import {NOMES_CATEGORIA} from '../../../shared/js/categorias.js';

const el=(tag,texto,classe)=>{const n=document.createElement(tag);if(texto!==undefined)n.textContent=texto;if(classe)n.className=classe;return n;};
const DIAS_A_FRENTE=60;

export function abrirReagendamentoAula(aula,servico,origem,{aoConcluir}={}){
 if(origem?.disabled||!servico?.reagendarAula)return;
 const d=el('dialog',undefined,'lesson-cancel-dialog lesson-reschedule-dialog');d.setAttribute('aria-labelledby','lesson-reschedule-title');
 const cabecalho=el('header'),titulo=el('h2','Reagendar aula');titulo.id='lesson-reschedule-title';titulo.tabIndex=-1;
 cabecalho.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4"/></svg>';cabecalho.append(titulo);
 const atual=el('p',undefined,'lesson-reschedule-atual');
 atual.append(el('span','Aula atual'),el('strong',dataBrasilia(aula.inicio)+' · '+horaBrasilia(aula.inicio)+' · Categoria '+aula.categoria+(NOMES_CATEGORIA[aula.categoria]?' — '+NOMES_CATEGORIA[aula.categoria]:'')));
 const corpo=el('div',undefined,'lesson-reschedule-corpo'),erro=el('p',undefined,'lesson-reschedule-erro');erro.setAttribute('role','alert');
 const rodape=el('footer',undefined,'lesson-reschedule-acoes'),voltar=el('button','Voltar'),confirmar=el('button','Confirmar reagendamento');
 voltar.type=confirmar.type='button';voltar.dataset.rescheduleBack='';confirmar.dataset.rescheduleConfirm='';confirmar.disabled=true;rodape.append(voltar,confirmar);
 d.append(cabecalho,atual,corpo,erro,rodape);
 let escolha={data:'',hora:'',instrutorId:null,veiculoId:null},pares=[],registros=[],revisao=0,enviando=false;const chave=crypto.randomUUID();
 voltar.onclick=()=>d.close();
 d.addEventListener('close',()=>{d.remove();if(origem?.isConnected)origem.focus();},{once:true});
 document.body.append(d);d.showModal();titulo.focus();

 const pintarConfirmar=()=>{confirmar.disabled=enviando||!(escolha.data&&escolha.hora&&escolha.instrutorId&&escolha.veiculoId);};
 const opcao=(texto,detalhe,ativa,aoEscolher)=>{const b=el('button',undefined,'lesson-reschedule-opcao');b.type='button';b.setAttribute('aria-pressed',String(ativa));b.append(el('strong',texto));if(detalhe)b.append(el('span',detalhe));b.onclick=aoEscolher;return b;};

 // Campo da data, horários livres do dia e instrutores do horário.
 const campoData=el('label',undefined,'lesson-reschedule-campo'),data=el('input');data.type='date';data.id='lesson-reschedule-data';
 const hoje=hojeBrasil();data.min=hoje;data.max=somarDias(hoje,DIAS_A_FRENTE);campoData.append(el('span','Nova data'),data);
 const horarios=el('div',undefined,'lesson-reschedule-grade'),instrutores=el('div',undefined,'lesson-reschedule-lista'),resumo=el('p',undefined,'lesson-reschedule-resumo');
 horarios.setAttribute('role','group');horarios.setAttribute('aria-label','Horários livres');instrutores.setAttribute('role','group');instrutores.setAttribute('aria-label','Instrutores disponíveis');resumo.setAttribute('aria-live','polite');
 const tituloHorarios=el('h3','Horário'),tituloInstrutores=el('h3','Instrutor');tituloHorarios.hidden=tituloInstrutores.hidden=true;

 function pintarInstrutores(){
  instrutores.replaceChildren();const ids=[...new Set(pares.map(p=>p.instrutorId))];tituloInstrutores.hidden=!escolha.hora;
  if(!escolha.hora)return;
  for(const id of ids){const nome=registros.find(r=>r.id===id)?.nome||'Instrutor';const veiculo=registros.find(r=>r.id===pares.find(p=>p.instrutorId===id)?.veiculoId)?.nome;
   instrutores.append(opcao(nome,veiculo||'',escolha.instrutorId===id,()=>{escolha.instrutorId=id;escolha.veiculoId=pares.find(p=>p.instrutorId===id)?.veiculoId??null;pintarInstrutores();pintarResumo();}));}
 }
 function pintarResumo(){
  resumo.replaceChildren();
  if(escolha.data&&escolha.hora&&escolha.instrutorId){resumo.append(el('span','De: '+dataBrasilia(aula.inicio)+' às '+horaBrasilia(aula.inicio)),el('span','Para: '+formatarData(escolha.data)+' às '+escolha.hora+' · '+(registros.find(r=>r.id===escolha.instrutorId)?.nome||'Instrutor')),el('small','A aula continua a mesma. Seu saldo não muda.'));}
  pintarConfirmar();
 }
 async function carregarDia(){
  const versao=++revisao;escolha={data:data.value,hora:'',instrutorId:null,veiculoId:null};pares=[];erro.textContent='';horarios.replaceChildren();instrutores.replaceChildren();tituloInstrutores.hidden=true;pintarResumo();
  if(!data.value){tituloHorarios.hidden=true;return;}
  tituloHorarios.hidden=false;horarios.append(el('p','Consultando horários…','lesson-reschedule-vazio'));
  let consulta;try{consulta=await servico.consultarRecursosLocal({categoria:aula.categoria,data:data.value,unidade:aula.unidade,contratacaoId:aula.contratacaoId});registros=(await servico.dadosAlunoLocal()).registros||[];}
  catch(e){if(versao===revisao){horarios.replaceChildren();erro.textContent=e.message||'Não foi possível consultar os horários.';}return;}
  if(versao!==revisao)return;horarios.replaceChildren();
  // A aula atual não aparece como opção (o mesmo horário).
  const atualIso=String(aula.inicio||'').slice(0,16),livres=(consulta.horarios||[]).filter(h=>!h.ocupado&&h.pares?.length&&(data.value+'T'+h.hora)!==atualIso);
  if(consulta.permiteAgendar===false||!livres.length){horarios.append(el('p',consulta.permiteAgendar===false?(consulta.motivoElegibilidade||consulta.mensagem):'Nenhum horário livre nesta data. Escolha outra.','lesson-reschedule-vazio'));return;}
  for(const h of livres){const b=opcao(h.hora,'',false,()=>{escolha.hora=h.hora;pares=h.pares;const unico=[...new Set(pares.map(p=>p.instrutorId))];escolha.instrutorId=unico.length===1?unico[0]:(unico.includes(aula.instrutorId)?aula.instrutorId:null);escolha.veiculoId=escolha.instrutorId?(pares.find(p=>p.instrutorId===escolha.instrutorId&&p.veiculoId===aula.veiculoId)||pares.find(p=>p.instrutorId===escolha.instrutorId))?.veiculoId:null;horarios.querySelectorAll('button').forEach(n=>n.setAttribute('aria-pressed',String(n===b)));pintarInstrutores();pintarResumo();});b.classList.add('lesson-reschedule-hora');horarios.append(b);}
 }
 data.onchange=carregarDia;

 confirmar.onclick=async()=>{
  if(confirmar.disabled)return;enviando=true;pintarConfirmar();erro.textContent='';confirmar.textContent='Reagendando…';
  try{const r=await servico.reagendarAula(aula.id,escolha,chave);d.close();mostrarSucesso(escolha,registros,r?.aguardandoAceite===true);await aoConcluir?.();}
  catch(e){erro.textContent=e.message||'Não foi possível reagendar a aula.';confirmar.textContent='Confirmar reagendamento';enviando=false;pintarConfirmar();}
 };

 // O prazo primeiro: fora dele, nada para escolher.
 corpo.append(el('p','Consultando o prazo…','lesson-reschedule-vazio'));
 (async()=>{
  let politica=null;try{politica=await servico.consultarPoliticaCancelamento?.(aula.id);}catch{politica=null;}
  corpo.replaceChildren();
  if(politica&&politica.dentroPrazo===false){const horas=Math.round((Number(politica.minutosMinimos)||2880)/60);
   corpo.append(el('p','Esta aula está fora do prazo para reagendar. Só dá para reagendar com '+horas+' horas úteis de antecedência.','lesson-reschedule-fora'));confirmar.hidden=true;voltar.textContent='Fechar';return;}
  corpo.append(el('p','Escolha a nova data e o horário. O instrutor da aula já vem marcado quando está livre. Nada é cancelado.','lesson-reschedule-ajuda'),campoData,tituloHorarios,horarios,tituloInstrutores,instrutores,resumo);
 })();
}

// aguardandoAceite: a autoescola exige o aceite do instrutor, que confirma o novo horário.
function mostrarSucesso(escolha,registros,aguardandoAceite){
 const d=el('dialog',undefined,'lesson-cancel-dialog lesson-reschedule-dialog lesson-reschedule-ok'),h=el('h2','Aula reagendada');h.id='lesson-reschedule-ok-title';d.setAttribute('aria-labelledby',h.id);
 const p=el('p','Nova data: '+formatarData(escolha.data)+' às '+escolha.hora+' · '+(registros.find(r=>r.id===escolha.instrutorId)?.nome||'Instrutor')+'.'+(aguardandoAceite?' Falta o instrutor confirmar o novo horário.':''));
 const ok=el('button','Entendi');ok.type='button';ok.onclick=()=>d.close();const acoes=el('footer',undefined,'lesson-reschedule-acoes');acoes.append(ok);
 d.append(h,p,acoes);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();ok.focus();
}
