// 14/12/2026 (indicadores de negócio): o negócio (GET api/indicadores/negocio) na Gerência e no Master e os campos novos
// da Recepção (GET api/indicadores/recepcao: contratosVencendo e minhaConversao), com os dados do laboratório: painel
// enxuto (rótulo, número, comparação, status; a explicação no title), receita em quantidade (aulas, sem R$), a conversão
// por pessoa sem posição, o abono por quem decidiu, os contratos vencendo, os alunos esperando a equipe, o placar por
// unidade com destaque só fora da rede e o selo "Atrasado" no que espera há 2 dias úteis ou mais.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,buscar,todos,esperar,No} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresGerencia}=await import('../nivel-2-gerencia/js/indicadoresGerencia.js');
const {montarIndicadoresMaster}=await import('../nivel-3-master/js/indicadoresMaster.js');
const {montarParaResolver}=await import('../nivel-1-operador/js/components/paraResolver.js');
const {negocioDaUnidade,FILTRO_CONTRATOS}=await import('../shared/components/indicadores/negocio.js');
const L=await import('../dev/indicadoresLocal.js');
const AGORA='2026-12-14T12:00:00';

function contexto(op,extra={}){
 const base=L.indicadoresLocal(op),pedidos=[],idas=[],ir=nome=>(...a)=>idas.push([nome,...a]);
 const servico=Object.fromEntries(Object.entries(base).map(([k,f])=>[k,async(x={})=>{pedidos.push([k,{...x}]);return f(x);}]));
 return {pedidos,idas,agora:AGORA,op,servico,abrir:ir('abrir'),abrirAgendas:ir('abrirAgendas'),abrirFicha:ir('abrirFicha'),abrirFichaInstrutor:ir('abrirFichaInstrutor'),...extra};
}
const gerente={nivel:2,permissoes:['relatorios','consultar']},master={nivel:3,permissoes:['relatorios','consultar']};
const cab=b=>todos(buscar(b,'thead'),'th').map(t=>t.textContent);
const linhas=b=>todos(buscar(b,'tbody'),'tr').filter(tr=>tr.className!=='ind-rede');
const secao=(host,chave)=>buscar(host,'[data-ind-secao="'+chave+'"]');
const dicas=o=>Object.entries(o||{}).flatMap(([k,v])=>k==='dica'&&v?[v]:v&&typeof v==='object'?dicas(v):[]);

test('Gerência: Negócio com 4 números (conversão, aula sem receita, contratos, alunos esperando), sem R$ e sem texto explicativo',async()=>{
 const host=document.createElement('div'),ctx=contexto(gerente);await montarIndicadoresGerencia(host,ctx);
 const neg=secao(host,'negocio');
 assert.deepEqual(todos(neg,'.ind-num').map(c=>[c.dataset.indNumero,buscar(c,'.ind-num-rot').textContent]),
  [['conversao','Conversão de mais aulas'],['abono','Aula sem receita'],['contratosVencendo','Contratos vencendo com saldo'],['alunosEsperando','Alunos esperando a equipe']]);
 const n=await L.indicadoresLocal(gerente).indicadoresNegocio({});
 const conv=buscar(neg,'[data-ind-numero="conversao"]');
 assert.equal(buscar(conv,'.ind-num-val').textContent,'42,3%');assert.match(buscar(conv,'.ind-num-extra').textContent,/132 aulas vendidas/);
 // As faixas do tempo de retorno ficam só no title (no máximo 1 gráfico por painel: aqui, nenhum).
 assert.match(conv.title,/até 2 h/i);assert.equal(todos(neg,'.ind-grafico').length,0);
 const esp=buscar(neg,'[data-ind-numero="alunosEsperando"]');assert.equal(buscar(esp,'.ind-num-val').textContent,'7');
 assert.match(buscar(esp,'.ind-num-extra').textContent,/mais antigo 5 dias · 37,5% acima de 2 dias úteis/);
 // Receita em quantidade: nada de R$; e as dicas da API só no title.
 assert.doesNotMatch(host.textContent,/R\$/);
 for(const d of dicas({conversao:n.conversao,abono:n.abono}))assert.ok(!neg.textContent.includes(d),'dica na tela: '+d);
});

