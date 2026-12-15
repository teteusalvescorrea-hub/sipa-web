// 07/12/2026 (Adriano 6.1, 7.2, 7.6 e 7.7): onda 1 (aptidão) na lista de alunos, na ficha e no cadastro da Recepção: o status
// único, o selo da LADV, as aulas depois do vencimento, a modalidade de ingresso, a LADV do cadastro e o convite sem senha.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validarCadastroAluno,situacaoLiberacaoDoAluno,faltaParaHabilitar,faltaParaValidar,textoAulasDepoisDoVencimento,seloLadv,desfechoDoCadastro,PENDENCIA_LIBERACAO} from '../nivel-1-operador/js/dominioOperador.js';

const ler=c=>fs.readFileSync(new URL('../'+c,import.meta.url),'utf8');
const tela=ler('nivel-1-operador/js/components/unidadeOperador.js'),css=ler('nivel-1-operador/css/unidade.css');
const trecho=(texto,de,ate)=>{const i=texto.indexOf(de),f=texto.indexOf(ate,i+de.length);assert.ok(i>=0&&f>i,'trecho não encontrado: '+de);return texto.slice(i,f);};
const agora=new Date('2026-12-07T10:00:00-03:00');
const recepcao={id:'op1',unidade:'Itaparica',nivel:1,permissoes:['consultar','cadastrar','anotar']},master={...recepcao,nivel:3};
const base={nome:'Aluno de Teste',cpf:'935.411.347-80',nascimento:'2000-01-01',telefone:'27999998888',email:'aluno@example.invalid',categoria:'A',quantidadeMoto:'10',tipoCnh:'1',dataContrato:'2026-01-10',observacoes:'Pacote de balcão'};

test('status único: os 4 estados do back, pelo número ou pelo texto, com a classe do selo',()=>{
 assert.deepEqual(situacaoLiberacaoDoAluno({situacaoLiberacaoId:1,situacaoLiberacao:'Não elegível'}),{id:1,rotulo:'Não elegível',classe:'pendente'});
 assert.deepEqual(situacaoLiberacaoDoAluno({situacaoLiberacaoId:2}),{id:2,rotulo:'Pendente',classe:'neutro'});
 assert.deepEqual(situacaoLiberacaoDoAluno({situacaoLiberacao:'Pedido'}),{id:3,rotulo:'Pedido',classe:'pedido'});
 assert.deepEqual(situacaoLiberacaoDoAluno({situacaoLiberacaoId:4,contrato:{}}),{id:4,rotulo:'Liberado',classe:'ok'});
 // Sem matrícula o back manda Não elegível (sem contrato).
 assert.equal(situacaoLiberacaoDoAluno({situacaoLiberacaoId:1,pendencias:['Sem matrícula nesta autoescola'],contrato:null}).rotulo,'Não elegível');
});

test('status único: back sem o campo deduz do contrato e das pendências; sem contrato (modo local) não há selo',()=>{
 const id=a=>situacaoLiberacaoDoAluno(a)?.id;
 assert.equal(id({contrato:{agendamentoLiberadoEm:'2026-12-01T10:00:00Z'},pendencias:['LADV']}),4);
 assert.equal(id({contrato:{liberacaoSolicitadaEm:'2026-12-01T10:00:00Z'},pendencias:['LADV',PENDENCIA_LIBERACAO]}),1);
 assert.equal(id({contrato:{liberacaoSolicitadaEm:'2026-12-01T10:00:00Z'},pendencias:[PENDENCIA_LIBERACAO]}),3);
 assert.equal(id({contrato:{},pendencias:[PENDENCIA_LIBERACAO]}),2);
 assert.equal(situacaoLiberacaoDoAluno({nome:'Local'}),null);
 assert.equal(situacaoLiberacaoDoAluno(null),null);
});

test('habilitar e validar: o que falta vai no título do botão desabilitado',()=>{
 assert.equal(faltaParaHabilitar({pendencias:['LADV','Contrato vencido em 30/09/2026',PENDENCIA_LIBERACAO]}),'Falta: LADV, Contrato vencido em 30/09/2026.');
 assert.equal(faltaParaHabilitar({pendencias:[PENDENCIA_LIBERACAO]}),'Falta: requisitos para agendar.');
 assert.deepEqual(faltaParaValidar({}),['modalidade de ingresso','data do contrato','KM']);
 assert.deepEqual(faltaParaValidar({tipoCnh:'1',dataContrato:'2026-01-10'}),['KM']);
 assert.deepEqual(faltaParaValidar({tipoCnh:'2',dataContrato:'2026-01-10',km:'Vila Velha'}),[]);
});

