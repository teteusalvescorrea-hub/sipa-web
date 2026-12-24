// 07/12/2026 (rodada da agIA, onda 3b, área G, revisão): Minhas aulas montada de verdade (apresentarAulas, com um DOM
// mínimo), para conferir no cartão o que o painel-aluno-agia.test.mjs confere pela função e pelo código.
// G1: a reposição com o selo A.T. no título do cartão e "Tipo da aula: Reposição de aula por atestado (A.T.)." em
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
 click(){this.onclick?.();}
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

// 14/12/2026 (prévia de Minhas aulas): o selo saiu do título e foi para o topo do cartão, ao lado da situação.
test('Minhas aulas: a reposição tem o selo A.T. ao lado da situação e o tipo em "Detalhes e histórico"; a outra aula, não',async()=>{
 telaDeMinhasAulas();
 await apresentarAulas(servico,dados);
 const rep=cartao('rep');assert.ok(rep,'cartão da reposição');
 assert.equal(rep.closest('#lessons-list')?.id,'lessons-list','a reposição futura fica nas confirmadas');
 assert.equal(rep.dataset.reposicao,'');
 const titulo=rep.querySelector('h3'),selos=rep.querySelector('.aula-selos'),selo=selos?.querySelector('.tipo-aula');
 assert.ok(selo,'o selo fica no topo do cartão, ao lado da situação');
 assert.equal(titulo.querySelector('.tipo-aula'),null,'o título fica só com o horário');
 assert.deepEqual(selos.children.map(n=>n.className),['tipo-aula tipo-aula-atestado','local-lesson-status']);
 assert.deepEqual([selo.tagName,selo.textContent,selo.className,selo.dataset.tipoAula],['SPAN','A.T.','tipo-aula tipo-aula-atestado','6']);
 assert.equal(selo.title,'A.T. · Reposição de aula por atestado · repõe a aula de 01/12/2026 às 08:00');
 assert.doesNotMatch(titulo.textContent,/A\.T\./);
 assert.equal(rep.querySelector('.local-lesson-status').textContent,'Confirmada','a situação fica sem o " · Reposição por atestado"');
 assert.ok(detalhes(rep).includes('Tipo da aula: Reposição de aula por atestado (A.T.).'),detalhes(rep).join(' | '));
 assert.doesNotMatch(rep.textContent+' '+selo.title,/Reposição por atestado|remunera|\bREP\b/);
 // A aula sem vínculo de reposição continua como era: sem selo, sem o tipo nos detalhes e sem a marca da reposição.
 const normal=cartao('normal');
 assert.equal(normal.querySelector('.tipo-aula'),null);
 assert.equal(normal.dataset.reposicao,undefined);
 assert.ok(!detalhes(normal).some(t=>t.startsWith('Tipo da aula')),detalhes(normal).join(' | '));
 // A aula de origem (falta) também fica sem selo: o selo é da aula que repõe.
 assert.equal(cartao('origem').querySelector('.tipo-aula'),null);
});

test('Minhas aulas: a cancelada pela equipe ou pelo sistema sai em nome da agIA, sem setor; a do aluno, "por você"',async()=>{
 telaDeMinhasAulas();
 await apresentarAulas(servico,dados);
 const linha=id=>cartao(id).querySelector('[data-cancelamento-info]');
 const agia='A '+MARCA+' registrou o cancelamento.';
 assert.equal(agia,'A agIA registrou o cancelamento.');
 assert.deepEqual(['c-gerencia','c-sistema','c-recepcao','c-aluno'].map(id=>linha(id).querySelector('strong').textContent),[agia,agia,agia,'Cancelamento feito por você']);
 assert.equal(linha('c-gerencia').querySelector('span').textContent,'Motivo: Dia sem aula');
 assert.equal(linha('c-aluno').querySelector('span').textContent,'Motivo: Imprevisto pessoal');
 for(const id of ['c-gerencia','c-sistema','c-recepcao'])assert.doesNotMatch(linha(id).textContent,/Recepção|Gerência|Diretoria|sistema|Cancelamento feito/i,id);
});

