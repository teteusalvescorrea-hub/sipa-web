// 07/12/2026 (rodada da agIA, área A): os tipos de aula (decisão #5: "Reposição de aula por atestado", selo A.T.), a
// legenda, o filtro, a variante do aluno, a contagem por tipo da ficha, o campo da linha do tempo e o "Alterar tipo".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {TIPOS_AULA,REPOSICAO_ATESTADO,OPCOES_TIPO_AULA,tipoDaAula,remunera,textoTipoAula,DESCRICOES_TIPO_AULA,OPCOES_FILTRO_TIPO_AULA,idTipoAula,opcoesTipoAula,itensLegendaTiposAula,textoTipoAulaDoAluno,contarAulasPorTipo,textoAulasPorTipo,CAMPOS_HISTORICO_TIPO_AULA,valorHistoricoTipoAula} from '../shared/js/tiposAula.js';
// O módulo do "Alterar tipo" chega à configuração da API no carregamento: a janela mínima antes do import (nada sai da
// máquina).
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-2-gerencia/html/gerencia.html'}};
globalThis.document??={querySelector:()=>({}),addEventListener:()=>{}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const {painelAlteraTipo,contratacoesAlteraveis,podeAlterarTipoAula,validarAlteracaoTipo,corpoAlteracaoTipo,rotaAlteracaoTipo,textoConfirmacaoTipo,alterarTipoAulaContratacao,MENSAGEM_TIPO,MENSAGEM_MESMO_TIPO,MENSAGEM_JUSTIFICATIVA}=await import('../nivel-1-operador/js/components/alterarTipoAula.js');
const fonte=c=>fs.readFileSync(new URL('../'+c,import.meta.url),'utf8');

test('tipo 6 é "Reposição de aula por atestado" com o selo A.T.; os exports antigos continuam',()=>{
 assert.equal(REPOSICAO_ATESTADO,6);
 assert.deepEqual([TIPOS_AULA[6].nome,TIPOS_AULA[6].sigla,TIPOS_AULA[6].classe],['Reposição de aula por atestado','A.T.','atestado']);
 assert.deepEqual(OPCOES_TIPO_AULA.map(([id])=>id),['1','2','3','4','5']);
 assert.equal(textoTipoAula({tipoAula:6}),'Reposição de aula por atestado (A.T.) · não remunera o instrutor');
 assert.equal(textoTipoAula({reposicao:{aulaOrigemInicio:'2026-12-01T08:00:00'}}),'Reposição de aula por atestado (A.T.) · não remunera o instrutor');
 assert.equal(textoTipoAula({tipoAula:{valor:2,descricao:'Aula extra'}}),'Aula extra');
 assert.equal(tipoDaAula({}),null);assert.equal(remunera({tipoAula:6}),false);assert.equal(remunera({tipoAula:1}),true);
 for(const arquivo of ['shared/js/tiposAula.js','nivel-1-operador/js/components/alterarTipoAula.js','nivel-1-operador/js/components/reservaRecepcao.js','nivel-1-operador/js/components/aulaOperador.js','instrutor/js/painel.js']){
  const texto=fonte(arquivo).replace(/^\s*\/\/.*$/gm,'');
  assert.doesNotMatch(texto,/'REP'|"REP"|\(REP\)|\bREP ·/,arquivo+' sem o selo antigo');
  assert.doesNotMatch(texto,/Reposição por atestado|reposição por atestado/,arquivo+' sem o nome antigo');
 }
 assert.doesNotMatch(fonte('nivel-1-operador/js/components/alterarTipoAula.js'),/AgIA|\bREP\b/);
});

test('filtro com os 6 tipos; "Alterar tipo" com 1 a 5 sem o atual',()=>{
 assert.deepEqual(OPCOES_FILTRO_TIPO_AULA.map(([id])=>id),['1','2','3','4','5','6']);
 assert.equal(OPCOES_FILTRO_TIPO_AULA[5][1],'Reposição de aula por atestado');
 assert.deepEqual(opcoesTipoAula({exceto:2}).map(([id])=>id),['1','3','4','5']);
 assert.deepEqual(opcoesTipoAula({exceto:{valor:4,descricao:'Cortesia'}}).map(([id])=>id),['1','2','3','5']);
 assert.deepEqual(opcoesTipoAula({exceto:'Habilitados'}).map(([id])=>id),['1','2','3','4']);
 assert.deepEqual(opcoesTipoAula().map(([id])=>id),['1','2','3','4','5']);
 assert.deepEqual([idTipoAula(3),idTipoAula('5'),idTipoAula({valor:6}),idTipoAula('aula extra'),idTipoAula('x'),idTipoAula(null),idTipoAula(9)],[3,5,6,2,0,0,0]);
});

test('legenda: 6 itens com selo e frase; a variante do aluno não fala da remuneração',()=>{
 const equipe=itensLegendaTiposAula(),aluno=itensLegendaTiposAula({publico:true});
 assert.deepEqual(equipe.map(i=>i.selo),['Pacote inicial','Aula extra','Reposição com ônus','Cortesia','Habilitados','A.T.']);
 assert.equal(equipe[0].descricao,DESCRICOES_TIPO_AULA[1]);
 assert.match(equipe[5].descricao,/atestado aprovado\. Não remunera o instrutor\.$/);
 assert.ok(aluno.every(i=>!/remunera/i.test(i.descricao)));
 assert.equal(textoTipoAulaDoAluno({tipoAula:6}),'Reposição de aula por atestado (A.T.)');
 assert.equal(textoTipoAulaDoAluno({tipoAula:1}),'Pacote inicial');
 assert.equal(textoTipoAulaDoAluno({}),'');
});

test('aulas por tipo: só as que contam (1, 3, 5 e 6), por categoria, na ordem dos tipos',()=>{
 const aulas=[{status:5,categoria:'B',tipoAula:1},{status:1,categoria:'B',tipoAula:1},{status:6,categoria:'B',tipoAula:2},{status:3,categoria:'B',reposicao:{}},
  {status:2,categoria:'B',tipoAula:1},{status:4,categoria:'B',tipoAula:2},{status:7,categoria:'B',tipoAula:2},{status:5,categoria:'A',tipoAula:4},{status:5,categoria:'B'}];
 assert.deepEqual(contarAulasPorTipo(aulas,{categoria:'B'}).map(t=>[t.id,t.total]),[[1,2],[2,1],[6,1]]);
 assert.equal(textoAulasPorTipo(aulas,{categoria:'B'}),'Pacote inicial 2 · Aula extra 1 · A.T. 1');
 assert.equal(textoAulasPorTipo(aulas,{categoria:'A'}),'Cortesia 1');
 assert.equal(textoAulasPorTipo(aulas,{categoria:'D'}),'');
 assert.equal(textoAulasPorTipo(aulas),'Pacote inicial 2 · Aula extra 1 · Cortesia 1 · A.T. 1');
});

test('linha do tempo da ficha: TIPO_AULA por extenso',()=>{
 assert.equal(CAMPOS_HISTORICO_TIPO_AULA.TIPO_AULA,'Tipo das aulas');
 assert.equal(valorHistoricoTipoAula('TIPO_AULA','4'),'Cortesia');
 assert.equal(valorHistoricoTipoAula('tipo_aula',2),'Aula extra');
 assert.equal(valorHistoricoTipoAula('TIPO_AULA',null),undefined);
 assert.equal(valorHistoricoTipoAula('NOME','2'),undefined);
 assert.match(fonte('nivel-1-operador/js/components/fichaEvolucao.js'),/\.\.\.CAMPOS_HISTORICO_TIPO_AULA\}/);
});

