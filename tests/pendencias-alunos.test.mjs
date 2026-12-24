// 07/12/2026 (Adriano 7.7): a lista de pendências dos alunos vira relatório para o Excel e o PDF que já existem, e a
// consulta da rota leva só o que foi preenchido.
import test from 'node:test';
import assert from 'node:assert/strict';
import {relatorioPendenciasAlunos,metaPendenciasAlunos,consultaPendencias,COLUNAS_PENDENCIAS} from '../shared/js/pendenciasAlunos.js';
import {linhasPlanilha} from '../shared/js/excelRelatorios.js';
import {ROTULOS_RESUMO} from '../shared/js/apresentacaoRelatorios.js';

const dto={total:3,contagens:[{tipo:{descricao:'Sem matrícula',valor:1},quantidade:0}],itens:[
 {alunoId:'al1',nome:'Ana',cpf:'52998224725',unidade:{id:'g-cobi',nome:'Cobilândia'},tipo:{descricao:'LADV ausente ou vencida',valor:7},detalhe:'LADV vencida',data:'2026-11-30',bloqueio:{descricao:'Novo bloqueio (desligado)',valor:2},situacaoLiberacao:{descricao:'Liberado',valor:4}},
 {alunoId:'al1',nome:'Ana',cpf:'52998224725',unidade:{id:'g-cobi',nome:'Cobilândia'},tipo:{descricao:'Contrato vencido',valor:9},detalhe:'Contrato vencido em 30/09/2026',data:'2026-09-30',bloqueio:{descricao:'Já bloqueia',valor:1},situacaoLiberacao:{descricao:'Liberado',valor:4}},
 {alunoId:null,nome:null,cpf:'***.444.777-**',unidade:{id:'g-cobi',nome:'Cobilândia'},tipo:{descricao:'Convite pendente',valor:2},detalhe:'Convite enviado',data:'2026-12-01',bloqueio:{descricao:'Só aviso',valor:4},situacaoLiberacao:null}]};

test('pendências: o DTO vira relatório com as colunas, os totais e as linhas (convite sem nome)',()=>{
 const r=relatorioPendenciasAlunos(dto,{unidadeId:'g-cobi',tipo:7},'2026-12-07');
 assert.deepEqual(r.colunas,['Aluno','CPF','Unidade','Pendência','Detalhe','Data','Bloqueio','Situação']);assert.deepEqual(COLUNAS_PENDENCIAS,r.colunas);
 assert.deepEqual(r.filtros,{tipo:'pendencias-alunos',inicio:'2026-12-07',fim:'2026-12-07',unidade:'g-cobi',pendencia:7});
 // Duas pendências da Ana e um convite: 3 pendências, 2 alunos (o convite conta pelo CPF).
 assert.deepEqual(r.totais,{pendencias:3,alunos:2});
 assert.deepEqual(r.linhas[0],['Ana','52998224725','Cobilândia','LADV ausente ou vencida','LADV vencida','2026-11-30','Novo bloqueio (desligado)','Liberado']);
 assert.deepEqual(r.linhas[2],['Convite','***.444.777-**','Cobilândia','Convite pendente','Convite enviado','2026-12-01','Só aviso','']);
 assert.equal(r.criterio,'Novo bloqueio (desligado) só vale quando o João ligar a chave.');
 const vazio=relatorioPendenciasAlunos({total:0,contagens:[],itens:[]},{},'2026-12-07');
 assert.deepEqual([vazio.linhas,vazio.totais,vazio.filtros.unidade,vazio.filtros.pendencia],[[],{pendencias:0,alunos:0},'','']);
});

test('pendências: a planilha sai com o título, o período, as colunas, as datas e o resumo em português',()=>{
 const r=relatorioPendenciasAlunos(dto,{},'2026-12-07'),meta=metaPendenciasAlunos('Cobilândia','LADV ausente ou vencida');
 assert.deepEqual(meta,{titulo:'Pendências dos alunos',unidade:'Cobilândia',filtros:[['Pendência','LADV ausente ou vencida']],observacao:r.criterio});
 assert.deepEqual(metaPendenciasAlunos(),{titulo:'Pendências dos alunos',unidade:'Todas as unidades autorizadas',filtros:[['Pendência','Todas']],observacao:r.criterio});
 const {linhas,inicioTabela,colunas}=linhasPlanilha(r,meta,new Date('2026-12-07T12:00:00Z')),textos=linhas.flat().map(c=>c?.t).filter(Boolean);
 assert.ok(textos.includes('Relatório de Pendências dos alunos'));assert.ok(textos.includes('Unidade: Cobilândia'));
 assert.ok(textos.includes('Período: 07/12/2026 a 07/12/2026'));
 assert.deepEqual(colunas,r.colunas);assert.deepEqual(linhas[inicioTabela].map(c=>c.t),r.colunas);
 // A data da pendência vira data do Excel; o resumo usa os rótulos e a observação é o critério da lista.
 assert.equal(typeof linhas[inicioTabela+1][5].n,'number');
 assert.equal(ROTULOS_RESUMO.pendencias,'Pendências');assert.equal(ROTULOS_RESUMO.alunos,'Alunos');
 assert.ok(textos.includes('Pendências')&&textos.includes('Alunos'));
 assert.ok(textos.includes('Observação: '+r.criterio));
});

test('pendências: a consulta leva só os filtros preenchidos',()=>{
 assert.equal(consultaPendencias(),'alunos/pendencias');
 assert.equal(consultaPendencias({unidadeId:'',tipo:null,busca:'   ',pagina:undefined}),'alunos/pendencias');
 assert.equal(consultaPendencias({tipo:7}),'alunos/pendencias?tipo=7');
 assert.equal(consultaPendencias({unidadeId:'g-cobi',tipo:11,busca:' Ana ',pagina:2,tamanho:10}),'alunos/pendencias?unidadeId=g-cobi&tipo=11&busca=Ana&pagina=2&tamanho=10');
 assert.equal(consultaPendencias({busca:'529.982'}),'alunos/pendencias?busca=529.982');
});
