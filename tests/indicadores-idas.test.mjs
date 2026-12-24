// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): a base dos
// cliques dos indicadores. As peças comuns clicáveis (cartão, título e número da lista, célula, barra e placar) e as idas
// da equipe (nivel-1-operador/js/components/idasUnidade.js): destino pendente por seção, Alunos já filtrada (evento
// sipa-alunos-filtrar), ficha rolada até o bloco, aula, realocação e agenda do instrutor. As telas grandes (montarUnidade,
// agenda, provas, verificações, antecipação e chat) são conferidas pelo código, como nos outros testes dos menus.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {instalarDom,No,buscar,todos,esperar} from './indicadores-dom.mjs';

instalarDom();
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const C=await import('../shared/components/indicadores/index.js');
const {placarOrdenado}=await import('../shared/components/indicadores/placar.js');
const I=await import('../nivel-1-operador/js/components/idasUnidade.js');
const {cartaoSit}=await import('../nivel-1-operador/js/components/relatorioSit.js');
const {hojeBrasil,somarDias}=await import('../shared/js/calendario.js');

const tecla=(no,key)=>{let evitou=false;no.onkeydown({key,preventDefault(){evitou=true;}});return evitou;};

test('cartão de número: com aoClicar vira botão acessível (Enter e Espaço); sem ele, nada muda',()=>{
 const n={valor:88,formato:'percentual',dica:'3.010 de 3.420 aulas.'},cliques=[];
 const c=C.cartaoNumero(n,{rotulo:'Aulas realizadas',aoClicar:()=>cliques.push('abriu'),rotuloAcao:'Aulas realizadas: abrir o relatório'});
 assert.equal(c.getAttribute('role'),'button');assert.equal(c.tabIndex,0);assert.equal(c.dataset.indAbre,'');assert.ok(c.classList.contains('ind-abre'));
 // 15/12/2026 (revisão): o aria-label leva o que o cartão mostra (o valor) e depois a ação.
 assert.equal(c.getAttribute('aria-label'),'Aulas realizadas: 88%. Abrir o relatório');assert.equal(c.title,n.dica);
 c.click();assert.ok(tecla(c,'Enter'));assert.ok(tecla(c,' '));assert.ok(!tecla(c,'Tab'));
 assert.deepEqual(cliques,['abriu','abriu','abriu']);
 // O visual é o mesmo: as mesmas classes e o mesmo conteúdo.
 assert.ok(c.classList.contains('ind-cartao')&&c.classList.contains('ind-num'));assert.equal(buscar(c,'.ind-num-val').textContent,'88%');
 const parado=C.cartaoNumero(n,{rotulo:'Aulas realizadas'});
 assert.equal(parado.getAttribute('role'),null);assert.equal(parado.onclick,undefined);assert.equal(parado.dataset.indAbre,undefined);
});

test('lista: o título e o número abrem o destino do "Ver todos"; aoAbrirLista troca ou tira; sem destino, como antes',()=>{
 const lista={total:7,maisAntigoEm:null,itens:[{id:'a1',titulo:'Maria'}]},idas=[];
 const b=C.blocoLista(lista,{titulo:'Alunos parados com saldo',aoVerTodos:()=>idas.push('ver'),aoAbrirItem:i=>idas.push('item '+i.id)});
 const titulo=buscar(b,'[data-ind-abrir-lista="titulo"]'),numero=buscar(b,'[data-ind-abrir-lista="numero"]');
 assert.equal(titulo.tagName,'BUTTON');assert.equal(titulo.parentNode.tagName,'H3');assert.equal(buscar(b,'.ind-lista-titulo').textContent,'Alunos parados com saldo');
 assert.equal(numero.textContent,'7');assert.ok(numero.classList.contains('ind-lista-qtd'));assert.equal(numero.tabIndex,-1);
 assert.equal(numero.getAttribute('aria-label'),'7 · Ver todos: Alunos parados com saldo');
 titulo.click();numero.click();buscar(b,'.ind-lista-ver').click();buscar(b,'.ind-item-abrir').click();
 assert.deepEqual(idas,['ver','ver','ver','item a1']);
 // Outro destino só para o título e o número.
 const outro=[];const b2=C.blocoLista(lista,{titulo:'X',aoVerTodos:()=>outro.push('ver'),aoAbrirLista:()=>outro.push('lista')});
 buscar(b2,'[data-ind-abrir-lista="numero"]').click();assert.deepEqual(outro,['lista']);
 // false tira; sem "Ver todos", o título e o número ficam texto.
 for(const b3 of [C.blocoLista(lista,{titulo:'X',aoVerTodos:()=>{},aoAbrirLista:false}),C.blocoLista(lista,{titulo:'X'})]){
  assert.equal(todos(b3,'[data-ind-abrir-lista]').length,0);assert.equal(buscar(b3,'.ind-lista-qtd').tagName,'SPAN');assert.equal(buscar(b3,'.ind-lista-titulo').textContent,'X');}
});

