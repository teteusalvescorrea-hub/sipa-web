import {agoraBrasil} from '../../../shared/js/calendario.js';
import {nomeLocalDaReserva} from '../../../shared/components/localAula.js';
import {TIPOS_AULA,idTipoAula,itensLegendaTiposAula,seloTipoAulaDoAluno} from '../../../shared/js/tiposAula.js';

export const AULAS_POR_PAGINA=5;
const tipoPadrao=a=>idTipoAula(a?.tipoAula);
const plural=(n,um,varios)=>n+' '+(n===1?um:varios);

// 14/12/2026 (rodada da agIA, seção 8): o filtro por tipo da aula (tipo = o id de 1 a 6; tipoDe lê o tipo de cada aula,
// com a reposição de atestado ligada pelo vínculo).
export function selecionarPaginaAulas(aulas,filtro={},pagina=1,tamanho=AULAS_POR_PAGINA,tipoDe=tipoPadrao){
 const itens=aulas.filter(a=>{
  if(filtro.categoria&&a.categoria!==filtro.categoria)return false;
  if(filtro.tipo&&String(tipoDe(a))!==String(filtro.tipo))return false;
  if(filtro.unidade&&nomeLocalDaReserva(a)!==filtro.unidade)return false;
  const dia=Number.isFinite(Date.parse(a.inicio))?agoraBrasil(new Date(a.inicio)).slice(0,10):'';
  return (!filtro.de||dia>=filtro.de)&&(!filtro.ate||dia<=filtro.ate);
 });
 const paginas=Math.max(1,Math.ceil(itens.length/tamanho)),atual=Math.min(paginas,Math.max(1,pagina));
 return {itens:itens.slice((atual-1)*tamanho,atual*tamanho),total:itens.length,pagina:atual,paginas};
}

// Os tipos e as categorias que aparecem nas aulas, na ordem de sempre.
export const tiposPresentes=(aulas,tipoDe=tipoPadrao)=>{const s=new Set((aulas||[]).map(tipoDe).filter(Boolean));return [1,2,3,4,5,6].filter(t=>s.has(t));};
export const categoriasPresentes=aulas=>['A','B','D'].filter(c=>(aulas||[]).some(a=>a.categoria===c));

// O mês de Brasília da aula, para o histórico por mês: {chave:'2026-11', nome:'novembro de 2026'}.
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
export function mesDaAula(inicio){
 if(!Number.isFinite(Date.parse(inicio||'')))return null;
 const s=agoraBrasil(new Date(inicio));return {chave:s.slice(0,7),nome:MESES[Number(s.slice(5,7))-1]+' de '+s.slice(0,4)};
}

// A entrada de Minhas aulas abre com a lista das próximas recolhida (a próxima aula e os compromissos ficam no topo). O
// estado (lista aberta e filtros) continua quando a tela redesenha depois de cancelar, reagendar ou avaliar.
const memoria={listaAberta:false,ajudaTipos:false};

const el=(tag,texto,classe)=>{const n=document.createElement(tag);if(texto!==undefined&&texto!==null)n.textContent=texto;if(classe)n.className=classe;return n;};

