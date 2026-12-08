// 06/12/2026 (indicadores): tela "Indicadores" do Master (a rede toda, sem gráfico), no visual enxuto aprovado
// (previas/paineis-indicadores/enxuto). No topo, 4 números da rede: Aulas realizadas, Ocupação, Novos alunos e Tempo até
// habilitar. Embaixo, o placar: uma linha por unidade e a linha Rede no pé; a célula ganha fundo leve com ícone (+ ou −)
// só quando a unidade foge da rede (o destaque vem pronto da API). A explicação de número, coluna e célula fica só no
// title; o período, só no seletor "Últimos 7/30/90 dias" da casca (sem datas escritas). Rota: GET api/indicadores/rede.
// ctx (montado em shared/components/painelAdministrativo.js, função indicadoresPagina): servico, raiz, op, master, ui,
// abrir(secao, alvo), abrirVerificacoes(), abrirSubstituicoes(), abrirAgendas({inicio, fim}), abrirRelatorio(filtro, alvo),
// abrirOcupacaoPorHora(), abrirAula(id), abrirFicha(id, aba), abrirFichaInstrutor(id). O Master não tem listas: só o servico.
import * as C from '../../shared/components/indicadores/index.js';

// Os 4 números do topo: [chave na resposta, rótulo curto].
export const NUMEROS_MASTER=Object.freeze([['aulasRealizadas','Aulas realizadas'],['ocupacao','Ocupação'],['novosAlunos','Novos alunos'],['tempoAteHabilitar','Tempo até habilitar']]);
// Colunas do placar escolhidas pelo João, nesta ordem. A API manda cada coluna (rótulo, formato, sentido, meta e dica); a
// tela mostra só estas. A evasão ainda não vem da API (falta o dado no banco): entra neste lugar quando vier.
export const COLUNAS_PLACAR=Object.freeze(['realizadas','ocupacao','capacidade14Dias','frotaDisponivel','aprovacaoPrimeira','tempoAteHabilitar','evasao','novosAlunos','preventivaEmDia']);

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
 if(!colunas.length||!unidades.length)return C.secao('Por unidade',C.estadoVazio('Nenhuma unidade ativa.'),{chave:'placar'});
 // Célula da unidade: o valor, o destaque da API (melhor | pior) e, no title, a unidade contra a rede.
 const celula=(l,c)=>{const v=l.celulas?.[c.chave]||{},t=texto(v.valor,c.formato);
  return {texto:t,destaque:v.destaque==='melhor'||v.destaque==='pior'?v.destaque:null,dica:l.unidade+' · '+c.rotulo+': '+(t??'—')+' · rede '+(texto(rede[c.chave]?.valor,c.formato)??'—')};};
 const linhas=unidades.map(l=>({chave:l.unidadeId,celulas:[l.unidade,...colunas.map(c=>celula(l,c))]}));
 if(p.rede)linhas.push({chave:'rede',classe:'ind-rede',celulas:[p.rede.unidade||'Rede',...colunas.map(c=>({texto:texto(rede[c.chave]?.valor,c.formato)}))]});
 const tabela=C.tabela({rotulo:'Placar das unidades',colunas:[{rotulo:'Unidade',esquerda:true},...colunas.map(c=>({rotulo:c.rotulo,dica:dicaDaColuna(c)}))],linhas,textoMelhor:'melhor que a rede',textoPior:'pior que a rede'});
 const comDestaque=linhas.some(l=>l.celulas.some(c=>c?.destaque));
 return C.secao('Por unidade',[tabela,comDestaque?C.legendaDestaque():null],{chave:'placar'});
}

export async function montarIndicadoresMaster(host,ctx){
 return C.montarPainelIndicadores(host,{chave:'master',rotulo:'Indicadores da rede',periodo:true,
  carregar:f=>ctx.servico.indicadoresRede(f),
  desenhar:d=>[numerosDaRede(d.numeros),placar(d.placar)]});
}
