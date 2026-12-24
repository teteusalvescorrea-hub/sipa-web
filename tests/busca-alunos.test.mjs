// 14/12/2026 (rodada da agIA, requisito 2.1): a busca de alunos da prévia previa-busca-alunos. As regras puras
// (buscaAlunos.js), as células da lista num DOM mínimo (buscaAlunosLista.js) e a ligação na tela (unidadeOperador.js e
// unidade.css). Nada sai da máquina; os alunos são de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ler=c=>fs.readFileSync(new URL('../'+c,import.meta.url),'utf8');

// DOM mínimo: só o que as células usam.
class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto='';this.className='';this.value='';this.hidden=false;this.disabled=false;this.style={};this.title='';}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean);return {add:(...c)=>{n.className=[...new Set([...lista(),...c])].join(' ');},contains:c=>lista().includes(c),remove:(...c)=>{n.className=lista().filter(x=>!c.includes(x)).join(' ');}};}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 get childElementCount(){return this.children.filter(c=>c.tagName!=='#text').length;}
 append(...n){this.children.push(...n.map(x=>typeof x==='string'?texto(x):x));}
 prepend(...n){this.children.unshift(...n);}
 replaceChildren(...n){this.children=[];this._texto='';this.append(...n);}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f){(this.ouvintes[t]??=[]).push(f);}
 click(){for(const f of this.ouvintes.click||[])f({preventDefault(){}});}
 querySelectorAll(){return [];}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children||[]){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 classe(c){return this.todos(n=>n.classList?.contains(c));}
}
const texto=t=>({tagName:'#text',textContent:String(t),children:[]});
globalThis.Node??=No;
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-1-operador/html/operador-cfc.html'}};
globalThis.window.addEventListener??=()=>{};
globalThis.document={createElement:t=>new No(t),createElementNS:(_,t)=>new No(t),createTextNode:texto,querySelector:()=>null,querySelectorAll:()=>[],head:new No('head'),body:new No('body'),addEventListener:()=>{}};

const b=await import('../nivel-1-operador/js/buscaAlunos.js');
const l=await import('../nivel-1-operador/js/components/buscaAlunosLista.js');

const situacoes=(o={})=>({status:'Ativo',examesMedicos:'Em dia',avaliacaoPsicologica:'Em dia',aulas:'Com saldo para agendar',agendamento:'Parado',...o});
const aluno=(o={})=>({id:'a1',nome:'João Pedro Conceição',cpf:'10110110101',telefone:'27900000010',email:'joao.pedro@exemplo.invalid',nascimento:'2005-06-06',situacao:'Regular',categorias:['A','D'],situacoes:situacoes(),...o});
const textoDe=v=>[v].flat().filter(Boolean).map(x=>x.textContent).join(' | ');

test('busca: nome e e-mail sem acento e sem caixa; CPF por pedaço (exato com 11); telefone por pedaço; mínimo de 3',()=>{
 const a=aluno();
 for(const termo of ['joao','JOÃO pedro','conceicao','joao.pedro@','exemplo.invalid','101.101','10110110101','27900','(27) 90000-0010'])assert.ok(b.bateBusca(a,termo),termo);
 for(const termo of ['maria','10110110102','zzz@','12345678901'])assert.equal(b.bateBusca(a,termo),false,termo);
 // O telefone não bate por letras; o e-mail não bate por números.
 assert.equal(b.bateBusca(aluno({nome:'Ana',email:'ana123@x.invalid'}),'123'),false);
 // Curta: avisa e não filtra (como a API, que recusa com a mesma mensagem).
 assert.equal(b.buscaCurta('27'),true);assert.equal(b.buscaCurta('jo'),true);assert.equal(b.buscaCurta('...'),true);assert.equal(b.buscaCurta(''),false);assert.equal(b.buscaCurta('joa'),false);
 assert.ok(b.bateBusca(aluno({nome:'Maria'}),'jo'));
 assert.equal(b.MENSAGEM_BUSCA_CURTA,'Digite pelo menos 3 letras ou números para buscar.');
 // O aluno sem e-mail só não bate por ele.
 assert.equal(b.bateBusca(aluno({email:''}),'exemplo'),false);
 // O e-mail aparece na lista só quando a busca achou por ele.
 assert.equal(b.bateuPorEmail(a,'exemplo.invalid'),true);assert.equal(b.bateuPorEmail(a,'joao'),false);assert.equal(b.bateuPorEmail(a,'27900'),false);
 assert.equal(b.chaveDeBusca('  Ana-Beatriz   CONCEIÇÃO. '),'ana beatriz conceicao');
});

