// 06/12/2026 (indicadores): dados fictícios das 4 rotas de indicadores para o modo local (laboratório) e para os testes
// das telas. Mesmo formato do contrato da API (GET indicadores/unidade, indicadores/rede, indicadores/recepcao e
// indicadores/instrutor/me), com datas em volta de hoje e números coerentes entre si. Não vai na entrega (dev/).
import {hojeBrasil,somarDias,agoraBrasil} from '../shared/js/calendario.js';
import {desempenhoInstrutor} from '../shared/js/desempenhoInstrutor.js';
import {aulasDoInstrutor,podeRegistrar,resumoInstrutor} from '../instrutor/js/dominio.js';
// 14/12/2026 (indicadores de negócio): GET indicadores/aprovacao e indicadores/negocio (e os campos novos da Recepção e do
// Instrutor) ficam em indicadoresNegocioLocal.js, com o mesmo escopo da API.
import {indicadoresAprovacaoLocal,indicadoresNegocioLocal,contratosVencendoLocal,minhaConversaoLocal,aprovacaoInstrutorLocal,UNIDADES_REDE} from './indicadoresNegocioLocal.js';
export {indicadoresAprovacaoLocal,indicadoresNegocioLocal,UNIDADES_REDE,MENSAGEM_FORA_DO_NEGOCIO} from './indicadoresNegocioLocal.js';

const r1=v=>Math.round(v*10)/10;
// Bloco NUMERO do contrato: variacao = valor − anterior; status só com meta ("atencao" até 5 pontos pior que a meta).
export function numero(valor,anterior,{formato='percentual',sentido='maior',meta=null,dica=''}={}){
 const variacao=valor==null||anterior==null?null:r1(valor-anterior);
 let status=null;
 if(meta!=null&&valor!=null){const falta=sentido==='menor'?valor-meta:meta-valor;status=falta<=0?'ok':falta<=5?'atencao':'fora';}
 return {valor,anterior,variacao,formato,sentido,meta,status,dica};
}
const lista=(itens,total=itens.length)=>({total,maisAntigoEm:itens.length?itens.map(i=>i.em).sort()[0]:null,itens:itens.slice(0,3)});
// 07/12/2026 (indicadores): alunoId, como na API: o aluno do item (null no que não é de aluno: veículo, instrutor, SIT).
const item=(id,tipo,titulo,detalhe,em,{vencido=false,quantidade=null,dica='',alunoId=null}={})=>({id,tipo,titulo,detalhe,em,vencido,quantidade,dica,alunoId});
const dia=(n,hora='09:00')=>somarDias(hojeBrasil(),n)+'T'+hora+':00';
const dm=iso=>iso.slice(8,10)+'/'+iso.slice(5,7);

export const UNIDADES_LOCAIS=Object.freeze([{id:'u-cobilandia',nome:'Cobilândia'},{id:'u-santa-rita',nome:'Santa Rita'}]);