const daApi=(id,tipo,pode,extra={})=>({id,pacoteNome:'Pacote 10',quantidadeAulas:10,categorias:[{valor:2,descricao:'Categoria B — Carro'}],status:{valor:2,descricao:'Aprovado'},tipoAula:{valor:tipo,descricao:TIPOS_AULA[tipo].nome},podeAlterarTipo:pode,...extra});

test('"Alterar tipo": só Gerência e Master, nas contratações com podeAlterarTipo',()=>{
 assert.deepEqual(['gerencia','master','operador','frota',undefined].map(perfil=>painelAlteraTipo({perfil})),[true,true,false,false,false]);
 const aluno={api:{contratacoes:[daApi('c1',2,true),daApi('c2',1,false),daApi(null,1,true)]}};
 assert.deepEqual(contratacoesAlteraveis(aluno),[{id:'c1',tipoAula:2,rotulo:'Pacote 10 · 10 aulas · Categoria B · Aula extra'}]);
 assert.equal(podeAlterarTipoAula({perfil:'gerencia'},aluno),true);
 assert.equal(podeAlterarTipoAula({perfil:'operador'},aluno),false);
 assert.equal(podeAlterarTipoAula({perfil:'master'},{api:{contratacoes:[daApi('c2',1,false)]}}),false);
 // Já adaptadas pelo serviço (tipo por extenso) e a avulsa sem pacote.
 const adaptada={contratacoes:[{id:'c3',pacote:'',quantidade:1,categorias:['A'],tipoAula:'Cortesia',podeAlterarTipo:true}]};
 assert.deepEqual(contratacoesAlteraveis(adaptada),[{id:'c3',tipoAula:4,rotulo:'Aulas avulsas · 1 aula · Categoria A · Cortesia'}]);
 assert.deepEqual(contratacoesAlteraveis(null),[]);
 // A categoria pela letra (o valor da API ou a sigla), sem repetir a do nome do pacote.
 const daA=daApi('c4',1,true,{pacoteNome:'Pacote Categoria A',categorias:[{valor:1,descricao:'Categoria A — Moto'}]});
 const dupla=daApi('c5',3,true,{categorias:[{valor:1,descricao:'Categoria A — Moto'},{valor:3,descricao:'Categoria D — Ônibus'}]});
 assert.deepEqual(contratacoesAlteraveis({api:{contratacoes:[daA,dupla]}}).map(c=>c.rotulo),['Pacote Categoria A · 10 aulas · Pacote inicial','Pacote 10 · 10 aulas · Categoria A/D · Reposição com ônus']);
});

