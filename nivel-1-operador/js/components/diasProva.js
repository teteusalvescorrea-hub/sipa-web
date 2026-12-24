// Fase 6 (3.4): os dias de prova prática. O instrutor e o veículo que vão para a prova saem da agenda só naquele dia.
// 13/11/2026: a prova prática é só pela manhã, até 11:00. O instrutor e o veículo ficam fora da agenda até 13:00 desse dia
// (de manhã não há como agendar com eles) e o expediente deles volta ao normal às 13:00.
// 18/11 e 22/11/2026 (tarefa 11): o dia exige a data, a quantidade de alunos, o instrutor e o veículo; salvar já reserva os
// dois na manhã (um PUT só, na API) e o dia marcado nunca fica sem instrutor nem sem veículo.
// 25/11/2026 (pedido do usuário): tudo num bloco só, "Provas práticas". A Recepção marca a prova (data, instrutor e veículo)
// e coloca ou tira alunos; a Gerência (e o Master) também edita tudo (inclusive a data: alunos, instrutor e veículo vão
// junto) e exclui (desfaz tudo). Antes de gravar, a tela de conferência mostra a data por extenso, o instrutor, o veículo e
// as aulas da manhã que serão canceladas (a prévia da API), e o "Confirmar" só libera depois de marcar "Conferi".
// 06/12/2026 (junção com o Matheus): a capacidade continua por dia (decisão do João, até o Adriano confirmar), então a
// quantidade de alunos continua no "Agendar prova" e no "Editar". No mesmo dia, o "Editar" grava pelo PUT do dia, que mantém
// o instrutor e o veículo que já estavam (tarefa 11); só a troca de data usa a edição do Matheus.
import {el,botao,campo,select,entrada,modal,mostrarToast} from './uiOperador.js';
import {formatarData,hojeBrasil} from '../../../shared/js/calendario.js';
import {nomeDoVeiculo,formatarCpf} from '../../../shared/js/formatacao.js';
import {NOMES_CATEGORIA} from '../../../shared/js/categorias.js';
import {avisarErro,confirmarAcao} from '../../../shared/components/confirmarAcao.js';
import {MARCA} from '../../../shared/js/marca.js';

