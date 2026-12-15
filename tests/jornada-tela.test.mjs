// 14/12/2026 (rodada da agIA, seções 3 e 3.1, prévia "Jornada do aluno" aprovada): a jornada lida da API nas telas.
// Aluno: "Sua jornada" (fases, "Você está aqui", "Próximo passo" com o pedido de liberação, várias matrículas) e o bloqueio
// do agendamento pela jornada. Equipe: a aba "Jornada" da ficha (stepper por fase, liberação e etapas). DOM mínimo; nada
// sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const camel=s=>s.replace(/-(\w)/g,(_,l)=>l.toUpperCase());
function casa(sel){
 if(sel.startsWith('.'))return n=>n.classList.contains(sel.slice(1));
 if(sel.startsWith('#'))return n=>n.id===sel.slice(1);
 const a=/^\[data-([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/.exec(sel);
 if(a){const k=camel(a[1]);return n=>k in n.dataset&&(a[2]===undefined||n.dataset[k]===a[2]);}
 return n=>n.tagName===sel.toUpperCase();
}
class No{
 constructor(tag){Object.assign(this,{tagName:String(tag).toUpperCase(),children:[],parentNode:null,dataset:{},atributos:{},style:{},className:'',hidden:false,_texto:'',disabled:false});}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean),por=l=>{n.className=l.join(' ');};
  return {add:(...c)=>por([...new Set([...lista(),...c])]),remove:(...c)=>por(lista().filter(x=>!c.includes(x))),contains:c=>lista().includes(c)};}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 set textContent(v){this.soltar();this._texto=String(v??'');}
 set innerHTML(v){this.soltar();this._texto='';this.html=String(v);}
 get childElementCount(){return this.children.length;}
 soltar(){for(const c of this.children)c.parentNode=null;this.children=[];}
 append(...n){for(const c of n){const no=typeof c==='string'?Object.assign(new No('#text'),{_texto:c}):c;no.remove();no.parentNode=this;this.children.push(no);}}
 prepend(...n){for(const c of n.reverse()){c.remove();c.parentNode=this;this.children.unshift(c);}}
 replaceChildren(...n){this.soltar();this.append(...n);}
 after(...n){const p=this.parentNode;if(!p)return;let i=p.children.indexOf(this);for(const c of n){c.remove();c.parentNode=p;p.children.splice(++i,0,c);}}
 before(...n){const p=this.parentNode;if(!p)return;for(const c of n){c.remove();c.parentNode=p;p.children.splice(p.children.indexOf(this),0,c);}}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f){if(t==='click')this.onclick=f;}
 todos(){const r=[],ir=n=>{for(const c of n.children){r.push(c);ir(c);}};ir(this);return r;}
 querySelectorAll(sel){return this.todos().filter(casa(sel));}
 querySelector(sel){return this.querySelectorAll(sel)[0]??null;}
 closest(sel){const f=casa(sel);let n=this;while(n&&!f(n))n=n.parentNode;return n||null;}
}
const corpo=new No('body'),cabeca=new No('head'),eventos=[];
globalThis.document={createElement:t=>new No(t),querySelector:s=>corpo.querySelector(s),querySelectorAll:s=>corpo.querySelectorAll(s),
 getElementById:id=>corpo.querySelector('#'+id),head:cabeca,body:corpo,dispatchEvent:e=>eventos.push(e)};
globalThis.CustomEvent??=class{constructor(tipo,o){this.type=tipo;this.detail=o?.detail;}};
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/aluno/html/meu-progresso.html'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
globalThis.fetch=async()=>{throw new Error('sem rede no teste');};

const {MARCA}=await import('../shared/js/marca.js');
const J=await import('../shared/js/jornada.js');
const {fasesDoAluno,proximoPassoDaJornada,avisoDeLiberacao}=await import('../aluno/js/domain/habilitacaoAluno.js');
const {adaptarAcompanhamento}=await import('../aluno/js/services/alunoIntegrado.js');
const {apresentarProgresso}=await import('../aluno/js/components/painelAluno.js');
const {etapasDoBloqueioDaJornada,mostrarBloqueioAgendamento}=await import('../aluno/js/components/bloqueioAgendamento.js');
const {montarAbaJornada,eventosDaLiberacao,faixaDaLiberacao,abaDaFicha}=await import('../nivel-1-operador/js/components/jornadaFicha.js');
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