// GET indicadores/unidade (Gerência). Escala os números pelo período para a troca de filtro aparecer na tela.
// 14/12/2026 (indicadores de negócio): unidades = as do perfil (o Master abre qualquer unidade da rede).
export function indicadoresUnidadeLocal({dias=30,categoria=null,unidadeId}={},{unidades:opcoes=UNIDADES_LOCAIS}={}){
 const unidade=opcoes.find(u=>u.id===unidadeId)||opcoes[0],ajuste=dias===7?-2:dias===90?1.5:0,ate=somarDias(hojeBrasil(),-1);
 return {unidadeId:unidade.id,unidade:unidade.nome,unidades:opcoes.map(u=>({...u})),dias,de:somarDias(ate,-(dias-1)),ate,categoria,
  numeros:{
   aulasRealizadas:{...numero(r1(88+ajuste),86.5,{meta:90,dica:'3.010 de 3.420 aulas marcadas foram dadas. Meta 90%. Antes: 86,5%.'}),perdaAluno:8.9,perdaAutoescola:3.1},
   ocupacao:numero(r1(81+ajuste),79,{meta:80,dica:'Aulas em horários da grade com o veículo pronto. Meta 80%. Antes: 79%.'}),
   capacidade14Dias:{percentualVendido:84,limite:85,filaDias:9,limiteFila:21,status:'atencao',dica:'Horários dos próximos 14 dias já vendidos. Acima de 85% falta vaga.',
    categorias:[{categoria:2,percentualVendido:89,filaDias:9,status:'atencao'},{categoria:1,percentualVendido:62,filaDias:2,status:'ok'}]},
   frotaDisponivel:{disponiveis:13,total:14,dica:'13 de 14 veículos prontos para aula agora (sem os da reserva).',periodo:numero(96.4,98,{dica:'Horários da grade com o veículo pronto: 96,4%. Antes: 98%.'})},
   // 14/12/2026 (indicadores de negócio): a mesma conta ajustada do GET aprovacao (TaxaReadDto).
   aprovacaoPrimeiraPratica:{...numero(70.6,65.6,{dica:'17 de 24 alunos aprovados na 1ª prova prática feita (bruta 70,8%). Ajustada pela média da rede (69,7%). Antes: 65,6%.'}),bruta:70.8,n:24,amostraMinima:8,rede:null},
   satisfacao:{...numero(4.6,4.6,{formato:'nota',dica:'Nota média das aulas, de 1 a 5 (212 avaliações). Antes: 4,6.'}),notasBaixas:3.2,taxaResposta:41.5}},
  instrutores:{total:9,itens:[
   {id:'m-paulo',nome:'Paulo Henrique Souza',utilizacao:52.3,aprovacaoPrimeira:60,satisfacao:4.1,documento:'Credenciamento vencido',critico:true},
   {id:'m-marcelo',nome:'Marcelo Duarte',utilizacao:61.8,aprovacaoPrimeira:75,satisfacao:4.4,documento:'CNH: 12 dias',critico:false},
   {id:'m-rafael',nome:'Rafael Lima',utilizacao:64.0,aprovacaoPrimeira:null,satisfacao:4.7,documento:null,critico:false},
   {id:'m-ana',nome:'Ana Beatriz Rocha',utilizacao:70.2,aprovacaoPrimeira:80,satisfacao:4.8,documento:null,critico:false},
   {id:'m-joao',nome:'João Pedro Alves',utilizacao:74.9,aprovacaoPrimeira:66.7,satisfacao:null,documento:null,critico:false}]},
  paraResolver:{
   aulasEmRisco:lista([item('v-rqe4b21','veiculo','RQE4B21','Em manutenção · trocar o carro',dia(0,'15:00'),{vencido:true,quantidade:5,dica:'5 aulas; a 1ª hoje às 15:00.'}),
    item('m-paulo','instrutor','Paulo Henrique Souza','Sem credenciamento · trocar instrutor',dia(1),{quantidade:4,dica:'4 aulas; a 1ª amanhã às 09:00.'}),
    item('v-rqk7d18','veiculo','RQK7D18','Alerta no checklist · liberar ou trocar',dia(2,'10:00'),{quantidade:3,dica:'3 aulas; a 1ª em '+dm(dia(2))+' 10:00.'})],12),
   aguardandoDecisao:lista([item('s-mariana','atestado','Mariana Costa','Atestado · aceitar ou recusar',dia(-2,'09:30'),{vencido:true,dica:'Enviado em '+dm(dia(-2))+' 09:30.',alunoId:'a-mariana'}),
    item('k-leandro','contratacao','Leandro Vieira','Contratação · aprovar',dia(-2,'14:00'),{dica:'Pedida em '+dm(dia(-2))+' 14:00.',alunoId:'a-leandro'}),
    item('t-vitor','substituicao','Vitor Almeida','Substituição · decidir',dia(-1,'11:00'),{dica:'Pedida pela Recepção em '+dm(dia(-1))+' 11:00.',alunoId:'a-vitor'})],6),
   frota:lista([item('v-rqe4b21','manutencao','RQE4B21','Troca da embreagem · cobrar a oficina',dia(-4),{vencido:true,dica:'Previsão de entrega era '+dm(dia(-1))+'.'}),
    item('v-rqk7d18','alerta','RQK7D18','Pneus · avaliar e liberar',dia(-2)),
    item('v-rqf2a09','preventiva','RQF2A09','Preventiva · agendar',dia(9,'00:00'),{dica:'Preventiva vence em '+dm(dia(9))+'.'})],3),
   documentosInstrutor:lista([item('m-paulo','credenciamento','Paulo Henrique Souza','Credenciamento · cobrar renovação',dia(-6,'00:00'),{vencido:true,dica:'Venceu em '+dm(dia(-6))+'.'}),
    item('m-marcelo','cnh','Marcelo Duarte','CNH · pedir a nova',dia(12,'00:00'),{dica:'CNH vence em '+dm(dia(12))+'.'})],2)},
  ocupacaoPorHora:[36,66,87,92,90,82,60,74,86,90,88,84,77,58,43,28].map((taxa,i)=>({hora:6+i,aulas:Math.round(taxa*14/100),frota:14,capacidade:14,taxa}))};
}

