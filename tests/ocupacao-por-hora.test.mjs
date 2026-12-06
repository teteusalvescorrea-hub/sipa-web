// 06/12/2026 (pedido do João): a ocupação por hora nos Relatórios da Gerência e do Master. A conta vem pronta da API
// (GET relatorios/ocupacao-por-hora); aqui: o serviço (rota e parâmetros), a apresentação (faixas, taxa com vírgula,
// pico e estados), a tabela no formato dos relatórios para o PDF e o Excel e a tela (carregando, vazio, destaque e total)
// num DOM mínimo. fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-2-gerencia/html/gerencia.html'}};
globalThis.window.addEventListener??=()=>{};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};

// DOM mínimo: só o que a tela usa (criar, anexar, trocar filhos, atributos, classes, dataset e cliques).
class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto='';this.className='';this.value='';}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean);return {add:(...c)=>{n.className=[...new Set([...lista(),...c])].join(' ');},contains:c=>lista().includes(c),remove:(...c)=>{n.className=lista().filter(x=>!c.includes(x)).join(' ');}};}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 append(...n){this.children.push(...n);}
 replaceChildren(...n){this.children=[];this._texto='';this.append(...n);}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f){(this.ouvintes[t]??=[]).push(f);}
 get lastChild(){return this.children.at(-1);}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 classe(c){return this.todos(n=>n.classList.contains(c));}
 tag(t){return this.todos(n=>n.tagName===t.toUpperCase());}
}
const head=new No('head');
globalThis.document={createElement:t=>new No(t),querySelector:()=>null,querySelectorAll:()=>[],head,body:new No('body'),addEventListener:()=>{}};

