// Painéis da equipe (ADM 1, 2 e 3) com a API (contrato 3.3 a 3.5 do plano).
// fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.window={location:{hostname:'localhost',href:'http://localhost/nivel-3-master/html/master.html'}};
const guardado=new Map();
globalThis.sessionStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:decodeURIComponent(String(url)),metodo:init.method,cabecalhos:init.headers||{},corpo:init.body});
 const r=respostas.find(x=>x.quando(decodeURIComponent(String(url)),init.method));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});
const corpoDe=trecho=>JSON.parse(chamadas.find(c=>c.url.includes(trecho)&&c.metodo!=='GET').corpo);
const {carregarIdentidadeEquipe,criarServicoAdministrativoIntegrado,capacidadesDoMembro,mapaUnidades,adaptarRecursos}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {hojeBrasil,somarDias}=await import('../shared/js/calendario.js');

const UNIDADES=[{id:'g-cobi',nome:'Cobilândia'},{id:'g-centro',nome:'Centro de Vila Velha'},{id:'g-sr',nome:'Unidade Santa Rita'}];
const amanha=somarDias(hojeBrasil(),2),ontem=somarDias(hojeBrasil(),-1);
const alunoApi={id:'al1',nome:'Ana Souza',cpf:'52998224725',email:'ana@x.com',telefone:'27999990000',dataNascimento:'2000-01-01',categoriasPretendidas:[{valor:1,descricao:'A'},{valor:2,descricao:'B'}],
 matricula:{unidadeBase:{id:'g-cobi',nome:'Cobilândia'},unidadeCarro:{id:'g-cobi',nome:'Cobilândia'},tipoCambio:{valor:1,descricao:'Manual'}},situacaoCadastral:'Pendente',acesso:{possuiConta:true,deveTrocarSenha:true}};
const vinculoApi={id:'vin1',motoristaId:'m1',motoristaNome:'Instrutor Um',motoristaCpf:'11144477735',motoristaCategorias:[{valor:2}],cnhVencida:false,credenciamentoVencido:false,
 unidades:[{id:'g-cobi',nome:'Cobilândia'}],horarioAlmoco:'12:00/13:00',jornada:{inicio:'07:00',fim:'18:00'},veiculos:[{id:'v1',modelo:'Onix',placa:'ABC1D23',categoria:{valor:2},tipoCambio:{valor:1}}]};
const aulaApi=(extra={})=>({id:'a1',alunoId:'al1',alunoNome:'Ana Souza',motoristaId:'m1',motoristaNome:'Instrutor Um',veiculoId:'v1',veiculoModelo:'Onix',categoria:{valor:2,descricao:'B'},status:{valor:1},dataHoraInicio:amanha+'T09:00:00',dataHoraFim:amanha+'T09:50:00',unidadeId:'g-cobi',unidade:'Cobilândia',...extra});
const leituras=()=>[rota('GET','/api/alunos?',[alunoApi]),rota('GET','/api/alunos',[alunoApi]),rota('GET','/api/vinculos',[vinculoApi]),rota('GET','/api/agendamentos?',[aulaApi(),aulaApi({id:'a2',status:{valor:7},dataHoraInicio:ontem+'T10:00:00',dataHoraFim:ontem+'T10:50:00'})])];
const telasGerencia=['alunos','agenda','motoristas','atestados','acompanhamento','antecipacoes','relatorios','decisao-atestados','correcoes'].map(alias=>({alias,le:true,cria:true,atualiza:true,remove:true}));

