// 06/12/2026 (indicadores): peças comuns das telas de indicadores (Gerência, Master, Recepção e Instrutor), no visual
// enxuto aprovado (previas/paineis-indicadores/enxuto). Estilo em shared/css/indicadores.css (classes ind-*), claro e
// escuro pelo tema do sistema. Regras do João: rótulo curto, valor, seta com a variação e status com ícone e palavra;
// a explicação vai só no title; listas com contagem, o mais antigo, até 3 linhas e "Ver todos".
// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): tudo o que abre
// algo vira clicável com o MESMO visual (cursor, hover e foco visível; a explicação só no title ou no aria-label). Sem a
// função (laboratório, testes, perfil sem a tela), o elemento fica como antes, sem clique morto. CONTRATO:
//  cartaoNumero(n, {aoClicar, rotuloAcao})      → o cartão vira botão (role=button, Enter/Espaço, data-ind-abre);
//  blocoLista(lista, {aoVerTodos, aoAbrirLista}) → o título (h3 > button.ind-lista-abrir) e o número
//                                                  (button.ind-lista-qtd) abrem o mesmo destino do "Ver todos";
//                                                  aoAbrirLista: false tira, uma função troca o destino;
//  tabela: célula {texto | no, aoClicar, rotulo} → button.ind-celula-abrir (data-ind-abrir-celula) dentro do td;
//  graficoBarras({aoAbrirPonto(ponto, i)})       → cada barra vira botão (data-ind-abrir-ponto);
//  tornarClicavel(no, aoClicar, rotulo)          → o mesmo do cartão para outro bloco (ex.: um cartão próprio da tela).
// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados"): aoBaixar() e rotuloBaixar em
// cartaoNumero, blocoLista, secao, tabela e graficoBarras (e no placarOrdenado/blocoOrdenavel de placar.js) põem o
// botão de baixar (exportar.js: button.ind-baixar[data-ind-baixar]) no canto do cartão ou no cabeçalho. rotuloBaixar
// (padrão: o rótulo ou título do bloco) entra no aria-label "Baixar dados: <rotuloBaixar>". Sem aoBaixar, nada muda.
import {PERIODOS,PERIODO_PADRAO,textoPeriodo,formatarValor,unidadeDoFormato,variacao,statusDo,textoMeta,textoMaisAntigo,prazoDoItem} from './formato.js';
import {botaoBaixar} from './exportar.js';

const CSS=new URL('../../css/indicadores.css',import.meta.url).href;

export function el(tag,texto,classe){const n=document.createElement(tag);if(texto!=null)n.textContent=texto;if(classe)n.className=classe;return n;}
const ehNo=x=>!!x&&typeof x==='object'&&('nodeType' in x||'tagName' in x);
const comoNo=x=>ehNo(x)?x:document.createTextNode(String(x??''));
const juntar=(pai,filhos)=>{for(const f of [].concat(filhos??[]))if(f!=null&&f!==false&&f!=='')pai.append(comoNo(f));return pai;};

// As páginas da equipe e do Instrutor já trazem o <link data-css-indicadores>; em outra página, o CSS entra aqui.
export function carregarCssIndicadores(){
 if(typeof document==='undefined'||document.querySelector('link[data-css-indicadores]'))return;
 const l=document.createElement('link');l.rel='stylesheet';l.href=CSS;l.dataset.cssIndicadores='';document.head.append(l);
}

// Raiz de cada tela: .ind (o container das medidas responsivas e das cores do tema).
export function raizIndicadores(rotulo){const r=el('section',undefined,'ind');r.dataset.ind='';if(rotulo)r.setAttribute('aria-label',rotulo);return r;}
export const negrito=t=>el('b',t);

// Botão com cara de link ("Ver todos →"). semSeta: sem a seta (ex.: "Tentar novamente").
export function botaoLink(texto,aoClicar,{rotulo,semSeta=false,classe=''}={}){
 const b=el('button',texto,'ind-link'+(semSeta?' ind-sem-seta':'')+(classe?' '+classe:''));b.type='button';b.onclick=e=>{e?.preventDefault?.();aoClicar?.(e);};
 if(rotulo)b.setAttribute('aria-label',rotulo);return b;
}

