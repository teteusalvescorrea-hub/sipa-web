// 15/12/2026 (pedido do João: baixar os dados de cada indicador): o botão de baixar (aria, título, ocupado, não sobe para
// o cartão clicável, erro vira aviso), o botão em cada peça (cartão, lista, seção, tabela, gráfico e placar), a conversão
// do IndicadorExportacaoReadDto em .xlsx (tipos das colunas e nome do arquivo sem acento), os serviços
// (GET indicadores/<grupo>/exportar sem cache e com a mesma checagem do grupo; instrutor/me/exportar) e o stub do laboratório.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import {instalarDom,instalarFetch,rota,buscar,todos,esperar,No} from './indicadores-dom.mjs';

instalarDom();
globalThis.document.createElementNS=(_,tag)=>new No(tag);
const rede=instalarFetch();
const C=await import('../shared/components/indicadores/index.js');
const {placarOrdenado}=await import('../shared/components/indicadores/placar.js');
const {criarExcelRelatorio,ESTILO}=await import('../shared/js/excelRelatorios.js');
const L=await import('../dev/indicadoresLocal.js');
const X=await import('../dev/indicadoresExportarLocal.js');
const {criarServicoAdministrativoIntegrado,mapaUnidades}=await import('../shared/js/services/administracaoIntegrada.js');
const {permissoesDoPerfil}=await import('../shared/js/permissoesAdministrativas.js');
const {exportarIndicadorInstrutor}=await import('../instrutor/js/services/instrutorIntegrado.js');

// Clique e tecla que sobem pelos pais (o DOM dos testes não propaga), respeitando o stopPropagation.
function evento(tipo,alvo,extra={}){const e={type:tipo,target:alvo,parado:false,cancelado:false,stopPropagation(){this.parado=true;},preventDefault(){this.cancelado=true;},...extra};return e;}
function subir(no,tipo,extra){const e=evento(tipo,no,extra);for(let n=no;n&&!e.parado;n=n.parentNode)n['on'+tipo]?.(e);return e;}
const DTO={chave:'aulasRealizadas',titulo:'Aulas realizadas',criterio:'Realizada ÷ base.',escopo:'Unidade Cobilândia',de:'2026-11-15',ate:'2026-12-14',
 colunas:[{nome:'Período',tipo:'texto'},{nome:'Data e hora',tipo:'dataHora'},{nome:'Data',tipo:'data'},{nome:'Aulas',tipo:'numero'},{nome:'Taxa',tipo:'percentual'},{nome:'Situação',tipo:'texto'},{nome:'Referência',tipo:'texto'}],
 linhas:[['Atual','2026-12-01T09:00:00','2026-12-01',3,85.5,'pendente','RQE4B21'],['Anterior',null,'',null,null,null,null]]};
function abrirZip(bytes){
 const b=Buffer.from(bytes),fim=b.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06])),total=b.readUInt16LE(fim+10),arquivos={};let p=b.readUInt32LE(fim+16);
 for(let i=0;i<total;i++){const tamanho=b.readUInt32LE(p+20),nomeLen=b.readUInt16LE(p+28),local=b.readUInt32LE(p+42),nome=b.toString('utf8',p+46,p+46+nomeLen),ini=local+30+b.readUInt16LE(local+26)+b.readUInt16LE(local+28);
  const dados=b.subarray(ini,ini+tamanho);assert.equal(zlib.crc32(dados),b.readUInt32LE(p+16));arquivos[nome]=dados.toString('utf8');p+=46+nomeLen+b.readUInt16LE(p+30)+b.readUInt16LE(p+32);}
 return arquivos;
}

test('botaoBaixar: sem aoBaixar não existe; ícone escondido, aria-label e title da decisão',()=>{
 assert.equal(C.botaoBaixar({rotulo:'X'}),null);
 const b=C.botaoBaixar({rotulo:'Aulas realizadas',aoBaixar:()=>{}});
 assert.equal(b.tagName,'BUTTON');assert.equal(b.type,'button');assert.ok('indBaixar' in b.dataset);
 assert.equal(b.getAttribute('aria-label'),'Baixar dados: Aulas realizadas');assert.equal(b.title,'Baixar os dados deste indicador (Excel)');
 assert.equal(b.children[0].getAttribute('aria-hidden'),'true');assert.equal(b.textContent,'');
});

