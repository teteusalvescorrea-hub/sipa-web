// 07/12/2026 (rodada da agIA, onda 3b, A5; decisão #6): o painel do instrutor escreve a marca pela constante MARCA, e o
// título da página usa a grafia "agIA".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MARCA} from '../shared/js/marca.js';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('painel do instrutor: rodapé e nota do perfil com a marca pela constante; título "agIA — Instrutor"',()=>{
 const painel=ler('instrutor/js/painel.js'),html=ler('instrutor/html/instrutor.html');
 assert.equal(MARCA,'agIA');
 assert.match(painel,/^import \{MARCA\} from '\.\.\/\.\.\/shared\/js\/marca\.js';/m);
 assert.match(painel,/el\('span',MARCA\+' · Ambiente do Instrutor'\)/);
 assert.match(painel,/'Unidade, habilitação e veículos são definidos pela '\+MARCA\+'\. Estes dados estão disponíveis apenas para consulta\.'/);
 assert.doesNotMatch(painel,/AgIA/);
 assert.match(html,/<title>agIA — Instrutor<\/title>/);
 assert.doesNotMatch(html,/AgIA/);
});
