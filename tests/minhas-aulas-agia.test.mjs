// 07/12/2026 (rodada da agIA, onda 3b, área G, revisão): Minhas aulas montada de verdade (apresentarAulas, com um DOM
// mínimo), para conferir no cartão o que o painel-aluno-agia.test.mjs confere pela função e pelo código.
// G1: a reposição com o selo REP no título do cartão e "Tipo da aula: Reposição de aula por atestado (REP)." em
// "Detalhes e histórico", sem o " · Reposição por atestado" e sem falar de remuneração; a aula sem vínculo fica sem selo.
// G3: a cancelada pela equipe ou pelo sistema diz "A agIA registrou o cancelamento.", sem setor; a do aluno, como antes.
// Nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';

// DOM mínimo: seletores simples (tag, #id, .classe, [atributo] e [atributo=valor], combinados) e listas com vírgula. O
// seletor com descendente não casa (o painel trata o null).
const camel=s=>s.replace(/-(\w)/g,(_,l)=>l.toUpperCase());
function seletor(sel){
 const opcoes=String(sel).split(',').map(s=>s.trim()).map(s=>{
  const partes=s.match(/^[a-zA-Z][\w-]*|#[\w-]+|\.[\w-]+|\[[^\]]+\]/g)||[];
  if(!s||partes.join('')!==s)return ()=>false;
  const testes=partes.map(p=>{
   if(p[0]==='#')return n=>n.id===p.slice(1);
   if(p[0]==='.')return n=>n.classList.contains(p.slice(1));
   if(p[0]==='['){const [,nome,valor]=/^\[([\w-]+)(?:=["']?([^"'\]]*)["']?)?\]$/.exec(p);return n=>{const v=n.getAttribute(nome);return v!==null&&(valor===undefined||v===valor);};}
   return n=>n.tagName===p.toUpperCase();
  });
  return n=>testes.every(t=>t(n));
 });
 return n=>n?.nodeType===1&&opcoes.some(f=>f(n));
}
class Texto{
 constructor(t){this.nodeType=3;this.parentNode=null;this.dado=String(t);}
 get textContent(){return this.dado;}
 set textContent(v){this.dado=String(v??'');}
 remove(){this.parentNode?.removeChild(this);}
}
class El{
 constructor(tag){Object.assign(this,{nodeType:1,tagName:String(tag).toUpperCase(),childNodes:[],parentNode:null,dataset:{},atributos:{},style:{},className:'',id:'',hidden:false,disabled:false});}
 get children(){return this.childNodes.filter(n=>n.nodeType===1);}
 get firstElementChild(){return this.children[0]??null;}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean),por=l=>{n.className=l.join(' ');};
  return {add:(...c)=>por([...new Set([...lista(),...c])]),remove:(...c)=>por(lista().filter(x=>!c.includes(x))),contains:c=>lista().includes(c)};}
 get textContent(){return this.childNodes.map(c=>c.textContent).join('');}
 set textContent(v){this.soltar();if(v!==''&&v!=null)this.appendChild(new Texto(v));}
 set innerHTML(v){this.soltar();this.html=String(v);}
 get isConnected(){let n=this;while(n.parentNode)n=n.parentNode;return n===raiz;}
 soltar(){for(const c of this.childNodes)c.parentNode=null;this.childNodes=[];}
 no(c){return typeof c==='string'?new Texto(c):c;}
 appendChild(c){c.remove();c.parentNode=this;this.childNodes.push(c);return c;}
 removeChild(c){this.childNodes=this.childNodes.filter(x=>x!==c);c.parentNode=null;return c;}
 append(...n){for(const c of n)this.appendChild(this.no(c));}
 replaceChildren(...n){this.soltar();this.append(...n);}
 inserir(desloc,n){const p=this.parentNode;if(!p)return;const novos=n.map(c=>this.no(c));for(const c of novos)c.remove();let i=p.childNodes.indexOf(this)+desloc;for(const c of novos){c.parentNode=p;p.childNodes.splice(i++,0,c);}}
 before(...n){this.inserir(0,n);}
 after(...n){this.inserir(1,n);}
 replaceWith(...n){this.after(...n);this.remove();}
 remove(){this.parentNode?.removeChild(this);}
 setAttribute(k,v){if(k==='id')this.id=String(v);else if(k==='class')this.className=String(v);else if(k.startsWith('data-'))this.dataset[camel(k.slice(5))]=String(v);else this.atributos[k]=String(v);}
 getAttribute(k){
  if(k==='id')return this.id||null;if(k==='class')return this.className||null;
  if(k.startsWith('data-')){const v=this.dataset[camel(k.slice(5))];return v===undefined?null:String(v);}
  if(k==='name'&&this.name!==undefined)return String(this.name);
  return this.atributos[k]??null;
 }
 removeAttribute(k){if(k.startsWith('data-'))delete this.dataset[camel(k.slice(5))];else delete this.atributos[k];}
 addEventListener(){}
 removeEventListener(){}
 focus(){}
 todos(){const r=[],ir=n=>{for(const c of n.children){r.push(c);ir(c);}};ir(this);return r;}
 querySelectorAll(sel){return this.todos().filter(seletor(sel));}
 querySelector(sel){return this.querySelectorAll(sel)[0]??null;}
 closest(sel){const f=seletor(sel);let n=this;while(n&&!f(n))n=n.parentNode;return n||null;}
}
const raiz=new El('html'),cabeca=new El('head'),corpo=new El('body');raiz.append(cabeca,corpo);
globalThis.document={documentElement:raiz,head:cabeca,body:corpo,createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),
 createTextNode:t=>new Texto(t),getElementById:id=>raiz.querySelector('#'+id),querySelector:s=>raiz.querySelector(s),
 querySelectorAll:s=>raiz.querySelectorAll(s),addEventListener(){},removeEventListener(){}};
