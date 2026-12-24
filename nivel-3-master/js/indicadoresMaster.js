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
// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): cada número, nome,
// célula e ⋯ abre onde está a informação. A célula de uma unidade abre o detalhe dela já no bloco daquele número (foco);
// a linha Rede da aprovação rola até os instrutores da rede com "Todas as unidades" e a mesma coluna; a Operação por
// unidade ganhou o nome clicável e o ⋯ (a unidade, a agenda e os veículos dela); os 4 números da Rede abrem o relatório,
// a ocupação por hora e os alunos já filtrados. O "← Rede" volta para a linha da unidade de onde saiu.
// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados para fazer os indicadores"): o
// botão de baixar (exportar.js) em cada indicador da rede, com a chave do contrato e o filtro do painel no clique (período
// e categoria, sem unidade): rede (os 4 números e o placar operacional), aprovacao (placarResultado e o ranking, com a
// unidade escolhida no bloco), negocio (placarNegocio) e carros (com a unidade escolhida no bloco). Dentro de uma unidade,
// o painel da Gerência (os endpoints da unidade).
import * as C from '../../shared/components/indicadores/index.js';
import {placarDoResultado,rankingDeInstrutores} from '../../shared/components/indicadores/aprovacao.js';
import {placarDoNegocio} from '../../shared/components/indicadores/negocio.js';
import {blocoCarros} from '../../shared/components/indicadores/carros.js';
import {colunaAcoes} from '../../shared/components/indicadores/placar.js';
import {tem,recorte as recorteDoPainel,filtroConsulta,irPara} from '../../shared/components/indicadores/destinos.js';
import {hojeBrasil,somarDias} from '../../shared/js/calendario.js';

// Os 4 números do topo: [chave na resposta, rótulo curto].
export const NUMEROS_MASTER=Object.freeze([['aulasRealizadas','Aulas realizadas'],['ocupacao','Ocupação'],['novosAlunos','Novos alunos'],['tempoAteHabilitar','Tempo até habilitar']]);
// Colunas do placar escolhidas pelo João, nesta ordem. A API manda cada coluna (rótulo, formato, sentido, meta e dica); a
// tela mostra só estas. A evasão ainda não vem da API (falta o dado no banco): entra neste lugar quando vier.
// 14/12/2026 (indicadores de negócio): sem 'aprovacaoPrimeira' (a aprovação está no placar novo, no topo).
export const COLUNAS_PLACAR=Object.freeze(['realizadas','ocupacao','capacidade14Dias','frotaDisponivel','tempoAteHabilitar','evasao','novosAlunos','preventivaEmDia']);
// 15/12/2026: onde cada célula leva no detalhe da unidade (o foco: o cartão ou a seção).
export const FOCO_APROVACAO=Object.freeze({aprovacaoPratica:{numero:'aprovacaoPratica'},aprovacaoTeorica:{numero:'aprovacaoTeorica'},aulasAtePratica:{numero:'aprovacaoPratica'},
 custoReprovacao:{numero:'custoReprovacao'},satisfacaoLiquida:{numero:'satisfacaoLiquida'}});
export const FOCO_NEGOCIO=Object.freeze({conversaoMaisAulas:{secao:'conversaoPorPessoa'},taxaAbono:{secao:'abonoPorPessoa'},contratosVencendo:{secao:'contratos'},
 alunosEsperando:{numero:'alunosEsperando'},idadeMaisAntigo:{numero:'alunosEsperando'},acimaDe2DiasUteis:{numero:'alunosEsperando'}});
export const FOCO_OPERACAO=Object.freeze({realizadas:{numero:'aulasRealizadas'},ocupacao:{numero:'ocupacao'},capacidade14Dias:{numero:'capacidade14Dias'},frotaDisponivel:{numero:'frotaDisponivel'}});
// A coluna do ranking dos instrutores que corresponde à da linha Rede da aprovação.
const COLUNA_RANKING=Object.freeze({aprovacaoPratica:'pratica',aulasAtePratica:'aulas',custoReprovacao:'custo',satisfacaoLiquida:'satisfacao'});

const texto=(valor,formato)=>valor==null?null:C.textoNumero(valor,formato);
const frase=(...partes)=>partes.filter(Boolean).join(' ');
const hojeDe=ctx=>String(ctx.agora||'').slice(0,10)||hojeBrasil();

