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
 // 15/12/2026: o horário fica na 1ª coluna da linha (.in-ind-quando), como nas linhas da agenda.
 assert.deepEqual(textos(host,'.in-ind-quando'),['16/10 às 09:00','hoje às 08:00']);
 assert.equal(host.querySelectorAll('.ind-item-meta').length,0);
 assert.match(buscar(host,'.ind-item').textContent,/^16\/10 às 09:00Maria da SilvaABC1D23$/);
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

// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): cada aula abre a
// agenda do dia com ela escolhida; a lista toda (título, número e "Ver todos") abre o Histórico completo em "Sem
// presença" desde a mais antiga; "Aulas dadas" abre as realizadas do mês; a aprovação abre Histórico > Provas (Todos).
test('Instrutor (idas): aula com a agenda escolhida, lista no Histórico em "Sem presença" e cartões do mês',async()=>{
 const historico=[],agenda=[];
 const ctx={abrirAgendaNoDia:(d,o)=>agenda.push([d,o]),abrirHistorico:o=>historico.push(o)};
 const muitas=copia({semPresenca:{total:5,maisAntigoEm:'2026-10-14T07:00:00',itens:['14','15','16'].map((d,i)=>({agendamentoId:'A'+i,aluno:'Aluno '+i,inicio:'2026-10-'+d+'T07:00:00',veiculo:'ABC1D23'}))}});
 const {host}=await montar({dados:muitas,...ctx});
 buscar(host,'.ind-item-abrir').click();assert.deepEqual(agenda,[['2026-10-14',{aulaId:'A0'}]]);
 const pendentes={filtro:'completo',situacao:'pendentes',periodo:{inicio:'2026-10-14'}};
 buscar(host,'.ind-lista-ver').click();buscar(host,'.ind-lista-abrir').click();buscar(host,'.ind-lista-qtd').click();
 assert.deepEqual(historico,[pendentes,pendentes,pendentes]);
 // Com 2 aulas (sem "Ver todos"), o título e o número abrem o mesmo lugar.
 const poucas=await montar({...ctx});historico.length=0;
 assert.equal(todos(poucas.host,'.ind-lista-ver').length,0);
 buscar(poucas.host,'.ind-lista-abrir').click();assert.deepEqual(historico,[{...pendentes,periodo:{inicio:'2026-10-16'}}]);
 // Cartões do mês: botão acessível (role, foco e Enter), com a ação só no aria-label e a dica no title.
 historico.length=0;const dadas=buscar(poucas.host,'[data-ind-numero="aulasDadas"]'),aprov=buscar(poucas.host,'[data-ind-numero="aprovacaoMeusAlunosPrimeira"]');
 assert.equal(dadas.getAttribute('role'),'button');assert.equal(dadas.tabIndex,0);assert.equal(dadas.getAttribute('aria-label'),'Aulas dadas. 2. +1 contra o período anterior. Abrir as realizadas do mês no Histórico');assert.equal(dadas.title,CONTRATO.mes.aulasDadas.dica);
 dadas.click();aprov.onkeydown({key:'Enter',preventDefault(){}});
 assert.deepEqual(historico,[{filtro:'completo',situacao:'5'},{filtro:'provas',provas:'todos'}]);
 assert.ok(!poucas.host.textContent.includes('Abrir'),'sem texto novo na tela');
 // "Minha satisfação" fica sem clique (as notas são da autoescola).
 const comNota=copia();comNota.mes.minhaSatisfacao={...comNota.mes.minhaSatisfacao,valor:4.7,anterior:4.5,variacao:0.2};
 const nota=await montar({dados:comNota,...ctx});assert.equal(buscar(nota.host,'[data-ind-numero="minhaSatisfacao"]').getAttribute('role'),null);
 // Sem o Histórico no ctx (como antes): nada de título ou cartão clicável; "Ver todos" abre o dia da mais antiga.
 const semHist=await montar({dados:muitas});
 assert.equal(todos(semHist.host,'.ind-lista-abrir').length,0);assert.equal(todos(semHist.host,'[data-ind-abre]').length,0);
 buscar(semHist.host,'.ind-lista-ver').click();assert.deepEqual(semHist.chamadas.agenda,['2026-10-14']);
});

