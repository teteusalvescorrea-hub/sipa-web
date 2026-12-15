// 06/12/2026 (indicadores): a tela "Indicadores" da Gerência (nivel-2-gerencia/js/indicadoresGerencia.js) montada com os
// dados do contrato de GET api/indicadores/unidade: só os itens escolhidos pelo João (6 números, 4 listas, os
// instrutores e um gráfico), sem texto explicativo na tela (a explicação fica no title), e cada "Ver todos" e cada linha
// levando à tela que já existe.
// 14/12/2026 (indicadores de negócio): o bloco antigo vira 'Operação' (4 números: a aprovação e a satisfação foram para o
// Resultado do aluno, de GET indicadores/aprovacao), a tabela vira 'Instrutores que pedem atenção' (sem Aprovação 1ª) e
// entra o filtro de categoria. Sem os métodos novos no serviço (este ctx), os blocos de aprovação e negócio não aparecem.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresGerencia}=await import('../nivel-2-gerencia/js/indicadoresGerencia.js');
const L=await import('../dev/indicadoresLocal.js');
const {hojeBrasil,somarDias}=await import('../shared/js/calendario.js');
const AGORA='2026-10-19T12:00:00';

const numero=(valor,anterior,variacao,{formato='percentual',sentido='maior',meta=null,status=null,dica=''}={})=>({valor,anterior,variacao,formato,sentido,meta,status,dica});
// O exemplo do contrato (com uma 2ª unidade, para o seletor, e um atestado vencido no "Aguardando sua decisão").
function contrato(){
 return {unidadeId:'c1',unidade:'Centro',unidades:[{id:'c1',nome:'Centro'},{id:'n1',nome:'Norte'}],dias:7,de:'2026-10-12',ate:'2026-10-18',categoria:null,
  numeros:{
   aulasRealizadas:{...numero(50,100,-50,{meta:90,status:'fora',dica:'3 de 6 aulas marcadas foram dadas. Meta 90%. Antes: 100%.'}),perdaAluno:33.3,perdaAutoescola:16.7},
   ocupacao:numero(8.2,1.7,6.5,{meta:80,status:'fora',dica:'4 aulas em 49 horários de veículo pronto. Meta 80%. Antes: 1,7%.'}),
   capacidade14Dias:{percentualVendido:1.7,limite:85,filaDias:0.9,limiteFila:21,status:'ok',dica:'2 de 120 horários dos próximos 14 dias já vendidos; 8 aulas compradas sem data (fila de 0,9 dias). Acima de 85% falta vaga.',
    categorias:[{categoria:2,percentualVendido:1.7,filaDias:0.9,status:'ok'},{categoria:1,percentualVendido:0,filaDias:null,status:'ok'}]},
   frotaDisponivel:{disponiveis:1,total:2,dica:'1 de 2 veículos prontos para aula agora (sem os da reserva).',periodo:numero(74.5,100,-25.5,{dica:'Horários da grade com o veículo pronto (sem manutenção nem bloqueio): 74,5%. Antes: 100%.'})},
   aprovacaoPrimeiraPratica:numero(50,0,50,{dica:'1 de 2 alunos aprovados na 1ª prova prática. Antes: 0%.'}),
   satisfacao:{...numero(3.5,4,-0.5,{formato:'nota',dica:'Nota média das aulas, de 1 a 5 (2 avaliações). Antes: 4,0.'}),notasBaixas:50,taxaResposta:66.7}},
  instrutores:{total:2,itens:[
   {id:'b1',nome:'Bruno Alves',utilizacao:0,aprovacaoPrimeira:null,satisfacao:null,documento:'CNH vencida',critico:true},
   {id:'a1',nome:'Carlos Mendes',utilizacao:4.1,aprovacaoPrimeira:100,satisfacao:4,documento:null,critico:false}]},
  paraResolver:{
   aulasEmRisco:{total:4,maisAntigoEm:'2026-10-20T09:00:00',itens:[{id:'v1',tipo:'veiculo',titulo:'QWE1R23',detalhe:'Em manutenção · trocar o carro',em:'2026-10-22T09:00:00',vencido:false,quantidade:2,dica:'2 aulas; a 1ª em 22/10 09:00.'},
    {id:'g9',tipo:'aula',titulo:'Maria da Silva',detalhe:'Recusada · escolher instrutor',em:'2026-10-20T09:00:00',vencido:true,quantidade:1,dica:'Aula de 20/10 09:00.'}]},
   aguardandoDecisao:{total:2,maisAntigoEm:'2026-10-17T09:00:00',itens:[{id:'s1',tipo:'atestado',titulo:'Ana Souza',detalhe:'Atestado · aceitar ou recusar',em:'2026-10-17T09:00:00',vencido:true,quantidade:null,dica:'Enviado em 17/10 09:00.'},
    {id:'k1',tipo:'contratacao',titulo:'Maria da Silva',detalhe:'Contratação · aprovar',em:'2026-10-17T10:00:00',vencido:false,quantidade:null,dica:'Pedida em 17/10 10:00.'}]},
   frota:{total:1,maisAntigoEm:'2026-10-15T09:00:00',itens:[{id:'v1',tipo:'manutencao',titulo:'QWE1R23',detalhe:'Troca da embreagem · cobrar a oficina',em:'2026-10-15T09:00:00',vencido:true,quantidade:null,dica:'Previsão de entrega era 17/10.'}]},
   documentosInstrutor:{total:1,maisAntigoEm:'2026-10-10T00:00:00',itens:[{id:'b1',tipo:'cnh',titulo:'Bruno Alves',detalhe:'CNH · pedir a nova',em:'2026-10-10T00:00:00',vencido:true,quantidade:null,dica:'CNH venceu em 10/10.'}]}},
  ocupacaoPorHora:[{hora:7,aulas:0,frota:5,capacidade:5,taxa:0},{hora:9,aulas:4,frota:5,capacidade:5,taxa:80}]};
}
// ctx de mentira: guarda cada ida para outra tela.
function contexto(dados){
 const idas=[],pedidos=[],ir=nome=>(...a)=>idas.push([nome,...a]);
 return {idas,pedidos,agora:AGORA,servico:{indicadoresUnidade:async f=>{pedidos.push(f);return typeof dados==='function'?dados(f):dados;}},
  abrir:ir('abrir'),abrirVerificacoes:ir('abrirVerificacoes'),abrirSubstituicoes:ir('abrirSubstituicoes'),abrirAgendas:ir('abrirAgendas'),
  abrirOcupacaoPorHora:ir('abrirOcupacaoPorHora'),abrirAula:ir('abrirAula'),abrirFicha:ir('abrirFicha'),abrirFichaInstrutor:ir('abrirFichaInstrutor')};
}
async function montar(dados){const host=document.createElement('div'),ctx=contexto(dados);const api=await montarIndicadoresGerencia(host,ctx);return {host,ctx,api};}
const secao=(host,chave)=>buscar(host,'[data-ind-secao="'+chave+'"]');
const cartao=(host,chave)=>buscar(host,'[data-ind-numero="'+chave+'"]');
const lista=(host,chave)=>buscar(host,'[data-ind-lista="'+chave+'"]');
const txt=(raiz,sel)=>buscar(raiz,sel)?.textContent;
const dicas=o=>Object.entries(o||{}).flatMap(([k,v])=>k==='dica'&&v?[v]:v&&typeof v==='object'?dicas(v):[]);

