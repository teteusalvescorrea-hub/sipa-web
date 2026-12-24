import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {agruparSitPorAluno,minimoSitDe} from '../nivel-1-operador/js/components/relatorioSit.js';
import {tiposDeArquivo,mensagemDataProva,ID_DATA_PROVA} from '../nivel-1-operador/js/components/enviarArquivoAluno.js';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

// 18/11/2026 (tarefa 9): o Lançamento no SIT agrupado por aluno, com o mínimo e o já lançado por categoria.
test('SIT: um grupo por aluno, com as categorias, o mínimo (A e B: 2; D: 10) e o lançado',()=>{
 const itens=[
  {agendamentoId:'1',alunoId:'a1',aluno:'Ana',categoria:'B',ordem:1,lancado:true,minimoSit:2,lancadasNoSit:1},
  {agendamentoId:'2',alunoId:'a1',aluno:'Ana',categoria:'B',ordem:2,lancado:false,minimoSit:2,lancadasNoSit:1},
  {agendamentoId:'3',alunoId:'a1',aluno:'Ana',categoria:'A',ordem:1,lancado:false},
  {agendamentoId:'4',alunoId:'a2',aluno:'Bruno',categoria:'D',ordem:1,lancado:true,minimoSit:10,lancadasNoSit:10}
 ];
 const grupos=agruparSitPorAluno(itens);
 assert.deepEqual(grupos.map(g=>[g.chave,g.aulas.length,g.pendentes]),[['a1',3,2],['a2',1,0]]);
 assert.deepEqual(grupos[0].categorias,[
  {categoria:'B',minimo:2,lancadas:1,ok:false},
  {categoria:'A',minimo:2,lancadas:0,ok:false}
 ]);
 assert.deepEqual(grupos[1].categorias,[{categoria:'D',minimo:10,lancadas:10,ok:true}]);
 assert.equal(minimoSitDe('A'),2);assert.equal(minimoSitDe('B'),2);assert.equal(minimoSitDe('D'),10);
});

// 18/11/2026 (tarefa 11): o dia de prova exige tudo e confirma antes de gravar.
test('Provas: campos obrigatórios, confirmação com resumo e ids no PUT',()=>{
 const fonte=ler('nivel-1-operador/js/components/diasProva.js');
 // 15/12/2026 (pedido do usuário): sem a quantidade de alunos (a prova não tem limite); a tela só conta os alunos.
 assert.doesNotMatch(fonte,/manha\.required=true|campoComErro\('Quantidade de alunos'/);
 assert.match(fonte,/const lotado=\(\)=>false;/);
 assert.match(fonte,/instrutor\.required=true;veiculo\.required=true/);
 assert.match(fonte,/confirmarAcao\('Confira os dados antes de salvar\.'/);
 assert.match(fonte,/motoristaId:instrutor\.value,veiculoId:veiculo\.value/);
 assert.doesNotMatch(fonte,/'Sem instrutor'|'Sem veículo'/);
 // 06/12/2026 (junção com o Matheus): a função ganhou o padrão ={} para aceitar a chamada só com a data.
 assert.match(ler('shared/js/services/administracaoIntegrada.js'),/definirDiaProva\(data,\{maxManha,maxTarde,motoristaId,veiculoId\}(=\{\})?\)/);
 const confirmar=ler('shared/components/confirmarAcao.js');
 assert.match(confirmar,/sipa-confirmar-resumo/);
});

// 22/11/2026 (tarefa 11): salvar o dia já reserva o instrutor e o veículo (um PUT só, sem a reserva avulsa depois); o
// último instrutor e o último veículo do dia não têm "Liberar"; "Excluir dia" confirma e vale com instrutor e veículo.
test('Provas: o PUT reserva instrutor e veículo, o dia não fica sem eles',()=>{
 const fonte=ler('nivel-1-operador/js/components/diasProva.js');
 const envio=fonte.slice(fonte.indexOf('f.onsubmit'),fonte.indexOf('function editar'));
 assert.match(envio,/servico\.definirDiaProva\(/);
 assert.doesNotMatch(envio,/reservarInstrutorProva|reservarVeiculoProva/);
 assert.match(envio,/\['Reserva','Instrutor e veículo fora da agenda até 13:00'\]/);
 assert.match(fonte,/const podeLiberar=lista=>lista\.length>1;/);
 assert.match(fonte,/titulo:'Excluir dia de prova\?'/);
 assert.doesNotMatch(fonte,/!\(d\.instrutores\|\|\[\]\)\.length&&!\(d\.veiculos\|\|\[\]\)\.length\)\{const ex/);
});

// 18/11/2026 (tarefa 12): a agenda não escreve "Passado"; o horário fica inativo.
test('Agenda: sem o texto "Passado" (equipe e instrutor)',()=>{
 const equipe=ler('nivel-1-operador/js/components/agendaOperador.js');
 assert.doesNotMatch(equipe,/'Passado'/);
 assert.match(equipe,/op-slot-inativo/);
 assert.match(ler('instrutor/js/painel.js'),/in-inativo/);
 assert.match(ler('nivel-1-operador/css/operador-paineis.css'),/\.op-slot-closed\.op-slot-inativo/);
 assert.match(ler('instrutor/css/instrutor.css'),/\.in-time-slot\.in-inativo/);
});

// 18/11/2026 (tarefa 13): "Data de agendamento da prova" no Enviar arquivo para o aluno.
test('Enviar arquivo: opção da data da prova com data, horário e local na mensagem',()=>{
 const t=tiposDeArquivo(['B']).find(x=>x.id===ID_DATA_PROVA);
 assert.equal(t.rotulo,'Data de agendamento da prova');
 assert.equal(t.grupo,'Agendamento de prova');
 const m=mensagemDataProva({data:'2026-11-25',hora:'08:30',local:'Detran Centro'});
 assert.match(m,/^ÓTIMA NOTÍCIA!/);
 assert.match(m,/Data: Quarta-feira, 25 de novembro de 2026/);
 assert.match(m,/Horário: 08:30/);
 assert.match(m,/Local: Detran Centro/);
 assert.doesNotMatch(m,/Meus documentos/);
 assert.match(mensagemDataProva({data:'2026-11-25',hora:'08:30',local:'X'},true),/Meus documentos/);
});
