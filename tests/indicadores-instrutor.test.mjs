// 06/12/2026 (indicadores): a tela do Instrutor (instrutor/js/indicadoresInstrutor.js) montada com os dados do contrato de
// GET api/indicadores/instrutor/me: só a lista "Aulas sem presença marcada" e os 3 números do mês, sem texto explicativo
// (a explicação fica no title), sem seletor de período e sem datas comparadas; os botões de presença e falta são os da
// agenda; a aula abre a agenda do dia; "Ver todos" só quando há mais aulas do que as 3 mostradas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresInstrutor}=await import('../instrutor/js/indicadoresInstrutor.js');
const AGORA='2026-10-19T12:00:00';

// O exemplo do contrato (com a 2ª aula pendente que o total já contava).
const CONTRATO=Object.freeze({de:'2026-10-01',ate:'2026-10-19',
 semPresenca:{total:2,maisAntigoEm:'2026-10-16T09:00:00',itens:[
  {agendamentoId:'g1',aluno:'Maria da Silva',inicio:'2026-10-16T09:00:00',veiculo:'ABC1D23'},
  {agendamentoId:'g2',aluno:'Pedro Nunes',inicio:'2026-10-19T08:00:00',veiculo:'ABC1D23'}]},
 mes:{
  aulasDadas:{valor:2,anterior:1,variacao:1,formato:'numero',sentido:'maior',meta:null,status:null,dica:'2 aulas dadas neste mês. Antes: 1.'},
  aprovacaoMeusAlunosPrimeira:{valor:100.0,anterior:null,variacao:null,formato:'percentual',sentido:'maior',meta:null,status:null,dica:'1 de 1 aluno seu aprovado na 1ª prova prática neste mês.'},
  minhaSatisfacao:{valor:null,anterior:null,variacao:null,formato:'nota',sentido:'maior',meta:null,status:null,dica:'As notas das aulas ficam com a autoescola.'}}});
const copia=(alterar={})=>({...structuredClone(CONTRATO),...alterar});

async function montar({dados=copia(),estado={aulas:[]},...resto}={}){
 const host=document.createElement('section'),chamadas={agenda:[],leituras:0};
 const ctx={agora:AGORA,estado:()=>estado,servico:{indicadores:async()=>{chamadas.leituras++;return typeof dados==='function'?dados():dados;}},
  abrirAgendaNoDia:d=>chamadas.agenda.push(d),avisar:()=>{},...resto};
 const controle=await montarIndicadoresInstrutor(host,ctx);
 return {host,controle,chamadas,ctx};
}
// A linha da agenda (painel.js) só para os testes: os dois botões com data-registrar, como na tela de verdade.
function linhaFalsa(cliques){
 return a=>{const n=document.createElement('article'),controles=document.createElement('div');
  for(const [status,texto] of [[5,'Aula realizada'],[6,'Aluno faltou']]){const b=document.createElement('button');b.textContent=texto;b.dataset.registrar=status;b.onclick=()=>cliques.push([a.id,status]);controles.append(b);}
  n.append(controles);return n;};
}
const textos=(raiz,sel)=>todos(raiz,sel).map(n=>n.textContent);