// Uma etapa como a API manda (EtapaDaJornadaReadDto).
const ESTADOS={1:'Concluída',2:'Atual',3:'Pendente',4:'Alerta',5:'Não se aplica'};
const etapa=(chave,estado,titulo,situacao='',extra={})=>({chave,titulo,estado:{valor:estado,descricao:ESTADOS[estado]},situacao,data:null,detalhe:null,...extra});
// Aluno de categoria B no meio do caminho: exames ok, prova teórica agendada (atual), LADV e liberação depois.
const jornadaApi=(extra={})=>({autoescolaId:'ae1',autoescola:'Autoescola Centro',etapas:[
 etapa('cadastro',1,'Cadastro','Completo'),etapa('documentacao',1,'Documentação','Validado',{detalhe:'Validado em 01/12/2026'}),
 etapa('contrato',1,'Contrato','Vigente',{detalhe:'Vence em 01/06/2027'}),etapa('exames',1,'Exames médicos','Em dia'),etapa('psicologica',1,'Avaliação psicológica','Em dia'),
 etapa('curso_teorico',3,'Curso teórico','Não informado',{detalhe:'Ainda não registrado'}),
 etapa('prova_teorica',2,'Prova teórica','Agendado',{data:'2026-12-20',detalhe:'Agendada para 20/12/2026'}),
 etapa('ladv',3,'LADV','Não informada',{detalhe:'Depois da aprovação na prova teórica'}),
 etapa('liberacao',3,'Liberação para agendamento','Não elegível',{detalhe:'Falta: Prova teórica aprovada, LADV.'}),
 etapa('aulas',3,'Aulas práticas','Com saldo para agendar',{detalhe:'Depois da liberação'}),
 etapa('prova_pratica_b',3,'Prova prática B','Aguardando agendamento'),etapa('conclusao',3,'Conclusão','Pendente',{detalhe:'Depois das provas práticas'}),...(extra.mais||[])]});

test('adaptador: os 5 estados da API, a data e a liberação da matrícula da mesma autoescola',()=>{
 const m=[{autoescolaId:'ae2',liberacao:{podeSolicitar:true}},{autoescolaId:'ae1',liberacao:{solicitadaEm:'2026-12-10T13:00:00Z',podeSolicitar:false}}];
 const a=adaptarAcompanhamento({exames:[],provas:[],jornadas:[jornadaApi(),{...jornadaApi(),autoescolaId:'ae2',autoescola:'Autoescola Praia'}]},['B'],m);
 assert.equal(a.jornadas.length,2,'uma jornada por matrícula, na ordem da API');
 assert.deepEqual(a.jornadas.map(j=>[j.autoescola,j.liberacao?.solicitadaEm??null,j.liberacao?.podeSolicitar]),[['Autoescola Centro','2026-12-10T13:00:00Z',false],['Autoescola Praia',null,true]]);
 const e=a.jornadas[0].etapas;
 assert.deepEqual(e.slice(0,1).map(x=>[x.chave,x.estado,x.situacao]),[['cadastro','concluida','Completo']]);
 assert.equal(e.find(x=>x.chave==='prova_teorica').estado,'atual');
 assert.equal(e.find(x=>x.chave==='prova_teorica').data,'2026-12-20');
 assert.deepEqual([1,2,3,4,5,9].map(v=>J.adaptarEtapaDaJornada({chave:'x',estado:{valor:v}}).estado),['concluida','atual','pendente','alerta','nao-se-aplica','pendente']);
 // API antiga (sem Jornadas): nada muda na tela.
 assert.equal('jornadas' in adaptarAcompanhamento({exames:[],provas:[]},['B'],m),false);
});

