import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-3-master/html/master.html'}};

// Tarefa 8 (18/11): o instrutor deixou de ver as próprias avaliações. Rodada da agIA (#25 b): elas voltam, por ciclo
// fechado e sem o nome do aluno, abaixo de "Aulas por semana" (que fica). A Gerência e o Master continuam vendo (nível 2
// ou mais). O quadro em si é testado em avaliacoes-ciclo.test.mjs.
test('tarefa 8 revista pela #25 b: o painel do instrutor monta as avaliações por ciclo e mantém "Aulas por semana"',()=>{
 assert.equal(fs.existsSync(new URL('../instrutor/js/avaliacoesInstrutor.js',import.meta.url)),true);
 const painel=ler('instrutor/js/painel.js');
 assert.match(painel,/import \{cartaoAvaliacoes\} from '\.\/avaliacoesInstrutor\.js'/);
 assert.match(painel,/cartao\('Aulas por semana'[^\n]*\n\s*graficos\.append\(cartaoAvaliacoes\(servico\)\)/);
 assert.match(ler('nivel-1-operador/js/components/unidadeOperador.js'),/verAvaliacoes=identidade\.nivel>=2/);
});

// Tarefa 10: a identificação (código) do instrutor nunca muda; CPF, e-mail e telefone se corrigem.
test('tarefa 10: só o que mudou de CPF, e-mail e telefone vai para a API, nunca o código',async()=>{
 const {contatoInstrutor}=await import('../shared/js/services/administracaoIntegrada.js');
 const r={cpf:'11144477735',email:'carlos@email.com',telefone:'27999998888',identificacao:'1042'};
 assert.deepEqual(contatoInstrutor({cpf:'111.444.777-35',email:'carlos@email.com',telefone:'(27) 99999-8888',identificacao:'9999'},r),{});
 assert.deepEqual(contatoInstrutor({cpf:'123.456.789-09',email:' novo@email.com ',telefone:''},r),{cpf:'12345678909',email:'novo@email.com',telefone:''});
 assert.equal('identificacao' in contatoInstrutor({identificacao:'1'},r),false);
 const form=ler('nivel-1-operador/js/components/cadastroRecurso.js');
 assert.match(form,/identificacao\.readOnly=true;identificacao\.disabled=true/);
 assert.doesNotMatch(form,/cpf\.readOnly=edicao|c\.readOnly=edicao/);
});

test('tarefa 10: no modo local, editar o instrutor não troca a identificação',async()=>{
 const r=await import('../nivel-1-operador/js/dominioOperador.js');
 const op={id:'op',nivel:1,unidade:'Itaparica',permissoes:['consultar','cadastrar-recurso','editar-instrutor']};
 const base=r.cadastrarRecurso({alunos:[],aulas:[],recursos:[]},op,{tipo:'Instrutores',nome:'Instrutor Original',identificacao:'COD-1',categoria:'B',inicio:'07:00',fim:'19:00',horarioAlmoco:'11-12'},'i');
 const editar={nome:'Instrutor Original',identificacao:base.recursos[0].identificacao,categoria:'B',unidade:op.unidade,alterarAlmoco:false,horarioAlmoco:'11-12',email:'novo@email.com',telefone:'27999990000',cpf:'12345678909'};
 const e=r.editarInstrutor(base,op,'i',editar,new Date('2026-11-18T10:00:00-03:00')),i=e.recursos[0];
 assert.equal(i.identificacao,base.recursos[0].identificacao);assert.equal(i.email,'novo@email.com');assert.equal(i.telefone,'27999990000');assert.equal(i.cpf,'12345678909');
 assert.equal(r.editarInstrutor(base,op,'i',{...editar,identificacao:'OUTRO'},new Date('2026-11-18T10:00:00-03:00')).recursos[0].identificacao,base.recursos[0].identificacao);
});

// Tarefa 17: "Pendência resolvida" com a observação, quem e quando.
test('tarefa 17: texto da resolução e o botão só para Gerência e Master',async()=>{
 const {textoResolucao,podeResolverPendencia}=await import('../nivel-1-operador/js/components/pendenciaResolvida.js');
 assert.equal(textoResolucao({resolucao:null,resolvidoEm:null}),'');
 const t=textoResolucao({resolvidoEm:'2026-11-18T09:30:00',resolvidoPor:'Eduardo',resolucao:'Pastilhas trocadas.'});
 assert.match(t,/^Pendência resolvida em 18\/11\/2026 às 09:30 por Eduardo: Pastilhas trocadas\.$/);
 assert.match(textoResolucao({concluidaEm:'2026-11-18T09:30:00',resolvidaPor:'Eduardo',resolucao:'Freio ok.'}),/por Eduardo: Freio ok\./);
 const servico={resolverPendencia:async()=>({})};
 assert.equal(podeResolverPendencia({...servico,identidade:{nivel:1}}),false);
 assert.equal(podeResolverPendencia({...servico,identidade:{nivel:2}}),true);
 assert.equal(podeResolverPendencia({identidade:{nivel:3}}),false);
 // 06/12/2026 (junção com o Matheus): o Administrador de Frotas (nível 3) não tem a rota (403), então fica sem o botão.
 assert.equal(podeResolverPendencia({...servico,identidade:{nivel:3,perfil:'master'}}),true);
 assert.equal(podeResolverPendencia({...servico,identidade:{nivel:3,perfil:'frota'}}),false);
 assert.match(ler('shared/js/services/administracaoIntegrada.js'),/veiculos\/\$\{id\}\/pendencia-resolvida`,\{observacao:/);
});

// Tarefa 19: a unidade nova do Master entra no catálogo e recebe instrutores e veículos.
test('tarefa 19: unidade da API fora do catálogo entra com a chave do nome',async()=>{
 const c=await import('../shared/js/catalogoUnidades.js');
 const antes=c.UNIDADES_INSTITUCIONAIS.length;
 const novas=c.registrarUnidadesDaApi([{nome:'Cobilândia'},{nome:'Praia da Costa',endereco:{logradouro:'Rua Fictícia',numero:'10',bairro:'Praia da Costa',cidade:{nome:'Vila Velha',uf:'ES'}}}]);
 assert.deepEqual(novas.map(n=>n.id),['Praia da Costa']);
 assert.equal(c.UNIDADES_INSTITUCIONAIS.length,antes+1);
 assert.equal(c.nomeUnidadeInstitucional('Praia da Costa'),'Unidade Praia da Costa');
 assert.equal(c.normalizarChaveUnidade('Unidade Praia da Costa'),'Praia da Costa');
 assert.deepEqual(c.registrarUnidadesDaApi([{nome:'Praia da Costa'}]),[]);
});

test('tarefa 19: opções de realocação tiram quem já está na unidade de destino',async()=>{
 const {opcoesRealocacao}=await import('../shared/components/cadastroUnidade.js');
 const recursos=[{id:'i1',tipo:'Instrutores',nome:'Bruno',unidade:'Cobilândia'},{id:'i2',tipo:'Instrutores',nome:'Ana',unidade:'Itaparica'},{id:'i3',tipo:'Instrutores',nome:'Inativo',unidade:'Itaparica',ativo:false},
  {id:'v1',tipo:'Veículos',nome:'Onix',placa:'AAA1A11',unidade:'Cobilândia'},{id:'v2',tipo:'Veículos',nome:'HB20',placa:'BBB2B22',unidadeAdministrativa:'Itaparica'}];
 const todas=opcoesRealocacao(recursos);
 assert.deepEqual(todas.instrutores.map(([id])=>id),['i2','i1']);
 assert.deepEqual(todas.veiculos.map(([id])=>id),['v2','v1']);
 const paraCobi=opcoesRealocacao(recursos,'Cobilândia');
 assert.deepEqual(paraCobi.instrutores.map(([id])=>id),['i2']);assert.deepEqual(paraCobi.veiculos.map(([id])=>id),['v2']);
 const painel=ler('shared/components/painelAdministrativo.js');
 assert.match(painel,/'Cadastrar unidade'/);assert.match(painel,/'Realocar instrutores e veículos'/);
 assert.match(ler('shared/js/services/administracaoIntegrada.js'),/unidades\/\$\{id\}\/realocacao`,\{motoristaIds:instrutores,veiculoIds:veiculos,manterUnidadeAtual/);
});
