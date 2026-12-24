// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): as idas da
// Gerência e do Master. Com os dados do laboratório (o mesmo contrato da API), cada número, lista, item, nome, célula e ⋯
// abre a tela já filtrada (unidade, categoria, período, instrutor, veículo, situação) no registro e no bloco certos; o
// Master abre a unidade direto no bloco do número e volta para a linha de onde saiu. Mais as idas do painelAdministrativo
// (shared/components/idasAdministracao.js: a conversão da unidade, da categoria, do instrutor e do veículo) e o painel de
// BI do Início (data-bi-f).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {instalarDom,buscar,todos,esperar,No} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresGerencia}=await import('../nivel-2-gerencia/js/indicadoresGerencia.js');
const {montarIndicadoresMaster}=await import('../nivel-3-master/js/indicadoresMaster.js');
const {criarIdasAdministracao,letraCategoria}=await import('../shared/components/idasAdministracao.js');
const {recorte,periodoProvas,irPara}=await import('../shared/components/indicadores/destinos.js');
const {definirFiltrosOcupacao}=await import('../shared/components/ocupacaoPorHora.js');
const {filtrarCarros}=await import('../shared/components/indicadores/carros.js');
const L=await import('../dev/indicadoresLocal.js');
const {somarDias}=await import('../shared/js/calendario.js');
const AGORA='2026-12-14T12:00:00',HOJE='2026-12-14';
const ler=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

const gerente={nivel:2,permissoes:['relatorios','consultar']},master={nivel:3,permissoes:['relatorios','consultar']};
const IDAS=['abrir','abrirVerificacoes','abrirAtestado','abrirSubstituicoes','abrirAgendas','abrirRelatorio','abrirOcupacaoPorHora','abrirAula','abrirFicha',
 'abrirFichaInstrutor','abrirAlunos','abrirVeiculo','abrirVeiculos','abrirInstrutores','abrirManutencoes','abrirProvas','abrirMensagens','abrirLiberacoes'];
// O ctx com todas as idas (cada uma guarda [nome, ...argumentos]; undefined some, como no destino real).
function contexto(op){
 const idas=[],limpo=a=>JSON.parse(JSON.stringify(a)),ir=nome=>(...a)=>{idas.push([nome,...a.map(x=>x===undefined?null:limpo(x))]);};
 return {idas,agora:AGORA,op,servico:L.indicadoresLocal(op),...Object.fromEntries(IDAS.map(n=>[n,ir(n)]))};
}
async function montar(op,montador){const host=document.createElement('div'),ctx=contexto(op);const api=await montador(host,ctx);return {host,ctx,api};}
const secao=(host,chave)=>buscar(host,'[data-ind-secao="'+chave+'"]');
const cartao=(host,chave)=>buscar(host,'[data-ind-numero="'+chave+'"]');
const lista=(host,chave)=>buscar(host,'[data-ind-lista="'+chave+'"]');
const linhas=no=>todos(no,'tr').filter(tr=>tr.dataset.indLinha);
const ultima=ctx=>ctx.idas.at(-1);
const acoesDe=tr=>Object.fromEntries(todos(tr,'.op-menu-acoes-item').map(b=>[b.textContent,b]));
const celulas=tr=>todos(tr,'td');

test('Gerência: os números (Resultado do aluno, Negócio e Operação) abrem a tela já filtrada no recorte do painel',async()=>{
 const {host,ctx,api}=await montar(gerente,montarIndicadoresGerencia),d=api.dados(),rc={unidade:d.unidade,inicio:d.de,fim:d.ate};
 assert.equal(d.unidade,'Cobilândia');
 for(const c of todos(host,'.ind-num'))assert.equal(c.getAttribute('role'),'button',c.dataset.indNumero);
 cartao(host,'aprovacaoPratica').click();assert.deepEqual(ultima(ctx),['abrirProvas',{visao:'historico',periodo:'30'}]);
 cartao(host,'aprovacaoTeorica').click();assert.deepEqual(ultima(ctx),['abrirAlunos',{etapa:'Prova teórica',unidadeId:'u-cobilandia',rotulo:'Prova teórica'}]);
 cartao(host,'custoReprovacao').click();assert.deepEqual(ultima(ctx),['abrirRelatorio',{...rc,tipo:'reprovados'}]);
 cartao(host,'satisfacaoLiquida').click();// 15/12/2026 (Relatórios num quadro só): as avaliações são um tipo do "Relatório".
 assert.deepEqual(ultima(ctx),['abrirRelatorio',{tipo:'avaliacoes-alunos'}]);
 cartao(host,'abono').click();assert.deepEqual(ultima(ctx),['abrirRelatorio',{...rc,tipo:'creditos'}]);
 cartao(host,'contratosVencendo').click();assert.deepEqual(ultima(ctx),['abrirAlunos',{contrato:'Vencendo em 60 dias',aulas:'Com saldo para agendar',rotulo:'Contratos vencendo com saldo',unidadeId:'u-cobilandia'}]);
 cartao(host,'alunosEsperando').click();assert.deepEqual(ultima(ctx),['abrirLiberacoes',{visao:'pedidos'}]);
 // A conversão desce até a tabela por atendente (no próprio painel, sem ida).
 const n=ctx.idas.length;cartao(host,'conversao').click();assert.equal(ctx.idas.length,n);assert.equal(secao(host,'conversaoPorPessoa').tabIndex,-1);
 cartao(host,'aulasRealizadas').click();assert.deepEqual(ultima(ctx),['abrirRelatorio',{...rc,tipo:'aulas',status:'5'}]);
 cartao(host,'ocupacao').click();assert.deepEqual(ultima(ctx),['abrirOcupacaoPorHora',rc]);
 cartao(host,'capacidade14Dias').click();assert.deepEqual(ultima(ctx),['abrirAgendas',{unidade:'Cobilândia',inicio:HOJE,fim:somarDias(HOJE,13)}]);
 // Frota disponível: o bloco Carros do painel, nos carros fora de operação.
 const m=ctx.idas.length;cartao(host,'frotaDisponivel').click();assert.equal(ctx.idas.length,m);
 const carros=secao(host,'carros');assert.equal(carros.tabIndex,-1);assert.equal(buscar(carros,'[data-ind-carros-filtro="situacao"]').value,'fora');
 assert.ok(linhas(carros).length>0);
 assert.deepEqual(filtrarCarros([{situacao:'pronto'},{situacao:'manutencao'},{situacao:'reserva'}],{situacao:'fora'}).map(c=>c.situacao),['manutencao','reserva']);
});

