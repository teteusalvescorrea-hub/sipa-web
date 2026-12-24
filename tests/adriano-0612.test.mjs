// 06/12/2026: os ajustes da auditoria do Adriano no front (6.1, 6.5, 7.1 e 7.5).
import test from 'node:test';
import assert from 'node:assert/strict';
import {MENSAGEM_PRIMEIRA_AULA_24H,traduzirPrimeiraAula,antesDas24Horas} from '../aluno/js/domain/primeiraAula.js';
import {acoesDoAtestado} from '../shared/js/acoesAtestado.js';
import {enviarPedidoDeAulas} from '../aluno/js/components/contratarAulas.js';
// O serviço da equipe lê a configuração da API no carregamento: a janela mínima antes do import (nada sai da máquina).
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/'}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const {adaptarAlunoEquipe}=await import('../shared/js/services/administracaoIntegrada.js');

test('7.1: a recusa do back pela primeira aula antes de 24 horas vira a mensagem clara, uma vez só',()=>{
 const recusa=d=>d+': o primeiro agendamento precisa ser feito com pelo menos 24h de antecedência.';
 assert.equal(MENSAGEM_PRIMEIRA_AULA_24H,'A primeira aula precisa ser marcada com pelo menos 24 horas de antecedência.');
 assert.equal(traduzirPrimeiraAula(recusa('19/10/2026 15:00')),MENSAGEM_PRIMEIRA_AULA_24H);
 assert.equal(traduzirPrimeiraAula(recusa('19/10/2026 15:00')+' '+recusa('19/10/2026 16:00')),MENSAGEM_PRIMEIRA_AULA_24H);
 assert.equal(traduzirPrimeiraAula(recusa('19/10/2026 15:00')+' 21/10/2026 08:00: horário ocupado.'),MENSAGEM_PRIMEIRA_AULA_24H+' 21/10/2026 08:00: horário ocupado.');
 assert.equal(traduzirPrimeiraAula('Horário ocupado.'),'Horário ocupado.');
 assert.equal(traduzirPrimeiraAula(undefined),'');
});

test('7.1: só o horário futuro dentro das 24 horas conta como antes de 24 h',()=>{
 const agora=Date.parse('2026-10-19T10:00:00-03:00');
 assert.equal(antesDas24Horas(Date.parse('2026-10-19T15:00:00-03:00'),agora),true);
 assert.equal(antesDas24Horas(Date.parse('2026-10-20T09:00:00-03:00'),agora),true);
 assert.equal(antesDas24Horas(Date.parse('2026-10-20T10:00:00-03:00'),agora),false);
 assert.equal(antesDas24Horas(Date.parse('2026-10-19T08:00:00-03:00'),agora),false);
});

test('6.5: ninguém encaminha atestado pela tela',()=>{
 for(const master of [false,true])for(const status of ['recepcao','gerencia','aprovado','rejeitado'])assert.equal(acoesDoAtestado({status},{master}).encaminhar,false);
});

test('7.5: cliques seguidos no "Pedir pelo chat" mandam um pedido só',async()=>{
 let chamadas=0,liberar;const espera=new Promise(r=>{liberar=r;});
 const enviar=async()=>{chamadas++;await espera;return {id:'p1'};};
 const primeiro=enviarPedidoDeAulas(enviar),segundo=enviarPedidoDeAulas(enviar);
 liberar();
 assert.deepEqual(await Promise.all([primeiro,segundo]),[{id:'p1'},{id:'p1'}]);
 assert.equal(chamadas,1);
 // Terminado o envio, um novo clique manda de novo (o back não repete a mensagem sem resposta da Recepção).
 await enviarPedidoDeAulas(enviar);assert.equal(chamadas,2);
});

test('6.1: a lista e a ficha da equipe recebem as pendências para agendar',()=>{
 const u={chave:x=>x?.nome??x??'',guid:x=>x};
 const comPendencias=adaptarAlunoEquipe({id:'a1',nome:'Maria',cpf:'52998224725',pendencias:['LADV','Contrato vencido em 30/09/2026']},u);
 assert.deepEqual(comPendencias.pendencias,['LADV','Contrato vencido em 30/09/2026']);
 assert.deepEqual(adaptarAlunoEquipe({id:'a2',nome:'João',cpf:'12345678909',pendencias:[]},u).pendencias,[]);
 assert.equal('pendencias' in adaptarAlunoEquipe({id:'a3',nome:'Ana',cpf:'98765432100'},u),false);
});