// 15/12/2026 (pedido do João: o clique leva direto ao lugar): um bloco que não é <button> (o cartão) vira botão
// acessível: role, foco pelo teclado, Enter e Espaço. rotulo: o aria-label (sem ele, o nome é o texto do bloco).
export function tornarClicavel(no,aoClicar,rotulo){
 if(typeof aoClicar!=='function')return no;
 no.classList.add('ind-abre');no.dataset.indAbre='';no.tabIndex=0;no.setAttribute('role','button');if(rotulo)no.setAttribute('aria-label',rotulo);
 no.onclick=e=>{e?.preventDefault?.();aoClicar(e);};
 no.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault?.();aoClicar(e);}};
 return no;
}

// ---------------------------------------------------------------- filtros
function selectNativo(opcoes,valor,rotulo){
 const s=el('select',undefined,'ind-sel');s.dataset.semBusca='';s.setAttribute('aria-label',rotulo);
 for(const [v,t] of opcoes){const o=el('option',t);o.value=String(v);if(String(v)===String(valor))o.selected=true;s.append(o);}
 s.value=String(valor??'');return s;
}
const campoFiltro=(rotulo,controle)=>{const l=el('label',undefined,'ind-campo');l.append(el('span',rotulo,'ind-sr'),controle);return l;};
// "Últimos 7 / 30 / 90 dias". aoMudar(dias:number).
export function seletorPeriodo(valor=PERIODO_PADRAO,aoMudar){
 const s=selectNativo(PERIODOS.map(d=>[d,textoPeriodo(d)]),valor,'Período');s.dataset.indPeriodo='';
 s.onchange=()=>aoMudar?.(Number(s.value));return campoFiltro('Período',s);
}
// Unidades da resposta da API ([{id,nome}]); com menos de 2, não aparece (null). aoMudar(id).
export function seletorUnidade(unidades,valor,aoMudar){
 if(!Array.isArray(unidades)||unidades.length<2)return null;
 const s=selectNativo(unidades.map(u=>[u.id,u.nome]),valor??unidades[0].id,'Unidade');s.dataset.indUnidade='';
 s.onchange=()=>aoMudar?.(s.value);return campoFiltro('Unidade',s);
}
// 14/12/2026 (indicadores de negócio): "Todas as categorias / Categoria A / B / D" (a mesma régua para todos os blocos
// da tela). Valor: '' (todas) ou 1, 2, 3 (como a API). aoMudar(categoria: number | null).
export const CATEGORIAS_INDICADORES=Object.freeze([[1,'A'],[2,'B'],[3,'D']]);
export function seletorCategoria(valor,aoMudar){
 const s=selectNativo([['','Todas as categorias'],...CATEGORIAS_INDICADORES.map(([v,l])=>[v,'Categoria '+l])],valor??'','Categoria');s.dataset.indCategoria='';
 s.onchange=()=>aoMudar?.(s.value?Number(s.value):null);return campoFiltro('Categoria',s);
}
// Faixa do topo do bloco: título opcional à esquerda e os filtros à direita. 14/12/2026 (indicadores de negócio):
// inicio = um nó antes do título (o "← Rede" do Master ao abrir uma unidade).
export function preencherCabecalho(cab,{titulo,filtros=[],inicio}={}){
 cab.replaceChildren();if(inicio)cab.append(inicio);if(titulo)cab.append(el('h2',titulo,'ind-cab-titulo'));
 const lista=filtros.filter(Boolean);if(lista.length){const g=el('div',undefined,'ind-filtros');g.setAttribute('role','group');g.setAttribute('aria-label','Filtros');g.append(...lista);cab.append(g);}
 return cab;
}
export const cabecalho=opcoes=>preencherCabecalho(el('div',undefined,'ind-cab'),opcoes);

