// 06/12/2026 (indicadores): a tela "Indicadores" do Master (nivel-3-master/js/indicadoresMaster.js), montada com a
// resposta do contrato de GET api/indicadores/rede: só os 4 números e o placar escolhidos pelo João, sem gráfico, sem
// listas, sem datas escritas e sem texto explicativo (a explicação fica no title).
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresMaster,COLUNAS_PLACAR}=await import('../nivel-3-master/js/indicadoresMaster.js');
const {indicadoresRedeLocal}=await import('../dev/indicadoresLocal.js');

const numero=(valor,anterior,variacao,formato,sentido,meta,status,dica)=>({valor,anterior,variacao,formato,sentido,meta,status,dica});
const COLUNAS=[
 {chave:'realizadas',rotulo:'Realizadas',formato:'percentual',sentido:'maior',meta:90,dica:'Aulas dadas ÷ aulas marcadas no período.'},
 {chave:'ocupacao',rotulo:'Ocupação',formato:'percentual',sentido:'maior',meta:80,dica:'Aulas ÷ horários com veículo pronto.'},
 {chave:'capacidade14Dias',rotulo:'Capacidade 14 dias',formato:'percentual',sentido:'menor',meta:85,dica:'Horários dos próximos 14 dias já vendidos.'},
 {chave:'frotaDisponivel',rotulo:'Frota disponível',formato:'percentual',sentido:'maior',meta:null,dica:'Horários da grade com o veículo pronto.'},
 {chave:'aprovacaoPrimeira',rotulo:'Aprovação 1ª',formato:'percentual',sentido:'maior',meta:null,dica:'Aprovados na 1ª prova prática.'},
 {chave:'tempoAteHabilitar',rotulo:'Tempo até habilitar',formato:'dias',sentido:'menor',meta:null,dica:'Mediana de dias do contrato até a prática aprovada.'},
 {chave:'novosAlunos',rotulo:'Novos alunos',formato:'numero',sentido:'maior',meta:null,dica:'Alunos cadastrados no período.'},
 {chave:'preventivaEmDia',rotulo:'Preventiva em dia',formato:'percentual',sentido:'maior',meta:null,dica:'Veículos com a preventiva no prazo.'}];
const celulas=(v,destaques={})=>Object.fromEntries(COLUNAS.map((c,i)=>[c.chave,{valor:v[i],destaque:destaques[c.chave]??null}]));
// O exemplo do contrato (dias 7, duas unidades e a rede).
function resposta({dias=7,colunas=COLUNAS,linhas}={}){
 return {dias,de:'2026-10-12',ate:'2026-10-18',categoria:null,
  numeros:{
   aulasRealizadas:{...numero(66.7,null,null,'percentual','maior',90,'fora','4 de 6 aulas marcadas foram dadas. Meta 90%.'),perdaAluno:33.3,perdaAutoescola:0},
   ocupacao:numero(3.1,0,3.1,'percentual','maior',80,'fora','4 aulas em 129 horários de veículo pronto. Meta 80%. Antes: 0%.'),
   novosAlunos:numero(2,1,1,'numero','maior',null,null,'2 alunos cadastrados no período. Antes: 1.'),
   tempoAteHabilitar:numero(2.5,null,null,'dias','menor',null,null,'Metade dos alunos habilitou em até 2,5 dias desde o contrato (2 alunos).')},
  placar:{colunas,
   linhas:linhas??[{unidadeId:'c1',unidade:'Centro',celulas:celulas([50,4.1,0,100,100,2,1,null],{realizadas:'pior'})},
    {unidadeId:'n1',unidade:'Norte',celulas:celulas([100,2.2,0,100,null,3,1,null],{realizadas:'melhor'})}],
   rede:{unidadeId:null,unidade:'Rede',celulas:celulas([66.7,3.1,0,100,100,2.5,2,null])}}};
}
async function montar(corpo){
 const pedidos=[],host=document.createElement('div');
 const api=await montarIndicadoresMaster(host,{servico:{indicadoresRede:async f=>{pedidos.push(f);return typeof corpo==='function'?corpo(f):corpo;}}});
 return {host,api,pedidos};
}
const textos=(raiz,sel)=>todos(raiz,sel).map(n=>n.textContent);

