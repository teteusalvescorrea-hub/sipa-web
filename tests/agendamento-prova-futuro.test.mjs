import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dataDoAgendamentoDaProva,agendamentosDeProvaFuturos} from '../aluno/js/domain/habilitacaoAluno.js';

// 04/12/2026 (tarefa 13, ponta solta): no Meu progresso, o "Agendamento da prova" mostra só as provas de hoje em
// diante (fuso de Brasília); com mais de uma, a mais próxima em destaque. Data fixa: hoje = 04/12/2026.
const hoje='2026-12-04';
const doc=(id,titulo)=>({id,...dataDoAgendamentoDaProva(titulo)});

test('agendamento da prova: lê a data e a hora do título enviado pela Recepção',()=>{
 assert.deepEqual(dataDoAgendamentoDaProva('Agendamento da prova · 20/11/2026 às 08:30'),{data:'2026-11-20',hora:'08:30'});
 assert.deepEqual(dataDoAgendamentoDaProva('Agendamento da prova · 09/12/2026'),{data:'2026-12-09',hora:''});
 assert.equal(dataDoAgendamentoDaProva('Agendamento da prova teórica'),null);
 assert.equal(dataDoAgendamentoDaProva(undefined),null);
});

test('agendamento da prova: some a passada, fica a de hoje e as futuras, a mais próxima em destaque',()=>{
 const lista=agendamentosDeProvaFuturos([
  doc('passada','Agendamento da prova · 20/11/2026 às 08:30'),
  doc('ontem','Agendamento da prova · 03/12/2026'),
  doc('distante','Agendamento da prova · 15/01/2027'),
  doc('hoje-tarde','Agendamento da prova · 04/12/2026 às 14:00'),
  doc('hoje-manha','Agendamento da prova · 04/12/2026 às 08:00'),
 ],hoje);
 assert.deepEqual(lista.map(i=>i.id),['hoje-manha','hoje-tarde','distante']);
 assert.deepEqual(lista.map(i=>i.proxima),[true,false,false]);
});

test('agendamento da prova: uma só futura sem destaque; todas passadas, nada aparece',()=>{
 const uma=agendamentosDeProvaFuturos([doc('a','Agendamento da prova · 01/12/2026'),doc('b','Agendamento da prova · 10/12/2026')],hoje);
 assert.deepEqual(uma.map(i=>[i.id,i.proxima]),[['b',false]]);
 assert.deepEqual(agendamentosDeProvaFuturos([doc('a','Agendamento da prova · 03/12/2026')],hoje),[]);
 assert.deepEqual(agendamentosDeProvaFuturos([],hoje),[]);
});

test('agendamento da prova: tentativa (Fase 6) com data no formato da API e sem data',()=>{
 const lista=agendamentosDeProvaFuturos([{id:'sem-data',data:''},{id:'tentativa',data:'2026-12-05T00:00:00',hora:''},{id:'velha',data:'2026-11-30'},doc('doc','Agendamento da prova · 06/12/2026')],hoje);
 assert.deepEqual(lista.map(i=>[i.id,i.proxima]),[['tentativa',true],['doc',false],['sem-data',false]]);
});

test('Meu progresso usa o filtro com hoje de Brasília nos dois tipos de agendamento',()=>{
 const tela=fs.readFileSync(new URL('../aluno/js/components/painelAluno.js',import.meta.url),'utf8');
 assert.match(tela,/const hoje=hojeBrasil\(\)/);
 assert.match(tela,/montarAgendamentosDaProva\(secao,el,tentativas,hoje\)/);
 assert.match(tela,/montarAgendamentosDaProva\(secao,el,\[\.\.\.tentativas,\.\.\.itens\],hoje\)/);
 assert.match(tela,/const lista=agendamentosDeProvaFuturos\(itens,hoje\)/);
 assert.match(tela,/b\.append\(el\('span','Próxima','progress-pdf-prova-selo'\)\)/);
});
