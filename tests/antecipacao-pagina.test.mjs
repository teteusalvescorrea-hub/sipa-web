// 14/12/2026 (rodada da agIA, seção 7): a página Antecipar aulas do aluno (aluno/html/antecipacao.html), pela prévia
// aprovada. O adaptador e as 4 chamadas do serviço (GET alunos/me/antecipacao, aceite, recusa e o pedido de adiantamento),
// as contas da tela (data, ganho, aulas no prazo e fora dele, o que muda ao aceitar), os textos na voz da agIA (sem setor
// ou pessoa e sem prometer aviso quando abrir um horário) e as ligações: item no menu, tema, pré-carga e o "Ver
// oportunidades" do "Quero adiantar". Fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/aluno/html/antecipacao.html'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:String(url),metodo:init.method||'GET',corpo:init.body,cabecalhos:init.headers||{}});
 const r=respostas.find(x=>x.quando(String(url),init.method||'GET'));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

const {MARCA}=await import('../shared/js/marca.js');
const {adaptarAntecipacao,corpoOportunidade,criarServicoAluno}=await import('../aluno/js/services/alunoIntegrado.js');
const pagina=await import('../aluno/js/components/antecipacaoAluno.js');
const {quando,ganho,diaMes,resumoDias,resumoHoras,separarAulas,diferencas,localDaOportunidade,TEXTOS}=pagina;

// O GET como a API devolve (AntecipacaoDoAlunoDtos.cs).
const GET={
 disponibilidade:{dias:[2,3,5],horarios:['07:00','14:00'],desde:'2026-12-02T10:15:00',ativa:true},
 bloqueio:null,
 oportunidades:[{categoria:{valor:2,descricao:'B'},inicio:'2026-12-15T07:00:00',fim:'2026-12-15T07:50:00',unidadeId:'u1',unidade:'Terra Vermelha',
  motoristaId:'m2',instrutor:'Bruno Lima',veiculoId:'v7',veiculo:'Onix · ABC1D23',aulaSugeridaId:'a2',
  aulas:[{id:'a2',dataHoraInicio:'2026-12-17T16:00:00',dataHoraFim:'2026-12-17T16:50:00',horasUteis:60,dentroPrazo:true},{id:'a3',dataHoraInicio:'2026-12-21T16:00:00',horasUteis:120,dentroPrazo:true}],
  exigeAceiteDoInstrutor:true}],
 acompanhar:{naFila:1,ofertasAbertas:0,antecipadas:[{agendamentoId:'a9',de:'2026-12-18T15:00:00',para:'2026-12-04T15:00:00',em:'2026-12-03T09:12:00'},{agendamentoId:'a8',de:null,para:'2026-11-20T08:00:00',em:'2026-11-18T08:00:00'}]}
};

test('adaptador: o GET da antecipação no formato da tela, com o horário da API guardado para o aceite e a recusa',()=>{
 const r=adaptarAntecipacao(GET);
 assert.deepEqual(r.disponibilidade,{dias:[2,3,5],horarios:['07:00','14:00'],desde:'2026-12-02T10:15',ativa:true});
 assert.equal(r.bloqueio,null);
 const o=r.oportunidades[0];
 assert.equal(o.categoria,'B');assert.equal(o.inicio,'2026-12-15T07:00');assert.equal(o.inicioApi,'2026-12-15T07:00:00');
 assert.equal(o.instrutorId,'m2');assert.equal(o.instrutor,'Bruno Lima');assert.equal(o.veiculo,'Onix · ABC1D23');assert.equal(o.exigeAceite,true);
 assert.deepEqual(o.aulas,[{id:'a2',inicio:'2026-12-17T16:00'},{id:'a3',inicio:'2026-12-21T16:00'}]);
 assert.deepEqual(corpoOportunidade(o),{inicio:'2026-12-15T07:00:00',categoria:2});
 assert.deepEqual(r.acompanhar.antecipadas[1],{agendamentoId:'a8',de:null,para:'2026-11-20T08:00',em:'2026-11-18T08:00'});
 // Sem nada: a página vazia, sem quebrar.
 const vazio=adaptarAntecipacao(null);
 assert.deepEqual(vazio.disponibilidade,{dias:[],horarios:[],desde:null,ativa:false});
 assert.deepEqual(vazio.oportunidades,[]);assert.deepEqual(vazio.acompanhar,{naFila:0,ofertasAbertas:0,antecipadas:[]});
 assert.equal(adaptarAntecipacao({bloqueio:'  Seu agendamento ainda não foi liberado. '}).bloqueio,'Seu agendamento ainda não foi liberado.');
});