// 14/12/2026 (indicadores por carro): GET indicadores/carros. unidades: as que o perfil lê (a Gerência do laboratório lê
// as duas, como no seletor do painel); unidadeId fora delas é recusada como na API (403); sem unidadeId, todas (a visão
// geral do Master). Os números escalam pelo período, como os do painel.
export const MENSAGEM_CARROS_FORA='Você não tem acesso aos carros desta unidade.';
const CARROS_LOCAIS=Object.freeze([
 // [id, placa, modelo, categoria, unidade, situação, realizadas, antes, ocupação, antes, canceladas, faltas, dias parado, checklists, alerta aberto, alerta]
 ['v-rqe4b21','RQE4B21','Onix',2,'u-cobilandia','manutencao',41,58,46.2,71.5,3,1,4.5,1,false,'Em manutenção'],
 ['v-rqk7d18','RQK7D18','HB20',2,'u-cobilandia','pronto',88,84,83.1,80.4,5,2,0,2,true,'Alerta no checklist'],
 ['v-rqf2a09','RQF2A09','Argo',2,'u-cobilandia','pronto',102,97,97.4,93.0,4,1,0,0,false,'Ocupação alta'],
 ['v-rqa1c33','RQA1C33','Onix',2,'u-cobilandia','pronto',91,93,86.0,88.2,6,2,0,0,false,null],
 ['v-rqb5d40','RQB5D40','Polo',2,'u-cobilandia','indisponivel',79,75,78.5,74.1,2,3,0.5,0,false,null],
 ['v-rqm2e55','RQM2E55','CG 160',1,'u-cobilandia','pronto',64,60,72.3,70.8,1,1,0,0,false,null],
 ['v-rqr9f12','RQR9F12','HB20',2,'u-cobilandia','reserva',0,4,null,null,0,0,0,0,false,null],
 ['v-sra3g77','SRA3G77','Onix',2,'u-santa-rita','pronto',95,90,89.9,85.2,3,0,0,0,false,null],
 ['v-srb8h21','SRB8H21','Argo',2,'u-santa-rita','pronto',35,52,33.0,49.5,7,4,0,1,false,'Ocupação baixa'],
 ['v-src4j60','SRC4J60','Fazer 250',1,'u-santa-rita','pronto',58,55,69.4,66.0,2,1,0,0,false,null]]);
