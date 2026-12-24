// 14/12/2026 (indicadores de negócio): a aprovação na 1ª prova (GET api/indicadores/aprovacao) no Master e na Gerência,
// com os dados do laboratório (dev/indicadoresNegocioLocal.js, mesma conta e mesmo escopo da API): aprovação primeiro na
// tela, placar e ranking ordenados (o melhor primeiro, posição 1º 2º, bruta + ajustada + n, sem amostra no fim com "—"),
// ordenação pelo cabeçalho e pelo "Ordenar por", o filtro de unidade do ranking no Master, "Abrir a unidade" com o mesmo
// detalhe da Gerência e o escopo por perfil (a Gerência não vê outra unidade).
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,instalarFetch,rota,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const rede=instalarFetch();
const {montarIndicadoresGerencia}=await import('../nivel-2-gerencia/js/indicadoresGerencia.js');
const {montarIndicadoresMaster}=await import('../nivel-3-master/js/indicadoresMaster.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const L=await import('../dev/indicadoresLocal.js');
const AGORA='2026-12-14T12:00:00';

const gerente={nivel:2,permissoes:['relatorios','consultar']},master={nivel:3,permissoes:['relatorios','consultar']};
// O serviço do laboratório, guardando cada pedido (método e filtros).
function contexto(op){
 const base=L.indicadoresLocal(op),pedidos=[],idas=[],ir=nome=>(...a)=>idas.push([nome,...a]);
 const servico=Object.fromEntries(Object.entries(base).map(([k,f])=>[k,async(x={})=>{pedidos.push([k,{...x}]);return f(x);}]));
 return {pedidos,idas,agora:AGORA,op,servico,abrir:ir('abrir'),abrirAgendas:ir('abrirAgendas'),abrirFicha:ir('abrirFicha'),abrirFichaInstrutor:ir('abrirFichaInstrutor')};
}
async function montar(op,montador){const host=document.createElement('div'),ctx=contexto(op);const api=await montador(host,ctx);return {host,ctx,api};}
const titulos=host=>todos(host,'.ind-secao-titulo').map(h=>h.textContent);
const bloco=(host,chave)=>buscar(host,'[data-ind-bloco="'+chave+'"]');
// O DOM dos testes só tem seletor simples: thead/tbody/td pelo caminho.
const cab=b=>todos(buscar(b,'thead'),'th');
const linhas=b=>todos(buscar(b,'tbody'),'tr').filter(tr=>tr.className!=='ind-rede');
const dentro=(n,a,b)=>buscar(buscar(n,a),b);
const coluna=(b,i)=>linhas(b).map(tr=>todos(tr,'td')[i].textContent);
const nomes=b=>linhas(b).map(tr=>(buscar(buscar(tr,'.ind-nome'),'button')??buscar(tr,'.ind-nome')).textContent);

test('serviço: GET indicadores/aprovacao e indicadores/negocio com período, categoria e unidade; a Recepção nem chama',async()=>{
 const UNIDADES=mapaUnidades([{id:'g-cobi',nome:'Cobilândia'},{id:'g-sr',nome:'Santa Rita'}]);
 const ger={id:'eq2',nome:'Gerência',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia','Santa Rita'],permissoes:permissoesDoPerfil('gerencia')};
 const rec={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
 rede.respostas=[rota('/api/indicadores/aprovacao',{resumo:null}),rota('/api/indicadores/negocio',{conversao:null})];rede.chamadas.length=0;
 const s=criarServicoAdministrativoIntegrado(ger,UNIDADES);
 await s.indicadoresAprovacao({dias:90,categoria:'B',unidadeId:'g-sr'});
 const u=rede.chamadas.at(-1).url;assert.match(u,/\/api\/indicadores\/aprovacao\?/);for(const p of ['dias=90','categoria=2','unidadeId=g-sr'])assert.ok(u.includes(p),p);
 await s.indicadoresNegocio({dias:7});assert.match(rede.chamadas.at(-1).url,/\/api\/indicadores\/negocio\?dias=7/);assert.ok(!rede.chamadas.at(-1).url.includes('categoria'));
 const n=rede.chamadas.length,r=criarServicoAdministrativoIntegrado(rec,UNIDADES);
 await assert.rejects(()=>r.indicadoresAprovacao(),/Permissão insuficiente/);await assert.rejects(()=>r.indicadoresNegocio(),/Permissão insuficiente/);
 assert.equal(rede.chamadas.length,n);
});

test('Master: aprovação primeiro, placar por unidade ordenado (posição, bruta + ajustada + n, sem amostra no fim com "—")',async()=>{
 const {host,api}=await montar(master,montarIndicadoresMaster);
 assert.equal(api.raiz.dataset.indEstado,'pronto');
 assert.deepEqual(titulos(host),['Aprovação por unidade','Instrutores da rede por aprovação','Negócio por unidade','Rede','Operação por unidade','Carros']);
 const b=bloco(host,'placarResultado');
 assert.deepEqual(cab(b).map(t=>t.textContent),['Pos.','Unidade','1ª prática','1ª teórica','Aulas até a prova','Custo da reprovação','Satisfação líquida','Ações']);
 // O padrão: a 1ª prática, o melhor primeiro; quem está abaixo da amostra vai para o fim, sem posição e com "—" + title.
 const pratica=coluna(b,2);
 assert.deepEqual(coluna(b,0),['1º','2º','3º','—']);assert.deepEqual(nomes(b),['Santa Rita','Cobilândia','Vila Velha','Itaparica']);
 assert.match(pratica[0],/^79,3%.*bruta 81,5% · n 27/);assert.match(pratica[3],/^—n 6$/);
 const semAmostra=todos(linhas(b)[3],'td')[2];assert.match(semAmostra.title,/Amostra pequena|amostra/i);
 assert.equal(cab(b)[2].getAttribute('aria-sort'),'descending');
 // A Rede no pé, sem posição nem destaque.
 const pe=buscar(b,'.ind-rede');assert.equal(todos(pe,'td')[1].textContent,'Rede');assert.ok(todos(pe,'td').every(td=>!td.classList.contains('ind-melhor')&&!td.classList.contains('ind-pior')));
 // Destaque com palavra só fora da rede (a diferença de 10 p.p. ou mais).
 assert.match(pratica[0],/\(melhor que a rede\)/);assert.match(pratica[2],/\(pior que a rede\)/);assert.doesNotMatch(pratica[1],/que a rede/);
 assert.equal(buscar(b,'[data-ind-contagem]').textContent,'4 unidades');
 // Nada escrito sobre a conta na tela (fica no title do cabeçalho).
 assert.doesNotMatch(host.textContent,/ajustada pela|média da rede|R\$/);assert.match(cab(b)[2].title,/Amostra mínima: 8\./);
});

test('Master: ordenar pelo cabeçalho (inverte) e pelo "Ordenar por"; a posição acompanha a coluna e o sem amostra fica no fim',async()=>{
 const {host}=await montar(master,montarIndicadoresMaster);
 const b=bloco(host,'placarResultado');
 buscar(b,'[data-ind-ordenar="2"]').click();
 assert.deepEqual(nomes(b),['Vila Velha','Cobilândia','Santa Rita','Itaparica']);assert.equal(cab(b)[2].getAttribute('aria-sort'),'ascending');
 assert.deepEqual(coluna(b,0),['3º','2º','1º','—']);
 // Pela teórica (outra coluna): Vila Velha (n 7) fica sem posição e vai para o fim.
 const sel=buscar(b,'[data-ind-ordem]');assert.ok(todos(sel,'option').some(o=>o.textContent==='Ordenar: 1ª teórica'));
 sel.escolher('3');
 assert.deepEqual(nomes(b),['Santa Rita','Cobilândia','Itaparica','Vila Velha']);assert.deepEqual(coluna(b,0),['1º','2º','3º','—']);
 // "Aulas até a prova" e "Custo da reprovação": o melhor é o menor.
 buscar(b,'[data-ind-ordenar="4"]').click();
 const aulas=coluna(b,4).map(t=>Number(t.match(/^[\d,]+/)[0].replace(',','.')));
 assert.deepEqual(aulas,[...aulas].sort((x,y)=>x-y));assert.equal(coluna(b,0)[0],'1º');
 // Pelo nome: A–Z, e a posição volta a ser a da coluna padrão.
 buscar(b,'[data-ind-ordenar="1"]').click();
 assert.deepEqual(nomes(b),['Cobilândia','Itaparica','Santa Rita','Vila Velha']);assert.deepEqual(coluna(b,0),['2º','—','1º','3º']);
});

test('Master: ranking de instrutores da rede com posição, unidade, contagem com os sem amostra e o filtro de unidade',async()=>{
 const {host,ctx}=await montar(master,montarIndicadoresMaster);
 const b=bloco(host,'ranking');
 // Com "Todas as unidades" também há "Pos." (pedido do João: ver quem é melhor na rede).
 assert.deepEqual(cab(b).map(t=>t.textContent),['Pos.','Instrutor','1ª prática','Aulas até a prova','Custo da reprovação','Satisfação líquida','Ações']);
 const total=linhas(b).length,semAmostra=coluna(b,2).filter(t=>t.startsWith('—')).length;
 assert.match(buscar(b,'[data-ind-contagem]').textContent,new RegExp('^'+total+' instrutores · '+semAmostra+' sem amostra$'));
 // O filtro de unidade relê a rota com a unidade escolhida; dentro da unidade, a posição volta.
 const filtro=buscar(b,'[data-ind-ranking-unidade]');assert.equal(todos(filtro,'option')[0].textContent,'Todas as unidades');
 filtro.escolher('u-cobilandia');await esperar();
 assert.deepEqual(ctx.pedidos.at(-1),['indicadoresAprovacao',{dias:30,unidadeId:'u-cobilandia'}]);
 const b2=bloco(host,'ranking');assert.ok(linhas(b2).every(tr=>tr.textContent.includes('Cobilândia')));
 assert.equal(cab(b2)[0].textContent,'Pos.');
 const pos=coluna(b2,0),comPosicao=pos.filter(p=>p!=='—');
 assert.deepEqual(comPosicao,comPosicao.map((_,i)=>(i+1)+'º'));assert.ok(pos.slice(comPosicao.length).every(p=>p==='—'),'sem amostra no fim');
 // A busca pelo nome e o "Limpar filtros".
 const busca=buscar(b2,'[data-ind-busca]');busca.value='ana';busca.dispatchEvent({type:'input',target:busca});
 assert.ok(linhas(b2).length>=1&&linhas(b2).every(tr=>/ana/i.test(buscar(tr,'.ind-nome').textContent)));
 buscar(b2,'[data-ind-limpar]').click();assert.equal(busca.value,'');
 // A linha abre a ficha do instrutor.
 dentro(linhas(b2)[0],'.ind-nome','button').click();assert.equal(ctx.idas.at(-1)[0],'abrirFichaInstrutor');
});

test('Master: "Abrir a unidade" mostra o mesmo detalhe da Gerência daquela unidade e "← Rede" volta',async()=>{
 const {host,ctx}=await montar(master,montarIndicadoresMaster);
 ctx.pedidos.length=0;
 buscar(bloco(host,'placarResultado'),'[data-ind-abrir-unidade="u-itaparica"]').click();await esperar(5);
 const metodos=ctx.pedidos.map(([m,f])=>m+':'+f.unidadeId);
 for(const m of ['indicadoresUnidade','indicadoresAprovacao','indicadoresNegocio'])assert.ok(metodos.includes(m+':u-itaparica'),m);
 assert.deepEqual(titulos(host).slice(0,3),['Resultado do aluno','Instrutores por aprovação','Negócio']);
 assert.equal(buscar(host,'.ind-voltar').textContent,'← Rede');assert.equal(buscar(host,'[data-ind-unidade]').value,'u-itaparica');
 assert.equal(bloco(host,'placarResultado'),null);
 // Itaparica tem 6 provas práticas: "—" no cartão e a explicação no title.
 const c=buscar(host,'[data-ind-numero="aprovacaoPratica"]');assert.equal(buscar(c,'.ind-num-val').textContent,'—');assert.ok(c.title.length>0);
 buscar(host,'.ind-voltar').click();await esperar(5);
 assert.deepEqual(titulos(host).slice(0,2),['Aprovação por unidade','Instrutores da rede por aprovação']);
});

test('Gerência: aprovação primeiro (Resultado do aluno e Instrutores por aprovação), sem placar da rede; a categoria vai a todas as rotas',async()=>{
 const {host,ctx}=await montar(gerente,montarIndicadoresGerencia);
 assert.deepEqual(titulos(host).slice(0,3),['Resultado do aluno','Instrutores por aprovação','Negócio']);
 assert.equal(bloco(host,'placarResultado'),null);assert.equal(bloco(host,'placarNegocio'),null);
 assert.deepEqual(todos(buscar(host,'[data-ind-secao="resultadoAluno"]'),'.ind-num').map(c=>c.dataset.indNumero),['aprovacaoPratica','aprovacaoTeorica','custoReprovacao','satisfacaoLiquida']);
 // O ranking só da unidade, sem a coluna de unidade e sem o filtro de unidade.
 const b=bloco(host,'ranking');assert.equal(buscar(b,'[data-ind-ranking-unidade]'),null);
 assert.ok(linhas(b).every(tr=>!tr.textContent.includes('Santa Rita')));
 ctx.pedidos.length=0;buscar(host,'[data-ind-categoria]').escolher('1');await esperar(5);
 for(const m of ['indicadoresUnidade','indicadoresAprovacao','indicadoresNegocio'])assert.equal(ctx.pedidos.find(([x])=>x===m)?.[1].categoria,1,m);
});

test('escopo (laboratório, como a API): a Gerência não lê outra unidade; a rede só com 3 unidades com amostra; o instrutor só a dele',async()=>{
 const g=L.indicadoresLocal(gerente);
 await assert.rejects(()=>g.indicadoresAprovacao({unidadeId:'u-itaparica'}),new RegExp(L.MENSAGEM_FORA_DO_NEGOCIO.slice(0,20)));
 await assert.rejects(()=>g.indicadoresNegocio({unidadeId:'u-vila-velha'}));
 const a=await g.indicadoresAprovacao({});assert.equal(a.porUnidade,null);assert.ok(a.unidades.every(u=>['u-cobilandia','u-santa-rita'].includes(u.id)));
 assert.ok(a.instrutores.itens.every(i=>i.unidadeId===a.unidadeId));
 const n=await g.indicadoresNegocio({});assert.equal(n.porUnidade,null);
 const m=await L.indicadoresLocal(master).indicadoresAprovacao({});assert.equal(m.porUnidade.linhas.length,4);assert.ok(m.porUnidade.rede);
 const recepcao=L.indicadoresLocal({nivel:1,permissoes:['consultar']});assert.ok(!('indicadoresAprovacao' in recepcao)&&!('indicadoresNegocio' in recepcao));
 const i=L.indicadoresInstrutorLocal().mes.aprovacaoMeusAlunosPrimeira;assert.ok(!('posicao' in i)&&!('instrutores' in i));assert.equal(i.dias,90);
});