test('filtros: os valores da #12, Status separado da Etapa, combinados',()=>{
 assert.deepEqual([...b.STATUS_DO_ALUNO],['Ativo','Inativo','Incompleto','Bloqueio administrativo']);
 assert.deepEqual([...b.SITUACOES_DOS_EXAMES],['Em dia','Pendente','Vencido','Reprovado']);
 assert.deepEqual([...b.SITUACOES_DAS_AULAS],['Sem aulas contratadas','Com saldo para agendar','Todas agendadas','Concluídas']);
 assert.deepEqual([...b.SITUACOES_DO_AGENDAMENTO],['Parado','Com aula marcada','Sem aula marcada']);
 assert.deepEqual([...b.HABILITACAO_PARA_AGENDAR],['Não elegível','Pendente','Pedido','Liberado']);
 assert.deepEqual([...b.ETAPAS_DA_BUSCA],['Exames médicos','Avaliação psicológica','Prova teórica','Aulas práticas','Prova prática','Habilitado']);
 const inativo=aluno({situacoes:situacoes({status:'Inativo'})}),incompleto=aluno({situacoes:situacoes({status:'Incompleto'})}),bloqueado=aluno({situacoes:situacoes({status:'Bloqueio administrativo'})});
 // "Ativo" inclui o Incompleto e o Bloqueio administrativo.
 assert.deepEqual([aluno(),inativo,incompleto,bloqueado].map(a=>b.bateSituacoes(a,{status:'Ativo'},'Prova teórica')),[true,false,true,true]);
 assert.deepEqual([aluno(),inativo,incompleto,bloqueado].map(a=>b.bateSituacoes(a,{status:'Incompleto'},'Prova teórica')),[false,false,true,false]);
 // O inativo continua no filtro da etapa em que está (antes sumia dela).
 assert.ok(b.bateSituacoes(inativo,{situacao:'Prova teórica'},'Prova teórica'));
 assert.ok(b.bateSituacoes(aluno(),{situacao:'Prova prática'},'Prova prática A'));
 // As situações da API por igualdade, sozinhas ou combinadas.
 const vencido=aluno({situacoes:situacoes({examesMedicos:'Vencido',agendamento:'Com aula marcada'}),situacaoLiberacaoId:4});
 assert.ok(b.bateSituacoes(vencido,{exames:'Vencido'},'Aulas práticas'));
 assert.ok(b.bateSituacoes(vencido,{exames:'Vencido',agendamento:'Com aula marcada',habilitacao:'Liberado',status:'Ativo',situacao:'Aulas práticas'},'Aulas práticas'));
 assert.equal(b.bateSituacoes(vencido,{exames:'Vencido',habilitacao:'Pendente'},'Aulas práticas'),false);
 assert.equal(b.bateSituacoes(vencido,{psicologica:'Reprovado'},'Aulas práticas'),false);
 assert.equal(b.bateSituacoes(vencido,{aulas:'Concluídas'},'Aulas práticas'),false);
 // Sem as situações (modo local), o Status sai do que o aluno tem; Exames, Aulas e Agendamento não batem.
 assert.equal(b.statusDoAluno({situacao:'Inativo',nascimento:'2000-01-01'}),'Inativo');
 assert.equal(b.statusDoAluno({situacao:'Regular'}),'Incompleto');
 assert.equal(b.statusDoAluno({situacao:'Regular',nascimento:'2000-01-01',telefone:''}),'Ativo','sem telefone não fica Incompleto (a regra da API)');
 assert.equal(b.statusDoAluno({situacao:'Regular',nascimento:'2000-01-01',bloqueioAdministrativo:{ativo:true}}),'Bloqueio administrativo');
 assert.equal(b.bateSituacoes({nascimento:'2000-01-01'},{exames:'Em dia'},'Exames médicos'),false);
 // A habilitação do modo local (pelo contrato).
 assert.equal(b.habilitacaoDoAluno({contrato:{agendamentoLiberadoEm:'2026-12-01T10:00:00Z'}}),'Liberado');
 assert.equal(b.habilitacaoDoAluno({}),'');
});