test('serviço: consulta, aceite (com Idempotency-Key e a aula escolhida), recusa e os dias e horários (o mesmo pedido)',async()=>{
 respostas=[rota('GET','alunos/me/antecipacao',GET),
  rota('POST','alunos/me/antecipacao/aceite',{agendamentoId:'a3',dataHoraInicio:'2026-12-15T07:00:00',aguardandoAceite:true}),
  rota('POST','alunos/me/antecipacao/recusa',undefined,204),
  rota('POST','alunos/me/pedido-adiantamento',{pedidoEm:'2026-12-14T09:00:00',diasDaSemana:[1],horarios:['07:00']})];
 const servico=criarServicoAluno();
 const r=await servico.consultarAntecipacao();
 assert.equal(r.oportunidades.length,1);
 const resposta=await servico.aceitarAntecipacao(r.oportunidades[0],'a3','chave-1');
 assert.deepEqual(resposta,{agendamentoId:'a3',dataHoraInicio:'2026-12-15T07:00:00',aguardandoAceite:true});
 const aceite=chamadas.findLast(c=>c.url.includes('antecipacao/aceite'));
 assert.deepEqual(JSON.parse(aceite.corpo),{inicio:'2026-12-15T07:00:00',categoria:2,motoristaId:'m2',veiculoId:'v7',unidadeId:'u1',aulaId:'a3'});
 assert.equal(aceite.cabecalhos['Idempotency-Key'],'chave-1');
 await servico.recusarAntecipacao(r.oportunidades[0]);
 assert.deepEqual(JSON.parse(chamadas.findLast(c=>c.url.includes('antecipacao/recusa')).corpo),{inicio:'2026-12-15T07:00:00',categoria:2});
 await servico.salvarDisponibilidade({diasDaSemana:[1],horarios:['07:00']});
 assert.deepEqual(JSON.parse(chamadas.findLast(c=>c.url.includes('pedido-adiantamento')).corpo),{diasDaSemana:[1],horarios:['07:00']});
});

test('serviço: o 409 do aceite chega à tela com o status e a mensagem da API (a aula não mudou)',async()=>{
 respostas=[rota('POST','alunos/me/antecipacao/aceite',{title:'Conflito',detail:'Este horário não está mais entre as suas oportunidades. A agIA atualizou a lista.'},409)];
 const o=adaptarAntecipacao(GET).oportunidades[0];
 await assert.rejects(criarServicoAluno().aceitarAntecipacao(o,null,'chave-2'),e=>e.status===409&&/não está mais entre as suas oportunidades/.test(e.message));
 assert.equal(JSON.parse(chamadas.findLast(c=>c.url.includes('antecipacao/aceite')).corpo).aulaId,null,'sem escolha, a API usa a sugerida');
});

test('tela: data, ganho e resumos como na prévia',()=>{
 assert.equal(quando('2026-12-15T07:00'),'Ter, 15/12 às 07:00');
 assert.equal(quando('2026-12-17T16:00:00-03:00'),'Qui, 17/12 às 16:00');
 assert.equal(ganho('2026-12-15T07:00','2026-12-17T16:00'),'2 dias antes');
 assert.equal(ganho('2026-12-15T07:00','2026-12-16T07:00'),'1 dia antes');
 assert.equal(ganho('2026-12-15T07:00','2026-12-15T16:00'),'Mais cedo no mesmo dia');
 assert.equal(diaMes('2026-12-02T10:15'),'02/12');
 assert.equal(resumoDias([5,2,3]),'Ter, Qua e Sex');
 assert.equal(resumoHoras(['14:00','07:00']),'07:00 e 14:00');
});