export function indicadoresCarrosLocal({dias=30,categoria=null,unidadeId}={},{unidades=UNIDADES_LOCAIS}={}){
 if(unidadeId&&!unidades.some(u=>u.id===unidadeId))throw new Error(MENSAGEM_CARROS_FORA);
 const escala=dias/30,ate=somarDias(hojeBrasil(),-1),escopo=unidadeId?[unidadeId]:unidades.map(u=>u.id),nome=id=>[...UNIDADES_LOCAIS,...UNIDADES_REDE].find(u=>u.id===id)?.nome||'';
 const itens=CARROS_LOCAIS.filter(c=>escopo.includes(c[4])&&(!categoria||c[3]===Number(categoria))).map(([id,placa,modelo,cat,unidade,situacao,feitas,antes,oc,ocAntes,canceladas,faltas,parado,checklists,aberto,alerta])=>{
  const r=Math.round(feitas*escala),ra=Math.round(antes*escala);
  return {id,placa,modelo,categoria:cat,unidadeId:unidade,unidade:nome(unidade),situacao,
   realizadas:numero(r,ra,{formato:'numero',dica:r+(r===1?' aula dada':' aulas dadas')+' com o carro. Antes: '+ra+'.'}),
   ocupacao:numero(oc,ocAntes,{dica:oc==null?'':'Aulas em horários com o carro pronto. Antes: '+String(ocAntes).replace('.',',')+'%.'}),
   canceladas:Math.round(canceladas*escala),faltas:Math.round(faltas*escala),diasParado:r1(parado*escala),checklistsComProblema:checklists,alertaAberto:aberto,alerta,critico:alerta!=null};
 }).sort((a,b)=>Number(b.critico)-Number(a.critico)||(a.ocupacao.valor??1e9)-(b.ocupacao.valor??1e9)||a.placa.localeCompare(b.placa));
 return {unidadeId:unidadeId||null,unidades:unidades.map(u=>({...u})),dias,de:somarDias(ate,-(dias-1)),ate,categoria,total:itens.length,criticos:itens.filter(c=>c.critico).length,itens};
}

// GET indicadores/rede (Master).
export function indicadoresRedeLocal({dias=30,categoria=null}={}){
 const ate=somarDias(hojeBrasil(),-1),colunas=[
  {chave:'realizadas',rotulo:'Realizadas',formato:'percentual',sentido:'maior',meta:90,dica:'Aulas dadas ÷ aulas marcadas no período.'},
  {chave:'ocupacao',rotulo:'Ocupação',formato:'percentual',sentido:'maior',meta:80,dica:'Aulas ÷ horários da grade com o veículo pronto.'},
  {chave:'capacidade14Dias',rotulo:'Capacidade 14 dias',formato:'percentual',sentido:'menor',meta:85,dica:'Horários dos próximos 14 dias já vendidos.'},
  {chave:'frotaDisponivel',rotulo:'Frota disponível',formato:'percentual',sentido:'maior',meta:null,dica:'Horários da grade com o veículo pronto.'},
  {chave:'aprovacaoPrimeira',rotulo:'Aprovação 1ª',formato:'percentual',sentido:'maior',meta:null,dica:'Aprovados na 1ª prova prática.'},
  {chave:'tempoAteHabilitar',rotulo:'Tempo até habilitar',formato:'dias',sentido:'menor',meta:null,dica:'Mediana de dias do contrato à prática aprovada.'},
  {chave:'novosAlunos',rotulo:'Novos alunos',formato:'numero',sentido:'maior',meta:null,dica:'Matrículas criadas no período.'},
  {chave:'preventivaEmDia',rotulo:'Preventiva em dia',formato:'percentual',sentido:'maior',meta:null,dica:'Veículos com a preventiva em dia (só os que têm preventiva cadastrada).'}];
 const c=(valor,destaque=null)=>({valor,destaque});
 const linha=(unidadeId,unidade,v)=>({unidadeId,unidade,celulas:Object.fromEntries(colunas.map((col,i)=>[col.chave,c(...[].concat(v[i]))]))});
 return {dias,de:somarDias(ate,-(dias-1)),ate,categoria,
  numeros:{aulasRealizadas:{...numero(87.4,86.1,{meta:90,dica:'Aulas dadas ÷ aulas marcadas na rede. Meta 90%. Antes: 86,1%.'}),perdaAluno:9.1,perdaAutoescola:3.5},
   ocupacao:numero(78.2,76.9,{meta:80,dica:'Aulas ÷ horários da grade com o veículo pronto. Meta 80%. Antes: 76,9%.'}),
   novosAlunos:numero(214,198,{formato:'numero',dica:'214 alunos cadastrados no período. Antes: 198.'}),
   tempoAteHabilitar:numero(62,66,{formato:'dias',sentido:'menor',dica:'Metade dos alunos habilitou em até 62 dias desde o contrato.'})},
  placar:{colunas,
   linhas:[linha('u-cobilandia','Cobilândia',[88,81,84,96.4,71,58,52,100]),
    linha('u-itaparica','Itaparica',[[74.5,'pior'],[66,'pior'],[91,'pior'],[88,'pior'],60,[81,'pior'],31,[66.7,'pior']]),
    linha('u-santa-rita','Santa Rita',[90.2,84,72,98,[83,'melhor'],[44,'melhor'],[71,'melhor'],100]),
    linha('u-vila-velha','Vila Velha',[89,82,80,95,72,60,60,null])],
   rede:linha(null,'Rede',[87.4,78.2,81.8,94.4,71.5,62,214,88.9])}};
}

