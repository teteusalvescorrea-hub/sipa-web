// 04/12/2026 (ponta solta da tarefa 16): o "Enviar mensagem" (lista e ficha do aluno) e o "Conversar" abrem o chat novo
// já na conversa da pessoa, na Recepção, na Gerência e no Master. Antes a Gerência abria o painel antigo de mensagens.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {conversaDaPessoa,atenderEnviarMensagem}=await import('../shared/js/chatFontes.js');

// O chat de mentira: abrirChave como o de chatWhats.js (abre o item da lista; sem ele, a reserva; sem as duas, false).
function chatFalso(chaves){const lista=chaves.map(chave=>({chave}));const chat={tentativas:[],aberto:null,
 async abrirChave(chave,reserva){chat.tentativas.push(chave);const item=lista.find(i=>i.chave===chave)||reserva;if(!item)return false;chat.aberto=item;return true;}};return chat;}
function painelFalso(){const raiz=new EventTarget(),fechados=[];const ficha={close(){fechados.push('ficha');}};raiz.querySelectorAll=s=>s==='dialog[open]'?[ficha]:[];return {raiz,fechados};}

test('chaves da conversa: Gerência e Master no aluno direto, Recepção na conversa do aluno, equipe e instrutor pelo usuário',()=>{
 const g=conversaDaPessoa({alunoId:'A1',nome:'Isabela'},{gerencia:true});
 assert.deepEqual(g.chaves,['d:A1','a:A1']);
 assert.deepEqual({tipo:g.reserva.tipo,id:g.reserva.id,nome:g.reserva.nome,categoria:g.reserva.categoria},{tipo:'aluno-direto',id:'A1',nome:'Isabela',categoria:'Alunos'});
 const r=conversaDaPessoa({alunoId:'A1',nome:'Isabela'});
 assert.deepEqual(r.chaves,['a:A1','d:A1']);
 assert.equal(r.reserva.tipo,'aluno');assert.equal(r.reserva.id,null);assert.equal(r.reserva.alunoId,'A1');
 const p=conversaDaPessoa({usuarioId:'U9',nome:'Patrícia',categoria:'Instrutor'},{gerencia:true});
 assert.deepEqual(p.chaves,['u:U9']);
 assert.deepEqual({tipo:p.reserva.tipo,id:p.reserva.id,categoria:p.reserva.categoria},{tipo:'pessoa',id:'U9',categoria:'Instrutores'});
 assert.equal(conversaDaPessoa({usuarioId:'U2',nome:'Eduardo',categoria:'Gerência'}).reserva.categoria,'Gerência');
 assert.equal(conversaDaPessoa({}),null);assert.equal(conversaDaPessoa(null),null);
});

test('Gerência: "Enviar mensagem" fecha a ficha, vai para Mensagens e abre a conversa direta do aluno',async()=>{
 const {raiz,fechados}=painelFalso(),chat=chatFalso(['d:A1','a:A1','u:U9']);let secoes=0;
 const atender=atenderEnviarMensagem(raiz,{gerencia:true,abrirChat:async()=>{secoes++;return chat;}});
 assert.equal(await atender({detail:{alunoId:'A1',nome:'Isabela'}}),true);
 assert.equal(chat.aberto.chave,'d:A1');assert.deepEqual(fechados,['ficha']);assert.equal(secoes,1);
});

test('Gerência sem a conversa na lista abre a reserva (a 1ª mensagem cria); conta tratada como Recepção cai na do aluno',async()=>{
 const vazio=chatFalso([]),{raiz}=painelFalso();
 assert.equal(await atenderEnviarMensagem(raiz,{gerencia:true,abrirChat:()=>vazio})({detail:{alunoId:'A2',nome:'João Pedro'}}),true);
 assert.deepEqual(vazio.tentativas,['d:A2','a:A2']);assert.equal(vazio.aberto.tipo,'aluno-direto');assert.equal(vazio.aberto.id,'A2');
 const comoRecepcao=chatFalso(['a:A2']);
 await atenderEnviarMensagem(painelFalso().raiz,{gerencia:true,abrirChat:()=>comoRecepcao})({detail:{alunoId:'A2'}});
 assert.equal(comoRecepcao.aberto.chave,'a:A2');
});

test('instrutor ou gerente (usuarioId) abre a conversa individual; sem pessoa, nada acontece',async()=>{
 const chat=chatFalso(['u:U9']),{raiz,fechados}=painelFalso();let secoes=0;
 const atender=atenderEnviarMensagem(raiz,{gerencia:true,abrirChat:()=>{secoes++;return chat;}});
 await atender({detail:{usuarioId:'U9',nome:'Patrícia',categoria:'Instrutor'}});
 assert.equal(chat.aberto.chave,'u:U9');
 chat.aberto=null;fechados.length=0;secoes=0;
 assert.equal(await atender({detail:{}}),false);assert.equal(await atender({}),false);
 assert.equal(chat.aberto,null);assert.equal(secoes,0);assert.deepEqual(fechados,[]);
});

test('os dois eventos ("Enviar mensagem" e "Conversar") chegam ao chat',async()=>{
 const {raiz}=painelFalso(),abertos=[],naLista=new Set(['a:A1','a:A3']);
 atenderEnviarMensagem(raiz,{abrirChat:()=>({abrirChave:async c=>{if(!naLista.has(c))return false;abertos.push(c);return true;}})});
 raiz.dispatchEvent(new CustomEvent('sipa-mensagem-iniciar',{detail:{alunoId:'A1'}}));
 raiz.dispatchEvent(new CustomEvent('sipa-conversar-aluno',{detail:{alunoId:'A3'}}));
 await new Promise(r=>setTimeout(r,0));
 assert.deepEqual(abertos.sort(),['a:A1','a:A3']);
});

test('Gerência e Master ligam o chat novo; o painel antigo de mensagens fica só sem o chat',()=>{
 const adm=ler('shared/components/painelAdministrativo.js'),recepcao=ler('shared/js/entradaEquipeIntegrada.js');
 assert.match(adm,/if\(fonteChat&&pain\('mensagens'\)\)atenderEnviarMensagem\(root,\{gerencia:true,/);
 assert.match(adm,/else if\(mensagens\)acompanharMensagens\(root,servico,ui\);/);
 assert.doesNotMatch(adm,/acompanharMensagens\(root,servico,ui,\{contar:!fonteChat\}\)/);
 assert.match(recepcao,/atenderEnviarMensagem\(raiz,\{abrirChat:/);
 assert.doesNotMatch(recepcao,/addEventListener\('sipa-mensagem-iniciar'/);
});
