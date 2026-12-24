// 07/12/2026 (rodada da agIA, B1, #13): o rótulo "A+D" (o código continua "AD") e os defeitos do A+D no cadastro pela
// autoescola (só a pista de moto; resumo sem as aulas de ônibus; "A+B" no lugar de "AB").
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MATRICULAS,ROTULOS_MATRICULA,rotuloCategoria,OPCOES_MATRICULA,textoDaPista,PISTA_MOTO,AVISO_ONIBUS,LOCAIS_ONIBUS} from '../shared/js/categorias.js';
import * as r from '../nivel-1-operador/js/dominioOperador.js';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const identidade={id:'op',unidade:'Itaparica',permissoes:['consultar','cadastrar','verificar','anotar']},agora=new Date('2026-10-19T08:00:00-03:00');
const cadastro={nome:'Aluno de Teste',cpf:'93541134780',nascimento:'2000-01-01',tipoCnh:'1',dataContrato:'2026-01-10',telefone:'27999998888',email:'aluno@example.invalid',categoria:'AD',quantidadeMoto:'15',quantidadeOnibus:'10',observacoes:'Cadastro no balcão.'};

test('rótulo da combinação: "A+D" para o código AD; A, B, D e AB iguais; as antigas pelas letras',()=>{
 assert.deepEqual(MATRICULAS,['A','B','D','AB','AD'],'o código não muda');
 assert.deepEqual(Object.keys(ROTULOS_MATRICULA),[...MATRICULAS]);
 assert.equal(rotuloCategoria('AD'),'A+D');
 for(const c of ['A','B','D','AB'])assert.equal(rotuloCategoria(c),c);
 assert.equal(rotuloCategoria('ABD'),'ABD');assert.equal(rotuloCategoria('BD'),'BD');
 for(const vazio of ['',undefined,null])assert.equal(rotuloCategoria(vazio),'');
 assert.deepEqual(OPCOES_MATRICULA.map(o=>[...o]),[['A','A'],['B','B'],['D','D'],['AB','AB'],['AD','A+D']]);
});

test('cadastro pela autoescola: a pista de moto e os locais do ônibus no A+D',()=>{
 const onibus=Object.values(LOCAIS_ONIBUS).map(l=>l.nome+': '+l.endereco);
 assert.equal(textoDaPista('A'),PISTA_MOTO);assert.equal(textoDaPista('AB'),PISTA_MOTO);
 assert.equal(textoDaPista('D'),AVISO_ONIBUS+' '+onibus.join(' '));
 const ad=textoDaPista('AD');assert.ok(ad.startsWith(PISTA_MOTO+' '));assert.ok(ad.includes(AVISO_ONIBUS));for(const l of onibus)assert.ok(ad.includes(l),l);
 assert.equal(textoDaPista('B'),'');assert.equal(textoDaPista(''),'');assert.equal(textoDaPista(undefined),'');
});

test('cadastro pela autoescola: A+D com aulas de moto e de ônibus, sem câmbio nem unidade de carro; BD e ABD recusados',()=>{
 assert.deepEqual(r.validarCadastroAluno(cadastro,identidade,[],agora),{});
 const a=r.cadastrarAluno({alunos:[],aulas:[],recursos:[]},identidade,cadastro,'uuid-ad',agora).alunos.at(-1);
 assert.equal(a.categoria,'AD');assert.deepEqual(a.aulasAdquiridas,{A:15,D:10});assert.equal(a.unidadeCarro,'');assert.equal('tipoCambio' in a,false);
 assert.ok(r.validarCadastroAluno({...cadastro,quantidadeOnibus:''},identidade,[],agora).quantidadeOnibus);
 for(const antiga of ['BD','ABD'])assert.equal(r.validarCadastroAluno({...cadastro,categoria:antiga},identidade,[],agora).categoria,'Selecione a categoria.',antiga);
});

test('telas: "A+D" nas opções, no filtro, na lista, no resumo do cadastro, nas liberações, na ficha e no perfil do aluno',()=>{
 const unidade=ler('nivel-1-operador/js/components/unidadeOperador.js'),ficha=ler('nivel-1-operador/js/components/fichaEvolucao.js'),perfil=ler('aluno/js/components/painelAluno.js');
 assert.match(unidade,/\['AD','A\+D — Moto e Ônibus'\]/);assert.doesNotMatch(unidade,/'AD — Moto e Ônibus'/);
 assert.match(unidade,/categoria:select\(\[\['','Todas'\],\.\.\.OPCOES_MATRICULA\]\)/);
 assert.match(unidade,/const textoCategorias=a=>rotuloCategoria\(categoriasDoAluno\(a\)\.join\(''\)\);/);
 assert.match(unidade,/\['Categoria',rotuloCategoria\(d\.categoria\)\]/);assert.doesNotMatch(unidade,/'A\+B'/);
 assert.match(unidade,/d\.categoria\.includes\('D'\)\?\[\['Aulas de ônibus adquiridas'/);
 assert.match(unidade,/pista\.hidden=!categoria\.includes\('A'\)&&!categoria\.includes\('D'\);textoPista\.textContent=textoDaPista\(categoria\);/);
 assert.equal((unidade.match(/textoCategorias\(a\)\|\|'—'/g)||[]).length,2,'Liberações: a categoria pelo rótulo');
 assert.match(ficha,/select\(OPCOES_MATRICULA,a\[k\]\)/);
 assert.match(perfil,/const categorias = rotuloCategoria\(/);assert.doesNotMatch(perfil,/'A e D'|'A e B'/);
});