test('Instrutor: só a lista e os números do mês, sem texto explicativo, período ou datas comparadas',async()=>{
 const {host}=await montar();
 assert.equal(buscar(host,'.ind').dataset.indEstado,'pronto');
 // Os números, nesta ordem, com rótulo curto (2 a 4 palavras), valor e a explicação só no title. 06/12/2026
 // (indicadores): "Minha satisfação" sem valor (a API não manda a média) não aparece; com a média, é o 3º cartão.
 const cartoes=todos(host,'.ind-num');
 assert.deepEqual(cartoes.map(c=>c.dataset.indNumero),['aulasDadas','aprovacaoMeusAlunosPrimeira']);
 // 14/12/2026 (indicadores de negócio): a aprovação é a dos últimos 90 dias (a mesma conta do ranking), com o período no rótulo.
 assert.deepEqual(textos(host,'.ind-num-rot'),['Aulas dadas','Aprovação na 1ª · 90 dias']);
 for(const r of textos(host,'.ind-num-rot')){const n=r.split(' · ')[0].split(/\s+/).length;assert.ok(n>=2&&n<=4,r);}
 assert.deepEqual(textos(host,'.ind-num-val'),['2','100%']);
 assert.deepEqual(cartoes.map(c=>c.title),[CONTRATO.mes.aulasDadas.dica,CONTRATO.mes.aprovacaoMeusAlunosPrimeira.dica]);
 const comNota=copia();comNota.mes.minhaSatisfacao={...comNota.mes.minhaSatisfacao,valor:4.7,anterior:4.5,variacao:0.2,dica:'Média 4,7.'};
 const nota=await montar({dados:comNota});
 assert.deepEqual(todos(nota.host,'.ind-num').map(c=>c.dataset.indNumero),['aulasDadas','aprovacaoMeusAlunosPrimeira','minhaSatisfacao']);
 assert.deepEqual(textos(nota.host,'.ind-num-rot'),['Aulas dadas','Aprovação na 1ª · 90 dias','Minha satisfação']);
 assert.deepEqual(textos(nota.host,'.ind-num-val'),['2','100%','4,7de 5']);
 // Seta e variação só onde há o mês anterior; sem meta, sem status.
 assert.deepEqual(textos(host,'.ind-delta'),['+1']);assert.ok(buscar(host,'.ind-delta').classList.contains('ind-melhor'));
 assert.equal(todos(host,'.ind-status').length,0);assert.equal(todos(host,'.ind-num-meta').length,0);assert.equal(todos(host,'.ind-num-extra').length,0);
 // Uma lista só, com contagem, a mais antiga e as aulas (aluno, placa e quando).
 assert.deepEqual(todos(host,'.ind-lista').map(l=>l.dataset.indLista),['semPresenca']);
 assert.equal(buscar(host,'.ind-lista-qtd').textContent,'2');
 assert.equal(buscar(host,'.ind-lista-sub').textContent,'mais antigo há 3 d');
 assert.deepEqual(todos(host,'.ind-item').map(li=>li.dataset.indItem),['g1','g2']);
 assert.deepEqual(textos(host,'.ind-item-meta'),['16/10 às 09:00','hoje às 08:00']);
 assert.match(buscar(host,'.ind-item').textContent,/^Maria da SilvaABC1D23/);
 // Títulos: o da lista e "Neste mês". Nada de filtros, gráfico, tabela ou "Ver todos" (as 2 aulas já aparecem).
 assert.deepEqual(textos(host,'h3'),['Aulas sem presença marcada']);assert.deepEqual(textos(host,'h2'),['Neste mês']);
 for(const sel of ['select','[data-ind-periodo]','[data-ind-unidade]','.ind-grafico','.ind-tabela-caixa','.ind-lista-ver','.ind-erro'])assert.equal(todos(host,sel).length,0,sel);
 // Sem texto explicativo na tela: nem as dicas, nem o período, nem as datas do contrato, nem códigos ou notas de regra.
 const tela=host.textContent;
 for(const proibido of [...Object.values(CONTRATO.mes).map(n=>n.dica),'Aulas confirmadas que já começaram','Abrir em Minha agenda','Últimos','2026-10-01','01/10','19/10',' vs ','Rede','meta','Meta','M1','SUB','PROC','a definir','sem dado','Sem dado','Antes'])
  assert.ok(!tela.includes(proibido),'na tela: '+proibido);
 // A explicação da lista fica no title do título.
 assert.match(buscar(host,'.ind-lista-titulo').title,/sem presença ou falta/);
});

test('Instrutor: os botões da agenda em cada aula pendente, a aula abre o dia e "Ver todos" só com mais de 3',async()=>{
 const cliques=[],estado={aulas:[{id:'G1',status:1},{id:'g2',status:5}]};
 const {host,chamadas}=await montar({estado,linha:linhaFalsa(cliques)});
 const [g1,g2]=todos(host,'.ind-item');
 // g1 ainda confirmada no painel (id em outra caixa): ganha os botões; g2 já marcada no painel: sem botões.
 assert.deepEqual(textos(g1,'[data-registrar]'),['Aula realizada','Aluno faltou']);assert.equal(todos(g2,'[data-registrar]').length,0);
 assert.equal(buscar(g1,'.in-ind-acoes').getAttribute('aria-label'),'Registrar a aula de Maria da Silva');
 buscar(g1,'[data-registrar="6"]').click();assert.deepEqual(cliques,[['G1',6]]);
 buscar(g1,'.ind-item-abrir').click();assert.deepEqual(chamadas.agenda,['2026-10-16']);
 // Sem a linha (laboratório) ou com a linha quebrando, a aula só abre a agenda.
 const semLinha=await montar({estado,linha:()=>{throw new Error('sem veículo');}});
 assert.equal(todos(semLinha.host,'[data-registrar]').length,0);assert.equal(todos(semLinha.host,'.ind-item-abrir').length,2);
 // 5 pendentes: no máximo 3 linhas e "Ver todos" para o dia da mais antiga.
 const muitas=copia({semPresenca:{total:5,maisAntigoEm:'2026-10-14T07:00:00',itens:['14','15','16','17'].map((d,i)=>({agendamentoId:'a'+i,aluno:'Aluno '+i,inicio:'2026-10-'+d+'T07:00:00',veiculo:'ABC1D23'}))}});
 const m=await montar({dados:muitas});
 assert.equal(todos(m.host,'.ind-item').length,3);assert.equal(buscar(m.host,'.ind-lista-qtd').textContent,'5');
 const ver=buscar(m.host,'.ind-lista-ver');assert.equal(ver.textContent,'Ver todos');ver.click();assert.deepEqual(m.chamadas.agenda,['2026-10-14']);
});