test('contrato: as aulas depois do novo vencimento continuam marcadas (singular e plural)',()=>{
 assert.equal(textoAulasDepoisDoVencimento([{id:'a'},{id:'b'}],'2026-09-30'),'2 aulas depois de 30/09/2026 continuam marcadas.');
 assert.equal(textoAulasDepoisDoVencimento([{id:'a'}],'2026-09-30'),'1 aula depois de 30/09/2026 continua marcada.');
 assert.equal(textoAulasDepoisDoVencimento(3,''),'3 aulas depois do vencimento continuam marcadas.');
 assert.equal(textoAulasDepoisDoVencimento([],'2026-09-30'),'');
 assert.equal(textoAulasDepoisDoVencimento(undefined),'');
});

test('LADV: o selo pela situação do back',()=>{
 assert.equal(seloLadv(null),'');
 assert.equal(seloLadv({situacaoId:3,situacao:'Regular',validade:'2027-11-30',regular:true}),'LADV até 30/11/2027');
 assert.equal(seloLadv({situacaoId:5,validade:'2026-11-30'}),'LADV vencida');
 assert.equal(seloLadv({situacaoId:4}),'LADV sem validade');
 assert.equal(seloLadv({situacaoId:1}),'Sem LADV');
 assert.equal(seloLadv({situacaoId:7,regular:true}),'LADV dispensada');
 assert.equal(seloLadv({situacaoId:2}),'LADV pendente');
 assert.equal(seloLadv({situacaoId:6}),'LADV reprovada');
 assert.equal(seloLadv({situacao:'Vencida'}),'LADV vencida');
 // Regular sem validade não acontece no back: sem selo.
 assert.equal(seloLadv({situacaoId:3}),'');
});

test('cadastro: modalidade de ingresso, Cortesia e Permuta só o Master e a validade da LADV aprovada',()=>{
 assert.deepEqual(validarCadastroAluno(base,recepcao,[],agora),{});
 assert.equal(validarCadastroAluno({...base,tipoCnh:''},recepcao,[],agora).tipoCnh,'Selecione a modalidade de ingresso.');
 for(const tipoCnh of ['3','4']){
  assert.equal(validarCadastroAluno({...base,tipoCnh},recepcao,[],agora).tipoCnh,'Somente o Master cadastra a modalidade Cortesia ou Permuta.');
  assert.equal(validarCadastroAluno({...base,tipoCnh},master,[],agora).tipoCnh,undefined);
 }
 assert.equal(validarCadastroAluno({...base,ladvSituacao:'Aprovada'},recepcao,[],agora).ladvValidade,'Informe a validade da LADV.');
 assert.equal(validarCadastroAluno({...base,ladvSituacao:'Aprovada',ladvValidade:'31/12/2027'},recepcao,[],agora).ladvValidade,'Informe a validade da LADV.');
 assert.equal(validarCadastroAluno({...base,ladvSituacao:'Aprovada',ladvValidade:'2027-12-31'},recepcao,[],agora).ladvValidade,undefined);
 // 07/12/2026 (revisão da onda 1): a validade antes de hoje, recusada aqui (a API recusa contra a data = hoje); hoje vale.
 assert.equal(validarCadastroAluno({...base,ladvSituacao:'Aprovada',ladvValidade:'2026-11-30'},recepcao,[],agora).ladvValidade,'A validade da LADV não pode ser antes de hoje.');
 assert.equal(validarCadastroAluno({...base,ladvSituacao:'Aprovada',ladvValidade:'2026-12-07'},recepcao,[],agora).ladvValidade,undefined);
 assert.match(tela,/if\(camposCadastro\.ladvValidade\)camposCadastro\.ladvValidade\.min=hojeBrasil\(\);/);
 assert.equal(validarCadastroAluno({...base,ladvSituacao:'Pendente'},recepcao,[],agora).ladvValidade,undefined);
 assert.equal(validarCadastroAluno({...base,ladvSituacao:''},recepcao,[],agora).ladvValidade,undefined);
});