test('tabela: célula com aoClicar vira botão (valor e rótulo no aria-label), com o destaque de antes',()=>{
 const idas=[];
 const t=C.tabela({rotulo:'Placar',colunas:[{rotulo:'Unidade',esquerda:true},{rotulo:'1ª prática'}],linhas:[{celulas:['Cobilândia',{texto:'88%',destaque:'melhor',aoClicar:()=>idas.push('celula'),rotulo:'Abrir 1ª prática de Cobilândia'}]}]});
 const b=buscar(t,'[data-ind-abrir-celula]');
 assert.equal(b.tagName,'BUTTON');assert.equal(b.textContent,'88%');assert.equal(b.getAttribute('aria-label'),'88% — Abrir 1ª prática de Cobilândia');
 assert.ok(b.parentNode.classList.contains('ind-melhor'));b.click();assert.deepEqual(idas,['celula']);
 // Sem aoClicar: o texto direto no td (como antes).
 const t2=C.tabela({colunas:[{rotulo:'A'}],linhas:[{celulas:[{texto:'5'}]}]});assert.equal(todos(t2,'button').length,0);assert.equal(buscar(t2,'td').textContent,'5');
});

test('gráfico: com aoAbrirPonto cada barra é um botão (área vira grupo); sem ele, imagem',()=>{
 const idas=[],pontos=[{rotulo:'8h',valor:50,dica:'8h–9h · 50%'},{rotulo:'9h',valor:70}];
 const g=C.graficoBarras({titulo:'Ocupação por hora',pontos,aoAbrirPonto:(p,i)=>idas.push(p.rotulo+'#'+i)});
 assert.equal(buscar(g,'.ind-barras-area').getAttribute('role'),'group');
 const barras=todos(g,'[data-ind-abrir-ponto]');assert.equal(barras.length,2);assert.ok(barras.every(b=>b.tagName==='BUTTON'));
 assert.equal(barras[0].getAttribute('aria-label'),'8h–9h · 50%');assert.equal(barras[1].getAttribute('aria-label'),'9h: 70');
 barras[1].click();assert.deepEqual(idas,['9h#1']);
 const parado=C.graficoBarras({titulo:'X',pontos});assert.equal(buscar(parado,'.ind-barras-area').getAttribute('role'),'img');assert.equal(todos(parado,'button').length,0);
});

test('placar: aoAbrirCelula (unidade e coluna) e aoAbrirRede (coluna) nas células de número',()=>{
 const placar={colunas:[{chave:'aprovacaoPratica',rotulo:'1ª prática',formato:'percentual',sentido:'maior'}],
  linhas:[{unidadeId:'u1',unidade:'Cobilândia',celulas:{aprovacaoPratica:{valor:80}}}],rede:{unidade:'Rede',celulas:{aprovacaoPratica:{valor:75}}}};
 const idas=[];
 const b=placarOrdenado(placar,{rotulo:'Aprovação',aoAbrirUnidade:u=>idas.push('unidade '+u),aoAbrirCelula:(u,c)=>idas.push('celula '+u+' '+c),aoAbrirRede:c=>idas.push('rede '+c)});
 const celulas=todos(b,'[data-ind-abrir-celula]');assert.equal(celulas.length,2);
 assert.match(celulas[0].getAttribute('aria-label'),/Abrir 1ª prática de Cobilândia$/);assert.match(celulas[1].getAttribute('aria-label'),/Abrir 1ª prática da rede$/);
 for(const c of celulas)c.click();assert.deepEqual(idas,['celula u1 aprovacaoPratica','rede aprovacaoPratica']);
 assert.equal(todos(placarOrdenado(placar,{rotulo:'Aprovação'}),'[data-ind-abrir-celula]').length,0);
});