// Aulas realizadas: a perda do aluno e a da autoescola vão só no title (na tela fica o número).
function dicaDoNumero(chave,n){
 if(chave!=='aulasRealizadas'||n.perdaAluno==null||n.perdaAutoescola==null)return n.dica;
 return frase(n.dica,'Perda do aluno '+C.textoNumero(n.perdaAluno,'percentual')+' · da autoescola '+C.textoNumero(n.perdaAutoescola,'percentual')+'.');
}
// 15/12/2026 (pedido do João): o destino de cada número da Rede, no período e na categoria do painel. O tempo até habilitar
// abre os habilitados (a lista do tempo de cada um não existe).
function idasDaRede(ctx,rc){
 const ida=(nome,fn,rotulo)=>tem(ctx,nome)?{aoClicar:fn,rotuloAcao:rotulo}:{};
 return {aulasRealizadas:ida('abrirRelatorio',()=>ctx.abrirRelatorio(filtroConsulta(rc,{tipo:'aulas',status:'5'})),'Aulas realizadas: abrir o relatório de aulas realizadas'),
  ocupacao:ida('abrirOcupacaoPorHora',()=>ctx.abrirOcupacaoPorHora(filtroConsulta(rc)),'Ocupação: abrir a ocupação por hora'),
  novosAlunos:ida('abrirAlunos',()=>ctx.abrirAlunos({cadastradoDe:rc.inicio,cadastradoAte:rc.fim,rotulo:'Novos alunos'}),'Novos alunos: abrir os alunos cadastrados no período'),
  tempoAteHabilitar:ida('abrirAlunos',()=>ctx.abrirAlunos({etapa:'Habilitado',rotulo:'Habilitados'}),'Tempo até habilitar: abrir os alunos habilitados')};
}
function numerosDaRede(numeros,ctx={},rc={},baixar){
 const n=numeros||{},ida=idasDaRede(ctx,rc);
 const cartoes=NUMEROS_MASTER.filter(([chave])=>n[chave]).map(([chave,rotulo])=>C.cartaoNumero(n[chave],{rotulo,chave,dica:dicaDoNumero(chave,n[chave]),...ida[chave],aoBaixar:baixar?.(chave)}));
 return C.secao('Rede',C.gradeNumeros(cartoes,{colunas:4}),{chave:'rede'});
}

