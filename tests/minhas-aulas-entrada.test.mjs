// 14/12/2026 (rodada da agIA, seção 8, prévia previa-minhas-aulas aprovada pelo João): as regras puras da entrada nova de
// Minhas aulas. A montagem na tela está em minhas-aulas-agia.test.mjs. Nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/aluno/html/minhas-aulas.html'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
globalThis.fetch=async()=>{throw new Error('sem rede no teste');};

const {MARCA}=await import('../shared/js/marca.js');
const {quandoRelativo,resumoDasProximas,situacaoDaAntecipacao,partesBrasilia,ROTA_ANTECIPACAO}=await import('../aluno/js/components/proximaAula.js');
const {selecionarPaginaAulas,tiposPresentes,categoriasPresentes,mesDaAula}=await import('../aluno/js/components/filtrosAulas.js');
const {situacaoDaAulaDoAluno}=await import('../aluno/js/components/painelAluno.js');
const {janelas,inicioDoHistorico,comecoDoHistorico,situacaoDoHistorico}=await import('../aluno/js/services/alunoIntegrado.js');
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('próxima aula: "Hoje", "Amanhã" e "Em N dias" pelo dia de Brasília; o total separa as que aguardam aceite',()=>{
 const agora=Date.parse('2026-12-06T13:00:00Z');// 10:00 em Brasília
 assert.equal(quandoRelativo('2026-12-06T22:00:00-03:00',agora),'Hoje');
 assert.equal(quandoRelativo('2026-12-07T01:30:00Z',agora),'Hoje','22:30 de Brasília ainda é hoje');
 assert.equal(quandoRelativo('2026-12-07T08:00:00-03:00',agora),'Amanhã');
 assert.equal(quandoRelativo('2026-12-08T14:00:00-03:00',agora),'Em 2 dias');
 assert.deepEqual(partesBrasilia('2026-12-08T17:00:00Z'),{data:'2026-12-08',hora:'14:00',ddmm:'08/12',ddmmaaaa:'08/12/2026',dia:2});
 assert.equal(partesBrasilia('x'),null);
 assert.equal(resumoDasProximas([{status:1},{status:3},{status:1}]),'2 confirmadas · 1 aguardando aceite');
 assert.equal(resumoDasProximas([{status:1}]),'1 confirmada');
 assert.equal(resumoDasProximas([]),'0 confirmadas');
});

test('faixa da agIA: oportunidades, procurando ou sem disponibilidade; com bloqueio, sem faixa; voz da agIA',()=>{
 const com=situacaoDaAntecipacao({oportunidades:[{}],disponibilidade:{ativa:true}});
 assert.deepEqual(com,{estado:'com',destaque:'A '+MARCA+' encontrou 1 oportunidade para antecipar suas aulas.',texto:'Nada muda sem a sua confirmação.',acao:'Ver oportunidades'});
 assert.equal(situacaoDaAntecipacao({oportunidades:[{},{},{}]}).destaque,'A agIA encontrou 3 oportunidades para antecipar suas aulas.');
 const procurando=situacaoDaAntecipacao({oportunidades:[],disponibilidade:{ativa:true,desde:'2026-12-01T09:30:00'}});
 assert.equal(procurando.estado,'procurando');
 assert.equal(procurando.texto,'Ela continua procurando nos dias e horários que você informou em 01/12.');
 assert.equal(situacaoDaAntecipacao({disponibilidade:{ativa:true,desde:null}}).texto,'Ela continua procurando nos dias e horários que você informou.');
 const sem=situacaoDaAntecipacao({oportunidades:[],disponibilidade:{ativa:false}});
 assert.deepEqual([sem.estado,sem.acao],['semdisp','Informar disponibilidade']);
 assert.equal(situacaoDaAntecipacao({bloqueio:'Pendências no cadastro.',oportunidades:[{}]}),null);
 assert.equal(situacaoDaAntecipacao(null),null);
 assert.equal(ROTA_ANTECIPACAO,'antecipacao.html');
 for(const s of [com,procurando,sem])assert.doesNotMatch(s.destaque+' '+s.texto,/Recepção|Gerência|Diretoria|equipe/i);
});

