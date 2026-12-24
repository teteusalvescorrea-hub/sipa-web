// 06/12/2026 (indicadores): a casca de cada tela de indicadores: filtros no topo (período 7/30/90 e unidade), leitura
// com o descarte da resposta velha (contador de versão), carregando, erro com "Tentar novamente" e o aviso de rota
// ausente. A tela só diz como ler (carregar) e como desenhar (desenhar). Os filtros ficam guardados por chave enquanto a
// página está aberta (voltar ao item do menu mantém o período escolhido).
import {PERIODO_PADRAO} from './formato.js';
import {el,carregarCssIndicadores,raizIndicadores,seletorPeriodo,seletorUnidade,seletorCategoria,preencherCabecalho,estadoCarregando,estadoErro,estadoVazio} from './componentes.js';
import {baixarIndicador} from './exportar.js';

const MEMORIA=new Map();
// Sem as chaves vazias (a categoria "todas" sai do pedido).
const limpo=f=>Object.fromEntries(Object.entries(f).filter(([,v])=>v!==undefined&&v!==null&&v!==''));

// host: onde a tela entra (o conteúdo dele é trocado). opções:
//  chave: guarda os filtros (ex.: 'gerencia') · rotulo: nome do bloco (leitor de tela) · titulo: título no topo (opcional)
//  filtros: os iniciais · periodo: true = seletor "Últimos 7/30/90 dias" (filtros.dias, padrão 30)
//  unidades: (dados)=>[{id,nome}] = seletor de unidade com 2 ou mais (filtros.unidadeId; marcado: dados.unidadeId)
//  carregar: async (filtros)=>dados; null = rota ausente no servidor
//  desenhar: (dados, api)=>nó ou lista de nós (o corpo)
//  semRota: chamado quando carregar devolve null (sem ele, aparece o aviso de indisponível)
//  aoLer(estado): 07/12/2026 (indicadores): chamado ao fim de cada leitura que vale (pronto, indisponivel ou erro), também
//  no "Tentar novamente". Quem mostra algo fora do bloco conforme o que ele mostra (o Início do Instrutor) se acerta aqui.
//  14/12/2026 (indicadores de negócio): categoria: true = seletor "Todas as categorias / A / B / D" (filtros.categoria:
//  1, 2, 3 ou ausente), a mesma régua para todos os blocos · forcar: filtros que valem por cima dos guardados (o Master
//  ao abrir uma unidade) · inicio: um nó no começo da faixa dos filtros (o "← Rede").
// Devolve, depois da 1ª leitura, a api {raiz, corpo, filtros(), dados(), recarregar(), definir(parciais)}; ela também
// fica em host.indicadores (para quem redesenha o menu chamar recarregar sem montar de novo).
export async function montarPainelIndicadores(host,{chave,rotulo,titulo,filtros:iniciais={},periodo=false,categoria=false,forcar,inicio,unidades,carregar,desenhar,semRota,aoLer,textoSemRota='Os indicadores ainda não estão disponíveis neste servidor.'}={}){
 carregarCssIndicadores();
 const raiz=raizIndicadores(rotulo),cab=el('div',undefined,'ind-cab'),corpo=el('div',undefined,'ind-corpo');
 raiz.append(cab,corpo);host.replaceChildren(raiz);
 let filtros=limpo({...(periodo?{dias:PERIODO_PADRAO}:{}),...iniciais,...(chave?MEMORIA.get(chave):null),...forcar}),dados=null,versao=0,chaveUnidades='';
 if(chave&&forcar)MEMORIA.set(chave,{...filtros});
 const campoPeriodo=periodo?seletorPeriodo(filtros.dias,dias=>definir({dias})):null;
 const campoCategoria=categoria?seletorCategoria(filtros.categoria??'',c=>definir({categoria:c??undefined})):null;
 let campoUnidade=null;
 function desenharCabecalho(){
  const lista=dados&&unidades?unidades(dados)||[]:[],nova=JSON.stringify(lista.map(u=>[u.id,u.nome]));
  if(nova!==chaveUnidades){chaveUnidades=nova;campoUnidade=seletorUnidade(lista,filtros.unidadeId??dados?.unidadeId,id=>definir({unidadeId:id}));}
  else if(campoUnidade){const s=campoUnidade.querySelector?.('select');if(s)s.value=String(filtros.unidadeId??dados?.unidadeId??'');}
  preencherCabecalho(cab,{titulo,inicio,filtros:[campoUnidade,campoCategoria,campoPeriodo]});
 }
 desenharCabecalho();
 const api={raiz,corpo,filtros:()=>({...filtros}),dados:()=>dados,recarregar,definir};
 async function recarregar(){
  const v=++versao,primeira=!dados;
  raiz.setAttribute('aria-busy','true');raiz.dataset.indEstado='carregando';
  if(primeira)corpo.replaceChildren(estadoCarregando());else raiz.classList.add('ind-carregando');
  try{
   const r=await carregar({...filtros});
   if(v!==versao)return api;
   if(r==null){dados=null;raiz.dataset.indEstado='indisponivel';if(semRota){semRota();return api;}corpo.replaceChildren(estadoVazio(textoSemRota));return api;}
   dados=r;desenharCabecalho();
   corpo.replaceChildren(...[].concat(desenhar(r,api)??[]).filter(Boolean));raiz.dataset.indEstado='pronto';
  }catch(e){
   if(v!==versao)return api;
   corpo.replaceChildren(estadoErro(e?.message||'Não foi possível carregar os indicadores.',()=>recarregar()));raiz.dataset.indEstado='erro';
  }finally{if(v===versao){raiz.removeAttribute('aria-busy');raiz.classList.remove('ind-carregando');try{aoLer?.(raiz.dataset.indEstado);}catch{}}}
  return api;
 }
 function definir(parciais={}){filtros=limpo({...filtros,...parciais});if(chave)MEMORIA.set(chave,{...filtros});return recarregar();}
 host.indicadores=api;
 await recarregar();
 return api;
}

// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados"): o baixador das telas da
// Gerência e do Master. baixadorDoPainel(ctx, grupo, filtro, meta) → (chave, extra) => aoBaixar, ou undefined sem
// ctx.servico.exportarIndicador (sem botão). filtro, extra e meta: objeto ou função, lidos no clique (o filtro do painel
// naquele momento; extra troca chaves do filtro, ex.: a unidade escolhida no bloco do ranking ou dos carros).
// O erro vai para ctx.notificar quando existe (senão, o aviso do próprio botão). Opcionais: ctx.aposBaixar(r, {grupo,
// chave, filtro}) (laboratório) e ctx.salvarExportacao(relatorio, meta) (testes: troca o download).
const valorDe=v=>typeof v==='function'?v():v;
export function baixadorDoPainel(ctx,grupo,filtro,meta){
 if(typeof ctx?.servico?.exportarIndicador!=='function')return ()=>undefined;
 return (chave,extra)=>async()=>{
  const f=limpo({...valorDe(filtro),...valorDe(extra)}),m={...valorDe(meta),...(typeof ctx.salvarExportacao==='function'?{salvar:ctx.salvarExportacao}:{})};
  try{const r=await baixarIndicador(ctx.servico,grupo,chave,f,m);try{ctx.aposBaixar?.(r,{grupo,chave,filtro:f});}catch{}return r;}
  catch(e){if(typeof ctx.notificar!=='function')throw e;ctx.notificar(e?.message||'Não foi possível baixar os dados.');}
 };
}