test('Gerência: só os itens escolhidos (4 números, 4 listas, instrutores e 1 gráfico), sem texto explicativo na tela',async()=>{
 const d=contrato(),{host,api}=await montar(d);
 assert.equal(api.raiz.dataset.indEstado,'pronto');
 assert.deepEqual(todos(host,'[data-ind-secao]').map(s=>s.dataset.indSecao),['resultado','paraResolver','instrutores','ocupacaoPorHora']);
 assert.deepEqual(todos(host,'.ind-num').map(c=>[c.dataset.indNumero,txt(c,'.ind-num-rot')]),[['aulasRealizadas','Aulas realizadas'],['ocupacao','Ocupação'],['capacidade14Dias','Capacidade 14 dias'],['frotaDisponivel','Frota disponível']]);
 assert.equal(txt(secao(host,'resultado'),'.ind-secao-titulo'),'Operação');assert.equal(txt(secao(host,'instrutores'),'.ind-secao-titulo'),'Instrutores que pedem atenção');
 assert.deepEqual(todos(host,'.ind-lista').map(l=>[l.dataset.indLista,txt(l,'.ind-lista-titulo')]),[['aulasEmRisco','Aulas em risco · 7 dias'],['aguardandoDecisao','Aguardando sua decisão'],['frota','Pendências da frota'],['documentosInstrutor','Documentos de instrutor']]);
 assert.equal(todos(host,'.ind-grafico').length,1);
 // Filtros: a unidade, a categoria e o período (sem datas escritas).
 assert.equal(todos(host,'select').length,3);assert.equal(buscar(host,'[data-ind-categoria]').value,'');assert.equal(buscar(host,'[data-ind-unidade]').value,'c1');assert.equal(todos(buscar(host,'[data-ind-periodo]'),'option').length,3);
 // Nada de texto explicativo: as dicas da API só no title; sem códigos, notas de regra, datas comparadas nem "Rede".
 const tela=host.textContent;
 for(const dica of dicas(d))assert.ok(!tela.includes(dica),'dica escrita na tela: '+dica);
 assert.doesNotMatch(tela,/\bM\d|SUB\s?\d|PROC\s?\d|meta a definir|sem dado|Rede|\bvs\b|Antes:|2026-10|12\/10|18\/10|\d{2}\/\d{2}\s*[–-]\s*\d{2}\/\d{2}/);
 assert.equal(cartao(host,'aulasRealizadas').title,d.numeros.aulasRealizadas.dica);
 assert.equal(txt(lista(host,'frota'),'.ind-lista-titulo')&&buscar(lista(host,'frota'),'.ind-lista-titulo').title,'Alertas do checklist, manutenções abertas e preventivas vencendo.');
});