// ---------------------------------------------------------------- idas da equipe
// Um painel mínimo: os links do menu (data-op-nav), os painéis (data-op-panel) e a ficha (dialog).
function painelMinimo(secoes){
 const raiz=new No('div'),cliques=[],montagens={};
 for(const id of secoes){const a=new No('a');a.dataset.opNav=id;a.addEventListener('click',()=>{cliques.push(id);montagens[id]?.();});raiz.append(a);const p=new No('section');p.dataset.opPanel=id;raiz.append(p);}
 const ficha=new No('dialog');ficha.open=true;const contrato=new No('section');contrato.dataset.opContrato='';const rolados=[];contrato.scrollIntoView=o=>rolados.push(o);ficha.append(contrato);raiz.append(ficha);
 return {raiz,cliques,montagens,ficha,rolados,painel:id=>raiz.querySelector(`[data-op-panel="${id}"]`)};
}

test('idas: abrir(secao, opcoes) deixa o destino pendente para a montagem; a tela já montada recebe depois do clique',()=>{
 const p=painelMinimo(['sit','verificacoes','alunos']),navegados=[];
 const idas=I.criarIdas({raiz:p.raiz,navegar:id=>navegados.push(id),painel:p.painel});
 let lido=null;p.montagens.sit=()=>{lido=idas.pegarDestino('sit');};
 assert.equal(idas.abrir('sit',{dia:'2026-12-05',filtro:'pendentes'}),true);
 assert.deepEqual(lido,{dia:'2026-12-05',filtro:'pendentes'});assert.equal(idas.pegarDestino('sit'),null);
 // Já montada: o aplicador da seção recebe as opções (e só uma vez).
 const aplicados=[];idas.aoAbrirSecao('verificacoes',o=>aplicados.push(o));
 idas.abrir('verificacoes',{aba:'pendentes',solicitacaoId:'S1'});idas.abrir('verificacoes');
 assert.deepEqual(aplicados,[{aba:'pendentes',solicitacaoId:'S1'}]);
 // Sem a seção no menu nem o painel: false, sem clique.
 assert.equal(idas.abrir('antecipacao',{aba:'espera'}),false);assert.equal(idas.temSecao('antecipacao'),false);
 assert.deepEqual(p.cliques,['sit','verificacoes','verificacoes']);assert.deepEqual(navegados,[]);
 // Sem link mas com o painel (ex.: agenda-global da Gerência): navegar.
 const so=new No('section');so.dataset.opPanel='agenda-global';p.raiz.append(so);
 assert.equal(idas.abrir('agenda-global'),true);assert.deepEqual(navegados,['agenda-global']);
});

test('idas: o alvo (string ou opcoes.alvo) rola até o seletor quando ele aparece na seção',async()=>{
 const p=painelMinimo(['visao-geral']);const idas=I.criarIdas({raiz:p.raiz,painel:p.painel});
 idas.abrir('visao-geral','[data-op-substituicoes]');
 const cartao=new No('article');cartao.dataset.opSubstituicoes='';const rolou=[];cartao.scrollIntoView=o=>rolou.push(o.block);
 await esperar(30);p.painel('visao-geral').append(cartao);await esperar(250);
 assert.deepEqual(rolou,['start']);assert.equal(cartao.tabIndex,-1);
});

