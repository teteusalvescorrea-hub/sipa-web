// 07/12/2026 (rodada da agIA, onda 3b, área A+R): o modo local dos relatórios com o tipo da aula, como a API (o filtro,
// "Aulas por tipo", o tipo nos cancelamentos e as 6 contagens por tipo nos agrupados, como número no Excel); o selo A.T.
// no lugar de "A.T." (decisão #5); o filtro com as opções de tiposAula.js; a unidade do responsável na atividade (#29).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gerarRelatorio} from '../shared/js/relatoriosAdministrativos.js';
import {linhasPlanilha,ESTILO} from '../shared/js/excelRelatorios.js';
import {ROTULOS_RESUMO,comFiltroTipoAula} from '../shared/js/apresentacaoRelatorios.js';
import {TIPOS_AULA,OPCOES_FILTRO_TIPO_AULA} from '../shared/js/tiposAula.js';
import {permissoesDoPerfil} from '../shared/js/permissoesAdministrativas.js';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const semComentarios=t=>t.replace(/^\s*\/\/.*$/gm,'');
const op={id:'g',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Vila Velha',permissoes:permissoesDoPerfil('gerencia')};
const periodo={inicio:'2026-10-19',fim:'2026-10-28'};
const NOMES=[1,2,3,4,5,6].map(id=>TIPOS_AULA[id].nome);
const aula=(id,data,status,tipoAula,extra={})=>({id,data,inicio:'08:00',fim:'08:50',status,unidade:'Vila Velha',alunoId:'s',instrutorId:'i',veiculoId:'v',categoria:'B',...(tipoAula?{tipoAula}:{}),...extra});
// Pacote inicial realizada, aula extra com falta, cortesia cancelada, cortesia agendada, A.T. realizada e uma aula sem
// tipo (dado local antigo).
const estado=()=>({alunos:[{id:'s',nome:'Aluno Teste'}],recursos:[{id:'i',nome:'Instrutor Teste'},{id:'v',nome:'Carro Teste'}],aulas:[
 aula('a1','2026-10-19',5,1),aula('a2','2026-10-20',6,2),aula('a3','2026-10-21',2,4,{cancelamento:{motivo:'Chuva',credito:'devolvido'}}),
 aula('a4','2026-10-22',1,4),aula('a5','2026-10-23',5,{valor:6,descricao:'Reposição de aula por atestado'}),aula('a6','2026-10-24',1)]});

test('modo local: o filtro "Tipo da aula" vale nas listas, nos agrupados e nos totais',()=>{
 const e=estado(),antes=structuredClone(e);
 const cortesia=gerarRelatorio(e,op,{...periodo,tipo:'aulas',tipoAula:'4'});
 assert.deepEqual(cortesia.linhas.map(l=>l[0]),['2026-10-21','2026-10-22']);
 assert.deepEqual([cortesia.totais.agendadas,cortesia.totais.canceladas,cortesia.totais.realizadas],[1,1,0]);
 assert.equal(gerarRelatorio(e,op,{...periodo,tipo:'aulas',tipoAula:6}).linhas.length,1,'o número também vale');
 assert.equal(gerarRelatorio(e,op,{...periodo,tipo:'aulas',tipoAula:'5'}).linhas.length,0);
 assert.equal(gerarRelatorio(e,op,{...periodo,tipo:'aulas',tipoAula:''}).linhas.length,6,'sem filtro, todas');
 assert.equal(gerarRelatorio(e,op,{...periodo,tipo:'instrutores',tipoAula:'1'}).linhas[0][1],1);
 assert.deepEqual(e,antes);
});

test('modo local: "Aulas por tipo" agrupa pelo nome do tipo, de 1 a 6, com a aula sem tipo no fim',()=>{
 const r=gerarRelatorio(estado(),op,{...periodo,tipo:'tipos'});
 assert.deepEqual(r.colunas,['Agrupamento','Aulas','Agendadas','Realizadas','Presenças','Faltas','Canceladas']);
 assert.deepEqual(r.linhas.map(l=>l[0]),['Pacote inicial','Aula extra','Cortesia','Reposição de aula por atestado','Não informado']);
 assert.deepEqual(r.linhas[2],['Cortesia',2,1,0,0,0,1]);
 assert.deepEqual(r.linhas[3],['Reposição de aula por atestado',1,0,1,1,0,0]);
 assert.deepEqual(gerarRelatorio(estado(),op,{...periodo,tipo:'tipos',tipoAula:'4'}).linhas.map(l=>l[0]),['Cortesia']);
 assert.deepEqual(gerarRelatorio(estado(),op,{...periodo,tipo:'tipos',status:2}).linhas.map(l=>l[0]),['Cortesia']);
});

test('modo local: os agrupados ganham uma contagem por tipo, no fim, com o nome de cada tipo',()=>{
 const instrutores=gerarRelatorio(estado(),op,{...periodo,tipo:'instrutores'});
 assert.deepEqual(instrutores.colunas,['Agrupamento','Aulas','Agendadas','Realizadas','Presenças','Faltas','Canceladas',...NOMES]);
 assert.deepEqual(instrutores.linhas,[['Instrutor Teste',6,2,2,2,1,1,1,1,0,2,0,1]]);
 // "Cancelamentos por motivo" conta só as canceladas.
 assert.deepEqual(gerarRelatorio(estado(),op,{...periodo,tipo:'motivos'}).linhas,[['Chuva',1,0,0,0,0,1,0,0,0,1,0,0]]);
 for(const tipo of ['unidades','dias','alunos'])assert.deepEqual(gerarRelatorio(estado(),op,{...periodo,tipo}).colunas.slice(-6),NOMES,tipo);
 // Veículos: as colunas da ocupação ficam onde estavam, e as do tipo vêm depois.
 const veiculos=gerarRelatorio(estado(),op,{...periodo,tipo:'veiculos'});
 assert.deepEqual(veiculos.colunas.slice(7),['Unidade','Categoria','Responsável','Elegíveis','Ocupados','Disponíveis','Ocupação %',...NOMES]);
 assert.deepEqual(veiculos.linhas[0].slice(-6),[1,1,0,2,0,1]);
});

test('modo local: os cancelamentos levam o tipo da aula no fim; a lista de aulas não muda',()=>{
 const e=estado();e.aulas.push(aula('a7','2026-10-25',2,undefined,{cancelamento:{motivo:'Outro'}}));
 const r=gerarRelatorio(e,op,{...periodo,tipo:'cancelamentos'});
 assert.deepEqual(r.colunas.slice(-5),['Cancelada em','Motivo','Responsável','Crédito','Tipo da aula']);
 assert.deepEqual(r.linhas.map(l=>l.at(-1)),['Cortesia','Não informado']);
 assert.deepEqual(gerarRelatorio(estado(),op,{...periodo,tipo:'aulas'}).colunas,['Data','Horário','Aluno','Unidade','Categoria','Instrutor','Veículo','Situação']);
});

test('Excel: as contagens por tipo saem como número; o nome do tipo na linha continua texto',()=>{
 const {linhas,inicioTabela,colunas}=linhasPlanilha(gerarRelatorio(estado(),op,{...periodo,tipo:'instrutores'}),{titulo:'Instrutores'});
 const linha=linhas[inicioTabela+1];
 for(const nome of NOMES)assert.equal(linha[colunas.indexOf(nome)].estilo,ESTILO.numero,nome);
 assert.deepEqual(NOMES.map(n=>linha[colunas.indexOf(n)].n),[1,1,0,2,0,1]);
 const tipos=linhasPlanilha(gerarRelatorio(estado(),op,{...periodo,tipo:'tipos'}),{});
 assert.deepEqual(tipos.linhas[tipos.inicioTabela+1].slice(0,2),[{t:'Pacote inicial',estilo:ESTILO.texto},{n:1,estilo:ESTILO.numero}]);
});

test('A.T. no lugar de "A.T." nos rótulos da frequência e do resumo (pedido do usuário, 25/11)',()=>{
 assert.equal(ROTULOS_RESUMO.reposicoesDeAtestado,'Reposições de aula por atestado (A.T.)');
 const painel=ler('shared/components/painelAdministrativo.js');
 assert.match(painel,/reposicoesDeAtestado:'Reposições de aula por atestado \(A\.T\.\)'/);
 assert.match(painel,/\['frequencia','Frequência: presenças, faltas e A\.T\.'\]/);
 for(const p of ['shared/components/painelAdministrativo.js','shared/js/apresentacaoRelatorios.js','shared/js/relatoriosAdministrativos.js','shared/js/excelRelatorios.js'])
  assert.doesNotMatch(semComentarios(ler(p)),/\bREP\b|Reposições de atestado/,p);
});

test('o filtro "Tipo da aula" do painel usa as opções de tiposAula.js, com um "Todos" só',()=>{
 assert.match(ler('shared/components/painelAdministrativo.js'),/const TIPOS_NO_FILTRO=OPCOES_FILTRO_TIPO_AULA;/);
 const [[,,,,lista]]=comFiltroTipoAula([],OPCOES_FILTRO_TIPO_AULA);
 assert.deepEqual(lista.map(([v])=>v),['','1','2','3','4','5','6']);
 assert.deepEqual(lista.filter(([,nome])=>nome==='Todos'),[['','Todos']]);
});

test('atividade do aluno: a unidade do responsável na grade (depois do perfil) e nos detalhes (#29)',()=>{
 const painel=ler('shared/components/painelAdministrativo.js');
 assert.match(painel,/gradeTabela\(\['Data e hora','Responsável','Perfil','Unidade','Aluno','Ação','Detalhe',''\],r\.itens\.map\(a=>\[new Date\(a\.quando\)\.toLocaleString\('pt-BR'\),a\.responsavel,perfilLegivel\(a\.perfilResponsavel\),a\.unidadeResponsavel\|\|'—',a\.aluno,/);
 assert.match(painel,/\['Perfil do responsável',perfilLegivel\(a\.perfilResponsavel\)\],\['Unidade do responsável',a\.unidadeResponsavel\|\|'Não informada'\],\['Aluno',a\.aluno\]/);
});
