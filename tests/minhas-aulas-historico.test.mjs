// 14/12/2026 (revisão da seção 8): "Ver aulas anteriores" no serviço com a API, pelo comportamento. Cada clique pede só
// a janela nova (as antigas ficam guardadas), em janelas de até 92 dias que encostam umas nas outras, e para quando não
// há mais histórico (antes da primeira contratação ou, sem a data dela, na janela anterior vazia). fetch simulado: nada
// sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window={location:{hostname:'localhost',href:'http://localhost/aluno/html/minhas-aulas.html'}};
const guardado=new Map();
globalThis.sessionStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
let chamadas=[],contratacoes=[],porJanela=()=>[];
globalThis.fetch=async url=>{
 const u=decodeURIComponent(String(url));chamadas.push(u);
 const json=c=>new Response(JSON.stringify(c),{status:200});
 if(/\/alunos\/me$/.test(u))return json({id:'aluno-1',nome:'Aluno Teste',matriculas:[]});
 if(/\/contratacoes$/.test(u))return json(contratacoes);
 if(/\/agendamentos\?/.test(u)){const de=/[?&]de=([^&]+)/.exec(u)[1],ate=/[?&]ate=([^&]+)/.exec(u)[1];return json(porJanela(de,ate));}
 return new Response('',{status:404});
};
const {criarServicoAluno,janelas}=await import('../aluno/js/services/alunoIntegrado.js');
const {hojeBrasil,somarDias}=await import('../shared/js/calendario.js');
const pedidas=()=>chamadas.filter(u=>/\/agendamentos\?/.test(u)).map(u=>[/[?&]de=([^&]+)/.exec(u)[1],/[?&]ate=([^&]+)/.exec(u)[1]]);
const par=j=>[j.de,j.ate];

test('com a data da primeira contratação: pede só a janela nova a cada clique e para antes da contratação',async()=>{
 const hoje=hojeBrasil();
 contratacoes=[{id:'c1',criadoEm:somarDias(hoje,-200)+'T10:00:00',status:2,categorias:[]}];porJanela=()=>[];chamadas=[];
 const s=criarServicoAluno();
 let d=await s.carregar();
 assert.deepEqual(pedidas(),janelas(hoje).map(par),'as duas janelas de sempre');
 assert.deepEqual([d.historicoDesde,d.historicoEstendido,d.historicoCompleto],[somarDias(hoje,-91),false,false]);
 chamadas=[];
 d=await s.carregarAulasAnteriores();
 assert.deepEqual(pedidas(),janelas(hoje,1).map(par),'as de sempre e a primeira anterior');
 assert.deepEqual([d.historicoDesde,d.historicoEstendido,d.historicoCompleto],[somarDias(hoje,-183),true,false]);
 chamadas=[];
 d=await s.carregarAulasAnteriores();
 assert.deepEqual(pedidas(),[...janelas(hoje).map(par),par(janelas(hoje,2)[3])],'a anterior já lida não é pedida de novo');
 assert.deepEqual([d.historicoDesde,d.historicoCompleto],[somarDias(hoje,-200),true],'mostra desde a contratação');
 for(const [de,ate] of pedidas())assert.ok((Date.parse(ate)-Date.parse(de))/864e5<=92,de+' a '+ate);
 // Histórico completo: o clique não lê nada.
 chamadas=[];
 assert.equal(await s.carregarAulasAnteriores(),d);
 assert.deepEqual(chamadas,[]);
});

test('sem a data da contratação: para na primeira janela anterior vazia',async()=>{
 const hoje=hojeBrasil(),antiga=janelas(hoje,1)[2];
 contratacoes=[];chamadas=[];
 porJanela=(de)=>de===somarDias(hoje,-91)?[{id:'a1',dataHoraInicio:somarDias(hoje,-10)+'T08:00:00',dataHoraFim:somarDias(hoje,-10)+'T08:50:00',status:{valor:5},categoria:{valor:2}}]:[];
 const s=criarServicoAluno();
 let d=await s.carregar();
 assert.equal(d.historicoCompleto,false,'a janela de sempre não encerra');
 d=await s.carregarAulasAnteriores();
 assert.ok(pedidas().some(([de,ate])=>de===antiga.de&&ate===antiga.ate));
 assert.deepEqual([d.historicoDesde,d.historicoEstendido,d.historicoCompleto],[somarDias(hoje,-183),true,true]);
});

test('aula lida antes da data da contratação: a data não vale e o fim é a janela vazia',async()=>{
 const hoje=hojeBrasil();
 contratacoes=[{id:'c1',criadoEm:somarDias(hoje,-30)+'T10:00:00',status:2,categorias:[]}];chamadas=[];
 porJanela=(de)=>de===somarDias(hoje,-91)?[{id:'a1',dataHoraInicio:somarDias(hoje,-60)+'T08:00:00',dataHoraFim:somarDias(hoje,-60)+'T08:50:00',status:{valor:5},categoria:{valor:2}}]:[];
 const d=await criarServicoAluno().carregar();
 assert.deepEqual([d.historicoDesde,d.historicoCompleto],[somarDias(hoje,-91),false],'ainda pode haver aulas antes');
});
