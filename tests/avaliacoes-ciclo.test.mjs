// Rodada da agIA (área H): avaliações por ciclo. O texto do aluno (D1), o serviço da equipe (ciclo e periodicidade), a
// faixa do ciclo e a troca da periodicidade pelo Master, os detalhes do instrutor na equipe (#26 a) e o quadro do próprio
// instrutor por ciclo fechado, um por autoescola (#25 b), num DOM mínimo. fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',origin:'http://localhost',href:'http://localhost/nivel-3-master/html/master.html'}};
globalThis.window.addEventListener??=()=>{};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};

// DOM mínimo: criar, anexar, remover, trocar filhos, atributos, classes, dataset, foco, diálogo e um querySelector de
// atributo ([data-x], [aria-pressed=true]).
const camel=s=>s.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto='';this.className='';this.value='';this.hidden=false;this.style={};this.parentNode=null;this.open=false;}
 get classList(){const n=this,lista=()=>n.className.split(/\s+/).filter(Boolean);return {add:(...c)=>{n.className=[...new Set([...lista(),...c])].join(' ');},contains:c=>lista().includes(c),remove:(...c)=>{n.className=lista().filter(x=>!c.includes(x)).join(' ');},toggle:(c,ligar)=>{const tem=lista().includes(c);if(ligar??!tem){if(!tem)n.className=[...lista(),c].join(' ');}else n.className=lista().filter(x=>x!==c).join(' ');}};}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 append(...n){for(const c of n){c.parentNode?.children&&c.parentNode!==this&&c.remove?.();c.parentNode=this;this.children.push(c);}}
 prepend(...n){for(const c of n.reverse()){c.parentNode=this;this.children.unshift(c);}}
 replaceChildren(...n){this.children=[];this._texto='';this.append(...n);}
 remove(){const p=this.parentNode;if(p)p.children=p.children.filter(c=>c!==this);this.parentNode=null;}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f,o){(this.ouvintes[t]??=[]).push({f,once:!!o?.once});}
 disparar(t,e={}){const l=this.ouvintes[t]||[];this.ouvintes[t]=l.filter(x=>!x.once);for(const x of l)x.f(e);}
 clicar(){if(this.onclick)this.onclick({preventDefault(){}});this.disparar('click',{preventDefault(){}});}
 focus(){globalThis.document.activeElement=this;}
 showModal(){this.open=true;}
 close(){if(!this.open)return;this.open=false;this.disparar('close');}
 casa(seletor){const m=/^\[([\w-]+)(?:=([^\]]+))?\]$/.exec(seletor);if(!m)return false;const [,nome,valor]=m;
  if(nome.startsWith('data-')){const v=this.dataset[camel(nome.slice(5))];return v!==undefined&&(valor===undefined||v===valor);}
  const v=this.atributos[nome];return v!==undefined&&(valor===undefined||v===valor);}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 querySelector(s){return this.todos(n=>n.casa(s))[0]??null;}
 querySelectorAll(s){return this.todos(n=>n.casa(s));}
 classe(c){return this.todos(n=>n.classList.contains(c));}
 tag(t){return this.todos(n=>n.tagName===t.toUpperCase());}
 texto(t){return this.todos(n=>n.textContent===t);}
}
const head=new No('head'),body=new No('body');
globalThis.document={createElement:t=>new No(t),createTextNode:t=>{const n=new No('#text');n._texto=String(t);return n;},
 querySelector:s=>head.querySelector(s)??body.querySelector(s),querySelectorAll:s=>[...head.querySelectorAll(s),...body.querySelectorAll(s)],head,body,activeElement:null,addEventListener:()=>{}};

const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 const u=decodeURIComponent(String(url)),metodo=init.method||'GET';
 chamadas.push({url:u,metodo,corpo:init.body?JSON.parse(init.body):undefined});
 const r=respostas.find(x=>x.metodo===metodo&&u.includes(x.trecho));
 if(!r)return new Response('',{status:404});
 return new Response(JSON.stringify(r.corpo),{status:r.status??200});
};
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const esperar=()=>new Promise(r=>setTimeout(r,0));
// Espera a tela chegar ao estado (a resposta simulada do fetch leva alguns giros do laço de eventos).
const ate=async(cond,vezes=50)=>{for(let i=0;i<vezes&&!cond();i++)await esperar();};