test('lista: ordem da etapa e da habilitação, nomes das categorias, avisos da etapa e resumo do agendamento',()=>{
 assert.ok(b.ordemDaEtapa('Exames médicos')<b.ordemDaEtapa('Prova prática B'));assert.ok(b.ordemDaEtapa('Prova prática B')<b.ordemDaEtapa('Habilitado'));
 assert.ok(b.ordemDaHabilitacao({situacaoLiberacaoId:4})<b.ordemDaHabilitacao({situacaoLiberacaoId:1}));
 assert.deepEqual([['A','D'],['A','B'],['B'],['A','B','D'],[]].map(b.nomesDasCategorias),['Moto e ônibus','Carro e moto','Carro','Carro, moto e ônibus','']);
 assert.deepEqual(b.avisosDaEtapa(aluno({nascimento:'',situacoes:situacoes({status:'Incompleto',examesMedicos:'Pendente',avaliacaoPsicologica:'Pendente'})})),{selos:[['Incompleto','pending']],notas:['Sem data de nascimento','Falta: exames médicos e avaliação psicológica']});
 assert.deepEqual(b.avisosDaEtapa(aluno({situacoes:situacoes({status:'Bloqueio administrativo',examesMedicos:'Vencido',avaliacaoPsicologica:'Reprovado'})})).selos,[['Bloqueio administrativo','erro'],['Exames médicos: Vencido','erro'],['Avaliação psicológica: Reprovado','erro']]);
 assert.deepEqual(b.avisosDaEtapa(aluno()),{selos:[],notas:[]});
 // A data da próxima aula só quando a API mandar (situacoes.proximaAulaEm); sem ela, só "Com aula marcada".
 assert.equal(b.resumoDoAgendamento(aluno({situacoes:situacoes({agendamento:'Com aula marcada',proximaAulaEm:'2026-12-16'}),creditos:{A:{disponiveis:5},D:{disponiveis:3}}})),'Próxima aula 16/12 · 8 a agendar');
 assert.equal(b.resumoDoAgendamento(aluno({situacoes:situacoes({agendamento:'Com aula marcada'}),creditos:{A:{disponiveis:5}}})),'Com aula marcada · 5 a agendar');
 assert.equal(b.proximasAulas,undefined,'a data não sai mais da agenda carregada (só a das unidades de leitura)');
 // Os exames que faltam pelo nome, quando a API mandar a lista (examesMedicosFaltando).
 assert.deepEqual(b.avisosDaEtapa(aluno({situacoes:situacoes({examesMedicos:'Pendente',examesMedicosFaltando:['Oftalmológico']})})).notas,['Falta: oftalmológico']);
 assert.deepEqual(b.avisosDaEtapa(aluno({situacoes:situacoes({examesMedicos:'Pendente',avaliacaoPsicologica:'Pendente',examesMedicosFaltando:['Oftalmológico','Médico']})})).notas,['Falta: oftalmológico, médico e avaliação psicológica']);
 assert.deepEqual(b.avisosDaEtapa(aluno({situacoes:situacoes({examesMedicos:'Pendente',examesMedicosFaltando:[]})})).notas,['Falta: exames médicos']);
 assert.equal(b.resumoDoAgendamento(aluno({situacoes:situacoes({aulas:'Todas agendadas',agendamento:'Sem aula marcada'})})),'Sem aula marcada · Todas agendadas');
 assert.equal(b.resumoDoAgendamento({nome:'Local'}),'','sem as situações da API, sem resumo');
});