test('"Alterar tipo": a conferência antes de enviar, o corpo e a rota',()=>{
 const ok='Lote lançado com o tipo errado.';
 assert.deepEqual(validarAlteracaoTipo({tipoAula:'4',atual:2,justificativa:ok}),[]);
 assert.deepEqual(validarAlteracaoTipo({tipoAula:'6',atual:2,justificativa:ok}),[MENSAGEM_TIPO]);
 assert.deepEqual(validarAlteracaoTipo({tipoAula:'',atual:2,justificativa:ok}),[MENSAGEM_TIPO]);
 assert.deepEqual(validarAlteracaoTipo({tipoAula:'2',atual:{valor:2},justificativa:ok}),[MENSAGEM_MESMO_TIPO]);
 assert.deepEqual(validarAlteracaoTipo({tipoAula:'3',atual:2,justificativa:'  abc  '}),[MENSAGEM_JUSTIFICATIVA]);
 assert.deepEqual(validarAlteracaoTipo({tipoAula:'3',atual:2,justificativa:'x'.repeat(2001)}),[MENSAGEM_JUSTIFICATIVA]);
 assert.equal(MENSAGEM_JUSTIFICATIVA,'Informe a justificativa da alteração (de 5 a 2000 caracteres).');
 assert.deepEqual(corpoAlteracaoTipo('4','  Motivo  '),{tipoAula:4,justificativa:'Motivo'});
 assert.equal(rotaAlteracaoTipo('a b'),'contratacoes/a%20b/tipo-aula');
 assert.equal(textoConfirmacaoTipo(),'A agIA vai atualizar o tipo de todas as aulas desta contratação, inclusive as realizadas e as canceladas. As reposições de aula por atestado (A.T.) ficam como estão.');
});

test('"Alterar tipo": usa o comando do serviço quando existe; senão, o POST da rota nova',async()=>{
 const chamadas=[],resposta={mensagem:'A agIA registrou a alteração do tipo das aulas desta contratação: de Aula extra para Cortesia (3 aulas).'};
 const post=async(rota,corpo)=>{chamadas.push([rota,corpo]);return resposta;};
 assert.equal(await alterarTipoAulaContratacao({},'c1','4',' Motivo do lote ',post),resposta);
 assert.deepEqual(chamadas,[['contratacoes/c1/tipo-aula',{tipoAula:4,justificativa:'Motivo do lote'}]]);
 const servico={alterarTipoAulaContratacao:async(...args)=>{chamadas.push(['servico',...args]);return resposta;}};
 assert.equal(await alterarTipoAulaContratacao(servico,'c2','5','Motivo',post),resposta);
 assert.deepEqual(chamadas.at(-1),['servico','c2',5,'Motivo']);
 const recusa=async()=>{const e=new Error('x');e.name='ApiErro';e.status=403;e.erros=[{mensagem:'Só a Gerência e o Master alteram o tipo das aulas.'}];throw e;};
 await assert.rejects(alterarTipoAulaContratacao({},'c1','4','Motivo',recusa),e=>e.status===403&&e.message==='Só a Gerência e o Master alteram o tipo das aulas.');
});

test('as agendas: filtro "Tipo da aula" e legenda na da unidade; o tipo de toda aula no quadro do instrutor',()=>{
 const agenda=fonte('nivel-1-operador/js/components/agendaOperador.js'),painel=fonte('instrutor/js/painel.js'),ficha=fonte('nivel-1-operador/js/components/unidadeOperador.js');
 assert.match(agenda,/\["tipoAula", "Tipo da aula", \[\["", "Todos"\], \.\.\.OPCOES_FILTRO_TIPO_AULA\]\]/);
 assert.match(agenda,/k==='tipoAula'\?tipoDaAula\(a\)\?\.id/);
 assert.match(agenda,/legenda, legendaTipos, conteudo/);
 assert.match(painel,/\.\.\.\(textoTipoAula\(a\)\?\[\['Tipo',textoTipoAula\(a\)/);
 assert.match(painel,/card\.append\(grade,legendaTiposAula\(/);
 assert.match(ficha,/botaoAlterarTipoAula\(\{raiz,servico,aluno:a,/);
 assert.match(ficha,/linhaAulasPorTipo\(aulas,c\)/);
});