test('Gerência: nomes, células e ⋯ (ranking, atendentes, contratos, instrutores) abrem o registro no bloco certo',async()=>{
 const {host,ctx,api}=await montar(gerente,montarIndicadoresGerencia),d=api.dados(),periodo={inicio:d.de,fim:d.ate};
 const rk=buscar(secao(host,'rankingInstrutores'),'[data-ind-bloco="ranking"]'),[primeira]=linhas(rk),id=primeira.dataset.indLinha;
 buscar(primeira,'.ind-nome').querySelector('button').click();assert.deepEqual(ultima(ctx),['abrirFichaInstrutor',id,{bloco:'desempenho',...periodo}]);
 const botoes=todos(primeira,'[data-ind-abrir-celula]');assert.ok(botoes.length>=1);
 botoes.at(-1).click();const sat=ultima(ctx);assert.equal(sat[0],'abrirFichaInstrutor');assert.ok(['avaliacoes','desempenho'].includes(sat[2].bloco));
 acoesDe(primeira)['Ver agenda'].click();assert.deepEqual(ultima(ctx),['abrirAgendas',{inicio:HOJE,fim:somarDias(HOJE,6),instrutorId:id,unidade:'Cobilândia'}]);
 // Negócio: o atendente abre os pedidos de aulas; quem decidiu, o relatório de devoluções e decisões; o contrato, a ficha.
 buscar(secao(host,'conversaoPorPessoa'),'tbody').querySelector('button').click();assert.deepEqual(ultima(ctx),['abrirMensagens',{filtro:'Pedidos de aulas'}]);
 buscar(secao(host,'abonoPorPessoa'),'tbody').querySelector('button').click();assert.deepEqual(ultima(ctx),['abrirRelatorio',{unidade:'Cobilândia',...periodo,tipo:'creditos'}]);
 const contratos=lista(host,'contratosVencendo');buscar(contratos,'.ind-item-abrir').click();
 assert.equal(ultima(ctx)[0],'abrirFicha');assert.deepEqual(ultima(ctx).slice(2),['cadastro',{bloco:'contrato'}]);
 // Instrutores que pedem atenção: nome e utilização no Desempenho, satisfação nas Avaliações, ⋯ e "Ver todos" filtrados.
 const ins=secao(host,'instrutores'),[l1]=linhas(ins),idIns=l1.dataset.indLinha;
 const [util,satis]=todos(l1,'[data-ind-abrir-celula]');
 util.click();assert.deepEqual(ultima(ctx),['abrirFichaInstrutor',idIns,{bloco:'desempenho',...periodo}]);
 if(satis){satis.click();assert.deepEqual(ultima(ctx),['abrirFichaInstrutor',idIns,{bloco:'avaliacoes',...periodo}]);}
 acoesDe(l1)['Ver agenda'].click();assert.deepEqual(ultima(ctx),['abrirAgendas',{inicio:HOJE,fim:somarDias(HOJE,6),instrutorId:idIns,unidade:'Cobilândia'}]);
 buscar(ins,'.ind-secao-cab').querySelector('button').click();assert.deepEqual(ultima(ctx),['abrirInstrutores',{unidade:'Cobilândia'}]);
 const tag=buscar(ins,'[data-ind-documento]');if(tag){assert.equal(tag.parentNode.tagName,'BUTTON');tag.parentNode.click();assert.equal(ultima(ctx)[2].bloco,'documentos');}
});