test('Instrutor (idas): o dia da aula em Brasília, mesmo com o horário em UTC',async()=>{
 const {dia}=await import('../instrutor/js/indicadoresInstrutor.js');
 assert.equal(dia('2026-10-16T09:00:00'),'2026-10-16');assert.equal(dia('2026-10-17T01:30:00Z'),'2026-10-16');
 assert.equal(dia('2026-10-16T22:30:00-03:00'),'2026-10-16');assert.equal(dia(''),undefined);assert.equal(dia('2026-10-16'),'2026-10-16');
});

// Os números do Início fora do bloco (instrutor/js/painel.js): cada um com a sua ida.
function cartaoFalso(rotulo,valor,chave,atributo='metrica'){
 const c=document.createElement('article');c.className='in-card';const s=document.createElement('span');s.textContent=rotulo;
 const v=document.createElement('strong');v.textContent=valor;v.dataset[atributo]=chave;c.append(s,v);return c;
}
test('Instrutor (idas do Início): cartões do dia, próxima aula, desempenho, barras e "Sem presença" no Histórico',async()=>{
 const I=await import('../instrutor/js/indicadoresInstrutor.js'),{No}=await import('./indicadores-dom.mjs');
 const chamadas=[],idas={hoje:()=>'2026-10-19',abrirAgendaNoDia:(d,o)=>chamadas.push(['agenda',d,o]),abrirHistorico:o=>chamadas.push(['historico',o])};
 for(const [chave,esperado] of [['agendadas',['agenda','2026-10-19',undefined]],['realizadas',['historico',{filtro:'completo',situacao:'5',periodo:{inicio:'2026-10-19',fim:'2026-10-19'}}]],
  ['faltas',['historico',{filtro:'completo',situacao:'6',periodo:{inicio:'2026-10-19',fim:'2026-10-19'}}]],['realizadas-mes',['historico',{filtro:'completo',situacao:'5'}]]]){
  chamadas.length=0;const c=I.ligarMetrica(cartaoFalso('Rótulo','3',chave),chave,idas);
  assert.equal(c.getAttribute('role'),'button',chave);assert.ok(c.classList.contains('in-abre'));assert.match(c.getAttribute('aria-label'),/^Rótulo\. 3\. Abrir/);assert.match(c.title,/^Abrir/);
  c.onkeydown({key:' ',preventDefault(){}});assert.deepEqual(chamadas,[esperado],chave);
 }
 // Sem a ida, o cartão fica como estava.
 const solto=I.ligarMetrica(cartaoFalso('Agendadas hoje','1','agendadas'),'agendadas',{});assert.equal(solto.getAttribute('role'),null);assert.equal(solto.onclick,undefined);
 // Próxima aula: a agenda do dia (Brasília) com a aula escolhida.
 chamadas.length=0;const prox=I.ligarProximaAula(document.createElement('section'),{id:'p1',inicio:'2026-10-19T14:00:00-03:00',aluno:{nome:'Ana'}},idas);
 assert.equal(prox.getAttribute('aria-label'),'Próxima aula: Ana. Abrir a aula em Minha agenda');prox.click();assert.deepEqual(chamadas,[['agenda','2026-10-19',{aulaId:'p1'}]]);
 assert.equal(I.ligarProximaAula(document.createElement('section'),null,idas).getAttribute('role'),null);
 // Meu desempenho: os mesmos 30/90 dias do painel; "Aguardando registro" abre "Sem presença".
 chamadas.length=0;const kpis=document.createElement('div'),periodo={inicio:'2026-09-20',fim:'2026-10-19'};
 for(const [r,v,k] of [['Presença dos alunos','80%','presenca'],['Aulas realizadas','4','realizadas'],['Aguardando registro','2','aguardando']])kpis.append(cartaoFalso(r,v,k,'desempenho'));
 I.ligarDesempenho(kpis,{periodo,dias:30},idas);for(const c of kpis.children)c.click();
 assert.deepEqual(chamadas.map(c=>c[1]),[{filtro:'completo',situacao:'registradas',periodo},{filtro:'completo',situacao:'5',periodo},{filtro:'completo',situacao:'pendentes'}]);
 // Barra da semana: o Histórico completo nos dias contados na barra; a coluna inteira é o alvo; semana vazia sem clique.
 document.createElementNS=(ns,t)=>new No(t);
 chamadas.length=0;const svg=document.createElement('svg');svg.setAttribute('role','img');const g=document.createElement('g');svg.append(g);
 const semana={inicio:'2026-10-12',rotulo:'12/10',periodo:{inicio:'2026-10-12',fim:'2026-10-18'},realizadas:4,faltas:1};
 I.ligarSemana(g,semana,{x:26,y:8,largura:40,altura:138},idas);
 assert.equal(svg.getAttribute('role'),'group');assert.equal(g.getAttribute('role'),'button');assert.equal(g.tabIndex,0);
 assert.equal(g.getAttribute('aria-label'),'Semana de 12/10: 4 realizadas e 1 falta. Abrir no Histórico');
 assert.equal(buscar(g,'.in-semana-alvo').getAttribute('height'),'138');
 g.click();assert.deepEqual(chamadas,[['historico',{filtro:'completo',situacao:'registradas',periodo:semana.periodo}]]);
 const vazia=document.createElement('g');svg.append(vazia);I.ligarSemana(vazia,{...semana,realizadas:0,faltas:0},{},idas);assert.equal(vazia.getAttribute('role'),null);
 // Histórico em "Sem presença": "Registrar" em cada aula abre a agenda do dia com ela escolhida.
 chamadas.length=0;const resultados=document.createElement('div'),linha=document.createElement('article'),acoes=document.createElement('div');
 linha.dataset.aula='G1';acoes.className='in-row-actions';linha.append(acoes);resultados.append(linha);
 I.ligarSemPresencaNoHistorico(resultados,[{dia:'2026-10-16',aulas:[{id:'G1',aluno:{nome:'Maria'}}]}],idas);
 const registrar=buscar(resultados,'[data-registrar-na-agenda]');assert.equal(registrar.textContent,'Registrar');assert.equal(registrar.getAttribute('aria-label'),'Registrar a aula de Maria em Minha agenda');
 registrar.click();assert.deepEqual(chamadas,[['agenda','2026-10-16',{aulaId:'G1'}]]);
});