// ---------------------------------------------------------------- seções
// Bloco com título (h2) e, opcional, a ação à direita ({texto, aoClicar}, ex.: "Ver todos").
let sequencia=0;
// 15/12/2026: aoBaixar e rotuloBaixar (padrão: o título ou o rotulo) = o botão de baixar à direita do cabeçalho (junto
// da ação); sem título, numa faixa só com ele.
export function secao(titulo,conteudo,{acao,chave,rotulo,aoBaixar,rotuloBaixar}={}){
 const s=el('section',undefined,'ind-secao');if(chave)s.dataset.indSecao=chave;
 const baixar=botaoBaixar({rotulo:rotuloBaixar||titulo||rotulo,aoBaixar});
 if(titulo){const cab=el('div',undefined,'ind-secao-cab'),h=el('h2',titulo,'ind-secao-titulo');h.id='ind-t-'+(chave||'s')+'-'+(++sequencia);s.setAttribute('aria-labelledby',h.id);cab.append(h);
  const link=acao?botaoLink(acao.texto||'Ver todos',acao.aoClicar,{rotulo:(acao.texto||'Ver todos')+': '+titulo}):null;
  if(baixar){const g=el('span',undefined,'ind-secao-acoes');if(link)g.append(link);g.append(baixar);cab.append(g);}else if(link)cab.append(link);
  s.append(cab);}
 else{if(rotulo)s.setAttribute('aria-label',rotulo);if(baixar){const cab=el('div',undefined,'ind-secao-cab ind-secao-cab-baixar');cab.append(baixar);s.append(cab);}}
 return juntar(s,conteudo);
}

// ---------------------------------------------------------------- números
// n: o bloco NUMERO da API. opções:
//  rotulo (2 a 4 palavras) · chave (data-ind-numero) · valorTexto (troca o valor escrito, ex.: "13") · unidade (troca a
//  unidade, ex.: "de 14 carros"; '' tira) · status (troca o da API: ok | atencao | fora | null) · meta (troca "meta 90%";
//  '' tira) · prefixoMeta ("limite") · extra (1 linha embaixo: texto, nós ou lista; use negrito() nos números) ·
//  dica (troca o title, que por padrão é n.dica) · aoClicar() (15/12/2026: o cartão abre a tela com a informação, já
//  filtrada; sem ele, não clica) · rotuloAcao (a ação no aria-label do cartão clicável, depois do que ele mostra) ·
//  aoBaixar() e rotuloBaixar (15/12/2026: o botão de baixar no canto de cima; padrão do rótulo: rotulo).
export function cartaoNumero(n,{rotulo,chave,valorTexto,unidade,status,meta,prefixoMeta='meta',extra,dica,aoClicar,rotuloAcao,aoBaixar,rotuloBaixar}={}){
 const c=el('article',undefined,'ind-cartao ind-num');if(chave)c.dataset.indNumero=chave;
 const titulo=dica??n?.dica;if(titulo)c.title=titulo;
 const formato=n?.formato||'numero',semValor=valorTexto==null&&n?.valor==null;
 const valor=el('div',valorTexto??formatarValor(n?.valor,formato),'ind-num-val');
 const u=unidade!==undefined?unidade:semValor?'':unidadeDoFormato(formato,n?.valor);
 if(u)valor.append(el('span',u,'ind-num-un'+(u==='%'?' ind-colado':'')));
 const linha=el('div',undefined,'ind-num-linha'),v=variacao(n);
 if(v){const d=el('span',v.texto,'ind-delta ind-'+v.direcao+(v.classe!==v.direcao?' ind-'+v.classe:''));d.title='Contra o período anterior';linha.append(d);}
 const st=statusDo(status!==undefined?status:n?.status);if(st)linha.append(el('span',st.texto,'ind-status ind-'+st.classe));
 const m=meta!==undefined?meta:textoMeta(n,prefixoMeta);if(m)linha.append(el('span',m,'ind-num-meta'));
 c.append(el('div',rotulo,'ind-num-rot'),valor);if(linha.children.length)c.append(linha);
 if(extra!=null&&extra!=='')c.append(juntar(el('div',undefined,'ind-num-extra'),extra));
 tornarClicavel(c,aoClicar,rotuloAcao?nomeDoCartao(c,rotuloAcao):undefined);
 return comBaixar(c,botaoBaixar({rotulo:rotuloBaixar||rotulo,aoBaixar}));
}
// 15/12/2026: o botão de baixar no canto do cartão (posição absoluta; o rótulo/título deixa a folga dele).
function comBaixar(caixa,botao){if(botao){caixa.classList.add('ind-com-baixar');caixa.append(botao);}return caixa;}
// 15/12/2026 (revisão): o aria-label do cartão clicável toma o lugar do conteúdo no leitor de tela; por isso ele leva o
// que o cartão mostra e depois a ação. Ex.: "Aulas realizadas: 88%, ↑ 3 p.p.. Abrir o relatório de aulas realizadas".
// rotuloAcao com o rótulo na frente ("Aulas realizadas: abrir...") vale também (o rótulo não se repete).
const textoDe=(c,sel)=>String(c.querySelector?.(sel)?.textContent||'').replace(/\s+/g,' ').trim();
function nomeDoCartao(c,acao){
 const rot=textoDe(c,'.ind-num-rot'),partes=[textoDe(c,'.ind-num-val'),textoDe(c,'.ind-num-linha'),textoDe(c,'.ind-num-extra')].filter(Boolean);
 const semRotulo=rot&&acao.startsWith(rot+': ')?acao.slice(rot.length+2):acao,a=semRotulo.charAt(0).toUpperCase()+semRotulo.slice(1);
 return [rot,partes.join(', ')].filter(Boolean).join(': ')+'. '+a;
}
// Grade dos cartões: 3 colunas (colunas: 4 = 4); 2 colunas no estreito.
export function gradeNumeros(cartoes,{colunas=3}={}){const g=el('div',undefined,'ind-numeros'+(colunas===4?' ind-numeros-4':''));return juntar(g,cartoes);}