test('Gerência: Para resolver, carros e o gráfico abrem o item no lugar onde se resolve',async()=>{
 const {host,ctx,api}=await montar(gerente,montarIndicadoresGerencia),d=api.dados(),fimSemana=somarDias(HOJE,6);
 const risco=todos(lista(host,'aulasEmRisco'),'.ind-item-abrir');
 risco[0].click();let i=ultima(ctx);assert.equal(i[0],'abrirAgendas');assert.equal(i[1].veiculoId,'v-rqe4b21');assert.equal(i[1].placa,'RQE4B21');assert.equal(i[1].fim,fimSemana);assert.equal(i[1].unidade,'Cobilândia');
 risco[1].click();i=ultima(ctx);assert.equal(i[0],'abrirAgendas');assert.equal(i[1].instrutorId,'m-paulo');
 risco[2].click();assert.deepEqual(ultima(ctx),['abrirVeiculo','v-rqk7d18',{bloco:'checklists',placa:'RQK7D18'}]);
 const dec=lista(host,'aguardandoDecisao'),itens=todos(dec,'.ind-item-abrir');
 for(const b of itens)b.click();
 assert.deepEqual(ctx.idas.slice(-3),[['abrirAtestado','s-mariana'],['abrirFicha','a-leandro','cadastro',{bloco:'contratacao'}],['abrirSubstituicoes','t-vitor']]);
 buscar(dec,'.ind-lista-ver').click();assert.deepEqual(ultima(ctx),['abrir','visao-geral','[data-bi-acao]']);
 const frota=lista(host,'frota');for(const b of todos(frota,'.ind-item-abrir'))b.click();
 assert.deepEqual(ctx.idas.slice(-3).map(x=>[x[1],x[2].bloco]),[['v-rqe4b21','frota'],['v-rqk7d18','checklists'],['v-rqf2a09','programadas']]);
 buscar(frota,'.ind-lista-ver').click();assert.deepEqual(ultima(ctx),['abrirManutencoes',{unidade:'Cobilândia'}]);
 const doc=lista(host,'documentosInstrutor');buscar(doc,'.ind-item-abrir').click();assert.deepEqual(ultima(ctx),['abrirFichaInstrutor','m-paulo',{bloco:'documentos'}]);
 buscar(doc,'.ind-lista-ver').click();assert.deepEqual(ultima(ctx),['abrirInstrutores',{unidade:'Cobilândia'}]);
 // Carros: a placa abre os detalhes; as células, o relatório do carro e os blocos do modal; "Ver frota", a unidade.
 const carros=secao(host,'carros'),[l]=linhas(carros),idCarro=l.dataset.indLinha,placa=buscar(l,'[data-ind-carro-abrir]');
 placa.click();assert.deepEqual(ultima(ctx),['abrirVeiculo',idCarro,{bloco:'frota',placa:placa.textContent}]);
 const cel=todos(l,'[data-ind-abrir-celula]');assert.equal(cel.length,5);
 cel[0].click();assert.deepEqual(ultima(ctx),['abrirRelatorio',{tipo:'veiculos',veiculoId:idCarro,placa:placa.textContent,unidade:'Cobilândia',inicio:d.de,fim:d.ate}]);
 cel[2].click();assert.equal(ultima(ctx)[1].tipo,'cancelamentos');
 cel[3].click();assert.deepEqual(ultima(ctx).slice(1),[idCarro,{bloco:'frota',placa:placa.textContent}]);
 cel[4].click();assert.equal(ultima(ctx)[2].bloco,'checklists');
 acoesDe(l)['Ver agenda'].click();assert.deepEqual(ultima(ctx),['abrirAgendas',{inicio:HOJE,fim:fimSemana,veiculoId:idCarro,placa:placa.textContent,unidade:'Cobilândia'}]);
 buscar(carros,'.ind-secao-cab').querySelector('button').click();assert.deepEqual(ultima(ctx),['abrirVeiculos',{unidade:'Cobilândia'}]);
 // O gráfico: a barra abre a agenda naquela hora; "Ver relatório", a ocupação por hora no recorte.
 const g=buscar(host,'.ind-grafico');todos(g,'.ind-barra')[0].click();
 assert.deepEqual(ultima(ctx),['abrirAgendas',{unidade:'Cobilândia',inicio:d.de,fim:d.ate,horaInicio:'06:00',horaFim:'06:59'}]);
 buscar(buscar(g,'.ind-grafico-cab'),'.ind-link').click();assert.deepEqual(ultima(ctx),['abrirOcupacaoPorHora',{unidade:'Cobilândia',inicio:d.de,fim:d.ate}]);
});

test('Gerência sem as idas novas (laboratório antigo, outro perfil): nada vira clique morto',async()=>{
 const host=document.createElement('div'),idas=[],ctx={agora:AGORA,op:gerente,servico:L.indicadoresLocal(gerente)};
 await montarIndicadoresGerencia(host,ctx);
 for(const chave of ['aprovacaoPratica','custoReprovacao','aulasRealizadas','ocupacao','capacidade14Dias','alunosEsperando'])
  assert.equal(cartao(host,chave).getAttribute('role'),null,chave);
 // Os que têm o lugar no próprio painel ainda clicam: rolam até o bloco (Carros, a tabela de quem decidiu e a lista).
 for(const [chave,bloco] of [['frotaDisponivel','carros'],['abono','abonoPorPessoa'],['contratosVencendo','contratos'],['conversao','conversaoPorPessoa']]){
  cartao(host,chave).click();assert.equal(secao(host,bloco).tabIndex,-1,chave);}
 assert.equal(todos(host,'[data-ind-abrir-celula]').length,0);assert.equal(todos(host,'.ind-barra').filter(b=>b.tagName==='BUTTON').length,0);
 assert.equal(idas.length,0);
});

