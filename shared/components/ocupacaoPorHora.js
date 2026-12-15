// 06/12/2026 (pedido do João: "para carro, considerando a frota, qual a ocupação às 7h? Geral e por unidade."): a tela
// "Ocupação por hora" nos Relatórios da Gerência e do Master, no padrão dos relatórios: filtros (período, categoria e
// unidade), as horas da grade nas linhas e as unidades nas colunas, mais a Geral e a capacidade com instrutor, o total,
// o destaque por faixa e a exportação em PDF e Excel (os mesmos exportadores dos relatórios). A conta e o escopo
// (Gerência: as unidades dela; Master: todas) são da API. Carregado no primeiro uso (import()), como o PDF e o Excel.
import {el,botao,campo,entrada,select} from '../../nivel-1-operador/js/components/uiOperador.js';
import {hojeBrasil,formatarData} from '../js/calendario.js';
import {FAIXAS_OCUPACAO,NOMES_CATEGORIA,MENSAGENS_VAZIAS,faixaOcupacao,taxaTexto,numeroTexto,resumoCelula,periodoPadrao,validarFiltros,picoOcupacao,estadoOcupacao,relatorioOcupacaoPorHora} from '../js/ocupacaoPorHora.js';

const CSS=new URL('../css/ocupacao-hora.css',import.meta.url).href;
// Os filtros da última consulta (a seção se redesenha ao voltar para ela).
const memoria={filtros:null};
// 15/12/2026 (pedido do João: o clique dos indicadores leva direto ao lugar): quem abre a tela já filtrada (o cartão
// Ocupação, o "Ver relatório" e o medidor do Início) grava aqui o período, a categoria e a unidade antes de abrir; a tela
// é remontada ao abrir a seção e lê a memória. Sem a categoria (o painel em "Todas"), fica a B, como o padrão.
export function definirFiltrosOcupacao({inicio,fim,categoria,unidade}={}){
 const padrao={...periodoPadrao(hojeBrasil()),categoria:'B',unidade:''},valido=v=>typeof v==='string'&&v!=='';
 memoria.filtros={inicio:valido(inicio)?inicio:padrao.inicio,fim:valido(fim)?fim:padrao.fim,categoria:NOMES_CATEGORIA[categoria]?categoria:padrao.categoria,unidade:valido(unidade)?unidade:''};
 return {...memoria.filtros};
}
function carregarCss(){if(!document.querySelector('link[data-ocupacao-hora]')){const l=document.createElement('link');l.rel='stylesheet';l.href=CSS;l.dataset.ocupacaoHora='';document.head.append(l);}}

function indicador(rotulo,valor){const a=el('article',undefined,'adm-stat'),v=el('strong',valor);if(!/^[\d.,%\s]+$/.test(valor))v.classList.add('adm-stat-texto');a.append(el('span',rotulo),v);return a;}

function celula(c,linha,coluna){
 const td=el('td',undefined,'ocp-celula'),faixa=faixaOcupacao(c.taxa);
 if(faixa)td.classList.add('ocp-'+faixa);
 td.append(el('strong',taxaTexto(c.taxa)),el('small',c.frota?numeroTexto(c.aulas)+' de '+numeroTexto(c.frota):'sem frota'));
 td.title=coluna+' · '+linha+': '+resumoCelula(c)+(c.frota?' · capacidade com instrutor '+numeroTexto(c.capacidade):'');
 td.dataset.taxa=c.taxa==null?'':String(c.taxa);
 return td;
}

function linhaDaTabela(h,unidades){
 const tr=el('tr'),hora=el('th',h.rotulo);hora.scope='row';tr.append(hora);
 h.unidades.forEach((c,i)=>tr.append(celula(c,h.rotulo,unidades[i].nome)));
 const geral=celula(h.geral,h.rotulo,'Geral');geral.classList.add('ocp-geral');
 const capacidade=el('td',numeroTexto(h.geral.capacidade),'ocp-capacidade');capacidade.title='Capacidade com instrutor: o menor entre a frota e os instrutores disponíveis, somando os dias.';
 tr.append(geral,capacidade);
 return tr;
}

export function tabelaOcupacao(r){
 const w=el('div',undefined,'op-table-scroll ocp-scroll'),t=el('table',undefined,'op-table ocp-tabela'),head=el('thead'),cab=el('tr'),corpo=el('tbody'),pe=el('tfoot');
 t.setAttribute('aria-label','Ocupação por hora e unidade');
 const th=(texto,extra)=>{const c=el('th',texto);c.scope='col';if(extra)c.append(el('small',extra));return c;};
 cab.append(th('Hora'),...r.unidades.map(u=>th(u.nome,u.diasDeFuncionamento+(u.diasDeFuncionamento===1?' dia':' dias'))),th('Geral'),th('Capacidade com instrutor'));
 cab.lastChild.classList.add('ocp-capacidade');cab.children[cab.children.length-2].classList.add('ocp-geral');
 head.append(cab);
 for(const h of r.horas)corpo.append(linhaDaTabela(h,r.unidades));
 pe.append(linhaDaTabela(r.total,r.unidades));
 t.append(head,corpo,pe);w.append(t);
 return w;
}

function legenda(){
 const d=el('div',undefined,'ocp-legenda');d.setAttribute('aria-label','Destaque por faixa');
 for(const [,id,texto] of FAIXAS_OCUPACAO){const s=el('span',texto,'ocp-legenda-'+id);d.append(s);}
 d.append(el('span','— sem frota na hora','ocp-legenda-vazia'));
 return d;
}

