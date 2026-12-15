// 08/12/2026 (rodada da agIA, I3, decisão #6 a): a grafia da marca no front inteiro. O HTML escreve "agIA" direto (o
// logotipo é "ag<em>IA</em>") e o JS escreve a marca pela MARCA (shared/js/marca.js). Comentário de código e
// identificador (AvisoDaAgIA, CANCELAMENTO_PELA_AGIA) não são texto ao usuário e ficam como estão.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {MARCA} from '../shared/js/marca.js';

const raiz=fileURLToPath(new URL('../',import.meta.url));
const ler=rel=>fs.readFileSync(path.join(raiz,rel),'utf8');
// Os arquivos do app: tudo em web, menos docs/, tests/ e node_modules.
const doApp=tipo=>fs.readdirSync(raiz,{recursive:true}).map(r=>r.split(path.sep).join('/'))
 .filter(r=>tipo.test(r)&&!/^(docs|tests)\//.test(r)&&!/(^|\/)node_modules\//.test(r)&&fs.statSync(path.join(raiz,r)).isFile()).sort();
const HTML=doApp(/\.html$/),JS=doApp(/\.js$/),CSS=doApp(/\.css$/);
const ANTIGA=/(?<![A-Za-z])AgIA/;
const linhasCom=(texto,padrao)=>texto.split('\n').flatMap((l,i)=>padrao.test(l)?[i+1]:[]);

// Tira os comentários do JS (/* */ e //) sem cortar string, template nem regex. Mantém as quebras de linha, para o número
// da linha continuar valendo. A barra abre regex depois de operador, abertura ou palavra-chave; senão é divisão.
function semComentarios(fonte){
 const n=fonte.length,chaves=[];let saida='',i=0,ultimo='';
 const abreRegex=()=>!ultimo||/[(,=:[!&|?{};+\-*%<>~^]/.test(ultimo)
  ||/(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(saida.slice(-24).trimEnd());
 const template=()=>{
  while(i<n){
   const c=fonte[i];
   if(c==='\\'){saida+=fonte.slice(i,i+2);i+=2;continue;}
   if(c==='`'){saida+=c;i++;ultimo=c;return;}
   if(c==='$'&&fonte[i+1]==='{'){saida+='${';i+=2;chaves.push(0);ultimo='{';return;}
   saida+=c;i++;
  }
 };
 while(i<n){
  const c=fonte[i],d=fonte[i+1];
  if(c==='/'&&d==='/'){while(i<n&&fonte[i]!=='\n')i++;continue;}
  if(c==='/'&&d==='*'){const f=fonte.indexOf('*/',i+2),fim=f<0?n:f+2;saida+=fonte.slice(i,fim).replace(/[^\n]/g,'')||' ';i=fim;continue;}
  if(c==="'"||c==='"'){let j=i+1;while(j<n&&fonte[j]!==c&&fonte[j]!=='\n')j+=fonte[j]==='\\'?2:1;saida+=fonte.slice(i,j+1);i=j+1;ultimo=c;continue;}
  if(c==='`'){saida+=c;i++;template();continue;}
  if(c==='}'&&chaves.length){if(chaves.at(-1)===0){chaves.pop();saida+=c;i++;template();continue;}chaves[chaves.length-1]--;}
  if(c==='{'&&chaves.length)chaves[chaves.length-1]++;
  if(c==='/'&&abreRegex()){
   let j=i+1,classe=false;
   while(j<n&&fonte[j]!=='\n'){const x=fonte[j];if(x==='\\'){j+=2;continue;}if(x==='[')classe=true;else if(x===']')classe=false;else if(x==='/'&&!classe)break;j++;}
   j++;while(j<n&&/[a-z]/i.test(fonte[j]))j++;
   saida+=fonte.slice(i,j);i=j;ultimo='/';continue;
  }
  saida+=c;i++;if(!/\s/.test(c))ultimo=c;
 }
 return saida;
}

test('marca: MARCA é "agIA"',()=>{
 assert.equal(MARCA,'agIA');
});

test('filtro de comentários do JS: não corta string, template nem regex',()=>{
 const fonte=[
  "/* AgIA */ const a='http://x/'+'AgIA';// AgIA",
  'const b=/[/*]\\/\\//.test(c)?"AgIA":`${c}//AgIA`;',
  'const d=1/2;/* AgIA',
  "AgIA */ const e='AgIA';",
  '// AgIA'
 ].join('\n');
 const codigo=semComentarios(fonte);
 assert.deepEqual(linhasCom(codigo,ANTIGA),[1,2,4]);
 assert.equal(codigo.match(/AgIA/g).length,4);
 assert.equal(codigo.split('\n').length,5);
});

test('HTML do app: nenhum "AgIA" fora de comentário HTML',()=>{
 assert.ok(HTML.includes('index.html')&&HTML.includes('nivel-1-operador/html/operador-cfc.html'),'achou as páginas');
 const sobras=HTML.flatMap(r=>linhasCom(ler(r).replace(/<!--[\s\S]*?-->/g,m=>m.replace(/[^\n]/g,'')),/AgIA/).map(l=>r+':'+l));
 assert.deepEqual(sobras,[]);
});

// 08/12/2026 (rodada da agIA, I3, decisão #6 a, revisão): o CSS também mostra texto ao usuário (content: 'Agora', 'PDF'),
// então entra na varredura, fora dos comentários /* */.
test('CSS do app: nenhum "AgIA" fora de comentário',()=>{
 assert.ok(CSS.includes('instrutor/css/instrutor.css')&&CSS.includes('aluno/css/meu-progresso.css'),'achou as folhas de estilo');
 const sobras=CSS.flatMap(r=>linhasCom(ler(r).replace(/\/\*[\s\S]*?\*\//g,m=>m.replace(/[^\n]/g,'')),ANTIGA).map(l=>r+':'+l));
 assert.deepEqual(sobras,[]);
});

test('logotipo: nenhum "Ag<em" nos HTML e JS do app',()=>{
 const sobras=[...HTML,...JS].flatMap(r=>linhasCom(ler(r),/Ag<em/).map(l=>r+':'+l));
 assert.deepEqual(sobras,[]);
});

test('JS do app: nenhum "AgIA" no código, fora dos comentários',()=>{
 assert.ok(JS.includes('shared/js/excelRelatorios.js')&&JS.includes('instrutor/js/painel.js'),'achou os scripts');
 const sobras=JS.flatMap(r=>{const f=ler(r);return f.includes('AgIA')?linhasCom(semComentarios(f),ANTIGA).map(l=>r+':'+l):[];});
 assert.deepEqual(sobras,[]);
});

test('textos novos com a MARCA (amostra) e o import da MARCA em quem a usa',()=>{
 const trechos={
  'shared/js/excelRelatorios.js':["texto(MARCA+' - Gestão Inteligente de Agenda',ESTILO.titulo)","return MARCA+'_Relatorio_'","<dc:creator>'+MARCA+'</dc:creator>"],
  'shared/js/pdfRelatorios.js':["doc.setProperties({title:MARCA+' - '+titulo,author:MARCA,subject:periodo});","const nome=MARCA+'_Relatorio_'"],
  'shared/components/painelAdministrativo.js':["document.title=NOMES_PERFIL[op.perfil]+' | '+MARCA;","firstElementChild.textContent=MARCA;"],
  'instrutor/js/checklist.js':["'Checklist enviado. A '+MARCA+' registrou os itens que precisam de manutenção e avisou a equipe.'"],
  'nivel-1-operador/js/components/painelOperador.js':['"Acompanhe os atestados dos alunos. A " + MARCA + " envia cada um direto para a decisão da Gerência."'],
  'aluno/js/meu-progresso.js':['MARCA + " — Erro ao carregar o progresso:"'],
  'nivel-1-operador/js/components/unidadeOperador.js':["'Liberação revogada. A '+MARCA+' avisou o aluno.'"],
  'nivel-1-operador/js/dominioOperador.js':["nome+' já tinha acesso à '+MARCA+' e foi cadastrado como aluno."],
 };
 for(const [arquivo,lista] of Object.entries(trechos))for(const t of lista)assert.ok(ler(arquivo).includes(t),arquivo+': '+t);
 const index=ler('index.html');
 assert.match(index,/<title>agIA \| Gestão Inteligente de Agenda<\/title>/);
 assert.equal(index.match(/<strong>ag<em style="color:#1fb6e8;font-style:normal">IA<\/em><\/strong>/g)?.length,2);
 assert.match(ler('nivel-1-operador/html/operador-cfc.html'),/aria-label="agIA, início">agIA<span>/);
 // Quem usa a MARCA no código importa de shared/js/marca.js (sem o import, o texto quebra só na hora em que aparece).
 const usam=JS.filter(r=>r!=='shared/js/marca.js'&&/(?<![\w$.])MARCA(?![\w$])/.test(semComentarios(ler(r))));
 assert.ok(usam.length>=30,'achou quem usa a MARCA');
 for(const r of usam){
  const m=/^import\s*\{\s*MARCA\s*\}\s*from\s*['"]([^'"]+)['"];\r?$/m.exec(ler(r));
  assert.ok(m,r+': usa a MARCA sem importar');
  assert.equal(path.posix.join(path.posix.dirname(r),m[1]),'shared/js/marca.js',r);
 }
});
