// Ponta solta da tarefa 19 (04/12/2026): os pontos de encontro da unidade nova. O cadastro da unidade pode já criar o ponto
// de carro no endereço dela; o Master cadastra, troca o endereço e exclui os pontos pelo menu da unidade; o aluno da
// unidade nova vê o ponto de carro (r.local da consulta de horários) antes de reservar. fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-3-master/html/master.html'}};
globalThis.window.addEventListener??=()=>{};
globalThis.document??={addEventListener:()=>{},querySelectorAll:()=>[]};
const guardado=new Map();
globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
const chamadas=[];let respostas=[];
globalThis.fetch=async(url,init={})=>{
 chamadas.push({url:decodeURIComponent(String(url)),metodo:init.method||'GET',corpo:init.body});
 const r=respostas.find(x=>x.quando(decodeURIComponent(String(url)),init.method||'GET'));
 if(!r)return new Response('',{status:404});
 return new Response(r.corpo===undefined?null:JSON.stringify(r.corpo),{status:r.status??200});
};
const rota=(metodo,trecho,corpo,status)=>({quando:(u,m)=>m===metodo&&u.includes(trecho),corpo,status});
const corpoDe=(metodo,trecho)=>JSON.parse(chamadas.find(c=>c.metodo===metodo&&c.url.includes(trecho)).corpo);
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

const {criarServicoAdministrativoIntegrado,mapaUnidades,adaptarPontoDeEncontro,corpoPontoDeEncontro}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {categoriasDoPonto,resumoPontos,semPontoDeCarro,avisoPontoDeCarro,AVISO_SEM_CARRO,AVISO_CARRO_SO_EM_DIAS}=await import('../shared/components/pontosEncontroUnidade.js');
const catalogo=await import('../shared/js/catalogoUnidades.js');

const UNIDADES=[{id:'g-cobi',nome:'Cobilândia',locais:[{id:'l-d',categoria:{valor:3,descricao:'D'},endereco:{texto:'Av. Jacinto Admiral, 125 — Cobilândia, Vila Velha/ES'},mesmoEnderecoDaUnidade:true},
 {id:'l-b5',categoria:{valor:2,descricao:'B'},diaSemana:{valor:5,descricao:'Quinta-feira'},nome:'Centro',endereco:{texto:'Av. Luciano das Neves, 1335 — Divino, Vila Velha/ES'},mapsUrl:'https://maps.google.com/?q=centro',mesmoEnderecoDaUnidade:false}]},
 {id:'g-centro',nome:'Centro de Vila Velha',locais:[]},{id:'g-praia',nome:'Praia da Costa'}];
const master={id:'eq1',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia','Vila Velha'],permissoes:permissoesDoPerfil('master')};
const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};

test('ponto lido da API no formato da tela e corpo do formulário',()=>{
 assert.deepEqual(adaptarPontoDeEncontro(UNIDADES[0].locais[1]),{id:'l-b5',categoria:'B',dia:5,diaNome:'Quinta-feira',nome:'Centro',endereco:'Av. Luciano das Neves, 1335 — Divino, Vila Velha/ES',mapsUrl:'https://maps.google.com/?q=centro',mesmoEnderecoDaUnidade:false});
 assert.equal(adaptarPontoDeEncontro(UNIDADES[0].locais[0]).diaNome,'Todos os dias');
 assert.deepEqual(corpoPontoDeEncontro({usarEnderecoDaUnidade:true,cep:'29100-000',nome:'  ',mapsUrl:''}),{usarEnderecoDaUnidade:true,endereco:null,nome:null,mapsUrl:null});
 assert.deepEqual(corpoPontoDeEncontro({usarEnderecoDaUnidade:false,cep:'29101-000',logradouro:' Rua Nova ',numero:'200',complemento:'',bairro:'Praia da Costa',cidadeId:'3205200',nome:' Pátio ',mapsUrl:' https://maps.google.com/?q=x '}),
  {usarEnderecoDaUnidade:false,endereco:{cep:'29101000',logradouro:'Rua Nova',numero:'200',complemento:null,bairro:'Praia da Costa',cidadeId:3205200,cidadeNome:null},nome:'Pátio',mapsUrl:'https://maps.google.com/?q=x'});
});