test('identidade: painel do papel, unidade por Guid e capacidades pelas telas (sem tela de N5 não vira Master)',async()=>{
 respostas=[rota('GET','equipe/me',{membroId:'eq1',nome:'Gerente',painel:{valor:2},unidades:[{id:'g-cobi',nome:'Cobilândia'}],telas:telasGerencia}),rota('GET','/api/unidades',UNIDADES)];
 const {identidade,unidades}=await carregarIdentidadeEquipe('gerencia');
 assert.equal(identidade.nivel,2);assert.equal(identidade.unidade,'Cobilândia');assert.deepEqual(identidade.unidades,['Cobilândia']);
 assert.equal(unidades.guid('Vila Velha'),'g-centro');assert.equal(unidades.chave('g-sr'),'Santa Rita');
 assert.ok(identidade.permissoes.includes('decidir-atestado'));assert.ok(!identidade.permissoes.includes('excluir-cadastro'));assert.ok(!identidade.permissoes.includes('gestao-acessos'));
 await assert.rejects(carregarIdentidadeEquipe('master'),/não possui acesso a este painel/);
 // 17/11/2026: consultar abre a conversa e a resposta (toda a equipe que vê a conversa responde).
 assert.deepEqual(capacidadesDoMembro({capacidades:['consultar','excluir-cadastro']},'operador'),['consultar','mensagens','responder-mensagem']);
});

// 13/11/2026: conta com várias unidades (fora o Master) atende uma por vez: a primeira, ou a escolhida no topo do painel.
test('identidade: Recepção com várias unidades começa na primeira e troca para a escolhida (só entre as dela)',async()=>{
 const me={membroId:'eq7',nome:'Central',painel:{valor:1},unidades:[{id:'g-sr',nome:'Unidade Santa Rita'},{id:'g-cobi',nome:'Cobilândia'}],telas:telasGerencia};
 respostas=[rota('GET','equipe/me',me),rota('GET','/api/unidades',UNIDADES)];
 let {identidade}=await carregarIdentidadeEquipe('operador');
 assert.deepEqual([identidade.unidade,identidade.unidades,identidade.unidadeConsulta],['Santa Rita',['Santa Rita','Cobilândia'],null]);
 ({identidade}=await carregarIdentidadeEquipe('operador',{unidadeEscolhida:'Cobilândia'}));assert.equal(identidade.unidade,'Cobilândia');
 ({identidade}=await carregarIdentidadeEquipe('operador',{unidadeEscolhida:'Vila Velha'}));assert.equal(identidade.unidade,'Santa Rita');
});

// 13/11/2026: ativar ou desativar instrutor é só do Master, num clique e sem justificativa.
test('situação do veículo: Master muda sem justificativa; Gerência é barrada antes da API',async()=>{
 const master={id:'eq1',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia','Vila Velha','Santa Rita'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('PUT','veiculos/v1/pela-autoescola',undefined,204),...leituras()];chamadas.length=0;
 await criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES)).situacaoRecurso('v1',false);
 const corpo=corpoDe('veiculos/v1/pela-autoescola');assert.equal(corpo.ativo,false);assert.equal(corpo.justificativa,null);assert.equal(corpo.placa,'ABC1D23');
 const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
 respostas=leituras();chamadas.length=0;
 await assert.rejects(criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES)).situacaoRecurso('v1',false),/Somente o Master/);
 assert.ok(!chamadas.some(c=>c.metodo==='PUT'));
});

test('situação do instrutor: Master muda sem justificativa; Gerência é barrada antes da API',async()=>{
 const master={id:'eq1',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia','Vila Velha','Santa Rita'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('PUT','motoristas/m1/pela-autoescola',undefined,204),...leituras()];chamadas.length=0;
 await criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES)).situacaoRecurso('m1',false);
 const corpo=corpoDe('motoristas/m1/pela-autoescola');assert.equal(corpo.ativo,false);assert.equal(corpo.justificativa,null);
 const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
 respostas=leituras();chamadas.length=0;
 await assert.rejects(criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES)).situacaoRecurso('m1',false),/Somente o Master/);
 assert.ok(!chamadas.some(c=>c.metodo==='PUT'));
});