test('lista: o filtro por tipo (com a reposição pelo vínculo), os tipos e as categorias presentes e o mês de Brasília',()=>{
 const aulas=[{id:'a',tipoAula:1,categoria:'B',inicio:'2026-11-02T10:00:00-03:00'},{id:'b',tipoAula:{valor:2,descricao:'Aula extra'},categoria:'A',inicio:'2026-11-03T10:00:00-03:00'},
  {id:'c',tipoAula:1,categoria:'A',inicio:'2026-11-04T10:00:00-03:00'},{id:'d',categoria:'B',inicio:'2026-11-05T10:00:00-03:00'}];
 assert.deepEqual(selecionarPaginaAulas(aulas,{tipo:'1'}).itens.map(a=>a.id),['a','c']);
 assert.deepEqual(selecionarPaginaAulas(aulas,{tipo:'2'}).itens.map(a=>a.id),['b']);
 assert.deepEqual(selecionarPaginaAulas(aulas,{tipo:'1',categoria:'A'}).itens.map(a=>a.id),['c']);
 // tipoDe: a aula ligada à reposição do atestado conta como tipo 6.
 const tipoDe=a=>a.id==='d'?6:Number(a.tipoAula?.valor??a.tipoAula)||0;
 assert.deepEqual(selecionarPaginaAulas(aulas,{tipo:'6'},1,5,tipoDe).itens.map(a=>a.id),['d']);
 assert.deepEqual(tiposPresentes(aulas),[1,2]);
 assert.deepEqual(tiposPresentes(aulas,tipoDe),[1,2,6]);
 assert.deepEqual(categoriasPresentes(aulas),['A','B']);
 // Sem filtro, a paginação de sempre (5 por página).
 assert.equal(selecionarPaginaAulas(Array.from({length:12},(_,i)=>({id:String(i),inicio:'2026-11-01T10:00:00-03:00'}))).paginas,3);
 assert.deepEqual(mesDaAula('2026-12-01T01:00:00Z'),{chave:'2026-11',nome:'novembro de 2026'},'22:00 de 30/11 em Brasília');
 assert.deepEqual(mesDaAula('2026-03-10T10:00:00-03:00'),{chave:'2026-03',nome:'março de 2026'});
 assert.equal(mesDaAula(''),null);
});

test('situação: a reserva que passou sem aceite é "Expirada sem aceite"; as outras como antes',()=>{
 const agora=Date.parse('2026-12-06T13:00:00Z');
 const aula=(status,inicio,extra={})=>({status,inicio,fim:new Date(Date.parse(inicio)+50*60000).toISOString(),...extra});
 assert.equal(situacaoDaAulaDoAluno(aula(3,'2026-12-01T10:00:00-03:00'),agora),'Expirada sem aceite');
 assert.equal(situacaoDaAulaDoAluno(aula(3,'2026-12-09T10:00:00-03:00'),agora),'Reservada · aguardando aceite');
 assert.equal(situacaoDaAulaDoAluno(aula(1,'2026-12-09T10:00:00-03:00'),agora),'Confirmada');
 assert.equal(situacaoDaAulaDoAluno(aula(1,'2026-12-06T09:30:00-03:00'),agora),'Em andamento');
 assert.equal(situacaoDaAulaDoAluno(aula(1,'2026-12-05T09:30:00-03:00'),agora),'Aguardando registro de presença');
 assert.deepEqual([2,4,5,6].map(s=>situacaoDaAulaDoAluno(aula(s,'2026-12-01T10:00:00-03:00'),agora)),['Cancelada','Recusada','Presente','Falta']);
 assert.equal(situacaoDaAulaDoAluno(aula(6,'2026-12-01T10:00:00-03:00',{solicitacaoMedica:{status:'aprovado'}}),agora),'Falta · atestado aprovado');
 assert.equal(situacaoDaAulaDoAluno(aula(2,'2026-12-01T10:00:00-03:00',{solicitacaoMedica:{status:'recepcao'}}),agora),'Atestado em análise');
});

test('"Ver aulas anteriores": cada clique soma 92 dias para trás, em janelas de até 92 dias e sem buraco',()=>{
 const base=janelas('2026-12-14');
 assert.deepEqual(base.map(j=>[j.de,j.ate]),[['2026-09-14','2026-12-15'],['2026-12-15','2027-03-17']],'as duas janelas de sempre');
 const mais=janelas('2026-12-14',2);
 assert.equal(mais.length,4);
 assert.deepEqual(mais.slice(2).map(j=>[j.de,j.ate]),[['2026-06-14','2026-09-14'],['2026-03-14','2026-06-14']]);
 const dias=(a,b)=>(Date.parse(b)-Date.parse(a))/864e5;
 for(const j of mais){assert.ok(dias(j.de,j.ate)<=92,j.de+' a '+j.ate);assert.deepEqual(j.status,[1,2,3,4,5,6,7]);}
 assert.equal(inicioDoHistorico('2026-12-14'),'2026-09-14');
 assert.equal(inicioDoHistorico('2026-12-14',2),'2026-03-14');
 // O serviço com a API (janelas pedidas, cache e fim do histórico) está em minhas-aulas-historico.test.mjs.
});

