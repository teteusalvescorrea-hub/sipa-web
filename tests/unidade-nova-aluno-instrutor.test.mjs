// Tarefa 19 (ponta solta): a unidade nova que o Master cadastra existe para o aluno e para o instrutor. Eles não leem o
// GET unidades (é da equipe): a unidade vem do alunos/me, das aulas e do motoristas/me e entra no catálogo no carregamento
// integrado; as listas de unidades do aluno são lidas na hora, não no import. fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window={location:{hostname:'localhost',href:'http://localhost/aluno/html/agendamento.html'}};
const guardado=new Map();
globalThis.sessionStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
let respostas=[];
globalThis.fetch=async(url,init={})=>{
 const r=respostas.find(x=>x.quando(String(url),init.method));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>(m||'GET')===metodo&&u.includes(trecho),corpo,status});
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

const catalogo=await import('../shared/js/catalogoUnidades.js');
const {unidadesLocais,normalizarUnidadeLocal,nomeUnidadeLocal}=await import('../aluno/js/domain/dominioAluno.js');
const {normalizarPreferenciasAutomaticas,HORAS_AGENDAMENTO}=await import('../aluno/js/domain/agendamentoAluno.js');
const {opcoesUnidades}=await import('../aluno/js/components/preferenciasAluno.js');
const {criarServicoAluno,unidadesDoAlunoNaApi}=await import('../aluno/js/services/alunoIntegrado.js');
const {criarServicoInstrutor,unidadesDoInstrutorNaApi}=await import('../instrutor/js/services/instrutorIntegrado.js');
const {localCarro}=await import('../shared/js/operacaoCarro.js');
const {nomeLocalDaReserva}=await import('../shared/components/localAula.js');
const {locaisDoAluno}=await import('../aluno/js/components/informacoesImportantes.js');

const NOVA={id:'9b1f7a52-0000-4000-8000-000000000019',nome:'Praia da Costa'};
const aulaApi={id:'a1',alunoId:'al1',motoristaId:'m1',motoristaNome:'Instrutor Um',veiculoId:'v1',veiculoModelo:'Onix',veiculoPlaca:'ABC1D23',
 categoria:{valor:2,descricao:'B'},status:{valor:1,descricao:'Confirmada'},dataHoraInicio:'2026-12-07T09:00:00',dataHoraFim:'2026-12-07T09:50:00',unidade:'Praia da Costa',unidadeId:NOVA.id};
const alunoApi={id:'al1',nome:'Aluno Fictício',cpf:'52998224725',aulasContratadas:10,aulasRealizadas:0,percentualProgresso:0,
 unidades:[{...NOVA,autoescolaId:'ae1',autoescolaNome:'Autoescola Fictícia'}],
 matriculas:[{unidadeBase:NOVA,unidadeCarro:NOVA,tipoCambio:{valor:1,descricao:'Manual'}}],
 saldos:[{categoria:{valor:2,descricao:'B'},contratadas:10,disponiveis:9,agendadas:1,realizadas:0,faltas:0,retidas:0}]};

