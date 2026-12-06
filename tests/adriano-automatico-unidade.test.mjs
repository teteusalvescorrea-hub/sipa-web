// 06/12/2026 (5.7 do Adriano): no agendamento automático "qualquer veículo e qualquer instrutor", a confirmação (POST
// agendamentos) leva a unidade de cada aula da proposta. O pedido manual continua sem unidade. fetch simulado: nada sai
// da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window={location:{hostname:'localhost',href:'http://localhost/aluno/html/agendamento.html'}};
const guardado=new Map();
globalThis.sessionStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:String(url),metodo:init.method,cabecalhos:init.headers||{},corpo:init.body});
 const r=respostas.find(x=>x.quando(String(url),init.method));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});
const {criarServicoAluno,adaptarPropostaAutomatica}=await import('../aluno/js/services/alunoIntegrado.js');

const m1='11111111-1111-4111-8111-111111111111',m2='44444444-4444-4444-8444-444444444444',v1='22222222-2222-4222-8222-222222222222',v2='55555555-5555-4555-8555-555555555555';
const u1='33333333-3333-4333-8333-333333333333',u2='66666666-6666-4666-8666-666666666666';
const alunoApi={id:'al1',nome:'Ana',cpf:'52998224725',aulasContratadas:12,aulasRealizadas:2,percentualProgresso:16,
 matriculas:[{unidadeBase:{id:u1,nome:'Cobilândia'},unidadeCarro:null,tipoCambio:{valor:1,descricao:'Manual'}}],
 saldos:[{categoria:{valor:2,descricao:'B'},contratadas:10,disponiveis:7,agendadas:1,realizadas:2,faltas:0,retidas:0}]};
const leituras=()=>[rota('POST','/api/agendamentos',{ids:['a1','a2']},201),rota('GET','alunos/me/mensagens',[]),rota('GET','alunos/me/acompanhamento',null),
 rota('GET','alunos/me',alunoApi),rota('GET','contratacoes',[]),rota('GET','/api/agendamentos?',[])];

test('automático "qualquer": a confirmação manda a unidade de cada aula da proposta',async()=>{
 // Veículos e instrutores variam entre as aulas; cada aula traz a unidade dela.
 const propostaApi={categoria:{valor:2,descricao:'B'},solicitadas:2,horizonteDias:90,aulas:[
  {data:'2026-12-08',hora:'09:00',dataHoraInicio:'2026-12-08T09:00:00',dataHoraFim:'2026-12-08T09:50:00',unidadeId:u1,motoristaId:m1,motorista:'Instrutor Um',veiculoId:v1,veiculo:'Onix',placa:'ABC1D23'},
  {data:'2026-12-09',hora:'10:00',dataHoraInicio:'2026-12-09T10:00:00',dataHoraFim:'2026-12-09T10:50:00',unidadeId:u2,motoristaId:m2,motorista:'Instrutor Dois',veiculoId:v2,veiculo:'HB20',placa:'ABC1D24'}]};
 const proposta=adaptarPropostaAutomatica(propostaApi,{unidade:'Cobilândia'});
 respostas=leituras();chamadas.length=0;
 await criarServicoAluno().reservarAulasLocais({categoria:'B',operacaoId:'op-auto',aulas:proposta.aulas});
 const post=chamadas.find(x=>x.metodo==='POST');
 assert.equal(post.cabecalhos['Idempotency-Key'],'op-auto');
 assert.deepEqual(JSON.parse(post.corpo),{categoria:2,aulas:[
  {dataHoraInicio:'2026-12-08T09:00:00',categoria:2,motoristaId:m1,veiculoId:v1,unidadeId:u1},
  {dataHoraInicio:'2026-12-09T10:00:00',categoria:2,motoristaId:m2,veiculoId:v2,unidadeId:u2}]});
});

test('pedido manual e proposta sem unidade: o corpo não leva unidadeId',async()=>{
 respostas=leituras();chamadas.length=0;
 await criarServicoAluno().reservarAulasLocais({categoria:'B',operacaoId:'op-manual',aulas:[{data:'2026-12-08',hora:'09:00',instrutorId:m1,veiculoId:v1},{data:'2026-12-09',hora:'10:00',instrutorId:m1,veiculoId:v1,unidadeId:null}]});
 const corpo=JSON.parse(chamadas.find(x=>x.metodo==='POST').corpo);
 assert.ok(corpo.aulas.every(a=>!('unidadeId' in a)));
});