test('categorias por unidade (moto e ônibus só no ponto único) e o resumo da coluna',()=>{
 assert.deepEqual(categoriasDoPonto('Praia da Costa'),['B']);
 assert.deepEqual(categoriasDoPonto('Vila Velha'),['A','B']);
 assert.deepEqual(categoriasDoPonto('Cobilândia'),['B','D']);
 assert.equal(resumoPontos([]),'Nenhum');assert.equal(resumoPontos(undefined),'Nenhum');
 assert.equal(resumoPontos([{categoria:'D'},{categoria:'B',dia:5},{categoria:'B'}]),'Carro, Ônibus');
 assert.equal(semPontoDeCarro([{categoria:'D'}]),true);assert.equal(semPontoDeCarro([{categoria:'B',dia:5}]),false);
 // Aviso: sem carro; carro só de um dia (a API não acha local nos outros dias); com o de todos os dias, nenhum.
 assert.equal(avisoPontoDeCarro([{categoria:'D'}]),AVISO_SEM_CARRO);assert.equal(avisoPontoDeCarro([{categoria:'B',dia:7}]),AVISO_CARRO_SO_EM_DIAS);
 assert.equal(avisoPontoDeCarro([{categoria:'B',dia:5},{categoria:'B',dia:null}]),'');
});

test('serviço: unidade nova com o ponto de carro no endereço dela; pontos por unidade; cadastrar, trocar e excluir',async()=>{
 const s=criarServicoAdministrativoIntegrado(master,mapaUnidades(UNIDADES));
 respostas=[rota('POST','/api/unidades',{id:'g-nova'},201),rota('GET','/api/unidades',UNIDADES),rota('POST','/locais-aula',{id:'l-novo'},201),rota('DELETE','/locais-aula/',undefined,204)];
 chamadas.length=0;
 const dados={nome:'Praia da Costa',cep:'29101-000',logradouro:'Rua Nova',numero:'200',bairro:'Praia da Costa',cidadeId:'3205200'};
 assert.equal(await s.cadastrarUnidade({...dados,pontoCarroNaUnidade:true}),'g-nova');
 assert.deepEqual(corpoDe('POST','/api/unidades').locais,[{categoria:2,usarEnderecoDaUnidade:true,endereco:null}]);
 chamadas.length=0;await s.cadastrarUnidade(dados);
 assert.deepEqual(corpoDe('POST','/api/unidades').locais,[]);

 const pontos=await s.pontosDeEncontro();
 assert.deepEqual(pontos.get('Cobilândia').map(p=>[p.categoria,p.dia]),[['D',null],['B',5]]);
 assert.deepEqual(pontos.get('Vila Velha'),[]);assert.deepEqual(pontos.get('Praia da Costa'),[]);

 chamadas.length=0;
 await s.cadastrarPontoDeEncontro('Vila Velha',{categoria:'B',dia:'',usarEnderecoDaUnidade:true});
 assert.ok(chamadas.some(c=>c.metodo==='POST'&&c.url.endsWith('/api/unidades/g-centro/locais-aula')));
 assert.deepEqual(corpoDe('POST','/locais-aula'),{categoria:2,diaSemana:null,usarEnderecoDaUnidade:true,endereco:null,nome:null,mapsUrl:null});
 chamadas.length=0;
 await s.cadastrarPontoDeEncontro('g-praia',{categoria:'B',dia:'7',usarEnderecoDaUnidade:true,nome:'Arena'});
 assert.equal(corpoDe('POST','/api/unidades/g-praia/locais-aula').diaSemana,7);
 chamadas.length=0;
 await s.substituirPontoDeEncontro('Cobilândia','l-b5',{usarEnderecoDaUnidade:true,nome:'Centro',motivo:' Mudança '});
 assert.deepEqual(corpoDe('POST','/api/unidades/g-cobi/locais-aula/l-b5/substituir'),{usarEnderecoDaUnidade:true,endereco:null,nome:'Centro',mapsUrl:null,motivo:'Mudança'});
 chamadas.length=0;
 await s.excluirPontoDeEncontro('Cobilândia','l-d');
 assert.ok(chamadas.some(c=>c.metodo==='DELETE'&&c.url.endsWith('/api/unidades/g-cobi/locais-aula/l-d')));

 const g=criarServicoAdministrativoIntegrado(gerente,mapaUnidades(UNIDADES));
 await assert.rejects(g.cadastrarPontoDeEncontro('Cobilândia',{categoria:'B',usarEnderecoDaUnidade:true}),/Somente o Master/);
 await assert.rejects(g.excluirPontoDeEncontro('Cobilândia','l-d'),/Somente o Master/);
});