test('idas: abrirAlunos abre Alunos e dispara sipa-alunos-filtrar só com as chaves combinadas',()=>{
 const p=painelMinimo(['alunos']),idas=I.criarIdas({raiz:p.raiz,painel:p.painel}),recebidos=[];
 p.raiz.addEventListener(I.EVENTO_FILTRAR_ALUNOS,e=>recebidos.push({secaoAberta:p.cliques.at(-1),detail:e.detail}));
 assert.equal(idas.abrirAlunos({agendamento:'Parado',aulas:'Com saldo para agendar',rotulo:'Parados com saldo',unidadeId:'',outra:'x',etapa:null}),true);
 assert.deepEqual(recebidos,[{secaoAberta:'alunos',detail:{agendamento:'Parado',aulas:'Com saldo para agendar',rotulo:'Parados com saldo'}}]);
 assert.equal(I.EVENTO_FILTRAR_ALUNOS,'sipa-alunos-filtrar');
 for(const k of ['status','etapa','exames','psicologico','aulas','agendamento','liberacao','contrato','cadastradoDe','cadastradoAte','unidadeId','rotulo'])assert.ok(I.CHAVES_FILTRO_ALUNOS.includes(k),k);
 assert.equal(I.criarIdas({raiz:new No('div')}).abrirAlunos({etapa:'Habilitado'}),false);
});

test('idas: abrirFicha na aba e rolada até o bloco; abrirAula sem diferença de maiúsculas',async()=>{
 const p=painelMinimo(['alunos']),abertas=[],detalhes=[];
 const idas=I.criarIdas({raiz:p.raiz,painel:p.painel,ficha:()=>p.ficha,abrirFicha:async(id,aba,o)=>abertas.push([id,aba,o]),aulas:()=>[{id:'ABC-1'}],abrirDetalhes:a=>detalhes.push(a.id)});
 assert.equal(await idas.abrirFicha('a1','cadastro',{bloco:'contrato'}),true);assert.deepEqual(p.rolados.map(o=>o.block),['start']);
 assert.equal(await idas.abrirFicha('a1','creditos'),true);assert.equal(await idas.abrirFicha('a1',undefined,{editar:true}),true);
 assert.deepEqual(abertas,[['a1','cadastro',undefined],['a1','creditos',undefined],['a1',undefined,{editar:true}]]);
 assert.equal(await idas.abrirFicha('a1','cadastro',{bloco:'[data-op-inexistente]'}),false);
 assert.equal(I.BLOCOS_FICHA.contrato,'[data-op-contrato]');
 assert.equal(idas.abrirAula('abc-1'),true);assert.equal(idas.abrirAula('zzz'),false);assert.deepEqual(detalhes,['ABC-1']);
 // A ficha fechada (erro ao consultar): false.
 p.ficha.open=false;assert.equal(await idas.abrirFicha('a1','cadastro'),false);
});

test('idas: realocar completa a origem pelo cadastro e só existe com a função; agenda do instrutor e do dia',()=>{
 const p=painelMinimo(['agenda']),origens=[],agenda=[];
 const recursos=[{id:'I-1',tipo:'Instrutores',nome:'Carlos',categorias:['B']},{id:'V-1',tipo:'Veículos',nome:'Onix',placa:'ABC1D23',categoria:'B'}];
 const idas=I.criarIdas({raiz:p.raiz,painel:p.painel,recursos:()=>recursos,realocar:o=>origens.push(o),
  agenda:()=>({abrirDia:d=>agenda.push(['dia',d]),abrirInstrutor:(id,o)=>{agenda.push(['instrutor',id,o]);return id==='I-1';}})});
 assert.equal(idas.realocar({instrutorId:'i-1'}),true);assert.equal(idas.realocar({veiculoId:'v-1'}),true);assert.equal(idas.realocar({}),false);
 assert.deepEqual(origens,[{instrutorId:'I-1',nome:'Carlos',categorias:['B']},{veiculoId:'V-1',nome:'Onix · ABC1D23',categorias:['B']}]);
 assert.equal(idas.agenda.abrirDia('2026-12-16'),true);
 assert.equal(idas.agenda.abrirInstrutor('I-1',{data:'2026-12-16',status:3}),true);assert.equal(idas.agenda.abrirInstrutor('I-9'),false);
 assert.deepEqual(agenda,[['dia','2026-12-16'],['instrutor','I-1',{data:'2026-12-16',status:3}],['instrutor','I-9',{}]]);
 assert.deepEqual(p.cliques,['agenda','agenda','agenda']);
 assert.equal('realocar' in I.criarIdas({raiz:p.raiz}),false);
 // Sem a agenda no menu: false e nada abre.
 const sem=I.criarIdas({raiz:new No('div'),agenda:()=>({abrirDia(){}})});assert.equal(sem.agenda.abrirDia('2026-12-16'),false);
});

