// 14/12/2026 (indicadores de negócio): o resultado do aluno (prioridade nº 1 do João: "quero taxa de aprovação que aí vejo
// quais têm os melhores"), com os dados prontos de GET api/indicadores/aprovacao:
//  - resultadoDoAluno: 4 cartões (aprovação na 1ª prova prática e na 1ª teórica, ajustadas; custo da reprovação;
//    satisfação líquida). Ao lado, a média da rede (só quando a API manda) e o n; a bruta e a mediana de aulas no title;
//  - placarDoResultado (Master): uma linha por unidade, ordenada pela aprovação na 1ª prática (1º, 2º...), com a linha da
//    Rede no pé (a bruta) e "Abrir a unidade";
//  - rankingDeInstrutores (Gerência: os da unidade; Master: os da rede, com a unidade de cada um e o filtro de unidade).
// Abaixo da amostra mínima a taxa vem null: "—" com a dica da API no title, e a linha fica no fim, sem posição.
// Fora de index.js de propósito: puxa o menu de ações da equipe (o Instrutor não carrega).
import {el,secao,cartaoNumero,gradeNumeros,negrito,estadoErro} from './componentes.js';
import {textoNumero,plural} from './formato.js';
import {blocoOrdenavel,placarOrdenado,celulaNumero,linhaAmostra,colunaPosicao,colunaAcoes,textoValor} from './placar.js';

const juntar=(...p)=>p.filter(Boolean).join(' ');
const comRede=(t,formato)=>t?.rede!=null?['rede ',negrito(textoNumero(t.rede,formato)),' · ']:[];
const nDe=t=>['n ',negrito(String(t?.n??0))];

// ---------------------------------------------------------------- cartões
// resumo: ResultadoDoAlunoReadDto. Na Gerência, a média da rede ao lado (quando a API manda); na rede, só o n.
export function resultadoDoAluno(resumo,{titulo='Resultado do aluno',chave='resultadoAluno'}={}){
 if(!resumo)return null;
 const r=resumo,mediana=r.medianaAulasAtePratica;
 const cartoes=[
  cartaoNumero(r.pratica,{rotulo:'Aprovação 1ª prática',chave:'aprovacaoPratica',extra:[...comRede(r.pratica,'percentual'),...nDe(r.pratica)],
   dica:juntar(r.pratica?.dica,mediana?.dica)}),
  cartaoNumero(r.teorica,{rotulo:'Aprovação 1ª teórica',chave:'aprovacaoTeorica',extra:[...comRede(r.teorica,'percentual'),...nDe(r.teorica)]}),
  cartaoNumero(r.custoReprovacao,{rotulo:'Custo da reprovação',chave:'custoReprovacao',
   extra:[...comRede(r.custoReprovacao,'aulas'),negrito(String(r.custoReprovacao?.n??0)),' ',(r.custoReprovacao?.n===1?'reprovação':'reprovações')]}),
  cartaoNumero(r.satisfacao,{rotulo:'Satisfação líquida',chave:'satisfacaoLiquida',
   extra:[...comRede(r.satisfacao,'pontos'),...(r.satisfacao?.taxaResposta!=null?['resposta ',negrito(textoNumero(r.satisfacao.taxaResposta,'percentual'))]:nDe(r.satisfacao))]})];
 return secao(titulo,gradeNumeros(cartoes,{colunas:4}),{chave});
}

// ---------------------------------------------------------------- placar das unidades (Master)
export function placarDoResultado(placar,{aoAbrirUnidade}={}){
 if(!placar)return null;
 return secao('Aprovação por unidade',placarOrdenado(placar,{chave:'placarResultado',rotulo:'Resultado do aluno por unidade',aoAbrirUnidade,posicao:true,
  brutas:['aprovacaoPratica','aprovacaoTeorica'],padrao:'aprovacaoPratica'}),{chave:'placarResultado'});
}

// ---------------------------------------------------------------- ranking dos instrutores
// ranking: RankingInstrutoresReadDto ({total, semAmostra, itens} já na ordem da API) ou {erro}. opções:
//  titulo · comUnidade (Master: a unidade embaixo do nome e o filtro "Todas as unidades") · unidades e unidadeId (as
//  opções e a escolhida) · carregar(unidadeId) → a resposta de GET aprovacao com aquela unidade (relê só o bloco) ·
//  ctx: abrirFichaInstrutor(id) e abrirAgendas({inicio, fim}) para o ⋯ · hoje e fimSemana (a agenda).
export function rankingDeInstrutores(ranking,{titulo='Instrutores por aprovação',comUnidade=false,unidades=[],unidadeId=null,carregar,ctx={},hoje,fimSemana}={}){
 if(ranking==null)return null;
 const sec=secao(titulo,[],{chave:'rankingInstrutores'}),caixa=el('div',undefined,'ind-ranking');sec.append(caixa);
 let atual=ranking,escolhida=unidadeId,versao=0;
 async function trocar(id){
  if(!carregar)return;const v=++versao;escolhida=id||null;caixa.setAttribute('aria-busy','true');caixa.classList.add('ind-lendo');
  try{const r=await carregar(escolhida);if(v!==versao)return;atual=r?.instrutores??r??{total:0,semAmostra:0,itens:[]};}
  catch(e){if(v!==versao)return;atual={erro:e?.message||'Não foi possível carregar os instrutores.'};}
  finally{if(v===versao){caixa.removeAttribute('aria-busy');caixa.classList.remove('ind-lendo');}}
  desenhar();
 }
 function desenhar(){
  const extras=[];
  if(comUnidade&&unidades.length>1){
   const s=el('select',undefined,'ind-sel');s.dataset.semBusca='';s.dataset.indRankingUnidade='';s.setAttribute('aria-label','Unidade');
   for(const [v,t] of [['','Todas as unidades'],...unidades.map(u=>[u.id,u.nome])]){const o=el('option',t);o.value=String(v);s.append(o);}
   s.value=String(escolhida??'');s.onchange=()=>trocar(s.value);
   const l=el('label',undefined,'ind-campo');l.append(el('span','Unidade','ind-sr'),s);extras.push(l);
  }
  if(atual?.erro){caixa.replaceChildren(...extras.map(x=>{const b=el('div',undefined,'ind-filtros ind-bloco-filtros');b.append(x);return b;}),estadoErro(atual.erro,carregar?()=>trocar(escolhida):null));return;}
  caixa.replaceChildren(tabelaDoRanking(atual,{comUnidade,extras,ctx,hoje,fimSemana}));
 }
 desenhar();
 sec.ranking={dados:()=>atual,trocar};
 return sec;
}