test('Gerência: conversão por atendente (sem posição) e aula sem receita por quem decidiu, ordenáveis; contratos vencendo abrem a ficha',async()=>{
 const host=document.createElement('div'),ctx=contexto(gerente);await montarIndicadoresGerencia(host,ctx);
 const conv=buscar(host,'[data-ind-bloco="conversaoPorPessoa"]');
 assert.deepEqual(cab(conv),['Atendente','Conversão','Aulas vendidas','Retorno','Depois da venda']);
 assert.ok(!cab(conv).includes('Pos.'));assert.equal(buscar(conv,'[data-ind-contagem]').textContent,'3 atendentes');
 // Sem posição e, de início, pelo nome (A–Z): não é ranking de pessoas. Pela conversão: o melhor primeiro e quem tem
 // menos de 10 pedidos no fim, com "—".
 const nomes=linhas(conv).map(tr=>todos(tr,'td')[0].textContent);assert.deepEqual(nomes,[...nomes].sort((a,b)=>a.localeCompare(b,'pt-BR')));
 buscar(conv,'[data-ind-ordenar="1"]').click();
 const valores=linhas(conv).map(tr=>todos(tr,'td')[1].textContent);
 const com=valores.filter(v=>!v.startsWith('—'));assert.ok(valores.slice(com.length).every(v=>v.startsWith('—')));
 const nums=com.map(v=>Number(v.match(/^[\d,]+/)[0].replace(',','.')));assert.deepEqual(nums,[...nums].sort((a,b)=>b-a));
 const abono=buscar(host,'[data-ind-bloco="abonoPorPessoa"]');
 assert.deepEqual(cab(abono),['Quem decidiu','Cancelamentos','Outro motivo','Cortesias','Atestados']);
 assert.deepEqual(linhas(abono).map(tr=>todos(tr,'td')[0].textContent),['Outros (rede)','Renata Souza']);
 // Contratos vencendo: lista curta (até 3), o mais próximo, e a linha abre a ficha do aluno nos créditos.
 const lista=buscar(host,'[data-ind-lista="contratosVencendo"]');
 assert.equal(buscar(lista,'.ind-lista-qtd').textContent,'4');assert.match(buscar(lista,'.ind-lista-sub').textContent,/^o 1º vence /);
 assert.ok(todos(lista,'.ind-item').length<=3);
 buscar(lista,'.ind-item-abrir').click();assert.deepEqual(ctx.idas.at(-1),['abrirFicha','a-bruno','cadastro',{bloco:'contrato'}]);
 buscar(lista,'.ind-lista-ver').click();assert.deepEqual(ctx.idas.at(-1),['abrir','alunos']);
});

test('Gerência: conversão abaixo da amostra (7 dias) vira "—" com o motivo no title; erro da rota não derruba o painel',async()=>{
 const host=document.createElement('div'),ctx=contexto(gerente);await montarIndicadoresGerencia(host,ctx);
 buscar(host,'[data-ind-periodo]').escolher('7');await esperar(5);
 const conv=buscar(secao(host,'negocio'),'[data-ind-numero="conversao"]');
 assert.equal(buscar(conv,'.ind-num-val').textContent,'—');assert.match(conv.title,/Amostra pequena: 6 de 10 pedidos/);
 const falha=document.createElement('div'),c2=contexto(gerente);c2.servico.indicadoresNegocio=async()=>{throw new Error('Falhou a leitura.');};
 const api=await montarIndicadoresGerencia(falha,c2);
 assert.equal(api.raiz.dataset.indEstado,'pronto');assert.match(secao(falha,'negocio').textContent,/Falhou a leitura\./);
 assert.ok(secao(falha,'resultadoAluno'));
 // Sem os dados (null), o bloco some.
 assert.equal(negocioDaUnidade(null),null);
});

test('Master: Negócio por unidade com a Rede no pé, destaque com palavra só fora da rede e "Abrir a unidade"',async()=>{
 const host=document.createElement('div'),ctx=contexto(master);await montarIndicadoresMaster(host,ctx);
 const b=buscar(host,'[data-ind-bloco="placarNegocio"]');
 assert.deepEqual(cab(b),['Unidade','Conversão de mais aulas','Aula sem receita','Contratos vencendo','Alunos esperando','Mais antigo','Acima de 2 dias úteis','Ações']);
 assert.equal(linhas(b).length,4);assert.equal(todos(buscar(b,'.ind-rede'),'td')[0].textContent,'Rede');
 const linha=nome=>linhas(b).find(tr=>todos(tr,'td')[0].textContent===nome);
 const sr=todos(linha('Santa Rita'),'td');assert.ok(sr[1].classList.contains('ind-melhor'));assert.match(sr[1].textContent,/\(melhor que a rede\)/);
 const vv=todos(linha('Vila Velha'),'td');assert.ok(vv[1].classList.contains('ind-pior'));
 // Itaparica: conversão abaixo da amostra, "—" e sem destaque.
 const it=todos(linha('Itaparica'),'td');assert.match(it[1].textContent,/^—/);assert.ok(!it[1].classList.contains('ind-melhor')&&!it[1].classList.contains('ind-pior'));
 assert.doesNotMatch(b.textContent,/R\$/);
 ctx.pedidos.length=0;buscar(b,'[data-ind-abrir-unidade="u-vila-velha"]').click();await esperar(5);
 assert.ok(ctx.pedidos.some(([m,f])=>m==='indicadoresNegocio'&&f.unidadeId==='u-vila-velha'));
 assert.ok(secao(host,'negocio'));assert.equal(buscar(host,'[data-ind-bloco="placarNegocio"]'),null);
});