test('Master: as células do placar abrem a unidade no bloco do número e o "← Rede" volta para a linha',async()=>{
 const {host,ctx}=await montar(master,montarIndicadoresMaster);
 const placar=secao(host,'placar'),cab=todos(placar,'th').map(t=>t.textContent),[l]=linhas(placar),uid=l.dataset.indLinha;
 // Novos alunos: Alunos já filtrada na unidade e no período; Preventiva em dia: as manutenções preventivas da unidade.
 celulas(l)[cab.indexOf('Novos alunos')].querySelector('button').click();
 assert.deepEqual(ultima(ctx),['abrirAlunos',{unidadeId:uid,cadastradoDe:ultima(ctx)[1].cadastradoDe,cadastradoAte:ultima(ctx)[1].cadastradoAte,rotulo:'Novos alunos · '+celulas(l)[0].textContent}]);
 assert.ok(ultima(ctx)[1].cadastradoDe&&ultima(ctx)[1].cadastradoAte);
 const prev=celulas(l)[cab.indexOf('Preventiva em dia')].querySelector('button');
 if(prev){prev.click();assert.deepEqual(ultima(ctx),['abrirManutencoes',{unidade:celulas(l)[0].textContent,tipo:'1'}]);}
 // ⋯ da unidade: abrir, agenda e veículos dela.
 assert.deepEqual(Object.keys(acoesDe(l)),['Abrir a unidade','Ver agenda da unidade','Ver veículos da unidade']);
 acoesDe(l)['Ver veículos da unidade'].click();assert.deepEqual(ultima(ctx),['abrirVeiculos',{unidade:celulas(l)[0].textContent}]);
 // Linha Rede: o relatório por unidade do período.
 const rede=linhas(placar).find(tr=>tr.dataset.indLinha==='rede');buscar(rede,'[data-ind-abrir-celula]').click();
 assert.equal(ultima(ctx)[0],'abrirRelatorio');assert.equal(ultima(ctx)[1].tipo,'unidades');
 // Realizadas: o detalhe da unidade já no cartão Aulas realizadas; o "← Rede" volta para a linha da unidade.
 celulas(l)[cab.indexOf('Realizadas')].querySelector('button').click();await esperar(10);
 assert.ok(buscar(host,'.ind-voltar'));assert.equal(cartao(host,'aulasRealizadas').tabIndex,-1);
 buscar(host,'.ind-voltar').click();await esperar(10);
 assert.equal(buscar(host,'.ind-voltar'),null);
 assert.equal(linhas(secao(host,'placar')).find(tr=>tr.dataset.indLinha===uid).tabIndex,-1);
});

test('Master: aprovação e negócio por unidade levam ao cartão ou à tabela do detalhe; a Rede, ao ranking na coluna',async()=>{
 const {host}=await montar(master,montarIndicadoresMaster);
 const pr=secao(host,'placarResultado'),cab=todos(pr,'th').map(t=>t.textContent),[l]=linhas(pr);
 assert.ok(acoesDe(l)['Ver instrutores da unidade']);
 celulas(l)[cab.indexOf('Aulas até a prova')].querySelector('button').click();await esperar(10);
 assert.equal(cartao(host,'aprovacaoPratica').tabIndex,-1);
 buscar(host,'.ind-voltar').click();await esperar(10);
 assert.equal(linhas(secao(host,'placarResultado')).find(tr=>tr.dataset.indLinha===l.dataset.indLinha).tabIndex,-1);
 // A linha Rede: o ranking da rede, ordenado pela coluna clicada.
 const rede=linhas(secao(host,'placarResultado')).find(tr=>tr.dataset.indLinha==='rede'),c2=todos(secao(host,'placarResultado'),'th').map(t=>t.textContent);
 celulas(rede)[c2.indexOf('Custo da reprovação')].querySelector('button').click();await esperar(10);
 const rk=secao(host,'rankingInstrutores');assert.equal(rk.tabIndex,-1);
 const ordem=buscar(rk,'[data-ind-bloco="ranking"]').ordem.atual(),defs=buscar(rk,'[data-ind-bloco="ranking"]').defs;
 assert.equal(defs[ordem.indice].chave,'custo');
 // Negócio: Contratos vencendo leva à lista do detalhe.
 const pn=secao(host,'placarNegocio'),cn=todos(pn,'th').map(t=>t.textContent),[ln]=linhas(pn);
 const idx=cn.findIndex(t=>/Contratos/.test(t));celulas(ln)[idx].querySelector('button').click();await esperar(10);
 assert.equal(secao(host,'contratos').tabIndex,-1);
});