test('fases e estados na tela: Aguardando depois da etapa atual, Dispensada no "Não se aplica" e a contagem sem as dispensadas',()=>{
 const etapas=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0].etapas;
 const fases=J.fasesDaJornada(etapas);
 assert.deepEqual(fases.map(f=>[f.titulo,f.etapas.map(e=>e.chave)]),[
  ['Matrícula',['cadastro','documentacao','contrato']],['Exames médicos e avaliação psicológica',['exames','psicologica']],
  ['Processo de formação',['curso_teorico','prova_teorica']],['Aulas práticas',['ladv','liberacao','aulas']],['Habilitação',['prova_pratica_b','conclusao']]]);
 const tela=Object.fromEntries(J.etapasNaTela(etapas).map(e=>[e.chave,e.tela]));
 assert.equal(tela.curso_teorico,'pendente','o curso é informativo: não fica "Aguardando"');
 assert.equal(tela.ladv,'aguardando');assert.equal(tela.conclusao,'aguardando');
 assert.deepEqual(fases.map(J.situacaoDaFase),['feito','feito','atual','pendente','pendente']);
 assert.deepEqual(J.contagemDaJornada(etapas),{concluidas:5,total:12,fora:0,percentual:42});
 // Já habilitado: exames e práticas "Não se aplica" (dispensadas, fora da conta); a fase sem etapa que conta é "na".
 const hab=J.etapasNaTela([J.adaptarEtapaDaJornada(etapa('exames',5,'Exames médicos','Dispensados')),J.adaptarEtapaDaJornada(etapa('psicologica',5,'Avaliação psicológica','Dispensada'))]);
 assert.deepEqual(hab.map(e=>e.tela),['dispensada','dispensada']);
 assert.equal(J.situacaoDaFase(J.fasesDaJornada(hab)[0]),'na');
 assert.equal(J.contagemDaJornada(hab).total,0);
 // Chave nova da API fica na fase da etapa anterior.
 assert.equal(J.fasesDaJornada([{chave:'contrato',estado:'concluida'},{chave:'nova',estado:'pendente'}])[0].etapas.length,2);
});

test('aluno: selos "Você está aqui", "Aguardando" e a liberação pelo pedido da matrícula',()=>{
 const j=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[{autoescolaId:'ae1',liberacao:{podeSolicitar:false}}]).jornadas[0];
 const etapas=fasesDoAluno(j).flatMap(f=>f.etapas),por=c=>etapas.find(e=>e.chave===c);
 assert.deepEqual([por('cadastro').estado,por('cadastro').selo],['feito','Concluída']);
 assert.deepEqual([por('prova_teorica').estado,por('prova_teorica').selo,por('prova_teorica').detalhe],['atual','Você está aqui','Agendada para 20/12/2026']);
 assert.deepEqual([por('ladv').estado,por('ladv').selo],['aguardando','Aguardando']);
 assert.deepEqual([por('liberacao').estado,por('liberacao').selo,por('liberacao').detalhe],['aguardando','Aguardando','Você pode pedir depois da aprovação na prova teórica']);
 const pedido={...j,liberacao:{solicitadaEm:'2026-12-10T13:00:00Z'}},lib=fasesDoAluno(pedido).flatMap(f=>f.etapas).find(e=>e.chave==='liberacao');
 assert.deepEqual([lib.selo,lib.detalhe],['Pedido enviado','Em 10/12/2026']);
 const pode={...j,liberacao:{podeSolicitar:true}};
 assert.equal(fasesDoAluno(pode).flatMap(f=>f.etapas).find(e=>e.chave==='liberacao').selo,'Disponível para pedir');
});