const {MARCA}=await import('../shared/js/marca.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const F8=await import('../nivel-1-operador/js/components/fase8Equipe.js');
const EQ=await import('../shared/components/avaliacoesInstrutorEquipe.js');
const IN=await import('../instrutor/js/avaliacoesInstrutor.js');
const {criarServicoInstrutor}=await import('../instrutor/js/services/instrutorIntegrado.js');

// GET equipe/avaliacoes/ciclo: ciclo quinzenal aberto de 16/11 a 30/11, o último apurado de 01/11 a 15/11.
const CICLO={periodicidade:{descricao:'Quinzenal',valor:2},inicio:'2026-11-16',fim:'2026-11-30',proximaAtualizacao:'2026-12-01',
 proximaPeriodicidade:{descricao:'Quinzenal',valor:2},proximoInicio:'2026-12-01',proximoFim:'2026-12-15',ultimoInicio:'2026-11-01',ultimoFim:'2026-11-15',
 atualizadoEm:'2026-11-16',podeAlterar:false};
// O quadro de um instrutor numa autoescola (até o último ciclo apurado).
const quadro=(autoescola,media,total,extra={})=>({media,total,aulasRealizadas:10,porEstrelas:[0,0,0,1,total-1],mediaAula:4.5,mediaVeiculo:4,tags:[{tag:'Paciente',total:2}],
 comentarios:[{em:'2026-10-16T03:00:00Z',nota:5,comentario:'Muito bom.'}],atualizadoEm:'2026-11-01',proximaAtualizacao:'2026-11-16',periodicidade:{descricao:'Quinzenal',valor:2},
 cicloInicio:'2026-10-16',cicloFim:'2026-10-31',ciclos:[],autoescolaId:'ae-'+autoescola,autoescola,...extra});

test('aluno (D1): a avaliação é anônima e a nota do instrutor só muda no fim do ciclo, na voz da agIA',()=>{
 const t=ler('aluno/js/components/avaliacaoAula.js');
 assert.equal(MARCA,'agIA');
 assert.match(t,/import \{MARCA\} from '\.\.\/\.\.\/\.\.\/shared\/js\/marca\.js'/);
 assert.match(t,/el\('strong','Sua avaliação é anônima\.'\)/);
 assert.match(t,/' O instrutor nunca vê o seu nome nem o dia da aula\. A '\+MARCA\+' junta as notas de vários alunos e só atualiza a nota do instrutor no fim de cada ciclo\. Você pode avaliar cada aula realizada uma vez, em até 30 dias\.'/);
 assert.doesNotMatch(t,/15 dias|gestão da autoescola/);
 // Nenhum texto novo com a grafia antiga nem com a equipe falando ao aluno ou ao instrutor.
 for(const p of ['aluno/js/components/avaliacaoAula.js','instrutor/js/avaliacoesInstrutor.js','nivel-1-operador/js/components/fase8Equipe.js','shared/components/avaliacoesInstrutorEquipe.js'])
  assert.doesNotMatch(ler(p),/AgIA|A\.T\./,p);
 assert.doesNotMatch(ler('instrutor/js/avaliacoesInstrutor.js'),/Gerência|Recepção|Master/);
});

test('serviço da equipe: lê o ciclo e troca a periodicidade com a justificativa (sem espaços)',async()=>{
 const master={id:'eq3',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('master')};
 const s=criarServicoAdministrativoIntegrado(master,mapaUnidades([{id:'g-cobi',nome:'Cobilândia'}]));
 respostas=[{metodo:'GET',trecho:'/api/equipe/avaliacoes/ciclo',corpo:CICLO},{metodo:'PUT',trecho:'/api/equipe/avaliacoes/periodicidade',corpo:{...CICLO,proximaPeriodicidade:{descricao:'Semanal',valor:1}}}];
 chamadas.length=0;
 assert.deepEqual(await s.cicloAvaliacoes(),CICLO);
 assert.deepEqual(chamadas.at(-1),{url:'http://localhost:5080/api/equipe/avaliacoes/ciclo',metodo:'GET',corpo:undefined});
 const r=await s.alterarPeriodicidadeAvaliacoes('1','  Mais retorno para os instrutores.  ');
 assert.equal(r.proximaPeriodicidade.valor,1);
 assert.deepEqual(chamadas.at(-1),{url:'http://localhost:5080/api/equipe/avaliacoes/periodicidade',metodo:'PUT',corpo:{periodicidade:1,justificativa:'Mais retorno para os instrutores.'}});
 // A recusa da API chega com a mensagem dela (ProblemDetails com listErrors).
 respostas=[{metodo:'PUT',trecho:'/api/equipe/avaliacoes/periodicidade',status:422,corpo:{title:'Regra de negócio',listErrors:[{mensagem:'A periodicidade das avaliações já é quinzenal.'}]}}];
 await assert.rejects(()=>s.alterarPeriodicidadeAvaliacoes(2,'Voltar ao padrão.'),/^Error: A periodicidade das avaliações já é quinzenal\.$/);
});

test('faixa do ciclo: o atual, a última atualização, a troca pendente e o aviso na voz da agIA',()=>{
 assert.equal(F8.textoDoCicloAtual(CICLO),'16/11 a 30/11 · próxima atualização em 01/12');
 assert.equal(F8.textoDaUltimaAtualizacao(CICLO),'Notas atualizadas em 16/11 (ciclo de 01/11 a 15/11)');
 assert.equal(F8.textoDaUltimaAtualizacao({...CICLO,atualizadoEm:null,ultimoInicio:null,ultimoFim:null}),'Nenhum ciclo apurado ainda');
 assert.equal(F8.textoDaTroca(CICLO),'');
 const semanal={...CICLO,proximaPeriodicidade:{descricao:'Semanal',valor:1},proximoInicio:'2026-12-01',proximoFim:'2026-12-06'};
 assert.equal(F8.textoDaTroca(semanal),'Ciclo semanal a partir de 01/12');
 assert.equal(F8.textoPeriodicidadeAlterada(semanal),'A agIA vai usar o ciclo semanal a partir de 01/12. O ciclo atual (16/11 a 30/11) não muda.');
 // O próximo ciclo sempre diz se é semanal ou quinzenal (requisitos da agIA, 9).
 assert.equal(F8.textoDoProximoCiclo(CICLO),'Próximo ciclo: quinzenal, de 01/12 a 15/12');
 assert.equal(F8.textoDoProximoCiclo(semanal),'Próximo ciclo: semanal, de 01/12 a 06/12');
 assert.equal(F8.textoDoProximoCiclo({...CICLO,proximaPeriodicidade:null}),'Próximo ciclo: quinzenal, de 01/12 a 15/12');
 assert.equal(F8.textoDoProximoCiclo({...CICLO,proximoInicio:null}),'');
});

test('faixa do ciclo na tela: a Gerência só lê; o Master troca a periodicidade com justificativa',async()=>{
 // Sem a função no serviço (modo local), a faixa fica escondida.
 assert.equal(F8.faixaCicloAvaliacoes({}).hidden,true);
 const gerencia=F8.faixaCicloAvaliacoes({cicloAvaliacoes:async()=>CICLO,alterarPeriodicidadeAvaliacoes:async()=>assert.fail('não devia trocar')});
 await esperar();
 assert.match(gerencia.textContent,/Ciclo quinzenal: 16\/11 a 30\/11 · próxima atualização em 01\/12/);
 assert.match(gerencia.textContent,/Notas atualizadas em 16\/11 \(ciclo de 01\/11 a 15\/11\)/);
 assert.equal(gerencia.classe('av-eq-ciclo-proximo')[0]?.textContent,'Próximo ciclo: quinzenal, de 01/12 a 15/12');
 assert.equal(gerencia.classe('av-eq-ciclo-troca').length,0,'sem troca pendente, sem destaque');
 assert.equal(gerencia.querySelector('[data-op-alterar-periodicidade]'),null);
 // Sem acesso ao ciclo (403), a faixa some; outro erro aparece nela.
 const semAcesso=F8.faixaCicloAvaliacoes({cicloAvaliacoes:async()=>{const e=new Error('Seu perfil não tem acesso a esta ação.');e.status=403;throw e;}});
 const foraDoAr=F8.faixaCicloAvaliacoes({cicloAvaliacoes:async()=>{throw new Error('Não foi possível falar com o servidor. Tente de novo.');}});
 await esperar();
 assert.equal(semAcesso.hidden,true);assert.equal(foraDoAr.hidden,false);
 assert.equal(foraDoAr.textContent,'Não foi possível falar com o servidor. Tente de novo.');

 const pedidos=[];
 const servico={cicloAvaliacoes:async()=>({...CICLO,podeAlterar:true}),
  alterarPeriodicidadeAvaliacoes:async(p,j)=>{pedidos.push([p,j]);if(pedidos.length===1)throw new Error('A periodicidade das avaliações já é quinzenal.');
   return {...CICLO,podeAlterar:true,proximaPeriodicidade:{descricao:'Semanal',valor:1},proximoInicio:'2026-12-01',proximoFim:'2026-12-06'};}};
 const faixa=F8.faixaCicloAvaliacoes(servico);await esperar();
 faixa.querySelector('[data-op-alterar-periodicidade]').clicar();
 const d=body.querySelector('[data-op-periodicidade-avaliacoes]');
 assert.ok(d?.open,'o diálogo abre');
 const [escolha]=d.tag('select'),[justificativa]=d.tag('textarea'),[f]=d.tag('form'),erro=d.classe('op-acompanhamento-erro')[0];
 assert.equal(escolha.value,'2');assert.equal(justificativa.maxLength,2000);
 assert.match(d.textContent,/Vale a partir do próximo ciclo \(01\/12\)\. O ciclo atual \(16\/11 a 30\/11\) não muda\./);
 // Justificativa curta: nem chama a API.
 justificativa.value='  ok ';await f.onsubmit({preventDefault(){}});
 assert.match(erro.textContent,/mínimo de 5 caracteres/);assert.equal(pedidos.length,0);
 // A recusa da API aparece no diálogo, que continua aberto.
 justificativa.value='Pedido da diretoria.';await f.onsubmit({preventDefault(){}});
 assert.equal(erro.textContent,'A periodicidade das avaliações já é quinzenal.');assert.ok(d.open);
 escolha.value='1';await f.onsubmit({preventDefault(){}});
 assert.deepEqual(pedidos.at(-1),['1','Pedido da diretoria.']);
 assert.equal(d.open,false);assert.equal(body.querySelector('[data-op-periodicidade-avaliacoes]'),null,'o diálogo sai do DOM ao fechar');
 assert.equal(faixa.classe('av-eq-ciclo-troca')[0]?.textContent,'Próximo ciclo: semanal, de 01/12 a 06/12','a troca pendente em destaque');
 assert.match(faixa.textContent,/A agIA vai usar o ciclo semanal a partir de 01\/12\. O ciclo atual \(16\/11 a 30\/11\) não muda\./);
});

test('relatório da equipe: a faixa do ciclo em cima e o corte do último ciclo apurado',async()=>{
 const servico={cicloAvaliacoes:async()=>CICLO,avaliacoesResumo:async()=>({total:0,atualizadoEm:null,proximaAtualizacao:'2026-11-16',instrutores:[],veiculos:[]})};
 const card=F8.cartaoAvaliacoes(servico);await ate(()=>/primeira atualização/.test(card.textContent));
 assert.ok(card.querySelector('[data-op-ciclo-avaliacoes]'));
 assert.match(card.textContent,/Nenhum ciclo apurado ainda · primeira atualização em 16\/11\/2026\./);
 const comCorte=F8.cartaoAvaliacoes({...servico,avaliacoesResumo:async()=>({total:0,atualizadoEm:'2026-11-16',proximaAtualizacao:'2026-12-01',instrutores:[],veiculos:[]})});
 await ate(()=>/Nenhuma avaliação apurada/.test(comCorte.textContent));
 assert.match(comCorte.textContent,/Nenhuma avaliação apurada no período\./);
 assert.match(comCorte.querySelector('[data-op-avaliacoes-apuradas]').textContent,/^Apuradas até 15\/11\/2026 · próxima atualização em 01\/12\/2026$/);
});

test('detalhes do instrutor na equipe (#26 a): a nota do último ciclo apurado e a nota por ciclo',async()=>{
 assert.equal(EQ.textoDoCiclo({atualizadoEm:'2026-11-16',cicloInicio:'2026-11-01',cicloFim:'2026-11-15',proximaAtualizacao:'2026-12-01'}),
  'Atualizada em 16/11 (ciclo de 01/11 a 15/11) · próxima atualização em 01/12');
 assert.equal(EQ.textoDoCiclo({proximaAtualizacao:'2026-11-16'}),'Nenhum ciclo apurado ainda · primeira atualização em 16/11');
 assert.equal(EQ.textoDoCiclo(null),'Nenhum ciclo apurado ainda');
 assert.match(EQ.notaNaLista({media:4.8,total:23,atualizadoEm:'2026-11-16'}).title,/^4,8 de 5 estrelas · 23 avaliações · apurada em 16\/11$/);
 assert.equal(EQ.notaNaLista({media:4.8,total:23}).title,'4,8 de 5 estrelas · 23 avaliações');

 const ciclos=Array.from({length:8},(_,i)=>({inicio:'2026-'+String(11-Math.floor(i/2)).padStart(2,'0')+(i%2?'-01':'-16'),fim:'2026-'+String(11-Math.floor(i/2)).padStart(2,'0')+(i%2?'-15':'-30'),
  periodicidade:{descricao:'Quinzenal',valor:2},total:i,media:i?4.5:null,totalAcumulado:10-i,mediaAcumulada:4.6}));
 const s=EQ.secaoAvaliacoes({avaliacoesInstrutor:async()=>quadro(null,4.6,10,{atualizadoEm:'2026-11-16',cicloInicio:'2026-11-01',cicloFim:'2026-11-15',proximaAtualizacao:'2026-12-01',ciclos,autoescolaId:null})},'i1');
 await esperar();
 assert.equal(s.querySelector('[data-avaliacoes-ciclo]').textContent,'Atualizada em 16/11 (ciclo de 01/11 a 15/11) · próxima atualização em 01/12');
 const tabela=s.querySelector('[data-avaliacoes-ciclos]');
 assert.equal(tabela.tagName,'DETAILS');assert.equal(tabela.open,false,'fechada');
 const linhas=tabela.tag('tbody')[0].children;
 assert.equal(linhas.length,6,'só os 6 mais recentes');
 assert.deepEqual(linhas[0].children.map(c=>c.textContent),['16/11 a 30/11','0','—','4,6 ★']);
 assert.deepEqual(linhas[1].children.map(c=>c.textContent),['01/11 a 15/11','1','4,5 ★','4,6 ★']);
 // Sem ciclo apurado: sem nota e sem o texto de "não recebeu avaliações".
 const vazio=EQ.secaoAvaliacoes({avaliacoesInstrutor:async()=>({total:0,aulasRealizadas:3,porEstrelas:[0,0,0,0,0],tags:[],comentarios:[],proximaAtualizacao:'2026-11-16',ciclos:[]})},'i2');
 await esperar();
 assert.match(vazio.textContent,/Nenhum ciclo apurado ainda · primeira atualização em 16\/11/);
 assert.doesNotMatch(vazio.textContent,/não recebeu|não tem avaliações/);
 assert.equal(vazio.querySelector('[data-avaliacoes-ciclos]'),null);
});

test('instrutor (#25 b): textos do ciclo na voz da agIA',()=>{
 assert.equal(IN.textoDaAtualizacao(null),'A agIA ainda não apurou nenhum ciclo.');
 assert.equal(IN.textoDaAtualizacao({proximaAtualizacao:'2026-11-16'}),'A agIA ainda não apurou nenhum ciclo. A primeira apuração sai em 16/11.');
 assert.equal(IN.textoDaAtualizacao({atualizadoEm:'2026-11-16',cicloInicio:'2026-11-01',cicloFim:'2026-11-15',proximaAtualizacao:'2026-12-01'}),
  'Nota apurada pela agIA em 16/11 (ciclo de 01/11 a 15/11). Próxima atualização em 01/12.');
 // Com a periodicidade do ciclo aberto: semanal ou quinzenal.
 assert.equal(IN.textoDaAtualizacao({atualizadoEm:'2026-11-16',cicloInicio:'2026-11-01',cicloFim:'2026-11-15',proximaAtualizacao:'2026-11-23',periodicidade:{descricao:'Semanal',valor:1}}),
  'Nota apurada pela agIA em 16/11 (ciclo de 01/11 a 15/11). Próxima atualização em 23/11 (ciclo semanal).');
 assert.equal(IN.textoDaAtualizacao({proximaAtualizacao:'2026-11-16',periodicidade:{descricao:'Quinzenal',valor:2}}),
  'A agIA ainda não apurou nenhum ciclo. A primeira apuração sai em 16/11 (ciclo quinzenal).');
 assert.equal(IN.textoDaMedia({media:4.75,total:3}),'4,8 de 5 · 3 avaliações');
 assert.equal(IN.textoDaMedia({total:0}),'Sem avaliações ainda');
 assert.equal(IN.TEXTO_ANONIMO,'As avaliações são anônimas: o nome do aluno e o dia da aula não aparecem.');
 const a=quadro('Autoescola A',4.6,5),b=quadro('Autoescola B',4.2,3);
 assert.deepEqual(IN.quadrosDaResposta({...a,quadros:[a,b]}),[a,b]);
 assert.deepEqual(IN.quadrosDaResposta(a),[a]);
 assert.deepEqual(IN.quadrosDaResposta(null),[]);
});

test('instrutor (#25 b): um quadro por autoescola, o comentário com o começo do ciclo; no modo local, nada',async()=>{
 assert.equal(IN.cartaoAvaliacoes({demonstracao:true}).hidden,true);
 const a=quadro('Autoescola A',4.6,5),b=quadro('Autoescola B',4.2,3,{comentarios:[]});
 const card=IN.cartaoAvaliacoes({demonstracao:false,minhasAvaliacoes:async()=>({...a,quadros:[a,b]})});
 await esperar();
 assert.ok(document.querySelector('[data-css-avaliacoes-instrutor]'),'carrega o CSS do cartão');
 const botoes=card.querySelector('[role=group]').children;
 assert.deepEqual(botoes.map(x=>x.textContent),['Autoescola A','Autoescola B']);
 assert.deepEqual(botoes.map(x=>x.getAttribute('aria-pressed')),['true','false']);
 assert.equal(card.querySelector('[data-avaliacoes-ciclo]').textContent,'Nota apurada pela agIA em 01/11 (ciclo de 16/10 a 31/10). Próxima atualização em 16/11 (ciclo quinzenal).');
 assert.match(card.textContent,/4,6/);
 assert.ok(card.texto('Ciclo de 16/10').length,'o comentário vai com o começo do ciclo');
 assert.ok(card.texto('“Muito bom.”').length);
 botoes[1].clicar();
 const agora=card.querySelector('[role=group]').children;
 assert.deepEqual(agora.map(x=>x.getAttribute('aria-pressed')),['false','true']);
 assert.equal(document.activeElement,agora[1],'o foco fica no botão escolhido');
 assert.match(card.textContent,/4,2/);assert.doesNotMatch(card.textContent,/Muito bom/);
 // Uma autoescola só: sem a escolha.
 const um=IN.cartaoAvaliacoes({demonstracao:false,minhasAvaliacoes:async()=>({...a,quadros:[a]})});await esperar();
 assert.equal(um.querySelector('[role=group]'),null);
 // Sem avaliação apurada: a situação do ciclo e o aviso de anonimato.
 const nada=IN.cartaoAvaliacoes({demonstracao:false,minhasAvaliacoes:async()=>({total:0,aulasRealizadas:0,porEstrelas:[0,0,0,0,0],tags:[],comentarios:[],proximaAtualizacao:'2026-11-16',quadros:[]})});
 await esperar();
 assert.match(nada.textContent,/A agIA ainda não apurou nenhum ciclo\. A primeira apuração sai em 16\/11\./);
 assert.match(nada.textContent,/Você ainda não tem avaliações apuradas\./);
 assert.ok(nada.classList.contains('in-aval-sem-barras'));
});

// O quadro lê pelo serviço do painel (minhasAvaliacoes do instrutorIntegrado), nunca a rota direto.
test('instrutor (#25 b): o serviço integrado lê GET motoristas/me/avaliacoes; sem minhasAvaliacoes, o cartão some; erro vira aviso',async()=>{
 const servico=criarServicoInstrutor();
 respostas=[{metodo:'GET',trecho:'/api/motoristas/me/avaliacoes',corpo:quadro('Autoescola A',4.6,5)}];chamadas.length=0;
 const card=IN.cartaoAvaliacoes(servico);
 await ate(()=>/Nota apurada/.test(card.textContent));
 assert.deepEqual(chamadas.map(c=>c.metodo+' '+c.url),['GET http://localhost:5080/api/motoristas/me/avaliacoes']);
 assert.match(card.textContent,/Nota apurada pela agIA em 01\/11/);
 // "Meu perfil" logo depois do Início: a mesma resposta (vale 1 minuto), sem chamar a API de novo.
 const perfil=IN.cartaoAvaliacoes(servico);
 await ate(()=>/Nota apurada/.test(perfil.textContent));
 assert.equal(chamadas.length,1);
 // A recusa da API chega com o status e a mensagem dela; no cartão, o aviso.
 respostas=[{metodo:'GET',trecho:'/api/motoristas/me/avaliacoes',status:403,corpo:null}];
 await assert.rejects(()=>criarServicoInstrutor().minhasAvaliacoes(),e=>e.status===403&&e.message==='Seu perfil não tem acesso a esta ação.');
 const falha=IN.cartaoAvaliacoes(criarServicoInstrutor());
 await ate(()=>/Não foi possível/.test(falha.textContent));
 assert.match(falha.textContent,/Não foi possível carregar as avaliações agora\./);
 // Sem minhasAvaliacoes (demonstração ou serviço sem a função), o cartão some e nada sai para a API.
 chamadas.length=0;
 assert.equal(IN.cartaoAvaliacoes({demonstracao:false}).hidden,true);
 assert.equal(chamadas.length,0);
});

// O quadro volta também em "Meu perfil", onde o Matheus o montava (commit 201cfd2): o mesmo cartão, depois do veículo e
// antes da senha, só com o serviço que tem as avaliações. Na grade do perfil, ele ocupa a linha toda; até 760 px, uma
// coluna só (responsivo como no Início).
test('instrutor (#25 b): "Meu perfil" monta o mesmo cartão depois do veículo e antes da senha, na linha toda da grade',()=>{
 const painel=ler('instrutor/js/painel.js').replace(/\/\*[\s\S]*?\*\//g,'');
 const perfil=painel.slice(painel.indexOf('function perfil(){'),painel.indexOf('function render('));
 assert.match(perfil,/grade\.append\(pessoa,v\);if\(servico\.minhasAvaliacoes\)grade\.append\(cartaoAvaliacoes\(servico\)\);if\(servico\.demonstracao===false\)grade\.append\(cartaoSenha\(/);
 assert.equal(perfil.match(/cartaoAvaliacoes\(/g).length,1,'um cartão só, o de avaliacoesInstrutor.js');
 const css=ler('instrutor/css/avaliacoes-instrutor.css');
 assert.match(css,/:is\(\.in-charts,\.in-profile-layout\)>\.in-aval\{grid-column:1\/-1;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
 assert.match(css,/@media\(max-width:760px\)\{:is\(\.in-charts,\.in-profile-layout\)>\.in-aval\{grid-template-columns:minmax\(0,1fr\)\}/);
});