// Title do cabeçalho: a dica da API e a meta (na capacidade, o limite).
const dicaDaColuna=c=>frase(c.dica,c.meta==null?'':(c.sentido==='menor'?'Limite ':'Meta ')+C.textoNumero(c.meta,c.formato)+'.');
// 15/12/2026 (pedido do João): idas = {unidade(l), celula(l, chave) → fn|null, rede(chave) → fn|null, acoes(l) → [[texto, fn]]}.
// aoBaixar (exportar): o botão de baixar do placar, um só (chave placar).
function placar(p,idas={},aoBaixar){
 const colunas=(p?.colunas||[]).filter(c=>COLUNAS_PLACAR.includes(c.chave)).sort((a,b)=>COLUNAS_PLACAR.indexOf(a.chave)-COLUNAS_PLACAR.indexOf(b.chave));
 const unidades=p?.linhas||[],rede=p?.rede?.celulas||{};
 if(!colunas.length||!unidades.length)return C.secao('Operação por unidade',C.estadoVazio('Nenhuma unidade ativa.'),{chave:'placar'});
 const comIda=(celula,fn,rotulo)=>fn&&celula.texto!=null?{...celula,aoClicar:fn,rotulo}:celula;
 // Célula da unidade: o valor, o destaque da API (melhor | pior) e, no title, a unidade contra a rede.
 const celula=(l,c)=>{const v=l.celulas?.[c.chave]||{},t=texto(v.valor,c.formato);
  return comIda({texto:t,destaque:v.destaque==='melhor'||v.destaque==='pior'?v.destaque:null,dica:l.unidade+' · '+c.rotulo+': '+(t??'—')+' · rede '+(texto(rede[c.chave]?.valor,c.formato)??'—')},
   idas.celula?.(l,c.chave),c.rotulo+' de '+l.unidade+': abrir');};
 const nome=l=>idas.unidade&&l.unidadeId?{no:botaoUnidade(l,idas.unidade)}:l.unidade;
 const acoes=idas.acoes?colunaAcoes(l=>l.unidade,l=>idas.acoes(l)):null;
 const linhas=unidades.map(l=>({chave:l.unidadeId,celulas:[nome(l),...colunas.map(c=>celula(l,c)),...(acoes?[acoes.celula(l)]:[])]}));
 if(p.rede)linhas.push({chave:'rede',classe:'ind-rede',celulas:[p.rede.unidade||'Rede',...colunas.map(c=>comIda({texto:texto(rede[c.chave]?.valor,c.formato)},idas.rede?.(c.chave),c.rotulo+' da rede: abrir o relatório por unidade')),...(acoes?[{texto:' '}]:[])]});
 // 14/12/2026 (indicadores de negócio): cartoes, como os placares novos (sem rolagem lateral no celular).
 const tabela=C.tabela({rotulo:'Placar das unidades',cartoes:true,colunas:[{rotulo:'Unidade',esquerda:true},...colunas.map(c=>({rotulo:c.rotulo,dica:dicaDaColuna(c)})),...(acoes?[{rotulo:'Ações',classe:'ind-acoes'}]:[])],linhas,textoMelhor:'melhor que a rede',textoPior:'pior que a rede'});
 const comDestaque=linhas.some(l=>l.celulas.some(c=>c?.destaque));
 return C.secao('Operação por unidade',[tabela,comDestaque?C.legendaDestaque():null],{chave:'placar',aoBaixar});
}
function botaoUnidade(l,abrir){const b=C.botaoLink(l.unidade,()=>abrir(l),{semSeta:true,rotulo:'Abrir a unidade '+l.unidade});b.dataset.indAbrirUnidade=l.unidadeId;return b;}
// As idas do placar operacional: a unidade no bloco Operação; as células de número no cartão dela; os alunos novos e o tempo
// até habilitar em Alunos filtrada na unidade; a preventiva nas manutenções preventivas da unidade; a linha Rede no
// relatório "Por unidade" do período.
function idasDoPlacar(ctx,rc,abrirUnidade){
 const hoje=hojeDe(ctx);
 return {unidade:l=>abrirUnidade(l.unidadeId,{secao:'resultado'},'placar'),
  celula:(l,chave)=>{
   if(FOCO_OPERACAO[chave])return ()=>abrirUnidade(l.unidadeId,FOCO_OPERACAO[chave],'placar');
   if(chave==='novosAlunos'&&tem(ctx,'abrirAlunos'))return ()=>ctx.abrirAlunos({unidadeId:l.unidadeId,cadastradoDe:rc.inicio,cadastradoAte:rc.fim,rotulo:'Novos alunos · '+l.unidade});
   if(chave==='tempoAteHabilitar'&&tem(ctx,'abrirAlunos'))return ()=>ctx.abrirAlunos({unidadeId:l.unidadeId,etapa:'Habilitado',rotulo:'Habilitados · '+l.unidade});
   if(chave==='preventivaEmDia'&&tem(ctx,'abrirManutencoes'))return ()=>ctx.abrirManutencoes({unidade:l.unidade,tipo:'1'});
   return null;},
  rede:()=>tem(ctx,'abrirRelatorio')?()=>ctx.abrirRelatorio(filtroConsulta(rc,{tipo:'unidades'})):null,
  acoes:l=>[['Abrir a unidade',l.unidadeId&&(()=>abrirUnidade(l.unidadeId,{secao:'resultado'},'placar'))],
   ['Ver agenda da unidade',tem(ctx,'abrirAgendas')&&(()=>ctx.abrirAgendas({unidade:l.unidade,categoria:rc.categoria,inicio:hoje,fim:somarDias(hoje,6)}))],
   ['Ver veículos da unidade',tem(ctx,'abrirVeiculos')&&(()=>ctx.abrirVeiculos({unidade:l.unidade,categoria:rc.categoria}))]]};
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
function carrosDaRede(dados,ctx,api,rc={},baixar){
 const hoje=hojeDe(ctx);
 // 15/12/2026: com uma unidade escolhida no bloco, as idas levam a unidade dela.
 const unidade=dados?.unidadeId?(dados.unidades||[]).find(u=>u.id===dados.unidadeId)?.nome:undefined;
 // O botão de baixar leva a unidade escolhida no bloco na hora do clique (Todas = sem unidade).
 return blocoCarros(dados,{ctx,hoje,fimSemana:somarDias(hoje,6),escolherUnidade:true,recorte:{...rc,unidade},aoBaixar:baixar?.('carros',()=>({unidadeId:unidadeDosCarros||undefined})),
  carregar:async unidadeId=>{unidadeDosCarros=unidadeId||null;return carros(ctx,api.filtros());}});
}

// 14/12/2026 (indicadores de negócio): as rotas novas são opcionais (sem o método ou sem a rota: null, sem o bloco); o
// erro fica no bloco ({erro}).
async function opcional(ctx,metodo,f){
 if(typeof ctx.servico?.[metodo]!=='function')return null;
 try{return (await ctx.servico[metodo](f))??null;}catch(e){return {erro:e?.message||'Não foi possível carregar os indicadores.'};}
}
function comErro(titulo,chave,d,api){return d?.erro?C.secao(titulo,C.estadoErro(d.erro,()=>api.recarregar()),{chave}):null;}
function aprovacaoDaRede(a,ctx,api,abrirUnidade,rc={},baixar){
 if(!a)return [];
 if(a.erro)return [comErro('Aprovação por unidade','placarResultado',a,api)];
 const hoje=hojeDe(ctx);
 const ranking=rankingDeInstrutores(a.instrutores,{titulo:'Instrutores da rede por aprovação',comUnidade:true,unidades:a.unidades||[],ctx,hoje,fimSemana:somarDias(hoje,6),recorte:rc,
  aoAbrirUnidade:id=>abrirUnidade(id,{secao:'rankingInstrutores'},'rankingInstrutores'),
  carregar:async unidadeId=>ctx.servico.indicadoresAprovacao({...api.filtros(),unidadeId:unidadeId||undefined}),baixar});
 const placarRes=placarDoResultado(a.porUnidade,{aoAbrirUnidade:id=>abrirUnidade(id,{secao:'resultadoAluno'},'placarResultado'),
  aoAbrirCelula:(id,chave)=>abrirUnidade(id,FOCO_APROVACAO[chave]||{secao:'resultadoAluno'},'placarResultado'),
  aoAbrirRede:ranking?.ranking?chave=>ranking.ranking.mostrar(COLUNA_RANKING[chave]):undefined,
  acoes:l=>[['Ver instrutores da unidade',()=>abrirUnidade(l.unidadeId,{secao:'rankingInstrutores'},'placarResultado')]],aoBaixar:baixar?.('placarResultado')});
 return [placarRes,ranking];
}
function negocioDaRede(n,ctx,api,abrirUnidade,baixar){
 if(n?.erro)return comErro('Negócio por unidade','placarNegocio',n,api);
 return placarDoNegocio(n?.porUnidade,{aoAbrirUnidade:id=>abrirUnidade(id,{secao:'negocio'},'placarNegocio'),
  aoAbrirCelula:(id,chave)=>abrirUnidade(id,FOCO_NEGOCIO[chave]||{secao:'negocio'},'placarNegocio'),aoBaixar:baixar?.('placarNegocio')});
}

// 15/12/2026 (exportar os dados): um baixador por grupo, com o período e a categoria do painel lidos no clique (a rede, os
// placares e os blocos com "Todas as unidades" vão sem unidade; o ranking e os carros trocam pela escolhida no bloco).
export function baixadoresDaRede(ctx,api){
 const filtro=()=>{const {unidadeId,...f}=api?.filtros?.()||{};return f;};
 const de=grupo=>C.baixadorDoPainel(ctx,grupo,filtro);
 return {rede:de('rede'),aprovacao:de('aprovacao'),negocio:de('negocio'),carros:de('carros')};
}

// opcoes.foco (15/12/2026): {secao, linha} para rolar depois da 1ª leitura (a volta do detalhe da unidade).
export async function montarIndicadoresMaster(host,ctx,{foco}={}){
 let api=null;
 // Abrir a unidade: o painel da Gerência daquela unidade, com o período e a categoria da rede e o "← Rede". foco: o bloco
 // do detalhe; origem: a seção da rede para onde o "← Rede" volta (na linha da unidade).
 const abrirUnidade=(unidadeId,focoDetalhe,origem)=>{const f=api?.filtros?.()||{};
  return import('../../nivel-2-gerencia/js/indicadoresGerencia.js').then(g=>g.montarIndicadoresGerencia(host,{...ctx,
   unidadeDoMaster:{unidadeId,dias:f.dias,categoria:f.categoria,foco:focoDetalhe,
    voltar:()=>montarIndicadoresMaster(host,ctx,{foco:origem?{secao:origem,linha:unidadeId}:null})}}));};
 api=await C.montarPainelIndicadores(host,{chave:'master',rotulo:'Indicadores da rede',periodo:true,categoria:true,
  carregar:async f=>{
   const [rede,aprovacao,negocio,c]=await Promise.all([ctx.servico.indicadoresRede(f),opcional(ctx,'indicadoresAprovacao',f),opcional(ctx,'indicadoresNegocio',f),carros(ctx,f)]);
   return rede&&{...rede,aprovacao,negocio,carros:c};},
  desenhar:(d,a)=>{const rc=recorteDoPainel(d,a?.filtros?.()||{},hojeDe(ctx)),bx=baixadoresDaRede(ctx,a);
   return [...aprovacaoDaRede(d.aprovacao,ctx,a,abrirUnidade,rc,bx.aprovacao),negocioDaRede(d.negocio,ctx,a,abrirUnidade,bx.negocio),
    numerosDaRede(d.numeros,ctx,rc,bx.rede),placar(d.placar,idasDoPlacar(ctx,rc,abrirUnidade),bx.rede?.('placar')),carrosDaRede(d.carros,ctx,a,rc,bx.carros)];}});
 if(foco)irPara(host,foco);
 return api;
}