test('aluno: o próximo passo na voz da agIA (prova teórica, pedir, pedido e liberado)',()=>{
 const base=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0];
 assert.deepEqual(proximoPassoDaJornada(base),{tom:'espera',titulo:'Próximo passo: prova teórica.',texto:'Agendada para 20/12/2026. Depois da aprovação, você já pode pedir a liberação das aulas práticas.'});
 const pedir=proximoPassoDaJornada({...base,liberacao:{podeSolicitar:true}});
 assert.equal(pedir.titulo,'Você já pode pedir a liberação das aulas práticas.');assert.equal(pedir.pedir,true);
 assert.equal(proximoPassoDaJornada({...base,liberacao:{solicitadaEm:'2026-12-10T13:00:00Z'}}).titulo,'Seu pedido de liberação está com a '+MARCA+'.');
 const liberada={...base,etapas:base.etapas.map(e=>e.chave==='liberacao'?{...e,estado:'concluida',situacao:'Liberado'}:e),liberacao:{liberadoEm:'2026-12-12T12:00:00Z'}};
 assert.deepEqual(proximoPassoDaJornada(liberada,{agendadas:2}),{tom:'ok',titulo:'Suas aulas práticas estão liberadas.',texto:'Você tem 2 aulas agendadas. Acompanhe em Minhas aulas.'});
 const pelaEquipe={...liberada,liberacao:{...liberada.liberacao,liberadoNaMigracao:false}};
 assert.equal(avisoDeLiberacao([pelaEquipe],{agendadas:0,realizadas:0}).liberadoEm,'2026-12-12T12:00:00Z');
 assert.equal(avisoDeLiberacao([pelaEquipe],{agendadas:1}),null,'o aviso some com a primeira aula');
 // Migração (nenhuma mensagem enviada) ou origem não informada pela API (D-13): sem aviso.
 assert.equal(avisoDeLiberacao([{...liberada,liberacao:{...liberada.liberacao,liberadoNaMigracao:true}}]),null);
 assert.equal(avisoDeLiberacao([liberada]),null);
 // Liberado, mas com o contrato vencido (trava o agendamento): o próximo passo é o alerta, não 'Agendar aula'.
 const travado={...liberada,etapas:liberada.etapas.map(e=>e.chave==='contrato'?{...e,estado:'alerta',situacao:'Vencido',detalhe:'Venceu em 01/12/2026'}:e)};
 assert.deepEqual(proximoPassoDaJornada(travado),{tom:'alerta',titulo:'Contrato: vencido.',texto:'Venceu em 01/12/2026. Fale com a sua unidade pelo chat.'});
 // Alerta fora da prova: o texto da API e o chat com a unidade (sem nome de setor).
 const vencido={...base,etapas:base.etapas.map(e=>e.chave==='exames'?{...e,estado:'alerta',situacao:'Vencido',detalhe:'Vencido em 01/12/2026'}:e)};
 assert.deepEqual(proximoPassoDaJornada(vencido),{tom:'alerta',titulo:'Exames médicos: vencido.',texto:'Vencido em 01/12/2026. Fale com a sua unidade pelo chat.'});
});

function telaDoProgresso(){
 corpo.replaceChildren();
 const main=new No('main'),visao=new No('section'),detalhes=new No('section'),barra=new No('section'),pacotes=new No('section'),lista=new No('div');
 visao.className='progress-overview';detalhes.className='progress-details';barra.className='progress-bar-section';pacotes.className='progress-details';lista.id='progress-packages';
 detalhes.append(new No('div'));pacotes.append(lista);main.append(visao,detalhes,barra,pacotes);corpo.append(main);
}
const dados=(acompanhamento,{reservadas=0,realizadas=0}={})=>({categorias:['B'],resumo:{categorias:{B:{total:10,disponiveis:10-reservadas-realizadas,reservadas,realizadas,percentual:0}}},acompanhamento});
const textos=(raiz,sel)=>raiz.querySelectorAll(sel).map(n=>n.textContent);

test('Meu progresso: "Sua jornada" com as fases da API, "Você está aqui" e o pedido de liberação no próximo passo',()=>{
 telaDoProgresso();eventos.length=0;
 const acomp=adaptarAcompanhamento({exames:[],provas:[{tipo:'teorica',nome:'Prova teórica',tentativas:[]}],jornadas:[jornadaApi()]},['B'],[{autoescolaId:'ae1',liberacao:{podeSolicitar:true}}]);
 apresentarProgresso(dados(acomp));
 const secao=document.querySelector('[data-jornada-aluno]');assert.ok(secao);
 assert.equal(secao.querySelector('h2').textContent,'Sua jornada');
 assert.equal(secao.querySelector('[data-jornada-resumo]').textContent,'5 de 12 etapas concluídas');
 assert.deepEqual(textos(secao,'h3').slice(0,5),['Matrícula','Exames médicos e avaliação psicológica','Processo de formação','Aulas práticas','Habilitação']);
 const atual=secao.querySelector('[data-etapa-jornada=prova_teorica]');
 assert.equal(atual.dataset.estado,'atual');assert.equal(atual.getAttribute('aria-current'),'step');assert.ok(atual.textContent.includes('Você está aqui'));
 assert.equal(secao.querySelector('[data-etapa-jornada=ladv]').dataset.estado,'aguardando');
 const passo=secao.querySelector('[data-proximo-passo]');assert.ok(passo.textContent.startsWith('Você já pode pedir a liberação das aulas práticas.'));
 const botao=passo.querySelector('[data-pedir-liberacao]');assert.equal(botao.textContent,'Pedir liberação para agendar');
 botao.onclick();assert.equal(botao.disabled,true);assert.equal(eventos.at(-1).type,'sipa-pedir-liberacao');
 // Os cartões dos exames e a nota da agIA continuam; a lista "Provas" de antes sai.
 assert.ok(textos(secao,'h3').includes('Exames médicos'));
 assert.ok(!textos(secao,'h3').includes('Provas'));
 assert.equal(secao.querySelectorAll('.progress-admin-note').at(-1).textContent,'A '+MARCA+' agenda suas provas quando os exames médicos e a avaliação psicológica estiverem em dia.');
 assert.equal(document.querySelector('[data-aviso-liberacao]'),null);
});

