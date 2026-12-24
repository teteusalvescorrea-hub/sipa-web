// 07/12/2026 (rodada da agIA, onda 3b, área G): o painel do aluno.
// G1: a reposição em Minhas aulas com o selo A.T. e "Reposição de aula por atestado" (variante do aluno, sem a remuneração
// do instrutor), no lugar do " · Reposição por atestado".
// G2: "Sua habilitação" com "Exames médicos" e "Avaliação psicológica" separados (os mesmos cartões; o toxicológico só
// informa) e os textos da agIA.
// G3: o cancelamento da equipe e o do sistema em nome da agIA (o teste da função fica em cancelamento-aluno.test.mjs).
// DOM mínimo; nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// DOM mínimo: o que o "Sua habilitação" e o selo do tipo usam.
const camel=s=>s.replace(/-(\w)/g,(_,l)=>l.toUpperCase());
function casa(sel){
 if(sel.startsWith('.'))return n=>n.classList.contains(sel.slice(1));
 if(sel.startsWith('#'))return n=>n.id===sel.slice(1);
 const a=/^\[data-([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/.exec(sel);
 if(a){const k=camel(a[1]);return n=>k in n.dataset&&(a[2]===undefined||n.dataset[k]===a[2]);}
 return n=>n.tagName===sel.toUpperCase();
}
class No{
 constructor(tag){Object.assign(this,{tagName:String(tag).toUpperCase(),children:[],parentNode:null,dataset:{},atributos:{},style:{},className:'',hidden:false,_texto:''});}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean),por=l=>{n.className=l.join(' ');};
  return {add:(...c)=>por([...new Set([...lista(),...c])]),remove:(...c)=>por(lista().filter(x=>!c.includes(x))),contains:c=>lista().includes(c)};}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 set textContent(v){this.soltar();this._texto=String(v??'');}
 set innerHTML(v){this.soltar();this._texto='';this.html=String(v);}
 soltar(){for(const c of this.children)c.parentNode=null;this.children=[];}
 append(...n){for(const c of n){const no=typeof c==='string'?Object.assign(new No('#text'),{_texto:c}):c;no.remove();no.parentNode=this;this.children.push(no);}}
 replaceChildren(...n){this.soltar();this.append(...n);}
 after(...n){const p=this.parentNode;if(!p)return;let i=p.children.indexOf(this);for(const c of n){c.remove();c.parentNode=p;p.children.splice(++i,0,c);}}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 todos(){const r=[],ir=n=>{for(const c of n.children){r.push(c);ir(c);}};ir(this);return r;}
 querySelectorAll(sel){return this.todos().filter(casa(sel));}
 querySelector(sel){return this.querySelectorAll(sel)[0]??null;}
 closest(sel){const f=casa(sel);let n=this;while(n&&!f(n))n=n.parentNode;return n||null;}
}
const corpo=new No('body'),cabeca=new No('head');
globalThis.document={createElement:t=>new No(t),querySelector:s=>corpo.querySelector(s),querySelectorAll:s=>corpo.querySelectorAll(s),
 getElementById:id=>corpo.querySelector('#'+id),head:cabeca,body:corpo};
// O "Agendamento da prova" consulta os documentos só fora do laboratório; aqui o laboratório está ligado (nada de fetch).
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/aluno/html/meu-progresso.html'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
globalThis.fetch=async()=>{throw new Error('sem rede no teste');};

const {MARCA}=await import('../shared/js/marca.js');
const {REPOSICAO_ATESTADO,textoTipoAulaDoAluno,seloTipoAulaDoAluno}=await import('../shared/js/tiposAula.js');
const {resumoExames}=await import('../aluno/js/domain/habilitacaoAluno.js');
const {reposicaoDaAula,gruposDeExamesDoAluno,apresentarProgresso}=await import('../aluno/js/components/painelAluno.js');
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
// O código sem os comentários de linha (os comentários contam a história com os nomes antigos).
const codigo=p=>ler(p).replace(/^\s*\/\/.*$/gm,'');

test('Minhas aulas: a reposição tem o selo A.T. e o nome "Reposição de aula por atestado", sem falar de remuneração',()=>{
 const aulas=[{id:'origem',inicio:'2026-12-01T08:00:00-03:00'},{id:'rep',inicio:'2026-12-10T09:00:00-03:00',tipoAula:1},{id:'outra',inicio:'2026-12-11T09:00:00-03:00'}];
 const reposicoes=[{id:'r1',aulaOrigemId:'origem',aulaReposicaoId:'rep'},{id:'r2',aulaOrigemId:'x',aulaReposicaoId:null}];
 const rep=reposicaoDaAula(aulas[1],reposicoes,aulas);
 assert.equal(rep.tipoAula,REPOSICAO_ATESTADO);assert.equal(rep.id,'rep');
 assert.equal(textoTipoAulaDoAluno(rep),'Reposição de aula por atestado (A.T.)');
 const selo=seloTipoAulaDoAluno(rep);
 assert.deepEqual([selo.tagName,selo.textContent,selo.className,selo.dataset.tipoAula],['SPAN','A.T.','tipo-aula tipo-aula-atestado','6']);
 assert.equal(selo.title,'A.T. · Reposição de aula por atestado · repõe a aula de 01/12/2026 às 08:00');
 assert.doesNotMatch(selo.title+' '+textoTipoAulaDoAluno(rep),/remunera|\bREP\b/);
 // A aula de origem em UTC (modo local) também sai no horário de Brasília.
 assert.match(seloTipoAulaDoAluno(reposicaoDaAula(aulas[1],reposicoes,[{id:'origem',inicio:'2026-12-01T11:00:00.000Z'}])).title,/repõe a aula de 01\/12\/2026 às 08:00$/);
 // Sem a aula de origem nos dados, o selo sai sem o horário dela.
 assert.equal(seloTipoAulaDoAluno(reposicaoDaAula(aulas[1],[{aulaOrigemId:'sumiu',aulaReposicaoId:'rep'}],aulas)).title,'A.T. · Reposição de aula por atestado');
 // A regra de quem é reposição não muda: só a aula ligada a uma reposição do aluno.
 assert.equal(reposicaoDaAula(aulas[2],reposicoes,aulas),null);
 assert.equal(reposicaoDaAula({id:undefined},reposicoes,aulas),null);
 assert.equal(reposicaoDaAula(aulas[1],undefined,aulas),null);
 assert.equal(aulas[1].tipoAula,1,'a aula da lista não muda');
});

test('Minhas aulas: o cartão usa o selo e o texto da variante do aluno; o " · Reposição por atestado" saiu',()=>{
 const c=codigo('aluno/js/components/painelAluno.js');
 assert.match(c,/import \{REPOSICAO_ATESTADO,seloTipoAulaDoAluno,textoTipoAulaDoAluno,tipoDaAula\} from '\.\.\/\.\.\/\.\.\/shared\/js\/tiposAula\.js';/);
 // 14/12/2026 (prévia de Minhas aulas): o tipo de todas as aulas (a reposição pelo vínculo), com o selo ao lado da situação.
 assert.match(c,/const r=reposicaoDaAula\(a,reposicoes,dados\.aulas\);if\(r\)comTipo\.set\(a\.id,r\);/);
 assert.match(c,/const seloDe=aula=>seloTipoAulaDoAluno\(aulaComTipo\(aula\)\);/);
 assert.match(c,/const tipo=textoTipoAulaDoAluno\(aulaComTipo\(aula\)\);if\(tipo\)textoDetalhe\('Tipo da aula: '\+tipo\+'\.'\);/);
 assert.doesNotMatch(c,/' · Reposição por atestado'/);
 assert.doesNotMatch(c,/\b(?:textoTipoAula|seloTipoAula)\(/,'a variante da equipe (com a remuneração) não entra no aluno');
 // O tiposAula.js entra na pré-carga das páginas do aluno (node dev/modulepreload.mjs).
 for(const p of ['dashboard','agendamento','minhas-aulas','meu-progresso','meu-perfil'])
  assert.match(ler('aluno/html/'+p+'.html'),/<link rel="modulepreload" href="\.\.\/\.\.\/shared\/js\/tiposAula\.js">/,p);
});

// Os 4 exames como a API do aluno manda (GetMeuAsync), na mesma ordem.
const examesDaApi=(s={})=>[['toxicologico','Exame toxicológico'],['oftalmologico','Exame oftalmológico'],['psicologico','Avaliação psicológica'],['medico','Exame médico']]
 .map(([tipo,nome])=>({tipo,nome,situacao:s[tipo]||'Não informado',data:'',validade:''}));

test('Sua habilitação: os exames em dois grupos, na ordem em que vêm, sem perder nenhum',()=>{
 const g=gruposDeExamesDoAluno(examesDaApi());
 assert.deepEqual(g.medicos.map(e=>e.tipo),['toxicologico','oftalmologico','medico']);
 assert.deepEqual(g.psicologica.map(e=>e.tipo),['psicologico']);
 assert.deepEqual(gruposDeExamesDoAluno([{tipo:'outro'}]),{medicos:[{tipo:'outro'}],psicologica:[]},'tipo desconhecido fica nos exames médicos');
 for(const vazio of [[],undefined,null])assert.deepEqual(gruposDeExamesDoAluno(vazio),{medicos:[],psicologica:[]});
 // O resumo continua contando só o oftalmológico e o médico (o toxicológico é informativo).
 assert.equal(resumoExames(examesDaApi({oftalmologico:'Aprovado',medico:'Aprovado'}),'2026-12-07').texto,'2 de 2 exames médicos em dia');
});

// A tela de Meu progresso com o mínimo que o painel usa.
function telaDoProgresso(){
 corpo.replaceChildren();
 const main=new No('main'),visao=new No('section'),detalhes=new No('section'),barra=new No('section'),pacotes=new No('section'),lista=new No('div');
 visao.className='progress-overview';detalhes.className='progress-details';barra.className='progress-bar-section';pacotes.className='progress-details';lista.id='progress-packages';
 detalhes.append(new No('div'));pacotes.append(lista);main.append(visao,detalhes,barra,pacotes);corpo.append(main);
}
const dadosDoProgresso=exames=>({categorias:['B'],resumo:{categorias:{B:{total:10,disponiveis:5,reservadas:1,realizadas:4,percentual:40}}},
 acompanhamento:{exames,provas:[{tipo:'teorica',nome:'Prova teórica',tentativas:[]}]}});
const textos=(raiz,sel)=>raiz.querySelectorAll(sel).map(n=>n.textContent);

test('Sua habilitação: "Exames médicos" e "Avaliação psicológica" em blocos separados, com os mesmos cartões e os textos da agIA',()=>{
 telaDoProgresso();
 apresentarProgresso(dadosDoProgresso(examesDaApi({toxicologico:'Pendente',oftalmologico:'Aprovado',psicologico:'Aprovado',medico:'Aprovado'})));
 const secao=document.querySelector('[data-habilitacao-aluno]');assert.ok(secao);
 assert.deepEqual(textos(secao,'h3'),['Exames médicos','Avaliação psicológica','Provas']);
 assert.equal(secao.querySelector('.progress-habilitacao-resumo').textContent,'2 de 2 exames médicos em dia');
 const medicos=secao.querySelector('[data-grupo-exames=medicos]'),psicologica=secao.querySelector('[data-grupo-exames=psicologica]');
 assert.deepEqual(medicos.querySelectorAll('.progress-exame').map(n=>[n.dataset.exameAluno,n.dataset.situacao]),[['toxicologico','pendente'],['oftalmologico','aprovado'],['medico','aprovado']]);
 assert.deepEqual(psicologica.querySelectorAll('.progress-exame').map(n=>[n.dataset.exameAluno,n.querySelector('strong').textContent]),[['psicologico','Avaliação psicológica']]);
 // Os mesmos 4 cartões de antes, cada um num bloco só; a ordem dos blocos: exames médicos, avaliação psicológica, provas.
 assert.equal(secao.querySelectorAll('.progress-exame').length,4);
 const ordem=secao.children.map(n=>n.tagName==='H3'?n.textContent:n.dataset.grupoExames||n.className);
 assert.deepEqual(ordem.slice(0,7),['','Exames médicos','medicos','Avaliação psicológica','psicologica','Provas','progress-etapas']);
 assert.equal(secao.querySelectorAll('.progress-admin-note').at(-1).textContent,'A '+MARCA+' agenda suas provas quando os exames médicos e a avaliação psicológica estiverem em dia.');
 assert.equal(MARCA,'agIA');
});

test('Sua habilitação: sem exames, "Nenhum exame médico registrado." e nenhum bloco vazio da avaliação psicológica',()=>{
 telaDoProgresso();
 apresentarProgresso(dadosDoProgresso([]));
 const secao=document.querySelector('[data-habilitacao-aluno]');
 assert.deepEqual(textos(secao,'h3'),['Exames médicos','Provas']);
 assert.deepEqual(textos(secao.querySelector('[data-grupo-exames=medicos]'),'li'),['Nenhum exame médico registrado.']);
 assert.equal(secao.querySelector('[data-grupo-exames=psicologica]'),null);
 // Só a avaliação psicológica: os exames médicos dizem que não há registro e a avaliação aparece no bloco dela.
 telaDoProgresso();
 apresentarProgresso(dadosDoProgresso(examesDaApi().filter(e=>e.tipo==='psicologico')));
 const s2=document.querySelector('[data-habilitacao-aluno]');
 assert.deepEqual(textos(s2.querySelector('[data-grupo-exames=medicos]'),'li'),['Nenhum exame médico registrado.']);
 assert.deepEqual(s2.querySelector('[data-grupo-exames=psicologica]').querySelectorAll('.progress-exame').map(n=>n.dataset.exameAluno),['psicologico']);
 const c=codigo('aluno/js/components/painelAluno.js');
 assert.doesNotMatch(c,/Nenhum exame registrado|quando os exames estiverem em dia/);
});

test('cancelamento: o cartão mostra a linha inteira (a da agIA ou a do aluno), sem setor no texto ao aluno',()=>{
 const c=codigo('aluno/js/components/painelAluno.js');
 assert.match(c,/const CANCELAMENTO_PELA_AGIA='A '\+MARCA\+' registrou o cancelamento\.';/);
 assert.match(c,/titulo\.textContent=quem\|\|'Aula cancelada';/);
 assert.doesNotMatch(c,/pela Recepção|pela Gerência|pela Diretoria|pelo sistema|'Cancelamento feito '\+/);
});
