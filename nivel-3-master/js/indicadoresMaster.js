// 06/12/2026 (indicadores): tela "Indicadores" do Master (a rede toda, sem gráfico), no visual enxuto aprovado
// (previas/paineis-indicadores/enxuto). No topo, 4 números da rede: Aulas realizadas, Ocupação, Novos alunos e Tempo até
// habilitar. Embaixo, o placar: uma linha por unidade e a linha Rede no pé; a célula ganha fundo leve com ícone (+ ou −)
// só quando a unidade foge da rede (o destaque vem pronto da API). A explicação de número, coluna e célula fica só no
// title; o período, só no seletor "Últimos 7/30/90 dias" da casca (sem datas escritas). Rota: GET api/indicadores/rede.
// ctx (montado em shared/components/painelAdministrativo.js, função indicadoresPagina): servico, raiz, op, master, ui,
// abrir(secao, alvo), abrirVerificacoes(), abrirSubstituicoes(), abrirAgendas({inicio, fim}), abrirRelatorio(filtro, alvo),
// abrirOcupacaoPorHora(), abrirAula(id), abrirFicha(id, aba), abrirFichaInstrutor(id). O Master não tem listas: só o servico.
// 14/12/2026 (indicadores de negócio): primeiro o que o João mais quer ver ("quero taxa de aprovação que aí vejo quais têm
// os melhores"), de GET api/indicadores/aprovacao sem unidade: a Aprovação por unidade (placar ordenado pela aprovação na
// 1ª prática, com 1º, 2º..., a bruta e o n ao lado da ajustada, a 1ª teórica, as aulas até a prova, o custo da reprovação
// e a satisfação líquida, a Rede no pé) e os Instrutores da rede por aprovação (com a unidade de cada um e o filtro de
// unidade, que relê aprovacao?unidadeId). Depois o Negócio por unidade (GET api/indicadores/negocio sem unidade). Depois o
// que já existia (Rede, placar operacional sem a coluna da aprovação, Carros). A categoria da casca vale para tudo.
// "Abrir a unidade" (o nome ou o ⋯) troca a tela pelo painel da Gerência daquela unidade (o mesmo detalhe), com "← Rede".
import * as C from '../../shared/components/indicadores/index.js';
import {placarDoResultado,rankingDeInstrutores} from '../../shared/components/indicadores/aprovacao.js';
import {placarDoNegocio} from '../../shared/components/indicadores/negocio.js';
import {blocoCarros} from '../../shared/components/indicadores/carros.js';
import {hojeBrasil,somarDias} from '../../shared/js/calendario.js';

// Os 4 números do topo: [chave na resposta, rótulo curto].
export const NUMEROS_MASTER=Object.freeze([['aulasRealizadas','Aulas realizadas'],['ocupacao','Ocupação'],['novosAlunos','Novos alunos'],['tempoAteHabilitar','Tempo até habilitar']]);
// Colunas do placar escolhidas pelo João, nesta ordem. A API manda cada coluna (rótulo, formato, sentido, meta e dica); a
// tela mostra só estas. A evasão ainda não vem da API (falta o dado no banco): entra neste lugar quando vier.
// 14/12/2026 (indicadores de negócio): sem 'aprovacaoPrimeira' (a aprovação está no placar novo, no topo).
export const COLUNAS_PLACAR=Object.freeze(['realizadas','ocupacao','capacidade14Dias','frotaDisponivel','tempoAteHabilitar','evasao','novosAlunos','preventivaEmDia']);

const texto=(valor,formato)=>valor==null?null:C.textoNumero(valor,formato);
const frase=(...partes)=>partes.filter(Boolean).join(' ');

// Aulas realizadas: a perda do aluno e a da autoescola vão só no title (na tela fica o número).
function dicaDoNumero(chave,n){
 if(chave!=='aulasRealizadas'||n.perdaAluno==null||n.perdaAutoescola==null)return n.dica;
 return frase(n.dica,'Perda do aluno '+C.textoNumero(n.perdaAluno,'percentual')+' · da autoescola '+C.textoNumero(n.perdaAutoescola,'percentual')+'.');
}
function numerosDaRede(numeros){
 const n=numeros||{},cartoes=NUMEROS_MASTER.filter(([chave])=>n[chave]).map(([chave,rotulo])=>C.cartaoNumero(n[chave],{rotulo,chave,dica:dicaDoNumero(chave,n[chave])}));
 return C.secao('Rede',C.gradeNumeros(cartoes,{colunas:4}),{chave:'rede'});
}