// 13/11/2026: o "Meu perfil" editável do Master (dados, CPF de acesso e foto).
test('meu perfil: lê CPF e foto do /me e salva nome, e-mail, telefone e CPF (vazio tira o CPF)',async()=>{
 const master={id:'eq1',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('GET','equipe/me',{membroId:'eq1',nome:'Master SIPA',email:'master@x.com',telefone:null,cpf:'17825035798',temFoto:true}),rota('PUT','equipe/me',undefined,204)];chamadas.length=0;
 const s=criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES));
 assert.deepEqual(await s.meuPerfil(),{nome:'Master SIPA',email:'master@x.com',telefone:'',cpf:'17825035798',temFoto:true,emailConfirmado:true});
 await s.salvarMeuPerfil({nome:' Adriano Souza ',email:'novo@x.com',telefone:'(27) 99999-0000',cpf:'',senhaAtual:'1234'});
 assert.deepEqual(corpoDe('equipe/me'),{nome:'Adriano Souza',telefone:'27999990000',email:'novo@x.com',senhaAtual:'1234',cpf:''});
 await assert.rejects(s.definirMinhaFoto(new Blob(['x'],{type:'application/pdf'})),/JPG ou PNG/);
});

// 16/11/2026: a Central de agendamento não tem a tela Atestados; o 403 da lista de atestados não pode derrubar o painel.
test('leitura: papel sem Atestados (403 na lista de atestados) abre o painel sem atestados',async()=>{
 const op={id:'eq1',nome:'Central',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
 respostas=[rota('GET','solicitacoes-medicas',{titulo:'Acesso negado.',detalhe:'Seu papel não tem acesso a esta ação.'},403),...leituras()];chamadas.length=0;
 const d=await criarServicoAdministrativoIntegrado(op,mapaUnidades(UNIDADES)).consultar();
 assert.ok(chamadas.some(c=>c.url.includes('solicitacoes-medicas')));
 assert.equal(d.alunos[0].nome,'Ana Souza');assert.ok(d.aulas.length>0);assert.ok(d.aulas.every(a=>!a.solicitacaoMedica));
});

test('leitura: aluno AB com unidade da API, instrutor e veículo do vínculo, status 7 como cancelada com crédito retido',async()=>{
 const op={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
 respostas=leituras();chamadas.length=0;
 const s=criarServicoAdministrativoIntegrado(op,mapaUnidades(UNIDADES)),d=await s.consultar();
 const a=d.alunos[0];assert.equal(a.categoria,'AB');assert.equal(a.unidadePrincipal,'Cobilândia');assert.equal(a.tipoCambio,'manual');
 assert.deepEqual(d.recursos.map(r=>[r.id,r.tipo,r.unidade]),[['m1','Instrutores','Cobilândia'],['v1','Veículos','Cobilândia']]);
 assert.equal(d.recursos[0].horarioAlmoco,'12:00/13:00');assert.equal(d.recursos[0].ativo,true);
 const cancelada=d.aulas.find(x=>x.id==='a2');assert.equal(cancelada.status,2);assert.equal(cancelada.statusApi,7);assert.equal(cancelada.cancelamento.credito,'retido');
 assert.equal(d.aulas.find(x=>x.id==='a1').inicio,'09:00');
 assert.ok(chamadas.some(c=>c.url.includes('/api/agendamentos?')&&c.url.includes('status=7')));
 respostas=[rota('GET','/api/alunos/al1/provas',[{tipo:{valor:1},tentativas:[{id:'t1',ordem:1,status:{valor:2},data:amanha}]}]),rota('GET','/api/alunos/al1',{...alunoApi,saldos:[{categoria:{valor:2},contratadas:10,disponiveis:8}]}),...leituras()];
 const f=await s.ficha('al1');assert.equal(f.aluno.creditos.B.disponiveis,8);assert.equal(f.tentativas[0].status,'Agendado');assert.equal(f.aulas.length,2);
});

test('comandos da Recepção: agenda, cancela e marca falta pela API; cadastro e redefinição devolvem a senha do servidor',async()=>{
 const op={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
 respostas=[rota('POST','agendamentos/pela-equipe',{ids:['n1']},201),rota('POST','/cancelar',{},200),rota('POST','marcar-falta',undefined,204),
  rota('POST','alunos/pela-autoescola',{id:'al2',senhaProvisoria:'Xy7-provisoria'},201),rota('POST','redefinir-acesso',{senhaProvisoria:'Nova-9876'}),...leituras()];
 const s=criarServicoAdministrativoIntegrado(op,mapaUnidades(UNIDADES));chamadas.length=0;
 await s.agendar({alunoId:'al1',categoria:'B',data:amanha,inicio:'10:00',instrutorId:'m1',veiculoId:'v1'});
 const post=chamadas.find(c=>c.url.includes('pela-equipe'));assert.ok(post.cabecalhos['Idempotency-Key']);
 assert.deepEqual(JSON.parse(post.corpo),{alunoId:'al1',categoria:2,aulas:[{dataHoraInicio:amanha+'T10:00:00',motoristaId:'m1',veiculoId:'v1'}]});
 await s.cancelarAula('a1',{motivo:'Motivos de saúde',observacoes:'Aluno ligou',aceitarConsequencias:true});
 assert.deepEqual(corpoDe('/agendamentos/a1/cancelar'),{motivoCancelamentoId:5,observacoes:'Aluno ligou',aceitarConsequencias:true});
 await s.registrarFrequencia('a2',6,'Aluno não compareceu');assert.deepEqual(corpoDe('a2/marcar-falta'),{motivo:'Aluno não compareceu'});
 await assert.rejects(s.registrarFrequencia('a2',6,'x'),/motivo/);
 const criado=await s.cadastrar({nome:'Bruno Lima',cpf:'111.444.777-35',nascimento:'1999-05-05',tipoCnh:'1',dataContrato:'2026-01-10',km:'Vila Velha',telefone:'27988887777',email:'b@x.com',categoria:'B',tipoCambio:'manual',unidadeCarro:'Cobilândia',quantidadeCarro:'10',observacoes:'Pacote de balcão'},'chave-1');
 assert.equal(criado.senhaProvisoria,'Xy7-provisoria');
 // 07/12/2026 (Adriano 7.2): conta nova (201 com senha) não é convite nem aluno já da casa; sem LADV informada, o corpo
 // continua só com a modalidade (tipoCnhId), a data do contrato e o KM, sem a chave "ladv".
 assert.equal(criado.conviteId,null);assert.equal(criado.habilitado,false);assert.equal(criado.avisoLadv,'');
 const cad=chamadas.find(c=>c.url.includes('pela-autoescola'));assert.equal(cad.cabecalhos['Idempotency-Key'],'chave-1');
 assert.deepEqual(JSON.parse(cad.corpo),{nome:'Bruno Lima',cpf:'11144477735',dataNascimento:'1999-05-05',email:'b@x.com',telefone:'27988887777',categorias:[2],unidadeId:'g-cobi',unidadeCarroId:'g-cobi',tipoCnhId:1,dataContrato:'2026-01-10',kmUnidadeId:'g-centro',tipoCambioId:1,observacoes:'Pacote de balcão',aulas:[{categoria:2,quantidade:10}]});
 const r=await s.redefinirSenhaAluno('al1',{justificativa:'Aluno esqueceu a senha'});assert.equal(r.senhaProvisoria,'Nova-9876');
 assert.deepEqual(corpoDe('alunos/al1/redefinir-acesso'),{justificativa:'Aluno esqueceu a senha'});
});

test('Gerência e Master: correção de atestado final, cancelamento excepcional, exclusão e acesso com senha gerada no servidor',async()=>{
 const op={id:'eq9',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidadeConsulta:null,unidades:['Cobilândia','Vila Velha','Santa Rita'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('GET','solicitacoes-medicas?',[{id:'s1',aulaIds:['a2'],status:{valor:3},categoria:{valor:2}}]),rota('POST','solicitacoes-medicas/s1/correcao',{}),rota('POST','cancelar-excepcional',{}),
  rota('DELETE','alunos/al1/cadastro',{modalidade:'logica'}),rota('GET','/api/equipe?',[{id:'eq2',nome:'Recepcionista',email:'r@x.com',painel:{valor:1},papel:{id:'p1'},unidades:[{id:'g-cobi'}],ativo:true}]),
  rota('GET','/api/equipe',[{id:'eq2',nome:'Recepcionista',email:'r@x.com',painel:{valor:1},papel:{id:'p1'},unidades:[{id:'g-cobi'}],ativo:true}]),rota('GET','/api/motoristas',[]),
  rota('POST','equipe/eq2/redefinir-acesso',{senhaProvisoria:'Servidor-123'}),...leituras()];
 const s=criarServicoAdministrativoIntegrado(op,mapaUnidades(UNIDADES));chamadas.length=0;
 await s.decidirAtestado('s1',{resultado:'rejeitado',justificativa:'Documento ilegível',confirmado:true,operacaoId:'op-12345678'});
 const correcao=chamadas.find(c=>c.url.includes('/correcao'));assert.equal(correcao.cabecalhos['Idempotency-Key'],'op-12345678');
 await s.cancelarExcepcional('a1',{motivo:'Ausência do instrutor',credito:'devolvido',justificativa:'Instrutor doente',confirmado:true});
 assert.deepEqual(corpoDe('cancelar-excepcional'),{motivoCancelamentoId:11,credito:'devolvido',justificativa:'Instrutor doente'});
 await s.excluirCadastro({tipo:'aluno',id:'al1',confirmado:true,justificativa:'Cadastro duplicado'});assert.deepEqual(corpoDe('alunos/al1/cadastro'),{justificativa:'Cadastro duplicado'});
 const contas=await s.consultarAcessos();assert.deepEqual(contas.map(c=>[c.id,c.perfil]),[['eq2','operador'],['al1','aluno']]);
 const r=await s.gerirAcesso({id:'eq2',acao:'redefinir',confirmado:true,justificativa:'Esqueceu a senha'});assert.equal(r.senhaProvisoria,'Servidor-123');
 assert.deepEqual(corpoDe('equipe/eq2/redefinir-acesso'),{justificativa:'Esqueceu a senha'});
 assert.equal(s.senhaPeloServidor,true);
 const est=await s.estado();assert.deepEqual(est.alunos.map(a=>a.id),['al1']);assert.equal(est.aulas.find(a=>a.id==='a2').solicitacaoMedica.status,'aprovado');
});

test('atestado de aula em outra unidade: a base do aluno recebe a solicitação mesmo sem a aula na lista de agendamentos',async()=>{
 respostas=[rota('GET','solicitacoes-medicas?',[{solicitacao:{id:'s9',alunoId:'al1',aulaIds:['a9'],status:{valor:1},categoria:{valor:2}},aluno:{id:'al1',nome:'Ana Souza'},aula:{id:'a9',dataHoraInicio:amanha+'T07:00:00',dataHoraFim:amanha+'T07:50:00',categoria:{valor:2},status:{valor:2},unidadeId:'g-centro',unidade:'Centro de Vila Velha',motoristaNome:'Instrutor do Centro',veiculoModelo:'Kwid'}}]),...leituras()];
 const op={id:'eq9',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidadeConsulta:null,unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};
 const d=await criarServicoAdministrativoIntegrado(op,mapaUnidades(UNIDADES)).consultar();
 const item=d.solicitacoesMedicas.find(s=>s.solicitacao.id==='s9');
 assert.equal(item?.aula.instrutorNome,'Instrutor do Centro');assert.equal(item.aluno.id,'al1');
});

test("almoço retornado pela API atualiza as faixas bloqueadas da agenda",async()=>{
 const {motivoAlmoco}=await import("../shared/js/categorias.js");
 for(const [horarioAlmoco,bloqueada,livre] of [["11:00/12:00","11:00","13:00"],["13:00/14:00","13:00","11:00"]]){
  const [instrutor]=adaptarRecursos([{...vinculoApi,horarioAlmoco}],mapaUnidades(UNIDADES));
  assert.ok(motivoAlmoco(instrutor,bloqueada));assert.equal(motivoAlmoco(instrutor,livre),"");
 }
});

// 18/11/2026 (teste completo): o veículo com instrutor responsável vem antes pelo vínculo (sem a situação); o desativado
// do cadastro da frota (ativo false) precisa valer na lista, senão aparece como Ativo.
test("veículo desativado com instrutor responsável aparece como inativo",()=>{
 const veiculoDoVinculo={id:'v-par',placa:'TST1A01',modelo:'Teste',categoria:{valor:2}};
 const lista=adaptarRecursos([{...vinculoApi,veiculos:[veiculoDoVinculo]}],mapaUnidades(UNIDADES),[{id:'v-par',placa:'TST1A01',modelo:'Teste',categoria:{valor:2},ativo:false,status:{descricao:'Ativo',valor:1}}]);
 assert.equal(lista.find(r=>r.id==='v-par').ativo,false);
 const ativo=adaptarRecursos([{...vinculoApi,veiculos:[veiculoDoVinculo]}],mapaUnidades(UNIDADES),[{id:'v-par',placa:'TST1A01',modelo:'Teste',categoria:{valor:2},ativo:true}]);
 assert.equal(ativo.find(r=>r.id==='v-par').ativo,true);
});

// 18/11/2026 (teste completo): o veículo com instrutor mostra e edita a própria unidade (a do cadastro da frota), não a do
// instrutor responsável; a unidade usada pela agenda (unidade) continua a do vínculo.
test("veículo com instrutor mantém a própria unidade administrativa",()=>{
 const lista=adaptarRecursos([{...vinculoApi,veiculos:[{id:'v-par',placa:'TST1A02',modelo:'Teste',categoria:{valor:2}}]}],mapaUnidades(UNIDADES),[{id:'v-par',placa:'TST1A02',modelo:'Teste',categoria:{valor:2},ativo:true,unidade:{id:'g-centro',nome:'Centro de Vila Velha'}}]);
 const v=lista.find(r=>r.id==='v-par'),centro=mapaUnidades(UNIDADES).chave({id:'g-centro'});
 assert.ok(centro);assert.equal(v.unidadeAdministrativa,centro);assert.equal(v.unidade,'Cobilândia');
});

// 07/12/2026 (rodada da agIA, onda 3b, B1, #15 a): a troca do tipo das aulas da contratação pelo serviço integrado. O POST
// leva o tipo em número e a justificativa sem espaços nas pontas, devolve a resposta da API e descarta o cache das
// leituras; as contratações da ficha levam o tipo em número (tipoAulaId) e o podeAlterarTipo da API.
test('tipo das aulas da contratação: comando pela API (descarta o cache) e contratações com tipoAulaId e podeAlterarTipo',async()=>{
 const {adaptarAlunoEquipe}=await import('../shared/js/services/administracaoIntegrada.js'),fs=await import('node:fs');
 const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
 const resposta={id:'c1',tipoAnterior:{valor:1,descricao:'Pacote inicial'},tipoAula:{valor:3,descricao:'Aula extra'},aulasAtualizadas:4,aulasAtestadoMantidas:1,mensagem:'Tipo das aulas atualizado.'};
 respostas=[rota('POST','/api/contratacoes/c1/tipo-aula',resposta),rota('GET','/api/pacotes',[{id:'p1',nome:'Pacote 10',quantidadeAulas:10,categorias:[{valor:2}]}])];chamadas.length=0;
 const s=criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES)),leiturasDePacotes=()=>chamadas.filter(c=>c.metodo!=='POST'&&c.url.includes('/api/pacotes')).length;
 await s.pacotes();await s.pacotes();assert.equal(leiturasDePacotes(),1);
 assert.deepEqual(await s.alterarTipoAulaContratacao('c1','3','  Pedido do aluno  '),resposta);
 assert.deepEqual(corpoDe('/api/contratacoes/c1/tipo-aula'),{tipoAula:3,justificativa:'Pedido do aluno'});
 await s.pacotes();assert.equal(leiturasDePacotes(),2);
 // A tela (alterarTipoAula.js) usa o comando do serviço quando ele existe.
 assert.match(fs.readFileSync(new URL('../nivel-1-operador/js/components/alterarTipoAula.js',import.meta.url),'utf8'),/servico\.alterarTipoAulaContratacao\(/);
 const {contratacoes}=adaptarAlunoEquipe({...alunoApi,contratacoes:[
  {id:'c1',pacoteNome:'Pacote 10',quantidadeAulas:10,categorias:[{valor:2}],status:{valor:2,descricao:'Aprovado'},tipoAula:{valor:3,descricao:'Aula extra'},podeAlterarTipo:true},
  {id:'c2',pacoteNome:null,quantidadeAulas:2,categorias:[{valor:1}],status:{valor:3,descricao:'Recusado'},tipoAula:null}]},mapaUnidades(UNIDADES));
 assert.deepEqual(contratacoes.map(c=>[c.id,c.tipoAula,c.tipoAulaId,c.podeAlterarTipo]),[['c1','Aula extra',3,true],['c2','',0,false]]);
});

// 07/12/2026 (onda 3b, B2): no "Meu perfil", o e-mail apagado chega à API como '' (tira o e-mail; a conta fica com o CPF)
// e o ausente como null (não muda).
test('meu perfil: e-mail apagado tira o e-mail; sem o campo, não muda',async()=>{
 const master={id:'eq1',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('PUT','equipe/me',undefined,204)];
 const s=criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES));
 chamadas.length=0;await s.salvarMeuPerfil({nome:'Master SIPA',email:'',telefone:'',cpf:'178.250.357-98',senhaAtual:'1234'});
 assert.deepEqual(corpoDe('equipe/me'),{nome:'Master SIPA',telefone:'',email:'',senhaAtual:'1234',cpf:'17825035798'});
 chamadas.length=0;await s.salvarMeuPerfil({nome:'Master SIPA',telefone:'27999990000'});
 assert.deepEqual(corpoDe('equipe/me'),{nome:'Master SIPA',telefone:'27999990000',email:null,senhaAtual:null,cpf:null});
 chamadas.length=0;await s.salvarMeuPerfil({nome:'Master SIPA',email:'  novo@x.com ',telefone:''});
 assert.equal(corpoDe('equipe/me').email,'novo@x.com');
});

// 07/12/2026 (onda 3b, B3): na Gestão de acessos, o e-mail apagado chega à API como '' (tira o e-mail) em vez de voltar ao
// antigo; sem o campo, continua o da conta.
test('gestão de acessos: e-mail apagado tira o e-mail; sem o campo, mantém o da conta',async()=>{
 const master={id:'eq9',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidadeConsulta:null,unidades:['Cobilândia','Vila Velha','Santa Rita'],permissoes:permissoesDoPerfil('master')};
 const membro={id:'eq2',usuarioId:'u2',nome:'Recepcionista',cpf:'11144477735',email:'r@x.com',painel:{valor:1},papel:{id:'p1'},unidades:[{id:'g-cobi'}],ativo:true};
 respostas=[rota('PUT','/api/equipe/eq2',undefined,204),rota('GET','/api/equipe',[membro]),rota('GET','/api/motoristas',[]),...leituras()];
 const s=criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES));
 chamadas.length=0;await s.gerirAcesso({id:'eq2',email:'',confirmado:true,justificativa:'Conta só com o CPF'});
 assert.deepEqual(corpoDe('/api/equipe/eq2'),{nome:'Recepcionista',cpf:'11144477735',email:'',telefone:null,papelId:'p1',unidadeIds:['g-cobi'],justificativa:'Conta só com o CPF'});
 chamadas.length=0;await s.gerirAcesso({id:'eq2',nome:'Recepcionista Ana',confirmado:true,justificativa:'Nome completo'});
 assert.deepEqual([corpoDe('/api/equipe/eq2').nome,corpoDe('/api/equipe/eq2').email],['Recepcionista Ana','r@x.com']);
});