test('Meu progresso: liberado sem aula, o aviso da agIA no topo; várias matrículas, uma jornada por autoescola',()=>{
 telaDoProgresso();
 const lib=jornadaApi();lib.etapas=lib.etapas.map(e=>e.chave==='liberacao'?{...e,estado:{valor:1},situacao:'Liberado',data:'2026-12-12',detalhe:null}:e);
 apresentarProgresso(dados(adaptarAcompanhamento({jornadas:[lib]},['B'],[{autoescolaId:'ae1',liberacao:{liberadoEm:'2026-12-12T12:00:00Z',liberadoNaMigracao:false}}])));
 const aviso=document.querySelector('[data-aviso-liberacao]');assert.ok(aviso);
 assert.ok(aviso.textContent.includes('A '+MARCA+' liberou o agendamento das suas aulas práticas.'));
 assert.equal(aviso.querySelector('a').href,'agendamento.html');
 // Com aula agendada, o aviso some e o próximo passo mostra as aulas.
 apresentarProgresso(dados(adaptarAcompanhamento({jornadas:[lib]},['B'],[{autoescolaId:'ae1',liberacao:{liberadoEm:'2026-12-12T12:00:00Z'}}]),{reservadas:1}));
 assert.equal(document.querySelector('[data-aviso-liberacao]'),null);
 assert.ok(document.querySelector('[data-proximo-passo]').textContent.includes('Você tem 1 aula agendada.'));
 telaDoProgresso();
 apresentarProgresso(dados(adaptarAcompanhamento({jornadas:[jornadaApi(),{...jornadaApi(),autoescolaId:'ae2',autoescola:'Autoescola Praia'}]},['B'],[])));
 const secao=document.querySelector('[data-jornada-aluno]');
 assert.equal(secao.querySelector('[data-jornada-resumo]').textContent,'2 autoescolas');
 assert.deepEqual(secao.querySelectorAll('[data-jornada-autoescola]').map(b=>b.querySelector('.progress-jornada-autoescola').querySelector('strong').textContent),['Autoescola Centro','Autoescola Praia']);
});

test('Meu progresso: sem as Jornadas (laboratório ou API antiga), "Sua habilitação" como antes',()=>{
 telaDoProgresso();
 apresentarProgresso(dados({exames:[],provas:[{tipo:'teorica',nome:'Prova teórica',tentativas:[]}]}));
 const secao=document.querySelector('[data-habilitacao-aluno]');
 assert.equal(secao.querySelector('h2').textContent,'Sua habilitação');
 assert.equal(secao.querySelector('[data-jornada-aluno]'),null);
 assert.ok(textos(secao,'h3').includes('Provas'));
});