test('células: aluno, etapa e agendamento (Liberado, Pendente, Pediu liberação, Não elegível com as pendências)',()=>{
 const abertos=[];
 const [caixa]=[l.celulaAluno(aluno(),{termo:'exemplo.invalid',abrir:()=>abertos.push('a1')})];
 assert.equal(caixa.children[0].textContent,'João Pedro Conceição');assert.equal(caixa.children[0].dataset.opAluno,'a1');
 assert.match(caixa.children[1].textContent,/^101\.101\.101-01 · \(27\) 90000-0010$/);
 assert.equal(caixa.children[2].textContent,'joao.pedro@exemplo.invalid');
 caixa.children[0].click();assert.deepEqual(abertos,['a1']);
 assert.equal(l.celulaAluno(aluno(),{termo:'joao',abrir(){}}).children.length,2,'o e-mail só quando a busca achou por ele');
 assert.equal(textoDe(l.celulaCategoria('A+D','Moto e ônibus')),'A+D | Moto e ônibus');
 assert.equal(textoDe(l.celulaUnidades('Cobilândia','Santa Rita')),'Cobilândia | Carro: Santa Rita');
 assert.equal(textoDe(l.celulaEtapa(aluno({situacoes:situacoes({examesMedicos:'Vencido'})}),'Aulas práticas')),'Aulas práticasExames médicos: Vencido');
 const liberado=l.celulaAgendamento(aluno({situacoes:situacoes({agendamento:'Com aula marcada',proximaAulaEm:'2026-12-16'})}),{situacao:{id:4,rotulo:'Liberado'},titulo:'Agendamento pelo aluno: liberado.'});
 // 15/12/2026 (pedido do usuário): só a situação, sem a linha de baixo nem os selos da LADV e da modalidade.
 assert.equal(textoDe(liberado),'Liberado');assert.equal(liberado[0].children[0].dataset.opSituacaoLiberacao,'4');
 assert.equal(textoDe(l.celulaAgendamento(aluno({situacoes:situacoes({status:'Bloqueio administrativo'})}),{situacao:{id:4,rotulo:'Liberado'}})[0]),'Liberado · com bloqueio');
 assert.equal(l.celulaAgendamento(aluno(),{situacao:{id:2,rotulo:'Pendente'}})[0].children[0].textContent,'Pendente');
 const pedido=l.celulaAgendamento(aluno({contrato:{liberacaoSolicitadaEm:'2026-12-05T17:20:00Z'}}),{situacao:{id:3,rotulo:'Pedido'},titulo:'Agendamento pelo aluno: pedido em 05/12/2026 às 14:20.'})[0].children[0];
 assert.equal(pedido.textContent,'Pediu liberação · 05/12');assert.equal(pedido.title,'Agendamento pelo aluno: pedido em 05/12/2026 às 14:20.');
 const naoElegivel=l.celulaAgendamento(aluno({pendencias:['Exame médico','Prova teórica aprovada']}),{situacao:{id:1,rotulo:'Não elegível'},extras:[new No('span')]})[0];
 const detalhes=naoElegivel.children[0];assert.equal(detalhes.tagName,'DETAILS');
 assert.equal(detalhes.children[0].textContent,'Não elegível · 2 pendências');assert.equal(detalhes.children[0].dataset.opPendencias,'a1');
 assert.equal(detalhes.children[1].textContent,'Falta para agendar:Exame médicoProva teórica aprovada');
 assert.equal(naoElegivel.children.length,1,'os selos da LADV e da modalidade não vêm mais na lista');
 // Sem contrato nem pendências (modo local), nada na linha da habilitação.
 assert.deepEqual(l.celulaAgendamento({id:'x',situacoes:null},{situacao:null}),[null]);
});

