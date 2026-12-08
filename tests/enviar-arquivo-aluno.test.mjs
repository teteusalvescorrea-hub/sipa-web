import test from 'node:test';
import assert from 'node:assert/strict';
import {tiposDeArquivo} from '../nivel-1-operador/js/components/enviarArquivoAluno.js';

// 17/11/2026 (pedido do usuário): os tipos rápidos do "Enviar arquivo para o aluno", pelas categorias do aluno.
test('enviar arquivo: provas práticas só das categorias do aluno, com a mensagem pronta',()=>{
 const ab=tiposDeArquivo(['A','B']).map(t=>t.id);
 // 07/12/2026 (Adriano 7.2): sem o "Contrato" (o contrato se anexa no bloco Contrato da ficha; a API recusa a categoria 1).
 assert.deepEqual(ab,['data-prova','teorica','pratica-B','pratica-A','resultado','ladv','outro']);
 const carro=tiposDeArquivo(['B']).find(t=>t.id==='pratica-B');
 assert.equal(carro.categoria,'5');
 assert.equal(carro.titulo,'Agendamento da prova prática de carro (B)');
 assert.match(carro.mensagem,/^ÓTIMA NOTÍCIA!/);
 assert.match(carro.mensagem,/prova prática de carro \(B\) foi agendada/);
 assert.match(carro.mensagem,/Meus documentos/);
 assert.equal(tiposDeArquivo(['D']).some(t=>t.id==='pratica-A'),false);
});

// 22/11/2026 (tarefa 13, decisão do João): na "Data de agendamento da prova", a data e o PDF são obrigatórios.
test('enviar arquivo: data da prova exige a data e o PDF (só PDF)',async()=>{
 const m=await import('../nivel-1-operador/js/components/enviarArquivoAluno.js'),{ehPdf}=m,faltaNaDataProva=o=>m.faltaNaDataProva({hoje:'2026-11-22',...o});
 const pdf={name:'agendamento.pdf',type:'application/pdf',size:10},png={name:'agendamento.png',type:'image/png',size:10};
 // A data no passado também não envia (a API recusa com a mesma mensagem).
 assert.equal(faltaNaDataProva({data:'2026-11-21',arquivo:pdf}),'A data da prova não pode ser no passado.');
 assert.equal(faltaNaDataProva({data:'2026-11-22',arquivo:pdf}),'');
 assert.match(faltaNaDataProva({}),/informe a data da prova e anexe o PDF/);
 assert.equal(faltaNaDataProva({arquivo:pdf}),'Informe a data da prova.');
 assert.equal(faltaNaDataProva({data:'2026-12-01'}),'Anexe o PDF do agendamento da prova.');
 assert.equal(faltaNaDataProva({data:'2026-12-01',arquivo:png}),'Nesta opção, envie o agendamento em PDF.');
 assert.equal(faltaNaDataProva({data:'2026-12-01',arquivo:{name:'x.pdf',type:'image/png'}}),'Nesta opção, envie o agendamento em PDF.');
 assert.equal(faltaNaDataProva({data:'2026-12-01',arquivo:pdf}),'');
 assert.equal(ehPdf({name:'A.PDF',type:''}),true);
 assert.equal(ehPdf(null),false);
 const fs=await import('node:fs'),ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const tela=ler('nivel-1-operador/js/components/enviarArquivoAluno.js');
 // Sem o envio só de mensagem: a opção sempre anexa o PDF, com a data para a API conferir.
 assert.doesNotMatch(tela,/Data da prova sem arquivo/);
 assert.match(tela,/agendamentoDaProva:true,dataProva:dataProva\.value/);
 assert.match(tela,/ACEITA_PDF='\.pdf,application\/pdf'/);
 const servico=ler('shared/js/services/administracaoIntegrada.js');
 assert.match(servico,/corpo\.append\('agendamentoDaProva','true'\);corpo\.append\('dataProva',dataProva\)/);
 assert.match(servico,/Anexe o PDF do agendamento da prova\./);
 // O aluno vê a data e abre o PDF também no Meu progresso (além de Meus documentos).
 assert.match(ler('aluno/js/components/painelAluno.js'),/datasDeProvaEnviadas/);
});

// 22/11/2026 (decisão do João): a ficha ("Anexar documento") segue a mesma regra no tipo "Agendamento de prova".
test('ficha: anexar agendamento de prova exige data e PDF, como o Enviar arquivo',async()=>{
 const {CATEGORIA_AGENDAMENTO_PROVA,CATEGORIAS_DOCUMENTO}=await import('../nivel-1-operador/js/components/documentosAluno.js');
 assert.equal(CATEGORIAS_DOCUMENTO.find(([id])=>id===CATEGORIA_AGENDAMENTO_PROVA)[1],'Agendamento de prova');
 const fs=await import('node:fs'),tela=fs.readFileSync(new URL('../nivel-1-operador/js/components/documentosAluno.js',import.meta.url),'utf8');
 assert.match(tela,/import \{faltaNaDataProva\} from '\.\/enviarArquivoAluno\.js'/);
 assert.match(tela,/const falta=faltaNaDataProva\(\{data:dataProva\.value,arquivo:arquivo\.files\?\.\[0\]\|\|null\}\);if\(falta\)\{erro\.textContent=falta;return;\}/);
 assert.match(tela,/agendamentoDaProva:true,dataProva:dataProva\.value/);
 assert.match(tela,/arquivo\.accept=p\?ACEITA_PDF:ACEITA_TODOS/);
});