test('Instrutor: sem aula pendente a lista some; sem a rota o bloco some; só relê quando marca presença ou falta',async()=>{
 const vazio=await montar({dados:copia({semPresenca:{total:0,maisAntigoEm:null,itens:[]}})});
 assert.equal(todos(vazio.host,'.ind-lista').length,0);assert.equal(todos(vazio.host,'.ind-num').length,2);
 const semRota=await montar({dados:null});
 assert.equal(semRota.host.hidden,true);assert.equal(todos(semRota.host,'.ind-num').length,0);
 // redesenhar: o mesmo estado não relê; uma presença marcada relê.
 const estado={aulas:[{id:'g1',status:1}]};let atual=estado;
 const r=await montar({estado});r.ctx.estado=()=>atual;
 assert.equal(r.chamadas.leituras,1);
 r.controle.redesenhar();await esperar();assert.equal(r.chamadas.leituras,1);
 atual={aulas:[{id:'g1',status:5}]};r.controle.redesenhar();await esperar();assert.equal(r.chamadas.leituras,2);
 r.controle.redesenhar();await esperar();assert.equal(r.chamadas.leituras,2);
});

// 07/12/2026 (indicadores): aoLer no fim de cada leitura, já com o estado final. O painel (instrutor/js/painel.js) só
// tira o "Realizadas no mês" do Início com o "Neste mês" do bloco na tela; sem a rota ou com erro, ele volta na hora.
test('Instrutor: aoLer no fim de cada leitura (pronta, sem rota, erro e "Tentar novamente")',async()=>{
 async function ler(dados){
  const host=document.createElement('section'),vistos=[];
  const ctx={agora:AGORA,estado:()=>({aulas:[]}),servico:{indicadores:async()=>typeof dados==='function'?dados():dados},
   aoLer:()=>vistos.push(host.hidden?'oculto':buscar(host,'.ind').dataset.indEstado+(buscar(host,'[data-ind-secao="mes"]')?' com o mês':''))};
  await montarIndicadoresInstrutor(host,ctx);return {host,vistos};
 }
 assert.deepEqual((await ler(copia())).vistos,['pronto com o mês']);
 assert.deepEqual((await ler(null)).vistos,['oculto']);
 let n=0;const e=await ler(()=>{if(++n===1)throw new Error('Falhou.');return copia();});
 assert.deepEqual(e.vistos,['erro']);
 buscar(buscar(e.host,'.ind-erro'),'button').click();await esperar();
 assert.deepEqual(e.vistos,['erro','pronto com o mês']);
});

