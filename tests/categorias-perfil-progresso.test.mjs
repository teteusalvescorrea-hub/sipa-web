// 07/12/2026 (rodada da agIA, onda 3b, área G, G8, #13): Meu perfil (meu-perfil.js) e Meu progresso (meu-progresso.js)
// com D e A+D. Antes, o A+D aparecia como A e o D como "Categoria não informada" (perfil) ou "-" (progresso). O código
// continua "AD"; na tela, "A+D" (rotuloCategoria de shared/js/categorias.js). Sessão e API simuladas: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// As duas páginas rodam ao carregar: leem os elementos pelo id, conferem a sessão e consultam a API.
globalThis.window={location:{hostname:'localhost',href:'http://localhost/aluno/html/meu-perfil.html'}};
const guardado=new Map();
globalThis.sessionStorage={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
let nos=new Map();
const no=id=>{if(!nos.has(id))nos.set(id,{id,textContent:'',style:{},hidden:false,querySelectorAll:()=>[],nextElementSibling:{textContent:''},replaceChildren(){},append(){},addEventListener(){}});return nos.get(id);};
globalThis.document={getElementById:id=>id==='change-password-button'?null:no(id),createElement:tag=>({tagName:tag,textContent:''})};
let alunoDaApi=null;
globalThis.fetch=async url=>{const u=String(url),corpo=u.includes('/alunos/me')?alunoDaApi:u.includes('/contratacoes')?[]:null;return new Response(JSON.stringify(corpo),{status:200});};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const logar=()=>guardado.set('sipa.token',b64({alg:'none'})+'.'+b64({role:'Aluno',exp:Math.floor(Date.now()/1000)+3600})+'.teste');
const esperar=async pronto=>{for(let i=0;i<300&&!pronto();i++)await new Promise(r=>setTimeout(r,1));};
const v=(...valores)=>valores.map(valor=>({valor}));
const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

// Sem sessão, a proteção da rota manda para o login e nada mais acontece: dá para usar as funções.
const {obterNomeCategoria,categoriaDoAluno}=await import('../aluno/js/meu-perfil.js');
const {textoDasCategorias}=await import('../aluno/js/meu-progresso.js');

test('Meu perfil: o código e o nome da categoria com D e A+D; A, B e AB como antes',()=>{
 assert.deepEqual([v(1),v(2),v(3),v(1,2),v(2,1),v(1,3),v(3,1),v(),v(9)].map(categoriaDoAluno),['A','B','D','AB','AB','AD','AD','','']);
 assert.equal(categoriaDoAluno(undefined),'');
 assert.deepEqual(['A','B','AB','D','AD'].map(obterNomeCategoria),
  ['Categoria A — Moto','Categoria B — Carro','Categoria AB — Carro + Moto','Categoria D — Ônibus','Categoria A+D — Moto e Ônibus']);
 for(const outra of ['','BD','ABD'])assert.equal(obterNomeCategoria(outra),'Categoria não informada',outra);
});

test('Meu progresso: as categorias com D (valor 3) e o rótulo A+D',()=>{
 assert.deepEqual([v(1),v(2),v(3),v(1,2),v(1,3),v(3,1),v(2,3),v()].map(textoDasCategorias),['A','B','D','AB','A+D','A+D','BD','-']);
});

test('Meu perfil na tela: A+D e D a partir das categorias pretendidas da API',async()=>{
 logar();
 for(const [pretendidas,nome,codigo] of [[v(1,3),'Categoria A+D — Moto e Ônibus','A+D'],[v(3),'Categoria D — Ônibus','D'],[v(1,2),'Categoria AB — Carro + Moto','AB']]){
  nos=new Map();alunoDaApi={nome:'Ana Souza',cpf:'52998224725',email:'ana@example.invalid',telefone:'27999990000',categoriasPretendidas:pretendidas};
  await import('../aluno/js/meu-perfil.js?caso='+codigo);
  await esperar(()=>no('profile-category').textContent);
  assert.equal(no('profile-category').textContent,nome,codigo);
  assert.equal(no('profile-course-category').textContent,codigo,codigo);
 }
});

test('Meu progresso na tela: a categoria da formação com A+D e D',async()=>{
 logar();
 for(const [formacao,texto] of [[v(1,3),'A+D'],[v(3),'D'],[v(2),'B']]){
  nos=new Map();alunoDaApi={percentualProgresso:40,aulasRealizadas:4,aulasRestantes:6,aulasContratadas:10,aulasAgendadas:1,categoriasFormacao:formacao};
  await import('../aluno/js/meu-progresso.js?caso='+texto);
  await esperar(()=>!['','—'].includes(no('student-category').textContent));
  assert.equal(no('student-category').textContent,texto);
 }
});

test('as duas telas usam o rotuloCategoria de shared/js/categorias.js',()=>{
 const perfil=ler('aluno/js/meu-perfil.js'),progresso=ler('aluno/js/meu-progresso.js'),importa=/import \{ rotuloCategoria \} from "\.\.\/\.\.\/shared\/js\/categorias\.js";/;
 assert.match(perfil,importa);assert.match(progresso,importa);
 assert.match(perfil,/categoriaDoAluno\(aluno\.categoriasPretendidas\)/);
 assert.match(perfil,/rotuloCategoria\(categoria\) \|\| "-"/);
 assert.doesNotMatch(perfil,/const siglas = \{ 1: "A", 2: "B" \};/);
});