// 14/12/2026 (rodada da agIA, seção 8, prévia previa-minhas-aulas aprovada pelo João): a entrada nova de Minhas aulas,
// montada de verdade. A próxima aula em destaque (com as ações), os próximos compromissos, a faixa da agIA, a lista das
// próximas recolhida, o filtro por tipo com a legenda, os meses no histórico, a reserva expirada e "Ver aulas anteriores".
function telaComDestaque(){
 telaDeMinhasAulas();
 const main=document.querySelector('main'),destaque=new El('section'),conta=new El('span');
 destaque.id='proxima-aula';destaque.hidden=true;conta.id='lessons-count';
 main.childNodes[0].append(conta);
 main.childNodes[0].before(destaque);
}
const passado=dias=>new Date(Date.now()-dias*DIA).toISOString();
const dadosEntrada=()=>({integrado:true,registros:[{id:'i1',nome:'Instrutor Exemplo'},{id:'v1',nome:'Carro Exemplo'}],aluno:{id:'aluno-1',reposicoes:[]},
 aulas:[aula('p1',futuro(2),1,{tipoAula:1,categoria:'B',instrutor:'i1',veiculo:'v1'}),aula('p2',futuro(3),3,{tipoAula:2}),aula('p3',futuro(5),1,{tipoAula:4,categoria:'B'}),aula('p4',futuro(6),1,{tipoAula:5,categoria:'B'}),
  aula('r1',passado(10),5,{tipoAula:1,categoria:'B'}),aula('x1',passado(12),3,{tipoAula:2}),
  aula('c1',passado(40),2,{tipoAula:1,categoria:'B',cancelamento:{origem:{valor:1,descricao:'Aluno'},motivo:'Imprevisto pessoal',observacoes:'',dentroPrazo:true,credito:'devolvido',frequencia:'cancelada'}})]});
const servicoEntrada=(extra={})=>({capacidades:{cancelamento:true},reagendarAula:async()=>{},consultarHistorico:async()=>[],
 consultarAntecipacao:async()=>({bloqueio:null,disponibilidade:{dias:[1],horarios:['08:00'],desde:'2026-12-01T10:00:00',ativa:true},oportunidades:[{},{}]}),...extra});
// O DOM mínimo não casa seletor com descendente: dentro(id, seletor).
const dentro=(id,sel)=>document.getElementById(id).querySelectorAll(sel);
const visiveis=(id,sel)=>dentro(id,sel).filter(n=>!n.hidden&&!n.closest('[hidden]'));

test('Minhas aulas (entrada): a próxima aula em destaque, com as ações, os próximos compromissos e a faixa da agIA',async()=>{
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),dadosEntrada());
 const d=document.getElementById('proxima-aula');
 assert.equal(d.hidden,false);assert.equal(d.dataset.aulaDestaque,'p1');
 assert.equal(d.querySelector('.proxima-aula-rotulo').textContent,'Próxima aula');
 assert.equal(d.querySelector('.proxima-aula-relativo').textContent,'Em 2 dias');
 assert.deepEqual(d.querySelector('.proxima-aula-selos').children.map(n=>n.textContent),['Pacote inicial','Confirmada']);
 assert.deepEqual(d.querySelector('.proxima-aula-campos').querySelectorAll('dt').map(n=>n.textContent),['Categoria','Instrutor','Veículo']);
 assert.deepEqual(d.querySelector('.proxima-aula-campos').querySelectorAll('dd').map(n=>n.textContent),['B — Carro','Instrutor Exemplo','Carro Exemplo']);
 const acoes=d.querySelector('.confirmed-lesson-actions');
 assert.ok(acoes.querySelector('.local-lesson-history'),'Detalhes e histórico');
 assert.deepEqual(acoes.querySelectorAll('button').map(b=>b.textContent),['Reagendar aula','Cancelar aula']);
 assert.ok(d.querySelector('#lesson-attendance'),'"Antes da sua aula" no cartão');
 // Próximos compromissos: as 3 seguintes, cada uma abre a aula na lista; o total separa as que aguardam aceite.
 assert.deepEqual(d.querySelectorAll('[data-ir-aula]').map(b=>b.dataset.irAula),['p2','p3','p4']);
 assert.equal(d.querySelector('.seguintes-total').textContent,'3 confirmadas · 1 aguardando aceite');
 assert.equal(d.querySelector('.seguintes-todas').textContent,'Ver todas (4)');
 assert.equal(d.querySelector('[data-ir-aula=p2]').querySelector('.seguinte-situacao').textContent,'Aguardando aceite');
 // A faixa da agIA chega depois da consulta da antecipação.
 await new Promise(r=>setImmediate(r));
 const faixa=d.querySelector('.proxima-aula-agia');assert.ok(faixa);
 assert.equal(faixa.dataset.busca,'com');
 assert.match(faixa.textContent,/^A agIA encontrou 2 oportunidades para antecipar suas aulas\. Nada muda sem a sua confirmação\.Ver oportunidades$/);
 assert.equal(faixa.querySelector('a').href,'antecipacao.html');
 assert.doesNotMatch(d.textContent,/Recepção|Gerência|Diretoria/);
});