// 07/12/2026 (indicadores): no laboratório, o bloco sai das aulas locais (dev/indicadoresLocal.js,
// indicadoresInstrutorDasAulas): sem aulas, zero e nenhuma aula pendente; "Aulas dadas" = o "Realizadas no mês" do Início.
test('Instrutor (laboratório): os números do bloco saem das aulas locais, sem números inventados',async()=>{
 const L=await import('../dev/indicadoresLocal.js'),{resumoInstrutor}=await import('../instrutor/js/dominio.js');
 const agora=Date.parse('2026-10-19T17:00:00-03:00'),instrutor={id:'i1',nome:'Instrutor'},veiculo={placa:'DEMO-B01'};
 const vazio=L.indicadoresInstrutorDasAulas({instrutor,veiculo,aulas:[]},agora);
 assert.deepEqual(vazio.semPresenca,{total:0,maisAntigoEm:null,itens:[]});
 assert.equal(vazio.mes.aulasDadas.valor,0);assert.equal(vazio.mes.aprovacaoMeusAlunosPrimeira.valor,null);assert.equal(vazio.mes.minhaSatisfacao.valor,null);
 const aula=(id,inicio,status)=>({id,instrutorId:'i1',aluno:{nome:'Aluno '+id},inicio,fim:inicio.replace(':00:00',':50:00'),status});
 const estado={instrutor,veiculo,aulas:[aula('a','2026-10-16T09:00:00-03:00',5),aula('b','2026-10-19T09:00:00-03:00',5),aula('c','2026-10-19T14:00:00-03:00',1),
  aula('d','2026-10-18T08:00:00-03:00',1),aula('e','2026-10-20T09:00:00-03:00',1),aula('f','2026-09-10T09:00:00-03:00',5),aula('g','2026-09-25T09:00:00-03:00',5)]};
 const r=L.indicadoresInstrutorDasAulas(estado,agora);
 assert.equal(r.mes.aulasDadas.valor,resumoInstrutor(estado,'i1',agora).realizadasMes);assert.equal(r.mes.aulasDadas.valor,2);
 // Antes: o mesmo trecho de setembro (1º a 19): só a de 10/09.
 assert.equal(r.mes.aulasDadas.anterior,1);assert.equal(r.mes.aulasDadas.variacao,1);
 assert.deepEqual(r.semPresenca,{total:2,maisAntigoEm:'2026-10-18T08:00:00',itens:[
  {agendamentoId:'d',aluno:'Aluno d',inicio:'2026-10-18T08:00:00',veiculo:'DEMO-B01'},{agendamentoId:'c',aluno:'Aluno c',inicio:'2026-10-19T14:00:00',veiculo:'DEMO-B01'}]});
 // Na tela: o mesmo número.
 const host=document.createElement('section');
 await montarIndicadoresInstrutor(host,{agora:AGORA,estado:()=>estado,servico:{indicadores:async()=>r}});
 assert.equal(buscar(buscar(host,'[data-ind-numero="aulasDadas"]'),'.ind-num-val').textContent,'2');
});

// 14/12/2026 (indicadores de negócio): o Instrutor vê só a própria taxa (ajustada, pelo peso das aulas), com a mediana de
// aulas até a prova ao lado da mediana da unidade; nada de posição, colegas ou rede.
test('Instrutor: aprovação na 1ª dos últimos 90 dias com as aulas até a prova (a dele e a da unidade), sem ranking',async()=>{
 const dados=copia();dados.mes.aprovacaoMeusAlunosPrimeira={...dados.mes.aprovacaoMeusAlunosPrimeira,valor:77.4,anterior:72.1,variacao:5.3,bruta:81.8,n:11,amostraMinima:8,rede:null,peso:9.4,medianaAulas:19,medianaAulasUnidade:21,dias:90,dica:'Alunos seus aprovados na 1ª prova prática.'};
 const {host}=await montar({dados});
 const c=buscar(host,'[data-ind-numero="aprovacaoMeusAlunosPrimeira"]');
 assert.equal(buscar(c,'.ind-num-rot').textContent,'Aprovação na 1ª · 90 dias');assert.equal(buscar(c,'.ind-num-val').textContent,'77,4%');
 assert.equal(buscar(c,'.ind-num-extra').textContent,'19 aulas até a prova · unidade 21');assert.equal(c.title,'Alunos seus aprovados na 1ª prova prática.');
 assert.doesNotMatch(host.textContent,/1º|2º|Rede|rede|posição|ranking/i);
 // Abaixo da amostra: "—" e a explicação no title; sem a mediana, sem a linha curta.
 const pouco=copia();pouco.mes.aprovacaoMeusAlunosPrimeira={...pouco.mes.aprovacaoMeusAlunosPrimeira,valor:null,anterior:null,variacao:null,n:3,amostraMinima:8,medianaAulas:null,dias:90,dica:'Amostra pequena: 3 de 8 provas.'};
 const r=await montar({dados:pouco}),c2=buscar(r.host,'[data-ind-numero="aprovacaoMeusAlunosPrimeira"]');
 assert.equal(buscar(c2,'.ind-num-val').textContent,'—');assert.equal(c2.title,'Amostra pequena: 3 de 8 provas.');assert.equal(buscar(c2,'.ind-num-extra'),null);
});
