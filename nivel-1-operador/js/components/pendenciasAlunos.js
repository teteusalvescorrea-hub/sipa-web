// 07/12/2026 (plano item 7): a visão "Pendências" das Liberações (Adriano 7.7): o que falta acertar em cada aluno
// (GET alunos/pendencias), no padrão da tela de alunos: exportar no topo, filtros, contagem com chips por tipo, a tabela
// paginada pela API (10 por página) e as Ações com ⋯. O Excel e o PDF são os dos relatórios, carregados no clique
// (import()), com a lista inteira (sem `pagina`). Não pedem a capacidade 'relatorios', que a Recepção não tem.
import {el,botao,select,entrada,iconeSvg} from './uiOperador.js';
import {menuAcoes} from '../../../shared/components/menuAcoes.js';
import {formatarCpf,ativarMascaraCpf} from '../../../shared/js/formatacao.js';
import {formatarData,hojeBrasil} from '../../../shared/js/calendario.js';
import {relatorioPendenciasAlunos,metaPendenciasAlunos} from '../../../shared/js/pendenciasAlunos.js';

// 07/12/2026 (plano item 7): os 11 tipos do TipoPendenciaAlunoEnum (desenho 2.2), na ordem da API.
export const TIPOS_PENDENCIA=Object.freeze([['1','Sem matrícula'],['2','Convite pendente'],['3','Cadastro não validado'],['4','Sem modalidade de ingresso'],['5','Sem data do contrato'],['6','Data do contrato estimada'],['7','LADV ausente ou vencida'],['8','Vence antes de uma aula'],['9','Contrato vencido'],['10','Aula depois do vencimento'],['11','Sem liberação']]);
export const TAMANHO_PAGINA=10;
export const MENSAGEM_BUSCA_CURTA='Digite pelo menos 3 letras ou números para buscar.';
// O selo do bloqueio: o que já barra hoje (ou a chave ligada) em destaque; o resto neutro.
const CLASSE_BLOQUEIO={1:'pendente',2:'neutro',3:'pendente',4:'neutro'};
// Os filtros e a página ficam guardados: a visão se redesenha a cada atualização da tela.
const memoria={unidade:'',tipo:'',busca:'',pagina:1};
const COLUNAS=['Aluno / CPF','Unidade','Pendência','Data','Bloqueio','Ações'];
const textoCpf=cpf=>/^\d{11}$/.test(String(cpf||''))?formatarCpf(cpf):String(cpf||'')||'CPF não informado';
export const textoContagem=total=>total===1?'1 pendência':(Number(total)||0)+' pendências';
// Busca: vazia ou com 3 letras ou números (a mesma regra da API).
export const buscaValida=termo=>{const t=String(termo||'').trim();return !t||t.replace(/[^\p{L}\p{N}]/gu,'').length>=3;};

