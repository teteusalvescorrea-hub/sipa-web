// 14/12/2026 (indicadores por carro): o bloco "Carros" (shared/components/indicadores/carros.js) na Gerência e no Master,
// com os dados do contrato de GET api/indicadores/carros: enxuto (rótulo, número, seta e status, a explicação no title),
// no padrão da tela de alunos (filtros no topo, contagem e Ações com ⋯), virando cartões no estreito, e o escopo por
// perfil (a Gerência pede a unidade do painel; o Master troca entre a visão geral e uma unidade).
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresGerencia}=await import('../nivel-2-gerencia/js/indicadoresGerencia.js');
const {montarIndicadoresMaster}=await import('../nivel-3-master/js/indicadoresMaster.js');
const {filtrarCarros,contagemCarros}=await import('../shared/components/indicadores/carros.js');
const L=await import('../dev/indicadoresLocal.js');
const AGORA='2026-10-19T12:00:00';

const numero=(valor,anterior,{formato='percentual',dica=''}={})=>({valor,anterior,variacao:valor==null||anterior==null?null:Math.round((valor-anterior)*10)/10,formato,sentido:'maior',meta:null,status:null,dica});
const carro=(id,placa,{unidadeId='c1',unidade='Centro',situacao='pronto',realizadas=[3,1],ocupacao=[8.2,1.7],canceladas=0,faltas=0,diasParado=0,checklists=0,aberto=false,alerta=null,categoria=2,modelo='Onix'}={})=>
 ({id,placa,modelo,categoria,unidadeId,unidade,situacao,realizadas:numero(...realizadas,{formato:'numero',dica:realizadas[0]+' aulas dadas com o carro. Antes: '+realizadas[1]+'.'}),
  ocupacao:numero(...ocupacao,{dica:'Aulas em horários com o carro pronto.'}),canceladas,faltas,diasParado,checklistsComProblema:checklists,alertaAberto:aberto,alerta,critico:alerta!=null});
const UNIDADES=[{id:'c1',nome:'Centro'},{id:'n1',nome:'Norte'}];
function carros({unidadeId='c1',itens}={}){
 const lista=itens??[carro('v1','QWE1R23',{situacao:'manutencao',realizadas:[0,0],ocupacao:[0,0],diasParado:2.8,alerta:'Em manutenção'}),
  carro('v2','ABC1D23',{canceladas:3,faltas:1,checklists:1,aberto:true,alerta:'Alerta no checklist',modelo:'HB20'}),
  carro('v3','MOT0A12',{categoria:1,modelo:'CG 160',realizadas:[20,18],ocupacao:[72,70]})];
 return {unidadeId,unidades:UNIDADES,dias:7,de:'2026-10-12',ate:'2026-10-18',categoria:null,total:lista.length,criticos:lista.filter(c=>c.critico).length,itens:lista};
}
const unidade=()=>({unidadeId:'c1',unidade:'Centro',unidades:UNIDADES,dias:7,de:'2026-10-12',ate:'2026-10-18',categoria:null,numeros:null,instrutores:null,paraResolver:null,ocupacaoPorHora:null});
function contexto(servico){
 const idas=[],ir=nome=>(...a)=>idas.push([nome,...a]);
 return {idas,agora:AGORA,servico,abrir:ir('abrir'),abrirAgendas:ir('abrirAgendas'),abrirFichaInstrutor:ir('abrirFichaInstrutor')};
}
const bloco=host=>buscar(host,'[data-ind-secao="carros"]');
const linhas=host=>todos(bloco(host),'tr').filter(tr=>tr.dataset.indLinha);
const placas=host=>linhas(host).map(tr=>buscar(tr,'strong').textContent);
const contagem=host=>buscar(bloco(host),'[data-ind-carros-contagem]').textContent;
const filtro=(host,chave)=>buscar(bloco(host),'[data-ind-carros-filtro="'+chave+'"]');