test('tela: aulas no prazo e fora dele pelo prazo da autoescola (a mesma conta do Reagendar), só Confirmada e Aguardando aceite futuras',()=>{
 const agora=new Date('2026-12-14T12:00:00-03:00');
 const aula=(id,inicio,status,horas,prazo=48)=>({id,categoria:'B',inicio:inicio+'-03:00',status,horasUteisAteAula:horas,api:{prazoCancelamentoHorasUteis:prazo}});
 const {antecipaveis,foraDoPrazo}=separarAulas([aula('fora','2026-12-15T09:00:00',1,20),aula('ok2','2026-12-21T16:00:00',3,100),aula('ok1','2026-12-17T16:00:00',1,60),
  aula('cancelada','2026-12-22T08:00:00',2,120),aula('passada','2026-12-10T08:00:00',1,0),aula('prazo72','2026-12-17T08:00:00',1,60,72)],[],agora);
 assert.deepEqual(antecipaveis.map(a=>a.id),['ok1','ok2']);
 assert.deepEqual(foraDoPrazo.map(a=>a.id),['fora','prazo72']);
});

test('tela: o que muda ao aceitar (local pela grade do carro, instrutor ou veículo)',()=>{
 const aluno={unidade:'Terra Vermelha',unidadeCarro:'Terra Vermelha',tipoCambio:'manual'};
 const aulaQuinta={id:'a2',categoria:'B',inicio:'2026-12-17T16:00:00-03:00',data:'2026-12-17',unidade:'Terra Vermelha',instrutorId:'m1',veiculoId:'v4'};
 const terca={categoria:'B',inicio:'2026-12-15T07:00',unidade:'Terra Vermelha',instrutorId:'m1',veiculoId:'v4'};
 // Às terças o carro de Terra Vermelha vai para o Centro de Vila Velha (DESLOCAMENTOS_CARRO).
 assert.notEqual(localDaOportunidade(terca,aluno).nome,localDaOportunidade({...terca,inicio:'2026-12-16T07:00'},aluno).nome);
 assert.deepEqual(diferencas(terca,aulaQuinta,aluno),['local']);
 assert.deepEqual(diferencas({...terca,inicio:'2026-12-16T07:00'},aulaQuinta,aluno),[]);
 assert.deepEqual(diferencas({...terca,inicio:'2026-12-16T07:00',instrutorId:'m2',veiculoId:'v7'},aulaQuinta,aluno),['instrutor']);
 assert.deepEqual(diferencas({...terca,inicio:'2026-12-16T07:00',veiculoId:'v7'},aulaQuinta,aluno),['veiculo']);
 assert.deepEqual(diferencas(terca,null,aluno),[],'aula fora do carregamento: nada a comparar');
});