test('bloqueio do agendamento pela jornada: estados da API, "Você está aqui" e o agendamento no fim',()=>{
 const j=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0];
 const etapas=etapasDoBloqueioDaJornada(j,{podeSolicitar:false});
 assert.deepEqual(etapas.map(e=>[e.chave,e.estado]),[['cadastro','feito'],['documentacao','feito'],['contrato','feito'],['exames','feito'],['psicologica','feito'],
  ['prova_teorica','atual'],['ladv','pendente'],['liberacao','pendente'],['aulas','pendente']]);
 assert.equal(etapas.find(e=>e.chave==='liberacao').texto,'Falta: Prova teórica aprovada, LADV.');
 assert.equal(etapasDoBloqueioDaJornada(j,{solicitadaEm:'2026-12-10T13:00:00Z'}).find(e=>e.chave==='liberacao').texto,'Pedido enviado em 10/12/2026. A '+MARCA+' avisa quando liberar.');
 // Sem etapa atual, o primeiro alerta é o "Você está aqui".
 const alerta={...j,etapas:j.etapas.map(e=>e.chave==='prova_teorica'?{...e,estado:'concluida'}:e.chave==='exames'?{...e,estado:'alerta',situacao:'Vencido'}:e)};
 assert.equal(etapasDoBloqueioDaJornada(alerta).find(e=>e.aqui)?.chave,'exames');
});

test('ficha da equipe: aba Jornada com stepper por fase, bloco da liberação e etapas com o selo da API',()=>{
 const etapas=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0].etapas;
 const a={id:'a1',nome:'Maria',contrato:{validadoEm:'2026-12-01T12:00:00Z',liberacaoSolicitadaEm:null},pendencias:['Prova teórica aprovada','LADV'],situacaoLiberacao:1,jornada:etapas};
 const destino=new No('div'),acao=new No('button');acao.textContent='Habilitar agendamento';
 montarAbaJornada(destino,a,{acoes:[acao]});
 const passos=destino.querySelectorAll('.op-passo');
 assert.deepEqual(passos.map(p=>p.className),['op-passo op-passo-feito','op-passo op-passo-feito','op-passo op-passo-atual','op-passo op-passo-pendente','op-passo op-passo-pendente']);
 assert.equal(passos[2].getAttribute('aria-label'),'Processo de formação: Agora: Prova teórica');
 assert.equal(destino.querySelector('.op-jornada-topo').querySelector('p').textContent,'5 de 12 etapas concluídas');
 const lib=destino.querySelector('[data-op-jornada-liberacao]');
 assert.equal(lib.querySelector('h4').textContent,'Habilitar agendamento de aulas');
 assert.ok(lib.textContent.includes('A '+MARCA+' identificou pendências para liberar o agendamento.'));
 assert.equal(lib.querySelector('[data-op-pendencias]').textContent,'Falta: Prova teórica aprovada, LADV.');
 assert.ok(lib.querySelectorAll('BUTTON').includes(acao),'o botão da ficha entra no bloco');
 assert.deepEqual(lib.querySelectorAll('.op-jornada-req').map(r=>r.dataset.ok),['sim','sim','sim','sim','nao','nao']);
 const curso=destino.querySelector('[data-op-etapa=curso_teorico]');assert.ok(curso.querySelector('.op-jornada-info'),'o curso é informativo');
 assert.equal(destino.querySelector('[data-op-etapa=ladv]').querySelector('.op-badge').textContent,'Aguardando');
 assert.equal(destino.querySelector('[data-op-etapa=prova_teorica]').querySelector('.op-badge').textContent,'Agendado');
 // A aba só aparece com a jornada da API; sem ela, o stepper de antes no Cadastro.
 const tela=ler('nivel-1-operador/js/components/unidadeOperador.js');
 assert.doesNotMatch(tela,/validação da recepção/);
 assert.doesNotMatch(tela,/balcão continua/);
});

// 14/12/2026 (revisão adversarial): os achados confirmados, por comportamento.
test('estados na tela: a prova teórica fica "Pendente" com o aluno nos exames; a LADV só "Aguardando" antes da teórica',()=>{
 const nosExames=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0].etapas.map(e=>e.chave==='exames'?{...e,estado:'atual'}:e.chave==='prova_teorica'?{...e,estado:'pendente'}:e);
 const tela=Object.fromEntries(J.etapasNaTela(nosExames).map(e=>[e.chave,e.tela]));
 assert.deepEqual([tela.prova_teorica,tela.psicologica,tela.curso_teorico],['pendente','concluida','pendente']);
 assert.deepEqual([tela.ladv,tela.liberacao,tela.aulas,tela.prova_pratica_b,tela.conclusao],['aguardando','aguardando','aguardando','aguardando','aguardando']);
 const aprovado=nosExames.map(e=>e.chave==='prova_teorica'?{...e,estado:'concluida'}:e);
 assert.equal(J.etapasNaTela(aprovado).find(e=>e.chave==='ladv').tela,'pendente','depois da teórica, a LADV não espera mais nada');
});