test('tabela e vazio: 6 colunas com data-label (bloco por aluno abaixo de 760 px) e o "Limpar filtros" da lista vazia',()=>{
 assert.deepEqual([...l.COLUNAS_DA_BUSCA],['Aluno','Categoria','Unidades','Etapa','Agendamento','Ações']);
 const wrap=l.tabelaDaBusca([{id:'a1',celulas:['Ana','A','Cobilândia','Exames médicos',null,'⋯']}],{estado:{coluna:null,direcao:1},aoMudar(){}});
 const linha=wrap.todos(n=>n.tagName==='TR')[1];assert.equal(linha.dataset.aluno,'a1');
 assert.deepEqual(linha.children.map(td=>td.dataset.label),[...l.COLUNAS_DA_BUSCA]);
 let limpou=0;const vazio=l.listaVazia(()=>limpou++);
 assert.equal(vazio.children[1].textContent,'Nenhum aluno encontrado com esses filtros.');
 vazio.children[3].click();assert.equal(limpou,1);
 const caixa=new No('div');const removidos=[];
 l.etiquetasDosFiltros(caixa,[{chave:'categoria',rotulo:'Categoria',valor:'A+D'}],{aoRemover:k=>removidos.push(k)});
 assert.equal(caixa.hidden,false);assert.equal(caixa.children[1].getAttribute('aria-label'),'Remover filtro Categoria: A+D');
 caixa.children[1].click();assert.deepEqual(removidos,['categoria']);
 l.etiquetasDosFiltros(caixa,[],{aoRemover(){}});assert.equal(caixa.hidden,true);
});
test('filtros combinados: busca, categoria, unidades, situações, habilitação, modalidade e LADV juntos (bateFiltros)',()=>{
 const ctx={etapa:a=>a.etapa,categorias:a=>a.categorias,principal:a=>a.unidadePrincipal,carro:a=>a.unidadeCarro};
 const base=(o={})=>aluno({etapa:'Aulas práticas',unidadePrincipal:'Cobilandia',unidadeCarro:'SantaRita',categorias:['A','B'],situacaoLiberacaoId:4,contrato:{tipoCnh:'1',agendamentoLiberadoEm:'2026-12-01T10:00:00Z'},ladv:{situacaoId:3,regular:true},...o});
 const alvo=base({id:'alvo'});
 const outros=[
  base({id:'nome',nome:'Maria Souza',email:'maria@exemplo.invalid',cpf:'20220220202',telefone:'27911111111'}),
  base({id:'categoria',categorias:['A']}),
  base({id:'principal',unidadePrincipal:'Itaparica'}),
  base({id:'carro',unidadeCarro:'Itaparica'}),
  base({id:'status',situacoes:situacoes({status:'Inativo'})}),
  base({id:'etapa',etapa:'Prova teórica'}),
  base({id:'exames',situacoes:situacoes({examesMedicos:'Vencido'})}),
  base({id:'agendamento',situacoes:situacoes({agendamento:'Com aula marcada'})}),
  base({id:'habilitacao',situacaoLiberacaoId:2}),
  base({id:'modalidade',contrato:{tipoCnh:'2'}}),
  base({id:'ladv',ladv:{situacaoId:5}})];
 const todos=[alvo,...outros];
 const f={busca:'joao',categoria:'AB',status:'Ativo',situacao:'Aulas práticas',principal:'Cobilandia',carro:'SantaRita',exames:'Em dia',psicologica:'Em dia',aulas:'Com saldo para agendar',agendamento:'Parado',habilitacao:'Liberado',modalidade:'1',ladv:'regular'};
 assert.deepEqual(b.filtrarAlunos(todos,f,ctx).map(a=>a.id),['alvo'],'todos os filtros juntos: só o aluno que bate em todos');
 // Cada filtro sozinho tira só o aluno que difere nele.
 for(const k of Object.keys(f)){const so={[k]:f[k]};const fora=b.filtrarAlunos(todos,so,ctx).map(a=>a.id);assert.ok(fora.includes('alvo'),k);}
 const sozinho=(k,v)=>b.filtrarAlunos(todos,{[k]:v},ctx).map(a=>a.id);
 assert.equal(sozinho('categoria','AB').includes('categoria'),false);
 assert.equal(sozinho('principal','Cobilandia').includes('principal'),false);
 assert.equal(sozinho('carro','SantaRita').includes('carro'),false);
 assert.equal(sozinho('status','Ativo').includes('status'),false);
 assert.equal(sozinho('situacao','Aulas práticas').includes('etapa'),false);
 assert.equal(sozinho('exames','Em dia').includes('exames'),false);
 assert.equal(sozinho('agendamento','Parado').includes('agendamento'),false);
 assert.equal(sozinho('habilitacao','Liberado').includes('habilitacao'),false);
 assert.equal(sozinho('modalidade','1').includes('modalidade'),false);
 assert.equal(sozinho('ladv','regular').includes('ladv'),false);
 assert.deepEqual(sozinho('busca','maria'),['nome']);
 // CPF exato com a categoria: o CPF bate, mas a categoria tira (a combinação não ignora nenhum filtro).
 assert.deepEqual(b.filtrarAlunos(todos,{busca:'202.202.202-02',categoria:'AB'},ctx).map(a=>a.id),['nome']);
 assert.deepEqual(b.filtrarAlunos(todos,{busca:'20220220202',categoria:'D'},ctx),[]);
 // Busca curta não filtra, mas os outros filtros continuam.
 assert.deepEqual(b.filtrarAlunos(todos,{busca:'jo',ladv:'vencida'},ctx).map(a=>a.id),['ladv']);
 assert.equal(b.bateCategoria(['A','B','D'],'AD'),true);assert.equal(b.bateCategoria(['A'],'AD'),false);assert.equal(b.bateCategoria([],''),true);
});