test('botaoBaixar: desabilitado com aria-busy durante a promessa e um download por vez',async()=>{
 let soltar,vezes=0;const b=C.botaoBaixar({rotulo:'Ocupação',aoBaixar:()=>{vezes++;return new Promise(r=>{soltar=r;});}});
 const p=b.baixar();assert.equal(b.disabled,true);assert.equal(b.getAttribute('aria-busy'),'true');
 b.baixar();assert.equal(vezes,1);
 soltar();await p;assert.equal(b.disabled,false);assert.equal(b.getAttribute('aria-busy'),null);
});

test('botaoBaixar no cartão clicável: o clique e o Enter/Espaço não abrem o cartão',async()=>{
 let abriu=0,baixou=0;
 const c=C.cartaoNumero({valor:88,formato:'percentual'},{rotulo:'Aulas realizadas',aoClicar:()=>abriu++,aoBaixar:async()=>{baixou++;}});
 const b=buscar(c,'[data-ind-baixar]');assert.ok(b);assert.ok(c.classList.contains('ind-com-baixar'));
 const e=subir(b,'click');assert.ok(e.parado&&e.cancelado);await esperar();assert.equal(baixou,1);assert.equal(abriu,0);
 for(const key of ['Enter',' ']){const k=subir(b,'keydown',{key});assert.ok(k.parado&&k.cancelado);await esperar();}
 assert.equal(baixou,3);assert.equal(abriu,0);
 assert.ok(subir(b,'keyup',{key:' '}).parado);
 // O cartão continua abrindo pelo próprio clique, e o nome dele não leva o botão.
 subir(c,'click');assert.equal(abriu,1);assert.equal(buscar(c,'.ind-num-rot').textContent,'Aulas realizadas');
});

test('erro vira aviso: notificar quando vem; sem ele, o aviso no bloco .ind (o painel continua)',async()=>{
 const avisos=[];const b=C.botaoBaixar({rotulo:'Frota',aoBaixar:async()=>{throw new Error('Você não tem acesso aos indicadores desta unidade.');},notificar:t=>avisos.push(t)});
 await b.baixar();assert.deepEqual(avisos,['Você não tem acesso aos indicadores desta unidade.']);assert.equal(b.disabled,false);
 const raiz=C.raizIndicadores('Teste'),lista=C.blocoLista({total:1,itens:[]},{titulo:'Pendências da frota',aoBaixar:async()=>{throw new Error('A exportação passou de 50.000 linhas.');}});
 raiz.append(lista);await buscar(lista,'[data-ind-baixar]').baixar();
 const aviso=buscar(raiz,'[data-ind-aviso-baixar]');assert.ok(aviso);assert.equal(aviso.getAttribute('role'),'alert');assert.equal(aviso.textContent,'A exportação passou de 50.000 linhas.');
 assert.ok(buscar(raiz,'.ind-lista'));clearTimeout(aviso.temporizador);
});

test('cada peça com aoBaixar ganha um botão (rótulo certo); sem aoBaixar, nada muda',()=>{
 const f=()=>{},um=(no,rot)=>{const bs=todos(no,'[data-ind-baixar]');assert.equal(bs.length,1,rot);assert.equal(bs[0].getAttribute('aria-label'),'Baixar dados: '+rot);};
 um(C.cartaoNumero({valor:1},{rotulo:'Novos alunos',aoBaixar:f}),'Novos alunos');
 um(C.cartaoNumero({valor:1},{rotulo:'Novos',rotuloBaixar:'Novos alunos',aoBaixar:f}),'Novos alunos');
 const l=C.blocoLista({total:2,itens:[]},{titulo:'Aulas em risco',aoBaixar:f});um(l,'Aulas em risco');assert.equal(l.children[1].dataset.indBaixar,'');
 const s=C.secao('Instrutores',[C.el('p','x')],{acao:{texto:'Ver todos',aoClicar:f},aoBaixar:f});um(s,'Instrutores');assert.ok(buscar(s,'.ind-secao-acoes'));
 um(C.secao('',[C.el('p','x')],{rotulo:'Ocupação por hora',aoBaixar:f}),'Ocupação por hora');
 const t=C.tabela({rotulo:'Placar',colunas:[{rotulo:'A'}],linhas:[{celulas:['1']}],aoBaixar:f});um(t,'Placar');assert.ok(t.classList.contains('ind-tabela-envelope'));
 const g=C.graficoBarras({titulo:'Ocupação por hora do dia',pontos:[{rotulo:'7h',valor:50}],aoBaixar:f});um(g,'Ocupação por hora do dia');assert.ok(buscar(g,'.ind-grafico-cab').classList.contains('ind-com-baixar'));
 const placar=L.indicadoresRedeLocal({}).placar;um(placarOrdenado(placar,{rotulo:'Operação por unidade',aoBaixar:f}),'Operação por unidade');
 // Sem aoBaixar: nenhum botão e a tabela volta a caixa de sempre.
 for(const no of [C.cartaoNumero({valor:1},{rotulo:'x'}),C.blocoLista({total:0,itens:[]},{titulo:'x'}),C.secao('x',[]),C.graficoBarras({titulo:'x',pontos:[]}),placarOrdenado(placar,{rotulo:'x'})])assert.equal(todos(no,'[data-ind-baixar]').length,0);
 assert.ok(C.tabela({rotulo:'x',colunas:[],linhas:[]}).classList.contains('ind-tabela-caixa'));
});

