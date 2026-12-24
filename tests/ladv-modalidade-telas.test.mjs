// 07/12/2026 (Adriano 7.2 e 7.6): guarda das telas pequenas da onda 1: "Modalidade de ingresso" no lugar de "Tipo de CNH",
// o form da LADV na ficha, o anexo sem o contrato, a LADV de um aluno só e o motivo do balcão com as pendências da API.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ler=c=>fs.readFileSync(new URL('../'+c,import.meta.url),'utf8');
const ficha=ler('nivel-1-operador/js/components/fichaEvolucao.js'),documentos=ler('nivel-1-operador/js/components/documentosAluno.js');
const painel=ler('shared/components/painelAdministrativo.js'),apresentacao=ler('shared/js/apresentacaoRelatorios.js');
const trecho=(texto,de,ate)=>{const i=texto.indexOf(de),f=texto.indexOf(ate,i+de.length);assert.ok(i>=0&&f>i,'trecho não encontrado: '+de);return texto.slice(i,f);};

test('modalidade de ingresso: nenhum "Tipo de CNH" nas telas e filtros (Todas)',()=>{
 for(const [nome,texto] of Object.entries({ficha,documentos,painel,apresentacao}))assert.doesNotMatch(texto,/Tipo de CNH/,nome);
 assert.match(painel,/\['tipoCnh','Modalidade de ingresso','select','',\[\['','Todas'\],\.\.\.TIPOS_CNH_FILTRO\]\]/);
 assert.match(apresentacao,/\['tipoCnh','Modalidade de ingresso'\]/);
});