test('Minhas aulas (entrada): abas com contagem, a lista das próximas recolhida e o filtro por tipo com a legenda',async()=>{
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),dadosEntrada());
 assert.deepEqual(dentro('local-lesson-tabs','button').map(b=>b.textContent),['Próximas aulas (4)','Aulas realizadas e faltas (1)','Aulas canceladas (2)','Atestados médicos']);
 // Entrada: a lista recolhida (os cartões ficam no DOM, escondidos), sem filtros.
 const recolhida=document.querySelector('.aulas-recolhida');
 assert.equal(recolhida.hidden,false);assert.equal(cartao('p1').hidden,true);
 assert.equal(document.getElementById('aulas-filtros').hidden,true);
 assert.equal(document.getElementById('lessons-count').textContent,'4 aulas');
 // "Ver lista completa": todas as próximas, com o tipo em cada cartão e os filtros.
 recolhida.querySelector('button').onclick();
 assert.equal(recolhida.hidden,true);
 assert.deepEqual(['p1','p2','p3','p4'].map(id=>cartao(id).hidden),[false,false,false,false]);
 assert.deepEqual(['p1','p2','p3','p4'].map(id=>cartao(id).querySelector('.tipo-aula').textContent),['Pacote inicial','Aula extra','Cortesia','Habilitados']);
 const filtros=document.getElementById('aulas-filtros');assert.equal(filtros.hidden,false);
 assert.deepEqual(filtros.querySelectorAll('[data-tipo-filtro]').map(b=>b.dataset.tipoFiltro),['todos','1','2','4','5']);
 assert.deepEqual(filtros.querySelectorAll('[data-tipo-filtro]').map(b=>b.getAttribute('aria-label')),['Todos: 4 aulas','Pacote inicial: 1 aula','Aula extra: 1 aula','Cortesia: 1 aula','Habilitados: 1 aula']);
 assert.deepEqual(filtros.querySelectorAll('[data-categoria-filtro]').map(b=>b.dataset.categoriaFiltro),['todas','A','B']);
 // A legenda: os 6 tipos, a reposição de atestado com o nome por extenso e sem a remuneração do instrutor.
 const legenda=filtros.querySelector('.aulas-tipos-ajuda');
 assert.equal(legenda.querySelector('summary').textContent,'Tipos de aula');
 assert.equal(legenda.querySelectorAll('dt').length,6);
 assert.equal(legenda.querySelectorAll('dd').at(-1).textContent,'Reposição de aula por atestado. Reposição autorizada por um atestado aprovado.');
 assert.doesNotMatch(legenda.textContent,/remunera/i);
 // Filtrar por tipo: só a aula extra; a contagem diz "1 de 4 aulas".
 filtros.querySelector('[data-tipo-filtro="2"]').onclick();
 assert.deepEqual(['p1','p2','p3','p4'].map(id=>cartao(id).hidden),[true,false,true,true]);
 assert.equal(document.getElementById('lessons-count').textContent,'1 de 4 aulas');
 assert.equal(document.getElementById('aulas-filtros').querySelector('[data-tipo-filtro="2"]').getAttribute('aria-pressed'),'true');
 // "Recolher lista" volta à entrada e limpa os filtros.
 document.querySelector('.aulas-recolher').querySelector('button').onclick();
 assert.equal(document.querySelector('.aulas-recolhida').hidden,false);
 assert.equal(document.getElementById('student-lesson-filters').querySelector('[name=tipo]').value,'');
});

