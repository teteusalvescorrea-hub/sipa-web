// 07/12/2026 (plano item 7): guarda da visão "Pendências" das Liberações (Adriano 7.7): o componente (exportar com os
// geradores dos relatórios carregados no clique, filtros, contagem, chips, tabela paginada pela API e o ⋯ com "Abrir
// ficha"), a terceira visão em liberacoes() e o modulepreload nas 3 páginas. Mais a tela num DOM mínimo, com um serviço
// falso: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ler=c=>fs.readFileSync(new URL('../'+c,import.meta.url),'utf8');
const componente=ler('nivel-1-operador/js/components/pendenciasAlunos.js'),unidade=ler('nivel-1-operador/js/components/unidadeOperador.js'),css=ler('nivel-1-operador/css/unidade.css');
// O código sem os comentários (o comentário cita a capacidade 'relatorios' para dizer que ela não é pedida).
const codigo=componente.replace(/^\s*\/\/.*$/gm,'');
const trecho=(texto,de,ate)=>{const i=texto.indexOf(de),f=texto.indexOf(ate,i+de.length);assert.ok(i>=0&&f>i,'trecho não encontrado: '+de);return texto.slice(i,f);};

test('pendências: o Excel e o PDF vêm dos geradores dos relatórios, por import() dinâmico e sem a capacidade relatorios',()=>{
 assert.match(componente,/await import\('\.\.\/\.\.\/\.\.\/shared\/js\/excelRelatorios\.js'\)\)\.exportarExcelRelatorio\(r,m\)/);
 assert.match(componente,/await import\('\.\.\/\.\.\/\.\.\/shared\/js\/pdfRelatorios\.js'\)\)\.exportarPdfRelatorio\(r,m\)/);
 assert.doesNotMatch(componente,/from '[^']*(excelRelatorios|pdfRelatorios)\.js'/);
 assert.match(componente,/import \{relatorioPendenciasAlunos,metaPendenciasAlunos\} from '\.\.\/\.\.\/\.\.\/shared\/js\/pendenciasAlunos\.js'/);
 assert.match(componente,/relatorioPendenciasAlunos\(dto,/);assert.match(componente,/metaPendenciasAlunos\(nomeDaUnidade\(\),rotuloDoTipo\(\)\)/);
 // A exportação busca tudo: a consulta sem `pagina` (a da tela leva pagina e tamanho=10).
 assert.match(componente,/const dto=await servico\.pendenciasDosAlunos\(consulta\(\)\);/);
 assert.match(componente,/servico\.pendenciasDosAlunos\(\{\.\.\.consulta\(\),pagina:memoria\.pagina,tamanho:TAMANHO_PAGINA\}\)/);
 assert.match(componente,/export const TAMANHO_PAGINA=10;/);
 assert.doesNotMatch(codigo,/'relatorios'|exigirCapacidade|autorizar\(/);
});