test('Master: só os 4 números da rede, com seta, status e meta; a explicação (e a perda) só no title',async()=>{
 const {host,api,pedidos}=await montar(resposta());
 assert.equal(api.raiz.dataset.indEstado,'pronto');assert.deepEqual(pedidos,[{dias:30}]);
 const cartoes=todos(host,'.ind-num');
 assert.deepEqual(cartoes.map(c=>c.dataset.indNumero),['aulasRealizadas','ocupacao','novosAlunos','tempoAteHabilitar']);
 assert.deepEqual(textos(host,'.ind-num-rot'),['Aulas realizadas','Ocupação','Novos alunos','Tempo até habilitar']);
 assert.deepEqual(textos(host,'.ind-num-val'),['66,7%','3,1%','2','2,5dias']);
 // Aulas realizadas: sem base anterior, sem seta; status com palavra e a meta. A perda vai no title, não na tela.
 assert.equal(buscar(cartoes[0],'.ind-delta'),null);assert.equal(buscar(cartoes[0],'.ind-status').textContent,'Fora');assert.ok(buscar(cartoes[0],'.ind-status').classList.contains('ind-crit'));
 assert.equal(buscar(cartoes[0],'.ind-num-meta').textContent,'meta 90%');
 assert.equal(cartoes[0].title,'4 de 6 aulas marcadas foram dadas. Meta 90%. Perda do aluno 33,3% · da autoescola 0%.');
 assert.equal(todos(host,'.ind-num-extra').length,0);
 // Ocupação e novos alunos: seta pelo sentido; sem meta, sem status.
 assert.equal(buscar(cartoes[1],'.ind-delta').textContent,'+3,1 p.p.');
 assert.equal(buscar(cartoes[2],'.ind-delta').textContent,'+1');assert.equal(buscar(cartoes[2],'.ind-status'),null);assert.equal(buscar(cartoes[2],'.ind-num-meta'),null);
 assert.equal(cartoes[3].title,'Metade dos alunos habilitou em até 2,5 dias desde o contrato (2 alunos).');
});

test('Master: placar com as colunas escolhidas, uma linha por unidade e a Rede no pé; destaque com ícone só fora da rede',async()=>{
 const {host}=await montar(resposta());
 const placar=buscar(host,'[data-ind-secao="placar"]');assert.equal(buscar(placar,'.ind-secao-titulo').textContent,'Operação por unidade');
 assert.deepEqual(textos(placar,'th'),['Unidade','Realizadas','Ocupação','Capacidade 14 dias','Frota disponível','Tempo até habilitar','Novos alunos','Preventiva em dia','Ações']);
 // 15/12/2026 (pedido do João): o nome da unidade é botão e o ⋯ abre a unidade, a agenda e os veículos dela.
 // 14/12/2026 (indicadores de negócio): a 'Aprovação 1ª' saiu deste placar (vai no de Aprovação por unidade, ajustada).
 // A explicação da coluna e a meta (limite na capacidade) ficam no title do cabeçalho.
 const th=todos(placar,'th');assert.equal(th[1].title,'Aulas dadas ÷ aulas marcadas no período. Meta 90%.');assert.equal(th[3].title,'Horários dos próximos 14 dias já vendidos. Limite 85%.');assert.equal(th[4].title,'Horários da grade com o veículo pronto.');
 const linhas=todos(placar,'tr').slice(1);
 assert.deepEqual(linhas.map(l=>l.dataset.indLinha),['c1','n1','rede']);assert.equal(linhas[2].className,'ind-rede');
 const centro=todos(linhas[0],'td');
 assert.equal(centro[0].textContent,'Centro');assert.ok(centro[0].classList.contains('ind-esq'));
 assert.ok(centro[1].classList.contains('ind-pior'));assert.equal(centro[1].textContent,'50% (pior que a rede)');
 assert.equal(centro[1].title,'Centro · Realizadas: 50% · rede 66,7%');
 assert.deepEqual(centro.slice(2,8).map(td=>td.textContent),['4,1%','0%','100%','2 dias','1','—']);
 assert.ok(centro.slice(2,8).every(td=>!td.classList.contains('ind-pior')&&!td.classList.contains('ind-melhor')));
 const norte=todos(linhas[1],'td');assert.ok(norte[1].classList.contains('ind-melhor'));assert.equal(norte[1].textContent,'100% (melhor que a rede)');
 // Rede: valores sem destaque e sem title.
 const rede=todos(linhas[2],'td').slice(0,8);assert.deepEqual(rede.map(td=>td.textContent),['Rede','66,7%','3,1%','0%','100%','2,5 dias','2','—']);
 assert.ok(rede.every(td=>!td.title&&!td.classList.contains('ind-pior')&&!td.classList.contains('ind-melhor')));
 // Legenda curta só porque há destaque.
 assert.equal(buscar(placar,'.ind-legenda').textContent,'Melhor que a redePior que a rede');
});