// 07/12/2026 (onda 3b, B4, 4.2): o filtro "Tipo da aula" da agenda geral e dos relatórios chega à API (?tipoAula=1..6);
// vazio não vai.
test('agenda geral e relatórios: o tipo da aula vai para a API',async()=>{
 const master={id:'eq9',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidadeConsulta:null,unidades:['Cobilândia','Vila Velha','Santa Rita'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('GET','/api/relatorios?',{nomes:{},totais:{ocupacao:0},colunas:['Aula'],linhas:[]}),...leituras()];
 const s=criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES));
 const tiposEnviados=()=>chamadas.filter(c=>c.url.includes('/api/relatorios?')).map(c=>new URL(c.url,'http://localhost').searchParams.get('tipoAula'));
 chamadas.length=0;
 // A agenda geral (painelAdministrativo.js) consulta com os filtros da tela e tipo 'aulas'.
 await s.relatorio({inicio:amanha,fim:amanha,tipoAula:'6',tipo:'aulas'});
 await s.relatorio({tipo:'frequencia',inicio:amanha,fim:amanha,tipoAula:'2'});
 await s.relatorio({tipo:'aulas',inicio:amanha,fim:amanha,tipoAula:''});
 assert.deepEqual(tiposEnviados(),['6','2',null]);
});

