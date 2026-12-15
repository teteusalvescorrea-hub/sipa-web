// 07/12/2026 (rodada da agIA, onda 3b, B10 a B12): a marca pela constante (decisão #6) nos textos do aluno (bloqueio do
// agendamento e "Meu progresso") e da Recepção (cadastro, habilitação do agendamento e tipo das aulas). Nenhum "AgIA"
// sobra nestes arquivos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MARCA} from '../shared/js/marca.js';
import {etapasDoBloqueio} from '../aluno/js/components/bloqueioAgendamento.js';
import {etapaLiberacao} from '../aluno/js/domain/habilitacaoAluno.js';

const ler=caminho=>fs.readFileSync(new URL('../'+caminho,import.meta.url),'utf8');
const LIBERACAO='Liberação para agendamento';

test('bloqueio do agendamento: a liberação na voz da agIA',()=>{
 const texto=liberacao=>etapasDoBloqueio([LIBERACAO],liberacao).etapas.find(e=>e.chave==='liberacao').faltaTexto;
 assert.equal(texto({solicitadaEm:'2026-12-07T10:00:00'}),'Pedido enviado em 07/12. A '+MARCA+' avisa quando liberar.');
 assert.equal(texto(null),'Depois das etapas acima, a '+MARCA+' libera o agendamento');
 assert.equal(texto({podeSolicitar:true}),'Você já pode pedir a liberação');
 assert.ok(ler('aluno/js/components/bloqueioAgendamento.js').includes("Assim que todas estiverem concluídas, a '+MARCA+' libera o agendamento das suas aulas."));
});

test('Meu progresso: o pedido de liberação na voz da agIA',()=>{
 assert.equal(etapaLiberacao({solicitadaEm:'2026-12-07T10:00:00'}).detalhe,'A '+MARCA+' avisa você quando o agendamento for liberado.');
});

test('Recepção: a marca pela constante no cadastro, na habilitação do agendamento e no tipo das aulas',()=>{
 const fonte=ler('nivel-1-operador/js/components/unidadeOperador.js');
 assert.match(fonte,/^import \{MARCA\} from '\.\.\/\.\.\/\.\.\/shared\/js\/marca\.js';\r?$/m);
 for(const trecho of ["' vai poder agendar as próprias aulas práticas. A '+MARCA+' avisa o aluno.'","'Agendamento habilitado. A '+MARCA+' avisou o aluno.'",
  "['','Automático (a '+MARCA+' classifica: 1º pacote = pacote inicial; depois, aula extra)']",
  "habilite o agendamento; a '+MARCA+' avisa o aluno na hora.'","document.title='Recepção | '+MARCA;"])
  assert.ok(fonte.includes(trecho),trecho);
 assert.equal('Automático (a '+MARCA+' classifica: 1º pacote = pacote inicial; depois, aula extra)','Automático (a agIA classifica: 1º pacote = pacote inicial; depois, aula extra)');
 // 08/12/2026 (junção com a onda 1 do Adriano): o aviso da conta que já existia foi para o desfechoDoCadastro.
 assert.match(ler('nivel-1-operador/js/dominioOperador.js'),/já tinha acesso à (?:agIA|'\+MARCA\+') e foi cadastrado como aluno\./);
});

test('grafia: nenhum "AgIA" no bloqueio, no "Meu progresso" e na Recepção',()=>{
 for(const arquivo of ['aluno/js/components/bloqueioAgendamento.js','aluno/js/domain/habilitacaoAluno.js','nivel-1-operador/js/components/unidadeOperador.js','nivel-1-operador/js/dominioOperador.js'])
  assert.doesNotMatch(ler(arquivo),/AgIA/,arquivo);
});