test('catálogo: o ponto da API completa só a unidade nova sem endereço (endereço e link)',async()=>{
 catalogo.registrarUnidadesDaApi([{nome:'Barra do Jucu'}]);
 assert.equal(catalogo.pesquisaMapsUnidade('Barra do Jucu'),null);
 const local={nome:'Pátio da Barra',endereco:'Rua da Barra, 10 — Barra do Jucu, Vila Velha/ES',mapsUrl:'https://maps.google.com/?q=barra'};
 const u=catalogo.completarUnidadeNovaComLocal('Barra do Jucu',local);
 assert.equal(u.enderecoCompleto,local.endereco);assert.equal(catalogo.obterUnidadeInstitucional('Unidade Barra do Jucu').enderecoCompleto,local.endereco);
 assert.equal(catalogo.pesquisaMapsUnidade('Barra do Jucu'),local.mapsUrl);
 const {localCarro}=await import('../shared/js/operacaoCarro.js');
 const l=localCarro({unidade:'Barra do Jucu',unidadeCarro:'Barra do Jucu',tipoCambio:'manual'},'2026-12-08');
 assert.deepEqual([l.nome,l.endereco,l.mapsUrl],['Unidade Barra do Jucu',local.endereco,local.mapsUrl]);
 // As do catálogo fixo e a que veio com endereço não mudam.
 assert.equal(catalogo.completarUnidadeNovaComLocal('Cobilândia',local),null);
 catalogo.registrarUnidadesDaApi([{nome:'Ponta da Fruta',endereco:{logradouro:'Rua A',numero:'1',bairro:'Ponta da Fruta',cidade:'Vila Velha',uf:'ES'}}]);
 assert.equal(catalogo.completarUnidadeNovaComLocal('Ponta da Fruta',local),null);
 assert.match(catalogo.pesquisaMapsUnidade('Ponta da Fruta'),/^https:\/\/www\.google\.com\/maps\/search\/.*Rua%20A/);
 assert.match(catalogo.pesquisaMapsUnidade('Cobilândia'),/^https:\/\/www\.google\.com\/maps\/search\//);
});

test('aluno: a consulta de horários de carro com o ponto da unidade nova completa o catálogo',async()=>{
 const {criarServicoAluno}=await import('../aluno/js/services/alunoIntegrado.js');
 const NOVA={id:'9b1f7a52-0000-4000-8000-000000000042',nome:'Itapuã'};
 const alunoApi={id:'al1',nome:'Aluno Fictício',cpf:'52998224725',unidades:[NOVA],matriculas:[{unidadeBase:NOVA,unidadeCarro:NOVA,tipoCambio:{valor:1}}],
  saldos:[{categoria:{valor:2,descricao:'B'},contratadas:10,disponiveis:10,agendadas:0,realizadas:0,faltas:0,retidas:0}]};
 const local={nome:'Pátio Itapuã',endereco:'Rua Itapuã, 5 — Itapuã, Vila Velha/ES',mapsUrl:null};
 respostas=[rota('GET','alunos/me/mensagens',[]),rota('GET','alunos/me/acompanhamento',null),rota('GET','alunos/me',alunoApi),rota('GET','contratacoes',[]),rota('GET','/api/agendamentos?',[]),
  rota('GET','horarios-disponiveis',{data:'2026-12-08',fechado:false,horarios:[],local})];
 const s=criarServicoAluno();await s.carregar();
 assert.equal(catalogo.obterUnidadeInstitucional('Itapuã').enderecoCompleto,'');
 const r=await s.consultarRecursosLocal({categoria:'B',data:'2026-12-08'});
 assert.deepEqual(r.local,local);
 assert.equal(catalogo.obterUnidadeInstitucional('Itapuã').enderecoCompleto,local.endereco);
});

test('telas: cadastro com o ponto de carro, Ações > Pontos de encontro e estilo nos dois temas',()=>{
 const cadastro=ler('shared/components/cadastroUnidade.js'),painel=ler('shared/components/painelAdministrativo.js'),css=ler('shared/css/administracao.css');
 assert.match(cadastro,/Ponto de encontro de carro no endereço da unidade/);assert.match(cadastro,/pontoCarroNaUnidade:pontoCarro\.checked/);
 assert.doesNotMatch(cadastro,/configurados depois, em Configurações/);
 assert.match(painel,/import \{abrirPontosEncontro,resumoPontos\} from '\.\/pontosEncontroUnidade\.js';/);
 assert.match(painel,/\['Pontos de encontro',\(\)=>abrirPontosEncontro\(root,servico,\[u\.id,u\.nome\]/);
 assert.match(painel,/if\(id==='unidades'\)await unidadesPagina\(\);/);
 assert.match(css,/\.op-pontos-aviso\{/);assert.match(css,/html\[data-theme=dark\] \.op-pontos-aviso\{/);
});