test('Master: os números da Rede e a unidade embaixo do instrutor',async()=>{
 const {host,ctx}=await montar(master,montarIndicadoresMaster);
 cartao(host,'novosAlunos').click();assert.equal(ultima(ctx)[0],'abrirAlunos');assert.equal(ultima(ctx)[1].rotulo,'Novos alunos');
 cartao(host,'tempoAteHabilitar').click();assert.deepEqual(ultima(ctx),['abrirAlunos',{etapa:'Habilitado',rotulo:'Habilitados'}]);
 cartao(host,'aulasRealizadas').click();assert.equal(ultima(ctx)[1].tipo,'aulas');assert.equal(ultima(ctx)[1].status,'5');
 cartao(host,'ocupacao').click();assert.equal(ultima(ctx)[0],'abrirOcupacaoPorHora');
 const sub=buscar(secao(host,'rankingInstrutores'),'[data-ind-unidade-instrutor]');assert.ok(sub);
 sub.click();await esperar(10);assert.ok(buscar(host,'.ind-voltar'));assert.equal(secao(host,'rankingInstrutores').tabIndex,-1);
});

test('destinos: o recorte do painel, o período das provas e a ida para um bloco do próprio painel',()=>{
 assert.deepEqual(recorte({unidade:'Centro',unidadeId:'c1',de:'2026-10-12',ate:'2026-10-18',dias:7},{categoria:2}),{unidade:'Centro',unidadeId:'c1',categoria:'B',inicio:'2026-10-12',fim:'2026-10-18',dias:7});
 assert.deepEqual(recorte({},{dias:7},'2026-10-19'),{inicio:'2026-10-12',fim:'2026-10-18',dias:7});
 assert.deepEqual([7,30,31,90,200,400].map(periodoProvas),['30','30','90','90','365','365']);
 const host=new No('div'),s=new No('section');s.dataset.indSecao='placar';const tr=new No('tr');tr.dataset.indLinha='u1';s.append(tr);host.append(s);
 assert.equal(irPara(host,{secao:'placar',linha:'u1'}),true);assert.equal(tr.tabIndex,-1);
 assert.equal(irPara(host,{numero:'nada'}),false);
 assert.deepEqual(definirFiltrosOcupacao({inicio:'2026-12-01',fim:'2026-12-07',categoria:'A',unidade:'Cobilândia'}),{inicio:'2026-12-01',fim:'2026-12-07',categoria:'A',unidade:'Cobilândia'});
 assert.equal(definirFiltrosOcupacao({categoria:'X'}).categoria,'B');
});

// O painel de fora (o que o painelAdministrativo passa): memória das consultas, abrir e o estado carregado.
function administracao({master:ehMaster=false,comChat=false,painel=()=>null,secoes=['liberacoes']}={}){
 const abertos=[],memoria={},chamadas=[];
 const p={root:new No('div'),servico:{},master:ehMaster,memoria,painel,abrir:(...a)=>abertos.push(a),comChat,
  estado:()=>({recursos:[{id:'M-PAULO',tipo:'Instrutores',nome:'Paulo'},{id:'veic-1',tipo:'Veículos',placa:'RQE-4B21'}],alunos:[{id:'A-1',nome:'Ana'}]}),
  unidades:[['Cobilândia','Unidade Cobilândia'],['Vila Velha','Unidade Vila Velha']],verificacoes:o=>chamadas.push(['aba',o.aba]),abrirAtestado:a=>chamadas.push(['atestado',a]),
  chat:()=>null,provas:d=>chamadas.push(['provas',d]),
  ui:{idas:{temSecao:id=>secoes.includes(id),abrir:(...a)=>chamadas.push(['idas.abrir',...a]),abrirAlunos:f=>chamadas.push(['alunos',f]),abrirFicha:(...a)=>chamadas.push(['ficha',...a]),abrirAula:()=>false}}};
 return {idas:criarIdasAdministracao(p),abertos,memoria,chamadas};
}