// raiz: onde a visão entra. unidades: [[chave, nome]] do filtro. abrirFicha(alunoId): a mesma ficha da lista de alunos.
// 07/12/2026 (revisão da onda 1): podeAbrirFicha(alunoId): a ficha só abre com o vínculo de cadastro na unidade atual (a
// lista traz as outras unidades e as pistas); sem ele, o nome sem link e sem o ⋯, como no convite.
export function montarPendenciasAlunos(raiz,{servico,unidades=[],abrirFicha,podeAbrirFicha=()=>true,informar=()=>{}}={}){
 const sec=el('article',undefined,'op-card op-pendencias');sec.dataset.opPendenciasAlunos='';
 const cabecalho=el('div',undefined,'op-pendencias-cabecalho'),exportar=el('div',undefined,'op-pendencias-exportar');
 let atual=null,versao=0,exportando=false;
 // Os filtros da consulta (sem a página): os mesmos do Excel e do PDF.
 const consulta=()=>({unidade:memoria.unidade||undefined,tipo:memoria.tipo?Number(memoria.tipo):undefined,busca:memoria.busca.trim()||undefined});
 const nomeDaUnidade=()=>unidades.find(([id])=>id===memoria.unidade)?.[1]||'';
 const rotuloDoTipo=()=>TIPOS_PENDENCIA.find(([id])=>id===memoria.tipo)?.[1]||'';
 const botaoExportar=(rotulo,gerar)=>{const b=botao(rotulo,async()=>{if(exportando||!atual)return;exportando=true;liberarExportar();
   try{const dto=await servico.pendenciasDosAlunos(consulta());
    await gerar(relatorioPendenciasAlunos(dto,{unidadeId:memoria.unidade,tipo:memoria.tipo?Number(memoria.tipo):''},hojeBrasil()),metaPendenciasAlunos(nomeDaUnidade(),rotuloDoTipo()));}
   catch(e){informar(e?.message||'Não foi possível gerar o arquivo.',true);}
   finally{exportando=false;liberarExportar();}});return b;};
 const excel=botaoExportar('Exportar Excel',async(r,m)=>(await import('../../../shared/js/excelRelatorios.js')).exportarExcelRelatorio(r,m));
 const pdf=botaoExportar('Exportar PDF',async(r,m)=>(await import('../../../shared/js/pdfRelatorios.js')).exportarPdfRelatorio(r,m));
 excel.dataset.opPendenciasExcel='';pdf.dataset.opPendenciasPdf='';
 const liberarExportar=()=>{excel.disabled=pdf.disabled=exportando||!(Number(atual?.total)>0);};
 exportar.append(excel,pdf);cabecalho.append(el('h2','Pendências dos alunos'),exportar);

 // Filtros no padrão da lista de alunos: os selects aplicam ao escolher; a busca, com Enter ou a lupa.
 const filtros={unidade:select([['','Todas'],...unidades],memoria.unidade),tipo:select([['','Todas'],...TIPOS_PENDENCIA],memoria.tipo),busca:entrada('search',memoria.busca)};
 filtros.busca.placeholder='Nome ou CPF';filtros.busca.autocomplete='off';ativarMascaraCpf(filtros.busca,{permitirNome:true});
 const barra=el('form',undefined,'op-pendencias-filtros');barra.setAttribute('role','search');barra.setAttribute('aria-label','Pesquisa de pendências');
 const erroBusca=el('p',undefined,'op-pendencias-erro');erroBusca.setAttribute('role','alert');
 function pesquisar(){const termo=filtros.busca.value;if(!buscaValida(termo)){erroBusca.textContent=MENSAGEM_BUSCA_CURTA;filtros.busca.setAttribute('aria-invalid','true');return;}
  erroBusca.textContent='';filtros.busca.removeAttribute('aria-invalid');
  Object.assign(memoria,{unidade:filtros.unidade.value,tipo:filtros.tipo.value,busca:termo.trim(),pagina:1});carregar();}
 barra.addEventListener('submit',e=>{e.preventDefault();pesquisar();});
 for(const [k,rotulo] of [['unidade','Unidade'],['tipo','Pendência'],['busca','Buscar aluno']]){
  const grupo=el('div',undefined,'op-aluno-filter op-pendencias-filtro'),label=el('label',rotulo),linha=el('div',undefined,'op-aluno-filter-input');
  filtros[k].id='op-pendencias-filtro-'+k;filtros[k].dataset.opPendenciasFiltro=k;label.htmlFor=filtros[k].id;
  if(k==='busca'){const lupa=botao('',pesquisar,'op-aluno-search-button');lupa.setAttribute('aria-label','Pesquisar pendências');lupa.title='Pesquisar';lupa.append(iconeSvg('search'));linha.append(filtros[k],lupa);
   filtros[k].addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();pesquisar();}});grupo.dataset.opPendenciasBusca='';}
  else{linha.append(filtros[k]);filtros[k].addEventListener('change',pesquisar);}
  grupo.append(label,linha);barra.append(grupo);
 }
 const limpar=botao('Limpar filtros',()=>{for(const c of Object.values(filtros))c.value='';erroBusca.textContent='';filtros.busca.removeAttribute('aria-invalid');Object.assign(memoria,{unidade:'',tipo:'',busca:'',pagina:1});carregar();});
 limpar.dataset.opPendenciasLimpar='';const acoesFiltro=el('div',undefined,'op-aluno-filter-actions');acoesFiltro.append(limpar);barra.append(acoesFiltro,erroBusca);

 const contagem=el('p',undefined,'op-help op-pendencias-contagem');contagem.dataset.opPendenciasContagem='';contagem.setAttribute('aria-live','polite');
 const chips=el('div',undefined,'op-pendencias-chips');chips.setAttribute('aria-label','Pendências por tipo');
 const lista=el('div',undefined,'op-pendencias-lista'),paginacao=el('nav',undefined,'op-local-pagination');paginacao.setAttribute('aria-label','Páginas de pendências');
 sec.append(cabecalho,barra,contagem,chips,lista,paginacao);
 raiz.replaceChildren(sec);

 // O chip aplica o tipo (de novo no ativo, tira o filtro). As contagens vêm só com a unidade e a busca.
 function desenharChips(){
  const ativos=(Array.isArray(atual?.contagens)?atual.contagens:[]).filter(c=>c?.quantidade>0||String(c?.tipo?.valor)===memoria.tipo);
  chips.replaceChildren(...ativos.map(c=>{const valor=String(c.tipo?.valor??''),ativo=valor===memoria.tipo,b=botao('',()=>{memoria.tipo=ativo?'':valor;filtros.tipo.value=memoria.tipo;memoria.pagina=1;carregar();},'op-pendencias-chip');
   b.append(el('span',c.tipo?.descricao||TIPOS_PENDENCIA.find(([id])=>id===valor)?.[1]||'Pendência'),el('strong',String(c.quantidade||0)));b.setAttribute('aria-pressed',String(ativo));b.dataset.opPendenciaTipo=valor;return b;}));
  chips.hidden=!ativos.length;
 }
 function celula(rotulo,conteudo,classe){const td=el('td',undefined,classe);td.dataset.label=rotulo;td.append(conteudo??'');return td;}
 function linha(i){
  const tr=el('tr'),aluno=el('div',undefined,'op-pendencias-aluno'),nome=i.nome||'Convite',comFicha=!!(i.alunoId&&abrirFicha&&podeAbrirFicha(i.alunoId));
  if(comFicha){const b=botao(nome,()=>abrirFicha(i.alunoId),'op-link');b.dataset.opPendenciaAluno=i.alunoId;aluno.append(b);}else aluno.append(el('strong',nome));
  aluno.append(el('small',textoCpf(i.cpf)));
  const pendencia=el('div',undefined,'op-pendencias-tipo');pendencia.append(el('strong',i.tipo?.descricao||'Pendência'));if(i.detalhe&&i.detalhe!==i.tipo?.descricao)pendencia.append(el('small',i.detalhe));
  const bloqueio=el('span',i.bloqueio?.descricao||'—','op-badge op-selo-'+(CLASSE_BLOQUEIO[i.bloqueio?.valor]||'neutro'));bloqueio.dataset.opPendenciaBloqueio=String(i.bloqueio?.valor??'');
  // O convite ainda não tem ficha, e o aluno de outra unidade (ou da pista) não abre a ficha aqui: sem ação.
  let acoes;if(comFicha){const menu=menuAcoes(nome,[['Abrir ficha',()=>abrirFicha(i.alunoId),'olho']]);menu.gatilho.dataset.opPendenciaAcoes=i.alunoId;acoes=menu.caixa;}
  else{acoes=el('span','—','op-pendencias-sem-acao');const motivo=i.alunoId?'Ficha em outra unidade':'Sem ação';acoes.setAttribute('aria-label',motivo);if(i.alunoId)acoes.title=motivo;}
  tr.append(celula(COLUNAS[0],aluno,'op-pendencias-col-aluno'),celula(COLUNAS[1],i.unidade?.nome||'—'),celula(COLUNAS[2],pendencia,'op-pendencias-col-tipo'),celula(COLUNAS[3],i.data?formatarData(String(i.data).slice(0,10)):'—'),celula(COLUNAS[4],bloqueio),celula(COLUNAS[5],acoes,'op-pendencias-col-acoes'));
  return tr;
 }
 function desenharTabela(itens){
  const wrap=el('div',undefined,'op-table-scroll op-pendencias-scroll'),t=el('table',undefined,'op-table op-pendencias-tabela'),head=el('thead'),cab=el('tr'),corpo=el('tbody');
  wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Pendências dos alunos');
  for(const c of COLUNAS){const th=el('th',c);th.scope='col';cab.append(th);}head.append(cab);
  for(const i of itens)corpo.append(linha(i));
  if(!itens.length){const tr=el('tr'),td=el('td','Nenhuma pendência.','op-demo-no-results op-pendencias-vazio');td.colSpan=COLUNAS.length;tr.append(td);corpo.append(tr);}
  t.append(head,corpo);wrap.append(t);lista.replaceChildren(wrap);
 }
 function desenharPaginacao(total){
  const paginas=Math.ceil(total/TAMANHO_PAGINA),ir=p=>{memoria.pagina=p;carregar();};paginacao.replaceChildren();if(paginas<=1)return;
  const anterior=botao('Anterior',()=>ir(Math.max(1,memoria.pagina-1)));anterior.disabled=memoria.pagina<=1;paginacao.append(anterior);
  for(let p=Math.max(1,memoria.pagina-2);p<=Math.min(paginas,memoria.pagina+2);p++){const b=botao(String(p),()=>ir(p));if(p===memoria.pagina)b.setAttribute('aria-current','page');paginacao.append(b);}
  const proxima=botao('Próxima',()=>ir(Math.min(paginas,memoria.pagina+1)));proxima.disabled=memoria.pagina>=paginas;paginacao.append(proxima);
 }
 function mostrar(){
  const itens=Array.isArray(atual?.itens)?atual.itens:[],total=Number(atual?.total)||itens.length;
  sec.dataset.opPendenciasEstado=itens.length?'lista':'vazio';
  contagem.textContent=textoContagem(total);desenharChips();desenharTabela(itens);desenharPaginacao(total);liberarExportar();
 }
 async function carregar(){
  const pedido=++versao;atual=null;liberarExportar();
  sec.dataset.opPendenciasEstado='carregando';lista.setAttribute('aria-busy','true');
  const carregando=el('p','Carregando as pendências…','op-help');carregando.setAttribute('role','status');lista.replaceChildren(carregando);paginacao.replaceChildren();
  try{
   const dto=await servico.pendenciasDosAlunos({...consulta(),pagina:memoria.pagina,tamanho:TAMANHO_PAGINA});
   if(pedido!==versao)return;
   atual=dto||{total:0,contagens:[],itens:[]};
   // A lista encolheu (alguém acertou o cadastro): volta para a última página que existe.
   const paginas=Math.max(1,Math.ceil((Number(atual.total)||0)/TAMANHO_PAGINA));
   if(memoria.pagina>paginas){memoria.pagina=paginas;await carregar();return;}
   mostrar();
  }catch(e){if(pedido!==versao)return;sec.dataset.opPendenciasEstado='erro';contagem.textContent='';chips.replaceChildren();chips.hidden=true;
   const erro=el('p',e?.message||'Não foi possível consultar as pendências.','op-help op-pendencias-erro');erro.setAttribute('role','alert');lista.replaceChildren(erro);}
  finally{if(pedido===versao)lista.removeAttribute('aria-busy');}
 }
 carregar();
 return sec;
}