test('nome do arquivo: <chave>-<unidade ou rede>-<período>.xlsx, sem acento',()=>{
 assert.equal(C.nomeArquivoExportacao(DTO),'aulasRealizadas-cobilandia-2026-11-15-a-2026-12-14.xlsx');
 assert.equal(C.nomeArquivoExportacao({...DTO,escopo:'Rede (4 unidades)'}),'aulasRealizadas-rede-2026-11-15-a-2026-12-14.xlsx');
 assert.equal(C.nomeArquivoExportacao({...DTO,chave:'semPresenca',escopo:'Meus dados',de:'2026-12-15',ate:'2026-12-15'}),'semPresenca-meus-dados-2026-12-15.xlsx');
 assert.equal(C.nomeArquivoExportacao(DTO,{unidade:'São José / Itaparica'}),'aulasRealizadas-sao-jose-itaparica-2026-11-15-a-2026-12-14.xlsx');
 assert.equal(C.nomeArquivoExportacao({Chave:'ocupacao',Escopo:'Unidade Vila Velha',De:'2026-12-01',Ate:'2026-12-07'}),'ocupacao-vila-velha-2026-12-01-a-2026-12-07.xlsx');
});

test('conversão: cada coluna pelo tipo (data, data e hora de Brasília, número, percentual e texto sem tradução)',()=>{
 const {relatorio,meta}=C.relatorioDaExportacao(DTO);
 assert.deepEqual(relatorio.tipos,['texto','dataHora','data','numero','percentual','texto','texto']);assert.equal(meta.nomeArquivo,'aulasRealizadas-cobilandia-2026-11-15-a-2026-12-14.xlsx');
 assert.equal(meta.unidade,'Cobilândia');assert.equal(meta.observacao,'Realizada ÷ base.');
 const x=criarExcelRelatorio(relatorio,meta,new Date('2026-12-15T12:00:00Z'));assert.equal(x.nome,meta.nomeArquivo);
 const folha=abrirZip(x.bytes)['xl/worksheets/sheet1.xml'];
 assert.ok(folha.includes('Dados do indicador: Aulas realizadas'));assert.ok(!folha.includes('Resumo do período'));assert.ok(folha.includes('Observação: Realizada ÷ base.'));
 const linha=[...folha.matchAll(/<row r="(\d+)">(.*?)<\/row>/g)].find(m=>m[2].includes('>Atual<'))[2];
 const cel=[...linha.matchAll(/<c r="([A-Z]+)\d+"(?: s="(\d+)")?(?: t="inlineStr")?>(?:<v>([^<]*)<\/v>|<is><t xml:space="preserve">([^<]*)<\/t><\/is>)<\/c>/g)].map(m=>({s:Number(m[2]||0),v:m[3],t:m[4]}));
 assert.deepEqual(cel[1],{s:ESTILO.dataHora,v:String(46357+9/24),t:undefined});
 assert.deepEqual(cel[2],{s:ESTILO.data,v:'46357',t:undefined});
 assert.deepEqual(cel[3],{s:ESTILO.numero,v:'3',t:undefined});assert.deepEqual(cel[4],{s:ESTILO.percentual,v:'85.5',t:undefined});
 // Texto vai como veio (sem o "Pendente" nem o "Registro administrativo vinculado" dos relatórios).
 assert.equal(cel[5].t,'pendente');assert.equal(cel[6].t,'RQE4B21');
 // Vazio continua célula de texto vazia (a linha Anterior).
 const anterior=[...folha.matchAll(/<row r="(\d+)">(.*?)<\/row>/g)].find(m=>m[2].includes('>Anterior<'))[2];assert.ok(!anterior.includes('<v>'));
});