test('bloqueio: a jornada da matrícula do agendamento e, na tela, os chips dos exames e a nota do toxicológico',()=>{
 const js=[{autoescolaId:'ae1',etapas:[]},{autoescolaId:'ae2',etapas:[]}];
 assert.equal(J.jornadaDaMatricula(js,'ae2'),js[1]);
 assert.equal(J.jornadaDaMatricula(js,'outra'),js[0]);assert.equal(J.jornadaDaMatricula(js,null),js[0]);
 assert.equal(J.jornadaDaMatricula(null,'ae1'),null);
 corpo.replaceChildren();const main=new No('main');main.getBoundingClientRect=()=>({left:0});corpo.append(main);
 globalThis.addEventListener??=()=>{};
 const j=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0];
 const pendente={...j,etapas:j.etapas.map(e=>e.chave==='exames'?{...e,estado:'atual',situacao:'1 de 2 em dia'}:e)};
 const exames=[{tipo:'oftalmologico',situacao:'Aprovado',validade:'2027-06-01'},{tipo:'medico',situacao:'Pendente'},{tipo:'toxicologico',situacao:'Pendente'}];
 const camada=mostrarBloqueioAgendamento({pendencias:['Exame médico'],liberacao:{podeSolicitar:false},jornada:pendente,exames,hoje:'2026-12-14'});
 const etapa=camada.querySelector('[data-etapa=exames]');
 assert.deepEqual(etapa.querySelectorAll('.booking-exames')[0].children.map(c=>[c.textContent,c.className]),[['✓ Oftalmológico','ok'],['Médico','']]);
 assert.equal(etapa.querySelector('.booking-exames-nota').textContent,'O toxicológico pode ser feito depois, não trava o agendamento.');
 assert.ok(etapa.textContent.includes('Você está aqui'));
 // Sem a lista dos exames, sem chips, mas a nota continua.
 const sem=mostrarBloqueioAgendamento({pendencias:['Exame médico'],jornada:pendente}).querySelector('[data-etapa=exames]');
 assert.equal(sem.querySelector('.booking-exames'),null);assert.ok(sem.querySelector('.booking-exames-nota'));
});