test('Gerência: o bloco Carros com a unidade do painel, enxuto e sem texto explicativo na tela',async()=>{
 const pedidos=[],ctx=contexto({indicadoresUnidade:async()=>unidade(),indicadoresCarros:async f=>{pedidos.push(f);return carros();}});
 const host=document.createElement('div');await montarIndicadoresGerencia(host,ctx);
 // Os carros pedidos com a unidade e o período do painel.
 assert.deepEqual(pedidos.map(p=>[p.unidadeId,p.dias]),[['c1',30]]);
 assert.deepEqual(todos(host,'[data-ind-secao]').map(s=>s.dataset.indSecao),['carros']);
 const b=bloco(host);
 assert.equal(buscar(b,'.ind-secao-titulo').textContent,'Carros');
 // A Gerência não escolhe a unidade no bloco (o seletor do painel já faz isso).
 assert.equal(filtro(host,'unidade'),null);
 assert.deepEqual(['busca','situacao','categoria'].map(k=>!!filtro(host,k)),[true,true,true]);
 assert.equal(contagem(host),'3 carros · 2 críticos');
 assert.deepEqual(placas(host),['QWE1R23','ABC1D23','MOT0A12']);
 // Colunas curtas; o rótulo vai em cada célula (os cartões do estreito) e a caixa vira cartões.
 assert.deepEqual(todos(b,'th').map(th=>th.textContent),['Carro','Situação','Aulas','Ocupação','Cancel. · faltas','Parado','Checklist','Ações']);
 assert.ok(buscar(b,'.ind-tabela-caixa').classList.contains('ind-tabela-cartoes'));
 const [onix,hb20]=linhas(host),celulas=tr=>todos(tr,'td');
 assert.deepEqual(celulas(hb20).slice(1,-1).map(td=>td.dataset.rotulo),['Situação','Aulas','Ocupação','Cancel. · faltas','Parado','Checklist']);
 // Status com palavra (nunca só cor), número com a seta do período anterior e o motivo do crítico embaixo da placa.
 assert.equal(buscar(onix,'[data-ind-carro-alerta]').textContent,'Em manutenção');
 assert.equal(buscar(celulas(onix)[1],'.ind-tag').textContent,'Em manutenção');assert.ok(buscar(celulas(onix)[1],'.ind-tag').classList.contains('ind-crit'));
 assert.equal(celulas(onix)[5].textContent,'2,8 dias');
 assert.equal(celulas(hb20)[2].textContent,'3+2');assert.equal(buscar(celulas(hb20)[3],'.ind-delta').textContent,'+6,5 p.p.');
 assert.equal(celulas(hb20)[4].textContent,'3 · 1');assert.equal(celulas(hb20)[6].textContent,'1Aberto');
 // As dicas da API só no title.
 const tela=b.textContent;
 for(const c of carros().itens)for(const n of [c.realizadas,c.ocupacao])if(n.dica)assert.ok(!tela.includes(n.dica),'dica escrita na tela: '+n.dica);
 assert.equal(buscar(celulas(hb20)[2],'.ind-celula-num').title,'3 aulas dadas com o carro. Antes: 1.');
});

test('Gerência: filtros no topo aplicam na hora, com a contagem e o "Limpar filtros"',async()=>{
 const ctx=contexto({indicadoresUnidade:async()=>unidade(),indicadoresCarros:async()=>carros()});
 const host=document.createElement('div');await montarIndicadoresGerencia(host,ctx);
 const busca=filtro(host,'busca');busca.value='abc 1';busca.dispatchEvent({type:'input',target:busca});
 assert.deepEqual(placas(host),['ABC1D23']);assert.equal(contagem(host),'1 de 3 carros · 1 crítico');
 buscar(bloco(host),'[data-ind-carros-limpar]').click();
 filtro(host,'situacao').escolher('manutencao');assert.deepEqual(placas(host),['QWE1R23']);
 buscar(bloco(host),'[data-ind-carros-limpar]').click();
 filtro(host,'categoria').escolher('1');assert.deepEqual(placas(host),['MOT0A12']);assert.equal(contagem(host),'1 de 3 carros');
 filtro(host,'busca').value='zzz';filtro(host,'busca').dispatchEvent({type:'input',target:filtro(host,'busca')});
 assert.equal(buscar(bloco(host),'[data-ind-vazio]').textContent,'Nenhum carro com estes filtros.');
 buscar(bloco(host),'[data-ind-carros-limpar]').click();assert.equal(placas(host).length,3);
});

test('Gerência: o ⋯ de cada carro só com as ações que têm destino',async()=>{
 const ctx=contexto({indicadoresUnidade:async()=>unidade(),indicadoresCarros:async()=>carros()});
 const host=document.createElement('div');await montarIndicadoresGerencia(host,ctx);
 const [onix,hb20,moto]=linhas(host),acoes=tr=>todos(tr,'.op-menu-acoes-item').map(b=>b.textContent);
 assert.deepEqual(acoes(onix),['Ver na frota','Ver manutenções','Ver agenda']);
 assert.deepEqual(acoes(hb20),['Ver na frota','Ver alertas do checklist','Ver agenda']);
 assert.deepEqual(acoes(moto),['Ver na frota','Ver agenda']);
 assert.equal(buscar(hb20,'[data-ind-carro-acoes]').getAttribute('aria-label'),'Ações de ABC1D23');
 todos(hb20,'.op-menu-acoes-item')[1].click();todos(moto,'.op-menu-acoes-item')[1].click();
 buscar(bloco(host),'.ind-link').click();
 // 15/12/2026: a agenda da semana já no carro (com a placa) e na unidade dele (sem abrirVeiculo no ctx, as idas antigas da frota).
 assert.deepEqual(ctx.idas,[['abrir','recursos','[data-op-alertas-checklist]'],['abrirAgendas',{inicio:'2026-10-19',fim:'2026-10-25',veiculoId:'v3',placa:'MOT0A12',unidade:'Centro'}],['abrir','recursos']]);
});