test('"Ver aulas anteriores" tem fim: antes da primeira contratação ou, sem a data dela, na janela anterior vazia',()=>{
 // O começo do histórico: o dia da primeira contratação; com aula lida antes dela, não vale.
 assert.equal(comecoDoHistorico([{criadoEm:'2026-05-10T09:00:00'},{criadoEm:'2026-03-02T15:00:00'},{criadoEm:null}],[]),'2026-03-02');
 assert.equal(comecoDoHistorico([],[]),null);
 assert.equal(comecoDoHistorico([{criadoEm:'2026-03-02T15:00:00'}],[{dataHoraInicio:'2026-02-20T08:00:00'}]),null);
 // Com a data: a tela mostra desde a contratação quando a janela já passou dela.
 assert.deepEqual(situacaoDoHistorico({hoje:'2026-12-14',comeco:'2026-03-02'}),{historicoDesde:'2026-09-14',historicoEstendido:false,historicoCompleto:false});
 assert.deepEqual(situacaoDoHistorico({hoje:'2026-12-14',anteriores:2,comeco:'2026-03-20'}),{historicoDesde:'2026-03-20',historicoEstendido:true,historicoCompleto:true});
 assert.deepEqual(situacaoDoHistorico({hoje:'2026-12-14',comeco:'2026-10-01'}),{historicoDesde:'2026-10-01',historicoEstendido:false,historicoCompleto:true},'aluno novo: nada antes');
 // Sem a data: acaba na primeira janela anterior vazia (a de sempre, vazia, não encerra).
 assert.equal(situacaoDoHistorico({hoje:'2026-12-14',ultimaVazia:true}).historicoCompleto,false);
 assert.deepEqual(situacaoDoHistorico({hoje:'2026-12-14',anteriores:1,ultimaVazia:true}),{historicoDesde:'2026-06-14',historicoEstendido:true,historicoCompleto:true});
 assert.equal(situacaoDoHistorico({hoje:'2026-12-14',anteriores:1,ultimaVazia:false}).historicoCompleto,false);
});

test('Minhas aulas: a página troca o resumo pelo cartão da próxima aula; textos novos na voz da agIA, sem setor',()=>{
 const html=ler('aluno/html/minhas-aulas.html');
 assert.match(html,/<section class="proxima-aula" id="proxima-aula" aria-label="Próxima aula" hidden><\/section>/);
 assert.doesNotMatch(html,/class="lessons-summary"/);
 assert.match(html,/id="lessons-count"/);
 assert.match(html,/<link rel="modulepreload" href="\.\.\/js\/components\/proximaAula\.js">/);
 const semComentarios=p=>ler(p).replace(/^\s*\/\/.*$/gm,'');
 // 14/12/2026 (revisão): o erro de carregamento (integrado.js) e o cartão do atestado entram; "equipe da autoescola"
 // também é setor (seção 1.1: "fale com a sua unidade pelo chat").
 for(const p of ['aluno/js/components/proximaAula.js','aluno/js/components/filtrosAulas.js','aluno/js/integrado.js','aluno/js/components/atestadosAluno.js'])
  assert.doesNotMatch(semComentarios(p),/equipe da autoescola|Recepção|Gerência|Diretoria|AgIA/,p);
 assert.match(ler('aluno/js/integrado.js'),/'Não foi possível falar com o servidor\. Tente novamente em instantes\.'/);
 // Painéis enxutos: sem texto explicativo na entrada (a situação "aguardando aceite" já está no selo).
 for(const p of ['aluno/js/components/proximaAula.js','aluno/js/components/filtrosAulas.js'])
  assert.doesNotMatch(semComentarios(p),/Quando você agendar|está aguardando o aceite|estão no topo/,p);
 // O resumo antigo saiu do HTML e o painel não escreve mais nele.
 assert.doesNotMatch(semComentarios('aluno/js/components/painelAluno.js'),/total-lessons|next-lesson-summary|\.lessons-summary/);
 // A faixa da agIA usa o consultarAntecipacao da página Antecipar aulas (adaptado), um só no serviço (junção de 14/12/2026).
 assert.equal(semComentarios('aluno/js/services/alunoIntegrado.js').match(/consultarAntecipacao:/g)?.length,1);
 assert.match(ler('aluno/js/components/painelAluno.js'),/servico\.consultarAntecipacao\(\)\.then\(r=>trocarFaixaDaAgia/);
 const css=ler('aluno/css/minhas-aulas.css');
 for(const classe of ['.proxima-aula-principal','.proxima-aula-seguintes','.proxima-aula-agia','.aulas-filtros','.aulas-tipos-ajuda','.aulas-mes','.aulas-anteriores','.aulas-recolhida','.aula-selos'])
  assert.ok(css.includes(classe),classe);
 assert.doesNotMatch(css,/--pv-h/,'nada da faixa da prévia');
});