test('Master: nada além da lista do João (sem gráfico, listas, datas, códigos, notas nem seletor de unidade)',async()=>{
 const {host}=await montar(resposta());
 assert.equal(todos(host,'.ind-grafico').length,0);assert.equal(todos(host,'.ind-lista').length,0);
 assert.equal(todos(host,'[data-ind-periodo]').length,1);assert.equal(todos(host,'[data-ind-unidade]').length,0);
 assert.deepEqual(textos(host,'.ind-secao-titulo'),['Rede','Operação por unidade']);
 const tela=host.textContent;
 // Período só no seletor: nem "12/10–18/10", nem "vs", nem a data da resposta.
 assert.doesNotMatch(tela,/\d{2}\/\d{2}|2026-10-1\d|\bvs\b/);
 assert.doesNotMatch(tela,/\b(M\d|SUB \d|PROC \d)/);
 assert.doesNotMatch(tela,/meta a definir|ainda sem dado|sem base|Rede \d|Antes:|Perda do aluno|÷/i);
 // Coluna que a API mandar fora da lista não aparece; a evasão entra no lugar dela quando vier.
 const extra=resposta({colunas:[...COLUNAS,{chave:'custoPorAula',rotulo:'Custo por aula',formato:'numero',sentido:'menor',meta:null,dica:''},{chave:'evasao',rotulo:'Evasão',formato:'percentual',sentido:'menor',meta:null,dica:'Alunos que desistiram.'}]});
 const outro=(await montar(extra)).host;
 const cab=textos(outro,'th');assert.ok(!cab.includes('Custo por aula'));
 assert.deepEqual(cab.slice(5,8),['Tempo até habilitar','Evasão','Novos alunos']);
 assert.ok(COLUNAS_PLACAR.includes('evasao'));
});

test('Master: período 7/30/90 relê a rota; sem unidade ativa, o aviso curto; rota ausente e erro pela casca',async()=>{
 const {host,api,pedidos}=await montar(f=>resposta({dias:f.dias}));
 buscar(host,'[data-ind-periodo]').escolher('90');await esperar();
 assert.deepEqual(pedidos.at(-1),{dias:90});assert.equal(api.raiz.dataset.indEstado,'pronto');
 // A chave 'master' lembra o período ao voltar ao item.
 const volta=await montar(resposta());assert.deepEqual(volta.pedidos,[{dias:90}]);
 buscar(volta.host,'[data-ind-periodo]').escolher('30');await esperar();
 const vazio=(await montar(resposta({linhas:[]}))).host;
 assert.equal(buscar(vazio,'[data-ind-secao="placar"]').textContent,'Operação por unidadeNenhuma unidade ativa.');assert.equal(todos(vazio,'.ind-num').length,4);
 const sem=await montar(null);assert.equal(sem.api.raiz.dataset.indEstado,'indisponivel');
 const host2=document.createElement('div');
 const erro=await montarIndicadoresMaster(host2,{servico:{indicadoresRede:async()=>{throw new Error('Somente o Master vê os indicadores da rede.');}}});
 assert.equal(erro.raiz.dataset.indEstado,'erro');assert.match(buscar(host2,'.ind-erro').textContent,/Somente o Master vê os indicadores da rede\./);
});

test('Master: os dados fictícios do modo local desenham igual (4 números e 4 unidades + Rede)',async()=>{
 const {host}=await montar(indicadoresRedeLocal({dias:30}));
 assert.equal(todos(host,'.ind-num').length,4);
 const linhas=todos(host,'tr').slice(1);assert.equal(linhas.length,5);assert.equal(linhas.at(-1).className,'ind-rede');
 assert.ok(todos(host,'td').some(td=>td.classList.contains('ind-pior')));
});