globalThis.Option=class extends El{constructor(texto='',valor=texto){super('option');this.textContent=texto;this.value=String(valor);}};
globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/aluno/html/minhas-aulas.html'},addEventListener(){}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
globalThis.fetch=async()=>{throw new Error('sem rede no teste');};

const {MARCA}=await import('../shared/js/marca.js');
const {apresentarAulas}=await import('../aluno/js/components/painelAluno.js');

// A tela de Minhas aulas com o mínimo que o painel usa: a lista das confirmadas e a das anteriores.
function telaDeMinhasAulas(){
 corpo.replaceChildren();
 const main=new El('main'),confirmadas=new El('section'),anteriores=new El('section'),listaConfirmadas=new El('div'),listaAnteriores=new El('div'),conta=new El('span');
 listaConfirmadas.id='lessons-list';listaAnteriores.id='past-lessons-list';conta.id='past-lessons-count';
 confirmadas.append(new El('h2'),listaConfirmadas);anteriores.append(new El('h2'),conta,listaAnteriores);main.append(confirmadas,anteriores);corpo.append(main);
}
const HORA=3600000,DIA=24*HORA,futuro=dias=>new Date(Date.now()+dias*DIA).toISOString();
const aula=(id,inicio,status,extra={})=>({id,inicio,fim:new Date(Date.parse(inicio)+50*60000).toISOString(),status,categoria:'A',unidade:'Santa Rita',instrutor:'',veiculo:'',...extra});
const cancelada=(id,origem,motivo)=>aula(id,'2026-11-20T10:00:00-03:00',2,{cancelamento:{origem,motivo,observacoes:'',dentroPrazo:true,credito:'devolvido',frequencia:'cancelada'}});
const dados={integrado:false,registros:[],
 aluno:{id:'aluno-1',reposicoes:[{id:'r1',aulaOrigemId:'origem',aulaReposicaoId:'rep'},{id:'r2',aulaOrigemId:'origem',aulaReposicaoId:null}]},
 aulas:[aula('origem','2026-12-01T08:00:00-03:00',6),aula('rep',futuro(3),1),aula('normal',futuro(4),1),
  cancelada('c-gerencia',{valor:3,descricao:'Gerência'},'Dia sem aula'),cancelada('c-sistema',{valor:5,descricao:'Sistema'},''),
  cancelada('c-recepcao','recepcao','Dia sem aula'),cancelada('c-aluno',{valor:1,descricao:'Aluno'},'Imprevisto pessoal')]};