// GET indicadores/recepcao (Recepção). 15/12/2026 (pedido do João: o clique leva direto ao lugar): as aulas em risco com
// os 3 tipos (carro, instrutor sem aceite e aula), para conferir no laboratório a ida de cada um.
export function indicadoresRecepcaoLocal(){
 return {aulasEmRisco:lista([item('v-rqe4b21','veiculo','RQE4B21','Em manutenção · trocar o carro',dia(0,'15:00'),{vencido:true,quantidade:3,dica:'3 aulas; a 1ª hoje às 15:00.'}),
   item('i-carla','instrutor','Carla Dias','Sem aceite · cobrar o instrutor',dia(1,'09:00'),{quantidade:1,dica:'1 aula; em '+dm(dia(1))+' 09:00.'}),
   item('g-rui','aula','Rui Campos','Recusada · escolher instrutor',dia(2,'10:00'),{quantidade:1,dica:'1 aula; em '+dm(dia(2))+' 10:00.',alunoId:'a-rui'})],5),
  aguardandoDecisao:lista([item('a-maria','cadastro','Maria da Silva','Cadastro · validar',dia(-3,'08:10'),{vencido:true,dica:'Cadastrado em '+dm(dia(-3))+' 08:10. Sem a validação o aluno não agenda.',alunoId:'a-maria'}),
   item('p-carlos','pedidoAulas','Carlos Souza','Adiantar aulas · procurar horário',dia(-1,'10:40'),{dica:'Pedido em '+dm(dia(-1))+' 10:40.',alunoId:'a-carlos'}),
   item('i-julia','antecipacao','Júlia Ramos','Quer '+dm(dia(2))+' 09:00 · contatar',dia(0,'07:55'),{alunoId:'a-julia'})],4),
  alunosParados:{total:7,maisAntigoEm:dia(-41,'00:00'),itens:[
   {id:'a-bruno',alunoId:'a-bruno',titulo:'Bruno Teixeira',detalhe:'41 dias sem aula · saldo 6 (B)',em:dia(-41,'00:00'),diasParado:41,etapa:'Aulas práticas',contratoVenceEm:somarDias(hojeBrasil(),20),saldo:6},
   {id:'a-lara',alunoId:'a-lara',titulo:'Lara Mendes',detalhe:'Nunca agendou · saldo 10 (B)',em:dia(-25,'00:00'),diasParado:25,etapa:'Prova teórica',contratoVenceEm:null,saldo:10},
   {id:'a-igor',alunoId:'a-igor',titulo:'Igor Fernandes',detalhe:'15 dias sem aula · saldo 3 (A)',em:dia(-15,'00:00'),diasParado:15,etapa:'Aulas práticas',contratoVenceEm:null,saldo:3}]},
  conversasAguardando:lista([item('c-maria','conversa','Maria da Silva','Esperando há 3 h · responder',agoraMenos(180),{vencido:true,dica:'Última mensagem do aluno há 3 h.',alunoId:'a-maria'}),
   item('c-pedro','conversa','Pedro Nunes','Esperando há 25 min · responder',agoraMenos(25),{alunoId:'a-pedro'})],2),
  aulasSit:lista([item(null,'sit',dm(dia(-1)),'4 aulas · lançar no SIT',dia(-1,'00:00'),{quantidade:4}),item(null,'sit',dm(dia(-2)),'2 aulas · lançar no SIT',dia(-2,'00:00'),{quantidade:2})],6),
  filaProvaPratica:lista([item('t-ana','provaSemResultado','Ana Clara','Prática B · lançar o resultado',dia(-1,'08:00'),{vencido:true,alunoId:'a-ana'}),
   item('t-davi','provaSolicitada','Davi Melo','Prática B · agendar a prova',dia(-3,'16:00'),{alunoId:'a-davi'}),
   item('t-rui','provaAgendada','Rui Campos','Prática A em '+dm(dia(5)),dia(5,'08:00'),{alunoId:'a-rui'})],5),
  examesVencendo:lista([item('e-sofia','exame','Sofia Prado','Exame médico · renovar',dia(-2,'00:00'),{vencido:true,dica:'Venceu em '+dm(dia(-2))+'.',alunoId:'a-sofia'}),
   item('e-tiago','exame','Tiago Lopes','Exame médico · renovar',dia(18,'00:00'),{dica:'Vence em '+dm(dia(18))+'.',alunoId:'a-tiago'})],2),
  // 14/12/2026 (indicadores de negócio): os contratos vencendo das unidades dela e a própria conversão (sem colegas). O
  // cadastro aberto há 2 dias úteis ou mais vem vencido (o selo Atrasado).
  contratosVencendo:contratosVencendoLocal(),minhaConversao:minhaConversaoLocal()};
}
function agoraMenos(min){const d=new Date(Date.parse(agoraBrasil()+'Z')-min*60000);return d.toISOString().slice(0,19);}