// opcoes: tipoDe (o tipo de cada aula). Devolve o controle da lista: aplicar(), abrirLista(), recolherLista(),
// mostrarAula(id) (abre a aba, a página e limpa os filtros) e limparFiltros().
export function montarFiltrosAulas(principal,anterior,grupos,tabs,opcoes={}){
 const tipoDe=opcoes.tipoDe||tipoPadrao;
 const anteriorForm=document.getElementById('student-lesson-filters'),salvos={};
 anteriorForm?.querySelectorAll('[name]').forEach(c=>salvos[c.name]=c.value);anteriorForm?.remove();
 document.querySelectorAll('.student-lesson-pagination,.student-lesson-categorias,#aulas-filtros,.aulas-recolhida,.aulas-recolher').forEach(n=>n.remove());
 // 09/11/2026: a barra de filtros saiu de Minhas aulas (a pedido); a lista e a paginação continuam. O formulário escondido
 // guarda os filtros (categoria e, desde 14/12/2026, o tipo) entre um desenho e outro.
 const form=document.createElement('form');form.id='student-lesson-filters';form.className='student-lesson-filters';form.hidden=true;form.setAttribute('aria-label','Filtros das minhas aulas');form.onsubmit=e=>e.preventDefault();
 const controles={},todas=Object.values(grupos).flat(),campos=[['categoria','Categoria','select'],['tipo','Tipo da aula','select'],['unidade','Unidade ou local','select'],['de','De','date'],['ate','Até','date']];
 const tipos=tiposPresentes(todas,tipoDe),categorias=categoriasPresentes(todas);
 for(const [nome,titulo,tipo] of campos){const label=document.createElement('label'),c=document.createElement(tipo==='select'?'select':'input');label.textContent=titulo;c.name=nome;
  if(tipo==='select'){c.append(new Option('Todas',''));const valores=nome==='tipo'?tipos.map(String):[...new Set(todas.map(a=>nome==='categoria'?a.categoria:nomeLocalDaReserva(a)).filter(Boolean))].sort();for(const v of valores)c.append(new Option(v,v));}else c.type=tipo;
  c.value=salvos[nome]||'';controles[nome]=c;label.append(c);form.append(label);
 }
 const limpar=document.createElement('button');limpar.type='button';limpar.textContent='Limpar filtros';limpar.className='local-lesson-cancel';form.append(limpar);
 const erro=document.createElement('p');erro.className='student-lesson-filter-error';erro.setAttribute('role','alert');form.append(erro);principal.before(form);
 if(controles.categoria.value&&!categorias.includes(controles.categoria.value))controles.categoria.value='';
 if(controles.tipo.value&&!tipos.includes(Number(controles.tipo.value)))controles.tipo.value='';
 // Filtros da prévia: Tipo (com o selo de cada tipo e a legenda "Tipos de aula", só com 2 tipos ou mais) e Categoria
 // (16/11/2026: moto, carro ou ônibus, só com mais de uma), cada botão com a contagem da aba aberta.
 const filtros=el('div',undefined,'aulas-filtros');filtros.id='aulas-filtros';filtros.setAttribute('role','group');filtros.setAttribute('aria-label','Filtros das aulas');filtros.hidden=true;
 (tabs||principal).after(filtros);
 let pagina=1;
 function grupoDeBotoes(rotulo,id,botoes){
  const linha=el('div',undefined,'aulas-filtro'),r=el('span',rotulo,'aulas-filtro-rotulo');r.id=id;
  const g=el('div',undefined,'student-lesson-categorias');g.setAttribute('role','group');g.setAttribute('aria-labelledby',id);g.append(...botoes);
  linha.append(r,g);return linha;
 }
 function botao(dado,valor,conteudo,n,nome,campo){
  const b=el('button');b.type='button';b.dataset[dado]=valor||(campo==='tipo'?'todos':'todas');
  const conta=el('span',String(n),'student-lesson-categoria-conta');conta.setAttribute('aria-hidden','true');
  b.append(conteudo,conta);b.setAttribute('aria-pressed',String((controles[campo].value||'')===valor));b.setAttribute('aria-label',nome+': '+plural(n,'aula','aulas'));
  b.onclick=()=>{controles[campo].value=valor;pagina=1;aplicar();document.querySelector('[data-'+(campo==='tipo'?'tipo':'categoria')+'-filtro="'+b.dataset[dado]+'"]')?.focus?.();};
  return b;
 }
 function desenharFiltros(aulas){
  filtros.replaceChildren();filtros.hidden=!aulas?.length;if(filtros.hidden)return;
  const NOMES={A:'Moto',B:'Carro',D:'Ônibus'};
  if(tipos.length>1){
   const base=aulas.filter(a=>!controles.categoria.value||a.categoria===controles.categoria.value);
   filtros.append(grupoDeBotoes('Tipo','rotulo-filtro-tipo',[['','Todos'],...tipos.map(t=>[String(t),TIPOS_AULA[t].nome])].map(([v,nome])=>{
    const n=v?base.filter(a=>String(tipoDe(a))===v).length:base.length;
    return botao('tipoFiltro',v,v?seloTipoAulaDoAluno({tipoAula:Number(v)}):'Todos',n,nome,'tipo');})));
   const ajuda=el('details',undefined,'aulas-tipos-ajuda');ajuda.open=memoria.ajudaTipos;ajuda.addEventListener('toggle',()=>{memoria.ajudaTipos=ajuda.open;});
   const dl=el('dl');
   for(const item of itensLegendaTiposAula({publico:true})){
    const dt=el('dt'),selo=el('span',item.selo,'tipo-aula tipo-aula-'+item.classe),dd=el('dd');selo.dataset.tipoAula=String(item.id);dt.append(selo);
    if(item.selo!==item.nome)dd.append(el('strong',item.nome+'.'),' ');dd.append(item.descricao);dl.append(dt,dd);
   }
   ajuda.append(el('summary','Tipos de aula'),dl);filtros.append(ajuda);
  }
  if(categorias.length>1){
   const base=aulas.filter(a=>!controles.tipo.value||String(tipoDe(a))===controles.tipo.value);
   filtros.append(grupoDeBotoes('Categoria','rotulo-filtro-categoria',[['','Todas'],...categorias.map(c=>[c,NOMES[c]])].map(([v,nome])=>{
    const n=v?base.filter(a=>a.categoria===v).length:base.length;
    return botao('categoriaFiltro',v,nome,n,nome,'categoria');})));
  }
  filtros.hidden=!filtros.children.length;
 }
 const barras=new Map();
 for(const secao of [principal,anterior]){const nav=document.createElement('nav');nav.className='student-lesson-pagination';nav.setAttribute('aria-label','Paginação das aulas');nav.hidden=true;secao.append(nav);barras.set(secao,nav);}
 // Entrada: a lista das próximas recolhida, com "Ver lista completa"; aberta, "Recolher lista" no fim.
 const recolhida=el('div',undefined,'aulas-recolhida'),abrir=el('button','Ver lista completa');abrir.type='button';abrir.dataset.abrirLista='';abrir.setAttribute('aria-expanded','false');
 recolhida.append(abrir);recolhida.hidden=true;
 const listaPrincipal=principal.querySelector('#lessons-list')||document.getElementById('lessons-list');listaPrincipal?.before(recolhida);
 const recolher=el('div',undefined,'aulas-recolher'),botaoRecolher=el('button','Recolher lista');botaoRecolher.type='button';botaoRecolher.dataset.recolherLista='';recolher.append(botaoRecolher);recolher.hidden=true;principal.append(recolher);
 abrir.onclick=()=>{abrirLista();principal.querySelector('h2')?.focus?.({preventScroll:true});};
 botaoRecolher.onclick=()=>{recolherLista();abrir.focus?.();};
 const vistaAtual=()=>tabs?.querySelector('[aria-pressed=true]')?.dataset.vista||'confirmadas';
 const conta=(id,texto)=>{const n=document.getElementById(id);if(n)n.textContent=texto;};
 function aplicar(){
  const vista=vistaAtual(),aulas=grupos[vista];form.hidden=true;
  for(const n of barras.values())n.hidden=true;
  recolhida.hidden=true;recolher.hidden=true;
  if(!aulas){desenharFiltros(null);return;}
  const secao=vista==='confirmadas'?principal:anterior;
  secao.querySelector('.student-lesson-filter-empty')?.remove();secao.querySelector('.aulas-filtro-vazio')?.remove();
  if(vista==='confirmadas'&&!memoria.listaAberta&&aulas.length){
   desenharFiltros(null);
   secao.querySelectorAll('[data-aula-local]').forEach(n=>n.hidden=true);secao.querySelectorAll('.local-view-empty,.sipa-local-empty').forEach(n=>n.hidden=true);
   recolhida.hidden=false;abrir.setAttribute('aria-expanded','false');conta('lessons-count',plural(aulas.length,'aula','aulas'));return;
  }
  desenharFiltros(aulas);
  const filtro=Object.fromEntries(Object.entries(controles).map(([k,c])=>[k,c.value])),invalido=filtro.de&&filtro.ate&&filtro.de>filtro.ate;
  erro.textContent=invalido?'A data final deve ser igual ou posterior à inicial.':'';
  const resultado=selecionarPaginaAulas(invalido?[]:aulas,filtro,pagina,AULAS_POR_PAGINA,tipoDe);pagina=resultado.pagina;
  const ids=new Set(resultado.itens.map(a=>a.id));
  secao.querySelectorAll('[data-aula-local]').forEach(n=>n.hidden=!ids.has(n.dataset.aulaLocal));
  secao.querySelectorAll('.local-view-empty,.sipa-local-empty').forEach(n=>n.hidden=!!aulas.length);
  // Histórico por mês: o mês aparece quando alguma aula dele está na página.
  const meses=new Set(resultado.itens.map(a=>mesDaAula(a.inicio)?.chave).filter(Boolean));
  secao.querySelectorAll('.aulas-mes').forEach(n=>n.hidden=!meses.has(n.dataset.mes));
  const filtrando=!!(filtro.categoria||filtro.tipo);
  conta(vista==='confirmadas'?'lessons-count':'past-lessons-count',!aulas.length?'':filtrando?resultado.total+' de '+plural(aulas.length,'aula','aulas'):plural(aulas.length,'aula','aulas'));
  if(!resultado.total&&aulas.length){
   const vazio=el('div',undefined,'aulas-filtro-vazio'),limparTudo=el('button','Limpar filtros');limparTudo.type='button';limparTudo.dataset.limparFiltros='';limparTudo.onclick=limparFiltros;
   vazio.append(el('p','Nenhuma aula encontrada para os filtros selecionados.','student-lesson-filter-empty'),limparTudo);(secao.querySelector('.lessons-list')||secao).append(vazio);
  }
  if(vista==='confirmadas'&&aulas.length){recolher.hidden=false;abrir.setAttribute('aria-expanded','true');}
  if(!resultado.total)return;
  const nav=barras.get(secao),voltar=document.createElement('button'),avancar=document.createElement('button'),info=document.createElement('span');nav.replaceChildren();nav.hidden=false;
  voltar.type=avancar.type='button';voltar.className=avancar.className='local-lesson-cancel';voltar.textContent='Anterior';avancar.textContent='Próxima';voltar.disabled=pagina===1;avancar.disabled=pagina===resultado.paginas;
  info.setAttribute('aria-live','polite');info.textContent='Página '+pagina+' de '+resultado.paginas+' · '+resultado.total+' aula(s)';
  voltar.onclick=()=>{pagina--;aplicar();};avancar.onclick=()=>{pagina++;aplicar();};nav.append(voltar,info,avancar);
  // 14/12/2026 (revisão visual): sem nenhuma aula, a barra de páginas (Anterior, Página 1 de 1, Próxima) não aparece.
  nav.hidden=!resultado.total;
 }
 function limparFiltros(){for(const c of Object.values(controles))c.value='';pagina=1;aplicar();}
 function abrirLista(){memoria.listaAberta=true;pagina=1;const aba=tabs?.querySelector('[data-vista=confirmadas]');if(aba&&aba.getAttribute('aria-pressed')!=='true')aba.click();else aplicar();}
 function recolherLista(){memoria.listaAberta=false;controles.tipo.value='';controles.categoria.value='';pagina=1;aplicar();}
 // Abre a aula na lista (Próximos compromissos e "Ver aula"): a aba dela, a página em que ela está e sem filtros.
 function mostrarAula(id){
  const vista=Object.keys(grupos).find(v=>grupos[v].some(a=>a.id===id));if(!vista)return null;
  for(const c of Object.values(controles))c.value='';
  if(vista==='confirmadas')memoria.listaAberta=true;
  const aba=tabs?.querySelector('[data-vista='+vista+']');if(aba&&aba.getAttribute('aria-pressed')!=='true')aba.click();
  pagina=Math.floor(grupos[vista].findIndex(a=>a.id===id)/AULAS_POR_PAGINA)+1;aplicar();
  return (vista==='confirmadas'?principal:anterior).querySelector('[data-aula-local="'+id+'"]');
 }
 for(const c of Object.values(controles))c.onchange=()=>{pagina=1;aplicar();};limpar.onclick=limparFiltros;
 aplicar();
 return {aplicar:({abrir=false}={})=>{if(abrir)memoria.listaAberta=true;pagina=1;aplicar();},abrirLista,recolherLista,mostrarAula,limparFiltros,get listaAberta(){return memoria.listaAberta;}};
}
