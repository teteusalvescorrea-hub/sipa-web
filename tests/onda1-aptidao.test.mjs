// 07/12/2026 (Adriano 6.1, 7.2, 7.6 e 7.7): onda 1 (aptidão) no serviço da equipe: o status único, a LADV, a situação do
// contrato, desfazer a validação, revogar a liberação, a lista de pendências e o cadastro com convite e LADV.
// fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window={location:{hostname:'localhost',href:'http://localhost/nivel-1-operador/html/operador-cfc.html'}};
const guardado=new Map();
globalThis.sessionStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:decodeURIComponent(String(url)),metodo:init.method,corpo:init.body});
 const r=respostas.find(x=>x.quando(decodeURIComponent(String(url)),init.method));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});
const chamada=(metodo,trecho)=>chamadas.find(c=>c.metodo===metodo&&c.url.includes(trecho));
const {criarServicoAdministrativoIntegrado,mapaUnidades,adaptarAlunoEquipe,adaptarContratoAtualizado,ROTULO_MODALIDADE,daModalidade,daLadv}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');

const UNIDADES=[{id:'g-cobi',nome:'Cobilândia'},{id:'g-centro',nome:'Centro de Vila Velha'},{id:'g-sr',nome:'Unidade Santa Rita'}];
const u=mapaUnidades(UNIDADES);
const recepcao={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
const gerencia={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
const servico=op=>{chamadas.length=0;return criarServicoAdministrativoIntegrado(op,u);};
const dadosCadastro={nome:'Bruno Lima',cpf:'111.444.777-35',nascimento:'1999-05-05',tipoCnh:'1',dataContrato:'2026-01-10',km:'Vila Velha',telefone:'27988887777',email:'b@x.com',categoria:'B',tipoCambio:'manual',unidadeCarro:'Cobilândia',quantidadeCarro:'10',observacoes:'Pacote de balcão'};

test('adaptador: status único, LADV e situação do contrato como o back calcula; pendências também sem matrícula',()=>{
 const a=adaptarAlunoEquipe({id:'al1',nome:'Ana',cpf:'52998224725',
  matricula:{unidadeBase:{id:'g-cobi',nome:'Cobilândia'},contrato:{tipoCnh:{descricao:'CNH Brasil',valor:1},dataContrato:'2025-10-01',validadeContrato:'2026-09-30',km:{id:'g-centro',nome:'Centro de Vila Velha'},temArquivo:true,
   situacao:{descricao:'Vencido',valor:4},diasParaVencer:-68,aulasDepoisDoVencimento:2}},
  pendencias:['LADV','Contrato vencido em 30/09/2026','Liberação para agendamento'],situacaoLiberacao:{descricao:'Não elegível',valor:1},
  ladv:{situacao:{descricao:'Vencida',valor:5},validade:'2026-11-30',regular:false,arquivoId:'doc-9',arquivoEnviadoEm:'2026-06-01T13:00:00Z'}},u);
 assert.equal(a.situacaoLiberacao,'Não elegível');assert.equal(a.situacaoLiberacaoId,1);
 assert.deepEqual(a.ladv,{situacao:'Vencida',situacaoId:5,validade:'2026-11-30',regular:false,arquivoId:'doc-9',arquivoEnviadoEm:'2026-06-01T13:00:00Z'});
 assert.equal(a.contrato.situacao,'Vencido');assert.equal(a.contrato.situacaoId,4);assert.equal(a.contrato.diasParaVencer,-68);assert.equal(a.contrato.aulasDepoisDoVencimento,2);
 assert.equal(a.contrato.km,'Vila Velha');assert.equal(a.contrato.tipoCnh,'1');
 assert.deepEqual(a.pendencias,['LADV','Contrato vencido em 30/09/2026','Liberação para agendamento']);
 // Sem matrícula: as pendências vêm do back, o status é Não elegível e a LADV vem nula.
 const sem=adaptarAlunoEquipe({id:'al2',nome:'Bia',cpf:'12345678909',pendencias:['Sem matrícula nesta autoescola'],situacaoLiberacao:{descricao:'Não elegível',valor:1},ladv:null},u);
 assert.deepEqual(sem.pendencias,['Sem matrícula nesta autoescola']);assert.equal(sem.situacaoLiberacaoId,1);assert.equal(sem.ladv,null);assert.equal(sem.contrato,null);
 // Back antigo (sem os campos novos): nada quebra.
 const antigo=adaptarAlunoEquipe({id:'al3',nome:'Caio',cpf:'98765432100',matricula:{contrato:{tipoCnh:null,dataContrato:'2026-01-10'}}},u);
 assert.equal(antigo.situacaoLiberacao,'');assert.equal(antigo.situacaoLiberacaoId,0);assert.equal(antigo.ladv,null);
 assert.equal(antigo.contrato.situacao,'');assert.equal(antigo.contrato.diasParaVencer,null);assert.equal(antigo.contrato.aulasDepoisDoVencimento,0);
});

test('salvar contrato: devolve a validade, a situação e as aulas depois do novo vencimento (nada é cancelado)',async()=>{
 const s=servico(recepcao);
 respostas=[rota('PUT','alunos/al1/contrato',{validadeContrato:'2027-09-30',situacao:{descricao:'Vigente',valor:2},
  aulasDepoisDoVencimento:[{id:'ag1',dataHoraInicio:'2027-10-02T10:00:00',categoria:{descricao:'B',valor:2},status:{descricao:'Confirmada',valor:1}}]})];
 const r=await s.salvarContrato('al1',{tipoCnh:'2',dataContrato:'2026-10-01',km:'Cobilândia'});
 assert.deepEqual(r,{validadeContrato:'2027-09-30',situacao:'Vigente',aulasDepoisDoVencimento:[{id:'ag1',dataHoraInicio:'2027-10-02T10:00:00',categoria:'B',status:'Confirmada'}]});
 assert.deepEqual(JSON.parse(chamada('PUT','alunos/al1/contrato').corpo),{tipoCnhId:2,dataContrato:'2026-10-01',kmUnidadeId:'g-cobi'});
 assert.equal(chamadas.some(c=>/cancel/.test(c.url)),false);
 // Back antigo (204, sem corpo): lista vazia.
 assert.deepEqual(adaptarContratoAtualizado(null),{validadeContrato:'',situacao:'',aulasDepoisDoVencimento:[]});
});

test('desfazer validação e revogar liberação: só com a capacidade de correção e justificativa de 5 caracteres',async()=>{
 respostas=[rota('POST','alunos/al1/desfazer-validacao',undefined,204),rota('POST','alunos/al1/revogar-liberacao',undefined,204)];
 const r=servico(recepcao);
 await assert.rejects(r.desfazerValidacaoDoAluno('al1','Cadastro errado'),/Permissão insuficiente/);
 await assert.rejects(r.revogarLiberacaoDoAluno('al1','Cadastro errado'),/Permissão insuficiente/);
 assert.equal(chamadas.length,0);
 const g=servico(gerencia);
 await assert.rejects(g.desfazerValidacaoDoAluno('al1','abc'),/Informe a justificativa \(5 a 2000 caracteres\)\./);
 await assert.rejects(g.revogarLiberacaoDoAluno('al1','  '),/Informe a justificativa/);
 await assert.rejects(g.revogarLiberacaoDoAluno('al1','x'.repeat(2001)),/5 a 2000/);
 assert.equal(chamadas.length,0);
 await g.desfazerValidacaoDoAluno('al1','  Validado por engano  ');
 assert.deepEqual(JSON.parse(chamada('POST','alunos/al1/desfazer-validacao').corpo),{justificativa:'Validado por engano'});
 await g.revogarLiberacaoDoAluno('al1','LADV vencida');
 assert.deepEqual(JSON.parse(chamada('POST','alunos/al1/revogar-liberacao').corpo),{justificativa:'LADV vencida'});
});

test('pendências dos alunos: GET com só os filtros preenchidos (unidade pelo Guid) e o DTO como veio',async()=>{
 const dto={total:1,contagens:[{tipo:{descricao:'Sem matrícula',valor:1},quantidade:0}],itens:[{alunoId:'al1',nome:'Ana',cpf:'52998224725',unidade:{id:'g-cobi',nome:'Cobilândia'},tipo:{descricao:'LADV ausente ou vencida',valor:7},detalhe:'LADV vencida',data:'2026-11-30',bloqueio:{descricao:'Novo bloqueio (desligado)',valor:2}}]};
 respostas=[rota('GET','/api/alunos/pendencias',dto)];
 const s=servico(recepcao);
 assert.deepEqual(await s.pendenciasDosAlunos({unidade:'Cobilândia',tipo:7,busca:'',pagina:1,tamanho:10}),dto);
 assert.match(chamadas.at(-1).url,/\/api\/alunos\/pendencias\?unidadeId=g-cobi&tipo=7&pagina=1&tamanho=10$/);
 await s.pendenciasDosAlunos();assert.match(chamadas.at(-1).url,/\/api\/alunos\/pendencias$/);
});

test('cadastro: manda a LADV e anexa o arquivo; convite devolve conviteId sem senha; aluno da casa volta habilitado',async()=>{
 respostas=[rota('POST','alunos/pela-autoescola',{conviteId:'cv1'},202)];
 let s=servico(recepcao);
 const convite=await s.cadastrar({...dadosCadastro,ladvSituacao:'Aprovada',ladvValidade:'2027-12-01'},'chave-cv');
 assert.equal(convite.conviteId,'cv1');assert.equal(convite.habilitado,false);assert.equal(convite.senhaProvisoria,undefined);assert.equal(convite.id,undefined);
 const corpo=JSON.parse(chamada('POST','pela-autoescola').corpo);
 assert.equal(corpo.tipoCnhId,1);assert.equal(corpo.dataContrato,'2026-01-10');assert.equal(corpo.kmUnidadeId,'g-centro');
 assert.equal(corpo.ladv.situacaoId,2);assert.equal(corpo.ladv.validade,'2027-12-01');assert.equal(corpo.ladv.fonte,'Cadastro no balcão');assert.match(corpo.ladv.data,/^\d{4}-\d{2}-\d{2}$/);
 // 200 {id}: o aluno já era da casa e foi habilitado nesta unidade; o arquivo da LADV sobe como categoria 3, só dele.
 respostas=[rota('POST','alunos/pela-autoescola',{id:'al7'}),rota('POST','alunos/al7/documentos',{id:'doc1'},201)];
 s=servico(recepcao);
 const arquivo=new File(['%PDF-1.4'],'ladv.pdf',{type:'application/pdf'});
 const casa=await s.cadastrar({...dadosCadastro,ladvSituacao:'Pendente',ladvArquivo:arquivo},'chave-casa');
 assert.equal(casa.habilitado,true);assert.equal(casa.conviteId,null);assert.equal(casa.id,'al7');assert.equal(casa.avisoLadv,'');
 assert.equal(JSON.parse(chamada('POST','pela-autoescola').corpo).ladv.situacaoId,1);
 const anexo=chamada('POST','alunos/al7/documentos').corpo;
 assert.equal(anexo.get('categoria'),'3');assert.equal(anexo.get('paraTodos'),'false');assert.equal(anexo.get('arquivo').name,'ladv.pdf');
 // A falha no anexo não desfaz o cadastro: vira o aviso da LADV.
 respostas=[rota('POST','alunos/pela-autoescola',{id:'al8',senhaProvisoria:'Xy7-provisoria'},201),rota('POST','alunos/al8/documentos',{erros:[{mensagem:'A LADV é de um aluno só.'}]},400)];
 s=servico(recepcao);
 const novo=await s.cadastrar({...dadosCadastro,ladvArquivo:arquivo},'chave-novo');
 assert.equal(novo.habilitado,false);assert.equal(novo.senhaProvisoria,'Xy7-provisoria');assert.match(novo.avisoLadv,/^O cadastro foi criado, mas a LADV não foi anexada: /);
 // Sem LADV informada, o corpo não leva a chave.
 assert.equal('ladv' in JSON.parse(chamada('POST','pela-autoescola').corpo),false);
});

test('verificar: a LADV recusa "Vencido" e "Não se aplica" e a aprovada exige a validade, antes da API',async()=>{
 respostas=[rota('PUT','alunos/al1/exames',undefined,204)];
 const s=servico(recepcao);
 await assert.rejects(s.verificar('al1','ladv',{status:'Vencido',data:'2026-12-01',fonte:'Detran'}),/A LADV vencida se corrige com a nova validade\./);
 await assert.rejects(s.verificar('al1','ladv',{status:'Não se aplica',data:'2026-12-01',fonte:'Detran'}),/não aceita "Não se aplica"/);
 await assert.rejects(s.verificar('al1','ladv',{status:'Aprovado',data:'2026-12-01',validade:'',fonte:'Detran'}),/Informe a validade da LADV aprovada\./);
 assert.equal(chamadas.length,0);
 await s.verificar('al1','ladv',{status:'Aprovado',data:'2026-12-01',validade:'2027-12-01',fonte:'Detran'});
 assert.deepEqual(JSON.parse(chamada('PUT','alunos/al1/exames').corpo),{ladv:{situacaoId:2,data:'2026-12-01',validade:'2027-12-01',fonte:'Detran'}});
});

test('modalidade de ingresso e LADV: rótulo e filtros da lista',()=>{
 assert.equal(ROTULO_MODALIDADE,'Modalidade de ingresso');
 const com={contrato:{tipoCnh:'2'}},sem={contrato:{tipoCnh:''}},semContrato={contrato:null};
 assert.equal(daModalidade(com,''),true);assert.equal(daModalidade(semContrato,''),true);
 assert.equal(daModalidade(com,'2'),true);assert.equal(daModalidade(com,'1'),false);
 assert.equal(daModalidade(sem,'sem'),true);assert.equal(daModalidade(com,'sem'),false);assert.equal(daModalidade(semContrato,'sem'),false);
 const ladv=id=>({ladv:{situacaoId:id}});
 assert.deepEqual([1,2,3,4,5,6,7].filter(id=>daLadv(ladv(id),'regular')),[3,7]);
 assert.deepEqual([1,2,3,4,5,6,7].filter(id=>daLadv(ladv(id),'vencida')),[5]);
 assert.deepEqual([1,2,3,4,5,6,7].filter(id=>daLadv(ladv(id),'sem-validade')),[4]);
 assert.deepEqual([1,2,3,4,5,6,7].filter(id=>daLadv(ladv(id),'nao-informada')),[1,2,6]);
 assert.equal(daLadv({ladv:null},''),true);assert.equal(daLadv({ladv:null},'regular'),false);
});