test('Gerência: cada número com valor, seta, status com palavra e meta; perdas na linha curta; o resto no title',async()=>{
 const {host}=await montar(contrato());
 const ar=cartao(host,'aulasRealizadas');
 assert.equal(txt(ar,'.ind-num-val'),'50%');assert.equal(txt(ar,'.ind-delta'),'−50 p.p.');assert.ok(buscar(ar,'.ind-delta').classList.contains('ind-pior'));
 assert.equal(txt(ar,'.ind-status'),'Fora');assert.ok(buscar(ar,'.ind-status').classList.contains('ind-crit'));assert.equal(txt(ar,'.ind-num-meta'),'meta 90%');
 assert.equal(txt(ar,'.ind-num-extra'),'Perda do aluno 33,3% · da autoescola 16,7%');
 assert.equal(todos(host,'.ind-num-extra').length,1);
 const oc=cartao(host,'ocupacao');assert.equal(txt(oc,'.ind-num-val'),'8,2%');assert.equal(txt(oc,'.ind-delta'),'+6,5 p.p.');assert.equal(txt(oc,'.ind-num-meta'),'meta 80%');
 // Capacidade: % vendida, limite e status, sem seta; a fila e cada categoria só no title.
 const cap=cartao(host,'capacidade14Dias');
 assert.equal(txt(cap,'.ind-num-val'),'1,7% vendida');assert.equal(buscar(cap,'.ind-delta'),null);assert.equal(txt(cap,'.ind-status'),'No alvo');assert.equal(txt(cap,'.ind-num-meta'),'limite 85%');
 assert.match(cap.title,/fila de 0,9 dias\)/);assert.match(cap.title,/Por categoria: B 1,7% \(fila de 0,9 dias\); A 0% \(sem horário livre\)\./);
 // Frota: "1 de 2" agora; a seta é a do período.
 const fr=cartao(host,'frotaDisponivel');assert.equal(txt(fr,'.ind-num-val'),'1de 2 carros');assert.equal(txt(fr,'.ind-delta'),'−25,5 p.p.');assert.equal(buscar(fr,'.ind-status'),null);
 assert.match(fr.title,/^1 de 2 veículos prontos.*Horários da grade/);
 assert.equal(cartao(host,'aprovacaoPrimeiraPratica'),null);assert.equal(cartao(host,'satisfacao'),null);
});