// host: o elemento onde a tela entra. unidades: [[chave, nome]] do escopo (o filtro); master: rótulo do "Todas".
export function montarOcupacaoPorHora(host,{servico,unidades=[],master=false}){
 carregarCss();
 const inicial=memoria.filtros||{...periodoPadrao(hojeBrasil()),categoria:'B',unidade:''};
 const sec=el('article',undefined,'op-card ocp');sec.dataset.admOcupacaoHora='';
 const form=el('form',undefined,'adm-filtros ocp-filtros'),inicio=entrada('date',inicial.inicio),fim=entrada('date',inicial.fim);
 const categoria=select(Object.entries(NOMES_CATEGORIA),inicial.categoria),unidade=select([['',master?'Todas':'Todas as minhas'],...unidades],inicial.unidade);
 inicio.name='inicio';fim.name='fim';categoria.name='categoria';unidade.name='unidade';inicio.required=fim.required=true;
 const consultar=el('button','Consultar','op-button op-button-primary');consultar.type='submit';
 const erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');
 form.append(campo('Data inicial',inicio),campo('Data final',fim),campo('Categoria',categoria),campo('Unidade',unidade),consultar,erro);
 const resultado=el('div',undefined,'ocp-resultado');resultado.setAttribute('aria-live','polite');
 let atual=null,filtros=null,versao=0;
 const meta=()=>({titulo:'Ocupação por hora',unidade:filtros.unidade?(unidades.find(([id])=>id===filtros.unidade)?.[1]||atual.unidades.map(u=>u.nome).join(', ')):(atual.unidades.map(u=>u.nome).join(', ')||'Todas as unidades autorizadas'),
  filtros:[['Categoria',NOMES_CATEGORIA[filtros.categoria]||filtros.categoria]],observacao:atual.criterio});
 const exportar=(rotulo,carregar)=>{const b=botao(rotulo,async()=>{if(!atual)return;b.disabled=true;try{await carregar(relatorioOcupacaoPorHora(atual,filtros),meta());}catch(e){erro.textContent=e.message;}finally{b.disabled=!atual;}});b.disabled=true;return b;};
 const pdf=exportar('Exportar PDF',async(r,m)=>(await import('../js/pdfRelatorios.js')).exportarPdfRelatorio(r,m));
 const excel=exportar('Exportar Excel',async(r,m)=>(await import('../js/excelRelatorios.js')).exportarExcelRelatorio(r,m));
 pdf.dataset.ocpPdf='';excel.dataset.ocpExcel='';
 const acoes=el('div',undefined,'adm-actions');acoes.append(pdf,excel);
 sec.append(el('h2','Ocupação por hora'),el('p','Aulas que ocupam o veículo ÷ frota operacional, em cada hora da grade, somando os dias de funcionamento. Geral: soma das aulas ÷ soma das frotas.','op-help'),form,acoes,resultado);
 host.replaceChildren(sec);

 function mostrar(r){
  const estado=estadoOcupacao(r);
  sec.dataset.ocpEstado=estado;
  if(estado!=='tabela'){resultado.replaceChildren(el('p',MENSAGENS_VAZIAS[estado],'op-help ocp-vazio'));return;}
  const g=r.total.geral,pico=picoOcupacao(r),stats=el('div',undefined,'adm-stats');
  stats.append(indicador('Ocupação geral',taxaTexto(g.taxa)),indicador('Hora de pico',pico?pico.rotulo+' · '+taxaTexto(pico.geral.taxa):'Sem frota no período'),
   indicador('Aulas que ocupam',numeroTexto(g.aulas)),indicador('Frota operacional',numeroTexto(g.frota)),indicador('Capacidade com instrutor',numeroTexto(g.capacidade)));
  const periodo=el('p',formatarData(r.de)+' a '+formatarData(r.ate)+' · '+(NOMES_CATEGORIA[filtros.categoria]||'')+(g.frota?'':' · sem frota operacional da categoria no período'),'op-help');
  resultado.replaceChildren(stats,periodo,legenda(),tabelaOcupacao(r),el('p',r.criterio,'adm-nota'));
 }

 async function carregar(){
  const f={inicio:inicio.value,fim:fim.value,categoria:categoria.value||'B',unidade:unidade.value};
  erro.textContent='';
  const invalido=validarFiltros(f);if(invalido){erro.textContent=invalido;return;}
  const pedido=++versao;memoria.filtros=f;atual=null;pdf.disabled=excel.disabled=true;consultar.disabled=true;
  sec.dataset.ocpEstado='carregando';resultado.setAttribute('aria-busy','true');resultado.replaceChildren(el('p','Carregando a ocupação…','op-help ocp-carregando'));
  try{
   const r=await servico.ocupacaoPorHora(f);
   if(pedido!==versao)return;
   if(!r){sec.dataset.ocpEstado='indisponivel';resultado.replaceChildren(el('p','A ocupação por hora ainda não está disponível neste servidor.','op-help'));return;}
   atual=r;filtros=f;mostrar(r);pdf.disabled=excel.disabled=estadoOcupacao(r)!=='tabela';
  }catch(e){if(pedido!==versao)return;sec.dataset.ocpEstado='erro';resultado.replaceChildren();erro.textContent=e.message;}
  finally{if(pedido===versao){consultar.disabled=false;resultado.removeAttribute('aria-busy');}}
 }
 form.onsubmit=e=>{e.preventDefault();carregar();};
 carregar();
 return sec;
}