// GET indicadores/instrutor/me (Instrutor).
export function indicadoresInstrutorLocal(){
 const hoje=hojeBrasil();
 return {de:hoje.slice(0,8)+'01',ate:hoje,
  semPresenca:{total:2,maisAntigoEm:dia(-1,'14:00'),itens:[{agendamentoId:'g-1',aluno:'Maria da Silva',inicio:dia(-1,'14:00'),veiculo:'ABC1D23'},{agendamentoId:'g-2',aluno:'Pedro Nunes',inicio:dia(0,'08:00'),veiculo:'ABC1D23'}]},
  mes:{aulasDadas:numero(42,38,{formato:'numero',dica:'42 aulas dadas neste mês. Antes: 38.'}),
   aprovacaoMeusAlunosPrimeira:aprovacaoInstrutorLocal(),
   minhaSatisfacao:numero(null,null,{formato:'nota',dica:'As notas das aulas ficam com a autoescola.'})}};
}

// 07/12/2026 (indicadores): o bloco do Início do Instrutor no laboratório (dev/instrutor/repositorio.js) sai das aulas
// locais, as mesmas da agenda e do Início, e não dos números fixos acima (42 aulas dadas e 2 aulas fictícias no primeiro
// acesso). "Aulas dadas" é o resumo.realizadasMes do Início, contra o mesmo trecho do mês passado (como na API); a lista
// traz as confirmadas que já começaram sem presença ou falta. A aprovação não existe nas aulas locais: vai sem valor,
// como a API sem prova no mês. agora: só nos testes.
export function indicadoresInstrutorDasAulas(estado,agora=Date.now()){
 const id=estado?.instrutor?.id,aulas=id&&Array.isArray(estado?.aulas)?aulasDoInstrutor(estado,id):[],hoje=agoraBrasil(new Date(agora)).slice(0,10);
 const fimPassado=somarDias(hoje.slice(0,8)+'01',-1),mesmoDia=fimPassado.slice(0,8)+hoje.slice(8,10);
 const dadas=aulas.length?resumoInstrutor(estado,id,agora).realizadasMes:0;
 const antes=aulas.length?desempenhoInstrutor(aulas,id,{inicio:fimPassado.slice(0,8)+'01',fim:mesmoDia<fimPassado?mesmoDia:fimPassado},agora).presencas:0;
 const itens=aulas.filter(a=>podeRegistrar(a,id,agora)).map(a=>({agendamentoId:a.id,aluno:a.aluno?.nome||'Aluno',inicio:agoraBrasil(new Date(a.inicio)),veiculo:(a.veiculo||estado.veiculo)?.placa||''}));
 const plural=n=>n+(n===1?' aula dada':' aulas dadas');
 return {de:hoje.slice(0,8)+'01',ate:hoje,
  semPresenca:{total:itens.length,maisAntigoEm:itens[0]?.inicio??null,itens:itens.slice(0,3)},
  mes:{aulasDadas:numero(dadas,antes,{formato:'numero',dica:plural(dadas)+' neste mês. Antes: '+antes+'.'}),
   aprovacaoMeusAlunosPrimeira:aprovacaoInstrutorLocal({semProvas:true}),
   minhaSatisfacao:numero(null,null,{formato:'nota',dica:'As notas das aulas ficam com a autoescola.'})}};
}