// ---------------------------------------------------------------- listas "Para resolver"
// lista: o bloco LISTA da API ({total, maisAntigoEm, itens}); null (sem permissão) → null (a grade pula). opções:
//  titulo · chave (data-ind-lista) · aoVerTodos() ("Ver todos", sem ele não aparece) · textoVerTodos ·
//  aoAbrirItem(item) (cada linha vira botão) · item(item) → {titulo, detalhe, meta} para trocar o que se escreve
//  (meta: texto, nó, {texto, classe, dica} ou null) · sub (texto ou (lista)=>texto, troca "mais antigo há 2 d") ·
//  vazio (texto com 0, padrão "Nada pendente") · vencido (palavra do item vencido, padrão "Vencido") · agora (testes) ·
//  aoAbrirLista() (15/12/2026: o título e o número abrem o mesmo destino do "Ver todos"; padrão: o aoVerTodos; false tira) ·
//  aoBaixar() e rotuloBaixar (15/12/2026: o botão de baixar no canto de cima, logo depois do título; padrão: titulo).
export function blocoLista(lista,{titulo,chave,aoVerTodos,textoVerTodos='Ver todos',aoAbrirItem,item,sub,vazio='Nada pendente',vencido,agora,aoAbrirLista,aoBaixar,rotuloBaixar}={}){
 if(lista==null)return null;
 const total=Number(lista.total)||0,a=el('article',undefined,'ind-cartao ind-lista');if(chave)a.dataset.indLista=chave;
 const abrir=typeof aoAbrirLista==='function'?aoAbrirLista:aoAbrirLista===undefined&&typeof aoVerTodos==='function'?aoVerTodos:null;
 const topo=el('div',undefined,'ind-lista-topo'),qtd=numeroDaLista(total,abrir,textoVerTodos+': '+titulo);
 const subTexto=typeof sub==='function'?sub(lista):sub??(total?textoMaisAntigo(lista,{agora}):vazio);
 topo.append(qtd);if(subTexto)topo.append(el('span',subTexto,'ind-lista-sub'));
 a.append(tituloDaLista(titulo,abrir,textoVerTodos));comBaixar(a,botaoBaixar({rotulo:rotuloBaixar||titulo,aoBaixar}));a.append(topo);
 const itens=(lista.itens||[]).slice(0,3);
 if(itens.length){const ul=el('ul',undefined,'ind-lista-itens');for(const i of itens)ul.append(linhaItem(i,{aoAbrirItem,item,vencido,agora}));a.append(ul);}
 if(aoVerTodos)a.append(botaoLink(textoVerTodos,aoVerTodos,{rotulo:textoVerTodos+': '+titulo,classe:'ind-lista-ver'}));
 return a;
}
// 15/12/2026 (pedido do João): o título (botão com cara de texto) e o número (fora do tab: o "Ver todos" já está nele)
// levam ao destino do "Ver todos". Sem destino, ficam como antes (h3 e span).
function tituloDaLista(titulo,abrir,textoVerTodos){
 const h=el('h3',abrir?null:titulo,'ind-lista-titulo');if(!abrir)return h;
 const b=el('button',titulo,'ind-lista-abrir');b.type='button';b.dataset.indAbrirLista='titulo';b.title=textoVerTodos;
 b.onclick=e=>{e?.preventDefault?.();abrir(e);};h.append(b);return h;
}
function numeroDaLista(total,abrir,rotulo){
 const classe='ind-lista-qtd'+(total?'':' ind-zero');if(!abrir)return el('span',String(total),classe);
 const b=el('button',String(total),classe);b.type='button';b.tabIndex=-1;b.dataset.indAbrirLista='numero';b.setAttribute('aria-label',total+' · '+rotulo);b.title=rotulo;
 b.onclick=e=>{e?.preventDefault?.();abrir(e);};return b;
}
function linhaItem(i,{aoAbrirItem,item,vencido,agora}){
 const v=item?.(i)||{},meta=v.meta!==undefined?v.meta:prazoDoItem(i,{agora,vencido});
 const li=el('li',undefined,'ind-item');if(i.id!=null)li.dataset.indItem=String(i.id);if(i.tipo)li.dataset.indTipo=i.tipo;
 const caixa=aoAbrirItem?el('button',undefined,'ind-item-abrir'):el('div',undefined,'ind-item-linha');
 if(aoAbrirItem){caixa.type='button';caixa.onclick=()=>aoAbrirItem(i);}
 if(i.dica)caixa.title=i.dica;
 const txt=el('span',undefined,'ind-item-txt');txt.append(el('strong',v.titulo??i.titulo??''));const detalhe=v.detalhe??i.detalhe;if(detalhe)txt.append(el('span',detalhe));
 caixa.append(txt);
 if(meta!=null&&meta!==''){const m=el('span',undefined,'ind-item-meta');
  if(typeof meta==='object'&&!ehNo(meta)){if(meta.texto){const t=el('span',meta.texto,'ind-tag'+(meta.classe?' ind-'+meta.classe:''));if(meta.dica)t.title=meta.dica;m.append(t);}}
  else m.append(comoNo(meta));
  if(m.children.length||m.textContent)caixa.append(m);}
 li.append(caixa);return li;
}
// Grade das listas: 4 colunas (auto: quantas couberem, mín. 260 px); 2 e depois 1 no estreito. Sem listas: null.
export function gradeListas(blocos,{auto=false}={}){const lista=[].concat(blocos).filter(Boolean);if(!lista.length)return null;const g=el('div',undefined,'ind-listas'+(auto?' ind-listas-auto':''));g.append(...lista);return g;}

