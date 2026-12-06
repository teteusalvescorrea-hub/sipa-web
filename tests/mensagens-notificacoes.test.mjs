// 18/11/2026: "Reagendar esta aula" nas mensagens automáticas (link com o id da aula) e o balão que some ao ver os avisos.
import test from 'node:test';
import assert from 'node:assert/strict';

const guardado=new Map();
globalThis.localStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};

const {fonteAluno,linkReagendar}=await import('../shared/js/chatFontes.js');
const {idReagendar}=await import('../aluno/js/components/reagendarPorLink.js');
const {avisosNaoVistos,marcarAvisosVistos}=await import('../aluno/js/components/mensagensAluno.js');

test('a mensagem da diretoria com a aula ganha o link de reagendar; as outras não',async()=>{
 const servico={mensagensConversa:async()=>[
  {id:'m1',em:'2026-11-18T09:00:00-03:00',daEquipe:true,remetente:'Diretoria',texto:'Mensagem da diretoria',agendamentoId:'a1b2c3d4-0000-0000-0000-000000000001'},
  {id:'m2',em:'2026-11-18T09:05:00-03:00',daEquipe:false,remetente:'Você',texto:'Ok',agendamentoId:null},
  {id:'m3',em:'2026-11-18T09:06:00-03:00',daEquipe:true,remetente:'Recepção',texto:'Bom dia'}]};
 const [diretoria,doAluno,recepcao]=await fonteAluno(servico).mensagens({tipo:'recepcao',id:'ae1'});
 assert.deepEqual(diretoria.link,{rotulo:'Reagendar esta aula',href:'minhas-aulas.html#reagendar=a1b2c3d4-0000-0000-0000-000000000001'});
 assert.equal(doAluno.link,null);assert.equal(recepcao.link,null);
 assert.equal(linkReagendar('x y').href,'minhas-aulas.html#reagendar=x%20y');
});

test('o hash #reagendar=<id> é lido só com um id válido',()=>{
 assert.equal(idReagendar('#reagendar=a1b2c3d4-0000-0000-0000-000000000001'),'a1b2c3d4-0000-0000-0000-000000000001');
 assert.equal(idReagendar('#reagendar='),null);
 assert.equal(idReagendar('#conversa'),null);
 assert.equal(idReagendar('#reagendar=<script>'),null);
});

test('ver os avisos tira o balão; o aviso que chega depois volta a contar',()=>{
 const agora=[{id:'v1'},{id:'v2'}];
 assert.equal(avisosNaoVistos(agora).length,2);
 marcarAvisosVistos(agora);
 assert.equal(avisosNaoVistos(agora).length,0);
 assert.deepEqual(avisosNaoVistos([...agora,{id:'v3'}]).map(m=>m.id),['v3']);
});