function tabelaDoRanking(ranking,{comUnidade,extras,ctx,hoje,fimSemana,comPosicao=true}){
 const itens=ranking?.itens||[];
 const nome={rotulo:'Instrutor',esquerda:true,classe:'ind-nome',ordem:{valor:i=>i.nome,sentido:'texto',rotulo:'Instrutor (A–Z)'},celula:i=>({no:nomeDoInstrutor(i,{comUnidade,ctx})})};
 const pratica={rotulo:'1ª prática',dica:'Aprovados na 1ª prova prática feita, pelo peso das aulas de cada instrutor e ajustada pela média da unidade. Embaixo, a bruta e o n (mínimo 8).',
  ordem:{valor:i=>i.aprovacao?.valor??null,sentido:'maior',rotulo:'Aprovação 1ª prática'},
  celula:i=>celulaNumero(i.aprovacao,{sub:linhaAmostra(i.aprovacao,'percentual'),dica:juntar(i.aprovacao?.dica,i.peso!=null&&i.aprovacao?.valor!=null?'Peso '+textoNumero(i.peso,'numero')+'.':'')})};
 const aulas={rotulo:'Aulas até a prova',dica:'Mediana de aulas até a 1ª prova prática dos alunos dele. No title, a da unidade.',
  ordem:{valor:i=>i.medianaAulas??null,sentido:'menor',rotulo:'Aulas até a prova'},
  celula:i=>({texto:textoValor(i.medianaAulas,'aulas'),dica:i.medianaAulasUnidade!=null?'Unidade: '+textoNumero(i.medianaAulasUnidade,'aulas')+'.':''})};
 const custo={rotulo:'Custo da reprovação',dica:'Aulas entre a reprovação e a próxima prova, pelo peso dele (mínimo 8 reprovações).',
  ordem:{valor:i=>i.custoReprovacao?.valor??null,sentido:'menor',rotulo:'Custo da reprovação'},
  celula:i=>celulaNumero(i.custoReprovacao,{sub:linhaAmostra(i.custoReprovacao,'aulas',{bruta:false})})};
 const satisfacao={rotulo:'Satisfação líquida',dica:'% de alunos com nota ≥ 4,5 menos % com nota ≤ 2 (mínimo 15 alunos).',
  ordem:{valor:i=>i.satisfacao?.valor??null,sentido:'maior',rotulo:'Satisfação líquida'},
  celula:i=>celulaNumero(i.satisfacao,{sub:linhaAmostra(i.satisfacao,'pontos',{bruta:false})})};
 const abrirFicha=typeof ctx.abrirFichaInstrutor==='function',agenda=typeof ctx.abrirAgendas==='function';
 const acoes=abrirFicha||agenda?[colunaAcoes(i=>i.nome,i=>[['Abrir ficha',abrirFicha&&(()=>ctx.abrirFichaInstrutor(i.id))],['Ver agenda',agenda&&(()=>ctx.abrirAgendas({inicio:hoje,fim:fimSemana}))]])]:[];
 // 14/12/2026 (João): posição também com "Todas as unidades" no Master, para ver quem é melhor na rede; a taxa de
 // cada um já encolhe para a média da própria unidade.
 const defs=[...(comPosicao?[colunaPosicao('Posição pela coluna ordenada (o melhor primeiro). Abaixo da amostra mínima, sem posição.')]:[]),
  nome,pratica,aulas,custo,satisfacao,...acoes];
 return blocoOrdenavel({rotulo:'Instrutores por aprovação',chave:'ranking',defs,itens,padrao:defs.indexOf(pratica),buscar:i=>i.nome+' '+(i.unidade||''),rotuloBusca:'Nome do instrutor',extras,
  contagem:(m,t)=>(m.length===t.length?plural(t.length,'instrutor','instrutores'):m.length+' de '+plural(t.length,'instrutor','instrutores'))
   +(ranking.semAmostra?' · '+ranking.semAmostra+' sem amostra':''),
  vazio:'Nenhum instrutor vinculado.',semResultado:'Nenhum instrutor com este nome.'});
}
function nomeDoInstrutor(i,{comUnidade,ctx}){
 const caixa=el('span',undefined,'ind-carro');
 caixa.append(typeof ctx.abrirFichaInstrutor==='function'
  ?Object.assign(el('button',i.nome,'ind-link ind-sem-seta'),{type:'button',onclick:e=>{e?.preventDefault?.();ctx.abrirFichaInstrutor(i.id);}})
  :el('strong',i.nome));
 if(comUnidade&&i.unidade)caixa.append(el('span',i.unidade,'ind-carro-sub'));
 return caixa;
}
