// 07/12/2026 (rodada da agIA, onda 3b, B9, #10): o curso teórico (tipo 7) tem grupo próprio no histórico da API
// (curso_teorico). A linha do tempo da ficha mantém esse grupo em vez de jogá-lo em "Cadastro e alterações".
import test from 'node:test';
import assert from 'node:assert/strict';
import {linhaTempoAluno} from '../nivel-1-operador/js/fichaOperador.js';

test('linha do tempo: o grupo curso_teorico da API fica como veio; o desconhecido continua em cadastro',()=>{
 const a={id:'a',nome:'Aluno de Teste',historico:[
  {id:'h1',tipo:'curso_teorico',titulo:'Conclusão do curso teórico: Criação',em:'2026-12-07T10:00:00Z'},
  {id:'h2',tipo:'autorizacoes',titulo:'LADV: Criação',em:'2026-12-07T09:00:00Z'},
  {id:'h3',tipo:'outro',titulo:'Outro registro',em:'2026-12-07T08:00:00Z'}]};
 const grupo=Object.fromEntries(linhaTempoAluno(a,[]).map(h=>[h.id,h.grupo]));
 assert.deepEqual([grupo.h1,grupo.h2,grupo.h3],['curso_teorico','autorizacoes','cadastro']);
});