test('etiquetas, "Mais filtros · N ativo(s)" e ordenação por etapa e habilitação',()=>{
 const rotulos=[['busca','Buscar aluno'],['categoria','Categoria'],['status','Status do aluno'],['situacao','Etapa'],['principal','Unidade principal'],['exames','Exames médicos'],['ladv','LADV']];
 const naLinha=['busca','categoria','status','situacao','principal'];
 const f={busca:'  joao ',categoria:'AD',status:'',situacao:'',principal:'',exames:'Vencido',ladv:'regular'};
 const ativos=b.filtrosAtivos(f,rotulos,(k,v)=>k==='categoria'?'A+D':k==='ladv'?'Regular':v);
 assert.deepEqual(ativos,[{chave:'busca',rotulo:'Buscar aluno',valor:'joao'},{chave:'categoria',rotulo:'Categoria',valor:'A+D'},{chave:'exames',rotulo:'Exames médicos',valor:'Vencido'},{chave:'ladv',rotulo:'LADV',valor:'Regular'}]);
 assert.equal(b.contarMaisFiltros(f,naLinha),2);assert.equal(b.textoMaisFiltros(2),'Mais filtros · 2 ativo(s)');assert.equal(b.textoMaisFiltros(0),'Mais filtros');
 // A busca curta ou só com espaços não vira etiqueta.
 assert.deepEqual(b.filtrosAtivos({...f,busca:'jo',exames:'',ladv:''},rotulos).map(x=>x.chave),['categoria']);
 assert.deepEqual(b.filtrosAtivos({busca:'   '},rotulos),[]);
 // Remover a etiqueta: a caixa mostra as que sobram e esconde quando não sobra nenhuma.
 const caixa=new No('div');const removidos=[];
 l.etiquetasDosFiltros(caixa,ativos,{aoRemover:k=>removidos.push(k)});
 assert.equal(caixa.children.length,5);caixa.children[3].click();assert.deepEqual(removidos,['exames']);
 l.etiquetasDosFiltros(caixa,b.filtrosAtivos({...f,exames:''},rotulos),{aoRemover(){}});
 assert.equal(caixa.children.length,4);assert.equal(b.contarMaisFiltros({...f,exames:''},naLinha),1);
 // Ordenação: a etapa pela ordem da jornada e a habilitação com quem já agenda primeiro (não pelo texto).
 const alunos=[{nome:'C',etapa:'Habilitado',situacaoLiberacaoId:1},{nome:'A',etapa:'Prova prática B',situacaoLiberacaoId:4},{nome:'B',etapa:'Exames médicos',situacaoLiberacaoId:3}];
 const chaves=[a=>a.nome,null,null,a=>b.ordemDaEtapa(a.etapa),a=>b.ordemDaHabilitacao(a)];
 assert.deepEqual(b.ordenarAlunos(alunos,{coluna:3,direcao:1},chaves).map(a=>a.nome),['B','A','C']);
 assert.deepEqual(b.ordenarAlunos(alunos,{coluna:3,direcao:-1},chaves).map(a=>a.nome),['C','A','B']);
 assert.deepEqual(b.ordenarAlunos(alunos,{coluna:4,direcao:1},chaves).map(a=>a.nome),['A','B','C']);
 assert.deepEqual(b.ordenarAlunos(alunos,{coluna:0,direcao:-1},chaves).map(a=>a.nome),['C','B','A']);
 assert.equal(b.ordenarAlunos(alunos,{coluna:null,direcao:1},chaves),alunos,'sem coluna, a ordem de chegada');
});