// ---------------------------------------------------------------- tabela (placar, instrutores)
// colunas: [{rotulo, dica (title), esquerda}]. linhas: [{celulas, classe ('ind-rede' na linha da rede), chave}].
// Célula: texto ou número, nó, ou {texto, no, destaque ('melhor' | 'pior': fundo leve com ícone + ou −), dica}.
// 15/12/2026 (pedido do João): + aoClicar() e rotulo: o conteúdo vai num button.ind-celula-abrir (aria-label = o valor e
// o rotulo, ex.: "88% — Abrir Cobilândia no Resultado do aluno"). Sem aoClicar, como antes.
// A 1ª coluna fica fixa quando a tabela rola dentro da caixa.
// 14/12/2026 (indicadores por carro): cartoes: true = no bloco estreito (até 640 px) cada linha vira um cartão, com o
// rótulo da coluna em cima de cada valor (data-rotulo), sem rolagem lateral. Coluna com classe: vai no th e em cada td.
// 14/12/2026 (indicadores de negócio): cabeçalho ordenável. Coluna com ordenavel: true vira botão (aria-sort no th);
// ordem: {indice, direcao: 'asc' | 'desc'} marca a coluna da ordem atual; aoOrdenar(indice) é chamado no clique (quem
// chama reordena as linhas e redesenha: o padrão é o melhor primeiro e quem está abaixo da amostra fica no fim).
// 15/12/2026: aoBaixar e rotuloBaixar (padrão: rotulo) = uma faixa curta em cima da tabela com o botão de baixar à
// direita; a tabela volta dentro de div.ind-tabela-envelope (sem aoBaixar, volta a caixa, como antes). Na tabela que já
// está numa secao com título, prefira o aoBaixar da secao (fica no cabeçalho).
export function tabela({aoBaixar,rotuloBaixar,...opcoes}){
 const caixa=tabelaSo(opcoes),b=botaoBaixar({rotulo:rotuloBaixar||opcoes.rotulo,aoBaixar});
 if(!b)return caixa;
 const env=el('div',undefined,'ind-tabela-envelope'),barra=el('div',undefined,'ind-tabela-barra');barra.append(b);env.append(barra,caixa);return env;
}
function tabelaSo({rotulo,colunas,linhas,textoMelhor='acima da rede',textoPior='abaixo da rede',cartoes=false,ordem,aoOrdenar}){
 const caixa=el('div',undefined,'ind-tabela-caixa'+(cartoes?' ind-tabela-cartoes':''));caixa.tabIndex=0;caixa.setAttribute('role','region');caixa.setAttribute('aria-label',rotulo||'Tabela');
 const t=el('table',undefined,'ind-tabela'),thead=el('thead'),cab=el('tr'),corpo=el('tbody');
 colunas.forEach((c,i)=>{
  const ordenavel=!!c.ordenavel&&typeof aoOrdenar==='function',th=el('th',ordenavel?null:c.rotulo);th.scope='col';
  if(c.dica)th.title=c.dica;if(c.esquerda)th.className='ind-esq';if(c.classe)th.classList.add(c.classe);
  if(ordenavel){const atual=ordem?.indice===i,b=el('button',c.rotulo,'ind-ordenar'+(atual?' ind-ordem-'+ordem.direcao:''));b.type='button';b.dataset.indOrdenar=String(i);
   b.onclick=e=>{e?.preventDefault?.();aoOrdenar(i);};th.append(b);th.setAttribute('aria-sort',atual?(ordem.direcao==='asc'?'ascending':'descending'):'none');}
  cab.append(th);});
 thead.append(cab);
 for(const l of linhas){const tr=el('tr');if(l.classe)tr.className=l.classe;if(l.chave!=null)tr.dataset.indLinha=String(l.chave);
  l.celulas.forEach((c,i)=>{const v=c!=null&&typeof c==='object'&&!ehNo(c)?c:{[ehNo(c)?'no':'texto']:c},td=el('td');
   const conteudo=v.no??(v.texto==null||v.texto===''?'—':String(v.texto));
   if(typeof v.aoClicar==='function')td.append(botaoCelula(conteudo,v));else if(v.no)td.append(v.no);else td.textContent=conteudo;
   if(colunas[i]?.esquerda)td.classList.add('ind-esq');if(colunas[i]?.classe)td.classList.add(colunas[i].classe);if(cartoes&&colunas[i]?.rotulo)td.dataset.rotulo=colunas[i].rotulo;
   if(v.destaque==='melhor'||v.destaque==='pior'){td.classList.add('ind-'+v.destaque);td.append(el('span',' ('+(v.destaque==='melhor'?textoMelhor:textoPior)+')','ind-sr'));}
   if(v.dica)td.title=v.dica;tr.append(td);});
  corpo.append(tr);}
 t.append(thead,corpo);caixa.append(t);return caixa;
}
function botaoCelula(conteudo,{aoClicar,rotulo}){
 const b=el('button',undefined,'ind-celula-abrir');b.type='button';b.dataset.indAbrirCelula='';juntar(b,conteudo);
 if(rotulo){const valor=String(b.textContent||'').trim();b.setAttribute('aria-label',(valor?valor+' — ':'')+rotulo);b.title=rotulo;}
 b.onclick=e=>{e?.preventDefault?.();aoClicar(e);};return b;
}
export function legendaDestaque({melhor='Melhor que a rede',pior='Pior que a rede'}={}){const l=el('div',undefined,'ind-legenda');l.append(el('span',melhor,'ind-leg-melhor'),el('span',pior,'ind-leg-pior'));return l;}