// O que nenhum texto ao aluno pode dizer: a grafia antiga, a promessa de aviso quando abrir um horário e a ação de um setor
// ou de uma pessoa (seção 1.1: "a Recepção…", "a Gerência…"; o padrão é "fale com a sua unidade pelo chat").
const PROMESSA=/AgIA|[Aa]visa você|[Aa]visaremos|[Ss]empre que abrir|[Qq]uando houver um horário/;
const SETOR=/\b[Aa] (Recepção|Gerência|recepção|gerência|equipe|secretaria)\b|Master\b|Adriano|Matheus/;
// Só as strings (o que vai para a tela), sem os comentários.
const strings=f=>[...f.replace(/\/\*[\s\S]*?\*\//g,'').replace(/^\s*\/\/.*$/gm,'').matchAll(/'([^'\n]*)'|`([^`]*)`/g)].map(m=>m[1]??m[2]).join('\n');

test('textos: a frase do conceito, a voz da agIA pela constante, sem setor ou pessoa e sem promessa de aviso',()=>{
 assert.equal(TEXTOS.conceito,'A '+MARCA+' utiliza sua disponibilidade para identificar oportunidades de antecipar suas aulas.');
 assert.equal(TEXTOS.conceito,'A agIA utiliza sua disponibilidade para identificar oportunidades de antecipar suas aulas.');
 for(const t of Object.values(TEXTOS)){assert.doesNotMatch(t,PROMESSA,t);assert.doesNotMatch(t,SETOR,t);}
 for(const p of ['aluno/js/components/antecipacaoAluno.js','aluno/js/antecipacao.js']){
  const f=ler(p);
  assert.match(f,/import \{MARCA\} from '(?:\.\.\/)+shared\/js\/marca\.js';/,p);
  assert.doesNotMatch(strings(f),PROMESSA,p);assert.doesNotMatch(strings(f),SETOR,p);
 }
 const html=ler('aluno/html/antecipacao.html');
 assert.ok(html.includes(TEXTOS.conceito),'a frase do conceito no cabeçalho');
 assert.doesNotMatch(html.replace(/<!--[\s\S]*?-->/g,''),SETOR);
 assert.doesNotMatch(html,PROMESSA);
 // A página não traz os dados fictícios da prévia.
 for(const ficticio of ['Ana Souza','Bruno Lima','Carro 04','Rafael Dias'])assert.ok(!ler('aluno/js/components/antecipacaoAluno.js').includes(ficticio),ficticio);
 // O erro do "Quero adiantar" também segue o padrão.
 assert.match(ler('aluno/js/components/adiantarAulas.js'),/fale com a sua unidade pelo chat/);
});

test('ligações: item no menu depois de Minhas aulas, tema, pré-carga, CSS e a entrada da página',()=>{
 const menu=ler('aluno/js/sidebar-aluno.js');
 assert.match(menu,/\['minhas-aulas\.html','wheel'\], \['antecipacao\.html','antecipar'\], \['meu-progresso\.html'/);
 assert.match(menu,/a\[href="antecipacao\.html"\]/,'as outras páginas ganham o item');
 assert.match(ler('aluno/js/tema-aluno.js'),/'antecipacao\.html'\]/);
 const html=ler('aluno/html/antecipacao.html');
 for(const ref of ['../css/minhas-aulas.css','../css/tema-aluno.css','../css/responsivo-aluno.css','../css/antecipacao.css','../js/sidebar-aluno.js','../js/tema-aluno.js'])assert.ok(html.includes('"'+ref+'"'),ref);
 assert.match(html,/<script type="module" src="\.\.\/js\/antecipacao\.js"><\/script>/);
 assert.match(html,/<a href="antecipacao\.html" class="sipa-sidebar-link active" aria-current="page">/);
 for(const m of ['../../shared/js/marca.js','../js/components/antecipacaoAluno.js','../js/services/alunoIntegrado.js','../js/components/bloqueioAgendamento.js'])
  assert.ok(html.includes('<link rel="modulepreload" href="'+m+'">'),m);
 assert.match(ler('dev/modulepreload.mjs'),/'aluno\/html\/antecipacao\.html':\['aluno\/js\/antecipacao\.js'/);
 // Responsivo: a grade vira uma coluna até 1180px, a linha da oportunidade até 600px e os passos até 900px.
 const css=ler('aluno/css/antecipacao.css');
 for(const r of ['@media(max-width:1180px){.antecipar-grade{grid-template-columns:minmax(0,1fr)}}','@media(max-width:900px){.antecipar-passos{grid-template-columns:minmax(0,1fr);gap:10px}}','.antecipar-main .antecipar-opcao{grid-template-columns:minmax(0,1fr)}'])assert.ok(css.includes(r),r);
 assert.doesNotMatch(css,/previa-/,'sem a barra da prévia');
});