test('Gerência: Para resolver com contagem, o mais antigo, até 3 linhas e as idas para as telas que já existem',async()=>{
 const {host,ctx}=await montar(contrato()),hoje=AGORA.slice(0,10),fim=somarDias(hoje,6);
 const risco=lista(host,'aulasEmRisco');
 assert.equal(txt(risco,'.ind-lista-qtd'),'4');assert.equal(txt(risco,'.ind-lista-sub'),'a 1ª amanhã às 09:00');
 const [carro,aula]=todos(risco,'.ind-item');assert.equal(carro.dataset.indTipo,'veiculo');assert.equal(txt(carro,'.ind-tag'),'2 aulas');
 assert.ok(buscar(aula,'.ind-tag').classList.contains('ind-crit'));
 buscar(carro,'button').click();buscar(aula,'button').click();buscar(risco,'.ind-lista-ver').click();
 // 15/12/2026: a agenda já no carro (o carro em manutenção, com a placa) e na unidade do painel.
 assert.deepEqual(ctx.idas.splice(0),[['abrirAgendas',{inicio:'2026-10-22',fim,unidade:'Centro',veiculoId:'v1',placa:'QWE1R23'}],['abrirAula','g9'],['abrirAgendas',{inicio:hoje,fim,unidade:'Centro'}]]);
 // Aguardando: o atestado abre as verificações; a contratação (sem tela) fica sem clique; "Ver todos" vai ao Início
 // (15/12/2026: já na faixa "Precisa de você").
 const dec=lista(host,'aguardandoDecisao'),[atestado,contratacao]=todos(dec,'.ind-item');
 assert.equal(txt(dec,'.ind-lista-sub'),'mais antigo há 2 d');assert.equal(txt(atestado,'.ind-tag'),'Vencido');
 assert.equal(buscar(contratacao,'button'),null);assert.ok(buscar(contratacao,'.ind-item-linha'));assert.equal(txt(contratacao,'strong'),'Maria da Silva');
 buscar(atestado,'button').click();buscar(dec,'.ind-lista-ver').click();
 assert.deepEqual(ctx.idas.splice(0),[['abrirVerificacoes'],['abrir','visao-geral','[data-bi-acao]']]);
 // Frota: manutenção atrasada; vai às manutenções dos veículos.
 const frota=lista(host,'frota');assert.equal(txt(frota,'.ind-lista-sub'),'mais antiga há 4 d');assert.equal(txt(frota,'.ind-tag'),'Atrasada');
 buscar(frota,'.ind-item-abrir').click();buscar(frota,'.ind-lista-ver').click();
 assert.deepEqual(ctx.idas.splice(0),[['abrir','recursos','[data-op-manutencoes]'],['abrir','recursos','[data-op-manutencoes]']]);
 // Documentos: vencido; a linha abre a ficha do instrutor e "Ver todos", a lista de instrutores.
 const doc=lista(host,'documentosInstrutor');assert.equal(txt(doc,'.ind-lista-sub'),'o 1º venceu há 9 d');assert.equal(txt(doc,'.ind-tag'),'Vencido');
 buscar(doc,'.ind-item-abrir').click();buscar(doc,'.ind-lista-ver').click();
 assert.deepEqual(ctx.idas.splice(0),[['abrirFichaInstrutor','b1',{bloco:'documentos'}],['abrir','instrutores']]);
});

test('Gerência: instrutores (os da API, o documento vencido com ícone e palavra) e o gráfico único de ocupação por hora',async()=>{
 const {host,ctx}=await montar(contrato());
 const ins=secao(host,'instrutores'),linhas=todos(ins,'tr').slice(1);
 assert.deepEqual(todos(ins,'th').map(t=>t.textContent),['Instrutor','Utilização','Satisfação','Ações']);
 assert.ok(todos(ins,'th').slice(1,3).every(t=>t.title));
 assert.deepEqual(linhas.map(l=>todos(l,'td').slice(1,3).map(c=>c.textContent)),[['0%','—'],['4,1%','4,0']]);
 const tag=buscar(linhas[0],'[data-ind-documento]');assert.equal(tag.textContent,'CNH vencida');assert.ok(tag.classList.contains('ind-crit'));
 assert.equal(buscar(linhas[1],'[data-ind-documento]'),null);
 buscar(linhas[1],'button').click();buscar(ins,'.ind-link').click();
 assert.deepEqual(ctx.idas.splice(0),[['abrirFichaInstrutor','a1',{bloco:'desempenho',inicio:'2026-10-12',fim:'2026-10-18'}],['abrir','instrutores']]);
 const g=buscar(host,'.ind-grafico'),barras=todos(g,'.ind-barra');
 assert.equal(txt(g,'.ind-grafico-titulo'),'Ocupação por hora do dia');assert.equal(txt(g,'.ind-grafico-leg'),'meta 80%');
 assert.equal(barras.length,2);assert.equal(barras[1].title,'9h–10h · 80% · 4 aulas de 5 na frota');assert.equal(buscar(barras[1],'i').dataset.v,'80');
 assert.equal(buscar(g,'.ind-barras-ref').getAttribute('style'),'--v:80');
 assert.equal(buscar(g,'.ind-barras-area').getAttribute('aria-label'),'Ocupação por hora, de 7h a 10h. Pico às 9h, 80%. Mais vazias: 7h (0%), 9h (80%).');
 const link=buscar(g,'.ind-link');assert.equal(link.textContent,'Ver relatório');link.click();assert.deepEqual(ctx.idas.splice(0),[['abrirOcupacaoPorHora',{unidade:'Centro',inicio:'2026-10-12',fim:'2026-10-18'}]]);
});

