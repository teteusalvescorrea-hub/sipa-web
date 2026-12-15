// 07/12/2026 (rodada da agIA, B1, #11, #12 e #23): "Exames médicos" e "Avaliação psicológica" separados na ficha, no
// histórico e no aluno; o toxicológico só informativo; o e-mail opcional para o aluno com CPF.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {editarCadastro,salvarExamesFicha,examesAlterados,linhaTempoAluno,EXAMES_FICHA,GRUPOS_EXAMES_FICHA} from '../nivel-1-operador/js/fichaOperador.js';
import * as r from '../nivel-1-operador/js/dominioOperador.js';
import {etapasDoBloqueio} from '../aluno/js/components/bloqueioAgendamento.js';
import {MARCA} from '../shared/js/marca.js';
// O serviço da equipe lê a configuração da API no carregamento: a janela mínima antes do import (nada sai da máquina).
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const {adaptarAlunoEquipe}=await import('../shared/js/services/administracaoIntegrada.js');

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const op={nivel:2,id:'op',unidade:'Itaparica',permissoes:['consultar','verificar','editar-cadastro','editar-categoria']},agora=new Date('2026-10-21T17:35:00Z');
const fixture=()=>({alunos:[{id:'a',nome:'Aluno Original',cpf:'52998224725',nascimento:'2000-01-01',telefone:'27999999999',email:'teste@example.invalid',tipoCambio:'manual',categoria:'AB',unidade:'Itaparica',unidadePrincipal:'Itaparica',unidadeCarro:'Cobilândia',historico:[],etapas:{},exames:{}}],contasAlunos:[],aulas:[],recursos:[]});

test('ficha: os nomes da API e os grupos Exames médicos (com o toxicológico) e Avaliação psicológica',()=>{
 assert.deepEqual(EXAMES_FICHA,{toxicologico:'Exame toxicológico',oftalmologico:'Exame oftalmológico',psicologico:'Avaliação psicológica',medico:'Exame médico'});
 assert.deepEqual(GRUPOS_EXAMES_FICHA.exames.tipos,['toxicologico','oftalmologico','medico']);
 assert.deepEqual(GRUPOS_EXAMES_FICHA.psicologica.tipos,['psicologico']);
 assert.deepEqual(Object.values(GRUPOS_EXAMES_FICHA).flatMap(g=>g.tipos).sort(),Object.keys(EXAMES_FICHA).sort(),'cada exame em um grupo só');
});

test('ficha: salvar gera um evento por grupo, com o título de cada um; sem mudança, nada muda',()=>{
 let e=salvarExamesFicha(fixture(),op,'a',{oftalmologico:'Aprovado',medico:'Pendente'},'ex1',agora);
 assert.deepEqual(e.alunos[0].historico.map(h=>[h.id,h.tipo,h.titulo]),[['ex1','exames','Exames médicos atualizados']]);
 assert.deepEqual(e.alunos[0].historico[0].dados,[{campo:'Exame oftalmológico',antes:'Não informado',depois:'Aprovado'},{campo:'Exame médico',antes:'Não informado',depois:'Pendente'}]);
 e=salvarExamesFicha(e,op,'a',{psicologico:'Aprovado'},'ex2',agora);
 assert.deepEqual(e.alunos[0].historico.at(-1).dados,[{campo:'Avaliação psicológica',antes:'Não informado',depois:'Aprovado'}]);
 assert.deepEqual([e.alunos[0].historico.at(-1).tipo,e.alunos[0].historico.at(-1).titulo],['psicologica','Avaliação psicológica atualizada']);
 assert.equal(salvarExamesFicha(e,op,'a',{psicologico:'Aprovado',medico:'Pendente'},'nada',agora),e);
 const juntos=salvarExamesFicha(fixture(),op,'a',{toxicologico:'Aprovado',psicologico:'Reprovado'},'mx',agora);
 assert.deepEqual(juntos.alunos[0].historico.map(h=>[h.id,h.tipo,h.titulo,h.dados.length]),[['mx','exames','Exames médicos atualizados',1],['mx-psicologica','psicologica','Avaliação psicológica atualizada',1]]);
 assert.deepEqual(Object.fromEntries(Object.entries(juntos.alunos[0].examesAdministrativos).map(([k,v])=>[k,v.status])),{toxicologico:'Aprovado',psicologico:'Reprovado'});
});

