// 07/12/2026 (rodada da agIA, área G): Antecipação e Minhas aulas. Os textos ao aluno saem em nome da agIA (MARCA) e não
// prometem aviso quando abrir um horário (decisão #24 a: o aviso só sai quando a aula é antecipada); a aula do painel traz
// o tipo (TIPO_AULA); o remetente padrão dos avisos é a agIA; no tema escuro, os dias e horários escolhidos ficam no azul
// e o "Agendar nova aula" passa de 3,09:1 para texto branco. DOM mínimo e fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/aluno/html/minhas-aulas.html'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:String(url),metodo:init.method||'GET',corpo:init.body});
 const r=respostas.find(x=>x.quando(String(url),init.method||'GET'));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
// Espera o import() e o fetch do componente (no máximo ~200 voltas).
const esperar=async(pronto=()=>false)=>{for(let i=0;i<200&&!pronto();i++)await new Promise(r=>setTimeout(r,1));};

// DOM mínimo: só o que o "Quero adiantar minhas aulas" usa (criar, anexar, atributos, classes, dataset, diálogo e cliques).
class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this._texto='';this.className='';this.pai=null;this.aberto=false;}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean);
  return {contains:c=>lista().includes(c),toggle:(c,f)=>{const quer=f??!lista().includes(c);n.className=(quer?[...new Set([...lista(),c])]:lista().filter(x=>x!==c)).join(' ');return quer;}};}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 set innerHTML(v){this._texto='';this.children=[];this.html=String(v);}
 append(...n){for(const c of n){c.pai=this;this.children.push(c);}}
 prepend(...n){for(const c of n)c.pai=this;this.children.unshift(...n);}
 remove(){if(this.pai)this.pai.children=this.pai.children.filter(c=>c!==this);this.pai=null;}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 focus(){}
 showModal(){this.aberto=true;}
 close(){this.aberto=false;this.onclose?.();}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 querySelectorAll(sel){return this.todos(casa(sel));}
 querySelector(sel){return this.querySelectorAll(sel)[0]??null;}
}
// Os seletores que o componente usa: tag, .classe e [data-atributo].
const casa=sel=>sel.startsWith('.')?n=>n.classList.contains(sel.slice(1))
 :sel.startsWith('[data-')?n=>sel.slice(6,-1).replace(/-(\w)/g,(_,l)=>l.toUpperCase()) in n.dataset
 :n=>n.tagName===sel.toUpperCase();
const body=new No('body');
globalThis.document={createElement:t=>new No(t),querySelector:s=>body.querySelector(s),querySelectorAll:s=>body.querySelectorAll(s),body};
const novaTela=()=>{for(const n of [...body.children])n.remove();const acoes=new No('div');acoes.className='lessons-header-actions';body.append(acoes);return acoes;};
const dialogo=()=>body.querySelector('.lesson-adiantar-dialog');
const textoDe=d=>d.querySelector('h2').textContent+' | '+d.querySelectorAll('p').map(p=>p.textContent).join(' | ');
const clicar=n=>n.onclick({preventDefault(){}});

const {MARCA}=await import('../shared/js/marca.js');
const {montarAdiantarAulas}=await import('../aluno/js/components/adiantarAulas.js');
const {adaptarAula,adaptarDadosAluno}=await import('../aluno/js/services/alunoIntegrado.js');
const {tipoDaAula}=await import('../shared/js/tiposAula.js');
await import('../shared/js/api.js');

// O que nenhum texto do "Adiantar aulas" pode dizer: a grafia antiga e a promessa de aviso quando abrir um horário.
const PROMESSA=/AgIA|[Aa]visa você|[Aa]visaremos|[Ss]empre que abrir|[Qq]uando houver um horário/;

