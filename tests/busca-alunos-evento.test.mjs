// 15/12/2026 (pedido da sessão de indicadores): o clique num painel de indicadores abre Alunos e dispara no raiz o
// evento sipa-alunos-filtrar com o filtro. Aqui: as regras puras (buscaAlunos.js) e a ligação na tela
// (unidadeOperador.js). Os alunos são de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// O módulo lê window e document ao carregar (como em busca-alunos.test.mjs).
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-1-operador/html/operador-cfc.html'}};
globalThis.window.addEventListener??=()=>{};
globalThis.document??={createElement:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:()=>{}};
const {FILTRO_DO_EVENTO,valorDoEvento,bateContrato,bateCadastro,bateFiltros,SITUACOES_DO_CONTRATO}=await import('../nivel-1-operador/js/buscaAlunos.js');

const ler=c=>fs.readFileSync(new URL('../'+c,import.meta.url),'utf8');
const ctx={etapa:()=>'Aulas práticas',categorias:a=>a.categorias||[],principal:a=>a.unidadePrincipal||'',carro:()=>''};

test('evento: as chaves do pedido e o campo da busca de cada uma',()=>{
 assert.deepEqual({...FILTRO_DO_EVENTO},{status:'status',etapa:'situacao',exames:'exames',psicologico:'psicologica',aulas:'aulas',agendamento:'agendamento',
  liberacao:'habilitacao',contrato:'contrato',cadastradoDe:'cadastradoDe',cadastradoAte:'cadastradoAte',unidadeId:'principal',rotulo:'painel'});
 assert.deepEqual([...SITUACOES_DO_CONTRATO],['Vencendo em 60 dias','Vencido']);
});

test('evento: valores sem campo na tela são validados',()=>{
 assert.equal(valorDoEvento('contrato','Vencendo em 60 dias'),'Vencendo em 60 dias');
 assert.equal(valorDoEvento('contrato','vencendo'),'','fora da lista');
 assert.equal(valorDoEvento('cadastradoDe','2026-12-01'),'2026-12-01');
 assert.equal(valorDoEvento('cadastradoAte','01/12/2026'),'','só AAAA-MM-DD');
 assert.equal(valorDoEvento('painel','x'.repeat(100)).length,80);
 assert.equal(valorDoEvento('status','  Ativo '),'Ativo');
 assert.equal(valorDoEvento('status',null),'');
});

test('contrato: vencendo em 60 dias e vencido, pelos dias que a API calcula',()=>{
 const com=d=>({contrato:{diasParaVencer:d}});
 assert.ok(bateContrato(com(0),'Vencendo em 60 dias'));
 assert.ok(bateContrato(com(60),'Vencendo em 60 dias'));
 assert.ok(!bateContrato(com(61),'Vencendo em 60 dias'));
 assert.ok(!bateContrato(com(-1),'Vencendo em 60 dias'));
 assert.ok(bateContrato(com(-1),'Vencido'));
 assert.ok(!bateContrato({contrato:null},'Vencido'),'sem contrato não entra');
 assert.ok(!bateContrato(com(null),'Vencendo em 60 dias'),'sem a conta da API não entra');
 assert.ok(bateContrato(com(null),''),'sem filtro, todos');
});

test('cadastro: período pela data de criação, com as pontas incluídas',()=>{
 const a={criadoEm:'2026-12-10T14:30:00'};
 assert.ok(bateCadastro(a,'2026-12-10','2026-12-10'));
 assert.ok(bateCadastro(a,'2026-12-01',''));
 assert.ok(bateCadastro(a,'','2026-12-31'));
 assert.ok(!bateCadastro(a,'2026-12-11',''));
 assert.ok(!bateCadastro({criadoEm:null},'2026-12-01',''),'sem data não entra');
 assert.ok(bateCadastro({criadoEm:null},'',''),'sem filtro, todos');
});

test('combinação: parado com saldo e contrato vencendo junto com os outros filtros',()=>{
 const base={nome:'Aluno Teste',cpf:'52998224725',email:'',telefone:'',categorias:['B'],unidadePrincipal:'jardim-camburi',criadoEm:'2026-12-05',
  contrato:{diasParaVencer:30},situacoes:{status:'Ativo',examesMedicos:'Em dia',avaliacaoPsicologica:'Em dia',aulas:'Com saldo para agendar',agendamento:'Parado'}};
 const f={busca:'',categoria:'',status:'',situacao:'',principal:'',carro:'',exames:'',psicologica:'',aulas:'Com saldo para agendar',agendamento:'Parado',habilitacao:'',modalidade:'',ladv:'',
  contrato:'Vencendo em 60 dias',cadastradoDe:'2026-12-01',cadastradoAte:'2026-12-31',painel:'Alunos parados com saldo'};
 assert.ok(bateFiltros(base,f,ctx));
 assert.ok(!bateFiltros({...base,situacoes:{...base.situacoes,agendamento:'Com aula marcada'}},f,ctx));
 assert.ok(!bateFiltros({...base,contrato:{diasParaVencer:90}},f,ctx));
 assert.ok(!bateFiltros({...base,criadoEm:'2026-11-30'},f,ctx));
});

test('tela: ouve o evento no raiz, limpa, aplica só o que tem campo e lista; o Indicador tira o filtro inteiro',()=>{
 const tela=ler('nivel-1-operador/js/components/unidadeOperador.js');
 assert.match(tela,/raiz\.addEventListener\('sipa-alunos-filtrar',e=>aplicarFiltroDoEvento\(e\.detail\)\)/);
 assert.match(tela,/function aplicarFiltroDoEvento\(detalhe\)\{\s*if\(!detalhe\|\|typeof detalhe!=='object'\)return;\s*Object\.values\(filtros\)\.forEach\(c=>c\.value=''\);/);
 // Chave desconhecida: o laço só passa pelas chaves do FILTRO_DO_EVENTO; valor fora das opções do select não entra.
 assert.match(tela,/for\(const \[chave,campo\] of Object\.entries\(FILTRO_DO_EVENTO\)\)/);
 assert.match(tela,/if\(c\.tagName==='SELECT'\)\{if\(\[\.\.\.c\.options\]\.some\(o=>o\.value===v\)\)c\.value=v;\}/);
 assert.match(tela,/pagina=1;listar\(\);\s*\}\s*raiz\.addEventListener/);
 assert.match(tela,/\['painel','Indicador'\]/);
 assert.match(tela,/if\(k==='painel'\)\{limparFiltros\(\);focar\(\);return;\}/);
 // Os filtros sem campo não contam no "Mais filtros".
 assert.match(tela,/contarMaisFiltros\(f,SEM_CAMPO_NO_PAINEL\)/);
});
