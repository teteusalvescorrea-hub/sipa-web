// 06/12/2026 (4.2 do Adriano): o painel das manutenções da frota ganha os filtros de unidade, status do veículo, tipo
// (preventiva ou reativa) e situação, aplicados na API, e a contagem. fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-3-master/html/master.html'}};
globalThis.window.addEventListener??=()=>{};
globalThis.document??={addEventListener:()=>{},querySelectorAll:()=>[]};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:decodeURIComponent(String(url)),metodo:init.method||'GET'});
 const r=respostas.find(x=>x.quando(decodeURIComponent(String(url)),init.method||'GET'));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});

const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {contagemManutencoes,SITUACOES_MANUTENCAO,TIPOS_MANUTENCAO,STATUS_VEICULO}=await import('../nivel-1-operador/js/components/frotaVeiculo.js');

const UNIDADES=[{id:'g-cobi',nome:'Cobilândia'},{id:'g-centro',nome:'Centro de Vila Velha'}];
const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
const linha={veiculoId:'v1',veiculo:'Onix · ABC1D23',unidade:'Cobilândia',statusVeiculo:{valor:4,descricao:'Manutenção reativa'},tipo:'Reativa',motivo:'Embreagem quebrou.',inicio:'2026-12-01T08:00:00',previsao:'2026-12-04T23:59:00',concluidaEm:null,situacao:'Atrasada',vencida:true,programacaoId:null};

test('painel de manutenções: os filtros vão para a API (unidade pelo id do servidor)',async()=>{
 const s=criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES));
 respostas=[rota('GET','/agenda/manutencoes',[linha])];
 chamadas.length=0;
 const lista=await s.painelManutencoes({unidade:'Cobilândia',status:'4',tipo:'2',situacao:'Atrasada',incluirConcluidas:false});
 assert.equal(lista.length,1);
 const url=new URL(chamadas.find(c=>c.url.includes('/agenda/manutencoes')).url);
 assert.deepEqual(Object.fromEntries(url.searchParams),{unidadeId:'g-cobi',status:'4',tipo:'2',situacao:'Atrasada'});
});

test('painel de manutenções: sem filtro, a rota vai sem parâmetros; "Concluída" e "Mostrar concluídas" seguem juntos',async()=>{
 const s=criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES));
 respostas=[rota('GET','/agenda/manutencoes',[])];
 chamadas.length=0;
 await s.painelManutencoes({unidade:'',status:'',tipo:'',situacao:'',incluirConcluidas:false});
 assert.match(chamadas.at(-1).url,/\/agenda\/manutencoes$/);
 chamadas.length=0;
 await s.painelManutencoes({situacao:'Concluída',incluirConcluidas:true});
 assert.deepEqual(Object.fromEntries(new URL(chamadas.at(-1).url).searchParams),{incluirConcluidas:'true',situacao:'Concluída'});
});

test('painel de manutenções: opções dos filtros e contagem',()=>{
 assert.deepEqual(SITUACOES_MANUTENCAO,['Atrasada','Em andamento','Programada','Concluída'],'as mesmas do FrotaAppService.SituacoesDoPainel');
 assert.deepEqual(TIPOS_MANUTENCAO.map(([v])=>v),['1','2']);
 assert.deepEqual(STATUS_VEICULO.map(([v])=>v),['1','2','3','4']);
 assert.equal(contagemManutencoes(0),'0 manutenções');
 assert.equal(contagemManutencoes(1),'1 manutenção');
 assert.equal(contagemManutencoes(3),'3 manutenções');
});