// As provas práticas de cada categoria e a situação de cada aluno no dia.
const PRATICAS=Object.freeze([['A','praticaMoto','Prova prática · Moto'],['B','praticaCarro','Prova prática · Carro'],['D','praticaOnibus','Prova prática · Ônibus']]);
const semAcento=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const CLASSE_SITUACAO={Agendado:'op-badge',Aprovado:'op-badge op-badge-ok',Reprovado:'op-badge op-badge-erro',Faltou:'op-badge op-badge-erro'};
const porNome=(a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR');
const diaIso=d=>String(d?.data||d||'').slice(0,10);
const dataDe=dia=>new Date(dia+'T12:00:00');
const maiuscula=t=>t.charAt(0).toUpperCase()+t.slice(1);
const porExtenso=dia=>maiuscula(dataDe(dia).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
const faltam=dia=>Math.round((dataDe(dia)-dataDe(hojeBrasil()))/864e5);
const quando=dia=>{const n=faltam(dia);return n===0?'hoje':n===1?'amanhã':n>1?'daqui a '+n+' dias':'já passou';};
const plural=(n,um,varios)=>n+' '+(n===1?um:varios);
// 06/12/2026 (junção com o Matheus): os alunos do dia (a lista do Matheus; sem ela, a conta antiga, com a tentativa sem
// período ou marcada à tarde) e o limite do dia (a capacidade continua por dia).
const alunosDoDia=d=>Array.isArray(d.alunos)?d.alunos.length:(d.agendadosManha||0)+(d.agendadosTarde||0)+(d.agendadosSemPeriodo||0);
// 15/12/2026 (pedido do usuário): a prova não tem limite de alunos; a Recepção vai colocando e a tela só conta quantos
// já estão nela. O maxManha que vier da API é ignorado.
const lotado=()=>false;
const quantidadeValida=v=>{const q=Number(v);return v!==''&&Number.isInteger(q)&&q>=1&&q<=200;};

// O veículo da prova: um grupo por categoria (moto, carro, ônibus), em ordem de modelo e placa, com a placa no nome.
function seletorVeiculo(veiculos){
 const s=select([['','Selecione o veículo']]);
 for(const c of ['A','B','D']){const doGrupo=veiculos.filter(v=>v.categoria===c).sort((a,b)=>porNome(a,b)||String(a.placa).localeCompare(String(b.placa)));if(!doGrupo.length)continue;
  const g=document.createElement('optgroup');g.label=(NOMES_CATEGORIA[c]||c)+' · '+doGrupo.length;g.append(...doGrupo.map(v=>new Option(nomeDoVeiculo(v.nome||v.modelo,v.placa),v.id)));s.append(g);}
 return s;
}
// O instrutor da prova: os ativos, em ordem de nome.
const seletorInstrutor=instrutores=>select([['','Selecione o instrutor'],...[...instrutores].sort(porNome).map(i=>[i.id,i.nome])]);
// Escolhido um dos dois, o outro vem junto se estiver vazio: o veículo do instrutor, ou o instrutor do veículo.
function ligarPar(instrutor,veiculo,instrutores,veiculos){
 instrutor.addEventListener('change',()=>{if(veiculo.value||!instrutor.value)return;const i=instrutores.find(x=>x.id===instrutor.value),id=(i?.veiculoIds||[]).find(v=>veiculos.some(x=>x.id===v));if(id)veiculo.value=id;});
 veiculo.addEventListener('change',()=>{if(instrutor.value||!veiculo.value)return;const v=veiculos.find(x=>x.id===veiculo.value),id=v?.instrutorId||instrutores.find(i=>(i.veiculoIds||[]).includes(veiculo.value))?.id;if(id&&instrutores.some(i=>i.id===id))instrutor.value=id;});
}
// 25/11/2026: o instrutor ou o veículo que já está na prova e não veio na lista (inativo, de outra unidade) entra como
// opção, para o Editar não tirá-lo sem querer.
function garantirOpcao(s,id,texto){if(!id||[...s.options].some(o=>o.value===id))return;s.add(new Option((texto||'Atual')+' (atual)',id),1);}
const textoDoSelect=s=>s.value?s.selectedOptions[0]?.textContent||'':'';

// Uma linha do resumo da conferência: rótulo, valor e (opcional) o "antes".
function linhaResumo(rotulo,valor,{antes,alerta,nota}={}){
 const li=el('div',undefined,'op-prova-resumo-linha');li.append(el('span',rotulo,'op-prova-resumo-rotulo'));
 const v=el('div',undefined,'op-prova-resumo-valor');
 if(antes!=null&&antes!==valor){v.append(el('s',antes||'—','op-prova-resumo-antes'),el('strong',valor||'—'));li.classList.add('op-prova-resumo-mudou');}else v.append(el('strong',valor||'—'));
 if(nota)v.append(el('small',nota,'op-prova-resumo-nota'));if(alerta)v.append(el('small',alerta,'op-prova-resumo-alerta'));
 li.append(v);return li;
}
function listaDeAulas(aulas){
 const caixa=el('div',undefined,'op-prova-resumo-aulas');
 if(!aulas.length){caixa.append(el('p','Nenhuma aula da manhã será cancelada.','op-prova-resumo-ok'));return caixa;}
 caixa.classList.add('op-prova-resumo-aulas-alerta');
 caixa.append(el('p',plural(aulas.length,'aula da manhã será cancelada','aulas da manhã serão canceladas')+' (o crédito volta e o aluno recebe o aviso):'));
 const ul=el('ul');for(const a of aulas)ul.append(el('li',a.horario+' · '+a.aluno+' ('+a.recurso+')'));caixa.append(ul);return caixa;
}
function avisoDoDia(dia){const d=dataDe(dia).getDay();return d===0?'É domingo: confira se a data está certa.':d===6?'É sábado: confira se o Detran tem prova nesse dia.':faltam(dia)<=2?'Atenção: a prova é '+quando(dia)+'.':'';}

// 15/12/2026 (pedido do João: o clique dos indicadores leva direto ao lugar): visao 'historico' abre já no Histórico de
// provas, no periodo ('30' | '90' | '180' | '365') pedido; sem ela, as provas marcadas, como antes.
export function cartaoDiasProva(servico,{veiculos=[],instrutores=[],alunos=[],executar,visao,periodo:periodoInicial}={}){
 const gerencia=['gerencia','master'].includes(servico.identidade?.perfil);
 const raiz=el('section',undefined,'op-provas op-provas-bloco op-provas-pagina');raiz.dataset.opDiasProva='';raiz.dataset.opProvasGerencia=gerencia?'sim':'nao';

 // Topo no padrão da Agenda da Unidade (25/11/2026, pedido do usuário): os botões de ação lado a lado, direto na página.
 // "Histórico de provas" troca a lista pelas provas que já passaram (e volta com "Provas marcadas").
 const cab=el('div',undefined,'op-provas-topo-acoes'),contador=el('span','','op-provas-contador');
 const agendar=el('button','Agendar prova','op-button op-provas-acao');agendar.type='button';agendar.dataset.opAgendarProva='';
 const verHistorico=el('button','Histórico de provas','op-button op-provas-acao');verHistorico.type='button';verHistorico.dataset.opVerHistorico='';
 cab.append(agendar,verHistorico);

 // A tela do "Agendar prova" (25/11/2026, pedido do usuário): a categoria primeiro (moto, carro ou ônibus); o instrutor e o
 // veículo mostram só os da categoria; o veículo escolhido aparece com a placa no modelo Mercosul, para conferir na hora.
 const janela=modal(raiz,'Agendar prova','opJanelaAgendarProva');janela.classList.add('op-provas-janela');
 const f=el('form',undefined,'op-provas-nova'),data=entrada('date',''),manha=entrada('number',''),instrutor=select([['','Selecione o instrutor']]),veiculo=select([['','Selecione o veículo']]);
 data.min=hojeBrasil();data.required=true;data.name='data';manha.min='1';manha.max='200';manha.placeholder='Ex.: 8';manha.name='maxManha';instrutor.name='instrutorId';veiculo.name='veiculoId';instrutor.required=true;veiculo.required=true;
 instrutor.dataset.opInstrutorProva='';veiculo.dataset.opVeiculoProva='';
 const categorias=['A','B','D'].filter(c=>veiculos.some(v=>v.categoria===c));
 const categoriasDoInstrutor=i=>(i.categorias||[]).map(c=>String(c?.valor??c?.letra??c).toUpperCase());
 const temCategorias=instrutores.some(i=>categoriasDoInstrutor(i).length);
 let categoria=categorias.includes('B')?'B':categorias[0]||'';
 const grupoCategoria=el('div',undefined,'op-provas-categorias');grupoCategoria.setAttribute('role','radiogroup');grupoCategoria.setAttribute('aria-label','Categoria da prova');grupoCategoria.dataset.opCategoriaProva='';
 const botoesCategoria=categorias.map(c=>{const b=el('button',undefined,'op-provas-categoria');b.type='button';b.dataset.categoria=c;b.setAttribute('role','radio');
  const qtd=veiculos.filter(v=>v.categoria===c).length;b.append(el('strong',NOMES_CATEGORIA[c]||c),el('small',plural(qtd,'veículo','veículos')));
  b.addEventListener('click',()=>{if(categoria===c)return;categoria=c;aplicarCategoria(true);});return b;});
 grupoCategoria.append(...botoesCategoria);
 const dicaVeiculo=el('small','','op-provas-campo-dica'),dicaInstrutor=el('small','','op-provas-campo-dica');
 function aplicarCategoria(limpar){
  for(const b of botoesCategoria){const sim=b.dataset.categoria===categoria;b.classList.toggle('op-provas-categoria-ativa',sim);b.setAttribute('aria-checked',String(sim));}
  const antesI=limpar?'':instrutor.value,antesV=limpar?'':veiculo.value;
  const daCategoria=veiculos.filter(v=>v.categoria===categoria).sort((a,b)=>porNome(a,b)||String(a.placa).localeCompare(String(b.placa)));
  veiculo.replaceChildren(new Option('Selecione o veículo',''),...daCategoria.map(v=>new Option(nomeDoVeiculo(v.nome||v.modelo,v.placa),v.id)));
  const ensinam=temCategorias?instrutores.filter(i=>categoriasDoInstrutor(i).includes(categoria)):instrutores;
  instrutor.replaceChildren(new Option('Selecione o instrutor',''),...[...ensinam].sort(porNome).map(i=>new Option(i.nome,i.id)));
  if([...veiculo.options].some(o=>o.value===antesV))veiculo.value=antesV;if([...instrutor.options].some(o=>o.value===antesI))instrutor.value=antesI;
  dicaVeiculo.textContent=plural(daCategoria.length,'veículo','veículos')+' de '+(NOMES_CATEGORIA[categoria]||categoria).toLowerCase();
  dicaInstrutor.textContent=temCategorias?plural(ensinam.length,'instrutor que dá','instrutores que dão')+' aula de '+(NOMES_CATEGORIA[categoria]||categoria).toLowerCase():'';
  pintarFicha();
 }
 ligarPar(instrutor,veiculo,instrutores,veiculos);
 // O veículo escolhido em destaque: a placa (modelo Mercosul), o modelo, a categoria, o câmbio e o instrutor dele.
 const fichaVeiculo=el('div',undefined,'op-provas-ficha-veiculo');fichaVeiculo.hidden=true;fichaVeiculo.dataset.opFichaVeiculoProva='';
 function pintarFicha(){const v=veiculos.find(x=>x.id===veiculo.value);fichaVeiculo.hidden=!v;if(!v)return;
  const placa=el('div',undefined,'op-provas-placa');placa.setAttribute('aria-label','Placa '+String(v.placa||'').toUpperCase());
  const faixa=el('div',undefined,'op-provas-placa-faixa');faixa.append(el('span','BR','op-provas-placa-pais'),el('span','BRASIL'));
  placa.append(faixa,el('strong',String(v.placa||'—').toUpperCase().replace(/^([A-Z]{3})-?/,'$1')));
  const dados=el('div',undefined,'op-provas-ficha-dados'),dado=(rotulo,valor)=>{const d=el('div');d.append(el('small',rotulo),el('strong',valor||'—'));return d;};
  const dono=instrutores.find(i=>i.id===v.instrutorId)?.nome;
  dados.append(dado('Veículo',v.nome||v.modelo),dado('Categoria',NOMES_CATEGORIA[v.categoria]||v.categoria));
  if(v.tipoCambio)dados.append(dado('Câmbio',maiuscula(String(v.tipoCambio).toLowerCase())));
  dados.append(dado('Instrutor do veículo',dono||'Sem instrutor fixo'));
  fichaVeiculo.replaceChildren(placa,dados);}
 veiculo.addEventListener('change',pintarFicha);instrutor.addEventListener('change',()=>queueMicrotask(pintarFicha));
 // 25/11/2026 (pedido do usuário): o aviso do que acontece com as aulas marcadas com o instrutor ou o veículo da prova.
 const ajuda=el('div',undefined,'op-provas-aviso');ajuda.setAttribute('role','note');ajuda.dataset.opAvisoProva='';
 ajuda.append(el('strong','Aviso'),el('p','Se algum aluno tiver aula marcada com o instrutor ou o veículo da prova na manhã desse dia, a aula será cancelada e o aluno receberá o aviso automaticamente pelo chat da '+MARCA+', informando que a aula voltou para o saldo dele.'+(gerencia?'':' Depois de marcada, só a Gerência troca a data, o instrutor ou o veículo.')));
 // 18/11/2026 (tarefa 11): todos os campos obrigatórios, com a mensagem embaixo de cada um (da tela ou da API).
 const obrigatorios=el('p','Todos os campos são obrigatórios. A prova é só de manhã, até 11:00, e o instrutor e o veículo ficam fora da agenda até 13:00.','op-help');
 const erros={},campoComErro=(rotulo,controle,chave,dica)=>{const c=campo(rotulo,controle),m=el('small','','op-dias-prova-erro');m.id='erro-prova-'+chave;m.hidden=true;m.setAttribute('role','alert');m.dataset.opErroProva=chave;controle.setAttribute('aria-describedby',m.id);if(dica)c.append(dica);c.append(m);erros[chave]={controle,m};return c;};
 f.noValidate=true;
 const cancelarNova=botao('Cancelar',()=>janela.close(),'op-button op-button-outline');
 const revisar=el('button','Revisar e marcar','op-button op-button-primary');revisar.type='submit';revisar.dataset.opRevisarProva='';
 const botoesNova=el('div',undefined,'op-provas-janela-botoes');botoesNova.append(cancelarNova,revisar);
 const campoCategoria=el('div',undefined,'op-provas-campo');campoCategoria.append(el('span','Categoria da prova','op-provas-rotulo'),grupoCategoria);
 const linha=el('div',undefined,'op-provas-janela-linha');linha.append(campoComErro('Instrutor da prova',instrutor,'instrutor',dicaInstrutor),campoComErro('Veículo da prova',veiculo,'veiculo',dicaVeiculo));
 const linhaData=el('div',undefined,'op-provas-janela-linha');linhaData.append(campoComErro('Data da prova',data,'data'));
 // O instrutor e o veículo logo depois da categoria (a lista deles abre para baixo, com espaço); a data e a quantidade vêm depois.
 f.append(ajuda,obrigatorios,campoCategoria,linha,fichaVeiculo,linhaData,botoesNova);
 janela.append(f);
 const marcarErro=(chave,texto)=>{const e=erros[chave];if(!e)return false;e.m.textContent=texto||'';e.m.hidden=!texto;if(texto)e.controle.setAttribute('aria-invalid','true');else e.controle.removeAttribute('aria-invalid');return !!texto;};
 const limparErros=()=>Object.keys(erros).forEach(k=>marcarErro(k,''));
 const focarErro=()=>{const primeiro=Object.values(erros).find(e=>!e.m.hidden);primeiro?.controle.focus();return primeiro;};
 for(const [k,{controle}] of Object.entries(erros))controle.addEventListener(controle.tagName==='SELECT'?'change':'input',()=>marcarErro(k,''));
 function validar(){
  limparErros();
  if(!data.value)marcarErro('data','Informe a data da prova.');else if(data.value<hojeBrasil())marcarErro('data','A data da prova não pode estar no passado.');
  // 15/12/2026 (pedido do usuário): sem a quantidade de alunos (a prova não tem limite).
  if(!instrutor.value)marcarErro('instrutor','Selecione o instrutor da prova.');
  if(!veiculo.value)marcarErro('veiculo','Selecione o veículo da prova.');
  return !focarErro();
 }
 // A recusa da API (400 com uma mensagem por campo) volta para o campo certo. O chamar() troca o ApiErro pelo Error do
 // comoErro: as mensagens vêm em e.mensagens (e.erros fica para o ApiErro cru). Devolve se marcou algum campo.
 function errosDaApi(e){let algum=false;for(const t of (e?.mensagens||e?.erros||[]).map(x=>x?.mensagem??x).filter(x=>typeof x==='string')){const s=t.toLowerCase();algum=marcarErro(s.includes('quantidade')?'quantidade':s.includes('instrutor')?'instrutor':s.includes('veículo')?'veiculo':s.includes('data')?'data':'',t)||algum;}return algum;}
 const limparNova=()=>{f.reset();limparErros();categoria=categorias.includes('B')?'B':categorias[0]||'';aplicarCategoria(true);};
 aplicarCategoria(true);
 agendar.addEventListener('click',()=>{limparErros();janela.showModal();data.focus();});

 const lista=el('div',undefined,'op-provas-lista');
 raiz.append(cab,lista);
 // O histórico (montado mais abaixo) fica escondido até o botão "Histórico de provas"; carrega na primeira vez.
 queueMicrotask(()=>{historico.hidden=true;raiz.append(historico);});
 let historicoCarregado=false;
 const mostrarHistorico=sim=>{historico.hidden=!sim;lista.hidden=sim;verHistorico.textContent=sim?'Provas marcadas':'Histórico de provas';verHistorico.setAttribute('aria-pressed',String(sim));if(sim&&!historicoCarregado){historicoCarregado=true;carregarHistorico();}};
 verHistorico.addEventListener('click',()=>mostrarHistorico(historico.hidden));

 let ocupado=false,diasAtuais=[];const abertos=new Set();
 const rodar=async(tarefa,textoBase)=>{if(ocupado)return;ocupado=true;raiz.classList.add('op-provas-ocupado');try{const r=await tarefa();if(r===false)return;const texto=typeof textoBase==='function'?textoBase(r):textoBase;if(executar)await executar(async()=>{},texto);else mostrarToast(texto);await carregar();}catch(e){avisarErro(e?.message||'Não foi possível concluir.');}finally{ocupado=false;raiz.classList.remove('op-provas-ocupado');}};
 const textoCanceladas=n=>n?' '+plural(n,'aula da manhã foi cancelada','aulas da manhã foram canceladas')+' com o crédito devolvido, e os alunos receberam o aviso.':'';
 const previaDe=(dia,filtro)=>servico.previaDiaProva?servico.previaDiaProva(dia,filtro):null;

 // Marcar: a prévia, a conferência e só então grava. A tela do "Agendar prova" fecha durante a conferência e volta, com o
 // que foi preenchido, no "Voltar" (ou com a mensagem da API embaixo do campo).
 // 22/11/2026 (tarefa 11): o PUT grava o dia e já reserva o instrutor e o veículo (numa operação só, na API). 06/12/2026
 // (junção com o Matheus): a reserva avulsa do instrutor e do veículo não é chamada de novo depois (não reserva em dobro).
 f.onsubmit=e=>{e.preventDefault();if(ocupado||!validar())return;const dia=data.value;
  janela.close();
  rodar(async()=>{
   const previa=await previaDe(dia,{motoristaId:instrutor.value,veiculoId:veiculo.value});
   if(previa?.jaExiste){await avisarErro('Já existe prova marcada em '+formatarData(dia)+'.'+(gerencia?' Use o "Editar" dessa prova na lista.':' Para mudar algo nela, fale com a Gerência.'),{titulo:'Essa data já tem prova'});janela.showModal();return false;}
   // Antes de gravar, o resumo para conferir (o nosso, em pares) e a prévia do Matheus (o aviso do dia e as aulas canceladas).
   const resumo=el('div',undefined,'op-prova-resumo'),aviso=avisoDoDia(dia);
   if(aviso)resumo.append(el('p',aviso,'op-prova-resumo-alerta'));
   resumo.append(listaDeAulas(previa?.aulasCanceladas||[]));
   const ok=await confirmarAcao('Confira os dados antes de salvar.',{titulo:'Conferir a prova de '+formatarData(dia),confirmar:'Confirmar prova',
    itens:[['Data',porExtenso(dia)+' ('+quando(dia)+')'],['Categoria',NOMES_CATEGORIA[categoria]||categoria||'—'],['Horário','Manhã, até 11:00'],['Instrutor',textoDoSelect(instrutor)],['Veículo',textoDoSelect(veiculo)],['Reserva','Instrutor e veículo fora da agenda até 13:00']],
    conteudo:resumo,conferencia:'Conferi a data, o instrutor e o veículo.'});
   if(!ok){janela.showModal();return false;}
   let r;try{r=await servico.definirDiaProva(dia,{maxManha:'',maxTarde:'',motoristaId:instrutor.value,veiculoId:veiculo.value});}
   catch(erro){if(errosDaApi(erro)){janela.showModal();focarErro();return false;}throw erro;}
   const avisos=[],i=r?.instrutores?.find(x=>x.motoristaId===instrutor.value),v=r?.veiculos?.find(x=>x.veiculoId===veiculo.value);
   if(i?.aulasNoDia)avisos.push('O instrutor tem '+plural(i.aulasNoDia,'aula','aulas')+' antes das 13:00 que não puderam ser canceladas.');
   if(v?.aulasNoDia)avisos.push('O veículo tem '+plural(v.aulasNoDia,'aula','aulas')+' antes das 13:00 que não puderam ser canceladas.');
   if(avisos.length)avisarErro(avisos.join(' ')+' Remaneje essas aulas (na frota, "Realocar alunos").',{titulo:'Aulas na manhã da prova'});
   abertos.add(dia);limparNova();
   return Number(r?.aulasCanceladas)||0;
  },n=>'Prova de '+formatarData(dia)+' marcada.'+textoCanceladas(n));};

 // Editar (Gerência): a mesma conferência, com o antes e o depois.
 // 06/12/2026 (junção com o Matheus): no mesmo dia, o PUT do dia (tarefa 11) grava a quantidade e reserva o instrutor e o
 // veículo novos SEM liberar os que já estavam ("Liberar" devolve um deles à agenda). Com a data nova, a edição do Matheus
 // leva a prova (alunos, instrutor e veículo escolhidos) e o PUT do dia grava a quantidade na data nova.
 function editar(d,form){const dia=diaIso(d),c=form.elements,novaData=c.novaData.value||dia,novoInstrutor=c.instrutorId.value,novoVeiculo=c.veiculoId.value,mudaData=novaData!==dia;
  if(novaData<hojeBrasil()){avisarErro('A data da prova não pode estar no passado.');return;}
  const instrutoresAntes=d.instrutores||[],veiculosAntes=d.veiculos||[];
  const temInstrutor=instrutoresAntes.some(i=>i.motoristaId===novoInstrutor),temVeiculo=veiculosAntes.some(v=>v.veiculoId===novoVeiculo),mudaMax=d.maxManha!=null;
  if(!mudaData&&!mudaMax&&temInstrutor&&temVeiculo){mostrarToast('Nada mudou.');return;}
  const nomesInstrutor=instrutoresAntes.map(i=>i.instrutor),nomesVeiculo=veiculosAntes.map(v=>v.veiculo);
  // Depois: com a data nova, só os escolhidos vão; no mesmo dia, o escolhido entra ao lado dos que já estavam.
  const depois=(antes,tem,escolhido)=>(mudaData?[escolhido]:tem?antes:[...antes,escolhido]).join(', ');
  rodar(async()=>{
   const previa=await previaDe(novaData,{motoristaId:novoInstrutor,veiculoId:novoVeiculo,origem:dia});
   if(previa?.jaExiste){avisarErro('Já existe prova marcada em '+formatarData(novaData)+'. Escolha outra data.',{titulo:'Essa data já tem prova'});return false;}
   const alunosNaProva=alunosDoDia(d),resumo=el('div',undefined,'op-prova-resumo');
   resumo.append(linhaResumo('Data',porExtenso(novaData),{antes:porExtenso(dia),nota:mudaData?quando(novaData):'',alerta:mudaData?avisoDoDia(novaData):''}),
    linhaResumo('Instrutor',depois(nomesInstrutor,temInstrutor,textoDoSelect(c.instrutorId)),{antes:nomesInstrutor.join(', ')||'Nenhum'}),
    linhaResumo('Veículo',depois(nomesVeiculo,temVeiculo,textoDoSelect(c.veiculoId)),{antes:nomesVeiculo.join(', ')||'Nenhum'}));
   if(mudaData)resumo.append(linhaResumo('Alunos',alunosNaProva?plural(alunosNaProva,'aluno vai','alunos vão')+' para a nova data e '+(alunosNaProva===1?'recebe':'recebem')+' o aviso':'Nenhum aluno na prova'));
   resumo.append(listaDeAulas(previa?.aulasCanceladas||[]));
   const ok=await confirmarAcao(mudaData?'Confira o que muda antes de confirmar. A prova vai para a nova data com o instrutor e o veículo escolhidos; os da data antiga voltam para a agenda.':'Confira o que muda antes de confirmar. O instrutor e o veículo novos saem da agenda na manhã da prova; os que já estavam continuam reservados (use "Liberar" para devolver um deles à agenda).',{titulo:'Conferir a alteração da prova',confirmar:'Confirmar alteração',conteudo:resumo,conferencia:'Conferi a data, o instrutor e o veículo.'});
   if(!ok)return false;
   let canceladas=0;
   if(mudaData){const r=await servico.editarDiaProva(dia,{novaData,motoristaId:novoInstrutor,veiculoId:novoVeiculo});canceladas+=Number(r?.aulasCanceladas)||0;}
   const r=await servico.definirDiaProva(novaData,{maxManha:'',maxTarde:'',motoristaId:novoInstrutor,veiculoId:novoVeiculo});canceladas+=Number(r?.aulasCanceladas)||0;
   abertos.delete(dia);
   return canceladas;
  },n=>'Prova '+(mudaData?'remarcada para '+formatarData(novaData):'de '+formatarData(novaData)+' alterada')+'.'+textoCanceladas(n));}

 // Excluir (Gerência): desfaz tudo, com a conferência. 22/11/2026 (tarefa 11): excluir também libera o instrutor e o
 // veículo do dia (a API faz isso).
 function excluir(d){const dia=diaIso(d),n=(d.alunos||[]).length;
  rodar(async()=>{
   const resumo=el('div',undefined,'op-prova-resumo');
   resumo.append(linhaResumo('Data',porExtenso(dia)),
    linhaResumo('Alunos',n?plural(n,'aluno volta','alunos voltam')+' a aguardar a data da prova e '+(n===1?'recebe':'recebem')+' o aviso':'Nenhum aluno na prova'),
    linhaResumo('Instrutor e veículo',[...(d.instrutores||[]).map(i=>i.instrutor),...(d.veiculos||[]).map(v=>v.veiculo)].join(' · ')||'Nenhum',{alerta:(d.instrutores||[]).length+(d.veiculos||[]).length?'Voltam para a agenda na manhã desse dia.':''}));
   const ok=await confirmarAcao('A prova de '+formatarData(dia)+' sai da lista e não dá para desfazer pela tela.',{titulo:'Excluir dia de prova?',confirmar:'Excluir prova',perigo:true,conteudo:resumo,conferencia:'Conferi e quero excluir esta prova.'});
   if(!ok)return false;
   await servico.excluirDiaProva(dia);abertos.delete(dia);
  },'Prova de '+formatarData(dia)+' excluída.');}

 // 25/11/2026 (pedido do usuário): a categoria da prova é a do veículo dela (ônibus → prova de ônibus); sem veículo, a das
 // provas dos alunos já colocados. Com a categoria, a busca só mostra os alunos matriculados nela e não pergunta o tipo.
 function categoriaDaProva(d){
  const doVeiculo=(d.veiculos||[]).map(v=>veiculos.find(x=>x.id===v.veiculoId)?.categoria).find(Boolean);if(doVeiculo)return doVeiculo;
  const tipos=(d.alunos||[]).map(x=>semAcento(x.tipo));return tipos.some(t=>t.includes('onibus'))?'D':tipos.some(t=>t.includes('moto'))?'A':tipos.some(t=>t.includes('carro'))?'B':'';
 }
 // As categorias do aluno: as da matrícula (AB, AD...) e as do cadastro (a mesma lista que a ficha dele usa).
 const categoriasDoAluno=a=>['A','B','D'].filter(c=>(String(a.categoria||'').toUpperCase()+(a.categorias||[]).join('').toUpperCase()).includes(c));
 const nomeCategoria=c=>(NOMES_CATEGORIA[c]||c||'').toLowerCase();

 // Os alunos da prova: a lista (com "Tirar da prova") e "Colocar aluno", com a busca pelo nome ou CPF.
 function blocoAlunos(d){
  const dia=diaIso(d),caixa=el('div',undefined,'op-prova-alunos'),doDia=d.alunos||[],ids=new Set(doDia.map(x=>x.alunoId)),cat=categoriaDaProva(d);
  const cabeca=el('div',undefined,'op-prova-alunos-cabeca');cabeca.append(el('h4','Alunos na prova'),el('span',String(doDia.length),'op-prova-alunos-numero'));
  caixa.append(cabeca);
  if(doDia.length){const ul=el('ul',undefined,'op-prova-alunos-lista');
   for(const x of doDia){const li=el('li'),info=el('div',undefined,'op-prova-aluno-info');info.append(el('strong',x.nome),el('span',[x.cpf?'CPF '+formatarCpf(x.cpf):'',x.tipo].filter(Boolean).join(' · ')));li.append(info,el('span',x.situacao,CLASSE_SITUACAO[x.situacao]||'op-badge'));li.dataset.opAlunoNaProva=x.alunoId;
    if(x.situacao==='Agendado'&&servico.tirarDaProva){const tirar=botao('Tirar da prova',()=>rodar(async()=>{if(!await confirmarAcao(x.nome+' sai da prova de '+formatarData(dia)+' e volta a aguardar a data.',{titulo:'Tirar da prova?',confirmar:'Tirar da prova'}))return false;await servico.tirarDaProva(x.alunoId,x.tentativaId);},x.nome+' saiu da prova.'),'op-link op-link-perigo');tirar.dataset.opTirarDaProva=x.alunoId;li.append(tirar);}
    ul.append(li);}
   caixa.append(ul);
  }else caixa.append(el('p','Nenhum aluno nesta prova ainda.','op-prova-sem-alunos'));
  if(!servico.colocarNaProva||faltam(dia)<0)return caixa;
  // 06/12/2026 (junção com o Matheus): com a capacidade por dia, a prova lotada não oferece "Colocar aluno".
  if(lotado(d)){const nota=el('p','Prova lotada: '+alunosDoDia(d)+' de '+plural(d.maxManha,'aluno','alunos')+'. '+(gerencia?'Para colocar mais, aumente a quantidade no "Editar".':'Para colocar mais, fale com a Gerência.'),'op-prova-sem-alunos');nota.dataset.opProvaLotada=dia;caixa.append(nota);return caixa;}

  const colocar=el('div',undefined,'op-prova-colocar'),cabecaColocar=el('div',undefined,'op-prova-colocar-cabeca');
  cabecaColocar.append(el('h4','Colocar aluno'),el('span',cat?'Só alunos com categoria '+cat+' ('+nomeCategoria(cat)+')':'Escolha o veículo da prova para filtrar pela categoria','op-prova-colocar-filtro'));
  const busca=entrada('search','');busca.placeholder='Digite o nome ou o CPF do aluno';busca.autocomplete='off';busca.dataset.opBuscaAlunoProva=dia;busca.classList.add('op-prova-busca');busca.setAttribute('aria-label','Buscar aluno para colocar na prova de '+formatarData(dia));
  const resultados=el('div',undefined,'op-prova-resultados');resultados.setAttribute('aria-live','polite');
  const LIMITE=6;
  busca.addEventListener('input',()=>{
   resultados.replaceChildren();const termo=semAcento(busca.value.trim()),numeros=busca.value.replace(/\D/g,'');if(termo.length<2&&numeros.length<3)return;
   const encontrados=alunos.filter(a=>!a.somenteAgenda&&!a.excluidoEm&&(semAcento(a.nome).includes(termo)||(numeros.length>=3&&String(a.cpf||a.documento||'').replace(/\D/g,'').includes(numeros))));
   const aptos=cat?encontrados.filter(a=>categoriasDoAluno(a).includes(cat)):encontrados.filter(a=>categoriasDoAluno(a).length);
   const fora=encontrados.length-aptos.length;
   if(!aptos.length){resultados.append(el('p',encontrados.length?'Nenhum aluno com categoria '+(cat?cat+' ('+nomeCategoria(cat)+')':'prática')+' encontrado.':'Nenhum aluno encontrado.','op-prova-resultados-nada'));return;}
   for(const a of [...aptos].sort(porNome).slice(0,LIMITE)){
    const linha=el('div',undefined,'op-prova-resultado'),info=el('div',undefined,'op-prova-aluno-info');const cats=categoriasDoAluno(a);info.append(el('strong',a.nome),el('span',[a.cpf?'CPF '+formatarCpf(a.cpf):'',cats.length?(cats.length>1?'Categorias ':'Categoria ')+cats.join(', '):''].filter(Boolean).join(' · ')));linha.append(info);
    if(ids.has(a.id))linha.append(el('span','Já está nesta prova','op-badge'));
    else{
     // Com a categoria da prova, o tipo já é dela; sem ela, pergunta só entre as categorias da matrícula do aluno.
     const opcoes=PRATICAS.filter(([c])=>cat?c===cat:categoriasDoAluno(a).includes(c));let tipo=null;
     if(opcoes.length>1){tipo=select(opcoes.map(([,v,t])=>[v,t]));tipo.dataset.opTipoProvaAluno=a.id;tipo.classList.add('op-prova-resultado-tipo');linha.append(tipo);}
     const valor=()=>tipo?tipo.value:opcoes[0][1];
     const por=botao('Colocar na prova',()=>rodar(()=>servico.colocarNaProva(a.id,valor(),dia),a.nome+' colocado na prova de '+formatarData(dia)+'.'),'op-button op-button-primary');por.dataset.opColocarNaProva=a.id;linha.append(por);
    }
    resultados.append(linha);}
   const notas=[];if(aptos.length>LIMITE)notas.push('Mostrando '+LIMITE+' de '+aptos.length+'. Continue digitando para achar o aluno.');if(fora)notas.push(plural(fora,'aluno encontrado não tem','alunos encontrados não têm')+' a categoria '+(cat||'prática')+' e não '+(fora===1?'aparece':'aparecem')+'.');
   if(notas.length)resultados.append(el('p',notas.join(' '),'op-prova-resultados-nota'));
  });
  colocar.append(cabecaColocar,busca,resultados);caixa.append(colocar);return caixa;
 }

 const nomeProprio=t=>String(t||'').toLowerCase().replace(/(^|[\s'-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).replace(/ (De|Da|Do|Dos|Das|E) /g,m=>m.toLowerCase());
 // O veículo como "modelo" + a placa em destaque (o texto da API vem "modelo · placa").
 const textoVeiculo=v=>{const frag=document.createDocumentFragment(),[modelo,placa]=String(v.veiculo||'—').split(' · ');frag.append(document.createTextNode(modelo));if(placa)frag.append(el('span',placa,'op-prova-placa-texto'));return frag;};

 // Um item da lista: a data em destaque, o dia e a distância, a categoria, o instrutor e o veículo (com a placa) em blocos
 // separados, a conta de alunos e as ações.
 function itemDaProva(d){
  const dia=diaIso(d),item=el('article',undefined,'op-prova');item.dataset.opDiaProva=dia;
  const topo=el('div',undefined,'op-prova-topo'),dataCaixa=el('div',undefined,'op-prova-data'),dt=dataDe(dia);
  // 25/11/2026 (pedido do usuário): a data num bloco (dia da semana, número e mês) e, ao lado, o título, uma linha discreta
  // (quando e a categoria) e o instrutor e o veículo como uma ficha (rótulo à esquerda, valor à direita), sem caixinhas.
  dataCaixa.append(el('span',dt.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),'op-prova-data-semana'),el('strong',String(dt.getDate()).padStart(2,'0')),el('span',dt.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''),'op-prova-data-mes'));
  const info=el('div',undefined,'op-prova-info'),cat=categoriaDaProva(d);
  const titulo=el('div',undefined,'op-prova-titulo');titulo.append(el('strong',maiuscula(dt.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))));
  // 15/12/2026 (pedido do usuário): o "quando" numa linha só (em destaque) e a categoria e o horário embaixo, sem quebrar
  // no meio da frase.
  const meta=el('div',undefined,'op-prova-meta op-prova-meta-linhas');meta.append(el('span',maiuscula(quando(dia)),'op-prova-quando'),el('span',[cat?'Prova de '+nomeCategoria(cat):'',`Manhã, até 11:00`].filter(Boolean).join(' · ')));
  const ficha=el('dl',undefined,'op-prova-ficha');
  const linhaFicha=(rotulo,valores)=>{const dd=el('dd');if(valores.length)dd.append(...valores);else{dd.textContent='Nenhum';dd.classList.add('op-prova-vazio-texto');}ficha.append(el('dt',rotulo),dd);};
  // 22/11/2026 (tarefa 11): o dia marcado não fica sem instrutor nem sem veículo: o último não tem "Liberar" (a API
  // também recusa); para tirar todos, "Excluir". 06/12/2026 (junção com o Matheus): "Liberar" fica ao lado de cada nome,
  // só para a Gerência (a liberação é dela), para devolver à agenda o que ficou depois do "Editar" (que mantém os dois).
  // 06/12/2026 (junção com o Matheus): o último sai só pelo "Excluir", mesmo no dia sem limite de alunos (maxManha nulo):
  // a API confere se o dia existe, e não o limite (409).
  const listaInstrutores=d.instrutores||[],listaVeiculos=d.veiculos||[];
  const podeLiberar=lista=>lista.length>1;
  const liberavel=lista=>gerencia&&faltam(dia)>=0&&podeLiberar(lista);
  const reservado=(conteudo,liberar,marca)=>{const linha=el('span',undefined,'op-dias-prova-veiculo');linha.append(conteudo);if(liberar){const tirar=botao('Liberar',liberar,'op-link');tirar.dataset[marca[0]]=marca[1];linha.append(tirar);}return linha;};
  linhaFicha('Instrutor',listaInstrutores.map(i=>reservado(nomeProprio(i.instrutor||'—'),liberavel(listaInstrutores)&&(()=>rodar(()=>servico.liberarInstrutorProva(dia,i.motoristaId),'Instrutor liberado.')),['opLiberarInstrutorProva',i.motoristaId])));
  linhaFicha('Veículo',listaVeiculos.map(v=>reservado(textoVeiculo(v),liberavel(listaVeiculos)&&(()=>rodar(()=>servico.liberarVeiculoProva(dia,v.veiculoId),'Veículo liberado.')),['opLiberarVeiculoProva',v.veiculoId])));
  // 15/12/2026 (pedido do usuário: o cartão estava embolado): o instrutor e o veículo saem do bloco do título e viram uma
  // coluna própria (rótulo em cima, valor embaixo), separada por uma linha fina.
  info.append(titulo,meta);
  const remanejar=[...listaInstrutores,...listaVeiculos].reduce((s,x)=>s+(x.aulasNoDia||0),0);
  if(remanejar)info.append(el('span',plural(remanejar,'aula','aulas')+' na manhã a remanejar','op-checklist-alerta'));
  // A conta de alunos com o limite do dia ("3 de 8 alunos"; lotado avisa).
  const n=alunosDoDia(d),cheio=lotado(d);
  // 15/12/2026 (pedido do usuário): as vagas como um bloco (o número em destaque, o total e uma barra de ocupação).
  const conta=el('div',undefined,'op-prova-vagas'+(n?'':' op-prova-vagas-zero')+(cheio?' op-prova-vagas-cheia':''));conta.dataset.opContaAlunos=String(n);if(cheio)conta.title='Lotado';
  const numVagas=el('div',undefined,'op-prova-vagas-num');numVagas.append(el('strong',String(n)),el('span',n===1?'aluno':'alunos'));
  conta.append(el('small','Alunos na prova','op-prova-vagas-rotulo'),numVagas);
  const acoes=el('div',undefined,'op-prova-acoes');
  const verAlunos=botao(abertos.has(dia)?'Fechar alunos':'Ver alunos',()=>{if(abertos.has(dia))abertos.delete(dia);else abertos.add(dia);pintar();},'op-button op-button-outline');verAlunos.dataset.opVerAlunosProva=dia;verAlunos.setAttribute('aria-expanded',String(abertos.has(dia)));
  acoes.append(verAlunos);
  let formEdicao=null;
  if(gerencia&&faltam(dia)>=0){
   const ed=botao('Editar',()=>{formEdicao.hidden=!formEdicao.hidden;ed.setAttribute('aria-expanded',String(!formEdicao.hidden));if(!formEdicao.hidden)formEdicao.elements.novaData.focus();},'op-button op-button-outline');ed.dataset.opEditarDiaProva=dia;ed.setAttribute('aria-expanded','false');
   const ex=botao('Excluir',()=>excluir(d),'op-button op-button-outline op-prova-excluir');ex.dataset.opExcluirDiaProva=dia;
   acoes.append(ed,ex);
   formEdicao=el('form',undefined,'op-provas-nova op-prova-edicao');formEdicao.hidden=true;
   const nd=entrada('date',dia),nq=entrada('number',d.maxManha??''),ni=seletorInstrutor(instrutores),nv=seletorVeiculo(veiculos);
   nd.min=hojeBrasil();nd.required=true;nd.name='novaData';nq.name='maxManha';nq.min='1';nq.max='200';nq.placeholder='Ex.: 8';ni.name='instrutorId';nv.name='veiculoId';ni.required=true;nv.required=true;
   garantirOpcao(ni,d.instrutores?.[0]?.motoristaId,d.instrutores?.[0]?.instrutor);garantirOpcao(nv,d.veiculos?.[0]?.veiculoId,d.veiculos?.[0]?.veiculo);
   const valoresAtuais=()=>{nd.value=dia;nq.value=d.maxManha??'';ni.value=d.instrutores?.[0]?.motoristaId||'';nv.value=d.veiculos?.[0]?.veiculoId||'';};
   valoresAtuais();ligarPar(ni,nv,instrutores,veiculos);
   const cancelar=botao('Cancelar',()=>{formEdicao.reset();valoresAtuais();formEdicao.hidden=true;ed.setAttribute('aria-expanded','false');},'op-button op-button-outline');
   const salvar=el('button','Revisar alteração','op-button op-button-primary');salvar.type='submit';
   const botoes=el('div',undefined,'op-prova-edicao-botoes');botoes.append(cancelar,salvar);
   formEdicao.append(el('h3','Editar prova','op-provas-nova-titulo'),campo('Data da prova',nd),campo('Instrutor da prova',ni),campo('Veículo da prova',nv),botoes);
   formEdicao.onsubmit=e=>{e.preventDefault();if(formEdicao.reportValidity())editar(d,formEdicao);};
  }
  topo.append(dataCaixa,info,ficha,conta,acoes);item.append(topo);
  if(formEdicao)item.append(formEdicao);
  if(abertos.has(dia)){item.classList.add('op-prova-aberta');item.append(blocoAlunos(d));}
  return item;
 }

 // 25/11/2026 (pedido do usuário): o histórico das provas que já passaram. Cada uma mostra a data, o instrutor, o veículo e
 // o resumo dos resultados; o clique abre os alunos com o resultado de cada um e o aproveitamento. Só leitura.
 const historico=el('section',undefined,'op-provas-historico');historico.dataset.opHistoricoProvas='';
 const cabHist=el('div',undefined,'op-provas-historico-cabeca');
 const periodo=select([['30','Últimos 30 dias'],['90','Últimos 90 dias'],['180','Últimos 6 meses'],['365','Último ano']],'90');periodo.dataset.opPeriodoHistorico='';
 const campoPeriodo=campo('Selecione o período do histórico',periodo);campoPeriodo.className='op-provas-campo-topo';
 cabHist.append(campoPeriodo,el('p','Clique em uma prova para ver os alunos e os resultados.','op-provas-historico-ajuda'));
 const listaHist=el('div',undefined,'op-provas-historico-lista');
 historico.append(cabHist,listaHist);
 const somarDias=(iso,n)=>{const d=dataDe(iso);d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);};
 const contarSituacoes=al=>({aprovados:al.filter(x=>x.situacao==='Aprovado').length,reprovados:al.filter(x=>x.situacao==='Reprovado').length,faltas:al.filter(x=>x.situacao==='Faltou').length,semResultado:al.filter(x=>x.situacao==='Agendado').length});
 function itemDoHistorico(d){
  const dia=diaIso(d),dt=dataDe(dia),al=d.alunos||[],c=contarSituacoes(al),cat=categoriaDaProva(d);
  const item=el('details',undefined,'op-prova-hist');item.dataset.opProvaHistorico=dia;
  const resumo=el('summary',undefined,'op-prova-hist-resumo');
  const dataCaixa=el('div',undefined,'op-prova-data op-prova-data-passada');dataCaixa.append(el('span',dt.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),'op-prova-data-semana'),el('strong',String(dt.getDate()).padStart(2,'0')),el('span',dt.toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}).replace('.','').replace(' de ','/'),'op-prova-data-mes'));
  const info=el('div',undefined,'op-prova-info');
  const titulo=el('div',undefined,'op-prova-titulo');titulo.append(el('strong',maiuscula(dt.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}))));
  const n=-faltam(dia),meta=el('div',undefined,'op-prova-meta');meta.append(el('span',n===1?'Ontem':'Há '+n+' dias'));if(cat)meta.append(el('span','Prova de '+nomeCategoria(cat)));meta.append(el('span',plural(al.length,'aluno','alunos')));
  const ficha=el('dl',undefined,'op-prova-ficha');
  const linha=(rotulo,valor)=>{const dd=el('dd');if(valor)dd.append(valor);else{dd.textContent='Nenhum';dd.classList.add('op-prova-vazio-texto');}ficha.append(el('dt',rotulo),dd);};
  const nomes=(d.instrutores||[]).map(i=>nomeProprio(i.instrutor||'—')).join(', ');linha('Instrutor',nomes?document.createTextNode(nomes):null);
  let veic=null;if((d.veiculos||[]).length){veic=document.createDocumentFragment();(d.veiculos||[]).forEach((v,k)=>{if(k)veic.append(document.createTextNode(', '));veic.append(textoVeiculo(v));});}
  linha('Veículo',veic);
  info.append(titulo,meta,ficha);
  // O resumo dos resultados, à direita.
  const placar=el('div',undefined,'op-prova-hist-placar');
  const ponto=(numero,rotulo,classe)=>{const p=el('span',undefined,'op-prova-hist-ponto '+classe);p.append(el('strong',String(numero)),el('small',rotulo));return p;};
  if(al.length){placar.append(ponto(c.aprovados,c.aprovados===1?'aprovado':'aprovados','op-prova-hist-ok'),ponto(c.reprovados,c.reprovados===1?'reprovado':'reprovados','op-prova-hist-erro'),ponto(c.faltas,c.faltas===1?'falta':'faltas','op-prova-hist-falta'));}
  else placar.append(el('span','Sem alunos','op-prova-hist-sem'));
  const seta=el('span',undefined,'op-prova-hist-seta');seta.setAttribute('aria-hidden','true');
  resumo.append(dataCaixa,info,placar,seta);item.append(resumo);
  // Os detalhes: o aproveitamento e os alunos com o resultado.
  const detalhes=el('div',undefined,'op-prova-hist-detalhes');
  const avaliados=c.aprovados+c.reprovados;
  const numeros=el('div',undefined,'op-prova-hist-numeros');
  const numero=(rotulo,valor,extra)=>{const b=el('div');b.append(el('small',rotulo),el('strong',valor));if(extra)b.append(el('span',extra));return b;};
  numeros.append(numero('Alunos na prova',String(al.length)),numero('Aprovados',String(c.aprovados)),numero('Reprovados',String(c.reprovados)),numero('Faltaram',String(c.faltas)),
   numero('Aproveitamento',avaliados?Math.round(c.aprovados*100/avaliados)+'%':'—',avaliados?'dos que fizeram a prova':''));
  detalhes.append(numeros);
  if(c.semResultado)detalhes.append(el('p',plural(c.semResultado,'aluno ainda está','alunos ainda estão')+' sem resultado registrado. O instrutor da prova registra no app dele.','op-prova-hist-pendente'));
  if(al.length){const ul=el('ul',undefined,'op-prova-alunos-lista');
   for(const x of [...al].sort(porNome)){const li=el('li'),inf=el('div',undefined,'op-prova-aluno-info');inf.append(el('strong',x.nome),el('span',[x.cpf?'CPF '+formatarCpf(x.cpf):'',x.tipo].filter(Boolean).join(' · ')));
    li.append(inf,el('span',x.situacao==='Agendado'?'Sem resultado':x.situacao,CLASSE_SITUACAO[x.situacao]||'op-badge'));ul.append(li);}
   detalhes.append(ul);
  }else detalhes.append(el('p','Nenhum aluno foi colocado nesta prova.','op-prova-sem-alunos'));
  item.append(detalhes);
  return item;
 }
 async function carregarHistorico(){
  const hoje=hojeBrasil(),ate=somarDias(hoje,-1),de=somarDias(hoje,-Number(periodo.value));
  listaHist.replaceChildren(el('p','Carregando o histórico...','op-help'));
  let dias;try{dias=await servico.diasProva({de,ate});}catch(e){listaHist.replaceChildren(el('p',e.message,'op-help'));return;}
  const ordenados=[...dias].sort((a,b)=>diaIso(b).localeCompare(diaIso(a)));
  if(!ordenados.length){const vazio=el('div',undefined,'op-dias-prova-vazio');vazio.append(el('strong','Nenhuma prova nesse período'),el('span','As provas aparecem aqui no dia seguinte à data da prova.'));listaHist.replaceChildren(vazio);return;}
  listaHist.replaceChildren(...ordenados.map(itemDoHistorico));
 }
 periodo.addEventListener('change',carregarHistorico);

 function pintar(){
  contador.textContent=diasAtuais.length?plural(diasAtuais.length,'prova','provas')+' nos próximos 60 dias':'';
  const titulo=el('div',undefined,'op-provas-lista-cabeca');titulo.append(el('h3','Provas marcadas','op-provas-lista-titulo'),contador);
  if(!diasAtuais.length){const vazio=el('div',undefined,'op-dias-prova-vazio');vazio.append(el('strong','Nenhuma prova marcada'),el('span','Clique em “Agendar prova” para marcar a primeira.'));lista.replaceChildren(titulo,vazio);return;}
  lista.replaceChildren(titulo,...diasAtuais.map(itemDaProva));
 }

 async function carregar(){
  let dias;try{dias=await servico.diasProva({});}catch(e){lista.replaceChildren(el('p',e.message,'op-help'));return;}
  diasAtuais=[...dias].sort((a,b)=>diaIso(a).localeCompare(diaIso(b)));
  // 25/11/2026 (pedido do usuário): ao entrar, as provas vêm com os alunos fechados; abrem no "Ver alunos".
  pintar();
 }
 carregar();
 // 15/12/2026: depois do microtask que põe o histórico na tela (o queueMicrotask lá de cima).
 if(['30','90','180','365'].includes(String(periodoInicial??'')))periodo.value=String(periodoInicial);
 if(visao==='historico')queueMicrotask(()=>mostrarHistorico(true));
 return raiz;
}