// ---------------------------------------------------------------- gráfico (no máximo 1 por tela)
// Barras em CSS. pontos: [{rotulo (eixo), valor (0 a maximo), texto (o número em cima da barra; padrão o valor
// arredondado), dica (title)}]. referencia: {valor, texto} (linha e legenda, ex.: meta 80%). descricao: o resumo para o
// leitor de tela (pico e vales). 15/12/2026 (pedido do João): aoAbrirPonto(ponto, i) faz cada barra virar botão (o
// aria-label é a dica do ponto ou "rótulo: valor"); a área passa de imagem para grupo.
// 15/12/2026: aoBaixar e rotuloBaixar (padrão: titulo) = o botão de baixar no fim da legenda (figcaption).
export function graficoBarras({titulo,pontos=[],maximo=100,referencia,descricao,chave,vazio='Sem aulas no período.',aoAbrirPonto,aoBaixar,rotuloBaixar}){
 const f=el('figure',undefined,'ind-cartao ind-grafico');if(chave)f.dataset.indGrafico=chave;
 const cab=el('figcaption',undefined,'ind-grafico-cab');cab.append(el('span',titulo,'ind-grafico-titulo'));if(referencia?.texto)cab.append(el('span',referencia.texto,'ind-grafico-leg'));f.append(cab);
 const baixar=botaoBaixar({rotulo:rotuloBaixar||titulo,aoBaixar});if(baixar){cab.classList.add('ind-com-baixar');cab.append(baixar);}
 if(!pontos.length){f.append(el('p',vazio,'ind-estado'));return f;}
 const escala=v=>Math.max(0,Math.min(100,Math.round((Number(v)||0)/(maximo||100)*1000)/10));
 const clicavel=typeof aoAbrirPonto==='function';
 const area=el('div',undefined,'ind-barras-area');area.setAttribute('style','--n:'+pontos.length);area.setAttribute('role',clicavel?'group':'img');area.setAttribute('aria-label',descricao||titulo);
 if(referencia?.valor!=null){const r=el('span',undefined,'ind-barras-ref');r.setAttribute('style','--v:'+escala(referencia.valor));area.append(r);}
 pontos.forEach((p,n)=>{const b=el(clicavel?'button':'div',undefined,'ind-barra');if(p.dica)b.title=p.dica;const i=el('i');i.setAttribute('style','--v:'+escala(p.valor));i.dataset.v=p.texto??formatarValor(Math.round(Number(p.valor)||0),'numero');b.append(i);
  if(clicavel){b.type='button';b.dataset.indAbrirPonto=String(n);b.setAttribute('aria-label',p.dica||(p.rotulo+': '+i.dataset.v));b.onclick=e=>{e?.preventDefault?.();aoAbrirPonto(p,n);};}
  area.append(b);});
 const eixo=el('div',undefined,'ind-barras-eixo');eixo.setAttribute('style','--n:'+pontos.length);eixo.setAttribute('aria-hidden','true');for(const p of pontos)eixo.append(el('span',p.rotulo));
 f.append(area,eixo);return f;
}

// ---------------------------------------------------------------- estados
export function estadoCarregando(texto='Carregando os indicadores.'){
 const d=el('div');d.dataset.indCarregando='';const s=el('div',undefined,'ind-esqueleto');s.setAttribute('aria-hidden','true');s.append(el('i'),el('i'),el('i'));
 d.append(el('p',texto,'ind-sr'),s);return d;
}
export const estadoVazio=texto=>{const p=el('p',texto,'ind-cartao ind-estado');p.dataset.indVazio='';return p;};
export function estadoErro(mensagem,aoTentar){
 const d=el('div',undefined,'ind-erro');d.setAttribute('role','alert');d.append(el('span',mensagem||'Não foi possível carregar os indicadores.'));
 if(aoTentar)d.append(botaoLink('Tentar novamente',aoTentar,{semSeta:true}));return d;
}
