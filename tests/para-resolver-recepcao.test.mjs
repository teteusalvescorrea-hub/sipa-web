// 06/12/2026 (indicadores): tela "Para resolver" da Recepção (nivel-1-operador/js/components/paraResolver.js). Monta com
// o JSON do contrato (GET api/indicadores/recepcao, pelo serviço integrado com fetch simulado) e confere que só aparecem
// as listas do perfil, sem indicador, sem período e sem texto explicativo na tela (a explicação fica no title), com até
// 3 linhas por lista e o "Ver todos" levando às telas que já existem no menu da Recepção.
import test from 'node:test';
import assert from 'node:assert/strict';
import {instalarDom,instalarFetch,rota,buscar,todos,No} from './indicadores-dom.mjs';

instalarDom();
const rede=instalarFetch();
const {montarParaResolver,LISTAS_RECEPCAO,FILTROS_ALUNOS}=await import('../nivel-1-operador/js/components/paraResolver.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const AGORA='2026-10-19T12:00:00';
const recepcao={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
const UNIDADES=mapaUnidades([{id:'g-cobi',nome:'Cobilândia'}]);

// O exemplo do contrato (filaProvaPratica e examesVencendo null: sem a tela de acompanhamento).
const CONTRATO={"aulasEmRisco":{"total":0,"maisAntigoEm":null,"itens":[]},
 "aguardandoDecisao":{"total":3,"maisAntigoEm":"2026-10-17T09:00:00","itens":[{"id":"p1","tipo":"pedidoAulas","titulo":"Maria da Silva","detalhe":"Adiantar aulas · procurar horário","em":"2026-10-17T09:00:00","vencido":false,"quantidade":null,"dica":"Pedido em 17/10 09:00."}]},
 "alunosParados":{"total":1,"maisAntigoEm":"2026-10-09T00:00:00","itens":[{"id":"m1","titulo":"Maria da Silva","detalhe":"Nunca agendou · saldo 10 (B)","em":"2026-10-09T00:00:00","diasParado":10,"etapa":"Prova teórica","contratoVenceEm":null,"saldo":10}]},
 "conversasAguardando":{"total":1,"maisAntigoEm":"2026-10-19T08:00:00","itens":[{"id":"cv1","tipo":"conversa","titulo":"Maria da Silva","detalhe":"Esperando há 3 h · responder","em":"2026-10-19T08:00:00","vencido":true,"quantidade":null,"dica":"Última mensagem do aluno em 19/10 08:00."}]},
 "aulasSit":{"total":0,"maisAntigoEm":null,"itens":[]},
 "filaProvaPratica":null,
 "examesVencendo":null};

const it=(id,tipo,titulo,detalhe,em,extra={})=>({id,tipo,titulo,detalhe,em,vencido:false,quantidade:null,dica:'',...extra});
const lista=(total,itens)=>({total,maisAntigoEm:itens.map(i=>i.em).sort()[0]??null,itens});
// Todas as listas, com 4 itens onde dá (a API manda até 3; a tela corta de novo).
const COMPLETO={
 aulasEmRisco:lista(5,[it('v1','veiculo','QWE1R23','Em manutenção · trocar o carro','2026-10-19T15:00:00',{vencido:true,quantidade:3,dica:'3 aulas; a 1ª em 19/10 15:00.'}),
  it('g1','aula','Maria da Silva','Recusada · escolher instrutor','2026-10-21T09:00:00',{quantidade:1,dica:'1 aula; em 21/10 09:00.'}),
  it('b1','instrutor','Bruno Alves','CNH vencida · trocar instrutor','2026-10-22T09:00:00',{quantidade:1}),
  it('v2','veiculo','RQK7D18','Bloqueado · trocar o carro','2026-10-23T09:00:00',{quantidade:1})]),
 aguardandoDecisao:lista(5,[it('a1','cadastro','Ana Lima','Cadastro · validar','2026-10-17T09:00:00',{dica:'Cadastrado em 17/10 09:00. Sem a validação o aluno não agenda.'}),
  it('s1','atestado','Caio Reis','Atestado · analisar','2026-10-18T10:00:00',{dica:'Enviado em 18/10 10:00.'}),
  it('i1','antecipacao','Júlia Ramos','Quer 22/10 09:00 · contatar','2026-10-19T07:00:00')]),
 alunosParados:{total:2,maisAntigoEm:'2026-09-08T09:00:00',itens:[
  {id:'m2',titulo:'Bruno Teixeira',detalhe:'41 dias sem aula · saldo 6 (B)',em:'2026-09-08T09:00:00',diasParado:41,etapa:'Aulas práticas',contratoVenceEm:'2026-11-08',saldo:6},
  {id:'m3',titulo:'Lara Mendes',detalhe:'Nunca agendou · saldo 10 (B)',em:'2026-09-24T00:00:00',diasParado:25,etapa:'Prova teórica',contratoVenceEm:'2026-10-10',saldo:10}]},
 conversasAguardando:lista(1,[it('cv2','conversa','Pedro Nunes','Esperando há 25 min · responder','2026-10-19T11:35:00',{dica:'Última mensagem do aluno em 19/10 11:35.'})]),
 aulasSit:lista(6,[it(null,'sit','17/10','2 aulas a lançar no SIT','2026-10-17T00:00:00',{vencido:true,quantidade:2,dica:'0 de 2 aulas lançadas.'}),
  it(null,'sit','18/10','4 aulas a lançar no SIT','2026-10-18T00:00:00',{quantidade:4,dica:'1 de 5 aulas lançadas.'})]),
 filaProvaPratica:lista(3,[it('t1','provaSemResultado','Ana Clara','Prática B · lançar o resultado','2026-10-18T08:00:00',{vencido:true,dica:'A prova foi em 18/10.'}),
  it('t2','provaSolicitada','Davi Melo','Prática B · agendar a prova','2026-10-17T12:00:00'),
  it('t3','provaAgendada','Rui Campos','Prática A em 24/10','2026-10-24T08:00:00',{dica:'Prova em 24/10 às 08:00.'})]),
 examesVencendo:lista(2,[it('e1','exame','Sofia Prado','Exame médico · renovar','2026-10-17T00:00:00',{vencido:true,dica:'Venceu em 17/10.'}),
  it('e2','exame','Tiago Lopes','Exame psicológico · renovar','2026-11-06T00:00:00',{dica:'Vence em 06/11.'})])};

// O menu da Recepção com as seções dadas; ctx com as idas gravadas. 15/12/2026 (pedido do João: o clique leva direto ao
// lugar): as opções da ida entram na gravação só quando vêm (abrir(secao, opcoes), abrirFicha(id, aba, {bloco})); novas:
// as idas de idasUnidade.js (abrirAlunos, realocar, agenda), só quando o teste pede.
function contexto(secoes,{servico,abrirAula=()=>true,identidade=recepcao,novas=false,realocar=true,abrirInstrutor=()=>true}={}){
 const raiz=new No('div'),idas=[],com=(nome,...a)=>{while(a.length&&a.at(-1)===undefined)a.pop();idas.push([nome,...a]);};
 for(const id of secoes){const a=new No('a');a.dataset.opNav=id;raiz.append(a);}
 const extra=novas?{abrirAlunos:f=>{com('alunos',f);return true;},...(realocar?{realocar:o=>{com('realocar',o);return true;}}:{}),
  agenda:{abrirDia:d=>{com('dia',d);return true;},abrirInstrutor:(id,o)=>{com('instrutor',id,o);return abrirInstrutor(id);}}}:{};
 return {idas,ctx:{servico,raiz,agora:AGORA,identidade,abrir:(id,o)=>com('abrir',id,o),abrirFicha:(id,aba,o)=>idas.push(o===undefined?['ficha',id,aba]:['ficha',id,aba,o]),
  abrirAula:id=>{idas.push(['aula',id]);return abrirAula(id);},iniciarConversa:(id,nome)=>idas.push(['conversa',id,nome]),...extra}};
}
const listas=host=>todos(host,'[data-ind-lista]');
const daLista=(host,chave)=>buscar(host,`[data-ind-lista="${chave}"]`);
// Texto que não pode aparecer na tela (as regras do João): códigos internos, notas de regra, meta, comparação com a rede,
// período comparado e explicações.
const PROIBIDO=/\bmeta\b|\bRede\b|\bM\d\b|\bSUB\b|\bPROC\b|a definir|sem dado|\d{2}\/\d{2}\s*[–-]\s*\d{2}\/\d{2}|\bvs\b|Últimos|período/i;

test('contrato: só as listas com permissão, na ordem, sem número, período, gráfico, tabela nem explicação escrita',async()=>{
 rede.respostas=[rota('/api/indicadores/recepcao',CONTRATO)];
 const servico=criarServicoAdministrativoIntegrado(recepcao,UNIDADES);
 const {ctx,idas}=contexto(['visao-geral','para-resolver','alunos','liberacoes','agenda','instrutores','verificacoes','mensagens','sit'],{servico});
 const host=new No('section'),api=await montarParaResolver(host,ctx);
 assert.equal(api.raiz.dataset.indEstado,'pronto');assert.match(rede.chamadas.at(-1).url,/\/api\/indicadores\/recepcao$/);
 assert.deepEqual(listas(host).map(l=>l.dataset.indLista),['aulasEmRisco','aguardandoDecisao','alunosParados','conversasAguardando','aulasSit']);
 assert.deepEqual(todos(host,'.ind-lista-titulo').map(h=>h.textContent),['Aulas em risco · 7 dias','Aguardando decisão','Alunos parados com saldo','Conversas sem resposta','Aulas a lançar no SIT']);
 for(const sel of ['.ind-num','[data-ind-periodo]','[data-ind-unidade]','.ind-grafico','.ind-tabela-caixa','.ind-cab-titulo','.ind-secao','.ind-legenda'])assert.equal(todos(host,sel).length,0,sel);
 assert.doesNotMatch(host.textContent,PROIBIDO);
 // A explicação de cada lista e de cada linha só no title.
 for(const h of todos(host,'.ind-lista-titulo')){assert.ok(h.title.length>10,h.textContent);assert.ok(!host.textContent.includes(h.title));}
 // 15/12/2026 (revisão): com destino, o hover cai no botão do título: a explicação fica nele (não o "Ver todos").
 const botoesTitulo=todos(host,'.ind-lista-abrir');assert.ok(botoesTitulo.length>=3);
 for(const b of botoesTitulo)assert.equal(b.title,LISTAS_RECEPCAO.find(l=>l.titulo===b.textContent).dica,b.textContent);
 assert.ok(LISTAS_RECEPCAO.every(l=>!('ver' in l)),'o destino sai do switch de lista()');
 for(const d of ['Pedido em 17/10 09:00.','Última mensagem do aluno em 19/10 08:00.'])assert.ok(!host.textContent.includes(d),d);
 // Cada cartão: título, contagem, o mais antigo, as linhas e o "Ver todos" (nada além).
 assert.equal(daLista(host,'aguardandoDecisao').textContent,'Aguardando decisão'+'3'+'mais antigo há 2 d'+'Maria da Silva'+'Adiantar aulas · procurar horário'+'há 2 d'+'Ver todos');
 assert.equal(buscar(daLista(host,'aguardandoDecisao'),'.ind-item-abrir').title,'Pedido em 17/10 09:00.');
 assert.equal(daLista(host,'alunosParados').textContent,'Alunos parados com saldo'+'1'+'mais antigo há 10 d'+'Maria da Silva'+'Nunca agendou · saldo 10 (B)'+'Prova teórica'+'Ver todos');
 assert.equal(buscar(daLista(host,'alunosParados'),'.ind-item-abrir').title,'Etapa: Prova teórica');
 assert.equal(daLista(host,'conversasAguardando').textContent,'Conversas sem resposta'+'1'+'mais antigo há 4 h'+'Maria da Silva'+'Esperando há 3 h · responder'+'Atrasada'+'Ver todos');
 assert.ok(buscar(daLista(host,'conversasAguardando'),'.ind-tag').classList.contains('ind-crit'));
 // Lista vazia: 0, "Nada pendente", sem linhas e sem "Ver todos".
 for(const chave of ['aulasEmRisco','aulasSit'])assert.equal(daLista(host,chave).textContent,(chave==='aulasSit'?'Aulas a lançar no SIT':'Aulas em risco · 7 dias')+'0'+'Nada pendente');
 // "Ver todos" e o clique em cada linha levam às telas que já existem.
 const ver=chave=>buscar(daLista(host,chave),'.ind-lista-ver').click();
 ver('aguardandoDecisao');ver('alunosParados');ver('conversasAguardando');
 buscar(daLista(host,'alunosParados'),'.ind-item-abrir').click();buscar(daLista(host,'conversasAguardando'),'.ind-item-abrir').click();buscar(daLista(host,'aguardandoDecisao'),'.ind-item-abrir').click();
 // 15/12/2026: já filtradas. O "Adiantar aulas" sem a Antecipação no menu cai nos pedidos de aulas de Mensagens; o parado
 // abre a ficha na aba Aulas; as conversas, Mensagens nas conversas de alunos.
 const pedidos=['abrir','mensagens',{filtro:'Pedidos de aulas'}];
 assert.deepEqual(idas,[pedidos,['abrir','alunos'],['abrir','mensagens',{filtro:'Alunos'}],['ficha','m1','creditos'],['abrir','mensagens'],pedidos]);
});

test('todas as listas: até 3 linhas, prazo de cada tipo e "Ver todos" só para a tela que está no menu',async()=>{
 // Sem "Provas" nem "Antecipação" no menu desta Recepção.
 const {ctx,idas}=contexto(['visao-geral','para-resolver','alunos','liberacoes','agenda','verificacoes','mensagens','sit'],{servico:{indicadoresRecepcao:async()=>structuredClone(COMPLETO)},abrirAula:id=>id==='g1'});
 const host=new No('section');await montarParaResolver(host,ctx);
 // 14/12/2026 (indicadores de negócio): sem contratosVencendo na resposta (API antiga), a lista não aparece.
 assert.deepEqual(listas(host).map(l=>l.dataset.indLista),LISTAS_RECEPCAO.map(l=>l.chave).filter(c=>c!=='contratosVencendo'));
 for(const l of listas(host))assert.ok(todos(l,'.ind-item').length<=3,l.dataset.indLista);
 assert.equal(todos(daLista(host,'aulasEmRisco'),'.ind-item').length,3);
 assert.doesNotMatch(host.textContent,PROIBIDO);
 const metas=chave=>todos(daLista(host,chave),'.ind-item').map(li=>{const t=buscar(li,'.ind-tag');return t?[t.textContent,t.className]:buscar(li,'.ind-item-meta')?.textContent??null;});
 // Aulas em risco: a quantidade (vencida em destaque) e "a 1ª hoje às 15:00".
 assert.equal(buscar(daLista(host,'aulasEmRisco'),'.ind-lista-sub').textContent,'a 1ª hoje às 15:00');
 assert.deepEqual(metas('aulasEmRisco'),[['3 aulas','ind-tag ind-crit'],['1 aula','ind-tag'],['1 aula','ind-tag']]);
 // Aguardando decisão: "Ver todos" vai para a tela do 1º (cadastro → Alunos).
 assert.deepEqual(metas('aguardandoDecisao'),[['há 2 d','ind-tag'],['há 1 d','ind-tag'],['há 5 h','ind-tag']]);
 // Parados: contrato vencendo (até 30 dias) e vencido com selo; a etapa e o contrato no title.
 assert.deepEqual(metas('alunosParados'),[['Contrato 08/11','ind-tag ind-warn'],['Contrato vencido','ind-tag ind-crit']]);
 assert.equal(buscar(daLista(host,'alunosParados'),'.ind-item-abrir').title,'Etapa: Aulas práticas · contrato até 08/11/2026');
 // Conversa no prazo: sem selo (o tempo já está no detalhe).
 assert.deepEqual(metas('conversasAguardando'),[null]);
 // SIT: uma linha por dia ("ontem" ou dd/MM), só a quantidade; a dica no title.
 const sit=todos(daLista(host,'aulasSit'),'.ind-item');
 assert.deepEqual(sit.map(li=>buscar(li,'.ind-item-txt').textContent),['17/10','ontem']);
 assert.deepEqual(metas('aulasSit'),[['2 aulas','ind-tag ind-crit'],['4 aulas','ind-tag']]);assert.equal(buscar(sit[0],'button').title,'0 de 2 aulas lançadas.');
 // Fila da prova: sem resultado atrasado, pedido há 2 d e a prova marcada sem selo de atenção. Sem "Provas" no menu: as
 // linhas não abrem nada; 15/12/2026: o "Ver todos" vai para Alunos na etapa Prova prática (a fila não tem tela).
 assert.deepEqual(metas('filaProvaPratica'),[['Atrasado','ind-tag ind-crit'],['há 2 d','ind-tag'],['em 4 d','ind-tag']]);
 assert.equal(todos(daLista(host,'filaProvaPratica'),'.ind-item-abrir').length,0);assert.ok(buscar(daLista(host,'filaProvaPratica'),'.ind-lista-ver'));
 // Exames: vencido e vencendo; a linha não abre (a API não manda o aluno), o "Ver todos" vai para Alunos.
 assert.deepEqual(metas('examesVencendo'),[['Vencido','ind-tag ind-crit'],['em 17 d','ind-tag ind-warn']]);
 assert.equal(todos(daLista(host,'examesVencendo'),'.ind-item-abrir').length,0);
 // As idas (sem as idas novas no ctx: a seção, como antes, com o destino que a seção já aceita).
 const ver=chave=>buscar(daLista(host,chave),'.ind-lista-ver').click();
 const chaves=['aulasEmRisco','aguardandoDecisao','alunosParados','conversasAguardando','aulasSit','filaProvaPratica','examesVencendo'];
 for(const chave of chaves)ver(chave);
 const esperado=[['abrir','agenda'],['abrir','alunos'],['abrir','alunos'],['abrir','mensagens',{filtro:'Alunos'}],['abrir','sit',{dia:'2026-10-17',filtro:'pendentes'}],['abrir','alunos'],['abrir','alunos']];
 assert.deepEqual(idas.splice(0),esperado);
 // 15/12/2026 (pedido do João): o título e o número de cada lista levam ao mesmo destino do "Ver todos".
 for(const chave of chaves)buscar(daLista(host,chave),'[data-ind-abrir-lista="titulo"]').click();
 assert.deepEqual(idas.splice(0),esperado);
 for(const chave of chaves)buscar(daLista(host,chave),'[data-ind-abrir-lista="numero"]').click();
 assert.deepEqual(idas.splice(0),esperado);
 const clicar=(chave,i)=>todos(daLista(host,chave),'.ind-item-abrir')[i].click();
 clicar('aulasEmRisco',0);clicar('aulasEmRisco',1);clicar('aulasEmRisco',2);
 assert.deepEqual(idas.splice(0),[['abrir','agenda'],['aula','g1'],['abrir','agenda']]);
 // O cadastro na ficha rolada até o Contrato; o atestado aberto em Verificações; a antecipação (sem a tela no menu) não vai.
 clicar('aguardandoDecisao',0);clicar('aguardandoDecisao',1);clicar('aguardandoDecisao',2);
 assert.deepEqual(idas.splice(0),[['ficha','a1','cadastro',{bloco:'contrato'}],['abrir','verificacoes',{aba:'pendentes',solicitacaoId:'s1'}]]);
 clicar('alunosParados',1);clicar('aulasSit',0);clicar('aulasSit',1);
 assert.deepEqual(idas.splice(0),[['ficha','m3','creditos'],['abrir','sit',{dia:'2026-10-17',filtro:'pendentes'}],['abrir','sit',{dia:'2026-10-18',filtro:'pendentes'}]]);
});

// 07/12/2026 (indicadores): com o alunoId da API, o item de aluno abre a ficha (a prova na aba Provas, o exame na dos
// exames, o pedido de aulas na de Aulas); o carro e o instrutor seguem para a agenda e a aula, para os detalhes.
test('alunoId: o item de aluno abre a ficha, mesmo sem a tela da lista no menu',async()=>{
 const dados=structuredClone(COMPLETO),aluno=id=>'al-'+id;
 for(const chave of ['aguardandoDecisao','conversasAguardando','filaProvaPratica','examesVencendo'])for(const i of dados[chave].itens)i.alunoId=aluno(i.id);
 dados.aulasEmRisco.itens[1].alunoId=aluno('g1');
 dados.aguardandoDecisao.itens.push(it('p9','pedidoAulas','Rui Campos','Mais aulas · oferecer pacote','2026-10-19T08:00:00',{alunoId:aluno('p9')}));
 for(const i of dados.alunosParados.itens)i.alunoId=i.id;
 // Sem "Provas" no menu: a fila da prova abre a ficha mesmo assim.
 const {ctx,idas}=contexto(['visao-geral','para-resolver','alunos','liberacoes','agenda','verificacoes','mensagens','sit'],{servico:{indicadoresRecepcao:async()=>dados},abrirAula:id=>id==='g1'});
 const host=new No('section');await montarParaResolver(host,ctx);
 const clicar=(chave,n)=>{const b=todos(daLista(host,chave),'.ind-item-abrir');for(let k=0;k<n;k++)b[k].click();};
 clicar('filaProvaPratica',3);clicar('examesVencendo',2);clicar('conversasAguardando',1);clicar('alunosParados',2);
 // 07/12/2026 (indicadores): a conversa abre o chat daquele aluno (iniciarConversa), não a ficha.
 assert.deepEqual(idas.splice(0),[['ficha','al-t1','provas'],['ficha','al-t2','provas'],['ficha','al-t3','provas'],['ficha','al-e1','etapas',{bloco:'exames'}],['ficha','al-e2','etapas',{bloco:'exames'}],
  ['conversa','al-cv2','Pedro Nunes'],['ficha','m2','creditos'],['ficha','m3','creditos']]);
 // 07/12/2026 (indicadores): a antecipação não abre a ficha (a unidade do horário pode ser a da pista): vai para a tela de
 // Antecipação, que este menu não tem. 15/12/2026: o cadastro rola até o Contrato e o atestado abre a solicitação em
 // Verificações (Pendentes).
 clicar('aguardandoDecisao',3);
 assert.deepEqual(idas.splice(0),[['ficha','al-a1','cadastro',{bloco:'contrato'}],['abrir','verificacoes',{aba:'pendentes',solicitacaoId:'s1'}]]);
 // A aula recusada abre os detalhes; o carro e o instrutor, a agenda.
 clicar('aulasEmRisco',3);
 assert.deepEqual(idas.splice(0),[['abrir','agenda'],['aula','g1'],['abrir','agenda']]);
 // Sem Mensagens nem Verificações no menu: o pedido de mais aulas na aba Aulas; o atestado na aba Atestados quando o
 // serviço tem a leitura.
 const d2=structuredClone(dados);d2.aguardandoDecisao.itens=[d2.aguardandoDecisao.itens[3],d2.aguardandoDecisao.itens[1]];
 const c2=contexto(['agenda'],{servico:{indicadoresRecepcao:async()=>d2,atestadosDoAluno:async()=>[]}}),h2=new No('section');await montarParaResolver(h2,c2.ctx);
 for(const b of todos(buscar(h2,'[data-ind-lista="aguardandoDecisao"]'),'.ind-item-abrir'))b.click();
 assert.deepEqual(c2.idas,[['ficha','al-p9','creditos'],['ficha','al-s1','atestados']]);
 // Os dados fictícios do laboratório trazem o alunoId nos itens de aluno e null no carro.
 const L=await import('../dev/indicadoresLocal.js'),rec=L.indicadoresRecepcaoLocal();
 for(const chave of ['aguardandoDecisao','alunosParados','conversasAguardando','filaProvaPratica','examesVencendo'])assert.ok(rec[chave].itens.every(i=>i.alunoId),chave);
 assert.equal(rec.aulasEmRisco.itens[0].alunoId,null);
 assert.ok(L.indicadoresUnidadeLocal().paraResolver.aguardandoDecisao.itens.every(i=>i.alunoId));
});

// 07/12/2026 (indicadores): a ficha (GET alunos/{id}) pede a tela de Alunos (Ler) = "consultar". Um papel sem ela (com
// Acompanhamento, Atestados e Antecipações) segue para as telas de antes; a antecipação vai para a tela de Antecipação; a
// conversa sem Mensagens no menu não abre.
test('alunoId sem "consultar": a prova, o exame, o atestado e a antecipação seguem o destino de antes',async()=>{
 const dados=structuredClone(COMPLETO);
 for(const chave of ['aguardandoDecisao','conversasAguardando','filaProvaPratica','examesVencendo'])for(const i of dados[chave].itens)i.alunoId='al-'+i.id;
 const semAlunos={...recepcao,permissoes:recepcao.permissoes.filter(p=>p!=='consultar')};assert.ok(recepcao.permissoes.includes('consultar'));
 const {ctx,idas}=contexto(['visao-geral','para-resolver','provas','verificacoes','antecipacao','sit'],{servico:{indicadoresRecepcao:async()=>dados},identidade:semAlunos});
 const host=new No('section');await montarParaResolver(host,ctx);
 const clicar=chave=>{for(const b of todos(daLista(host,chave),'.ind-item-abrir'))b.click();};
 clicar('filaProvaPratica');clicar('aguardandoDecisao');
 // O cadastro iria para Alunos (fora deste menu): não abre nada, nem a ficha. 15/12/2026: o atestado abre a solicitação e
 // a antecipação, a linha do interesse (busca no aluno).
 const julia=['abrir','antecipacao',{busca:'Júlia Ramos',interesseId:'i1'}];
 assert.deepEqual(idas.splice(0),[['abrir','provas'],['abrir','provas'],['abrir','provas'],['abrir','verificacoes',{aba:'pendentes',solicitacaoId:'s1'}],julia]);
 // O exame não tem tela de antes; a conversa, sem Mensagens no menu, também não abre.
 assert.equal(todos(daLista(host,'examesVencendo'),'.ind-item-abrir').length,0);assert.equal(todos(daLista(host,'conversasAguardando'),'.ind-item-abrir').length,0);
 // Com "consultar" e a tela de Antecipação no menu: a antecipação continua indo para ela.
 const c2=contexto(['antecipacao','mensagens'],{servico:{indicadoresRecepcao:async()=>dados}}),h2=new No('section');await montarParaResolver(h2,c2.ctx);
 todos(buscar(h2,'[data-ind-lista="aguardandoDecisao"]'),'.ind-item-abrir')[2].click();
 for(const b of todos(buscar(h2,'[data-ind-lista="conversasAguardando"]'),'.ind-item-abrir'))b.click();
 assert.deepEqual(c2.idas,[julia,['conversa','al-cv2','Pedro Nunes']]);
 // Sem alunoId, a conversa vai para Mensagens, como antes.
 const d3=structuredClone(COMPLETO),c3=contexto(['mensagens'],{servico:{indicadoresRecepcao:async()=>d3}}),h3=new No('section');await montarParaResolver(h3,c3.ctx);
 buscar(buscar(h3,'[data-ind-lista="conversasAguardando"]'),'.ind-item-abrir').click();
 assert.deepEqual(c3.idas,[['abrir','mensagens']]);
});

test('sem nenhuma lista liberada: um aviso curto; rota ausente: indisponível',async()=>{
 const vazio=Object.fromEntries(LISTAS_RECEPCAO.map(l=>[l.chave,null]));
 const host=new No('section');await montarParaResolver(host,{servico:{indicadoresRecepcao:async()=>vazio},agora:AGORA});
 assert.equal(listas(host).length,0);assert.equal(buscar(host,'[data-ind-vazio]').textContent,'Sem listas para este acesso.');
 const sem=new No('section'),api=await montarParaResolver(sem,{servico:{indicadoresRecepcao:async()=>null}});
 assert.equal(api.raiz.dataset.indEstado,'indisponivel');
 // Sem o menu (laboratório) e sem as idas: as listas aparecem, sem "Ver todos" e sem linha clicável.
 const lab=new No('section');await montarParaResolver(lab,{servico:{indicadoresRecepcao:async()=>({...structuredClone(COMPLETO),minhaConversao:MINHA})},agora:AGORA});
 assert.equal(listas(lab).length,7);assert.equal(todos(lab,'.ind-lista-ver').length,0);assert.equal(todos(lab,'.ind-item-abrir').length,0);
 // 15/12/2026: nem o título, nem o número, nem os cartões viram clique morto.
 assert.equal(todos(lab,'[data-ind-abrir-lista]').length,0);assert.equal(todos(lab,'.ind-num').length,4);assert.equal(todos(lab,'[data-ind-abre]').length,0);
});

// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): com as idas de
// idasUnidade.js no ctx, cada clique chega já filtrado, no registro e no bloco certos.
const MINHA={conversao:{valor:50,anterior:40,variacao:10,formato:'percentual',sentido:'maior',meta:null,status:null,dica:'6 de 12 pedidos.'},atendidos:12,convertidos:6,aulasVendidas:72,medianaHorasUteisRetorno:2};
// As opções da busca de alunos da feature/agia (nivel-1-operador/js/buscaAlunos.js no commit 3d35996, que ainda não está
// nesta branch): STATUS_DO_ALUNO, ETAPAS_DA_BUSCA, SITUACOES_DOS_EXAMES (exames e psicológico), SITUACOES_DAS_AULAS,
// SITUACOES_DO_AGENDAMENTO, HABILITACAO_PARA_AGENDAR e SITUACOES_DO_CONTRATO.
const EXAMES_AGIA=['Em dia','Pendente','Vencido','Reprovado'];
const OPCOES_AGIA=Object.freeze({status:['Ativo','Inativo','Incompleto','Bloqueio administrativo'],
 etapa:['Exames médicos','Avaliação psicológica','Prova teórica','Aulas práticas','Prova prática','Habilitado'],exames:EXAMES_AGIA,psicologico:EXAMES_AGIA,
 aulas:['Sem aulas contratadas','Com saldo para agendar','Todas agendadas','Concluídas'],agendamento:['Parado','Com aula marcada','Sem aula marcada'],
 liberacao:['Não elegível','Pendente','Pedido','Liberado'],contrato:['Vencendo em 60 dias','Vencido']});
const MENU=['visao-geral','para-resolver','alunos','liberacoes','agenda','provas','verificacoes','antecipacao','mensagens','sit'];

test('idas: os 4 cartões de "Minha conversão" abrem os pedidos de aulas em Mensagens (botão acessível)',async()=>{
 const {ctx,idas}=contexto(MENU,{servico:{indicadoresRecepcao:async()=>({...structuredClone(COMPLETO),minhaConversao:MINHA})},novas:true});
 const host=new No('section');await montarParaResolver(host,ctx);
 const cartoes=todos(host,'.ind-num');assert.deepEqual(cartoes.map(c=>c.dataset.indNumero),['minhaConversao','pedidosAtendidos','aulasVendidas','tempoRetorno']);
 for(const c of cartoes){assert.equal(c.getAttribute('role'),'button');assert.equal(c.tabIndex,0);assert.ok(c.classList.contains('ind-abre'));
  assert.match(c.getAttribute('aria-label'),/\. Abrir os pedidos de aulas em Mensagens$/);assert.ok(c.title.length>5);c.click();}
 // 15/12/2026 (revisão): o aria-label toma o lugar do conteúdo no leitor de tela: leva o rótulo, o valor e o extra.
 assert.deepEqual(cartoes.map(c=>c.getAttribute('aria-label').replace(/\. Abrir.*$/,'')),
  ['Minha conversão · 30 dias: 50%, '+buscar(cartoes[0],'.ind-num-linha').textContent,'Pedidos atendidos: 12, 6 viraram compra','Aulas vendidas: 72','Tempo de retorno: '+buscar(cartoes[3],'.ind-num-val').textContent]);
 cartoes[0].onkeydown({key:'Enter'});cartoes[1].onkeydown({key:' '});cartoes[2].onkeydown({key:'a'});
 assert.deepEqual(idas,Array(6).fill(['abrir','mensagens',{filtro:'Pedidos de aulas'}]));
 assert.doesNotMatch(host.textContent,/abrir os pedidos/);
 // Sem Mensagens no menu: os cartões ficam como texto.
 const c2=contexto(['alunos'],{servico:{indicadoresRecepcao:async()=>({...structuredClone(COMPLETO),minhaConversao:MINHA})},novas:true}),h2=new No('section');await montarParaResolver(h2,c2.ctx);
 assert.equal(todos(h2,'[data-ind-abre]').length,0);
});

test('idas: aulas em risco (realocar, agenda do instrutor em "Aguardando aceite", agenda no dia) e o "Ver todos" no dia',async()=>{
 const dados=structuredClone(COMPLETO);
 dados.aulasEmRisco.itens=[dados.aulasEmRisco.itens[0],it('b2','instrutor','Carla Dias','Sem aceite · cobrar o instrutor','2026-10-20T10:00:00',{quantidade:2}),dados.aulasEmRisco.itens[2]];
 const {ctx,idas}=contexto(MENU,{servico:{indicadoresRecepcao:async()=>dados},novas:true});
 const host=new No('section');await montarParaResolver(host,ctx);
 const clicar=(chave,i)=>todos(daLista(host,chave),'.ind-item-abrir')[i].click();
 clicar('aulasEmRisco',0);clicar('aulasEmRisco',1);clicar('aulasEmRisco',2);
 assert.deepEqual(idas.splice(0),[['realocar',{veiculoId:'v1'}],['instrutor','b2',{data:'2026-10-20',status:3}],['realocar',{instrutorId:'b1'}]]);
 buscar(daLista(host,'aulasEmRisco'),'.ind-lista-ver').click();buscar(daLista(host,'aulasEmRisco'),'[data-ind-abrir-lista="numero"]').click();
 assert.deepEqual(idas.splice(0),[['dia','2026-10-19'],['dia','2026-10-19']]);
 // A aula que não está nos dados da tela: a agenda no dia dela. Sem o realocar: o carro na agenda no dia e o instrutor
 // na agenda dele (sem a agenda dele, no dia). O alerta no checklist abre o veículo, quando a tela tem a ida.
 const d2=structuredClone(COMPLETO);
 d2.aulasEmRisco.itens=[it('g9','aula','Rui Campos','Recusada · escolher instrutor','2026-10-21T09:00:00'),it('v3','veiculo','ABC1D23','Alerta no checklist · liberar ou trocar','2026-10-22T08:00:00'),it('b1','instrutor','Bruno Alves','CNH vencida · trocar instrutor','2026-10-22T09:00:00')];
 const c2=contexto(MENU,{servico:{indicadoresRecepcao:async()=>d2},novas:true,realocar:false,abrirAula:()=>false,abrirInstrutor:()=>false}),h2=new No('section');await montarParaResolver(h2,c2.ctx);
 for(const b of todos(buscar(h2,'[data-ind-lista="aulasEmRisco"]'),'.ind-item-abrir'))b.click();
 assert.deepEqual(c2.idas,[['aula','g9'],['dia','2026-10-21'],['dia','2026-10-22'],['instrutor','b1',{data:'2026-10-22'}],['dia','2026-10-22']]);
 c2.idas.length=0;c2.ctx.abrirVeiculo=id=>{c2.idas.push(['veiculo',id]);return true;};
 todos(buscar(h2,'[data-ind-lista="aulasEmRisco"]'),'.ind-item-abrir')[1].click();assert.deepEqual(c2.idas,[['veiculo','v3']]);
});

test('idas: aguardando decisão (cada tipo no seu registro) e o "Ver todos" na tela filtrada do 1º',async()=>{
 const itens=[it('a1','cadastro','Ana Lima','Cadastro · validar','2026-10-17T09:00:00'),it('l1','liberacao','Lia Prado','Liberação · liberar a agenda','2026-10-17T10:00:00'),
  it('p1','pedidoAulas','Rui Campos','Mais aulas · oferecer pacote','2026-10-18T08:00:00',{alunoId:'al-rui'}),it('p2','pedidoAulas','Carlos Souza','Adiantar aulas · procurar horário','2026-10-18T09:00:00',{alunoId:'al-carlos'}),
  it('s1','atestado','Caio Reis','Atestado · analisar','2026-10-18T10:00:00',{alunoId:'al-caio'}),it('i1','antecipacao','Júlia Ramos','Quer 22/10 09:00 · contatar','2026-10-19T07:00:00',{alunoId:'al-julia'})];
 const montar=async(lista,menu=MENU)=>{const d=structuredClone(COMPLETO);d.aguardandoDecisao={total:lista.length,maisAntigoEm:lista[0].em,itens:lista};
  const c=contexto(menu,{servico:{indicadoresRecepcao:async()=>d},novas:true}),h=new No('section');await montarParaResolver(h,c.ctx);return {...c,lista:buscar(h,'[data-ind-lista="aguardandoDecisao"]')};};
 // Cada item (3 por vez na tela).
 const registros=[];
 for(let k=0;k<itens.length;k+=3){const m=await montar(itens.slice(k,k+3));for(const b of todos(m.lista,'.ind-item-abrir'))b.click();registros.push(...m.idas);}
 assert.deepEqual(registros,[['ficha','a1','cadastro',{bloco:'contrato'}],['ficha','l1','creditos',{bloco:'faixaLiberacao'}],['conversa','al-rui','Rui Campos'],
  ['abrir','antecipacao',{aba:'pedidos',busca:'Carlos Souza',interesseId:'p2'}],['abrir','verificacoes',{aba:'pendentes',solicitacaoId:'s1'}],
  ['abrir','antecipacao',{busca:'Júlia Ramos',interesseId:'i1'}]]);
 // "Ver todos", título e número: a tela do tipo do 1º item, já filtrada.
 const verDe=async(i,menu)=>{const m=await montar([i],menu);buscar(m.lista,'.ind-lista-ver').click();buscar(m.lista,'[data-ind-abrir-lista="titulo"]').click();
  assert.deepEqual(m.idas[0],m.idas[1]);return m.idas[0];};
 const telas=[];for(const i of itens)telas.push(await verDe(i));
 assert.deepEqual(telas,[['alunos',{status:'Incompleto',rotulo:'Cadastros incompletos'}],['abrir','liberacoes',{visao:'pedidos'}],['abrir','mensagens',{filtro:'Pedidos de aulas'}],
  ['abrir','antecipacao',{aba:'pedidos'}],['abrir','verificacoes',{aba:'pendentes'}],['abrir','antecipacao',{aba:'liberados'}]]);
 // Sem a Antecipação no menu, o "Adiantar aulas" cai nos pedidos de aulas de Mensagens; o 1º sem tela passa a vez.
 assert.deepEqual(await verDe(itens[3],['mensagens']),['abrir','mensagens',{filtro:'Pedidos de aulas'}]);
 const m=await montar([itens[5],itens[4]],['verificacoes']);buscar(m.lista,'.ind-lista-ver').click();assert.deepEqual(m.idas,[['abrir','verificacoes',{aba:'pendentes'}]]);
});

test('idas: as listas de alunos abrem Alunos já filtrada; o exame rola até os exames; o SIT no dia, só as pendentes',async()=>{
 const dados=structuredClone(COMPLETO);for(const i of dados.examesVencendo.itens)i.alunoId='al-'+i.id;
 dados.contratosVencendo=lista(1,[it('c1','contrato','Bruno Teixeira','Saldo 6 · ritmo 2','2026-10-28T00:00:00',{alunoId:'al-bruno'})]);
 const {ctx,idas}=contexto(MENU,{servico:{indicadoresRecepcao:async()=>dados},novas:true});
 const host=new No('section');await montarParaResolver(host,ctx);
 for(const chave of ['alunosParados','contratosVencendo','filaProvaPratica','examesVencendo'])buscar(daLista(host,chave),'[data-ind-abrir-lista="titulo"]').click();
 assert.deepEqual(idas.splice(0),[['alunos',FILTROS_ALUNOS.alunosParados],['alunos',FILTROS_ALUNOS.contratosVencendo],['alunos',FILTROS_ALUNOS.filaProvaPratica],['alunos',FILTROS_ALUNOS.examesVencendo]]);
 assert.deepEqual(FILTROS_ALUNOS.alunosParados,{agendamento:'Parado',aulas:'Com saldo para agendar',rotulo:'Parados com saldo'});
 assert.equal(FILTROS_ALUNOS.filaProvaPratica.etapa,'Prova prática');
 // As chaves são só as da busca de alunos (CHAVES_FILTRO_ALUNOS).
 const {CHAVES_FILTRO_ALUNOS}=await import('../nivel-1-operador/js/components/idasUnidade.js');
 for(const f of Object.values(FILTROS_ALUNOS))for(const k of Object.keys(f))assert.ok(CHAVES_FILTRO_ALUNOS.includes(k),k);
 // 15/12/2026 (revisão): e cada valor é uma opção da busca da agia (o valor fora delas é descartado lá e o rótulo
 // ficaria numa lista sem filtro).
 for(const [nome,f] of Object.entries(FILTROS_ALUNOS))for(const [k,v] of Object.entries(f))if(OPCOES_AGIA[k])assert.ok(OPCOES_AGIA[k].includes(v),nome+'.'+k+'='+v);
 assert.deepEqual(FILTROS_ALUNOS.contratosVencendo,{contrato:'Vencendo em 60 dias',aulas:'Com saldo para agendar',rotulo:'Contratos vencendo com saldo'});
 const {FILTRO_CONTRATOS}=await import('../shared/components/indicadores/negocio.js');assert.deepEqual(FILTROS_ALUNOS.contratosVencendo,{...FILTRO_CONTRATOS},'o mesmo da Gerência');
 assert.deepEqual(FILTROS_ALUNOS.cadastro,{status:'Incompleto',rotulo:'Cadastros incompletos'});assert.deepEqual(FILTROS_ALUNOS.examesVencendo,{exames:'Vencido',rotulo:'Exames vencidos'});
 buscar(daLista(host,'examesVencendo'),'.ind-item-abrir').click();buscar(daLista(host,'contratosVencendo'),'.ind-item-abrir').click();
 buscar(daLista(host,'aulasSit'),'.ind-lista-ver').click();todos(daLista(host,'aulasSit'),'.ind-item-abrir')[1].click();
 assert.deepEqual(idas.splice(0),[['ficha','al-e1','etapas',{bloco:'exames'}],['ficha','al-bruno','creditos'],['abrir','sit',{dia:'2026-10-17',filtro:'pendentes'}],['abrir','sit',{dia:'2026-10-18',filtro:'pendentes'}]]);
 // Sem Alunos no menu: a fila da prova vai para Provas; as outras listas de alunos ficam sem "Ver todos" (e sem título clicável).
 const c2=contexto(['provas','sit'],{servico:{indicadoresRecepcao:async()=>dados},novas:true}),h2=new No('section');await montarParaResolver(h2,c2.ctx);
 buscar(buscar(h2,'[data-ind-lista="filaProvaPratica"]'),'.ind-lista-ver').click();assert.deepEqual(c2.idas,[['abrir','provas']]);
 for(const chave of ['alunosParados','contratosVencendo','examesVencendo'])assert.equal(todos(buscar(h2,'[data-ind-lista="'+chave+'"]'),'[data-ind-abrir-lista]').length,0,chave);
});