test('Gerência: sem a rota não há bloco; o erro fica só no bloco, com "Tentar novamente"',async()=>{
 let host=document.createElement('div');
 await montarIndicadoresGerencia(host,contexto({indicadoresUnidade:async()=>unidade()}));
 assert.equal(bloco(host),null);
 host=document.createElement('div');
 await montarIndicadoresGerencia(host,contexto({indicadoresUnidade:async()=>unidade(),indicadoresCarros:async()=>null}));
 assert.equal(bloco(host),null);
 // A unidade fora do escopo (403) não derruba o painel.
 let falhar=true;host=document.createElement('div');
 const api=await montarIndicadoresGerencia(host,contexto({indicadoresUnidade:async()=>unidade(),indicadoresCarros:async()=>{if(falhar)throw new Error(L.MENSAGEM_CARROS_FORA);return carros();}}));
 assert.equal(api.raiz.dataset.indEstado,'pronto');
 assert.match(buscar(bloco(host),'.ind-erro').textContent,/Você não tem acesso aos carros desta unidade/);
 falhar=false;buscar(buscar(bloco(host),'.ind-erro'),'button').click();await esperar();
 assert.equal(placas(host).length,3);
});

test('Master: visão geral de todas as unidades e a troca para uma unidade no filtro do bloco',async()=>{
 const pedidos=[],servico={indicadoresRede:async()=>({dias:30,numeros:{},placar:{colunas:[],linhas:[]}}),
  indicadoresCarros:async f=>{pedidos.push(f);return L.indicadoresCarrosLocal({dias:f.dias,unidadeId:f.unidadeId});}};
 const host=document.createElement('div');await montarIndicadoresMaster(host,contexto(servico));
 assert.equal(pedidos[0].unidadeId,undefined);
 // As opções do filtro são as da resposta (as unidades que o perfil lê), com "Todas as unidades".
 const u=filtro(host,'unidade');
 assert.deepEqual(todos(u,'option').map(o=>o.textContent),['Todas as unidades','Cobilândia','Santa Rita']);
 assert.equal(u.value,'');
 const geral=placas(host);
 assert.ok(geral.includes('RQE4B21')&&geral.includes('SRB8H21'));
 // Na visão geral, a unidade aparece embaixo da placa.
 assert.match(buscar(linhas(host).find(tr=>tr.dataset.indLinha==='v-srb8h21'),'.ind-carro-sub').textContent,/Santa Rita/);
 u.escolher('u-santa-rita');await esperar();
 assert.equal(pedidos.at(-1).unidadeId,'u-santa-rita');
 assert.deepEqual(placas(host).sort(),['SRA3G77','SRB8H21','SRC4J60']);
 assert.equal(filtro(host,'unidade').value,'u-santa-rita');
 // Trocar o período relê os carros na unidade escolhida.
 await host.indicadores.definir({dias:7});
 assert.deepEqual([pedidos.at(-1).unidadeId,pedidos.at(-1).dias],['u-santa-rita',7]);
 filtro(host,'unidade').escolher('');await esperar();
 assert.equal(pedidos.at(-1).unidadeId,undefined);assert.ok(placas(host).length>3);
});

test('Laboratório: mesmo escopo da API e só Gerência e Master têm a rota',()=>{
 const doisCarros=L.indicadoresCarrosLocal({unidadeId:'u-santa-rita'});
 assert.ok(doisCarros.itens.every(c=>c.unidadeId==='u-santa-rita'));
 assert.throws(()=>L.indicadoresCarrosLocal({unidadeId:'u-santa-rita'},{unidades:[{id:'u-cobilandia',nome:'Cobilândia'}]}),{message:L.MENSAGEM_CARROS_FORA});
 const geral=L.indicadoresCarrosLocal({});
 assert.equal(geral.total,geral.itens.length);assert.equal(geral.criticos,geral.itens.filter(c=>c.critico).length);
 assert.ok(geral.itens.findIndex(c=>!c.critico)>=geral.criticos);
 assert.equal(typeof L.indicadoresLocal({nivel:1,permissoes:['relatorios']}).indicadoresCarros,'undefined');
 assert.equal(typeof L.indicadoresLocal({nivel:2,permissoes:['relatorios']}).indicadoresCarros,'function');
});

test('Carros: contagem e filtro sem DOM',()=>{
 assert.equal(contagemCarros(3,3,0),'3 carros');assert.equal(contagemCarros(1,1,1),'1 carro · 1 crítico');assert.equal(contagemCarros(2,5,0),'2 de 5 carros');
 const itens=carros().itens;
 assert.deepEqual(filtrarCarros(itens,{busca:'hb'}).map(c=>c.placa),['ABC1D23']);
 assert.deepEqual(filtrarCarros(itens,{busca:'qwe-1r'}).map(c=>c.placa),['QWE1R23']);
 assert.equal(filtrarCarros(itens,{}).length,3);
});
