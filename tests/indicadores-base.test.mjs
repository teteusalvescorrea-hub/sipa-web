// 06/12/2026 (indicadores): a base comum das telas de indicadores: os textos (valor, unidade, variação, status e prazos),
// os componentes (cartão de número, lista "Para resolver", tabela, gráfico, seletores e estados) num DOM mínimo, a casca
// (carregando, pronto, erro, rota ausente e troca de período), os serviços das 4 rotas (fetch simulado), os dados
// fictícios do modo local e a ligação nos menus dos 4 perfis.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {instalarDom,instalarFetch,rota,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const rede=instalarFetch();
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const F=await import('../shared/components/indicadores/formato.js');
const C=await import('../shared/components/indicadores/index.js');
const L=await import('../dev/indicadoresLocal.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {criarServicoInstrutor}=await import('../instrutor/js/services/instrutorIntegrado.js');
const AGORA='2026-10-19T12:00:00';

test('formato: valor, unidade, variação pelo sentido, status com palavra e meta',()=>{
 assert.equal(F.formatarValor(88,'percentual'),'88');assert.equal(F.formatarValor(8.24,'percentual'),'8,2');
 assert.equal(F.formatarValor(4.6,'nota'),'4,6');assert.equal(F.formatarValor(4,'nota'),'4,0');
 assert.equal(F.formatarValor(3420,'numero'),'3.420');assert.equal(F.formatarValor(null,'percentual'),'—');
 assert.equal(F.textoNumero(50,'percentual'),'50%');assert.equal(F.textoNumero(2.5,'dias'),'2,5 dias');assert.equal(F.textoNumero(1,'dias'),'1 dia');assert.equal(F.textoNumero(4.6,'nota'),'4,6 de 5');
 assert.deepEqual(F.variacao({valor:88,variacao:1.5,formato:'percentual',sentido:'maior'}),{direcao:'sobe',classe:'melhor',texto:'+1,5 p.p.'});
 assert.deepEqual(F.variacao({valor:50,variacao:-50,formato:'percentual',sentido:'maior'}),{direcao:'desce',classe:'pior',texto:'−50 p.p.'});
 // Tempo até habilitar: cair é melhor.
 assert.deepEqual(F.variacao({valor:62,variacao:-4,formato:'dias',sentido:'menor'}),{direcao:'desce',classe:'melhor',texto:'−4 dias'});
 assert.equal(F.variacao({valor:4.6,variacao:0.02,formato:'nota'}).texto,'estável');
 assert.equal(F.variacao({valor:2,variacao:null}),null);assert.equal(F.variacao({valor:null,variacao:1}),null);
 assert.deepEqual([F.statusDo('ok').texto,F.statusDo('atencao').texto,F.statusDo('fora').texto,F.statusDo(null)],['No alvo','Atenção','Fora',null]);
 assert.equal(F.textoMeta({meta:90,formato:'percentual'}),'meta 90%');assert.equal(F.textoMeta({meta:85,formato:'percentual'},'limite'),'limite 85%');assert.equal(F.textoMeta({meta:null}),'');
 assert.deepEqual(F.PERIODOS,[7,30,90]);assert.equal(F.textoPeriodo(30),'Últimos 30 dias');
});

test('formato: prazos das listas em hora de Brasília (mais antigo, próximo e cada item)',()=>{
 assert.equal(F.tempoRelativo('2026-10-19T09:00:00',AGORA),'há 3 h');
 assert.equal(F.tempoRelativo('2026-10-17T09:00:00',AGORA),'há 2 d');
 assert.equal(F.tempoRelativo('2026-10-28',AGORA),'em 8 d');
 assert.equal(F.tempoRelativo('2026-10-19T11:59:40',AGORA),'agora');
 assert.equal(F.quando('2026-10-19T15:00:00',AGORA),'hoje às 15:00');assert.equal(F.quando('2026-10-20T09:00:00',AGORA),'amanhã às 09:00');assert.equal(F.quando('2026-10-22T00:00:00',AGORA),'22/10');
 assert.equal(F.textoMaisAntigo({total:6,maisAntigoEm:'2026-10-17T09:00:00'},{agora:AGORA}),'mais antigo há 2 d');
 assert.equal(F.textoMaisAntigo({total:4,maisAntigoEm:'2026-10-19T15:00:00'},{agora:AGORA}),'a 1ª hoje às 15:00');
 assert.equal(F.textoMaisAntigo({total:0,maisAntigoEm:null}),'');
 assert.deepEqual(F.prazoDoItem({quantidade:5,vencido:true,dica:'d'},{agora:AGORA}),{texto:'5 aulas',classe:'crit',dica:'d'});
 assert.deepEqual(F.prazoDoItem({vencido:true,em:'2026-10-10T00:00:00'},{agora:AGORA,vencido:'Atrasada'}),{texto:'Atrasada',classe:'crit',dica:''});
 assert.deepEqual(F.prazoDoItem({em:'2026-10-28T00:00:00'},{agora:AGORA}),{texto:'em 8 d',classe:'warn',dica:''});
 assert.deepEqual(F.prazoDoItem({em:'2026-10-17T09:00:00'},{agora:AGORA}),{texto:'há 2 d',classe:'',dica:''});
});

test('cartão de número: rótulo, valor, seta, status com palavra, meta e explicação só no title',()=>{
 const n={valor:88,anterior:86.5,variacao:1.5,formato:'percentual',sentido:'maior',meta:90,status:'atencao',dica:'3.010 de 3.420 aulas. Meta 90%.'};
 const c=C.cartaoNumero(n,{rotulo:'Aulas realizadas',chave:'aulasRealizadas',extra:['Perda do aluno ',C.negrito('8,9%')]});
 assert.equal(c.title,n.dica);assert.equal(c.dataset.indNumero,'aulasRealizadas');
 assert.equal(buscar(c,'.ind-num-rot').textContent,'Aulas realizadas');assert.equal(buscar(c,'.ind-num-val').textContent,'88%');
 const delta=buscar(c,'.ind-delta');assert.ok(delta.classList.contains('ind-sobe')&&delta.classList.contains('ind-melhor'));assert.equal(delta.textContent,'+1,5 p.p.');
 const st=buscar(c,'.ind-status');assert.equal(st.textContent,'Atenção');assert.ok(st.classList.contains('ind-warn'));
 assert.equal(buscar(c,'.ind-num-meta').textContent,'meta 90%');assert.equal(buscar(c,'.ind-num-extra').textContent,'Perda do aluno 8,9%');
 // Sem valor: "—", sem unidade, sem seta e sem status.
 const vazio=C.cartaoNumero({valor:null,anterior:null,variacao:null,formato:'nota',meta:null,status:null,dica:'As notas ficam com a autoescola.'},{rotulo:'Minha satisfação'});
 assert.equal(buscar(vazio,'.ind-num-val').textContent,'—');assert.equal(buscar(vazio,'.ind-num-linha'),null);
 // Troca do valor e da unidade (frota) e do prefixo da meta (capacidade).
 const frota=C.cartaoNumero({valor:96.4,variacao:-1.6,formato:'percentual',sentido:'maior'},{rotulo:'Frota disponível',valorTexto:'13',unidade:'de 14'});
 assert.equal(buscar(frota,'.ind-num-val').textContent,'13de 14');assert.equal(buscar(frota,'.ind-delta').textContent,'−1,6 p.p.');
 const cap=C.cartaoNumero({valor:84,formato:'percentual',meta:85,status:'atencao'},{rotulo:'Capacidade 14 dias',unidade:'% vendida',prefixoMeta:'limite'});
 assert.equal(buscar(cap,'.ind-num-meta').textContent,'limite 85%');
 assert.equal(C.gradeNumeros([c,vazio],{colunas:4}).className,'ind-numeros ind-numeros-4');
});

test('lista "Para resolver": contagem, mais antigo, até 3 linhas, prazo com ícone e "Ver todos"',()=>{
 assert.equal(C.blocoLista(null,{titulo:'Sem permissão'}),null);
 const abertos=[],vistos=[];
 const l=C.blocoLista({total:12,maisAntigoEm:'2026-10-19T15:00:00',itens:[
  {id:'v1',tipo:'veiculo',titulo:'RQE4B21',detalhe:'Em manutenção · trocar o carro',em:'2026-10-19T15:00:00',vencido:true,quantidade:5,dica:'5 aulas; a 1ª hoje às 15:00.'},
  {id:'m1',tipo:'instrutor',titulo:'Paulo',detalhe:'Sem credenciamento · trocar instrutor',em:'2026-10-20T09:00:00',vencido:false,quantidade:4,dica:''},
  {id:'v2',tipo:'veiculo',titulo:'RQK7D18',detalhe:'Alerta no checklist · liberar ou trocar',em:'2026-10-21T09:00:00',vencido:false,quantidade:3,dica:''},
  {id:'v3',tipo:'veiculo',titulo:'Quarto',detalhe:'x',em:'2026-10-22T09:00:00',vencido:false,quantidade:1,dica:''}]},
  {titulo:'Aulas em risco · 7 dias',chave:'aulasEmRisco',agora:AGORA,aoVerTodos:()=>vistos.push(1),aoAbrirItem:i=>abertos.push(i.id)});
 assert.equal(l.dataset.indLista,'aulasEmRisco');assert.equal(buscar(l,'.ind-lista-qtd').textContent,'12');
 assert.equal(buscar(l,'.ind-lista-sub').textContent,'a 1ª hoje às 15:00');
 const itens=todos(l,'.ind-item');assert.equal(itens.length,3);
 assert.equal(itens[0].dataset.indItem,'v1');assert.equal(buscar(itens[0],'strong').textContent,'RQE4B21');
 const tag=buscar(itens[0],'.ind-tag');assert.equal(tag.textContent,'5 aulas');assert.ok(tag.classList.contains('ind-crit'));
 buscar(itens[1],'button').click();assert.deepEqual(abertos,['m1']);
 const ver=buscar(l,'.ind-lista-ver');assert.equal(ver.textContent,'Ver todos');ver.click();assert.equal(vistos.length,1);
 // Vazia: 0, "Nada pendente" e nenhuma linha; sem aoVerTodos, sem o link.
 const vazia=C.blocoLista({total:0,maisAntigoEm:null,itens:[]},{titulo:'Exames'});
 assert.equal(buscar(vazia,'.ind-lista-qtd').className,'ind-lista-qtd ind-zero');assert.equal(buscar(vazia,'.ind-lista-sub').textContent,'Nada pendente');
 assert.equal(buscar(vazia,'.ind-lista-itens'),null);assert.equal(buscar(vazia,'.ind-lista-ver'),null);
 // Item reescrito pela tela (meta livre).
 const outro=C.blocoLista({total:1,maisAntigoEm:'2026-10-09T00:00:00',itens:[{id:'a1',titulo:'Maria',detalhe:'Nunca agendou · saldo 10 (B)',em:'2026-10-09T00:00:00'}]},{titulo:'Parados',item:i=>({meta:'saldo 10'}),agora:AGORA});
 assert.equal(buscar(outro,'.ind-item-meta').textContent,'saldo 10');assert.equal(buscar(outro,'.ind-lista-sub').textContent,'mais antigo há 10 d');
 assert.equal(C.gradeListas([null,null]),null);assert.equal(C.gradeListas([l,null,vazia],{auto:true}).children.length,2);
});

test('tabela (placar): destaque com ícone e texto para o leitor de tela, "—" sem valor; legenda',()=>{
 const t=C.tabela({rotulo:'Placar das unidades',colunas:[{rotulo:'Unidade',esquerda:true},{rotulo:'Realizadas',dica:'Aulas dadas ÷ marcadas.'}],linhas:[
  {chave:'c1',celulas:['Centro',{texto:'50%',destaque:'pior'}]},{classe:'ind-rede',celulas:['Rede',{texto:null}]}]});
 assert.equal(t.getAttribute('role'),'region');assert.equal(t.tabIndex,0);
 assert.equal(todos(t,'th')[1].title,'Aulas dadas ÷ marcadas.');
 const td=todos(t,'td');assert.ok(td[1].classList.contains('ind-pior'));assert.equal(td[1].textContent,'50% (abaixo da rede)');assert.equal(td[3].textContent,'—');
 assert.equal(todos(t,'tr')[2].className,'ind-rede');
 assert.equal(C.legendaDestaque().textContent,'Melhor que a redePior que a rede');
});

test('gráfico de barras: uma barra por ponto, linha de referência e descrição; sem pontos, o aviso',()=>{
 const g=C.graficoBarras({titulo:'Ocupação por hora do dia',pontos:[{rotulo:'7h',valor:36,dica:'7h–8h · 36%'},{rotulo:'9h',valor:92}],referencia:{valor:80,texto:'meta 80%'},descricao:'Pico às 9h, 92%.'});
 const area=buscar(g,'.ind-barras-area');assert.equal(area.getAttribute('aria-label'),'Pico às 9h, 92%.');assert.equal(area.getAttribute('style'),'--n:2');
 assert.equal(buscar(area,'.ind-barras-ref').getAttribute('style'),'--v:80');
 const barras=todos(area,'.ind-barra');assert.equal(barras.length,2);assert.equal(barras[0].title,'7h–8h · 36%');assert.equal(buscar(barras[1],'i').dataset.v,'92');
 assert.equal(buscar(g,'.ind-grafico-leg').textContent,'meta 80%');
 assert.equal(buscar(C.graficoBarras({titulo:'x',pontos:[]}),'.ind-estado').textContent,'Sem aulas no período.');
});

test('seletores: período 7/30/90 nativo (sem a busca) e unidade só com 2 ou mais',()=>{
 const mudou=[];const p=C.seletorPeriodo(30,d=>mudou.push(d)),s=buscar(p,'select');
 assert.deepEqual(todos(s,'option').map(o=>[o.value,o.textContent]),[['7','Últimos 7 dias'],['30','Últimos 30 dias'],['90','Últimos 90 dias']]);
 assert.equal(s.value,'30');assert.ok('semBusca' in s.dataset);s.escolher('7');assert.deepEqual(mudou,[7]);
 assert.equal(C.seletorUnidade([{id:'a',nome:'Centro'}],'a'),null);
 const u=buscar(C.seletorUnidade([{id:'a',nome:'Centro'},{id:'b',nome:'Norte'}],'b',()=>{}),'select');assert.equal(u.value,'b');assert.equal(todos(u,'option').length,2);
});

test('casca: carregando → pronto, troca de período relê com o filtro guardado, erro com "Tentar novamente" e rota ausente',async()=>{
 const host=document.createElement('div'),pedidos=[];let falhar=false;
 const api=await C.montarPainelIndicadores(host,{chave:'teste-casca',rotulo:'Teste',periodo:true,unidades:d=>d.unidades,
  carregar:async f=>{pedidos.push(f);if(falhar)throw new Error('Falhou a leitura.');return {unidadeId:'b',unidades:[{id:'a',nome:'Centro'},{id:'b',nome:'Norte'}],v:f.dias};},
  desenhar:d=>C.estadoVazio('dias '+d.v)});
 assert.equal(host.indicadores,api);assert.equal(api.raiz.dataset.indEstado,'pronto');assert.equal(api.corpo.textContent,'dias 30');
 assert.deepEqual(pedidos,[{dias:30}]);
 // Unidade marcada a da resposta; o período troca e relê.
 assert.equal(buscar(api.raiz,'[data-ind-unidade]').value,'b');
 buscar(api.raiz,'[data-ind-periodo]').escolher('90');await esperar();
 assert.deepEqual(pedidos.at(-1),{dias:90});assert.equal(api.corpo.textContent,'dias 90');
 buscar(api.raiz,'[data-ind-unidade]').escolher('a');await esperar();assert.deepEqual(pedidos.at(-1),{dias:90,unidadeId:'a'});
 // Erro: aviso com role=alert e "Tentar novamente".
 falhar=true;await api.recarregar();assert.equal(api.raiz.dataset.indEstado,'erro');
 const erro=buscar(api.raiz,'.ind-erro');assert.equal(erro.getAttribute('role'),'alert');assert.match(erro.textContent,/Falhou a leitura\./);
 falhar=false;buscar(erro,'button').click();await esperar();assert.equal(api.raiz.dataset.indEstado,'pronto');
 // A mesma chave lembra o período ao montar de novo.
 const outra=await C.montarPainelIndicadores(document.createElement('div'),{chave:'teste-casca',periodo:true,carregar:async f=>({v:f.dias}),desenhar:d=>C.estadoVazio(String(d.v))});
 assert.equal(outra.corpo.textContent,'90');
 // Rota ausente (null): com semRota, chama; sem, o aviso.
 let sem=0;await C.montarPainelIndicadores(document.createElement('div'),{carregar:async()=>null,desenhar:()=>null,semRota:()=>sem++});assert.equal(sem,1);
 const aviso=await C.montarPainelIndicadores(document.createElement('div'),{carregar:async()=>null,desenhar:()=>null});
 assert.equal(aviso.raiz.dataset.indEstado,'indisponivel');assert.match(aviso.corpo.textContent,/ainda não estão disponíveis/);
});

test('casca: a resposta velha (filtro trocado no meio) é descartada',async()=>{
 const pendentes=[];const host=document.createElement('div');
 const montagem=C.montarPainelIndicadores(host,{periodo:true,carregar:f=>new Promise(r=>pendentes.push({f,r})),desenhar:d=>C.estadoVazio(d)});
 await esperar();pendentes[0].r('primeira');const api=await montagem;
 const a=api.definir({dias:7}),b=api.definir({dias:90});await esperar();
 pendentes[2].r('noventa');await b;pendentes[1].r('sete');await a;
 assert.equal(api.corpo.textContent,'noventa');
});

const UNIDADES=mapaUnidades([{id:'g-cobi',nome:'Cobilândia'},{id:'g-sr',nome:'Santa Rita'}]);
const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
const master={id:'eq3',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia','Santa Rita'],permissoes:permissoesDoPerfil('master')};
const recepcao={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};

test('serviço da equipe: rotas de indicadores com período, categoria e unidade; null sem a rota; cópia a cada chamada',async()=>{
 const corpo=L.indicadoresUnidadeLocal({dias:30});
 rede.respostas=[rota('/api/indicadores/unidade',corpo)];rede.chamadas.length=0;
 const s=criarServicoAdministrativoIntegrado(gerente,UNIDADES);
 const r=await s.indicadoresUnidade();assert.deepEqual(r,corpo);
 assert.match(rede.chamadas.at(-1).url,/\/api\/indicadores\/unidade\?/);for(const p of ['dias=30','unidadeId=g-cobi'])assert.ok(rede.chamadas.at(-1).url.includes(p),p);
 assert.ok(!rede.chamadas.at(-1).url.includes('categoria'));
 // A tela mexe no que recebe sem sujar o cache (a 2ª leitura vem do cache e igual).
 r.numeros.ocupacao.valor=-1;const antes=rede.chamadas.length;assert.equal((await s.indicadoresUnidade()).numeros.ocupacao.valor,corpo.numeros.ocupacao.valor);assert.equal(rede.chamadas.length,antes);
 await s.indicadoresUnidade({dias:7,categoria:'B',unidadeId:'g-sr'});
 for(const p of ['dias=7','categoria=2','unidadeId=g-sr'])assert.ok(rede.chamadas.at(-1).url.includes(p),p);
 await s.indicadoresUnidade({dias:45,categoria:3});assert.ok(rede.chamadas.at(-1).url.includes('dias=30')&&rede.chamadas.at(-1).url.includes('categoria=3'));
 // Rota ausente: null. Sem a permissão de relatórios (Recepção): nem chama.
 rede.respostas=[];assert.equal(await criarServicoAdministrativoIntegrado(gerente,UNIDADES).indicadoresUnidade({dias:90}),null);
 const n=rede.chamadas.length;await assert.rejects(()=>criarServicoAdministrativoIntegrado(recepcao,UNIDADES).indicadoresUnidade(),/Permissão insuficiente/);assert.equal(rede.chamadas.length,n);
 // Rede: só o Master.
 await assert.rejects(()=>criarServicoAdministrativoIntegrado(gerente,UNIDADES).indicadoresRede(),/Somente o Master/);
 rede.respostas=[rota('/api/indicadores/rede',L.indicadoresRedeLocal({dias:90}))];
 const m=await criarServicoAdministrativoIntegrado(master,UNIDADES).indicadoresRede({dias:90,categoria:'A'});
 assert.equal(m.placar.rede.unidade,'Rede');assert.ok(rede.chamadas.at(-1).url.includes('/api/indicadores/rede?dias=90&categoria=1'));
 // Recepção: sem parâmetros.
 rede.respostas=[rota('/api/indicadores/recepcao',L.indicadoresRecepcaoLocal())];
 const rr=await criarServicoAdministrativoIntegrado(recepcao,UNIDADES).indicadoresRecepcao();
 assert.equal(rr.alunosParados.total,7);assert.match(rede.chamadas.at(-1).url,/\/api\/indicadores\/recepcao$/);
});

test('serviço do instrutor: GET indicadores/instrutor/me; sem a rota, null e não pede de novo',async()=>{
 const corpo=L.indicadoresInstrutorLocal();
 rede.respostas=[rota('/api/indicadores/instrutor/me',corpo)];rede.chamadas.length=0;
 const s=criarServicoInstrutor();assert.deepEqual(await s.indicadores(),corpo);assert.match(rede.chamadas.at(-1).url,/\/api\/indicadores\/instrutor\/me$/);
 rede.respostas=[];const outro=criarServicoInstrutor();assert.equal(await outro.indicadores(),null);const n=rede.chamadas.length;assert.equal(await outro.indicadores(),null);assert.equal(rede.chamadas.length,n);
});

test('dados fictícios (modo local): formato do contrato e listas com até 3 itens',()=>{
 const u=L.indicadoresUnidadeLocal({dias:7,unidadeId:'u-santa-rita'});
 assert.equal(u.unidade,'Santa Rita');assert.equal(u.dias,7);
 assert.deepEqual(Object.keys(u.numeros),['aulasRealizadas','ocupacao','capacidade14Dias','frotaDisponivel','aprovacaoPrimeiraPratica','satisfacao']);
 for(const chave of ['aulasRealizadas','ocupacao','aprovacaoPrimeiraPratica','satisfacao'])for(const campo of ['valor','anterior','variacao','formato','sentido','meta','status','dica'])assert.ok(campo in u.numeros[chave],chave+'.'+campo);
 for(const l of Object.values(u.paraResolver)){assert.ok(l.itens.length<=3);assert.ok(l.total>=l.itens.length);}
 assert.equal(u.instrutores.itens.length,5);assert.ok(u.ocupacaoPorHora.every(h=>'hora' in h&&'taxa' in h));
 const r=L.indicadoresRedeLocal();assert.equal(r.placar.colunas.length,8);assert.ok(r.placar.linhas.every(l=>Object.keys(l.celulas).length===8));assert.equal(r.placar.rede.unidadeId,null);
 const rec=L.indicadoresRecepcaoLocal();// 14/12/2026 (indicadores de negócio): mais os contratos vencendo e a conversão da própria pessoa.
 assert.deepEqual(Object.keys(rec),['aulasEmRisco','aguardandoDecisao','alunosParados','conversasAguardando','aulasSit','filaProvaPratica','examesVencendo','contratosVencendo','minhaConversao']);
 const i=L.indicadoresInstrutorLocal();assert.equal(i.mes.minhaSatisfacao.valor,null);assert.ok(i.semPresenca.itens.length<=3);
 // Os métodos locais têm o mesmo nome do serviço integrado (e a rede só no Master).
 assert.ok(!('indicadoresRede' in L.indicadoresLocal(gerente)));assert.ok('indicadoresRede' in L.indicadoresLocal(master));
});

test('telas (stub da base): cada perfil desenha com o serviço e os componentes comuns',async()=>{
 const g=document.createElement('div');await (await import('../nivel-2-gerencia/js/indicadoresGerencia.js')).montarIndicadoresGerencia(g,{servico:L.indicadoresLocal(gerente)});
 // 14/12/2026 (indicadores de negócio): Resultado do aluno (4) + Negócio (4) + Operação (4).
 assert.equal(todos(g,'.ind-num').length,12);assert.equal(todos(g,'[data-ind-unidade]').length,1);assert.equal(todos(g,'[data-ind-periodo]').length,1);
 const m=document.createElement('div');await (await import('../nivel-3-master/js/indicadoresMaster.js')).montarIndicadoresMaster(m,{servico:L.indicadoresLocal(master)});
 assert.equal(todos(m,'.ind-num').length,4);
 const r=document.createElement('div');await (await import('../nivel-1-operador/js/components/paraResolver.js')).montarParaResolver(r,{servico:L.indicadoresLocal(recepcao)});
 assert.equal(todos(r,'.ind-lista').length,8);assert.equal(todos(r,'.ind-num').length,1);assert.equal(todos(r,'[data-ind-periodo]').length,0);
 const i=document.createElement('section'),estado={aulas:[]};
 const controle=await (await import('../instrutor/js/indicadoresInstrutor.js')).montarIndicadoresInstrutor(i,{servico:{indicadores:async()=>L.indicadoresInstrutorLocal()},estado:()=>estado});
 // 06/12/2026 (indicadores): "Minha satisfação" vem sem valor nos dados locais e não aparece.
 assert.equal(todos(i,'.ind-num').length,2);assert.equal(typeof controle.redesenhar,'function');
});

test('menus: Indicadores (Gerência e Master), Para resolver (Recepção) e o bloco do Início do Instrutor',()=>{
 const adm=ler('shared/components/painelAdministrativo.js');
 assert.match(adm,/const comIndicadores=!frota&&op\.permissoes\.includes\('relatorios'\)&&!!\(master\?servico\.indicadoresRede:servico\.indicadoresUnidade\);/);
 assert.match(adm,/\.\.\.\(comIndicadores\?\[\['indicadores','Indicadores',''\]\]:\[\]\)/);
 assert.match(adm,/\['visao-geral',\.\.\.\(comIndicadores\?\['indicadores'\]:\[\]\),'alunos'/);
 assert.match(adm,/if\(id==='indicadores'&&comIndicadores\)await indicadoresPagina\(\);/);
 assert.match(adm,/import\('\.\.\/\.\.\/nivel-3-master\/js\/indicadoresMaster\.js'\)\)\.montarIndicadoresMaster\(host,ctx\)/);
 assert.match(adm,/import\('\.\.\/\.\.\/nivel-2-gerencia\/js\/indicadoresGerencia\.js'\)\)\.montarIndicadoresGerencia\(host,ctx\)/);
 const uni=ler('nivel-1-operador/js/components/unidadeOperador.js');
 assert.match(uni,/if\(servico\.indicadoresRecepcao&&\(identidade\.nivel\|\|1\)===1&&identidade\.perfil!=='frota'\)\{const hostResolver=navegacao\.registrarSecao\('para-resolver','Para resolver',''\);/);
 assert.match(uni,/import\('\.\/paraResolver\.js'\)\)\.montarParaResolver\(hostResolver,ctxResolver\)/);
 assert.match(uni,/for\(const id of \['visao-geral','para-resolver','alunos'/);
 const ins=ler('instrutor/js/painel.js');
 assert.match(ins,/import \{montarIndicadoresInstrutor\} from '\.\/indicadoresInstrutor\.js';/);
 assert.match(ins,/function inicio\(\)\{\r?\n const bloco=indicadoresDoInicio\(\);if\(bloco\)conteudo\.append\(bloco\);/);
 assert.match(ler('nivel-1-operador/js/components/painelOperador.js'),/indicadores: "trend", "para-resolver": "inbox"/);
 const sprite=ler('nivel-1-operador/html/operador-cfc.html');for(const s of ['op-trend','op-inbox'])assert.match(sprite,new RegExp('<symbol id="'+s+'"'));
 for(const p of ['nivel-2-gerencia/html/gerencia.html','nivel-3-master/html/master.html','nivel-1-operador/html/operador-cfc.html','instrutor/html/instrutor.html'])
  assert.match(ler(p),/<link rel="stylesheet" href="\.\.\/\.\.\/shared\/css\/indicadores\.css" data-css-indicadores>/,p);
});

test('CSS comum: tema do sistema (claro e escuro), medidas pelo próprio bloco e status sempre com ícone',()=>{
 const css=ler('shared/css/indicadores.css');
 assert.match(css,/html\[data-theme=dark\] \.ind\{/);assert.doesNotMatch(css,/prefers-color-scheme/);
 assert.match(css,/container:ind\/inline-size/);for(const l of [1100,900,640])assert.match(css,new RegExp('@container ind \\(max-width:'+l+'px\\)'));
 for(const c of ['ind-ok','ind-warn','ind-crit'])assert.match(css,new RegExp('\\.ind \\.'+c+'\\{--ind-ico:var\\(--ind-ico-'+c.slice(4)+'\\)'));
 assert.match(css,/\.ind-tabela td\.ind-melhor::before/);
 // Nos cartões (até 820 px), a célula melhor/pior mostra o rótulo da coluna no ::before; o ícone vai para antes do valor.
 assert.match(css,/\.ind-tabela-cartoes \.ind-tabela td:is\(\.ind-melhor,\.ind-pior\)::before\{display:block;width:auto;height:auto;[^}]*mask:none/);
 assert.match(css,/\.ind-tabela-cartoes \.ind-tabela td\.ind-melhor \.ind-celula-val::before\{--ind-ico:var\(--ind-ico-mais\)/);
 // Sem a linha de data nem nota de período (o João não quer): nenhuma classe de nota de seção.
 assert.doesNotMatch(css,/secao-nota/);
});