const liberadoNaFicha=(contrato,{historico=[],detalhe='Por Ana em 12/12/2026'}={})=>{
 const etapas=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0].etapas.map(e=>e.chave==='liberacao'?{...e,estado:'concluida',situacao:'Liberado',data:'2026-12-12',detalhe}:e);
 return {id:'a1',nome:'Maria',contrato,pendencias:[],situacaoLiberacao:4,jornada:etapas,historico};
};
test('ficha: liberação pela equipe com situação anterior, origem e histórico; na migração, o texto da prévia',()=>{
 const historico=[
  {em:'2026-12-12T15:00:00Z',responsavel:'Ana',dados:[{campo:'AGENDAMENTO_LIBERADO_EM',antes:null,depois:'2026-12-12T15:00:00Z'}],justificativa:'Situação anterior: Pedido, pedido em 10/12 10:00.'},
  {em:'2026-12-10T13:00:00Z',responsavel:'Maria',dados:[{campo:'LIBERACAO_SOLICITADA_EM',antes:null,depois:'2026-12-10T13:00:00Z'}],justificativa:''},
  {em:'2026-12-09T13:00:00Z',responsavel:'Ana',dados:[{campo:'OBSERVACOES',antes:null,depois:'x'}]}];
 assert.deepEqual(eventosDaLiberacao(historico).map(e=>[e.tipo,e.titulo]),[['pedido','Liberação solicitada'],['liberado','Agendamento liberado']]);
 let destino=new No('div');
 montarAbaJornada(destino,liberadoNaFicha({agendamentoLiberadoEm:'2026-12-12T15:00:00Z',agendamentoLiberadoPor:'Ana'},{historico}),{podeRevogar:false});
 let lib=destino.querySelector('[data-op-jornada-liberacao]');
 assert.equal(lib.querySelector('[data-op-liberacao-texto]').textContent,'A '+MARCA+' liberou o agendamento e avisou o aluno.');
 const campos=Object.fromEntries(lib.querySelectorAll('dt').map(dt=>[dt.textContent,dt.parentNode.querySelector('dd').textContent]));
 assert.deepEqual([campos['Liberado por'],campos['Situação anterior'],campos['Origem']],['Ana','Pedido, pedido em 10/12 10:00','Equipe']);
 assert.equal(lib.querySelector('[data-op-nota-revogacao]').textContent,'Revogação: só Gerência e Master, com justificativa.');
 const hist=lib.querySelector('[data-op-historico-liberacao]');assert.equal(hist.querySelector('summary').textContent,'Histórico da liberação');
 assert.deepEqual(hist.querySelectorAll('li').map(li=>li.dataset.opEventoLiberacao),['pedido','liberado']);
 // Quem pode revogar não vê a nota (vê o botão).
 destino=new No('div');montarAbaJornada(destino,liberadoNaFicha({agendamentoLiberadoEm:'2026-12-12T15:00:00Z',agendamentoLiberadoPor:'Ana'}),{podeRevogar:true});
 assert.equal(destino.querySelector('[data-op-nota-revogacao]'),null);assert.equal(destino.querySelector('[data-op-historico-liberacao]'),null);
 // Migração: sem quem liberou e com o detalhe da API. Nenhum aviso foi enviado.
 destino=new No('div');montarAbaJornada(destino,liberadoNaFicha({agendamentoLiberadoEm:'2026-10-18T12:00:00Z',agendamentoLiberadoPor:''},{detalhe:'Na migração em 18/10/2026'}));
 lib=destino.querySelector('[data-op-jornada-liberacao]');
 assert.equal(lib.querySelector('[data-op-liberacao-texto]').textContent,'Liberado na migração em 12/12/2026. O aluno já tinha aula agendada.');
 assert.ok(!lib.textContent.includes('avisou o aluno'));
 assert.deepEqual(lib.querySelectorAll('dd').map(d=>d.textContent).filter(t=>t==='Migração').length,2,'Liberado por e Origem');
});

test('ficha: aba Aulas na voz da agIA (sem o balcão) e a aba padrão Jornada, com volta para Cadastro sem jornada',()=>{
 const etapas=adaptarAcompanhamento({jornadas:[jornadaApi()]},['B'],[]).jornadas[0].etapas;
 const naoElegivel={contrato:{agendamentoLiberadoEm:null},pendencias:['LADV'],situacaoLiberacao:1,jornada:etapas};
 assert.deepEqual(faixaDaLiberacao(naoElegivel),{tipo:'bloqueada',titulo:'Agendamento bloqueado',habilitar:true,texto:'Falta: Prova teórica aprovada, LADV.'});
 const pendente=faixaDaLiberacao({contrato:{agendamentoLiberadoEm:null},pendencias:[],situacaoLiberacao:2,jornada:etapas});
 assert.deepEqual([pendente.tipo,pendente.titulo,pendente.texto],['aguardando','Aguardando liberação para agendar','A '+MARCA+' está aguardando a liberação para o aluno agendar as próprias aulas.']);
 assert.ok(faixaDaLiberacao({contrato:{agendamentoLiberadoEm:null,liberacaoSolicitadaEm:'2026-12-10T13:00:00Z'},pendencias:[],situacaoLiberacao:3}).texto.startsWith('O aluno pediu a liberação em 10/12/2026'));
 assert.equal(faixaDaLiberacao({contrato:{agendamentoLiberadoEm:'2026-12-12T12:00:00Z'},situacaoLiberacao:4}),null);
 assert.deepEqual(faixaDaLiberacao(naoElegivel,{motivoBloqueio:'Contrato vencido.'}),{tipo:'bloqueada',titulo:'Agendamento bloqueado',texto:'Contrato vencido.'});
 assert.equal(abaDaFicha(undefined,{jornada:etapas}),'jornada');
 assert.equal(abaDaFicha('jornada',{jornada:[]}),'cadastro');assert.equal(abaDaFicha(undefined,{}),'cadastro');
 assert.equal(abaDaFicha('creditos',{}),'creditos');
});