test('Gerência: lista sem permissão some (e a seção some sem nenhuma); troca de período e de unidade relê',async()=>{
 const d=contrato();d.paraResolver.aulasEmRisco=null;d.paraResolver.aguardandoDecisao=null;
 let r=await montar(d);
 assert.deepEqual(todos(r.host,'.ind-lista').map(l=>l.dataset.indLista),['frota','documentosInstrutor']);
 const sem=contrato();sem.paraResolver={aulasEmRisco:null,aguardandoDecisao:null,frota:null,documentosInstrutor:null};
 r=await montar(sem);assert.equal(secao(r.host,'paraResolver'),null);assert.equal(todos(r.host,'.ind-num').length,4);
 // Lista vazia: 0, "Nada pendente" e sem "Ver todos".
 const vazia=contrato();vazia.paraResolver.frota={total:0,maisAntigoEm:null,itens:[]};
 r=await montar(vazia);const frota=lista(r.host,'frota');assert.equal(txt(frota,'.ind-lista-sub'),'Nada pendente');assert.equal(buscar(frota,'.ind-lista-ver'),null);
 r=await montar(f=>({...contrato(),dias:f.dias??30}));
 assert.deepEqual(r.ctx.pedidos.at(-1),{dias:30});
 buscar(r.host,'[data-ind-periodo]').escolher('90');await esperar();assert.equal(r.ctx.pedidos.at(-1).dias,90);
 buscar(r.host,'[data-ind-unidade]').escolher('n1');await esperar();assert.deepEqual(r.ctx.pedidos.at(-1),{dias:90,unidadeId:'n1'});
});

test('Gerência: com os dados do laboratório (modo local), o mesmo desenho; sem a rota, o aviso',async()=>{
 const {host}=await montar(f=>L.indicadoresUnidadeLocal(f));
 assert.equal(todos(host,'.ind-num').length,4);assert.equal(todos(host,'.ind-lista').length,4);
 assert.ok(todos(host,'.ind-lista').every(l=>todos(l,'.ind-item').length<=3));
 assert.equal(todos(secao(host,'instrutores'),'tr').length,6);assert.equal(todos(host,'.ind-barra').length,16);assert.equal(todos(host,'.ind-grafico').length,1);
 const r=await montar(null);assert.equal(r.api.raiz.dataset.indEstado,'indisponivel');
});

// 07/12/2026 (indicadores): com o alunoId da API, a contratação (sem tela própria) abre a ficha do aluno; o atestado segue
// para as verificações.
test('Gerência: contratação com alunoId abre a ficha do aluno',async()=>{
 const d=contrato();for(const i of d.paraResolver.aguardandoDecisao.itens)i.alunoId='al-'+i.id;
 const {host,ctx}=await montar(d);
 const [atestado,contratacao]=todos(lista(host,'aguardandoDecisao'),'.ind-item');
 assert.ok(buscar(contratacao,'button'));buscar(contratacao,'button').click();buscar(atestado,'button').click();
 assert.deepEqual(ctx.idas.splice(0),[['abrirFicha','al-k1','cadastro',{bloco:'contratacao'}],['abrirVerificacoes']]);
 // 07/12/2026 (indicadores): sem "consultar" (a tela de Alunos, que a ficha pede), a contratação fica sem clique.
 const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js'),todas=permissoesDoPerfil('gerencia');assert.ok(todas.includes('consultar'));
 const sem=document.createElement('div'),c2={...contexto(d),op:{nivel:2,permissoes:todas.filter(p=>p!=='consultar')}};await montarIndicadoresGerencia(sem,c2);
 const [at2,ct2]=todos(lista(sem,'aguardandoDecisao'),'.ind-item');
 assert.equal(buscar(ct2,'button'),null);assert.ok(buscar(ct2,'.ind-item-linha'));buscar(at2,'button').click();
 assert.deepEqual(c2.idas,[['abrirVerificacoes']]);
 const com=document.createElement('div'),c3={...contexto(d),op:{nivel:2,permissoes:todas}};await montarIndicadoresGerencia(com,c3);
 buscar(todos(lista(com,'aguardandoDecisao'),'.ind-item')[1],'button').click();assert.deepEqual(c3.idas,[['abrirFicha','al-k1','cadastro',{bloco:'contratacao'}]]);
});
