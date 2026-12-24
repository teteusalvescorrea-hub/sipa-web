// 08/12/2026 (rodada da agIA, B2): a 'pratica' aposentada no front, o curso teórico na ficha (bloco "Processo de formação")
// e no laboratório, a jornada do GET alunos/{id} só como dado no adaptador e o stepper da ficha pela liberação para agendar
// (com o já habilitado da API dispensado). fetch simulado e DOM mínimo: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/'},addEventListener:()=>{}};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 const u=decodeURIComponent(String(url)),metodo=init.method||'GET';chamadas.push({url:u,metodo,corpo:init.body?JSON.parse(init.body):undefined});
 const r=respostas.find(x=>x.metodo===metodo&&u.includes(x.trecho));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({metodo,trecho,corpo,status});
// DOM mínimo: criar, anexar, atributos, dataset, eventos (o envio do formulário) e a busca por tag.
class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto='';this.className='';this.value='';}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 append(...n){for(const c of n){c.parentNode=this;this.children.push(c);}}
 prepend(...n){for(const c of [...n].reverse()){c.parentNode=this;this.children.unshift(c);}}
 setAttribute(k,v){this.atributos[k]=String(v);}
 getAttribute(k){return this.atributos[k]??null;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f){(this.ouvintes[t]??=[]).push(f);}
 disparar(t,e){return Promise.all((this.ouvintes[t]||[]).map(f=>f(e)));}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 querySelector(){return null;}
 querySelectorAll(tag){return this.todos(n=>n.tagName===String(tag).toUpperCase());}
}
globalThis.document={createElement:t=>new No(t),createTextNode:t=>{const n=new No('#text');n._texto=String(t);return n;},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,head:new No('head'),body:new No('body'),addEventListener:()=>{}};

