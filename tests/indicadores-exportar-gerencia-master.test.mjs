// 15/12/2026 (pedido do João: "quero que tenha como exportar os dados: um botão de baixar em cada indicador com os dados
// usados para fazer os indicadores"): Gerência e Master. Com os dados do laboratório, um botão de baixar em cada indicador
// do contrato que o perfil vê, cada um com a chave e o grupo certos e o filtro do painel na hora do clique (período,
// categoria e unidade); no Master, a rede sem unidade e o ranking e os carros com a unidade escolhida no bloco. O clique
// no botão não abre o cartão; o erro vai para ctx.notificar sem quebrar o painel; sem exportarIndicador, sem botão.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const {montarIndicadoresGerencia}=await import('../nivel-2-gerencia/js/indicadoresGerencia.js');
const {montarIndicadoresMaster}=await import('../nivel-3-master/js/indicadoresMaster.js');
const L=await import('../dev/indicadoresLocal.js');
const AGORA='2026-12-14T12:00:00';
const gerente={nivel:2,permissoes:['relatorios','consultar']},master={nivel:3,permissoes:['relatorios','consultar']};

// As chaves do contrato que cada tela mostra (grupo/chave), na ordem em que aparecem.
const GERENCIA=['aprovacao/aprovacaoPratica','aprovacao/aprovacaoTeorica','aprovacao/custoReprovacao','aprovacao/satisfacaoLiquida','aprovacao/rankingInstrutores',
 'negocio/conversao','negocio/abono','negocio/contratosVencendo','negocio/alunosEsperando','negocio/conversaoPorPessoa','negocio/abonoPorPessoa','negocio/contratosVencendo',
 'unidade/aulasRealizadas','unidade/ocupacao','unidade/capacidade14Dias','unidade/frotaDisponivel',
 'unidade/aulasEmRisco','unidade/aguardandoDecisao','unidade/frota','unidade/documentosInstrutor','unidade/instrutores','carros/carros','unidade/ocupacaoPorHora'];
const MASTER=['aprovacao/placarResultado','aprovacao/rankingInstrutores','negocio/placarNegocio',
 'rede/aulasRealizadas','rede/ocupacao','rede/novosAlunos','rede/tempoAteHabilitar','rede/placar','carros/carros'];

// O serviço do laboratório com o exportarIndicador gravando cada pedido (e devolvendo um DTO pequeno); o download é
// trocado por ctx.salvarExportacao (nada sai para o disco).
function contexto(op,{falhar=false}={}){
 const base=L.indicadoresLocal(op),pedidos=[],salvos=[],avisos=[],idas=[];
 const servico={...base,async exportarIndicador(grupo,chave,f){pedidos.push({grupo,chave,filtro:{...f}});if(falhar)throw new Error('Falhou a exportação.');
  return {chave,titulo:chave,criterio:'',escopo:'Unidade Cobilândia',de:'2026-11-14',ate:'2026-12-13',colunas:[{nome:'Período',tipo:'texto'}],linhas:[['Atual']]};}};
 return {pedidos,salvos,avisos,idas,agora:AGORA,op,servico,notificar:t=>avisos.push(t),salvarExportacao:async(r,m)=>{salvos.push(m.nomeArquivo);return {nome:m.nomeArquivo};},
  abrirRelatorio:(...a)=>idas.push(['abrirRelatorio',...a]),abrirOcupacaoPorHora:(...a)=>idas.push(['abrirOcupacaoPorHora',...a])};
}
const botoes=host=>todos(host,'[data-ind-baixar]');
const rotulo=b=>b.getAttribute('aria-label');
// Clica no botão como o navegador (o evento com stopPropagation) e espera a promessa.
async function clicar(b){const e={type:'click',target:b,parado:false,stopPropagation(){this.parado=true;},preventDefault(){}};await b.onclick(e);return e;}
async function baixarTodos(host,ctx){for(const b of botoes(host))await clicar(b);return ctx.pedidos.map(p=>p.grupo+'/'+p.chave);}