test('idas: iniciarConversa e o destino de Mensagens (conversa ou filtro)',()=>{
 const p=painelMinimo([]),eventos=[];p.raiz.addEventListener('sipa-mensagem-iniciar',e=>eventos.push(e.detail));
 I.criarIdas({raiz:p.raiz}).iniciarConversa('a1','Maria');assert.deepEqual(eventos,[{alunoId:'a1',nome:'Maria'}]);
 const chat={feito:[],abrirChave(c){this.feito.push('conversa '+c);},filtrar(f){this.feito.push('filtro '+f);}};
 assert.equal(I.mensagensNoDestino(chat,{conversa:'a:a1'}),true);assert.equal(I.mensagensNoDestino(chat,{filtro:'Pedidos de aulas'}),true);
 assert.equal(I.mensagensNoDestino(chat,null),false);assert.equal(I.mensagensNoDestino(null,{filtro:'Tudo'}),false);
 assert.deepEqual(chat.feito,['conversa a:a1','filtro Pedidos de aulas']);
});

test('SIT: abre no dia e no filtro pedidos (sem eles, ontem e Todas)',async()=>{
 const pedidos=[],servico={relatorioSit:async d=>{pedidos.push(d);return {itens:[{agendamentoId:'g1',alunoId:'a1',aluno:'Maria',categoria:'B',ordem:1,inicio:'2026-12-05T08:00:00',lancado:false},{agendamentoId:'g2',alunoId:'a2',aluno:'João',categoria:'B',ordem:1,inicio:'2026-12-05T09:00:00',lancado:true}]};}};
 const c=cartaoSit(servico,{dia:'2026-12-05',filtro:'pendentes'});await esperar(5);
 assert.equal(buscar(c,'input').value,'2026-12-05');assert.deepEqual(pedidos,['2026-12-05']);
 assert.equal(buscar(c,'[data-op-sit-filtro="pendentes"]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(todos(c,'[data-op-sit-aluno]').map(li=>li.dataset.opSitAluno),['a1']);
 const padrao=cartaoSit(servico,{dia:'2999-01-01',filtro:'outro'});await esperar(5);
 assert.equal(buscar(padrao,'input').value,somarDias(hojeBrasil(),-1));assert.equal(buscar(padrao,'[data-op-sit-filtro="todas"]').getAttribute('aria-pressed'),'true');
});

test('SIT: sem dia pedido e ontem vazio, abre no último dia com pendência (com o aviso)',async()=>{
 const pedidos=[],servico={relatorioSit:async d=>{pedidos.push(d);return {itens:d==='2026-12-14'?[{agendamentoId:'g1',alunoId:'a1',aluno:'Maria',categoria:'B',ordem:1,inicio:'2026-12-14T08:00:00',lancado:false}]:[]};},
  diasSit:async()=>[{data:'2026-12-10',total:1,pendentes:1},{data:'2026-12-14',total:2,pendentes:1},{data:'2026-12-15',total:1,pendentes:0}]};
 const c=cartaoSit(servico);await esperar(10);
 assert.equal(buscar(c,'input').value,'2026-12-14');assert.deepEqual(pedidos,[somarDias(hojeBrasil(),-1),'2026-12-14']);
 assert.match(buscar(c,'.op-sit-aviso').textContent,/último dia com pendência: 14\/12\/2026/);
 assert.deepEqual(todos(c,'[data-op-sit-aluno]').map(li=>li.dataset.opSitAluno),['a1']);
 // Com o dia pedido (vindo dos indicadores), fica nele mesmo vazio.
 const pedido=cartaoSit(servico,{dia:'2026-12-15'});await esperar(10);assert.equal(buscar(pedido,'input').value,'2026-12-15');
});

test('ligação: montarUnidade cria as idas fora das áreas da feature/agia e as telas de destino leem as opções',()=>{
 const uni=ler('nivel-1-operador/js/components/unidadeOperador.js');
 assert.match(uni,/import \{criarIdas\} from '\.\/idasUnidade\.js';/);
 assert.match(uni,/navegacao\.idas=idas;/);
 assert.match(uni,/const ctxResolver=\{servico,raiz,identidade,\.\.\.idas\};/);
 assert.match(uni,/cartaoSit\(servico,\{\.\.\.idas\.pegarDestino\('sit'\),aoMudar:contarSit\}\)/);
 assert.match(uni,/cartaoDiasProva\(servico,\{\.\.\.idas\.pegarDestino\('provas'\),veiculos:/);
 assert.match(uni,/idas\.aoAbrirSecao\('verificacoes',/);assert.match(uni,/idas\.aoAbrirSecao\('liberacoes',/);
 // As linhas que a feature/agia reescreveu continuam como estavam (abrirFicha, abas da ficha e o return).
 assert.match(uni,/async function abrirFicha\(id,aba='(cadastro|jornada)',\{editar=false\}=\{\}\) \{alunoAtual=id;/);
 // 15/12/2026 (junção local com a feature/agia): a aba "Jornada" pode vir antes do Cadastro.
 assert.match(uni,/for\(const \[id,titulo\] of \[(\.\.\.\(temJornada\?\[\['jornada','Jornada'\]\]:\[\]\),)?\['cadastro','Cadastro'\],\['etapas','Exames médicos'\]/);
 assert.match(uni,/return \{\.\.\.navegacao,executar,abrirFicha,abrirAula:id=>\{const a=dados\.aulas\.find\(a=>a\.id===id\);if\(a\)detalhes\.abrir\(a\);\},/);
 const ent=ler('shared/js/entradaEquipeIntegrada.js');
 assert.match(ent,/const destino=ui\.idas\?\.pegarDestino\('antecipacao'\)\|\|\{\};/);assert.match(ent,/montarAntecipacaoPainel\(host,servico,raiz,destino\)/);
 assert.match(ent,/mensagensNoDestino\(montarMensagens\(\),ui\.idas\?\.pegarDestino\('mensagens'\)\)/);
 assert.match(ler('shared/components/antecipacaoPainel.js'),/export async function montarAntecipacaoPainel\(host,servico,root,destino=\{\}\)/);
 assert.match(ler('shared/components/chatWhats.js'),/return \{recarregar:recarregarLista,abrirChave,filtrar\};/);
 assert.match(ler('nivel-1-operador/js/components/diasProva.js'),/if\(visao==='historico'\)queueMicrotask\(\(\)=>mostrarHistorico\(true\)\);/);
 const med=ler('nivel-1-operador/js/components/verificacoesMedicas.js');assert.match(med,/mostrarAba\(id\)\{/);assert.match(med,/abrir\(solicitacaoId\)\{if\(!solicitacaoId\)return false;analisar\(\{solicitacao:\{id:solicitacaoId\}\}\);/);
 const ag=ler('nivel-1-operador/js/components/agendaOperador.js');assert.match(ag,/abrirInstrutor\(instrutorId, \{ data: dia, status, veiculoId \} = \{\}\)/);assert.match(ag,/selecionar\(escolhida\);/);
 // O laboratório aceita as idas novas e mostra para onde iria.
 const lab=ler('dev/indicadores-previa.js');for(const ida of ['abrirAlunos','realocar','agenda.abrirDia','agenda.abrirInstrutor','abrirHistorico'])assert.match(lab,new RegExp("avisar\\('"+ida.replace('.','\\.')+"'\\)"),ida);
 assert.match(ler('dev/indicadores-previa.html'),/<p id="lab-ida" role="status" hidden><\/p>/);
});

test('CSS: os clicáveis com o mesmo visual (cursor, hover e foco) e sem rolagem lateral nos cartões',()=>{
 const css=ler('shared/css/indicadores.css');
 assert.match(css,/\.ind \.ind-num\.ind-abre\{cursor:pointer/);assert.match(css,/\.ind \.ind-num\.ind-abre:hover\{/);assert.match(css,/\.ind \.ind-num\.ind-abre:focus-visible\{border-radius:8px\}/);
 for(const c of ['ind-lista-abrir','ind-lista-qtd','ind-celula-abrir','ind-barra'])assert.match(css,new RegExp('\\.ind button\\.'+c+'\\{[^}]*cursor:pointer'),c);
 assert.match(css,/\.ind button\.ind-celula-abrir\{[^}]*max-width:100%/);
});