const servico={capacidades:{cancelamento:true}};
const cartao=id=>document.querySelector('[data-aula-local='+id+']');
const detalhes=c=>c.querySelector('.local-lesson-history').querySelectorAll('p').map(p=>p.textContent);

test('Minhas aulas: a reposição tem o selo REP no título do cartão e o tipo em "Detalhes e histórico"; a outra aula, não',async()=>{
 telaDeMinhasAulas();
 await apresentarAulas(servico,dados);
 const rep=cartao('rep');assert.ok(rep,'cartão da reposição');
 assert.equal(rep.closest('#lessons-list')?.id,'lessons-list','a reposição futura fica nas confirmadas');
 assert.equal(rep.dataset.reposicao,'');
 const titulo=rep.querySelector('h3'),selo=titulo.querySelector('.tipo-aula');
 assert.ok(selo,'o selo fica no título do cartão, ao lado do horário');
 assert.deepEqual([selo.tagName,selo.textContent,selo.className,selo.dataset.tipoAula],['SPAN','REP','tipo-aula tipo-aula-atestado','6']);
 assert.equal(selo.title,'REP · Reposição de aula por atestado · repõe a aula de 01/12/2026 às 08:00');
 assert.match(titulo.textContent,/ REP$/);
 assert.equal(rep.querySelector('.local-lesson-status').textContent,'Confirmada','a situação fica sem o " · Reposição por atestado"');
 assert.ok(detalhes(rep).includes('Tipo da aula: Reposição de aula por atestado (REP).'),detalhes(rep).join(' | '));
 assert.doesNotMatch(rep.textContent+' '+selo.title,/Reposição por atestado|remunera|A\.T\./);
 // A aula sem vínculo de reposição continua como era: sem selo, sem o tipo nos detalhes e sem a marca da reposição.
 const normal=cartao('normal');
 assert.equal(normal.querySelector('.tipo-aula'),null);
 assert.equal(normal.dataset.reposicao,undefined);
 assert.ok(!detalhes(normal).some(t=>t.startsWith('Tipo da aula')),detalhes(normal).join(' | '));
 // A aula de origem (falta) também fica sem selo: o selo é da aula que repõe.
 assert.equal(cartao('origem').querySelector('.tipo-aula'),null);
});

test('Minhas aulas: a cancelada pela equipe ou pelo sistema sai em nome da agIA, sem setor; a do aluno, como antes',async()=>{
 telaDeMinhasAulas();
 await apresentarAulas(servico,dados);
 const linha=id=>cartao(id).querySelector('[data-cancelamento-info]');
 const agia='A '+MARCA+' registrou o cancelamento.';
 assert.equal(agia,'A agIA registrou o cancelamento.');
 assert.deepEqual(['c-gerencia','c-sistema','c-recepcao','c-aluno'].map(id=>linha(id).querySelector('strong').textContent),[agia,agia,agia,'Cancelamento feito pelo aluno']);
 assert.equal(linha('c-gerencia').querySelector('span').textContent,'Motivo: Dia sem aula');
 assert.equal(linha('c-aluno').querySelector('span').textContent,'Motivo: Imprevisto pessoal');
 for(const id of ['c-gerencia','c-sistema','c-recepcao'])assert.doesNotMatch(linha(id).textContent,/Recepção|Gerência|Diretoria|sistema|Cancelamento feito/i,id);
});