// Métodos para os serviços locais (mesmos nomes do serviço integrado), com o mesmo corte de permissão.
// 14/12/2026 (indicadores de negócio): o Master lê as 4 unidades da rede; a Gerência, as 2 dela (outra: 403).
export function indicadoresLocal(op){
 const nivel=op?.nivel||1,perm=op?.permissoes||[],unidades=nivel===3?UNIDADES_REDE:UNIDADES_LOCAIS;
 const exigir=()=>{if(nivel<2||!perm.includes('relatorios'))throw new Error('Permissão insuficiente para esta operação.');};
 const filtro=f=>({dias:Number(f.dias)||30,categoria:f.categoria||null,unidadeId:f.unidadeId||undefined});
 return {
  async indicadoresUnidade(f={}){exigir();return indicadoresUnidadeLocal({dias:Number(f.dias)||30,categoria:f.categoria||null,unidadeId:f.unidadeId},{unidades});},
  ...(nivel>=2?{async indicadoresAprovacao(f={}){exigir();return indicadoresAprovacaoLocal(filtro(f),{nivel,unidades});},
   async indicadoresNegocio(f={}){exigir();return indicadoresNegocioLocal(filtro(f),{nivel,unidades});}}:{}),
  ...(nivel===3?{async indicadoresRede(f={}){return indicadoresRedeLocal({dias:Number(f.dias)||30,categoria:f.categoria||null});}}:{}),
  // 14/12/2026 (indicadores por carro): só Gerência e Master (a Recepção não tem o bloco).
  ...(nivel>=2?{async indicadoresCarros(f={}){if(!perm.includes('relatorios'))throw new Error('Permissão insuficiente para esta operação.');return indicadoresCarrosLocal({dias:Number(f.dias)||30,categoria:f.categoria||null,unidadeId:f.unidadeId||null},{unidades});}}:{}),
  async indicadoresRecepcao(){return indicadoresRecepcaoLocal();},
  // 15/12/2026 (exportar): o stub de GET indicadores/<grupo>/exportar (dev/indicadoresExportarLocal.js), com o mesmo corte.
  async exportarIndicador(grupo,chave,f={}){if(grupo!=='recepcao')exigir();return (await import('./indicadoresExportarLocal.js')).exportarIndicadorLocal(grupo,chave,f,{nivel,unidades});}
 };
}
