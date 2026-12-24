import test from 'node:test';
import assert from 'node:assert/strict';
import {faltando, montarAvaliacao, CONDICOES} from '../instrutor/js/avaliacaoFinal.js';

// 14/12/2026 (pedido do usuário): a avaliação final do aluno na última aula.
const completa = {apto: 'false', condicao: '2', nota: '6', maisAulas: 'true', quantas: '3', observacoes: '  Treinar baliza.  '};

test('avaliação final: completa, vira o corpo que a API espera', () => {
  assert.deepEqual(faltando(completa), []);
  assert.deepEqual(montarAvaliacao(completa),
    {aptoParaProva: false, condicao: 2, nota: 6, precisaMaisAulas: true, aulasSugeridas: 3, observacoes: 'Treinar baliza.'});
});

test('avaliação final: nota 0 vale; sem mais aulas não manda quantidade nem observação vazia', () => {
  const r = {apto: 'true', condicao: '1', nota: '0', maisAulas: 'false', quantas: '5', observacoes: '   '};
  assert.deepEqual(faltando(r), []);
  assert.deepEqual(montarAvaliacao(r),
    {aptoParaProva: true, condicao: 1, nota: 0, precisaMaisAulas: false, aulasSugeridas: null, observacoes: null});
});

test('avaliação final: diz o que falta responder', () => {
  assert.deepEqual(faltando({apto: '', condicao: '', nota: '', maisAulas: '', quantas: ''}),
    ['se o aluno está apto para a prova', 'como o aluno está na direção', 'a nota de 0 a 10', 'se precisaria de mais aulas']);
  assert.deepEqual(faltando({...completa, quantas: ''}), ['quantas aulas a mais']);
  assert.equal(CONDICOES.length, 3);
});
