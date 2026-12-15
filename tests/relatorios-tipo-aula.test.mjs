import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {comFiltroTipoAula,metadadosRelatorio,ROTULOS_RESUMO} from '../shared/js/apresentacaoRelatorios.js';
import {OPCOES_TIPO_AULA,TIPOS_AULA,REPOSICAO_ATESTADO,OPCOES_FILTRO_TIPO_AULA} from '../shared/js/tiposAula.js';

// 07/12/2026 (rodada da agIA, 4.2): o filtro "Tipo da aula" da agenda geral e dos relatórios e o relatório "tipos".
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
// As opções como o painel monta: os 5 tipos de lançamento e a reposição de atestado.
const opcoes=[...OPCOES_TIPO_AULA,[String(REPOSICAO_ATESTADO),TIPOS_AULA[REPOSICAO_ATESTADO].nome]];
const campos=[['unidade','Unidade','select','',[['','Todas']]],['categoria','Categoria','select','',[['','Todas'],['B','Carro']]],['alunoId','Aluno','select','',[['','Todos']]]];

test('o filtro "Tipo da aula" entra logo depois de "Categoria", com "Todos" e os 6 tipos',()=>{
 const r=comFiltroTipoAula(campos,opcoes);
 assert.deepEqual(r.map(([id])=>id),['unidade','categoria','tipoAula','alunoId']);
 const [,rotulo,tipo,valor,lista]=r[2];
 assert.deepEqual([rotulo,tipo,valor],['Tipo da aula','select','']);
 assert.deepEqual(lista.map(([v])=>v),['','1','2','3','4','5','6']);
 assert.deepEqual(lista.slice(1).map(([,nome])=>nome),[1,2,3,4,5,6].map(id=>TIPOS_AULA[id].nome));
 assert.equal(campos.length,3,'a lista recebida não muda');
 assert.deepEqual(comFiltroTipoAula(campos.filter(([id])=>id!=='categoria'),opcoes).map(([id])=>id),['unidade','alunoId','tipoAula']);
 assert.deepEqual(comFiltroTipoAula([],[[4,'Cortesia']])[0][4],[['','Todos'],['4','Cortesia']]);
});

test('o tipo escolhido vai para os filtros do PDF e do Excel; o total de aulas tem rótulo',()=>{
 const elements={unidade:{value:''},categoria:{value:''},tipoAula:{value:'4',selectedOptions:[{textContent:'Cortesia'}]}};
 assert.deepEqual(metadadosRelatorio({elements},'Aulas por tipo','Vila Velha'),{titulo:'Aulas por tipo',unidade:'Vila Velha',filtros:[['Tipo da aula','Cortesia']]});
 assert.equal(metadadosRelatorio({elements:{...elements,tipoAula:{value:''}}},'Aulas','Vila Velha').filtros.length,0);
 assert.equal(ROTULOS_RESUMO.aulas,'Total de aulas');
});

test('a agenda geral e os relatórios usam o filtro; "Aulas por tipo" entra na lista de relatórios',()=>{
 const painel=ler('shared/components/painelAdministrativo.js');
 // 07/12/2026 (onda 3b, R2): as opções vêm prontas de tiposAula.js (o mesmo resultado de antes).
 assert.match(painel,/import \{[^}]*\bOPCOES_FILTRO_TIPO_AULA\b[^}]*\} from '\.\.\/js\/tiposAula\.js'/);
 assert.match(painel,/const TIPOS_NO_FILTRO=OPCOES_FILTRO_TIPO_AULA;/);
 assert.deepEqual(OPCOES_FILTRO_TIPO_AULA,opcoes);
 assert.match(painel,/consulta=filtrar\(comFiltroTipoAula\(camposAgenda\(\),TIPOS_NO_FILTRO\),/);
 assert.match(painel,/\(!f\.tipoAula\|\|String\(tipoDaAula\(a\)\?\.id\?\?''\)===f\.tipoAula\)/);
 assert.match(painel,/\['alunos','Aulas por aluno'\],\['tipos','Aulas por tipo'\]/);
 assert.match(painel,/\['tipo','Relatório','select','aulas',tipos\],\.\.\.comFiltroTipoAula\(camposAgenda\(\),TIPOS_NO_FILTRO\)\]/);
});