test('carregando: esqueleto de 6 linhas escondido do leitor de tela, com as 6 colunas',()=>{
 const wrap=l.tabelaCarregando(),linhas=wrap.todos(n=>n.tagName==='TR').slice(1);
 assert.equal(linhas.length,6);assert.ok(linhas.every(t=>t.getAttribute('aria-hidden')==='true'));
 assert.deepEqual(linhas[0].children.map(td=>td.dataset.label),[...l.COLUNAS_DA_BUSCA]);
 assert.equal(wrap.classe('op-busca-skel').length,6*9);
});


test('tela: os filtros da prévia em unidadeOperador, sem a máscara de CPF na busca, e o CSS da lista estreita',()=>{
 const tela=ler('nivel-1-operador/js/components/unidadeOperador.js'),css=ler('nivel-1-operador/css/unidade.css');
 assert.match(tela,/filtros\.busca\.placeholder='Nome, CPF, telefone ou e-mail'/);
 assert.doesNotMatch(tela,/ativarMascaraCpf\(filtros\.busca/);
 assert.match(tela,/status:select\(\[\['','Todos'\],\.\.\.STATUS_DO_ALUNO\]\)/);
 assert.match(tela,/situacao:select\(\[\['','Todas'\],\.\.\.ETAPAS_DA_BUSCA\]\)/);
 // A habilitação só com o contrato da API (no modo local o aluno sem contrato não teria opção).
 assert.match(tela,/\.\.\.\(comSituacoes\?\{habilitacao:select\(\[\['','Todas'\],\.\.\.HABILITACAO_PARA_AGENDAR\]\)\}:\{\}\)/);
 assert.match(tela,/\.\.\.\(comSituacoes\?\{exames:select/);
 assert.match(tela,/const NA_LINHA=\['busca','categoria','status','situacao','principal'\];/);
 // A lista usa a mesma função testada acima (filtrarAlunos), sem conta à parte na tela.
 assert.match(tela,/filtrarAlunos\(dados\.alunos,f,\{etapa:etapaDaBusca,categorias:categoriasDoAluno,principal,carro\}\)/);
 // O selo da ficha segue o Status da lista (sem telefone não fica Incompleto).
 assert.match(tela,/const situacaoCadastro=a=>\{const s=statusDoAluno\(a\);/);assert.doesNotMatch(tela,/!a\.telefone\?'Incompleto'/);
 // Ao recarregar: "Carregando alunos…" com aria-busy e esqueleto.
 assert.match(tela,/cardAlunos\.setAttribute\('aria-busy','true'\);quantidade\.textContent='Carregando alunos…'/);
 assert.match(tela,/async function dadosAtualizados\(\)\{await consultarDados\(\);\}/);
 assert.match(tela,/lista\.id='op-busca-lista'/);
 // A comunicação na voz da agIA: nada atribuído a setor ou pessoa nos textos novos.
 const semComentarios=t=>t.replace(/^\s*\/\/.*$/gm,'');
 for(const arquivo of ['nivel-1-operador/js/buscaAlunos.js','nivel-1-operador/js/components/buscaAlunosLista.js'])assert.doesNotMatch(semComentarios(ler(arquivo)),/a (Recepção|Gerência) /i,arquivo);
 const blocoDaBusca=tela.slice(tela.indexOf('a busca nova. Na linha'),tela.indexOf('async function consultarDados'));
 assert.ok(blocoDaBusca.length>1000,'o bloco da busca em unidadeOperador');assert.doesNotMatch(semComentarios(blocoDaBusca),/a (Recepção|Gerência) /i,'unidadeOperador (busca)');
 assert.match(blocoDaBusca,/' · sem permissão para alterar'/);
 assert.match(css,/\.op-unidade \.op-local-filters\.op-busca-filtros\{grid-template-columns:minmax\(220px,2\.2fr\) repeat\(4,minmax\(96px,1fr\)\) auto\}/);
 assert.match(css,/#op-busca-lista\{container:busca-lista\/inline-size\}/);
 assert.match(css,/@container busca-lista \(max-width:759px\)\{/);
 assert.match(css,/\.op-badge\.op-status-erro\{/);
 assert.match(css,/\.op-busca-skel\{display:block;/);assert.match(css,/prefers-reduced-motion:reduce\)\{\.op-busca-skel\{animation:none\}/);
});