test('adiantar: pedido em aberto ao abrir a tela, sem promessa de aviso; o lembrete fala em nome da agIA',async()=>{
 assert.equal(MARCA,'agIA');
 respostas=[rota('GET','alunos/me/pedido-adiantamento',{pedidoEm:'2026-12-05T10:30:00',diasDaSemana:[2,4],horarios:['09:00','14:00']})];
 const acoes=novaTela();montarAdiantarAulas();await esperar(()=>acoes.querySelector('[data-adiantar-aulas]').title);
 const botao=acoes.querySelector('[data-adiantar-aulas]');
 assert.equal(botao.querySelector('span').textContent,'Pedido de antecipação enviado');
 assert.equal(botao.title,'Enviado em 05/12 às 10:30.');
 clicar(botao);
 const d=dialogo();assert.ok(d.aberto);
 assert.equal(textoDe(d),'Seu pedido já está com a agIA | Você pediu para adiantar suas aulas em 05/12 às 10:30. A agIA utiliza sua disponibilidade para identificar oportunidades de antecipar suas aulas. Você informou: Ter e Qui · 09:00 e 14:00.');
 assert.doesNotMatch(textoDe(d),PROMESSA);
 assert.ok(d.querySelector('.lesson-adiantar-alterar'),'com a opção de alterar');
});

test('adiantar: alterar os dias e horários mostra a escolha salva e confirma em nome da agIA, sem prometer aviso',async()=>{
 respostas=[rota('GET','alunos/me/pedido-adiantamento',{pedidoEm:'2026-12-05T10:30:00',diasDaSemana:[2,4],horarios:['09:00','14:00']}),
  rota('POST','alunos/me/pedido-adiantamento',{pedidoEm:'2026-12-07T09:00:00',diasDaSemana:[2,4,6],horarios:['09:00','14:00']})];
 const acoes=novaTela();montarAdiantarAulas();await esperar(()=>acoes.querySelector('[data-adiantar-aulas]').title);
 const botao=acoes.querySelector('[data-adiantar-aulas]');
 clicar(botao);clicar(dialogo().querySelector('.lesson-adiantar-alterar'));
 const d=dialogo();
 assert.equal(d.querySelector('h2').textContent,'Alterar dias e horários');
 assert.equal(d.querySelector('.lesson-adiantar-intro').textContent,'Marque os dias e os horários em que você tem disponibilidade. A agIA utiliza sua disponibilidade para identificar oportunidades de antecipar suas aulas.');
 const chips=d.querySelectorAll('.lesson-adiantar-chip'),marcados=()=>chips.filter(c=>c.getAttribute('aria-pressed')==='true').map(c=>c.textContent);
 assert.deepEqual(marcados(),['Ter','Qui','09:00','14:00']);
 clicar(chips.find(c=>c.textContent==='Sáb'));
 assert.deepEqual(marcados(),['Ter','Qui','Sáb','09:00','14:00']);
 const enviar=d.querySelector('.lesson-adiantar-enviar');assert.equal(enviar.disabled,false);assert.equal(enviar.textContent,'Salvar alteração');
 clicar(enviar);await esperar(()=>dialogo()?.querySelector('h2')?.textContent==='Dias e horários atualizados');
 const post=chamadas.findLast(c=>c.metodo==='POST');
 assert.deepEqual(JSON.parse(post.corpo),{diasDaSemana:[2,4,6],horarios:['09:00','14:00']});
 const fim=dialogo();
 assert.equal(textoDe(fim),'Dias e horários atualizados | A agIA já considera os novos dias e horários. Você pode: Ter, Qui e Sáb · 09:00 e 14:00.');
 assert.doesNotMatch(textoDe(fim),PROMESSA);
});