test('Minhas aulas (histórico): por mês, a reserva que passou sem aceite é "Expirada sem aceite" e "Ver aulas anteriores"',async()=>{
 telaComDestaque();
 let pedidos=0;const dados={...dadosEntrada(),historicoDesde:'2026-09-14'};
 const servico=servicoEntrada({carregarAulasAnteriores:async()=>{pedidos++;return pedidos===1?{...dados,historicoDesde:'2026-06-01',historicoEstendido:true}:{...dados,historicoDesde:'2026-04-10',historicoEstendido:true,historicoCompleto:true};}});
 await apresentarAulas(servico,dados);
 assert.equal(cartao('x1').querySelector('.local-lesson-status').textContent,'Expirada sem aceite');
 assert.equal(cartao('p2').querySelector('.local-lesson-status').textContent,'Reservada · aguardando aceite','a que ainda vai acontecer continua aguardando aceite');
 const meses=dentro('past-lessons-list','.aulas-mes');
 assert.ok(meses.length>=1);assert.match(meses[0].textContent,/^(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro) de \d{4}$/);
 assert.ok(dentro('past-lessons-list','[data-aula-local]').every(c=>/^\d{4}-\d{2}$/.test(c.dataset.mes)),'cada cartão sabe o mês');
 // Aba "Aulas canceladas": a cancelada e a expirada, com os meses delas.
 document.querySelector('[data-vista=canceladas]').onclick();
 assert.deepEqual(visiveis('past-lessons-list','[data-aula-local]').map(c=>c.dataset.aulaLocal),['x1','c1']);
 const mesesVisiveis=new Set(visiveis('past-lessons-list','.aulas-mes').map(m=>m.dataset.mes));
 assert.deepEqual([...mesesVisiveis].sort(),[...new Set([cartao('x1').dataset.mes,cartao('c1').dataset.mes])].sort());
 assert.equal(cartao('c1').querySelector('[data-cancelamento-info]').querySelector('strong').textContent,'Cancelamento feito por você');
 const rodape=document.querySelector('.aulas-anteriores');assert.ok(rodape);
 assert.equal(rodape.querySelector('span').textContent,'Mostrando os últimos 90 dias.');
 await rodape.querySelector('button').onclick();
 assert.equal(pedidos,1);
 assert.equal(document.querySelector('.aulas-anteriores').querySelector('span').textContent,'Mostrando desde 01/06/2026.');
 // Sem mais histórico (antes da primeira contratação): só o "Mostrando desde", sem o botão.
 await document.querySelector('.aulas-anteriores').querySelector('button').onclick();
 assert.equal(pedidos,2);
 assert.equal(document.querySelector('.aulas-anteriores').querySelector('span').textContent,'Mostrando desde 10/04/2026.');
 assert.equal(document.querySelector('.aulas-anteriores').querySelector('button'),null);
 // Sem o serviço (laboratório), nada de "Ver aulas anteriores".
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),dadosEntrada());
 assert.equal(document.querySelector('.aulas-anteriores'),null);
});

test('Minhas aulas (entrada): sem aulas, o cartão vazio leva para Agendar aula; sem a busca, sem a faixa',async()=>{
 telaComDestaque();
 await apresentarAulas({capacidades:{cancelamento:true}},{integrado:false,registros:[],aluno:{id:'aluno-1'},aulas:[]});
 const d=document.getElementById('proxima-aula');
 assert.equal(d.querySelector('.proxima-aula-quando').textContent,'Nenhuma aula agendada');
 assert.equal(d.querySelector('a.new-lesson-button').href,'agendamento.html');
 assert.equal(d.querySelector('.proxima-aula-agia'),null);
 assert.equal(document.querySelector('.aulas-recolhida').hidden,true,'sem aulas, a lista não fica recolhida');
 assert.equal(dentro('lessons-list','.sipa-local-empty')[0].textContent,'Você ainda não possui aulas futuras agendadas.');
});