test('as listas do aluno não são montadas no import (seguem o catálogo na hora)',()=>{
 for(const arquivo of ['aluno/js/domain/agendamentoAluno.js','aluno/js/components/preferenciasAluno.js','aluno/js/domain/dominioAluno.js'])
  assert.doesNotMatch(ler(arquivo),/^(export\s+)?const\s+\w+\s*=\s*(Object\.freeze\()?UNIDADES_INSTITUCIONAIS\.map/m,arquivo);
 assert.doesNotMatch(ler('aluno/js/components/painelAluno.js'),/UNIDADES_LOCAIS/);
 assert.match(ler('aluno/js/services/alunoIntegrado.js'),/registrarUnidadesDaApi\(unidadesDoAlunoNaApi\(aluno,aulas,mensagens\|\|\[\]\)\);\s*\n\s*const novo=adaptarDadosAluno/);
});

test('unidades do aluno na API: alunos/me, matrícula, aulas e avisos; só o que tem nome',()=>{
 const l=unidadesDoAlunoNaApi({unidades:[{id:'u1',nome:'Cobilândia'}],matriculas:[{unidadeBase:{id:'u2',nome:'Itaparica'},unidadeCarro:null}]},[{unidade:'Praia da Costa'},{unidade:''}],[{unidade:{id:'u3',nome:'Barra'}},{}]);
 assert.deepEqual(l.map(u=>u.nome),['Cobilândia','Itaparica','Praia da Costa','Barra']);
 assert.deepEqual(unidadesDoAlunoNaApi(null),[]);
});

test('aluno na unidade nova: depois do carregamento ela aparece em todas as listas e telas',async()=>{
 const p={categoria:'B',unidades:['Praia da Costa'],dias:[1],horarios:[HORAS_AGENDAMENTO[0]],quantidade:1};
 // Antes do carregamento a unidade nova não existe para o aluno (o problema do revisor).
 assert.equal(unidadesLocais().includes('Praia da Costa'),false);
 assert.throws(()=>normalizarPreferenciasAutomaticas(p),/Seleção inválida: unidades\./);
 respostas=[rota('GET','alunos/me/mensagens',[]),rota('GET','alunos/me/acompanhamento',null),rota('GET','alunos/me',alunoApi),rota('GET','contratacoes',[]),rota('GET','/api/agendamentos?',[aulaApi])];
 const d=await criarServicoAluno().carregar();
 // Agendamento: a unidade da aula de carro está na lista e com o nome da unidade.
 const chave=normalizarUnidadeLocal(d.aluno.unidadeCarro||d.aluno.unidade);
 assert.equal(chave,'Praia da Costa');assert.ok(unidadesLocais().includes(chave));
 assert.equal(nomeUnidadeLocal(chave),'Unidade Praia da Costa');
 assert.equal(nomeLocalDaReserva({categoria:'B',data:'2026-12-07',unidade:chave}),'Unidade Praia da Costa');
 const local=localCarro(d.aluno,'2026-12-07');assert.equal(local.nome,'Unidade Praia da Costa');assert.equal(local.endereco,'');
 // Preferências do agendamento automático: a opção existe e a seleção é válida.
 assert.deepEqual(opcoesUnidades().find(([id])=>id==='Praia da Costa'),['Praia da Costa','Unidade Praia da Costa']);
 assert.deepEqual(normalizarPreferenciasAutomaticas(p).unidades,['Praia da Costa']);
 assert.deepEqual(normalizarPreferenciasAutomaticas({...p,unidades:['Unidade Praia da Costa']}).unidades,['Praia da Costa']);
 // Minhas aulas e Início: a aula da unidade nova tem nome.
 assert.equal(d.aulas[0].unidade,'Praia da Costa');assert.equal(catalogo.nomeUnidadeInstitucional(d.aulas[0].unidade),'Unidade Praia da Costa');
 // Meus documentos (informações importantes): "KM" + nome, sem endereço inventado.
 const [carro]=locaisDoAluno({unidade:d.aluno.unidade,unidadeCarro:d.aluno.unidadeCarro,categorias:['B']});
 assert.equal(carro.itens[0].texto,'Aulas de carro na KM Praia da Costa.');assert.equal(carro.itens[0].endereco,'');
 // Sem endereço na API, sem link de mapa (antes saía uma busca com vírgulas soltas); as do catálogo continuam com link.
 assert.equal(catalogo.pesquisaMapsUnidade('Praia da Costa'),null);
 assert.match(catalogo.pesquisaMapsUnidade('Cobilândia'),/^https:\/\/www\.google\.com\/maps\/search\//);
 // Recarregar não duplica a unidade no catálogo.
 const antes=catalogo.UNIDADES_INSTITUCIONAIS.length;await criarServicoAluno().carregar();
 assert.equal(catalogo.UNIDADES_INSTITUCIONAIS.length,antes);
 assert.equal(catalogo.UNIDADES_INSTITUCIONAIS.filter(u=>u.id==='Praia da Costa').length,1);
});

test('aluno das unidades do catálogo: nada entra no catálogo',async()=>{
 const antes=catalogo.UNIDADES_INSTITUCIONAIS.map(u=>u.id);
 const fixo={...alunoApi,unidades:[{id:'u1',nome:'Cobilândia'},{id:'u2',nome:'Unidade Centro de Vila Velha'}],matriculas:[{unidadeBase:{id:'u1',nome:'Cobilândia'},unidadeCarro:{id:'u3',nome:'KM Centro'}}]};
 respostas=[rota('GET','alunos/me/mensagens',[]),rota('GET','alunos/me/acompanhamento',null),rota('GET','alunos/me',fixo),rota('GET','contratacoes',[]),rota('GET','/api/agendamentos?',[{...aulaApi,unidade:'Cobilândia'}])];
 await criarServicoAluno().carregar();
 assert.deepEqual(catalogo.UNIDADES_INSTITUCIONAIS.map(u=>u.id),antes);
});

test('instrutor na unidade nova: o painel mostra o nome dela (vínculo e aulas)',async()=>{
 assert.deepEqual(unidadesDoInstrutorNaApi({vinculos:[{unidades:[{id:'u1',nome:'Barra do Jucu'}]},{unidades:null}]},[{unidade:'Ponta da Fruta'},{unidade:null}]).map(u=>u.nome),['Barra do Jucu','Ponta da Fruta']);
 assert.equal(catalogo.obterUnidadeInstitucional('Barra do Jucu'),null);
 respostas=[rota('GET','motoristas/me/aulas',[{...aulaApi,unidade:'Ponta da Fruta'}]),
  rota('GET','motoristas/me/agenda',{dia:'2026-12-07',faixas:[],aulas:[{...aulaApi,id:'a2',unidade:'Interlagos'}],inconsistencias:[]}),
  rota('GET','motoristas/me',{id:'m1',nome:'Instrutor Um',categorias:[{valor:2}],vinculos:[{unidades:[{id:'u9',nome:'Barra do Jucu'}]}]}),
  rota('GET','veiculos',[])];
 const s=criarServicoInstrutor(),d=await s.dados();
 assert.equal(d.instrutor.unidade,'Barra do Jucu');
 assert.equal(catalogo.obterUnidadeInstitucional(d.instrutor.unidade)?.nome,'Unidade Barra do Jucu');
 assert.equal(catalogo.obterUnidadeInstitucional(d.aulas[0].unidade)?.nome,'Unidade Ponta da Fruta');
 // Sem endereço na API: o cartão do perfil mostra "Endereço não informado" e não monta link de mapa.
 assert.equal(catalogo.obterUnidadeInstitucional('Barra do Jucu').enderecoCompleto,'');
 assert.equal(catalogo.pesquisaMapsUnidade('Barra do Jucu'),null);
 const agenda=await s.agendaHoje();
 assert.equal(catalogo.obterUnidadeInstitucional(agenda.aulas[0].unidade)?.nome,'Unidade Interlagos');
});
