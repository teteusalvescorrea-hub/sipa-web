// Fase 6 (3.4): os dias de prova prática. A Gerência define o máximo de alunos por período (manhã e tarde) e reserva o
// veículo da prova, que sai da agenda só naquele dia. A conta dos agendados vem das provas agendadas na ficha.
// 13/11/2026 (pedido do usuário): saiu do fim da Agenda e virou a seção "Provas" do menu (Recepção, Gerência e Master), em
// dois blocos: "Marcar dia de prova" (o formulário) e "Próximos dias de prova" (a lista, com o dia da semana, a ocupação,
// o instrutor e o veículo da prova e "Editar", que traz o dia de volta para o formulário).
// 13/11/2026: a prova prática é só pela manhã, até 11:00. O instrutor e o veículo que vão para a prova ficam fora da agenda
// até 13:00 desse dia (de manhã não há como agendar com eles) e o expediente deles volta ao normal às 13:00.
import {el,botao,campo,select,entrada,mostrarToast} from './uiOperador.js';
import {formatarData,hojeBrasil} from '../../../shared/js/calendario.js';
import {nomeDoVeiculo} from '../../../shared/js/formatacao.js';
import {NOMES_CATEGORIA} from '../../../shared/js/categorias.js';
import {avisarErro,confirmarAcao} from '../../../shared/components/confirmarAcao.js';