test('Gerência: um botão de baixar por indicador, com a chave do contrato e o filtro do painel',async()=>{
 const host=document.createElement('div'),ctx=contexto(gerente),api=await montarIndicadoresGerencia(host,ctx);
 const bs=botoes(host);
 assert.equal(bs.length,GERENCIA.length);
 for(const b of bs){assert.match(rotulo(b),/^Baixar dados: .+/);assert.equal(b.title,'Baixar os dados deste indicador (Excel)');assert.equal(b.type,'button');}
 // Troca o período e a categoria: o filtro vai como está no painel na hora do clique, com a unidade do painel.
 buscar(host,'[data-ind-periodo]').escolher('7');await esperar(10);
 buscar(host,'[data-ind-categoria]').escolher('2');await esperar(10);
 assert.deepEqual(await baixarTodos(host,ctx),GERENCIA);
 const unidadeId=api.dados().unidadeId;assert.ok(unidadeId);
 for(const p of ctx.pedidos)assert.deepEqual(p.filtro,{dias:7,categoria:2,unidadeId},p.grupo+'/'+p.chave);
 // O nome do arquivo leva a unidade do painel.
 assert.ok(ctx.salvos.every(n=>/-cobilandia-2026-11-14-a-2026-12-13\.xlsx$/.test(n)),ctx.salvos.join());
 assert.deepEqual(ctx.avisos,[]);
 // Os rótulos são os dos indicadores (o aria-label fala o que baixa).
 const rotulos=botoes(host).map(rotulo);
 for(const r of ['Aulas realizadas','Ocupação','Capacidade 14 dias','Frota disponível','Aulas em risco · 7 dias','Aguardando sua decisão','Pendências da frota','Documentos de instrutor',
  'Instrutores que pedem atenção','Ocupação por hora do dia','Aprovação 1ª prática','Aprovação 1ª teórica','Custo da reprovação','Satisfação líquida','Instrutores por aprovação',
  'Conversão de mais aulas','Aula sem receita','Contratos vencendo com saldo','Alunos esperando a equipe','Conversão por atendente','Aula sem receita por quem decidiu','Carros'])
  assert.ok(rotulos.includes('Baixar dados: '+r),r);
});

test('Gerência: o botão fica no lugar do indicador (cartão, lista, cabeçalho da seção e legenda do gráfico)',async()=>{
 const host=document.createElement('div'),ctx=contexto(gerente);await montarIndicadoresGerencia(host,ctx);
 const no=(sel)=>buscar(host,sel);
 for(const c of ['aulasRealizadas','ocupacao','capacidade14Dias','frotaDisponivel','aprovacaoPratica','aprovacaoTeorica','custoReprovacao','satisfacaoLiquida','conversao','abono','contratosVencendo','alunosEsperando'])
  assert.equal(todos(no('[data-ind-numero="'+c+'"]'),'[data-ind-baixar]').length,1,c);
 for(const c of ['aulasEmRisco','aguardandoDecisao','frota','documentosInstrutor','contratosVencendo'])assert.equal(todos(no('[data-ind-lista="'+c+'"]'),'[data-ind-baixar]').length,1,c);
 for(const c of ['instrutores','rankingInstrutores','conversaoPorPessoa','abonoPorPessoa','carros'])assert.ok(buscar(buscar(no('[data-ind-secao="'+c+'"]'),'.ind-secao-cab'),'[data-ind-baixar]'),c);
 // No gráfico, o botão é o último da legenda (depois do "Ver relatório").
 const cab=buscar(no('[data-ind-grafico="ocupacaoPorHora"]'),'.ind-grafico-cab');
 assert.ok('indBaixar' in cab.children.at(-1).dataset);assert.ok(todos(cab,'.ind-link').length>=1);
});