test('baixarIndicador: chama o serviço do grupo com o filtro e baixa o .xlsx; instrutor pelo método dele; sem rota, erro claro',async()=>{
 const pedidos=[],salvos=[];
 const servico={exportarIndicador:async(...a)=>{pedidos.push(a);return DTO;},exportarIndicadorInstrutor:async c=>{pedidos.push(['instrutor',c]);return {...DTO,chave:c,escopo:'Meus dados'};}};
 const salvar=async(r,m)=>{salvos.push([r,m]);return {nome:m.nomeArquivo};};
 assert.deepEqual(await C.baixarIndicador(servico,'unidade','aulasRealizadas',{dias:30,unidadeId:'g-cobi'},{salvar}),{nome:'aulasRealizadas-cobilandia-2026-11-15-a-2026-12-14.xlsx',linhas:2});
 assert.deepEqual(pedidos[0],['unidade','aulasRealizadas',{dias:30,unidadeId:'g-cobi'}]);
 assert.equal((await C.baixarIndicador(servico,'instrutor','semPresenca',{},{salvar})).nome,'semPresenca-meus-dados-2026-11-15-a-2026-12-14.xlsx');assert.deepEqual(pedidos[1],['instrutor','semPresenca']);
 await assert.rejects(()=>C.baixarIndicador({exportarIndicador:async()=>null},'rede','placar',{},{salvar}),/ainda não está disponível/);
 await assert.rejects(()=>C.baixarIndicador({},'rede','placar',{},{salvar}),/não está disponível/);
 // baixador: sem o método no serviço, sem botão (aoBaixar undefined); com ele, lê o filtro no clique.
 assert.equal(C.baixador({},'unidade',{})('ocupacao'),undefined);
 let filtro={dias:7};const aoBaixar=C.baixador(servico,'negocio',()=>filtro,{salvar})('conversao');filtro={dias:90};await aoBaixar();
 assert.deepEqual(pedidos.at(-1),['negocio','conversao',{dias:90}]);
 // O download de verdade (Blob + <a download>), sem o salvar dos testes.
 const r=await C.baixarIndicador(servico,'unidade','aulasRealizadas',{});assert.equal(r.nome,'aulasRealizadas-cobilandia-2026-11-15-a-2026-12-14.xlsx');
});

const UNIDADES=mapaUnidades([{id:'g-cobi',nome:'Cobilândia'},{id:'g-sr',nome:'Santa Rita'}]);
const gerente={id:'eq2',nome:'Gerente',perfil:'gerencia',nivel:2,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('gerencia')};
const master={id:'eq3',nome:'Master',perfil:'master',nivel:3,unidade:'Cobilândia',unidades:['Cobilândia','Santa Rita'],permissoes:permissoesDoPerfil('master')};
const recepcao={id:'eq1',nome:'Recepção',perfil:'operador',nivel:1,unidade:'Cobilândia',unidades:['Cobilândia'],permissoes:permissoesDoPerfil('operador')};