test('adiantar: o primeiro pedido vai à agIA e a confirmação não promete aviso quando abrir um horário',async()=>{
 respostas=[rota('POST','alunos/me/pedido-adiantamento',{pedidoEm:'2026-12-07T09:00:00',diasDaSemana:[1],horarios:['07:00']})];
 const antes=chamadas.length,acoes=novaTela();montarAdiantarAulas();await esperar(()=>chamadas.length>antes);
 const botao=acoes.querySelector('[data-adiantar-aulas]');
 assert.equal(botao.querySelector('span').textContent,'Quero adiantar minhas aulas','sem pedido (404 no GET), o botão fica normal');
 clicar(botao);
 const d=dialogo();
 assert.equal(d.querySelector('h2').textContent,'Quando você pode fazer aula?');
 assert.doesNotMatch(textoDe(d),PROMESSA);
 const enviar=d.querySelector('.lesson-adiantar-enviar');assert.equal(enviar.disabled,true,'sem dia e horário, não envia');
 for(const t of ['Seg','07:00'])clicar(d.querySelectorAll('.lesson-adiantar-chip').find(c=>c.textContent===t));
 assert.equal(enviar.disabled,false);
 clicar(enviar);await esperar(()=>dialogo()?.querySelector('h2')?.textContent==='Pedido enviado à agIA');
 const fim=dialogo();
 assert.equal(textoDe(fim),'Pedido enviado à agIA | A agIA recebeu seu pedido para adiantar as aulas. Você pode: Seg · 07:00.');
 assert.doesNotMatch(textoDe(fim),PROMESSA);
 assert.equal(botao.title,'Enviado em 07/12 às 09:00.');
 // 14/12/2026 (seção 7): a confirmação leva às oportunidades, na página Antecipar aulas.
 const ver=fim.querySelector('.lesson-adiantar-ver');
 assert.equal(ver?.textContent,'Ver oportunidades');assert.equal(ver.href,'antecipacao.html');
});

test('aula do painel: o tipo (TIPO_AULA) vem da API em número ou {valor}; sem ele, null; o tiposAula.js lê o mesmo campo',()=>{
 const aulaApi=(extra={})=>({id:'a1',alunoId:'al1',motoristaId:'m1',veiculoId:'v1',categoria:{valor:2,descricao:'B'},status:{valor:1,descricao:'Confirmada'},
  dataHoraInicio:'2026-12-10T09:00:00',dataHoraFim:'2026-12-10T09:50:00',unidade:'Cobilândia',...extra});
 const reposicao=adaptarAula(aulaApi({tipoAula:{valor:6,descricao:'Reposição de aula por atestado'}}),'al1');
 assert.equal(reposicao.tipoAula,6);assert.equal(tipoDaAula(reposicao).id,6);
 assert.equal(adaptarAula(aulaApi({tipoAula:2}),'al1').tipoAula,2);
 assert.equal(adaptarAula(aulaApi(),'al1').tipoAula,null);
 assert.equal(tipoDaAula(adaptarAula(aulaApi(),'al1')),null);
});

test('avisos: sem remetente, a agIA; o setor que a pessoa escreveu continua',()=>{
 const alunoApi={id:'al1',nome:'Ana',cpf:'52998224725',aulasContratadas:2,aulasRealizadas:0,percentualProgresso:0,
  matriculas:[{unidadeBase:{id:'u1',nome:'Cobilândia'},unidadeCarro:null,tipoCambio:{valor:1,descricao:'Manual'}}],
  saldos:[{categoria:{valor:2,descricao:'B'},contratadas:2,disponiveis:2,agendadas:0,realizadas:0,faltas:0,retidas:0}]};
 const d=adaptarDadosAluno(alunoApi,[],[],{mensagens:[{id:'m1',remetente:null},{id:'m2',remetente:''},{id:'m3',remetente:{nome:'Recepção'}},{id:'m4',remetente:'Gerência'}]});
 assert.deepEqual(d.aluno.avisosInternos.map(m=>m.remetente),[MARCA,MARCA,'Recepção','Gerência']);
 // O consultarAvisos (a página de avisos) usa o mesmo padrão.
 assert.equal(ler('aluno/js/services/alunoIntegrado.js').split('remetente:nomeDe(m.remetente)||MARCA').length-1,2);
});