test('pendências: os textos da tela (topo, filtros, contagem, Ações e lista vazia)',()=>{
 for(const t of ["'Exportar Excel'","'Exportar PDF'","'Limpar filtros'","'Abrir ficha'","'Nenhuma pendência.'","'Unidade'","'Pendência'","'Buscar aluno'"])assert.ok(componente.includes(t),t);
 assert.match(componente,/const COLUNAS=\['Aluno \/ CPF','Unidade','Pendência','Data','Bloqueio','Ações'\];/);
 assert.match(componente,/export const MENSAGEM_BUSCA_CURTA='Digite pelo menos 3 letras ou números para buscar\.';/);
 // Os 11 tipos, na ordem do enum da API.
 const tipos=/TIPOS_PENDENCIA=Object\.freeze\((\[.*?\]\])\)/.exec(componente)?.[1];assert.ok(tipos);
 assert.equal([...tipos.matchAll(/\['(\d+)','/g)].map(m=>m[1]).join(','),'1,2,3,4,5,6,7,8,9,10,11');
 // Sem parágrafo explicativo nem a grafia antiga.
 assert.doesNotMatch(componente,/AgIA/);assert.doesNotMatch(componente,/el\('p','[^']{40,}','op-help/);
});

test('liberações: a visão "Pendências" entre os pedidos e o histórico, só com o serviço, com a ficha da lista de alunos',()=>{
 assert.match(unidade,/import \{montarPendenciasAlunos\} from '\.\/pendenciasAlunos\.js';/);
 const lib=trecho(unidade,'function liberacoes(){','const estadoLib=');
 assert.match(lib,/const comPendencias=!!servico\.pendenciasDosAlunos;/);
 assert.match(lib,/botaoVisao\('pendencias','Pendências'\)/);
 assert.match(lib,/topo\.append\(bPedidos,\.\.\.\(bPendencias\?\[bPendencias\]:\[\]\),bHistorico\);/);
 // 07/12/2026 (revisão da onda 1): a ficha só abre para quem está na lista de alunos desta unidade (vínculo de cadastro).
 assert.match(lib,/montarPendenciasAlunos\(pendenciasHost,\{servico,unidades:unidadesPendencias\(\),abrirFicha:id=>abrirFicha\(id\),podeAbrirFicha:id=>dados\.alunos\.some\(a=>a\.id===id\),informar\}\)/);
 assert.match(lib,/host\.replaceChildren\(topo,cartao,pendenciasHost,historico\);/);
 assert.match(unidade,/const estadoLib=\{visao:'pedidos',periodo:'30',busca:''\};/);
 // A lista de alunos abre a ficha pelo mesmo abrirFicha(a.id).
 assert.match(unidade,/\['Visualizar',\(\)=>abrirFicha\(a\.id\),'olho'\]/);
});

test('pendências: o CSS op-pendencias-* no fim do unidade.css, com o cartão no celular',()=>{
 const i=css.indexOf('.op-unidade .op-pendencias-');assert.ok(i>0);
 assert.doesNotMatch(css.slice(i),/\n\.op-unidade \.op-(?!pendencias-)[\w-]+\s*\{/,'só classes op-pendencias-* depois do início do bloco');
 assert.match(css,/@media\(max-width:900px\)\{[\s\S]*\.op-pendencias-tabela thead\{position:absolute/);
 assert.match(css,/\.op-pendencias-tabela td::before\{content:attr\(data-label\)/);
});

test('modulepreload: as 3 páginas trazem o componente e o relatório puro',()=>{
 for(const [pagina,prefixo] of [['nivel-1-operador/html/operador-cfc.html','../'],['nivel-2-gerencia/html/gerencia.html','../../nivel-1-operador/'],['nivel-3-master/html/master.html','../../nivel-1-operador/']]){
  const html=ler(pagina);
  assert.ok(html.includes('<link rel="modulepreload" href="'+prefixo+'js/components/pendenciasAlunos.js">'),pagina);
  assert.ok(html.includes('<link rel="modulepreload" href="../../shared/js/pendenciasAlunos.js">'),pagina);
  // Os geradores continuam fora (carregam no clique).
  assert.doesNotMatch(html,/modulepreload" href="[^"]*(excelRelatorios|pdfRelatorios)\.js"/,pagina);
 }
});

// DOM mínimo: só o que a visão usa.
class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto='';this.className='';this.value='';this.hidden=false;this.disabled=false;this.style={};}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean);return {add:(...c)=>{n.className=[...new Set([...lista(),...c])].join(' ');},contains:c=>lista().includes(c),remove:(...c)=>{n.className=lista().filter(x=>!c.includes(x)).join(' ');},toggle:(c,f)=>{const tem=lista().includes(c),quer=f??!tem;if(quer&&!tem)n.className=[...lista(),c].join(' ');if(!quer&&tem)n.className=lista().filter(x=>x!==c).join(' ');return quer;}};}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 get childElementCount(){return this.children.length;}
 append(...n){this.children.push(...n.map(x=>typeof x==='string'?texto(x):x));}
 prepend(...n){this.children.unshift(...n);}
 replaceChildren(...n){this.children=[];this._texto='';this.append(...n);}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f){(this.ouvintes[t]??=[]).push(f);}
 click(){for(const f of this.ouvintes.click||[])f({preventDefault(){}});}
 remove(){}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children||[]){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 classe(c){return this.todos(n=>n.classList?.contains(c));}
 tag(t){return this.todos(n=>n.tagName===t.toUpperCase());}
 botao(texto){return this.todos(n=>n.tagName==='BUTTON'&&n.textContent===texto)[0];}
}
const texto=t=>({tagName:'#text',textContent:String(t),children:[]});
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-1-operador/html/operador-cfc.html'}};
globalThis.window.addEventListener??=()=>{};
globalThis.document={createElement:t=>new No(t),createElementNS:(_,t)=>new No(t),createTextNode:texto,querySelector:()=>null,querySelectorAll:()=>[],head:new No('head'),body:new No('body'),addEventListener:()=>{}};
const esperar=()=>new Promise(r=>setTimeout(r,0));

const {montarPendenciasAlunos,TIPOS_PENDENCIA,textoContagem,buscaValida}=await import('../nivel-1-operador/js/components/pendenciasAlunos.js');
const item=(alunoId,nome,tipo,descricao,bloqueio)=>({alunoId,nome,cpf:alunoId?'52998224725':'***.444.777-**',unidade:{id:'g-cobi',nome:'Cobilândia'},tipo:{descricao,valor:tipo},detalhe:descricao,data:'2026-11-30',bloqueio:{descricao:bloqueio,valor:bloqueio==='Já bloqueia'?1:4},situacaoLiberacao:null});
const contagens=TIPOS_PENDENCIA.map(([id,d])=>({tipo:{descricao:d,valor:Number(id)},quantidade:id==='7'?11:id==='2'?1:0}));

test('pendências na tela: pede a página 1 com 10, conta, mostra os chips, a ficha no ⋯ e o convite sem ação',async()=>{
 const chamadas=[],abertas=[],avisos=[];
 const servico={async pendenciasDosAlunos(f){chamadas.push(f);if(f.pagina===undefined)return {total:12,contagens,itens:[]};
  return {total:12,contagens,itens:f.tipo===2?[item(null,null,2,'Convite pendente','Só aviso')]:[item('al1','Ana',7,'LADV ausente ou vencida','Já bloqueia'),item(null,null,2,'Convite pendente','Só aviso')]};}};
 const raiz=new No('div');
 const sec=montarPendenciasAlunos(raiz,{servico,unidades:[['Cobilândia','Unidade Cobilândia']],abrirFicha:id=>abertas.push(id),informar:(t,e)=>avisos.push([t,e])});
 await esperar();
 assert.deepEqual(chamadas[0],{unidade:undefined,tipo:undefined,busca:undefined,pagina:1,tamanho:10});
 assert.equal(sec.classe('op-pendencias-contagem')[0].textContent,'12 pendências');
 assert.equal(textoContagem(1),'1 pendência');
 // Só os tipos com pendência viram chip.
 assert.deepEqual(sec.classe('op-pendencias-chip').map(c=>c.dataset.opPendenciaTipo),['2','7']);
 const linhas=sec.tag('tbody')[0].children;assert.equal(linhas.length,2);
 assert.deepEqual(linhas[0].children.map(td=>td.dataset.label),['Aluno / CPF','Unidade','Pendência','Data','Bloqueio','Ações']);
 assert.match(linhas[0].textContent,/Ana529\.982\.247-25CobilândiaLADV ausente ou vencida30\/11\/2026Já bloqueia/);
 // O ⋯ do aluno abre a ficha; o convite fica sem ação.
 const menu=linhas[0].classe('op-menu-acoes-item');assert.deepEqual(menu.map(b=>b.textContent),['Abrir ficha']);menu[0].click();assert.deepEqual(abertas,['al1']);
 assert.equal(linhas[1].classe('op-menu-acoes').length,0);assert.equal(linhas[1].classe('op-pendencias-sem-acao')[0].textContent,'—');
 // 12 pendências: 2 páginas.
 assert.deepEqual(sec.classe('op-local-pagination')[0].children.map(b=>b.textContent),['Anterior','1','2','Próxima']);
 // O chip aplica o tipo e volta para a página 1.
 sec.classe('op-pendencias-chip')[0].click();await esperar();
 assert.deepEqual(chamadas.at(-1),{unidade:undefined,tipo:2,busca:undefined,pagina:1,tamanho:10});
 assert.equal(sec.classe('op-pendencias-chip').find(c=>c.dataset.opPendenciaTipo==='2').getAttribute('aria-pressed'),'true');
 // O Excel busca a lista inteira (sem pagina), com os mesmos filtros.
 const excel=sec.botao('Exportar Excel');assert.equal(excel.disabled,false);
 globalThis.URL.createObjectURL=()=>'blob:teste';globalThis.URL.revokeObjectURL=()=>{};
 excel.click();for(let i=0;i<200&&!(chamadas.some(c=>c.pagina===undefined)&&!excel.disabled);i++)await new Promise(r=>setTimeout(r,10));
 assert.deepEqual(chamadas.find(c=>c.pagina===undefined),{unidade:undefined,tipo:2,busca:undefined});
 assert.deepEqual(avisos,[]);
});

test('pendências na tela: busca curta não consulta, lista vazia e "Limpar filtros"',async()=>{
 const chamadas=[];
 const servico={async pendenciasDosAlunos(f){chamadas.push(f);return {total:0,contagens:[],itens:[]};}};
 const raiz=new No('div'),sec=montarPendenciasAlunos(raiz,{servico,unidades:[],abrirFicha:()=>{}});
 await esperar();
 assert.equal(sec.tag('tbody')[0].textContent,'Nenhuma pendência.');
 assert.equal(sec.botao('Exportar Excel').disabled,true);assert.equal(sec.botao('Exportar PDF').disabled,true);
 assert.equal(buscaValida('an'),false);assert.equal(buscaValida(' Ana '),true);assert.equal(buscaValida('529.'),true);assert.equal(buscaValida(''),true);
 const busca=sec.todos(n=>n.dataset?.opPendenciasFiltro==='busca')[0];busca.value='an';
 const total=chamadas.length;busca.ouvintes.keydown[0]({key:'Enter',preventDefault(){}});await esperar();
 assert.equal(chamadas.length,total);assert.equal(sec.classe('op-pendencias-erro')[0].textContent,'Digite pelo menos 3 letras ou números para buscar.');
 busca.value='Ana';busca.ouvintes.keydown[0]({key:'Enter',preventDefault(){}});await esperar();
 assert.equal(chamadas.at(-1).busca,'Ana');
 sec.botao('Limpar filtros').click();await esperar();
 assert.deepEqual(chamadas.at(-1),{unidade:undefined,tipo:undefined,busca:undefined,pagina:1,tamanho:10});assert.equal(busca.value,'');
});

// 07/12/2026 (revisão da onda 1): o aluno de outra unidade (ou da pista) aparece, mas sem o link e sem o ⋯ da ficha.
test('pendências na tela: sem vínculo de cadastro na unidade, o nome sem link e sem "Abrir ficha"',async()=>{
 const abertas=[],servico={async pendenciasDosAlunos(){return {total:2,contagens,itens:[item('al1','Ana',7,'LADV ausente ou vencida','Já bloqueia'),item('al2','Bia',5,'Sem data do contrato','Só aviso')]};}};
 const raiz=new No('div'),sec=montarPendenciasAlunos(raiz,{servico,unidades:[],abrirFicha:id=>abertas.push(id),podeAbrirFicha:id=>id==='al1'});
 await esperar();
 const [ana,bia]=sec.tag('tbody')[0].children;
 assert.equal(ana.classe('op-menu-acoes-item').length,1);assert.equal(ana.todos(n=>n.dataset?.opPendenciaAluno==='al1').length,1);
 assert.equal(bia.classe('op-menu-acoes').length,0);assert.equal(bia.todos(n=>n.dataset?.opPendenciaAluno).length,0);
 assert.equal(bia.todos(n=>n.tagName==='STRONG'&&n.textContent==='Bia').length,1);
 const sem=bia.classe('op-pendencias-sem-acao')[0];assert.equal(sem.textContent,'—');assert.equal(sem.getAttribute('aria-label'),'Ficha em outra unidade');
 assert.deepEqual(abertas,[]);
});