// 07/12/2026 (onda 3b, B5, #29): o histórico de acessos leva o perfil e a unidade do responsável, do carimbo da transação
// gravado pela API; a linha sem carimbo fica sem os dois. A tela (historicoAcessos.js) mostra esses campos.
test('histórico de acessos: perfil e unidade do responsável pela API',async()=>{
 const {responsavelDoAcesso}=await import('../shared/components/historicoAcessos.js'),{nomeUnidadeInstitucional}=await import('../shared/js/catalogoUnidades.js');
 const master={id:'eq9',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidadeConsulta:null,unidades:['Cobilândia','Vila Velha','Santa Rita'],permissoes:permissoesDoPerfil('master')};
 respostas=[rota('GET','/api/auditoria?',[
  {id:'r1',quando:'2026-12-07T10:00:00',usuario:{id:'u1',nome:'Adriano'},acao:{valor:2,descricao:'Atualização'},tabela:'USUARIOS',registroId:'u9',perfil:'Gerência',unidade:'Cobilândia',justificativa:'E-mail novo'},
  {id:'r2',quando:'2026-12-07T09:00:00',usuario:{id:'u9',nome:'Ana'},acao:{valor:1,descricao:'Criação'},tabela:'USUARIOS',registroId:'u9'}])];
 const h=await criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES)).historicoAcessos();
 assert.deepEqual(h.map(x=>[x.id,x.responsavelPerfil,x.responsavelUnidade,x.unidade]),[['r1','Gerência','Cobilândia','Cobilândia'],['r2','','','']]);
 assert.deepEqual(responsavelDoAcesso({original:h[0]}),{perfil:'Gerência',unidade:nomeUnidadeInstitucional('Cobilândia')});
});

// 07/12/2026 (onda 3b, B6): as médias dos instrutores levam a data da apuração (a lista mostra "apurada em dd/mm").
test('avaliações dos instrutores: a média leva a data da apuração',async()=>{
 const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
 respostas=[rota('GET','/api/equipe/avaliacoes/instrutores',[{motoristaId:'m1',media:4.5,total:8,atualizadoEm:'2026-12-01'},{motoristaId:'m2',media:5,total:1,atualizadoEm:null}])];
 const medias=await criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES)).mediasInstrutores();
 assert.deepEqual(medias.get('m1'),{media:4.5,total:8,atualizadoEm:'2026-12-01'});
 assert.deepEqual(medias.get('m2'),{media:5,total:1,atualizadoEm:null});
});