const {adaptarAlunoEquipe,criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {montarJornada,montarExamesProvas,etapaAtual}=await import('../nivel-1-operador/js/components/fichaEvolucao.js');
const r=await import('../nivel-1-operador/js/dominioOperador.js');
const {linhaTempoAluno}=await import('../nivel-1-operador/js/fichaOperador.js');
const {pendenciasAgendamento}=await import('../shared/js/elegibilidadeAluno.js');
const {prepararOperacaoInicial}=await import('../dev/operador/operacaoInicial.js');
const {prepararCenarioAgenda}=await import('../dev/operador/cenarioAgenda.js');
const {MARCA}=await import('../shared/js/marca.js');

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const u={chave:x=>x?.nome??x??'',guid:x=>x};
// Os passos do stepper da ficha: título, estado (classe op-passo-*) e detalhe (aria-label "título: detalhe").
function passosDe(a){const destino=new No('div');montarJornada(destino,a);return destino.todos(n=>n.tagName==='LI').map(li=>{const [titulo,...resto]=li.getAttribute('aria-label').split(': ');return {titulo,estado:li.className.replace('op-passo op-passo-',''),detalhe:resto.join(': ')};});}
const estados=a=>Object.fromEntries(passosDe(a).map(p=>[p.titulo,p.estado]));
// Aluno local da categoria B com os exames e a teórica aprovados.
const formado=(extra={})=>({id:'a',nome:'Aluno de Teste',categoria:'B',examesAdministrativos:{oftalmologico:{status:'Aprovado'},psicologico:{status:'Aprovado'},medico:{status:'Aprovado'}},tentativasProvas:[{id:'t1',tipo:'teorica',ordem:1,status:'Aprovado',data:'2026-10-01'}],etapas:{},...extra});
const praticaAprovada={id:'p1',tipo:'praticaCarro',ordem:1,status:'Aprovado',data:'2026-11-01'};

test('adaptador: a jornada do detalhe vira dado (2 atual, 5 não se aplica, desconhecido pendente); sem lista, sem campo',()=>{
 const etapa=(chave,valor,descricao,extra={})=>({chave,titulo:chave,estado:{valor,descricao},situacao:'',data:null,detalhe:null,...extra});
 const a=adaptarAlunoEquipe({id:'a1',nome:'Maria',cpf:'52998224725',jornada:[etapa('cadastro',1,'Concluída'),etapa('prova_teorica',2,'Atual',{titulo:'Prova teórica',situacao:'Agendado',data:'2026-12-10',detalhe:'Agendada para 10/12/2026'}),etapa('ladv',3,'Pendente'),etapa('contrato',4,'Alerta'),etapa('exames',5,'Não se aplica'),etapa('nova',9,'Outra')]},u);
 assert.deepEqual(a.jornada.map(e=>[e.chave,e.estado]),[['cadastro','concluida'],['prova_teorica','atual'],['ladv','pendente'],['contrato','alerta'],['exames','nao-se-aplica'],['nova','pendente']]);
 assert.deepEqual(a.jornada[1],{chave:'prova_teorica',titulo:'Prova teórica',estado:'atual',estadoTexto:'Atual',situacao:'Agendado',data:'2026-12-10',detalhe:'Agendada para 10/12/2026'});
 assert.deepEqual(a.jornada[0],{chave:'cadastro',titulo:'cadastro',estado:'concluida',estadoTexto:'Concluída',situacao:'',data:'',detalhe:''});
 for(const jornada of [undefined,null,{}])assert.equal('jornada' in adaptarAlunoEquipe({id:'a2',nome:'Ana',cpf:'98765432100',jornada},u),false);
});

test('serviço: a linha tipo 6 é pulada e o curso (7) vira etapa; o verificar grava o curso e recusa a pratica sem chamar a API',async()=>{
 const servico=ler('shared/js/services/administracaoIntegrada.js');
 assert.match(servico,/const EXAME_ID=Object\.freeze\(\{toxicologico:1,oftalmologico:2,psicologico:3,medico:4,ladv:5,curso_teorico:7\}\);/);
 assert.doesNotMatch(servico,/pratica:6/);
 assert.match(servico,/if\(\['medico','psicologico','ladv','curso_teorico'\]\.includes\(chave\)\)etapas\[chave\]=item;/);
 const op={id:'eq1',nome:'Equipe',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
 const aluno={id:'al1',nome:'Ana Souza',cpf:'52998224725',dataNascimento:'2000-01-01',telefone:'27999990000',categoriasPretendidas:[{valor:2,descricao:'B'}],matricula:{unidadeBase:{id:'g-cobi',nome:'Cobilândia'},unidadeCarro:{id:'g-cobi',nome:'Cobilândia'},tipoCambio:{valor:1}},situacaoCadastral:'Regular',etapa:'Prova teórica'};
 const exame=(valor,situacao,extra={})=>({tipo:{valor},situacao:{valor:situacao},data:'2026-12-01',validade:null,fonte:'Registro',origem:{valor:1,descricao:'Manual'},atualizadoEm:'2026-12-01T10:00:00',...extra});
 const jornada=[{chave:'curso_teorico',titulo:'Curso teórico',estado:{valor:3,descricao:'Pendente'},situacao:'Em andamento',data:'2026-12-01',detalhe:'Em andamento desde 01/12/2026'}];
 respostas=[rota('GET','/api/alunos/al1/exames',[exame(5,2,{validade:'2027-06-01'}),exame(6,2),exame(7,1,{fonte:'CFC'})]),rota('GET','/api/alunos/al1/provas',[]),rota('GET','/api/alunos/al1/historico',[]),
  rota('GET','/api/alunos/al1',{...aluno,jornada}),rota('GET','/api/alunos',[aluno]),rota('GET','/api/vinculos',[]),rota('GET','/api/agendamentos',[])];
 const s=criarServicoAdministrativoIntegrado(op,mapaUnidades([{id:'g-cobi',nome:'Cobilândia'}])),f=await s.ficha('al1');
 assert.deepEqual(Object.keys(f.aluno.etapas).sort(),['curso_teorico','ladv']);
 assert.deepEqual([f.aluno.etapas.curso_teorico.status,f.aluno.etapas.curso_teorico.data,f.aluno.etapas.curso_teorico.fonte],['Pendente','2026-12-01','CFC']);
 assert.deepEqual(f.aluno.jornada.map(e=>[e.chave,e.estado,e.situacao]),[['curso_teorico','pendente','Em andamento']]);
 respostas=[rota('PUT','/api/alunos/al1/exames',[])];chamadas.length=0;
 await s.verificar('al1','curso_teorico',{status:'Aprovado',data:'2026-12-05',validade:'',fonte:' Certificado do CFC '});
 assert.deepEqual(chamadas.map(c=>[c.metodo,c.corpo]),[['PUT',{curso_teorico:{situacaoId:2,data:'2026-12-05',validade:null,fonte:'Certificado do CFC'}}]]);
 chamadas.length=0;
 await assert.rejects(s.verificar('al1','pratica',{status:'Aprovado',data:'2026-12-05',validade:'',fonte:'Detran'}),/^Error: Informe a etapa, a situação e a fonte da verificação\.$/);
 assert.equal(chamadas.length,0);
});

test('stepper local: todas as práticas aprovadas sem liberação dão Habilitado, sem passo atual; a liberação (4) e a pratica antiga deixam "Aulas práticas" feito',()=>{
 const habilitado=formado({tentativasProvas:[...formado().tentativasProvas,praticaAprovada]});
 assert.deepEqual(passosDe(habilitado).map(p=>[p.titulo,p.estado]),[['Exames médicos','feito'],['Prova teórica','feito'],['Aulas práticas','pendente'],['Prova prática B','feito'],['Habilitação','feito']]);
 assert.equal(etapaAtual(habilitado),'Habilitado');
 // Sem as práticas, a liberação que falta é o passo atual.
 assert.equal(estados(formado())['Aulas práticas'],'atual');assert.equal(etapaAtual(formado()),'Aulas práticas');
 // Liberado pelo status único (pelo id, pelo nome ou pelo contrato) ou pela 'pratica' local antiga aprovada.
 for(const a of [formado({situacaoLiberacaoId:4}),formado({situacaoLiberacao:'Liberado'}),formado({contrato:{agendamentoLiberadoEm:'2026-12-01T10:00:00'}}),formado({etapas:{pratica:{status:'Aprovado'}}})]){
  assert.deepEqual(passosDe(a).find(p=>p.titulo==='Aulas práticas'),{titulo:'Aulas práticas',estado:'feito',detalhe:'Liberadas'});
  assert.equal(etapaAtual(a),'Prova prática B');
 }
 // Não elegível, Pendente e Pedido não liberam; nem a 'pratica' antiga sem aprovação.
 for(const a of [1,2,3].map(id=>formado({situacaoLiberacaoId:id})).concat(formado({etapas:{pratica:{status:'Pendente'}}})))assert.equal(estados(a)['Aulas práticas'],'atual');
});

test('stepper no modo API: a etapa vem da API; o já habilitado (Não se aplica) tem os exames e a prova teórica dispensados',()=>{
 assert.equal(etapaAtual(formado({origem:'api',etapa:'Avaliação psicológica'})),'Avaliação psicológica');
 assert.equal(etapaAtual(formado({origem:'api',etapa:'Habilitado'})),'Habilitado');
 // Sem a etapa (back antigo), a conta local; no laboratório, a etapa guardada não manda.
 assert.equal(etapaAtual(formado({origem:'api'})),'Aulas práticas');assert.equal(etapaAtual(formado({etapa:'Habilitado'})),'Aulas práticas');
 const naoSeAplica=chave=>({chave,titulo:chave,estado:{valor:5,descricao:'Não se aplica'},situacao:'Dispensada',data:null,detalhe:'Já habilitado'});
 const h=adaptarAlunoEquipe({id:'h1',nome:'Já Habilitado',cpf:'52998224725',categoriasPretendidas:[{valor:2,descricao:'B'}],etapa:'Aulas práticas',situacaoLiberacao:{valor:2,descricao:'Pendente'},
  jornada:[{chave:'cadastro',titulo:'Cadastro',estado:{valor:1,descricao:'Concluída'}},...['exames','psicologica','curso_teorico','prova_teorica','ladv'].map(naoSeAplica)]},u);
 assert.deepEqual(passosDe(h).slice(0,3),[{titulo:'Exames médicos',estado:'feito',detalhe:'Dispensados'},{titulo:'Prova teórica',estado:'feito',detalhe:'Dispensada'},{titulo:'Aulas práticas',estado:'atual',detalhe:'Pendente'}]);
 assert.equal(etapaAtual(h),'Aulas práticas');
 // Fora do modo API nada muda; com só os exames dispensados (sem a psicológica), o passo dos exames continua.
 assert.deepEqual(passosDe({...h,origem:undefined}).slice(0,2).map(p=>p.estado),['atual','pendente']);
 const semPsicologica={...h,jornada:h.jornada.map(e=>e.chave==='psicologica'?{...e,estado:'pendente'}:e)};
 assert.deepEqual(passosDe(semPsicologica).slice(0,2).map(p=>[p.titulo,p.estado]),[['Exames médicos','atual'],['Prova teórica','feito']]);
 // As outras situações da API (concluída, alerta) não mexem no stepper de hoje.
 const concluida={...h,jornada:h.jornada.map(e=>({...e,estado:'concluida'}))};
 assert.deepEqual(passosDe(concluida).slice(0,2).map(p=>p.estado),['atual','pendente']);
});

test('ficha: o bloco "Processo de formação" com o curso teórico, antes das autorizações, pelo verificar; o laço só com a LADV',async()=>{
 const pedidos=[],avisos=[];
 const ctx=(permissoes=['verificar','anotar'])=>({permissoes,raiz:new No('div'),reabrir:()=>{},servico:{identidade:{nivel:1},verificar:async(...args)=>{pedidos.push(args);},salvarExames:async()=>{}},executar:async(fn,mensagem)=>{await fn();avisos.push(mensagem);return true;}});
 const montar=(a,c=ctx())=>{const destino=new No('div');montarExamesProvas(destino,a,c);return destino;};
 const cursoDe=destino=>destino.children.find(n=>n.dataset.opCursoTeorico==='');
 const destino=montar({id:'a',categoria:'B',etapas:{}});
 assert.deepEqual(destino.children.map(n=>n.dataset.opExamesFicha??(n.dataset.opCursoTeorico===''?'curso':n.dataset.opAutorizacao??n.tagName.toLowerCase()+':'+n.textContent)),
  ['p:Acompanhamento administrativo local. Não realiza consulta, agendamento ou cancelamento oficial no DETRAN.','exames','psicologica','curso','h4:Autorizações para aulas práticas','ladv']);
 const curso=cursoDe(destino),campo=nome=>curso.todos(n=>n.name===nome)[0],status=campo('status');
 assert.deepEqual(curso.children.map(n=>n.tagName.toLowerCase()),['h4','label','small','label','label','button']);
 assert.equal(curso.className,'op-acompanhamento');assert.equal(curso.children[0].textContent,'Processo de formação');assert.equal(curso.todos(n=>n.tagName==='H4').length,1);
 assert.deepEqual(curso.todos(n=>n.tagName==='LABEL').map(l=>l._texto),['Curso teórico','Data','Fonte da informação']);
 assert.deepEqual(status.children.map(o=>[o.value,o.textContent]),[['Não informado','Não informado'],['Pendente','Em andamento'],['Aprovado','Concluído']]);
 assert.equal(status.value,'Não informado');
 const nota=curso.children[2];assert.equal(nota.textContent,'Não trava o agendamento.');assert.equal(status.getAttribute('aria-describedby'),nota.id);
 assert.deepEqual([campo('data').required,campo('fonte').required,campo('fonte').maxLength],[true,true,240]);
 const salvar=curso.children.at(-1);assert.deepEqual([salvar.textContent,salvar.type,salvar.disabled],['Salvar curso teórico','submit',false]);
 status.value='Aprovado';campo('data').value='2026-12-05';campo('fonte').value='Certificado do CFC';
 await curso.disparar('submit',{preventDefault(){}});
 assert.deepEqual(pedidos,[['a','curso_teorico',{status:'Aprovado',data:'2026-12-05',validade:'',fonte:'Certificado do CFC'}]]);
 assert.deepEqual(avisos,['A '+MARCA+' registrou o curso teórico.']);
 // O registro gravado abre como está; Reprovado e Não se aplica (gravados fora da tela) entram como opção a mais.
 const gravado=cursoDe(montar({id:'a',categoria:'B',etapas:{curso_teorico:{status:'Reprovado',data:'2026-11-30',fonte:'CFC'}}}));
 const s2=gravado.todos(n=>n.name==='status')[0];
 assert.equal(s2.value,'Reprovado');assert.deepEqual(s2.children.map(o=>o.value),['Não informado','Pendente','Aprovado','Reprovado']);
 assert.deepEqual([gravado.todos(n=>n.name==='data')[0].value,gravado.todos(n=>n.name==='fonte')[0].value],['2026-11-30','CFC']);
 // Sem a permissão de verificar ou com o registro oficial, tudo desabilitado.
 for(const [a,c] of [[{id:'a',categoria:'B',etapas:{}},ctx(['consultar'])],[{id:'a',categoria:'B',etapas:{curso_teorico:{status:'Aprovado',origem:'oficial'}}},ctx()]])
  assert.ok(cursoDe(montar(a,c)).todos(n=>['SELECT','INPUT','BUTTON'].includes(n.tagName)).every(n=>n.disabled===true));
 const ficha=ler('nivel-1-operador/js/components/fichaEvolucao.js');
 assert.match(ficha,/el\('h4','Processo de formação'\)/);assert.match(ficha,/f\.dataset\.opCursoTeorico=''/);
 assert.match(ficha,/ctx\.servico\.verificar\(a\.id,'curso_teorico',/);assert.match(ficha,/\{const tipo='ladv';/);assert.doesNotMatch(ficha,/const ladv=tipo==='ladv'|Validade \(se aplicável\)/);
 assert.doesNotMatch(ficha,/\['ladv','pratica'\]/);
 // O bloco usa a classe que já existe; o CSS só devolve o respiro de 22 px antes dele e antes das autorizações.
 const css=ler('nivel-1-operador/css/unidade.css');
 assert.match(css,/\.op-acompanhamento\[data-op-curso-teorico\]\{margin-top:22px\}/);
 assert.match(css,/\.op-acompanhamento\[data-op-curso-teorico\]\+h4\{margin:22px 0 0\}/);
 // 08/12/2026 (revisão): um "Vencido" (validade gravada fora da tela) aparece como Concluído e salva como Aprovado.
 assert.match(ficha,/const situacao=atual\?\.status==='Vencido'\?'Aprovado':atual\?\.status;/);
});

test('laboratório: registrarEtapa aceita o curso e recusa a pratica; o "Verificado" conta só as 4 de ETAPAS; a linha do tempo põe o curso no grupo dele',()=>{
 const op={nivel:2,id:'op',unidade:'Itaparica',permissoes:['consultar','verificar']},agora=new Date('2026-10-21T17:35:00Z');
 const fixture=()=>({alunos:[{id:'a',nome:'Aluno de Teste',cpf:'52998224725',categoria:'B',unidade:'Itaparica',unidadePrincipal:'Itaparica',unidadeCarro:'Itaparica',historico:[],etapas:{},exames:{}}],contasAlunos:[],aulas:[],recursos:[]});
 const dados={status:'Aprovado',data:'2026-10-20',fonte:'Certificado conferido'};
 assert.deepEqual(Object.keys(r.ETAPAS),['medico','psicologico','teorica','ladv']);assert.deepEqual(r.ETAPAS_INFORMATIVAS,{curso_teorico:'Curso teórico'});
 assert.throws(()=>r.registrarEtapa(fixture(),op,'a','pratica',dados,agora),/^Error: Etapa ou situação inválida\.$/);
 let e=r.registrarEtapa(fixture(),op,'a','curso_teorico',dados,agora);
 assert.deepEqual([e.alunos[0].etapas.curso_teorico.status,e.alunos[0].situacao],['Aprovado','Pendente']);
 assert.equal(e.alunos[0].historico.at(-1).depois,'Curso teórico: Aprovado; fonte: Certificado conferido (manual local)');
 for(const t of Object.keys(r.ETAPAS))e=r.registrarEtapa(e,op,'a',t,dados,agora);
 assert.equal(e.alunos[0].situacao,'Verificado');
 // O curso em andamento não tira o "Verificado" nem vira pendência para agendar.
 e=r.registrarEtapa(e,op,'a','curso_teorico',{...dados,status:'Pendente'},agora);
 assert.equal(e.alunos[0].situacao,'Verificado');assert.deepEqual(pendenciasAgendamento(e.alunos[0],'2026-10-22'),[]);
 assert.deepEqual(linhaTempoAluno(e.alunos[0],[]).filter(h=>h.etapa==='curso_teorico').map(h=>h.grupo),['curso_teorico','curso_teorico']);
});

test('lista e laboratório: ETAPAS_ALUNO com a Avaliação psicológica; as sementes vêm liberadas (4) e saem de "Aulas práticas"',()=>{
 assert.match(ler('nivel-1-operador/js/components/unidadeOperador.js'),/const ETAPAS_ALUNO=\['Incompleto','Exames médicos','Avaliação psicológica','Prova teórica','Aulas práticas','Prova prática','Habilitado','Inativo'\];/);
 const inicial=prepararOperacaoInicial({versao:2,alunos:[],aulas:[],recursos:[]},new Date('2026-10-19T08:00:00-03:00'));
 const cenario=prepararCenarioAgenda({versao:2,alunos:[],recursos:[],aulas:[]},{id:'teste',nivel:1,unidade:'Itaparica',permissoes:['consultar','cadastrar','cadastrar-recurso','agendar']});
 for(const e of [inicial,cenario]){
  assert.ok(e.alunos.length>0);
  for(const a of e.alunos){
   assert.equal(a.situacaoLiberacaoId,4);assert.deepEqual(Object.keys(a.etapas),['medico','psicologico','teorica','ladv']);
   assert.equal(r.situacaoLiberacaoDoAluno(a).rotulo,'Liberado');assert.equal(estados(a)['Aulas práticas'],'feito');assert.notEqual(etapaAtual(a),'Aulas práticas');
  }
 }
});