// Revisão (07/12/2026): na API, o exame reenviado sem mudança perdia data, validade e fonte, e o vencido (que a ficha mostra
// como "Não informado") era apagado ao salvar o grupo.
test('ficha: só o exame que mudou vai para a gravação; o vencido e o com validade ficam como estão',()=>{
 const a={examesAdministrativos:{toxicologico:{status:'Aprovado',data:'2026-09-01',validade:'2027-09-01',fonte:'Clínica'},oftalmologico:{status:'Vencido',validade:'2026-01-01'},medico:{status:'Pendente'}}};
 assert.deepEqual(examesAlterados(a,{toxicologico:'Aprovado',oftalmologico:'Não informado',medico:'Aprovado'}),{medico:'Aprovado'});
 assert.deepEqual(examesAlterados(a,{toxicologico:'Aprovado',oftalmologico:'Não informado',medico:'Pendente'}),{});
 assert.deepEqual(examesAlterados(a,{oftalmologico:'Aprovado'}),{oftalmologico:'Aprovado'});
 assert.deepEqual(examesAlterados({},{psicologico:'Reprovado'}),{psicologico:'Reprovado'});
 assert.match(ler('nivel-1-operador/js/components/fichaEvolucao.js'),/ctx\.servico\.salvarExames\(a\.id,examesAlterados\(a,/);
});

test('linha do tempo: os grupos da API (exames, psicologica, autorizacoes) e a verificação local pelo grupo da etapa',()=>{
 let e=fixture();
 for(const etapa of ['ladv','psicologico','medico'])e=r.registrarEtapa(e,op,'a',etapa,{status:'Aprovado',data:'2026-10-20',fonte:'Documento conferido'},agora);
 assert.deepEqual(e.alunos[0].historico.map(h=>h.etapa),['ladv','psicologico','medico']);
 const a={...e.alunos[0],historico:[...e.alunos[0].historico,{tipo:'verificacao',em:'2026-10-19T10:00:00Z'},{tipo:'psicologica',titulo:'Avaliação psicológica atualizada',em:'2026-10-18T10:00:00Z'},{tipo:'autorizacoes',titulo:'Autorização para aulas práticas atualizada',em:'2026-10-17T10:00:00Z'},{tipo:'exames',titulo:'Exames médicos atualizados',em:'2026-10-16T10:00:00Z'}]};
 const grupos=linhaTempoAluno(a,[]).filter(h=>h.tipo!=='cadastro').map(h=>[h.etapa??h.tipo,h.grupo]);
 assert.deepEqual(grupos.sort(),[['autorizacoes','autorizacoes'],['exames','exames'],['ladv','autorizacoes'],['medico','exames'],['psicologica','psicologica'],['psicologico','psicologica'],['verificacao','exames']].sort());
 assert.match(ler('nivel-1-operador/js/components/fichaEvolucao.js'),/\['exames','Exames médicos'\],\['psicologica','Avaliação psicológica'\],\['autorizacoes','Autorizações para aulas práticas'\]/);
});

test('ficha: dois blocos com os seus botões, o toxicológico informativo e a jornada sem o toxicológico',()=>{
 const ficha=ler('nivel-1-operador/js/components/fichaEvolucao.js');
 assert.match(ficha,/\['exames','Exames médicos','Salvar exames médicos','Exames médicos salvos\.'\],\['psicologica','Avaliação psicológica','Salvar avaliação psicológica','Avaliação psicológica salva\.'\]/);
 assert.match(ficha,/exames\.dataset\.opExamesFicha=grupo/);assert.match(ficha,/for\(const tipo of GRUPOS_EXAMES_FICHA\[grupo\]\.tipos\)/);
 assert.match(ficha,/el\('small','Não trava o agendamento\.','op-help'\)/);assert.doesNotMatch(ficha,/'Salvar exames'/);
 assert.match(ficha,/Object\.keys\(EXAMES_FICHA\)\.filter\(t=>t!=='toxicologico'\)\.map\(t=>lerExameFicha\(a,t\)\.status\)/);
 assert.match(ler('nivel-1-operador/css/unidade.css'),/\.op-acompanhamento\[data-op-exames-ficha\]\+\.op-acompanhamento\[data-op-exames-ficha\]\{margin-top:22px\}/);
});

test('aluno bloqueado: Exames médicos (oftalmológico e médico) e Avaliação psicológica em etapas separadas',()=>{
 let {etapas,outras}=etapasDoBloqueio(['Exame médico','Avaliação psicológica','Prova teórica aprovada','LADV','Liberação para agendamento']);
 assert.deepEqual(etapas.map(e=>e.chave),['cadastro','exames','psicologica','teorica','ladv','liberacao','aulas']);
 assert.deepEqual(etapas.map(e=>e.estado),['feito','atual','pendente','pendente','pendente','pendente','pendente']);
 assert.deepEqual([etapas[1].titulo,etapas[1].faltaTexto],['Exames médicos','1 de 2 concluídos']);
 assert.deepEqual(etapas[1].exames,[{nome:'Oftalmológico',ok:true},{nome:'Médico',ok:false}]);
 assert.deepEqual([etapas[2].titulo,etapas[2].feito,etapas[2].faltaTexto],['Avaliação psicológica',false,'Pendente']);
 assert.deepEqual(outras,[]);
 ({etapas,outras}=etapasDoBloqueio(['Prova teórica aprovada','Exame toxicológico']));
 assert.deepEqual(etapas.slice(0,4).map(e=>[e.chave,e.estado]),[['cadastro','feito'],['exames','feito'],['psicologica','feito'],['teorica','atual']]);
 assert.deepEqual([etapas[1].feitoTexto,etapas[2].feitoTexto],['Todos os exames médicos em dia','Concluída']);
 assert.deepEqual(outras,[],'o toxicológico não trava');
});

test('aluno bloqueado: a validação do cadastro pelos dois nomes (o novo e o atual da API), com o texto da agIA',()=>{
 for(const nome of ['Validação do cadastro','Validação do cadastro pela recepção']){
  const {etapas,outras}=etapasDoBloqueio([nome]);
  assert.deepEqual([etapas[0].chave,etapas[0].estado,etapas[0].feito],['cadastro','atual',false],nome);
  assert.deepEqual(outras,[],nome);
 }
 assert.equal(etapasDoBloqueio(['Validação do cadastro']).etapas[0].faltaTexto,'A '+MARCA+' está aguardando a validação do seu cadastro.');
 assert.equal(MARCA,'agIA');assert.equal(etapasDoBloqueio([]).etapas[0].feito,true);
});

test('e-mail opcional: o cadastro pela autoescola e a edição na ficha aceitam vazio; inválido continua recusado',()=>{
 const identidade={id:'op',unidade:'Itaparica',permissoes:['consultar','cadastrar','verificar','anotar']},quando=new Date('2026-10-19T08:00:00-03:00');
 const d={nome:'Aluno de Teste',cpf:'93541134780',nascimento:'2000-01-01',tipoCnh:'1',dataContrato:'2026-01-10',telefone:'27999998888',email:'',tipoCambio:'manual',categoria:'AB',unidadeCarro:'Cobilândia',quantidadeCarro:'20',quantidadeMoto:'15',observacoes:'Cadastro no balcão.'};
 for(const email of ['','   '])assert.deepEqual(r.validarCadastroAluno({...d,email},identidade,[],quando),{},JSON.stringify(email));
 assert.equal(r.validarCadastroAluno({...d,email:'sem-arroba'},identidade,[],quando).email,'Informe um e-mail válido.');
 assert.equal(r.cadastrarAluno({alunos:[],aulas:[],recursos:[]},identidade,d,'sem-email',quando).alunos.at(-1).email,'');
 const n=editarCadastro(fixture(),op,'a',{email:''},'sem-email',agora);
 assert.equal(n.alunos[0].email,'');assert.deepEqual(n.alunos[0].historico.at(-1).dados,[{campo:'E-mail',antes:'teste@example.invalid',depois:''}]);
 assert.throws(()=>editarCadastro(fixture(),op,'a',{email:'erro'},'e',agora),/e-mail válido/);
 assert.throws(()=>editarCadastro(fixture(),op,'a',{categoria:'BD'},'c',agora),/^Error: Selecione A, B, AB, D ou A\+D\.$/);
 const unidade=ler('nivel-1-operador/js/components/unidadeOperador.js');
 assert.doesNotMatch(unidade,/!a\.email/,'sem e-mail o aluno não fica Incompleto');
 assert.match(unidade,/opcionaisCadastro=\[[^\]]*'email'/);assert.match(unidade,/controle\.required=!opcionaisCadastro\.includes\(key\)/);assert.match(unidade,/email:'E-mail \(opcional\)'/);
});

test('lista e ficha da equipe: as situações calculadas pela API passam pelo adaptador; A+D pelo código AD',()=>{
 const u={chave:x=>x?.nome??x??'',guid:x=>x};
 const s={status:'Ativo',examesMedicos:'Em dia',avaliacaoPsicologica:'Reprovado',aulas:'Com saldo para agendar',agendamento:'Parado'};
 assert.deepEqual(adaptarAlunoEquipe({id:'a1',nome:'Maria',cpf:'52998224725',situacoes:s},u).situacoes,s);
 assert.equal('situacoes' in adaptarAlunoEquipe({id:'a2',nome:'Ana',cpf:'98765432100'},u),false);
 const ad=adaptarAlunoEquipe({id:'a3',nome:'Bia',cpf:'12345678909',categoriasPretendidas:[{valor:1},{valor:3}]},u);
 assert.equal(ad.categoria,'AD');assert.deepEqual(ad.categorias,['A','D']);
});

test('lista de alunos: o selo da Etapa com contraste de pelo menos 4,5:1 nos dois temas',()=>{
 const css=ler('nivel-1-operador/css/unidade.css');
 const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4);return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
 const contraste=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05);};
 const claro=/\n\.op-aluno-etapa>\.op-badge:first-child\{color:(#[0-9a-f]{6})\}/.exec(css)?.[1],escuro=/html\[data-theme=dark\] \.operador-page \.op-aluno-etapa>\.op-badge:first-child\{background:(#[0-9a-f]{6});color:(#[0-9a-f]{6})\}/.exec(css);
 assert.ok(claro&&escuro,'as duas regras');
 assert.ok(contraste(claro,'#e9f0f7')>=4.5,'claro sobre o fundo do selo (#e9f0f7)');
 assert.ok(contraste(escuro[2],escuro[1])>=4.5,'escuro');
});