test('textos da agIA pela constante: sem "AgIA" nos arquivos da área e sem o aviso de API pendente no painel',()=>{
 for(const p of ['aluno/js/components/adiantarAulas.js','aluno/js/components/painelAluno.js','aluno/js/integrado.js','aluno/js/services/alunoIntegrado.js','shared/components/antecipacaoPainel.js']){
  const f=ler(p);
  assert.match(f,/import \{MARCA\} from '(?:\.\.\/)+(?:shared\/)?js\/marca\.js';/,p);
  assert.doesNotMatch(f,/AgIA/,p);
 }
 assert.doesNotMatch(ler('aluno/js/components/adiantarAulas.js'),PROMESSA);
 assert.doesNotMatch(ler('aluno/js/components/painelAluno.js'),/Integração com a API pendente/);
});

// Contraste WCAG (luminância relativa).
const luminancia=hex=>{const h=hex.replace('#',''),v=(h.length===3?[...h].map(c=>c+c):h.match(/../g)).map(x=>parseInt(x,16)/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4);return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2];};
const contraste=(a,b)=>{const [x,y]=[luminancia(a),luminancia(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};

test('tema escuro: escolhidos e "Enviar pedido" no azul, "Agendar nova aula" em branco (texto ≥ 4,5:1, estado ≥ 3:1); o claro segue igual',()=>{
 const tema=ler('aluno/css/tema-aluno.css'),aulas=ler('aluno/css/minhas-aulas.css');
 const regra=(css,seletor)=>{const i=css.indexOf(seletor);assert.ok(i>=0,seletor);return css.slice(i,css.indexOf('}',i));};
 const cor=(r,p)=>r.match(new RegExp('[{;]\\s*'+p+':\\s*(#[0-9a-f]{3,6})','i'))?.[1];
 const ESCURO='html[data-sipa-theme=aluno][data-theme=dark] ';
 const escolhido=regra(tema,ESCURO+'.lesson-adiantar-escolha :is(.lesson-adiantar-chip[aria-pressed=true],.lesson-adiantar-enviar)');
 const livre=regra(tema,ESCURO+'.lesson-adiantar-escolha .lesson-adiantar-chip {');
 const agendar=regra(tema,ESCURO+':is(.new-lesson-button,.new-lesson-button>span)');
 for(const r of [escolhido,livre,agendar])assert.match(r,/!important/);
 // Depois da regra dos botões do diálogo, que apagava a marcação no tema escuro.
 assert.ok(tema.indexOf(escolhido)>tema.indexOf('.lesson-cancel-dialog button'));
 assert.ok(contraste(cor(escolhido,'color'),cor(escolhido,'background'))>=4.5);
 assert.ok(contraste(cor(livre,'color'),cor(livre,'background'))>=4.5);
 assert.ok(contraste(cor(escolhido,'border-color'),cor(livre,'border-color'))>=3,'a borda do escolhido se distingue da do livre');
 const azul=aulas.match(/--blue:\s*(#[0-9a-f]{6})/i)[1];
 assert.ok(contraste('#82c4fa',azul)<4.5,'antes: o link claro sobre o azul (3,09:1)');
 assert.ok(contraste(cor(agendar,'color'),azul)>=4.5);
 // Tema claro: o escolhido e o "Enviar pedido" já eram azuis com texto branco.
 const claroEscolhido=regra(aulas,'\n.lesson-adiantar-escolha .lesson-adiantar-chip[aria-pressed=true]{');
 assert.ok(contraste(cor(claroEscolhido,'color'),cor(claroEscolhido,'background'))>=4.5);
 assert.ok(contraste(cor(claroEscolhido,'background'),cor(regra(aulas,'\n.lesson-adiantar-escolha .lesson-adiantar-chip{'),'background'))>=3);
});
