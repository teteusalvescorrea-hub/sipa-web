// 06/12/2026 (indicadores): a casca de cada tela de indicadores: filtros no topo (período 7/30/90 e unidade), leitura
// com o descarte da resposta velha (contador de versão), carregando, erro com "Tentar novamente" e o aviso de rota
// ausente. A tela só diz como ler (carregar) e como desenhar (desenhar). Os filtros ficam guardados por chave enquanto a
// página está aberta (voltar ao item do menu mantém o período escolhido).
import {PERIODO_PADRAO} from './formato.js';
import {el,carregarCssIndicadores,raizIndicadores,seletorPeriodo,seletorUnidade,preencherCabecalho,estadoCarregando,estadoErro,estadoVazio} from './componentes.js';

const MEMORIA=new Map();

// host: onde a tela entra (o conteúdo dele é trocado). opções:
//  chave: guarda os filtros (ex.: 'gerencia') · rotulo: nome do bloco (leitor de tela) · titulo: título no topo (opcional)
//  filtros: os iniciais · periodo: true = seletor "Últimos 7/30/90 dias" (filtros.dias, padrão 30)
//  unidades: (dados)=>[{id,nome}] = seletor de unidade com 2 ou mais (filtros.unidadeId; marcado: dados.unidadeId)
//  carregar: async (filtros)=>dados; null = rota ausente no servidor
//  desenhar: (dados, api)=>nó ou lista de nós (o corpo)
//  semRota: chamado quando carregar devolve null (sem ele, aparece o aviso de indisponível)
//  aoLer(estado): 07/12/2026 (indicadores): chamado ao fim de cada leitura que vale (pronto, indisponivel ou erro), também
//  no "Tentar novamente". Quem mostra algo fora do bloco conforme o que ele mostra (o Início do Instrutor) se acerta aqui.
// Devolve, depois da 1ª leitura, a api {raiz, corpo, filtros(), dados(), recarregar(), definir(parciais)}; ela também
// fica em host.indicadores (para quem redesenha o menu chamar recarregar sem montar de novo).
export async function montarPainelIndicadores(host,{chave,rotulo,titulo,filtros:iniciais={},periodo=false,unidades,carregar,desenhar,semRota,aoLer,textoSemRota='Os indicadores ainda não estão disponíveis neste servidor.'}={}){
 carregarCssIndicadores();
 const raiz=raizIndicadores(rotulo),cab=el('div',undefined,'ind-cab'),corpo=el('div',undefined,'ind-corpo');
 raiz.append(cab,corpo);host.replaceChildren(raiz);
 let filtros={...(periodo?{dias:PERIODO_PADRAO}:{}),...iniciais,...(chave?MEMORIA.get(chave):null)},dados=null,versao=0,chaveUnidades='';
 const campoPeriodo=periodo?seletorPeriodo(filtros.dias,dias=>definir({dias})):null;
 let campoUnidade=null;
 function desenharCabecalho(){
  const lista=dados&&unidades?unidades(dados)||[]:[],nova=JSON.stringify(lista.map(u=>[u.id,u.nome]));
  if(nova!==chaveUnidades){chaveUnidades=nova;campoUnidade=seletorUnidade(lista,filtros.unidadeId??dados?.unidadeId,id=>definir({unidadeId:id}));}
  else if(campoUnidade){const s=campoUnidade.querySelector?.('select');if(s)s.value=String(filtros.unidadeId??dados?.unidadeId??'');}
  preencherCabecalho(cab,{titulo,filtros:[campoUnidade,campoPeriodo]});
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
 function definir(parciais={}){filtros={...filtros,...parciais};if(chave)MEMORIA.set(chave,{...filtros});return recarregar();}
 host.indicadores=api;
 await recarregar();
 return api;
}