test('Instrutor (idas): Histórico com "Sem presença", o pedido de cada ida e os dias de cada barra',async()=>{
 const H=await import('../instrutor/js/historico.js'),{painelDesempenho}=await import('../shared/js/desempenhoInstrutor.js');
 const aula=(id,inicio,status,instrutorId='i')=>({id,inicio,status,instrutorId});
 const aulas=[aula('velha','2026-10-03T09:00:00-03:00',1),aula('ontem','2026-10-18T09:00:00-03:00',1),aula('agora','2026-10-19T09:00:00-03:00',1),aula('depois','2026-10-19T15:00:00-03:00',1),
  aula('feita','2026-10-18T10:00:00-03:00',5),aula('outro','2026-10-18T09:00:00-03:00',1,'j')];
 const instante=new Date('2026-10-19T10:00:00-03:00'),periodo={inicio:'2026-10-01',fim:'2026-10-19'};
 const r=H.consultarAbaHistorico(aulas,'i','completo',{periodo,status:'pendentes',instante});
 assert.deepEqual(r.grupos.flatMap(g=>g.aulas.map(a=>a.id)),['agora','ontem','velha']);assert.equal(r.semPresenca,3);assert.deepEqual(r.contagens,{todas:5,5:1,6:0,2:0});
 assert.equal(H.consultarAbaHistorico(aulas,'i','completo',{periodo,instante}).semPresenca,3);
 assert.deepEqual(H.periodoSemPresenca(aulas,'i',instante),{inicio:'2026-10-03',fim:'2026-10-19'});assert.equal(H.periodoSemPresenca([],'i',instante),null);
 const ctx={hoje:'2026-10-19',aulas,instrutorId:'i',instante};
 // Sem período, "Sem presença" vai da mais antiga até hoje; com o início, o fim é hoje.
 assert.deepEqual(H.pedidoHistorico({situacao:'pendentes'},ctx).consulta.periodo,{inicio:'2026-10-03',fim:'2026-10-19'});
 assert.deepEqual(H.pedidoHistorico({situacao:'pendentes',periodo:{inicio:'2026-10-14'}},ctx).consulta.periodo,{inicio:'2026-10-14',fim:'2026-10-19'});
 // O período de hoje, com o filtro e a página 1; fim depois de hoje vira hoje; período inválido fica no mês atual.
 const hoje=H.pedidoHistorico({filtro:'completo',situacao:'6',periodo:{inicio:'2026-10-19',fim:'2026-10-19'}},ctx);
 assert.deepEqual(hoje,{filtro:'completo',consulta:{mes:null,periodo:{inicio:'2026-10-19',fim:'2026-10-19'},aberto:false,inicio:'2026-10-19',fim:'2026-10-19',pagina:1,situacao:'6'}});
 assert.equal(H.pedidoHistorico({periodo:{inicio:'2026-10-10',fim:'2026-12-01'}},ctx).consulta.fim,'2026-10-19');
 assert.equal(H.pedidoHistorico({periodo:{inicio:'2026-10-20',fim:'2026-10-25'}},ctx).consulta.periodo,null);
 assert.equal(H.pedidoHistorico({situacao:'5'},ctx).consulta.mes,null);assert.equal(H.pedidoHistorico({mes:'2026-09'},ctx).consulta.mes,'2026-09');assert.equal(H.pedidoHistorico({mes:'2026-11'},ctx).consulta.mes,null);
 assert.deepEqual(H.pedidoHistorico({filtro:'provas',provas:'todos'},ctx),{filtro:'provas',consulta:{mes:null,periodo:null,aberto:false,inicio:'',fim:'',pagina:1,situacao:'todas',provas:'todos'}});
 assert.equal(H.pedidoHistorico({filtro:'xyz',situacao:'xyz'},ctx).filtro,'completo');assert.equal(H.pedidoHistorico({situacao:'xyz'},ctx).consulta.situacao,'todas');
 // Cada barra de "Aulas por semana" sabe os dias que conta (a 1ª começa no início do período; a última termina hoje).
 const p=painelDesempenho([aula('x','2026-10-13T09:00:00-03:00',5)],'i',30,instante);
 assert.deepEqual(p.semanas[0].periodo,{inicio:p.periodo.inicio,fim:'2026-09-20'});assert.deepEqual(p.semanas.at(-1).periodo,{inicio:'2026-10-19',fim:'2026-10-19'});
 assert.deepEqual(p.semanas.at(-2).periodo,{inicio:'2026-10-12',fim:'2026-10-18'});
});