const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:decodeURIComponent(String(url)),metodo:init.method||'GET'});
 const r=respostas.find(x=>x.quando(decodeURIComponent(String(url)),init.method||'GET'));
 if(!r)return new Response('',{status:404});
 return new Response(JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(trecho,corpo,status)=>({quando:(u,m)=>m==='GET'&&u.includes(trecho),corpo,status});
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const esperar=()=>new Promise(r=>setTimeout(r,0));

const O=await import('../shared/js/ocupacaoPorHora.js');
const {apresentarRelatorio}=await import('../shared/js/apresentacaoRelatorios.js');
const {linhasPlanilha,ESTILO}=await import('../shared/js/excelRelatorios.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {montarOcupacaoPorHora}=await import('../shared/components/ocupacaoPorHora.js');

const celula=(aulas,frota,capacidade,taxa,unidadeId=null)=>({unidadeId,aulas,frota,capacidade,taxa});
// Resposta da API: Centro e Norte; 07:00 com o Norte cheio (100%) e a Geral 2 ÷ 3; 08:00 a 60%; total.
const RESPOSTA={de:'2026-10-14',ate:'2026-10-14',categoria:2,unidadeId:null,
 unidades:[{id:'g-centro',nome:'Centro',diasDeFuncionamento:1},{id:'g-norte',nome:'Norte',diasDeFuncionamento:1}],
 horas:[{hora:7,rotulo:'07:00',unidades:[celula(1,2,1,50,'g-centro'),celula(1,1,1,100,'g-norte')],geral:celula(2,3,2,66.7)},
  {hora:8,rotulo:'08:00',unidades:[celula(3,5,2,60,'g-centro'),celula(0,0,0,null,'g-norte')],geral:celula(3,5,2,60)}],
 total:{hora:null,rotulo:'Total',unidades:[celula(4,7,3,57.1,'g-centro'),celula(1,1,1,100,'g-norte')],geral:celula(5,8,4,62.5)},
 aulasForaDaGrade:0,criterio:'Geral: soma das aulas ÷ soma das frotas.'};

test('faixas, taxa com vírgula, pico, estados e validação dos filtros',()=>{
 assert.equal(O.faixaOcupacao(85),'alta');assert.equal(O.faixaOcupacao(100),'alta');
 assert.equal(O.faixaOcupacao(84.9),'media');assert.equal(O.faixaOcupacao(60),'media');
 assert.equal(O.faixaOcupacao(59.9),'');assert.equal(O.faixaOcupacao(null),'');
 assert.equal(O.taxaTexto(66.7),'66,7%');assert.equal(O.taxaTexto(50),'50%');assert.equal(O.taxaTexto(null),'—');
 assert.equal(O.resumoCelula(celula(1,2,1,50)),'1 aula de 2 na frota');assert.equal(O.resumoCelula(celula(0,0,0,null)),'Sem frota nesta hora');
 assert.equal(O.picoOcupacao(RESPOSTA).rotulo,'07:00');assert.equal(O.picoOcupacao({horas:[{geral:{taxa:null}}]}),null);
 assert.equal(O.estadoOcupacao(RESPOSTA),'tabela');assert.equal(O.estadoOcupacao({...RESPOSTA,unidades:[]}),'sem-unidade');assert.equal(O.estadoOcupacao({...RESPOSTA,horas:[]}),'sem-dia');
 assert.deepEqual(O.periodoPadrao('2026-12-06'),{inicio:'2026-11-07',fim:'2026-12-06'});
 assert.equal(O.validarFiltros({inicio:'2026-12-06',fim:'2026-12-01'}),'A data final deve ser igual ou posterior à inicial.');
 assert.equal(O.validarFiltros({inicio:'',fim:'2026-12-01'}),'Informe o período.');assert.equal(O.validarFiltros({inicio:'2026-12-01',fim:'2026-12-01'}),'');
});

test('a tabela no formato dos relatórios: horas, taxa por unidade, Geral, aulas, frota, capacidade e Total',()=>{
 const r=O.relatorioOcupacaoPorHora(RESPOSTA,{inicio:'2026-10-14',fim:'2026-10-14',categoria:'B'});
 assert.deepEqual(r.colunas,['Hora','Centro (%)','Norte (%)','Geral (%)','Aulas','Frota','Capacidade com instrutor']);
 assert.deepEqual(r.linhas[0],['07:00',50,100,66.7,2,3,2]);
 assert.deepEqual(r.linhas.at(-1),['Total',57.1,100,62.5,5,8,4]);
 assert.deepEqual(r.totais,{ocupacao:62.5,aulasQueOcupam:5,frotaOperacional:8,capacidadeInstrutor:4});
 assert.equal(r.filtros.inicio,'2026-10-14');
 // Na tela e no PDF: vírgula e "%"; sem frota, "—". No Excel: número com estilo de percentual.
 const v=apresentarRelatorio(r);
 assert.deepEqual(v.linhas[0].slice(0,4),['07:00','50%','100%','66,7%']);assert.equal(v.linhas[1][2],'—');
 const {linhas}=linhasPlanilha(r,{titulo:'Ocupação por hora',observacao:'Critério da API.'},new Date('2026-12-06T12:00:00Z'));
 const primeira=linhas.find(l=>l[0]?.t==='07:00');
 assert.deepEqual(primeira.slice(1,4).map(c=>[c.n,c.estilo]),[[50,ESTILO.percentual],[100,ESTILO.percentual],[66.7,ESTILO.percentual]]);
 assert.deepEqual(primeira.slice(4).map(c=>[c.n,c.estilo]),[[2,ESTILO.numero],[3,ESTILO.numero],[2,ESTILO.numero]]);
 assert.equal(linhas.find(l=>l[0]?.t==='08:00')[2].t,'—');
 assert.ok(linhas.some(l=>l[0]?.t==='Observação: Critério da API.'));
 assert.ok(linhas.some(l=>l[0]?.t==='Capacidade com instrutor'));
 // Sem hora (nenhum dia de funcionamento): sem linhas, nem o Total.
 assert.deepEqual(O.relatorioOcupacaoPorHora({...RESPOSTA,horas:[]},{}).linhas,[]);
});

test('serviço: rota de leitura com período, categoria (B por padrão) e unidade; rota ausente dá null',async()=>{
 const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
 const s=criarServicoAdministrativoIntegrado(gerente,mapaUnidades([{id:'g-cobi',nome:'Cobilândia'}]));
 respostas=[rota('/api/relatorios/ocupacao-por-hora',RESPOSTA)];chamadas.length=0;
 assert.deepEqual(await s.ocupacaoPorHora({inicio:'2026-10-01',fim:'2026-10-31',unidade:'Cobilândia'}),RESPOSTA);
 const url=chamadas.at(-1).url;
 assert.match(url,/\/api\/relatorios\/ocupacao-por-hora\?/);
 for(const p of ['de=2026-10-01','ate=2026-10-31','categoria=2','unidadeId=g-cobi'])assert.ok(url.includes(p),p);
 await s.ocupacaoPorHora({inicio:'2026-10-01',fim:'2026-10-31',categoria:'A'});
 assert.ok(chamadas.at(-1).url.includes('categoria=1'));assert.ok(!chamadas.at(-1).url.includes('unidadeId'));
 respostas=[];
 assert.equal(await s.ocupacaoPorHora({inicio:'2026-10-01',fim:'2026-10-31'}),null);
 // Sem a permissão de relatórios, nem chama a API.
 const recepcao=criarServicoAdministrativoIntegrado({...gerente,perfil:'operador',nivel:1,permissoes:permissoesDoPerfil('operador').filter(p=>p!=='relatorios')},mapaUnidades([{id:'g-cobi',nome:'Cobilândia'}]));
 chamadas.length=0;
 await assert.rejects(()=>recepcao.ocupacaoPorHora({inicio:'2026-10-01',fim:'2026-10-31'}));
 assert.equal(chamadas.length,0);
});

test('tela: carregando, tabela com destaque por faixa, total e exportação liberada; vazio e servidor sem a rota',async()=>{
 let liberar;const pedidos=[];
 const servico={ocupacaoPorHora:f=>{pedidos.push(f);return new Promise(r=>{liberar=r;});}};
 const host=new No('div');
 montarOcupacaoPorHora(host,{servico,unidades:[['Cobilândia','Cobilândia']],master:false});
 const tela=host.children[0];
 assert.equal(tela.dataset.ocpEstado,'carregando');
 assert.match(tela.textContent,/Carregando a ocupação…/);
 assert.equal(pedidos[0].categoria,'B');assert.equal(pedidos[0].unidade,'');
 assert.equal(head.children.length,1);
 const [pdf,excel]=tela.todos(n=>n.dataset.ocpPdf===''||n.dataset.ocpExcel==='');
 assert.equal(pdf.disabled,true);assert.equal(excel.disabled,true);

 liberar(RESPOSTA);await esperar();
 assert.equal(tela.dataset.ocpEstado,'tabela');
 const tabela=tela.tag('table')[0];
 assert.deepEqual(tabela.tag('thead')[0].tag('th').map(t=>t.children.length?t._texto:t.textContent),['Hora','Centro','Norte','Geral','Capacidade com instrutor']);
 const linhas=tabela.tag('tbody')[0].tag('tr');
 assert.equal(linhas.length,2);
 // 07:00: Norte cheio (forte), Centro a 50% (sem destaque), Geral 66,7% (leve).
 const [, centro,norte,geral,capacidade]=linhas[0].children;
 assert.equal(norte.classList.contains('ocp-alta'),true);assert.equal(centro.className,'ocp-celula');
 assert.equal(geral.classList.contains('ocp-media'),true);assert.equal(geral.classList.contains('ocp-geral'),true);
 assert.match(geral.textContent,/66,7%2 de 3/);assert.equal(capacidade.textContent,'2');
 assert.match(norte.title,/Norte · 07:00: 1 aula de 1 na frota · capacidade com instrutor 1/);
 // Sem frota: "—".
 assert.match(linhas[1].children[2].textContent,/—sem frota/);
 // O total no rodapé e os indicadores.
 assert.equal(tabela.tag('tfoot')[0].children[0].children[0].textContent,'Total');
 assert.match(tela.textContent,/Ocupação geral62,5%/);assert.match(tela.textContent,/Hora de pico07:00 · 66,7%/);
 assert.equal(pdf.disabled,false);assert.equal(excel.disabled,false);

 // Nenhum dia de funcionamento: a mensagem, sem tabela nem exportação.
 const form=tela.tag('form')[0];
 form.onsubmit({preventDefault(){}});liberar({...RESPOSTA,horas:[]});await esperar();
 assert.equal(tela.dataset.ocpEstado,'sem-dia');assert.equal(tela.tag('table').length,0);
 assert.match(tela.textContent,/Nenhum dia de funcionamento no período/);assert.equal(pdf.disabled,true);
 // Servidor sem a rota.
 form.onsubmit({preventDefault(){}});liberar(null);await esperar();
 assert.equal(tela.dataset.ocpEstado,'indisponivel');
});

test('ligação: só nos Relatórios do painel da Gerência e do Master, com a permissão; tema claro e escuro',()=>{
 const painel=ler('shared/components/painelAdministrativo.js'),css=ler('shared/css/ocupacao-hora.css');
 assert.match(painel,/id==='relatorios'&&servico\.ocupacaoPorHora&&op\.permissoes\.includes\('relatorios'\)\)anexarNaSecao\('relatorios','ocupacao-hora'/);
 assert.match(painel,/import\('\.\/ocupacaoPorHora\.js'\)/);
 assert.match(css,/html\[data-theme=dark\] \.ocp\{/);
 assert.match(css,/\.ocp-tabela td\.ocp-alta\{/);
});
