// 07/12/2026 (rodada da agIA, I1): a caixa de avisos, as Informações importantes, a página Mensagens e o chat do aluno
// falam em nome da agIA, com a grafia da MARCA (shared/js/marca.js). A mensagem digitada pela equipe no chat continua com
// o setor. A varredura das outras telas (I3) ficou em grafia-agia-i3.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const guardado=new Map();
globalThis.localStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};

const {MARCA}=await import('../shared/js/marca.js');
const {origemDoAviso}=await import('../aluno/js/components/mensagensAluno.js');
const {locaisDoAluno,htmlDoPdf}=await import('../aluno/js/components/informacoesImportantes.js');
const {fonteAluno,autorComCargo}=await import('../shared/js/chatFontes.js');
const {nomeUnidadeInstitucional}=await import('../shared/js/catalogoUnidades.js');
const ler=caminho=>fs.readFileSync(new URL('../'+caminho,import.meta.url),'utf8');

test('a marca tem uma grafia só: agIA',()=>{
 assert.equal(MARCA,'agIA');
 for(const arquivo of ['aluno/js/components/mensagensAluno.js','aluno/js/components/informacoesImportantes.js','shared/js/chatFontes.js'])
  assert.match(ler(arquivo),/import \{MARCA\} from '[./]+(shared\/js\/)?marca\.js';/,arquivo);
});

test('aviso da caixa: sai em nome da agIA, também sem remetente (antes, "Recepção")',()=>{
 const aluno={unidade:'Unidade Santa Rita'};
 assert.equal(origemDoAviso({},aluno),'agIA — '+nomeUnidadeInstitucional('Unidade Santa Rita'));
 assert.equal(origemDoAviso({remetente:''},aluno),'agIA — '+nomeUnidadeInstitucional('Unidade Santa Rita'));
 assert.equal(origemDoAviso({remetente:'agIA',unidade:'Unidade Centro de Vila Velha'},aluno),'agIA — '+nomeUnidadeInstitucional('Unidade Centro de Vila Velha'));
 assert.doesNotMatch(ler('aluno/js/components/mensagensAluno.js'),/remetente\|\|'Recepção'/);
});

test('Informações importantes: a marca vem da MARCA e as dúvidas vão para a unidade pelo chat',()=>{
 assert.equal(locaisDoAluno({categorias:['B']})[0].itens[0].texto,'O local das aulas de carro segue a sua unidade (a agIA mostra o endereço em cada aula).');
 const html=htmlDoPdf({nome:'Maria',unidade:'Unidade Santa Rita',categorias:['A','B','D']});
 assert.match(html,/<div class="marca">ag<span>IA<\/span><\/div>/);
 assert.match(html,/<footer><span>agIA · Auto Escola<\/span><span>Dúvidas: fale com a sua unidade pelo chat\.<\/span><\/footer>/);
 assert.doesNotMatch(html,/AgIA|Ag<span>|Recepção|recepção|Gerência|gerência|Diretoria/);
});

test('chat do aluno: a mensagem automática da aula sai em nome da agIA; a digitada pela equipe mantém o setor',async()=>{
 const servico={mensagensConversa:async()=>[
  {id:'m1',em:'2026-11-18T09:00:00-03:00',daEquipe:true,remetente:'Diretoria',texto:'Mensagem da diretoria',agendamentoId:'a1b2c3d4-0000-0000-0000-000000000001'},
  {id:'m2',em:'2026-11-18T09:05:00-03:00',daEquipe:false,remetente:'Maria da Silva',texto:'Ok',agendamentoId:null},
  {id:'m3',em:'2026-11-18T09:06:00-03:00',daEquipe:true,remetente:'Recepção',texto:'Bom dia'},
  {id:'m4',em:'2026-11-18T09:07:00-03:00',daEquipe:true,remetente:'Gerência',texto:'Pode remarcar',agendamentoId:null}]};
 const mensagens=await fonteAluno(servico).mensagens({tipo:'recepcao',id:'ae1'});
 assert.deepEqual(mensagens.map(m=>m.autor),['agIA','Maria da Silva','Recepção','Gerência']);
 assert.deepEqual(mensagens.map(m=>!!m.link),[true,false,false,false]);
 assert.equal(autorComCargo({remetente:'Gerência',autor:'Ana Souza'}),'Ana Souza · Gerência');
});

test('página Mensagens: título, logo e rodapé com a grafia da marca; a aba fala da autoescola',()=>{
 const html=ler('aluno/html/mensagens.html');
 assert.match(html,/<title>Mensagens \| agIA<\/title>/);
 assert.equal(html.match(/ag<em style="color:#1fb6e8;font-style:normal">IA<\/em>/g)?.length,2);
 assert.match(html,/<footer class="profile-footer">agIA — Gestão Inteligente de Agenda<\/footer>/);
 assert.match(html,/>Conversa com a autoescola </);
 assert.doesNotMatch(html,/AgIA|Ag<em|Conversa com a Recepção/);
 assert.match(html,/<link rel="modulepreload" href="\.\.\/\.\.\/shared\/js\/marca\.js">/);
});