// As ligações no painel (instrutor/js/painel.js), que não monta no Node: conferidas no código.
test('Instrutor (idas): o painel passa abrirHistorico e liga os números do Início, a agenda com a aula e o Histórico',async()=>{
 const fs=await import('node:fs'),codigo=fs.readFileSync(new URL('../instrutor/js/painel.js',import.meta.url),'utf8');
 for(const trecho of ['async function abrirAgendaNoDia(dia,{aulaId}={})','escolherNaAgenda(aulaId)','function abrirHistorico(opcoes={})','pedidoHistorico(opcoes,',
  'linha,abrirAgendaNoDia,abrirHistorico,avisar','ligarMetrica(c,atributo,idas)','ligarProximaAula(proxima,a,idas)','ligarDesempenho(kpis,p,idas)','ligarSemana(g,s,',
  "['pendentes','Sem presença']",'ligarSemPresencaNoHistorico(resultados,exibicao.grupos,idas)',"rolarAte(conteudo.querySelector('.in-history-card'))",
  // Revisão (15/12/2026): a agenda rola até o dia ou até a aula e leva o foco; o redesenho de 15 s devolve o foco; o chip
  // "Realizadas e faltas" das barras e da presença.
  "if(aulaId!=null&&escolherNaAgenda(aulaId))return;rolarAte(conteudo.querySelector('.in-agenda'));h1.focus({preventScroll:true});",
  "conteudo.querySelector('#in-agenda-proxima h3')",'voltarFoco=guardarFoco();render();voltarFoco();',"registradas:['registradas','Realizadas e faltas']"])
  assert.ok(codigo.includes(trecho),'falta no painel: '+trecho);
});