test('Gerência: o clique no botão não abre o cartão; o erro vira aviso e o painel continua',async()=>{
 const host=document.createElement('div'),ctx=contexto(gerente,{falhar:true});await montarIndicadoresGerencia(host,ctx);
 const cartao=buscar(host,'[data-ind-numero="aulasRealizadas"]'),b=buscar(cartao,'[data-ind-baixar]');
 assert.ok(cartao.classList.contains('ind-abre'));
 const e=await clicar(b);
 assert.equal(e.parado,true);assert.deepEqual(ctx.idas,[]);
 assert.deepEqual(ctx.avisos,['Falhou a exportação.']);assert.equal(b.disabled,false);assert.equal(b.getAttribute('aria-busy'),null);
 assert.equal(host.indicadores.raiz.dataset.indEstado,'pronto');
});

test('Gerência sem exportarIndicador no serviço: nenhum botão',async()=>{
 const host=document.createElement('div'),{exportarIndicador,...servico}=L.indicadoresLocal(gerente);
 await montarIndicadoresGerencia(host,{agora:AGORA,op:gerente,servico});
 assert.ok(buscar(host,'[data-ind-numero="aulasRealizadas"]'));assert.equal(botoes(host).length,0);
});

test('Master: a rede, os placares, o ranking e os carros, com o filtro da rede e a unidade escolhida no bloco',async()=>{
 const host=document.createElement('div'),ctx=contexto(master);await montarIndicadoresMaster(host,ctx);
 assert.equal(botoes(host).length,MASTER.length);
 buscar(host,'[data-ind-periodo]').escolher('90');await esperar(10);
 buscar(host,'[data-ind-categoria]').escolher('1');await esperar(10);
 assert.deepEqual(await baixarTodos(host,ctx),MASTER);
 // Sem unidade: a rede e os blocos em "Todas as unidades".
 for(const p of ctx.pedidos)assert.deepEqual(p.filtro,{dias:90,categoria:1},p.grupo+'/'+p.chave);
 assert.ok(buscar(buscar(buscar(host,'[data-ind-secao="placar"]'),'.ind-secao-cab'),'[data-ind-baixar]'));
 // Uma unidade escolhida no ranking e nos carros: o botão leva a escolhida.
 const rk=buscar(host,'[data-ind-secao="rankingInstrutores"]'),fr=buscar(rk,'[data-ind-ranking-unidade]'),outra=todos(fr,'option')[1].value;
 fr.escolher(outra);await esperar(10);
 const cr=buscar(host,'[data-ind-secao="carros"]'),fc=buscar(cr,'[data-ind-carros-filtro="unidade"]'),outraCarro=todos(fc,'option')[1].value;
 fc.escolher(outraCarro);await esperar(10);
 ctx.pedidos.length=0;
 await clicar(buscar(buscar(rk,'.ind-secao-cab'),'[data-ind-baixar]'));await clicar(buscar(buscar(cr,'.ind-secao-cab'),'[data-ind-baixar]'));
 assert.deepEqual(ctx.pedidos,[{grupo:'aprovacao',chave:'rankingInstrutores',filtro:{dias:90,categoria:1,unidadeId:outra}},{grupo:'carros',chave:'carros',filtro:{dias:90,categoria:1,unidadeId:outraCarro}}]);
 // De volta a "Todas as unidades" no ranking: sem unidade.
 fr.escolher('');await esperar(10);ctx.pedidos.length=0;
 await clicar(buscar(buscar(rk,'.ind-secao-cab'),'[data-ind-baixar]'));
 assert.deepEqual(ctx.pedidos[0].filtro,{dias:90,categoria:1});
});

test('Master numa unidade: o painel da unidade baixa pelos endpoints da unidade, com a unidade aberta',async()=>{
 const host=document.createElement('div'),ctx=contexto(master);await montarIndicadoresMaster(host,ctx);
 const b=buscar(host,'[data-ind-abrir-unidade]'),unidadeId=b.dataset.indAbrirUnidade;b.click();await esperar(30);
 assert.ok(buscar(host,'.ind-voltar'));
 assert.equal(botoes(host).length,GERENCIA.length);
 ctx.pedidos.length=0;
 assert.deepEqual(await baixarTodos(host,ctx),GERENCIA);
 for(const p of ctx.pedidos)assert.equal(p.filtro.unidadeId,unidadeId,p.grupo+'/'+p.chave);
 assert.ok(!ctx.pedidos.some(p=>p.grupo==='rede'));
});