test('cadastro: convite (202) e aluno da casa habilitado (200) só avisam, sem senha provisória',()=>{
 assert.deepEqual(desfechoDoCadastro({conviteId:'c1',habilitado:false,avisoContrato:'',avisoLadv:''},'Ana'),{mensagem:'Convite enviado. A modalidade entra na matrícula quando o aluno aceitar.',erro:false,senha:false});
 assert.deepEqual(desfechoDoCadastro({id:'a1',habilitado:true,avisoContrato:'',avisoLadv:''},'Ana'),{mensagem:'Aluno habilitado nesta unidade.',erro:false,senha:false});
 const comFalha=desfechoDoCadastro({id:'a1',habilitado:true,avisoContrato:'',avisoLadv:'O cadastro foi criado, mas a LADV não foi anexada: erro.'},'Ana');
 assert.deepEqual([comFalha.mensagem,comFalha.erro,comFalha.senha],['Aluno habilitado nesta unidade. O cadastro foi criado, mas a LADV não foi anexada: erro.',true,false]);
 assert.equal(desfechoDoCadastro({id:'a1',contaExistente:true},'Ana').senha,false);
 assert.match(desfechoDoCadastro({id:'a1',contaExistente:true},'Ana').mensagem,/^Ana já tinha acesso à agIA/);
 // Aluno novo: a senha provisória continua, com os avisos dos anexos como erro.
 assert.deepEqual(desfechoDoCadastro({id:'a1',senhaProvisoria:'x',avisoContrato:'Contrato não anexado.',avisoLadv:'LADV não anexada.'},'Ana'),{mensagem:'Contrato não anexado. LADV não anexada.',erro:true,senha:true});
 assert.deepEqual(desfechoDoCadastro({id:'a1',senhaProvisoria:'x'},'Ana'),{mensagem:'',erro:false,senha:true});
});

test('guarda da tela: modalidade, agIA, convite sem senha, filtros, selos e as ações com feature detection',()=>{
 assert.doesNotMatch(tela,/Tipo de CNH/);
 const parte=trecho(tela,'// Consultas que alimentam filtros','async function abrirFicha(');
 assert.doesNotMatch(parte,/AgIA/);
 assert.doesNotMatch(parte,/Agendamento bloqueado|'Pediu liberação'/);
 // 08/12/2026 (junção com a rodada agIA): a marca também pode vir pela constante (MARCA).
 assert.match(parte,/'Agendamento habilitado\. A (?:agIA|'\+MARCA\+') avisou o aluno\.'/);
 assert.match(parte,/'Liberação revogada\. A (?:agIA|'\+MARCA\+') avisou o aluno\.'/);for(const texto of ["'Validação desfeita.'","'Registro interno. A LADV é emitida pelo Detran.'","['modalidade',ROTULO_MODALIDADE],['ladv','LADV']","filtrarAlunos(dados.alunos,f,","'Sem modalidade'",'textoAulasDepoisDoVencimento(aulas,r.validadeContrato)'])assert.ok(parte.includes(texto),texto);
 // 14/12/2026 (agIA, 2.1): a modalidade e a LADV filtram na função da busca (bateFiltros), que a lista usa.
 assert.ok(fs.readFileSync(new URL('../nivel-1-operador/js/buscaAlunos.js',import.meta.url),'utf8').includes("daModalidade(a,f.modalidade||'')&&daLadv(a,f.ladv||'')"));
 // O convite e o habilitado não abrem a senha provisória: ela só sai pelo desfecho.
 assert.equal(tela.match(/mostrarSenhaProvisoria\(/g).length,1);
 assert.match(parte,/const desfecho=desfechoDoCadastro\(criado,nomeCriado\);if\(desfecho\.mensagem\)informar\(desfecho\.mensagem,desfecho\.erro\);if\(desfecho\.senha\)mostrarSenhaProvisoria\(/);
 // Desfazer e revogar: capacidade de correção e a função no serviço; Habilitar com o serviço.
 assert.match(parte,/podeCorrigir&&c\.validadoEm&&servico\.desfazerValidacaoDoAluno/);
 assert.match(parte,/podeCorrigir&&c\.agendamentoLiberadoEm&&servico\.revogarLiberacaoDoAluno/);
 assert.match(parte,/podeCorrigir=permissoes\.includes\('corrigir-registro'\)/);
 assert.match(parte,/servico\.liberarAgendamentoDoAluno&&permissoes\.includes\('anotar'\)/);
 assert.match(parte,/a\.ladv\.arquivoId&&servico\.arquivoDocumentoAluno/);
 // A grade dos 7 filtros e os selos novos.
 assert.match(css,/\.op-local-filters\.op-filtros-aptidao \{grid-template-columns:minmax\(170px,1\.5fr\) repeat\(3,minmax\(0,1fr\)\)\}/);
 assert.match(css,/@media\(max-width:760px\)\{\.op-unidade \.op-local-filters\.op-filtros-aptidao\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}\}/);
 for(const classe of ['op-selo-ok','op-selo-pendente','op-selo-pedido','op-cadastro-ladv'])assert.ok(css.includes('.'+classe),classe);
});
