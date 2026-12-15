// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados para fazer os indicadores"): na
// tela "Para resolver" da Recepção (nivel-1-operador/js/components/paraResolver.js), um botão de baixar por indicador do
// contrato (os 4 cartões de "Minha conversão" e as 8 listas), cada um com a chave dele no grupo 'recepcao' e sem filtro
// (GET indicadores/recepcao/exportar?chave=...). O botão não abre o cartão nem a lista; o erro vira aviso; sem a
// exportação no serviço, sem botão; a lista sem permissão (null) não tem botão.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,instalarFetch,rota,buscar,todos,esperar,No} from './indicadores-dom.mjs';

instalarDom();
globalThis.document.createElementNS=(_,tag)=>new No(tag);
const rede=instalarFetch();
const {montarParaResolver,LISTAS_RECEPCAO}=await import('../nivel-1-operador/js/components/paraResolver.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const L=await import('../dev/indicadoresLocal.js');
const C=await import('../shared/components/indicadores/index.js');

const AGORA='2026-10-19T12:00:00';
const recepcao={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
const UNIDADES=mapaUnidades([{id:'g-cobi',nome:'Cobilândia'}]);
// As 12 chaves do grupo recepcao no contrato, com o rótulo do aria-label.
const CARTOES=[['minhaConversao','Minha conversão · 30 dias'],['pedidosAtendidos','Pedidos atendidos'],['aulasVendidas','Aulas vendidas'],['tempoRetorno','Tempo de retorno']];
const LISTAS=LISTAS_RECEPCAO.map(l=>[l.chave,l.titulo]);
const CHAVES_CONTRATO=['minhaConversao','pedidosAtendidos','aulasVendidas','tempoRetorno','aulasEmRisco','aguardandoDecisao','alunosParados','contratosVencendo','conversasAguardando','aulasSit','filaProvaPratica','examesVencendo'];

const it=(id,tipo,titulo,em,extra={})=>({id,tipo,titulo,detalhe:'',em,vencido:false,quantidade:null,dica:'',...extra});
const lista=itens=>({total:itens.length,maisAntigoEm:itens[0]?.em??null,itens});
const MINHA={conversao:{valor:50,anterior:40,variacao:10,formato:'percentual',sentido:'maior',meta:null,status:null,dica:'6 de 12 pedidos.'},atendidos:12,convertidos:6,aulasVendidas:72,medianaHorasUteisRetorno:2};
const dados=()=>({minhaConversao:MINHA,
 aulasEmRisco:lista([it('g1','aula','Maria da Silva','2026-10-21T09:00:00')]),
 aguardandoDecisao:lista([it('a1','cadastro','Ana Lima','2026-10-17T09:00:00')]),
 alunosParados:lista([{id:'m2',alunoId:'m2',titulo:'Bruno',detalhe:'',em:'2026-09-08T09:00:00',etapa:'Aulas práticas',contratoVenceEm:null,saldo:6}]),
 contratosVencendo:lista([it('c1','contrato','Lara','2026-11-08T00:00:00',{alunoId:'al1'})]),
 conversasAguardando:lista([it('cv1','conversa','Pedro','2026-10-19T11:35:00',{alunoId:'al2'})]),
 aulasSit:lista([it(null,'sit','17/10','2026-10-17T00:00:00',{quantidade:2})]),
 filaProvaPratica:lista([it('t1','provaSolicitada','Davi','2026-10-17T12:00:00',{alunoId:'al3'})]),
 examesVencendo:lista([it('e1','exame','Sofia','2026-10-17T00:00:00',{alunoId:'al4'})])});

// Clique e tecla que sobem pelos pais (o DOM dos testes não propaga), respeitando o stopPropagation.
function subir(no,tipo,extra={}){const e={type:tipo,target:no,parado:false,stopPropagation(){this.parado=true;},preventDefault(){},...extra};for(let n=no;n&&!e.parado;n=n.parentNode)n['on'+tipo]?.(e);return e;}
// Menu completo e as idas gravadas (o cartão e a lista clicáveis).
function contexto(servico){
 const raiz=new No('div'),idas=[];
 for(const id of ['alunos','agenda','mensagens','sit','provas','verificacoes','antecipacao','liberacoes']){const a=new No('a');a.dataset.opNav=id;raiz.append(a);}
 return {idas,ctx:{servico,raiz,agora:AGORA,identidade:recepcao,abrir:(...a)=>idas.push(['abrir',...a]),abrirFicha:(...a)=>idas.push(['ficha',...a]),
  abrirAula:id=>{idas.push(['aula',id]);return true;},iniciarConversa:(...a)=>idas.push(['conversa',...a]),abrirAlunos:f=>idas.push(['alunos',f])}};
}

test('um botão por indicador do contrato: 4 cartões e 8 listas, com a chave e o rótulo certos',async()=>{
 const pedidos=[];
 const servico={indicadoresRecepcao:async()=>dados(),exportarIndicador:async(...a)=>{pedidos.push(a);return null;}};
 const {ctx,idas}=contexto(servico),host=new No('section');await montarParaResolver(host,ctx);
 assert.equal(todos(host,'[data-ind-baixar]').length,12);
 for(const [chave,rotulo] of CARTOES){
  const c=buscar(host,`[data-ind-numero="${chave}"]`),b=todos(c,'[data-ind-baixar]');
  assert.equal(b.length,1,chave);assert.equal(b[0].getAttribute('aria-label'),'Baixar dados: '+rotulo);assert.equal(b[0].title,'Baixar os dados deste indicador (Excel)');}
 for(const [chave,titulo] of LISTAS){
  const l=buscar(host,`[data-ind-lista="${chave}"]`),b=todos(l,'[data-ind-baixar]');
  assert.equal(b.length,1,chave);assert.equal(b[0].getAttribute('aria-label'),'Baixar dados: '+titulo);}
 // Cada botão pede a chave dele no grupo recepcao, sem filtro; nenhum abre o cartão ou a lista.
 for(const b of todos(host,'[data-ind-baixar]')){subir(b,'click');await esperar();}
 assert.deepEqual(pedidos.map(p=>p[1]).sort(),[...CHAVES_CONTRATO].sort());
 for(const p of pedidos){assert.equal(p[0],'recepcao');assert.deepEqual(p[2],{});}
 assert.deepEqual(idas,[],'o botão não dispara o clique do cartão nem da lista');
 // Sem a rota (null): o aviso no painel, que continua de pé; o botão volta a ficar livre.
 const aviso=buscar(host,'[data-ind-aviso-baixar]');assert.ok(aviso);assert.equal(aviso.getAttribute('role'),'alert');
 assert.match(aviso.textContent,/não está disponível/);
 for(const b of todos(host,'[data-ind-baixar]')){assert.equal(b.disabled,false);assert.equal(b.getAttribute('aria-busy'),null);}
 assert.equal(todos(host,'[data-ind-numero]').length,4);assert.equal(todos(host,'[data-ind-lista]').length,8);
 // O cartão continua abrindo pelo próprio clique (os pedidos de aulas em Mensagens).
 subir(buscar(host,'[data-ind-numero="aulasVendidas"]'),'click');assert.equal(idas.length,1);
});

test('lista sem permissão (null) e serviço sem exportação: sem botão',async()=>{
 const d=dados();d.aulasEmRisco=null;d.aulasSit=null;
 const h1=new No('section');await montarParaResolver(h1,contexto({indicadoresRecepcao:async()=>d,exportarIndicador:async()=>null}).ctx);
 assert.equal(todos(h1,'[data-ind-baixar]').length,10);assert.equal(buscar(h1,'[data-ind-lista="aulasEmRisco"]'),null);
 const h2=new No('section');await montarParaResolver(h2,contexto({indicadoresRecepcao:async()=>dados()}).ctx);
 assert.equal(todos(h2,'[data-ind-baixar]').length,0);assert.equal(todos(h2,'[data-ind-lista]').length,8);
});

test('serviço integrado: GET indicadores/recepcao/exportar?chave=<chave>, sem filtro',async()=>{
 rede.chamadas.length=0;rede.respostas=[rota('/api/indicadores/recepcao/exportar',null,404),rota('/api/indicadores/recepcao',dados())];
 const servico=criarServicoAdministrativoIntegrado(recepcao,UNIDADES),host=new No('section');
 await montarParaResolver(host,contexto(servico).ctx);
 const botoes=todos(host,'[data-ind-baixar]');assert.equal(botoes.length,12);
 for(const b of botoes){subir(b,'click');await esperar(5);}
 const urls=rede.chamadas.map(c=>c.url).filter(u=>u.includes('/exportar'));
 assert.deepEqual(urls.map(u=>u.replace(/^.*\/api\//,'')).sort(),CHAVES_CONTRATO.map(c=>'indicadores/recepcao/exportar?chave='+c).sort());
});

test('laboratório: o stub monta as linhas das 12 chaves da Recepção e a tela tem os 12 botões',async()=>{
 const op={id:'lab-operador',nome:'Laboratório',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia','Santa Rita'],permissoes:permissoesDoPerfil('operador')};
 const servico=L.indicadoresLocal(op),host=new No('section');
 await montarParaResolver(host,{servico,raiz:new No('div'),agora:AGORA});
 assert.equal(todos(host,'[data-ind-baixar]').length,todos(host,'[data-ind-numero]').length+todos(host,'[data-ind-lista]').length);
 for(const chave of CHAVES_CONTRATO){
  const r=await C.baixarIndicador(servico,'recepcao',chave,{},{salvar:async(rel,meta)=>({nome:meta.nomeArquivo,colunas:rel.colunas})});
  assert.match(r.nome,new RegExp('^'+chave+'-minhas-unidades'),chave);assert.ok(r.linhas>=0);}
});