// Revisão (15/12/2026, pedido do João: o clique leva direto ao lugar): o nome do cartão clicável traz o número (valor,
// variação e a mediana; "sem amostra" sem valor); a dica da lista fica no botão do título; a próxima aula diz horário e
// categoria; as barras e a presença abrem "Realizadas e faltas", que bate com a conta delas.
test('Instrutor (revisão das idas): nomes com o número, dica no título, próxima aula e "Realizadas e faltas"',async()=>{
 const historico=[],ctx={abrirAgendaNoDia:()=>{},abrirHistorico:o=>historico.push(o)};
 const dados=copia();dados.mes.aprovacaoMeusAlunosPrimeira={...dados.mes.aprovacaoMeusAlunosPrimeira,valor:77.4,anterior:72.1,variacao:5.3,medianaAulas:19,medianaAulasUnidade:21,dias:90};
 const {host}=await montar({dados,...ctx});
 const aprov=buscar(host,'[data-ind-numero="aprovacaoMeusAlunosPrimeira"]'),nome=aprov.getAttribute('aria-label');
 assert.match(nome,/^Aprovação na 1ª · 90 dias\. 77,4%\. .+ contra o período anterior\. 19 aulas até a prova · unidade 21\. Abrir as provas no Histórico$/);
 const pouco=copia();pouco.mes.aprovacaoMeusAlunosPrimeira={...pouco.mes.aprovacaoMeusAlunosPrimeira,valor:null,anterior:null,variacao:null,medianaAulas:null,dias:90};
 const r=await montar({dados:pouco,...ctx});
 assert.equal(buscar(r.host,'[data-ind-numero="aprovacaoMeusAlunosPrimeira"]').getAttribute('aria-label'),'Aprovação na 1ª · 90 dias. sem amostra. Abrir as provas no Histórico');
 // A dica do que conta como pendente no botão do título (o hover mostrava só "Ver todos"); sem o Histórico, no h3.
 assert.equal(buscar(host,'[data-ind-abrir-lista="titulo"]').title,'Aulas confirmadas que já começaram e ainda estão sem presença ou falta.');
 const semHist=await montar({abrirAgendaNoDia:()=>{}});
 assert.equal(buscar(semHist.host,'.ind-lista-titulo').title,'Aulas confirmadas que já começaram e ainda estão sem presença ou falta.');
 // A próxima aula: o nome do botão é o texto do cartão (aluno, situação e os campos), mais a ida.
 const I=await import('../instrutor/js/indicadoresInstrutor.js'),no=(tag,texto)=>{const n=document.createElement(tag);if(texto!=null)n.textContent=texto;return n;};
 const cartao=no('section'),cab=no('div'),dl=no('dl');cab.append(no('strong','Ana'),no('span','Confirmada'));
 for(const [t,v] of [['Horário','14:00 – 15:00'],['Categoria','B — Carro'],['Veículo','Onix · ABC1D23']]){const d=no('div');d.append(no('dt',t),no('dd',v));dl.append(d);}
 const meter=no('div');meter.setAttribute('aria-hidden','true');meter.append(no('i','x'));cartao.append(no('h2','Próxima aula'),cab,dl,meter);
 I.ligarProximaAula(cartao,{id:'p1',inicio:'2026-10-19T14:00:00-03:00',aluno:{nome:'Ana'}},{abrirAgendaNoDia:()=>{}});
 assert.equal(cartao.getAttribute('aria-label'),'Próxima aula. Ana, Confirmada. Horário: 14:00 – 15:00, Categoria: B — Carro, Veículo: Onix · ABC1D23. Abrir a aula em Minha agenda');
 // "Realizadas e faltas" no Histórico completo: só status 5 e 6 (sem canceladas e sem confirmadas), no pedido também.
 const H=await import('../instrutor/js/historico.js'),aula=(id,inicio,status)=>({id,inicio,status,instrutorId:'i'});
 const aulas=[aula('r','2026-10-13T09:00:00-03:00',5),aula('f','2026-10-14T09:00:00-03:00',6),aula('c','2026-10-15T09:00:00-03:00',2),aula('p','2026-10-16T09:00:00-03:00',1)];
 const instante=new Date('2026-10-19T10:00:00-03:00'),periodo={inicio:'2026-10-12',fim:'2026-10-18'};
 const reg=H.consultarAbaHistorico(aulas,'i','completo',{periodo,status:'registradas',instante});
 assert.deepEqual(reg.grupos.flatMap(g=>g.aulas.map(a=>a.id)),['f','r']);assert.equal(reg.total,reg.contagens[5]+reg.contagens[6]);
 assert.equal(H.pedidoHistorico({situacao:'registradas',periodo},{hoje:'2026-10-19',aulas,instrutorId:'i',instante}).consulta.situacao,'registradas');
});