test('Recepção: "Minha conversão" (só a dela), contratos vencendo na lista e o cadastro parado há 2 dias úteis com "Atrasado"',async()=>{
 const host=new No('section'),idas=[];
 const ctx={agora:AGORA,servico:{indicadoresRecepcao:async()=>L.indicadoresRecepcaoLocal()},menu:()=>['para-resolver','alunos','mensagens','agenda'],
  abrir:(...a)=>idas.push(['abrir',...a]),abrirFicha:(...a)=>idas.push(['ficha',...a])};
 await montarParaResolver(host,ctx);
 const minha=buscar(host,'[data-ind-numero="minhaConversao"]');
 assert.equal(buscar(minha,'.ind-num-rot').textContent,'Minha conversão · 30 dias');assert.equal(buscar(minha,'.ind-num-val').textContent,'50%');
 // 4 cartões na grade de 4 colunas, como as listas de baixo.
 assert.ok(buscar(host,'.ind-numeros').classList.contains('ind-numeros-4'));assert.ok(!buscar(host,'.ind-listas').classList.contains('ind-listas-auto'));
 assert.deepEqual(todos(host,'.ind-num').map(n=>n.dataset.indNumero),['minhaConversao','pedidosAtendidos','aulasVendidas','tempoRetorno']);
 const ped=buscar(host,'[data-ind-numero="pedidosAtendidos"]');assert.equal(buscar(ped,'.ind-num-val').textContent,'12');assert.match(buscar(ped,'.ind-num-extra').textContent,/6 viraram compra/);
 assert.equal(buscar(buscar(host,'[data-ind-numero="aulasVendidas"]'),'.ind-num-val').textContent,'72');
 assert.match(buscar(buscar(host,'[data-ind-numero="tempoRetorno"]'),'.ind-num-val').textContent,/^2 ?h$/);assert.doesNotMatch(host.textContent,/R\$|Fernanda|Renata|Rodrigo|Pos\./);
 const contratos=buscar(host,'[data-ind-lista="contratosVencendo"]');
 assert.equal(buscar(contratos,'.ind-lista-titulo').textContent,'Contratos vencendo com saldo');assert.ok(todos(contratos,'.ind-item').length<=3);
 buscar(contratos,'.ind-item-abrir').click();assert.deepEqual(idas.at(-1).slice(0,2),['ficha','a-bruno']);
 // 15/12/2026 (pedido do João: o clique leva direto ao lugar): os 4 cartões abrem os pedidos de aulas em Mensagens (a
 // lista dos pedidos atendidos pela pessoa não existe) e o "Ver todos" dos contratos, Alunos (sem abrirAlunos no ctx).
 for(const c of todos(host,'.ind-num')){assert.equal(c.getAttribute('role'),'button');c.click();assert.deepEqual(idas.at(-1),['abrir','mensagens',{filtro:'Pedidos de aulas'}]);}
 buscar(contratos,'.ind-lista-ver').click();assert.deepEqual(idas.at(-1),['abrir','alunos']);
 // 15/12/2026 (revisão): com abrirAlunos, o "Ver todos", o título e o número dos contratos abrem Alunos com o mesmo
 // filtro da Gerência (FILTRO_CONTRATOS: "Vencendo em 60 dias", a opção que a busca da agia aceita).
 const h2=new No('section');await montarParaResolver(h2,{...ctx,abrirAlunos:f=>idas.push(['alunos',f])});
 const c2=buscar(h2,'[data-ind-lista="contratosVencendo"]');
 for(const sel of ['.ind-lista-ver','[data-ind-abrir-lista="titulo"]','[data-ind-abrir-lista="numero"]']){buscar(c2,sel).click();assert.deepEqual(idas.at(-1),['alunos',{...FILTRO_CONTRATOS}],sel);}
 assert.equal(FILTRO_CONTRATOS.contrato,'Vencendo em 60 dias');
 const dec=buscar(host,'[data-ind-lista="aguardandoDecisao"]'),maria=todos(dec,'.ind-item')[0];
 assert.match(maria.textContent,/Maria da Silva/);const tag=buscar(maria,'.ind-tag');assert.equal(tag.textContent,'Atrasado');assert.ok(tag.classList.contains('ind-crit'));
});