test('ficha: o form da LADV sem "Vencido" e "Não se aplica", com a validade na aprovada, o aviso e o arquivo',()=>{
 const exames=trecho(ficha,'export function montarExamesProvas','// Aba Provas');
 const opcoes=/SITUACOES_LADV=(\[[^\]]*\])/.exec(exames)?.[1];
 assert.equal(opcoes,"['Não informado','Pendente','Aprovado','Reprovado']");
 // 08/12/2026 (junção com a rodada da agIA): o formulário é só da LADV, sem os ramos dos outros tipos.
 assert.match(exames,/select\(SITUACOES_LADV,legado\[atual\?\.status\]/);
 assert.match(exames,/validade\.required=status\.value==='Aprovado'/);
 assert.match(exames,/'Informe a validade da LADV\.'/);
 assert.match(exames,/el\('p','Registro interno\. A LADV é emitida pelo Detran\.','op-help'\)/);
 // Os botões do arquivo só com as funções no serviço (o modo local não tem a rota).
 assert.match(exames,/if\(a\.ladv\?\.arquivoId&&ctx\.servico\.arquivoDocumentoAluno\)\{const ver=botao\('Ver LADV'/);
 assert.match(exames,/ctx\.servico\.arquivoDocumentoAluno\(a\.id,a\.ladv\.arquivoId\)/);
 assert.match(exames,/if\(ctx\.servico\.anexarDocumentoAluno\)\{/);
 assert.match(exames,/ctx\.servico\.anexarDocumentoAluno\(a\.id,\{categoria:3,arquivo:x,paraTodos:false\}\)/);
 assert.match(exames,/botao\('Anexar LADV'/);
 // A jornada (rodada agIA) continua como estava.
 assert.match(ficha,/function jornada\(a,tentativas\)\{/);
 assert.match(ficha,/function passoEtapa\(titulo,item,feito\)\{\r?\n const s=item\?\.status\|\|'Não informado';\r?\n if\(s==='Aprovado'\)return \{titulo,estado:'feito',detalhe:feito\};\r?\n if\(s==='Reprovado'\|\|s==='Vencido'\)/);
});

test('documentos: o anexo sem a categoria 1 e a LADV (3) desmarca e desabilita "para todos"',async()=>{
 const {CATEGORIAS_DOCUMENTO,CATEGORIA_LADV}=await import('../nivel-1-operador/js/components/documentosAluno.js');
 assert.equal(CATEGORIAS_DOCUMENTO.some(([id])=>id==='1'),false);assert.equal(CATEGORIAS_DOCUMENTO.some(([,n])=>n==='Contrato'),false);
 assert.deepEqual(CATEGORIAS_DOCUMENTO.find(([id])=>id===CATEGORIA_LADV),['3','LADV']);
 assert.match(documentos,/select\(\[\['','Selecione o tipo'\],\.\.\.CATEGORIAS_DOCUMENTO\]\)/);
 assert.match(documentos,/if\(p\|\|l\)marca\.checked=false;marca\.disabled=l;/);
 assert.match(documentos,/paraTodos:prova\|\|ehLadv\(\)\?false:marca\.checked/);
 // Os anexos antigos continuam na lista, com o nome da categoria que vem da API.
 assert.match(documentos,/el\('small',\[d\.categoriaNome,d\.nomeArquivo,data\(d\.enviadoEm\)\]/);
});

// 07/12/2026 (revisão da onda 1): o motivo objetivo vem antes das pendências da API, que saem sem a liberação e sem
// "Sem matrícula" (com as chaves desligadas, nenhuma das duas barra o balcão).
test('balcão: o motivo objetivo primeiro, depois as pendências da API sem a liberação; a lista vazia é curta',async()=>{
 const {motivoInelegivel}=await import('../nivel-1-operador/js/components/reservaRecepcao.js');
 const dados={recursos:[],aulas:[]},par={categoria:'B'},motivo=a=>motivoInelegivel(a,par,dados,'2026-12-10','10:00');
 // Categoria, créditos e aula no horário ganham das pendências.
 assert.equal(motivo({categoria:'A',pendencias:['LADV','Liberação para agendamento']}),'não tem a categoria B');
 assert.equal(motivo({categoria:'B',creditos:{B:{disponiveis:0}},pendencias:['Liberação para agendamento']}),'sem aulas disponíveis na categoria B');
 assert.equal(motivoInelegivel({id:'al1',categoria:'B',pendencias:['LADV']},par,{recursos:[],aulas:[{alunoId:'al1',data:'2026-12-10',inicio:'10:00',status:1}]},'2026-12-10','10:00'),'já tem aula neste horário');
 assert.equal(motivo({categoria:'B',situacao:'Inativo',pendencias:['LADV']}),'aluno inativo');
 // O contrato que vence antes da aula (sai sempre da lista do balcão).
 assert.equal(motivo({categoria:'B',contrato:{validade:'2026-12-08'},pendencias:['Liberação para agendamento']}),'contrato válido só até 08/12/2026');
 assert.notEqual(motivo({categoria:'B',contrato:{validade:'2026-12-10'}}),'contrato válido só até 10/12/2026');
 // Sem motivo objetivo, as pendências da API sem a liberação e sem "Sem matrícula".
 assert.equal(motivo({categoria:'B',pendencias:['LADV','Liberação para agendamento']}),'falta: LADV');
 for(const pendencias of [['Liberação para agendamento'],['Sem matrícula nesta autoescola'],[]])
  assert.equal(motivo({categoria:'B',pendencias}),'não elegível neste horário (confira a ficha do aluno)');
 const reserva=ler('nivel-1-operador/js/components/reservaRecepcao.js');
 assert.match(reserva,/el\('p','Nenhum aluno apto neste horário\.','op-reserva-vazio'\)/);
 assert.doesNotMatch(reserva,/Nenhum aluno autorizado e elegível/);
});

test('serviço: a consulta de pendências não entra no carregamento das páginas (import dinâmico)',()=>{
 const servico=ler('shared/js/services/administracaoIntegrada.js');
 assert.doesNotMatch(servico,/^import[^;]*pendenciasAlunos/m);
 assert.match(servico,/await import\('\.\.\/pendenciasAlunos\.js'\)/);
 // Sem "A AgIA" nos textos do serviço (a grafia é agIA).
 assert.doesNotMatch(servico,/A AgIA/);
});