// Title do cabeçalho: a dica da API e a meta (na capacidade, o limite).
const dicaDaColuna=c=>frase(c.dica,c.meta==null?'':(c.sentido==='menor'?'Limite ':'Meta ')+C.textoNumero(c.meta,c.formato)+'.');
function placar(p){
 const colunas=(p?.colunas||[]).filter(c=>COLUNAS_PLACAR.includes(c.chave)).sort((a,b)=>COLUNAS_PLACAR.indexOf(a.chave)-COLUNAS_PLACAR.indexOf(b.chave));
 const unidades=p?.linhas||[],rede=p?.rede?.celulas||{};
 if(!colunas.length||!unidades.length)return C.secao('Operação por unidade',C.estadoVazio('Nenhuma unidade ativa.'),{chave:'placar'});
 // Célula da unidade: o valor, o destaque da API (melhor | pior) e, no title, a unidade contra a rede.
 const celula=(l,c)=>{const v=l.celulas?.[c.chave]||{},t=texto(v.valor,c.formato);
  return {texto:t,destaque:v.destaque==='melhor'||v.destaque==='pior'?v.destaque:null,dica:l.unidade+' · '+c.rotulo+': '+(t??'—')+' · rede '+(texto(rede[c.chave]?.valor,c.formato)??'—')};};
 const linhas=unidades.map(l=>({chave:l.unidadeId,celulas:[l.unidade,...colunas.map(c=>celula(l,c))]}));
 if(p.rede)linhas.push({chave:'rede',classe:'ind-rede',celulas:[p.rede.unidade||'Rede',...colunas.map(c=>({texto:texto(rede[c.chave]?.valor,c.formato)}))]});
 // 14/12/2026 (indicadores de negócio): cartoes, como os placares novos (sem rolagem lateral no celular).
 const tabela=C.tabela({rotulo:'Placar das unidades',cartoes:true,colunas:[{rotulo:'Unidade',esquerda:true},...colunas.map(c=>({rotulo:c.rotulo,dica:dicaDaColuna(c)}))],linhas,textoMelhor:'melhor que a rede',textoPior:'pior que a rede'});
 const comDestaque=linhas.some(l=>l.celulas.some(c=>c?.destaque));
 return C.secao('Operação por unidade',[tabela,comDestaque?C.legendaDestaque():null],{chave:'placar'});
}

// 14/12/2026 (indicadores por carro): o bloco Carros (GET api/indicadores/carros): a visão geral (todas as unidades) ou
// uma unidade, escolhida no filtro do próprio bloco (as opções vêm da API). A unidade escolhida fica guardada enquanto a
// página está aberta (a troca do período relê os carros nela). Sem a rota no servidor, sem o bloco; o erro fica no bloco.
let unidadeDosCarros=null;
async function carros(ctx,f){
 if(typeof ctx.servico?.indicadoresCarros!=='function')return null;
 try{return (await ctx.servico.indicadoresCarros({...f,unidadeId:unidadeDosCarros||undefined}))??null;}
 catch(e){return {erro:e?.message||'Não foi possível carregar os carros.',unidadeId:unidadeDosCarros,itens:[],unidades:[]};}
}
function carrosDaRede(dados,ctx,api){
 const hoje=String(ctx.agora||'').slice(0,10)||hojeBrasil();
 return blocoCarros(dados,{ctx,hoje,fimSemana:somarDias(hoje,6),escolherUnidade:true,
  carregar:async unidadeId=>{unidadeDosCarros=unidadeId||null;return carros(ctx,api.filtros());}});
}

// 14/12/2026 (indicadores de negócio): as rotas novas são opcionais (sem o método ou sem a rota: null, sem o bloco); o
// erro fica no bloco ({erro}).
async function opcional(ctx,metodo,f){
 if(typeof ctx.servico?.[metodo]!=='function')return null;
 try{return (await ctx.servico[metodo](f))??null;}catch(e){return {erro:e?.message||'Não foi possível carregar os indicadores.'};}
}
function comErro(titulo,chave,d,api){return d?.erro?C.secao(titulo,C.estadoErro(d.erro,()=>api.recarregar()),{chave}):null;}
function aprovacaoDaRede(a,ctx,api,abrirUnidade){
 if(!a)return [];
 if(a.erro)return [comErro('Aprovação por unidade','placarResultado',a,api)];
 const hoje=String(ctx.agora||'').slice(0,10)||hojeBrasil();
 return [placarDoResultado(a.porUnidade,{aoAbrirUnidade:abrirUnidade}),
  rankingDeInstrutores(a.instrutores,{titulo:'Instrutores da rede por aprovação',comUnidade:true,unidades:a.unidades||[],ctx,hoje,fimSemana:somarDias(hoje,6),
   carregar:async unidadeId=>ctx.servico.indicadoresAprovacao({...api.filtros(),unidadeId:unidadeId||undefined})})];
}

export async function montarIndicadoresMaster(host,ctx){
 let api=null;
 // Abrir a unidade: o painel da Gerência daquela unidade, com o período e a categoria da rede e o "← Rede".
 const abrirUnidade=unidadeId=>{const f=api?.filtros?.()||{};
  return import('../../nivel-2-gerencia/js/indicadoresGerencia.js').then(g=>g.montarIndicadoresGerencia(host,{...ctx,
   unidadeDoMaster:{unidadeId,dias:f.dias,categoria:f.categoria,voltar:()=>montarIndicadoresMaster(host,ctx)}}));};
 api=await C.montarPainelIndicadores(host,{chave:'master',rotulo:'Indicadores da rede',periodo:true,categoria:true,
  carregar:async f=>{
   const [rede,aprovacao,negocio,c]=await Promise.all([ctx.servico.indicadoresRede(f),opcional(ctx,'indicadoresAprovacao',f),opcional(ctx,'indicadoresNegocio',f),carros(ctx,f)]);
   return rede&&{...rede,aprovacao,negocio,carros:c};},
  desenhar:(d,a)=>[...aprovacaoDaRede(d.aprovacao,ctx,a,abrirUnidade),
   d.negocio?.erro?comErro('Negócio por unidade','placarNegocio',d.negocio,a):placarDoNegocio(d.negocio?.porUnidade,{aoAbrirUnidade:abrirUnidade}),
   numerosDaRede(d.numeros),placar(d.placar),carrosDaRede(d.carros,ctx,a)]});
 return api;
}