test('idasAdministracao: unidade, categoria, instrutor e veículo convertidos; a memória da consulta trocada inteira',async()=>{
 const {idas,abertos,memoria,chamadas}=administracao({master:true});
 assert.equal(letraCategoria(2),'B');assert.equal(letraCategoria('3'),'D');assert.equal(letraCategoria('A'),'A');assert.equal(letraCategoria(null),'');
 memoria['agenda-global']={alunoId:'velho'};
 idas.abrirAgendas({unidade:'Cobilândia',categoria:2,instrutorId:'m-paulo',inicio:'2026-12-01',fim:'2026-12-07',horaInicio:'09:00'});
 assert.deepEqual(memoria['agenda-global'],{unidade:'Cobilândia',categoria:'B',instrutorId:'M-PAULO',inicio:'2026-12-01',fim:'2026-12-07',horaInicio:'09:00'});
 assert.deepEqual(abertos.at(-1),['agenda-global',undefined]);
 // Fora do escopo da conta: "Todas" (vazio).
 idas.abrirAgendas({unidade:'Santa Rita'});assert.equal(memoria['agenda-global'].unidade,'');assert.ok(memoria['agenda-global'].inicio);
 idas.abrirRelatorio({tipo:'veiculos',veiculoId:'v-api',placa:'RQE4B21',unidade:'Unidade Vila Velha',inicio:'2026-12-01',fim:'2026-12-07'});
 assert.deepEqual(memoria.relatorios,{tipo:'veiculos',veiculoId:'veic-1',unidade:'Vila Velha',inicio:'2026-12-01',fim:'2026-12-07'});
 idas.abrirRelatorio({alunoId:'a-1'});assert.deepEqual(memoria.relatorios,{tipo:'aulas',alunoId:'A-1'});
 idas.abrirVerificacoes({unidade:'Cobilândia',status:'gerencia'});
 assert.deepEqual(memoria.verificacoes,{unidade:'Cobilândia',status:'gerencia'});assert.deepEqual(chamadas.at(-1),['aba','pendentes']);assert.deepEqual(abertos.at(-1),['verificacoes']);
 idas.abrirAtestado('s1');assert.deepEqual(chamadas.at(-1),['atestado',{solicitacaoMedica:{id:'s1'}}]);
 idas.abrirProvas({visao:'historico',periodo:'90'});assert.deepEqual(chamadas.at(-1),['provas',{visao:'historico',periodo:'90'}]);assert.deepEqual(abertos.at(-1),['provas']);
 idas.abrirLiberacoes({visao:'pedidos'});assert.deepEqual(chamadas.at(-1),['idas.abrir','liberacoes',{visao:'pedidos'}]);
 idas.abrirFicha('a-1','cadastro',{bloco:'contrato'});assert.deepEqual(chamadas.at(-1),['ficha','a-1','cadastro',{bloco:'contrato'}]);
 assert.equal(typeof idas.abrirMensagens,'undefined');assert.equal(typeof administracao({comChat:true}).idas.abrirMensagens,'function');
 await idas.abrirOcupacaoPorHora({inicio:'2026-12-01',fim:'2026-12-07',categoria:1,unidade:'Cobilândia'});
 assert.deepEqual(abertos.at(-1).slice(0,1),['relatorios']);
});

test('idasAdministracao: manutenções e veículos filtrados pelos controles da tela (sem mexer na unidadeOperador)',async()=>{
 const sel=(chave,valor='')=>{const s=new No('select');s.value=valor;if(chave)s.dataset.opManutencoesFiltro=chave;return s;};
 const cartao=new No('section');cartao.dataset.opManutencoes='';const trocas=[];
 for(const k of ['unidade','status','tipo','situacao']){const s=sel(k);s.addEventListener('change',()=>trocas.push([k,s.value]));cartao.append(s);}
 // A barra de Veículos e recursos: limpar, unidade (tem a opção "sem-unidade") e a categoria.
 const barra=new No('div');barra.className='op-instrutor-filtros';const limpar=new No('button');limpar.textContent='Limpar filtros';let limpo=0;limpar.onclick=()=>limpo++;
 const unidade=new No('select');unidade.options=[{value:''},{value:'Cobilândia'},{value:'sem-unidade'}];const cat=new No('select');cat.dataset.opCategoriaVeiculo='';
 const escolhas=[];unidade.onchange=()=>escolhas.push(['unidade',unidade.value]);cat.onchange=()=>escolhas.push(['categoria',cat.value]);barra.append(unidade,cat,limpar);
 const recursos=new No('div');recursos.append(cartao,barra);
 const {idas,abertos}=administracao({painel:id=>id==='recursos'?recursos:null});
 assert.equal(await idas.abrirManutencoes({unidade:'Cobilândia',tipo:'1'}),true);
 assert.deepEqual(trocas,[['unidade','Cobilândia'],['tipo','1']]);assert.equal(cartao.tabIndex,-1);assert.deepEqual(abertos.at(-1),['recursos']);
 assert.equal(await idas.abrirVeiculos({unidade:'Cobilândia',categoria:2}),true);
 assert.equal(limpo,1);assert.deepEqual(escolhas,[['unidade','Cobilândia'],['categoria','B']]);
});