test('serviço da equipe: GET indicadores/<grupo>/exportar com o filtro do grupo, sem cache e com a mesma checagem',async()=>{
 rede.respostas=[rota('/exportar',DTO)];rede.chamadas.length=0;
 const s=criarServicoAdministrativoIntegrado(gerente,UNIDADES);
 assert.deepEqual(await s.exportarIndicador('unidade','ocupacao',{dias:7,categoria:'B'}),DTO);
 const url=rede.chamadas.at(-1).url;assert.match(url,/\/api\/indicadores\/unidade\/exportar\?/);for(const p of ['chave=ocupacao','dias=7','categoria=2','unidadeId=g-cobi'])assert.ok(url.includes(p),p);
 await s.exportarIndicador('unidade','ocupacao',{dias:7,categoria:'B'});assert.equal(rede.chamadas.length,2,'sem cache: cada clique lê de novo');
 await s.exportarIndicador('carros','carros',{unidadeId:'g-sr'});assert.match(rede.chamadas.at(-1).url,/indicadores\/carros\/exportar\?.*unidadeId=g-sr/);
 await s.exportarIndicador('aprovacao','rankingInstrutores',{dias:90});assert.ok(!rede.chamadas.at(-1).url.includes('unidadeId'));
 await assert.rejects(()=>s.exportarIndicador('rede','placar',{}),/Somente o Master/);
 await assert.rejects(()=>s.exportarIndicador('xyz','a',{}),/Grupo de indicadores desconhecido/);
 await assert.rejects(()=>s.exportarIndicador('toString','a',{}),/Grupo de indicadores desconhecido/);
 await assert.rejects(()=>s.exportarIndicador('unidade','',{}),/sem chave/);
 await criarServicoAdministrativoIntegrado(master,UNIDADES).exportarIndicador('rede','placar',{dias:30,unidadeId:'g-sr'});
 assert.match(rede.chamadas.at(-1).url,/indicadores\/rede\/exportar\?/);assert.ok(!rede.chamadas.at(-1).url.includes('unidadeId'));
 const n=rede.chamadas.length;const r=criarServicoAdministrativoIntegrado(recepcao,UNIDADES);
 await assert.rejects(()=>r.exportarIndicador('unidade','ocupacao',{}),/Permissão insuficiente/);assert.equal(rede.chamadas.length,n);
 await r.exportarIndicador('recepcao','alunosParados',{dias:90,unidadeId:'g-sr'});assert.match(rede.chamadas.at(-1).url,/indicadores\/recepcao\/exportar\?chave=alunosParados$/);
 // Rota ausente: null (a tela avisa).
 rede.respostas=[];assert.equal(await s.exportarIndicador('negocio','abono',{}),null);
});

test('serviço do instrutor: GET indicadores/instrutor/me/exportar?chave=...; sem a rota, null',async()=>{
 rede.respostas=[rota('/api/indicadores/instrutor/me/exportar',{...DTO,chave:'aulasDadas'})];
 assert.equal((await exportarIndicadorInstrutor('aulasDadas')).chave,'aulasDadas');assert.match(rede.chamadas.at(-1).url,/\/api\/indicadores\/instrutor\/me\/exportar\?chave=aulasDadas$/);
 rede.respostas=[];assert.equal(await exportarIndicadorInstrutor('aulasDadas'),null);
 await assert.rejects(()=>exportarIndicadorInstrutor(''),/sem chave/);
});

test('laboratório: o stub monta as 46 chaves com as colunas do contrato, sem CPF, telefone, e-mail ou R$; mesmo corte',async()=>{
 const master3={nivel:3,permissoes:['relatorios']};let total=0;
 for(const [grupo,chaves] of Object.entries(X.CHAVES_EXPORTACAO))for(const chave of chaves){
  const d=await X.exportarIndicadorLocal(grupo,chave,{dias:30},master3);total++;
  assert.ok(d.linhas.length>0,grupo+'/'+chave);assert.ok(d.linhas.every(l=>l.length===d.colunas.length),grupo+'/'+chave);
  for(const c of d.colunas){assert.ok(C.TIPOS_EXPORTACAO.includes(c.tipo),c.nome);assert.doesNotMatch(c.nome,/CPF|telefone|e-mail|email|R\$|valor/i);}
 }
 assert.equal(total,46);
 await assert.rejects(()=>X.exportarIndicadorLocal('unidade','satisfacao',{},master3),/Indicador desconhecido/);
 await assert.rejects(()=>X.exportarIndicadorLocal('rede','placar',{},{nivel:2}),/Somente o Master/);
 const s=L.indicadoresLocal({nivel:2,permissoes:permissoesDoPerfil('gerencia')});
 await assert.rejects(()=>s.exportarIndicador('carros','carros',{unidadeId:'u-vila-velha'}),/não tem acesso/);
 const d=await s.exportarIndicador('unidade','ocupacaoPorHora',{dias:7});assert.equal(d.escopo,'Unidade Cobilândia');assert.equal(d.linhas.length,16);
});