// 14/12/2026 (revisão da seção 8): o período da aba Canceladas só com a API (que lê por janelas); no laboratório, todas
// as aulas vêm e o texto não fala em 90 dias.
test('Minhas aulas: "Aulas canceladas" vazia fala do período só com a API',async()=>{
 const base=()=>({integrado:false,registros:[],aluno:{id:'aluno-1',reposicoes:[]},aulas:[aula('p1',futuro(2),1)]});
 const vazio=()=>dentro('past-lessons-list','.local-view-empty')[0]?.textContent;
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),base());
 document.querySelector('[data-vista=canceladas]').onclick();
 assert.equal(vazio(),'Nenhuma aula cancelada.');
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),{...base(),historicoDesde:'2026-09-14'});
 document.querySelector('[data-vista=canceladas]').onclick();
 assert.equal(vazio(),'Nenhuma aula cancelada nos últimos 90 dias.');
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),{...base(),historicoDesde:'2026-06-14',historicoEstendido:true});
 document.querySelector('[data-vista=canceladas]').onclick();
 assert.equal(vazio(),'Nenhuma aula cancelada desde 14/06/2026.');
});

// 14/12/2026 (revisão da seção 8, premissa 8 da prévia): "Reposições geradas" no cartão do atestado aprovado. A já
// agendada abre a aula na lista ("Ver aula"); a que falta agendar leva à agenda. A reposição de outro atestado não entra.
test('Minhas aulas: o atestado aprovado mostra as reposições geradas, com "Ver aula" e "Agendar aula"',async()=>{
 const solicitacao={id:'s1',alunoId:'aluno-1',status:'aprovado',categoria:'B',criadaEm:'2026-11-20T10:00:00-03:00',
  aulasDoAfastamento:[{id:'o2',inicio:'2026-11-21T10:00:00-03:00',fim:'2026-11-21T10:50:00-03:00',categoria:'B'}]};
 const dados={integrado:false,registros:[],
  aluno:{id:'aluno-1',reposicoes:[{id:'rp1',categoria:'B',aulaOrigemId:'o1',aulaReposicaoId:'rep1'},{id:'rp2',categoria:'Carro',aulaOrigemId:'o2',aulaReposicaoId:null},{id:'rp3',categoria:'B',aulaOrigemId:'outra',aulaReposicaoId:null}]},
  aulas:[aula('o1','2026-11-20T10:00:00-03:00',2,{categoria:'B',alunoId:'aluno-1',solicitacaoMedica:solicitacao}),aula('rep1',futuro(3),1,{categoria:'B'}),aula('p1',futuro(2),1,{categoria:'B'})]};
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),dados);
 const card=document.querySelector('[data-medical-request-card=s1]');assert.ok(card,'cartão do atestado');
 const bloco=card.querySelector('.medical-request-reposicoes');assert.ok(bloco,'bloco das reposições');
 assert.equal(bloco.querySelector('.medical-request-reposicoes-titulo').textContent,'Reposições geradas (2)');
 const itens=bloco.querySelectorAll('li');
 assert.deepEqual(itens.map(li=>li.dataset.reposicao),['rp1','rp2']);
 assert.deepEqual(itens.map(li=>li.querySelector('.tipo-aula').textContent),['A.T.','A.T.']);
 assert.deepEqual(itens.map(li=>li.querySelector('.medical-request-reposicao-situacao').textContent),['Confirmada','A agendar']);
 assert.equal(itens[1].querySelector('a').href,'agendamento.html');
 assert.equal(bloco.querySelector('.medical-request-reposicoes-dica').textContent,'A próxima aula de carro que você agendar será a reposição.');
 // "Ver aula": a aba Próximas aulas, com a lista aberta e a aula visível.
 document.querySelector('[data-vista=atestados]').onclick();
 itens[0].querySelector('button').onclick();
 assert.equal(document.querySelector('[data-vista=confirmadas]').getAttribute('aria-pressed'),'true');
 assert.equal(cartao('rep1').hidden,false);
 assert.doesNotMatch(card.textContent,/Recepção|Gerência|Diretoria|equipe da autoescola/);
 // Sem reposição ligada ao atestado, o bloco não aparece.
 telaComDestaque();
 await apresentarAulas(servicoEntrada(),{...dados,aluno:{id:'aluno-1',reposicoes:[]}});
 assert.equal(document.querySelector('[data-medical-request-card=s1]').querySelector('.medical-request-reposicoes'),null);
});