// "3 de 8" ou "3 · sem limite", com o alerta quando lotou.
const ocupacao=(agendados,max)=>{const s=el('span',max==null?agendados+' · sem limite':agendados+' de '+max,'op-dias-prova-ocupacao');if(max!=null&&agendados>=max){s.classList.add('op-dias-prova-lotado');s.title='Lotado';}return s;};
const diaDaSemana=data=>{const d=new Date(data+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long'});return d.charAt(0).toUpperCase()+d.slice(1);};
const porNome=(a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR');

// O veículo da prova: um grupo por categoria (moto, carro, ônibus), em ordem de modelo e placa, com a placa no nome.
function seletorVeiculo(veiculos){
 const s=select([['','Selecione o veículo']]);
 for(const c of ['A','B','D']){const doGrupo=veiculos.filter(v=>v.categoria===c).sort((a,b)=>porNome(a,b)||String(a.placa).localeCompare(String(b.placa)));if(!doGrupo.length)continue;
  const g=document.createElement('optgroup');g.label=(NOMES_CATEGORIA[c]||c)+' · '+doGrupo.length;g.append(...doGrupo.map(v=>new Option(nomeDoVeiculo(v.nome||v.modelo,v.placa),v.id)));s.append(g);}
 return s;
}
// O instrutor da prova: os ativos, em ordem de nome.
function seletorInstrutor(instrutores){
 return select([['','Selecione o instrutor'],...[...instrutores].sort(porNome).map(i=>[i.id,i.nome])]);
}

export function cartaoDiasProva(servico,{veiculos=[],instrutores=[],executar}={}){
 const raiz=el('div',undefined,'op-provas');raiz.dataset.opDiasProva='';
 // Bloco 1: marcar (ou alterar) um dia de prova.
 const marcar=el('section',undefined,'op-card op-dias-prova'),cabecalho=el('div',undefined,'op-card-heading'),textos=el('div');
 // 16/11/2026 (pedido do usuário): textos curtos, sem repetir o subtítulo da página, e as regras do dia em duas etiquetas.
 textos.append(el('h2','Marcar dia de prova'),el('p','Informe a data, a quantidade de alunos, o instrutor e o veículo da prova. Todos os campos são obrigatórios.'));
 const regras=el('div',undefined,'op-dias-prova-regras');regras.append(el('span','Prova só de manhã, até 11:00'),el('span','Instrutor e veículo fora da agenda até 13:00'),el('span','Aulas deles na manhã são canceladas e o aluno avisado'));textos.append(regras);
 cabecalho.append(textos);marcar.append(cabecalho);
 const f=el('form',undefined,'op-form-fields op-dias-prova-form'),data=entrada('date',hojeBrasil()),manha=entrada('number',''),instrutor=seletorInstrutor(instrutores),veiculo=seletorVeiculo(veiculos);
 data.min=hojeBrasil();data.required=true;data.name='data';manha.min='1';manha.max='200';manha.placeholder='Ex.: 8';manha.name='maxManha';manha.required=true;instrutor.name='instrutorId';veiculo.name='veiculoId';instrutor.required=true;veiculo.required=true;
 instrutor.dataset.opInstrutorProva='';veiculo.dataset.opVeiculoProva='';
 // Escolhido um dos dois, o outro vem junto se estiver vazio: o veículo do instrutor, ou o instrutor do veículo.
 instrutor.addEventListener('change',()=>{if(veiculo.value||!instrutor.value)return;const i=instrutores.find(x=>x.id===instrutor.value),id=(i?.veiculoIds||[]).find(v=>veiculos.some(x=>x.id===v));if(id)veiculo.value=id;});
 veiculo.addEventListener('change',()=>{if(instrutor.value||!veiculo.value)return;const v=veiculos.find(x=>x.id===veiculo.value),id=v?.instrutorId||instrutores.find(i=>(i.veiculoIds||[]).includes(veiculo.value))?.id;if(id&&instrutores.some(i=>i.id===id))instrutor.value=id;});
 const salvar=el('button','Salvar dia de prova','op-button op-button-primary');salvar.type='submit';
 const acoes=el('div',undefined,'op-dias-prova-acoes');acoes.append(el('p','Se a data já tiver prova, salvar atualiza o dia.','op-help'),salvar);
 // 18/11/2026 (tarefa 11): todos os campos obrigatórios, com a mensagem embaixo de cada um (da tela ou da API).
 const erros={},campoComErro=(rotulo,controle,chave)=>{const c=campo(rotulo,controle),m=el('small','','op-dias-prova-erro');m.id='erro-prova-'+chave;m.hidden=true;m.setAttribute('role','alert');m.dataset.opErroProva=chave;controle.setAttribute('aria-describedby',m.id);c.append(m);erros[chave]={controle,m};return c;};
 f.noValidate=true;
 f.append(campoComErro('Data da prova',data,'data'),campoComErro('Quantidade de alunos',manha,'quantidade'),campoComErro('Instrutor da prova',instrutor,'instrutor'),campoComErro('Veículo da prova',veiculo,'veiculo'),acoes);
 const marcarErro=(chave,texto)=>{const e=erros[chave];if(!e)return;e.m.textContent=texto||'';e.m.hidden=!texto;if(texto)e.controle.setAttribute('aria-invalid','true');else e.controle.removeAttribute('aria-invalid');};
 const limparErros=()=>Object.keys(erros).forEach(k=>marcarErro(k,''));
 for(const [k,{controle}] of Object.entries(erros))controle.addEventListener(controle.tagName==='SELECT'?'change':'input',()=>marcarErro(k,''));
 function validar(){
  limparErros();const q=Number(manha.value);
  if(!data.value)marcarErro('data','Informe a data da prova.');else if(data.value<hojeBrasil())marcarErro('data','A data da prova não pode estar no passado.');
  if(manha.value===''||!Number.isInteger(q)||q<1||q>200)marcarErro('quantidade','Informe a quantidade de alunos (de 1 a 200).');
  if(!instrutor.value)marcarErro('instrutor','Selecione o instrutor da prova.');
  if(!veiculo.value)marcarErro('veiculo','Selecione o veículo da prova.');
  const primeiro=Object.values(erros).find(e=>!e.m.hidden);primeiro?.controle.focus();return !primeiro;
 }
 // A recusa da API (400 com uma mensagem por campo) volta para o campo certo. O chamar() troca o ApiErro pelo Error do
 // comoErro: as mensagens vêm em e.mensagens (e.erros fica para o ApiErro cru).
 function errosDaApi(e){for(const t of (e?.mensagens||e?.erros||[]).map(x=>x?.mensagem??x).filter(x=>typeof x==='string')){const s=t.toLowerCase();marcarErro(s.includes('quantidade')?'quantidade':s.includes('instrutor')?'instrutor':s.includes('veículo')?'veiculo':s.includes('data')?'data':'',t);}}
 const porExtenso=dia=>{const s=new Date(dia+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1);};
 const textoDe=s=>s.selectedOptions?.[0]?.textContent||'';
 marcar.append(f);
 // Bloco 2: os dias já marcados.
 const proximos=el('section',undefined,'op-card op-dias-prova op-dias-prova-proximos'),cab2=el('div',undefined,'op-card-heading'),textos2=el('div'),contador=el('span','Próximos 60 dias','op-badge'),corpo=el('div');
 textos2.append(el('h2','Próximos dias de prova'),el('p','"Editar" leva o dia para o formulário acima. O dia tem sempre pelo menos 1 instrutor e 1 veículo; "Liberar" devolve um extra à agenda.'));
 cab2.append(textos2,contador);proximos.append(cab2,corpo);
 raiz.append(marcar,proximos);

 let ocupado=false,diasAtuais=[];
 const rodar=async(tarefa,textoBase)=>{if(ocupado)return;ocupado=true;salvar.disabled=true;try{await tarefa();const texto=typeof textoBase==='function'?textoBase():textoBase;if(executar)await executar(async()=>{},texto);else mostrarToast(texto);await carregar();}catch(e){avisarErro(e?.message||'Não foi possível concluir.');}finally{ocupado=false;salvar.disabled=false;}};
 // 17/11/2026 (pedido do usuário): reservar o instrutor ou o veículo da prova cancela as aulas deles na manhã (antes das
 // 13:00), com o crédito devolvido, e os alunos recebem a mensagem da diretoria (a API faz isso); aqui só o resumo.
 let canceladas=0;
 f.onsubmit=async e=>{e.preventDefault();if(ocupado||!validar())return;
  // Antes de gravar, o resumo para conferir (data por extenso e a quantidade de alunos).
  // 22/11/2026 (tarefa 11): o instrutor e o veículo ficam reservados na manhã já ao salvar.
  const ok=await confirmarAcao('Confira os dados antes de salvar.',{titulo:'Salvar dia de prova?',itens:[['Data',porExtenso(data.value)],['Horário','Manhã, até 11:00'],['Alunos',manha.value+(Number(manha.value)===1?' aluno':' alunos')],['Instrutor',textoDe(instrutor)],['Veículo',textoDe(veiculo)],['Reserva','Instrutor e veículo fora da agenda até 13:00']]});
  if(!ok)return;
  canceladas=0;rodar(async()=>{
  const dia=data.value,avisos=[];
  // 22/11/2026 (tarefa 11): o PUT grava o dia e já reserva o instrutor e o veículo (numa operação só, na API). O que já
  // estava reservado nesse dia (o "Editar") fica como está.
  let r;try{r=await servico.definirDiaProva(dia,{maxManha:manha.value,maxTarde:'',motoristaId:instrutor.value,veiculoId:veiculo.value});}catch(erro){errosDaApi(erro);throw erro;}
  canceladas=Number(r?.aulasCanceladas)||0;
  const i=r?.instrutores?.find(x=>x.motoristaId===instrutor.value),v=r?.veiculos?.find(x=>x.veiculoId===veiculo.value);
  if(i?.aulasNoDia)avisos.push('O instrutor tem '+i.aulasNoDia+' aula(s) antes das 13:00 neste dia que não puderam ser canceladas.');
  if(v?.aulasNoDia)avisos.push('O veículo tem '+v.aulasNoDia+' aula(s) antes das 13:00 neste dia que não puderam ser canceladas.');
  if(avisos.length)avisarErro(avisos.join(' ')+' Remaneje essas aulas (na frota, "Realocar alunos").',{titulo:'Aulas na manhã da prova'});
 },()=>'Dia de prova salvo.'+(canceladas?' '+canceladas+(canceladas===1?' aula da manhã foi cancelada':' aulas da manhã foram canceladas')+' com o crédito devolvido, e os alunos receberam a mensagem da diretoria.':''));};

 function editar(d){data.value=String(d.data).slice(0,10);manha.value=d.maxManha??'';instrutor.value=d.instrutores?.[0]?.motoristaId||'';veiculo.value=d.veiculos?.[0]?.veiculoId||'';marcar.scrollIntoView({behavior:'smooth',block:'start'});manha.focus({preventScroll:true});}

 // Um item reservado (instrutor ou veículo), com as aulas a remanejar e "Liberar".
 // 22/11/2026 (tarefa 11): o dia marcado não fica sem instrutor nem sem veículo: o último não tem "Liberar" (a API
 // também recusa); para tirar todos, "Excluir dia".
 function reservado(texto,aulas,liberar,marca){const linha=el('div',undefined,'op-dias-prova-veiculo');linha.append(el('span',texto||''));if(aulas)linha.append(el('span',aulas+' aula(s) a remanejar','op-checklist-alerta'));if(liberar){const tirar=botao('Liberar',liberar,'op-link');tirar.dataset[marca[0]]=marca[1];linha.append(tirar);}return linha;}

 async function carregar(){
  let dias;try{dias=await servico.diasProva({});}catch(e){corpo.replaceChildren(el('p',e.message,'op-help'));return;}
  diasAtuais=dias;
  contador.textContent=dias.length?dias.length+(dias.length===1?' dia marcado':' dias marcados')+' · 60 dias':'Próximos 60 dias';
  if(!dias.length){const vazio=el('div',undefined,'op-dias-prova-vazio');vazio.append(el('strong','Nenhum dia de prova marcado'),el('span','Os dias que você salvar acima aparecem aqui.'));corpo.replaceChildren(vazio);return;}
  const rolagem=el('div',undefined,'op-table-scroll'),t=el('table',undefined,'op-table'),cab=el('tr'),tb=el('tbody');
  for(const h of ['Data','Alunos na prova','Instrutor da prova','Veículo da prova',''])cab.append(el('th',h));
  for(const d of dias){
   const dia=String(d.data).slice(0,10),tr=el('tr');tr.dataset.opDiaProva=d.data;
   const tdData=el('td');tdData.append(el('strong',formatarData(dia)),el('small',diaDaSemana(dia)+' · prova até 11:00','op-dias-prova-semana'));
   // Tentativa antiga sem período ou marcada à tarde também conta (a prova agora é só de manhã).
   const tdManha=el('td'),outros=(d.agendadosSemPeriodo||0)+(d.agendadosTarde||0);tdManha.append(ocupacao(d.agendadosManha+outros,d.maxManha));
   const tdInstrutor=el('td'),tdVeiculo=el('td'),marcado=d.maxManha!=null,instrutores=d.instrutores||[],veiculos=d.veiculos||[];
   const podeLiberar=lista=>!marcado||lista.length>1;
   if(!instrutores.length)tdInstrutor.append(el('span','Nenhum','op-help'));
   for(const i of instrutores)tdInstrutor.append(reservado(i.instrutor,i.aulasNoDia,podeLiberar(instrutores)?()=>rodar(()=>servico.liberarInstrutorProva(dia,i.motoristaId),'Instrutor liberado.'):null,['opLiberarInstrutorProva',i.motoristaId]));
   if(!veiculos.length)tdVeiculo.append(el('span','Nenhum','op-help'));
   for(const v of veiculos)tdVeiculo.append(reservado(v.veiculo,v.aulasNoDia,podeLiberar(veiculos)?()=>rodar(()=>servico.liberarVeiculoProva(dia,v.veiculoId),'Veículo liberado.'):null,['opLiberarVeiculoProva',v.veiculoId]));
   const tdAcoes=el('td',undefined,'op-dias-prova-acoes-linha'),ed=botao('Editar',()=>editar(d),'op-button op-button-outline');ed.dataset.opEditarDiaProva=dia;tdAcoes.append(ed);
   // 18/11/2026: o dia sem aluno pode ser excluído (Gerência e Master). 22/11/2026 (tarefa 11): excluir também libera o
   // instrutor e o veículo do dia (a API faz isso), com a confirmação antes.
   if(servico.excluirDiaProva&&(servico.identidade?.nivel||1)>=2&&!(d.agendadosManha+outros)){const ex=botao('Excluir dia',async()=>{if(!await confirmarAcao('O instrutor e o veículo voltam para a agenda.',{titulo:'Excluir dia de prova?',itens:[['Data',porExtenso(dia)]]}))return;rodar(()=>servico.excluirDiaProva(dia),'Dia de prova excluído.');},'op-button op-button-outline');ex.dataset.opExcluirDiaProva=dia;tdAcoes.append(ex);}
   tr.append(tdData,tdManha,tdInstrutor,tdVeiculo,tdAcoes);tb.append(tr);
  }
  const head=el('thead');head.append(cab);t.append(head,tb);rolagem.append(t);corpo.replaceChildren(rolagem);
 }
 carregar();
 return raiz;
}
