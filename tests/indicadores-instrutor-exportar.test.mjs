// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados"): o Início do Instrutor
// (instrutor/js/indicadoresInstrutor.js) tem um botão por indicador do contrato, com a chave certa e sem filtro (só os
// dados dele): a lista "Aulas sem presença marcada" (semPresenca) e os cartões "Aulas dadas" (aulasDadas) e "Aprovação
// na 1ª" (aprovacaoMeusAlunosPrimeira). "Minha satisfação" fica sem botão (fora do contrato). O botão não dispara o
// clique do cartão; sem serviço de exportar, nada de botão; no serviço da API, GET indicadores/instrutor/me/exportar.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,instalarFetch,rota,buscar,todos,esperar,No} from './indicadores-dom.mjs';

instalarDom();
globalThis.document.createElementNS=(_,tag)=>new No(tag);
const rede=instalarFetch();
// Os downloads (o <a download> do excelRelatorios.js) ficam guardados aqui.
const baixados=[],criar=globalThis.document.createElement;
globalThis.document.createElement=t=>{const n=criar(t);if(t==='a')n.click=()=>baixados.push(n.download);return n;};
const {montarIndicadoresInstrutor,exportadorDoInstrutor}=await import('../instrutor/js/indicadoresInstrutor.js');
const {CHAVES_EXPORTACAO}=await import('../dev/indicadoresExportarLocal.js');

const AGORA='2026-10-19T12:00:00';
const DADOS=Object.freeze({de:'2026-10-01',ate:'2026-10-19',
 semPresenca:{total:1,maisAntigoEm:'2026-10-16T09:00:00',itens:[{agendamentoId:'g1',aluno:'Maria da Silva',inicio:'2026-10-16T09:00:00',veiculo:'ABC1D23'}]},
 mes:{aulasDadas:{valor:2,anterior:1,variacao:1,formato:'numero',sentido:'maior',dica:'2 aulas dadas.'},
  aprovacaoMeusAlunosPrimeira:{valor:100,anterior:null,variacao:null,formato:'percentual',sentido:'maior',dica:'1 de 1.',dias:90},
  minhaSatisfacao:{valor:4.7,anterior:4.5,variacao:0.2,formato:'nota',sentido:'maior',dica:'Média 4,7.'}}});
const ESPERADO=[['semPresenca','Aulas sem presença marcada'],['aulasDadas','Aulas dadas (neste mês)'],['aprovacaoMeusAlunosPrimeira','Aprovação na 1ª · 90 dias']];
const DTO=c=>({chave:c,titulo:'Teste',criterio:'Linhas do teste.',escopo:'Meus dados',de:'2026-10-01',ate:'2026-10-19',colunas:[{nome:'Aluno',tipo:'texto'},{nome:'Data e hora',tipo:'dataHora'}],linhas:[['Maria da Silva','2026-10-16T09:00:00']]});

async function montar(servicoExtra={},resto={}){
 const host=document.createElement('section'),idas=[];
 const servico={indicadores:async()=>structuredClone(DADOS),...servicoExtra};
 await montarIndicadoresInstrutor(host,{agora:AGORA,estado:()=>({aulas:[]}),servico,abrirAgendaNoDia:(...a)=>idas.push(['agenda',...a]),abrirHistorico:(...a)=>idas.push(['historico',...a]),avisar:()=>{},...resto});
 return {host,idas};
}
// Clique que sobe pelos pais (o DOM dos testes não propaga), respeitando o stopPropagation.
function subir(no){const e={type:'click',target:no,parado:false,stopPropagation(){this.parado=true;},preventDefault(){}};let r;for(let n=no;n&&!e.parado;n=n.parentNode){const x=n.onclick?.(e);if(n===no)r=x;}return r;}
const botoes=host=>todos(host,'[data-ind-baixar]');
// O indicador de cada botão: o cartão ou a lista em que ele está.
const chaveDo=b=>{for(let n=b.parentNode;n;n=n.parentNode){const k=n.dataset?.indNumero??n.dataset?.indLista;if(k!=null)return k;}return null;};