test('BI do Início da Gerência e o painelAdministrativo: as idas filtradas no lugar do abrir(seção)',()=>{
 const bi=ler('shared/components/painelGerencia.js');
 assert.match(bi,/export async function montarPainelGerencia\(host,\{servico,acoes=\[\],abrir=\(\)=>\{\},idas=\{\},extras=\[\],semRota=null\}\)/);
 assert.match(bi,/const irPara=g=>\{const fn=destinos\.get\(g\.dataset\.biF\);if\(fn\)fn\(\);else abrir\(g\.dataset\.biGo\);\};/);
 assert.match(bi,/if\(g\)\{e\.preventDefault\(\);esconder\(\);irPara\(g\);\}/);assert.match(bi,/e\.preventDefault\(\);irPara\(e\.target\);\}/);
 // Cada bloco com a sua ida: segmentos do dia, medidor, KPIs, perdas, parados, jornada, aluno parado, motivos, pico, instrutor e frota.
 for(const trecho of ["ir('abrirAgendas',{status:x.st,inicio:hj0,fim:hj0","ir('abrirOcupacaoPorHora',{inicio:hj0,fim:hj0","ir('abrirRelatorio',periodo({tipo:'aulas',status:'5'}))",
  "ir('abrirRelatorio',periodo({tipo:'frequencia'}))","ir('abrirRelatorio',periodo({tipo:'cancelamentos'}))","ir('abrirAlunos',{cadastradoDe:de(),cadastradoAte:ate()","ir('abrirProvas',{visao:'historico'",
  "ir('abrirRelatorio',{tipo:'cancelamentos',inicio:w.de,fim:w.ate","ir('abrirAlunos',{agendamento:'Parado',aulas:'Com saldo para agendar'","{nome:'Cadastro',filtro:{status:'Incompleto'}",
  "ir('abrirFicha',p.alunoId,'creditos')","ir('abrirRelatorio',periodo({tipo:'motivos'}))","ir('abrirAgendas',periodo({horaInicio:","ir('abrirFichaInstrutor',r.id,{bloco:'desempenho'",
  "ir('abrirVeiculo',f.fora[0].id,{bloco:'frota'","ir('abrirVeiculos',{categoria:CAT[memoria.categoria]})","ir('abrirAgendas',{status:'3',inicio:hojeIso(),fim:somar(hojeIso(),30)",
  "ir('abrirAgendas',{status:'1',inicio:hojeIso(),fim:hojeIso(),horaFim:hora()"])
  assert.ok(bi.includes(trecho),trecho);
 // A fila de antecipação sem a tela não vira botão (antes caía na agenda geral).
 assert.match(bi,/fn:ir\('abrirAntecipacao',\{aba:'liberados'\}\)\|\|\(typeof idas\.temSecao!=='function'\|\|idas\.temSecao\('antecipacao'\)\?\(\)=>abrir\('antecipacao'\):null\)/);
 const adm=ler('shared/components/painelAdministrativo.js');
 // 15/12/2026 (exportar os dados): + notificar (o aviso de erro do botão de baixar).
 assert.match(adm,/const ctx=\{servico,raiz:root,op,master,ui,abrir:abrirNaSecao,notificar,\.\.\.idasAdm\(\)\};/);
 assert.match(adm,/montarPainelGerencia\(destino,\{servico,acoes,abrir,idas:idasAdm\(\),extras,/);
 assert.match(adm,/host\.append\(comMarca\('admExcecoes',card\('Pendências e exceções',/);
 assert.match(adm,/const destino=destinoProvas\|\|\{\};destinoProvas=null;pain\('provas'\)\.replaceChildren\(cartaoDiasProva\(servico,\{\.\.\.destino,/);
 assert.match(adm,/\(\)=>idasAdm\(\)\.abrirVerificacoes\(\{status:'gerencia'\}\)/);
 assert.match(adm,/\(\)=>idasAdm\(\)\.abrirRelatorio\(\{tipo:'aulas',inicio:hojeBrasil\(\),fim:hojeBrasil\(\)\}\)/);
 // O trecho da agIA (o título da aba e a MARCA) fica como estava.
 // 15/12/2026 (junção local com a feature/agia): a marca pela constante (MARCA).
 assert.match(adm,/document\.title=NOMES_PERFIL\[op\.perfil\]\+(' \| AgIA'|' \| '\+MARCA)/);
});

// 15/12/2026 (revisão das idas da Gerência e do Master).
test('revisão: o cartão clicável fala o que mostra (rótulo, valor, seta) e depois a ação',async()=>{
 const {host}=await montar(gerente,montarIndicadoresGerencia);
 for(const c of todos(host,'.ind-num[role="button"]')){
  const rot=buscar(c,'.ind-num-rot').textContent,val=buscar(c,'.ind-num-val').textContent.replace(/\s+/g,' ').trim(),nome=c.getAttribute('aria-label');
  assert.ok(nome.startsWith(rot+': '+val),c.dataset.indNumero+': '+nome);assert.match(nome,/\. [A-ZÁÉÍÓÚ][^.]*$/,nome);
  assert.ok(!nome.includes(rot+': '+val+'. '+rot),'o rótulo não se repete: '+nome);}
 assert.match(cartao(host,'aulasRealizadas').getAttribute('aria-label'),/^Aulas realizadas: .+\. Abrir o relatório de aulas realizadas$/);
});

test('revisão: Instrutores que pedem atenção em cartões no estreito (o ⋯ no canto, sem rolagem lateral)',async()=>{
 const {host}=await montar(gerente,montarIndicadoresGerencia);
 const caixa=buscar(secao(host,'instrutores'),'.ind-tabela-caixa');assert.ok(caixa.classList.contains('ind-tabela-cartoes'));
 assert.ok(todos(caixa,'.ind-acoes').some(n=>n.tagName==='TD'));assert.ok(todos(caixa,'td').some(td=>td.dataset.rotulo==='Utilização'));
});

test('revisão: sem as idas, títulos, números, itens e "Ver todos" das listas não viram botão',async()=>{
 const host=document.createElement('div');await montarIndicadoresGerencia(host,{agora:AGORA,op:gerente,servico:L.indicadoresLocal(gerente)});
 const pr=secao(host,'paraResolver');assert.ok(pr);
 assert.equal(todos(pr,'[data-ind-abrir-lista]').length,0);assert.equal(todos(pr,'.ind-item-abrir').length,0);assert.equal(todos(pr,'.ind-lista-ver').length,0);
 assert.ok(todos(pr,'.ind-item-linha').length>0);
 // 15/12/2026 (exportar): o botão de baixar (data-ind-baixar) não é ida: fica de fora da conta.
 const semBaixar=bs=>bs.filter(b=>!('indBaixar' in b.dataset));
 assert.equal(semBaixar(todos(buscar(secao(host,'instrutores'),'.ind-secao-cab'),'button')).length,0);
 // Só com abrir (o laboratório antigo): a frota e os instrutores caem na seção; aulas em risco e documentos, sem clique.
 const h2=document.createElement('div'),abertos=[];await montarIndicadoresGerencia(h2,{agora:AGORA,op:gerente,servico:L.indicadoresLocal(gerente),abrir:(...a)=>abertos.push(a)});
 assert.equal(semBaixar(todos(lista(h2,'aulasEmRisco'),'button')).length,0);assert.equal(todos(lista(h2,'documentosInstrutor'),'.ind-item-abrir').length,0);
 buscar(lista(h2,'frota'),'.ind-lista-ver').click();buscar(lista(h2,'documentosInstrutor'),'.ind-lista-ver').click();
 assert.deepEqual(abertos,[['recursos','[data-op-manutencoes]'],['instrutores']]);
});

test('revisão: Aulas em risco e Instrutores levam a categoria do painel; o carro vai com a placa',async()=>{
 const {host,ctx}=await montar(gerente,montarIndicadoresGerencia);
 buscar(host,'[data-ind-categoria]').escolher('2');await esperar(10);
 const risco=lista(host,'aulasEmRisco');buscar(risco,'.ind-lista-ver').click();assert.equal(ultima(ctx)[1].categoria,'B');assert.equal(ultima(ctx)[1].unidade,'Cobilândia');
 buscar(risco,'[data-ind-abrir-lista="titulo"]').click();assert.equal(ultima(ctx)[1].categoria,'B');
 const carro=todos(risco,'.ind-item').find(li=>li.dataset.indTipo==='veiculo');
 if(carro){buscar(carro,'button').click();assert.equal(ultima(ctx)[1].categoria,'B');assert.ok(ultima(ctx)[1].placa);}
 const ins=secao(host,'instrutores'),[l]=linhas(ins);acoesDe(l)['Ver agenda'].click();
 assert.equal(ultima(ctx)[0],'abrirAgendas');assert.equal(ultima(ctx)[1].categoria,'B');assert.equal(ultima(ctx)[1].instrutorId,l.dataset.indLinha);
});

test('revisão: a linha Rede ordena o ranking uma vez só (a troca de unidade não volta para a coluna dela)',async()=>{
 const {host}=await montar(master,montarIndicadoresMaster);
 const rede=linhas(secao(host,'placarResultado')).find(tr=>tr.dataset.indLinha==='rede'),cab=todos(secao(host,'placarResultado'),'th').map(t=>t.textContent);
 celulas(rede)[cab.indexOf('Custo da reprovação')].querySelector('button').click();await esperar(10);
 const rk=secao(host,'rankingInstrutores'),bloco=()=>buscar(rk,'[data-ind-bloco="ranking"]'),coluna=()=>bloco().defs[bloco().ordem.atual().indice].chave;
 assert.equal(coluna(),'custo');
 const i=bloco().defs.findIndex(d=>d.chave==='satisfacao');buscar(rk,'[data-ind-ordenar="'+i+'"]').click();assert.equal(coluna(),'satisfacao');
 const filtro=buscar(rk,'[data-ind-ranking-unidade]'),outra=todos(filtro,'option')[1].value;filtro.escolher(outra);await esperar(10);
 assert.notEqual(coluna(),'custo');
});

test('revisão: a fila de antecipação abre a aba dos horários liberados; sem a tela, o item não parece clicável',()=>{
 const sem=administracao();assert.equal(typeof sem.idas.abrirAntecipacao,'undefined');
 const com=administracao({secoes:['liberacoes','antecipacao']});com.idas.abrirAntecipacao({aba:'liberados'});
 assert.deepEqual(com.chamadas.at(-1),['idas.abrir','antecipacao',{aba:'liberados'}]);
 const css=ler('shared/css/painel-gerencia.css');
 assert.match(css,/\.bi-ai\.bi-sem-ida\{cursor:default\}/);assert.match(css,/\.bi-ai\.bi-sem-ida:hover\{background:var\(--bi-card\)\}/);assert.match(css,/\.bi-ai\.bi-sem-ida \.bi-seta\{visibility:hidden\}/);
 assert.match(ler('dev/indicadores-previa.js'),/abrirAntecipacao:avisar\('abrirAntecipacao'\)/);
});