test('Instrutor (exportar): um botão por indicador do contrato, com rótulo e chave certos; "Minha satisfação" sem botão',async()=>{
 const pedidos=[];const {host}=await montar({exportarIndicadorInstrutor:async c=>{pedidos.push(c);return DTO(c);}});
 const bs=botoes(host);
 assert.deepEqual(bs.map(b=>[chaveDo(b),b.getAttribute('aria-label').replace('Baixar dados: ','')]),ESPERADO);
 for(const b of bs)assert.equal(b.title,'Baixar os dados deste indicador (Excel)');
 // O 3º cartão (satisfação com valor) aparece, mas sem botão.
 assert.ok(buscar(host,'[data-ind-numero="minhaSatisfacao"]'));assert.equal(todos(buscar(host,'[data-ind-numero="minhaSatisfacao"]'),'[data-ind-baixar]').length,0);
 // As chaves batem com as do contrato no grupo instrutor (o stub do laboratório tem as mesmas).
 assert.deepEqual([...CHAVES_EXPORTACAO.instrutor].sort(),ESPERADO.map(([c])=>c).sort());
 // O nome do cartão clicável (aria-label) continua só com o que ele mostra e a ida.
 assert.match(buscar(host,'[data-ind-numero="aulasDadas"]').getAttribute('aria-label'),/^Aulas dadas\. 2\. .*Abrir as realizadas do mês no Histórico$/);
 assert.ok(!buscar(host,'[data-ind-numero="aulasDadas"]').getAttribute('aria-label').includes('Baixar'));
});

test('Instrutor (exportar): o clique baixa o .xlsx da chave, sem filtro, e não abre o cartão nem a lista',async()=>{
 const pedidos=[];const {host,idas}=await montar({exportarIndicadorInstrutor:async(...a)=>{pedidos.push(a);return DTO(a[0]);}});
 baixados.length=0;
 for(const b of botoes(host)){const p=subir(b);assert.equal(b.disabled,true);assert.equal(b.getAttribute('aria-busy'),'true');await p;assert.equal(b.disabled,false);}
 assert.deepEqual(pedidos,ESPERADO.map(([c])=>[c]));
 assert.deepEqual(baixados,ESPERADO.map(([c])=>c+'-meus-dados-2026-10-01-a-2026-10-19.xlsx'));
 assert.deepEqual(idas,[]);
 // O cartão continua abrindo o Histórico quando o clique é nele.
 subir(buscar(host,'[data-ind-numero="aulasDadas"]'));assert.equal(idas.length,1);assert.equal(idas[0][0],'historico');
});

test('Instrutor (exportar): sem serviço de exportar, nenhum botão; no serviço da API, GET instrutor/me/exportar?chave=',async()=>{
 assert.equal(botoes((await montar()).host).length,0);
 assert.equal(exportadorDoInstrutor({demonstracao:true}),null);assert.equal(exportadorDoInstrutor(null),null);
 // Serviço da API (demonstracao: false, como o criarServicoInstrutor): o método vem de services/instrutorIntegrado.js.
 const {host}=await montar({demonstracao:false});assert.equal(botoes(host).length,3);
 rede.respostas=[rota('/api/indicadores/instrutor/me/exportar',DTO('aulasDadas'))];baixados.length=0;
 await subir(buscar(buscar(host,'[data-ind-numero="aulasDadas"]'),'[data-ind-baixar]'));
 const ida=rede.chamadas.filter(c=>c.url.includes('/exportar')).at(-1);
 assert.equal(ida.metodo,'GET');assert.match(ida.url,/\/api\/indicadores\/instrutor\/me\/exportar\?chave=aulasDadas$/);
 assert.deepEqual(baixados,['aulasDadas-meus-dados-2026-10-01-a-2026-10-19.xlsx']);
});

test('Instrutor (exportar): erro vira aviso no bloco, sem quebrar o painel',async()=>{
 const {host}=await montar({demonstracao:false});rede.respostas=[];
 const b=buscar(buscar(host,'[data-ind-lista="semPresenca"]'),'[data-ind-baixar]');await subir(b);await esperar();
 const aviso=buscar(host,'[data-ind-aviso-baixar]');assert.ok(aviso);assert.equal(aviso.getAttribute('role'),'alert');
 assert.equal(aviso.textContent,'A exportação ainda não está disponível neste servidor.');
 assert.equal(b.disabled,false);assert.ok(buscar(host,'[data-ind-lista="semPresenca"]'));assert.equal(todos(host,'.ind-num').length,3);
 clearTimeout(aviso.temporizador);
});
