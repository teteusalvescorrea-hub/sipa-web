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
import {direcaoPadrao} from './formato.js';
import {tem,filtroConsulta,periodoProvas,rolarAte} from './destinos.js';

const juntar=(...p)=>p.filter(Boolean).join(' ');
const comRede=(t,formato)=>t?.rede!=null?['rede ',negrito(textoNumero(t.rede,formato)),' · ']:[];
const nDe=t=>['n ',negrito(String(t?.n??0))];

// ---------------------------------------------------------------- cartões
// resumo: ResultadoDoAlunoReadDto. Na Gerência, a média da rede ao lado (quando a API manda); na rede, só o n.
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): ctx e recorte (destinos.js) fazem cada cartão abrir onde
// está a informação: a 1ª prática no Histórico de provas do período; a 1ª teórica em Alunos na etapa Prova teórica (não
// há lista da 1ª teórica); o custo no relatório "Marketing: alunos reprovados"; a satisfação nas Avaliações dos alunos.
// 15/12/2026 (exportar os dados): baixar(chave) → aoBaixar (painel.js: baixadorDoPainel, grupo aprovacao) põe o botão de
// baixar em cada cartão (aprovacaoPratica, aprovacaoTeorica, custoReprovacao, satisfacaoLiquida). Sem ele, sem botão.
export function resultadoDoAluno(resumo,{titulo='Resultado do aluno',chave='resultadoAluno',ctx={},recorte={},baixar}={}){
 if(!resumo)return null;
 const r=resumo,mediana=r.medianaAulasAtePratica,ida=idasDoResultado(ctx,recorte),bx=c=>({aoBaixar:baixar?.(c)});
 const cartoes=[
  cartaoNumero(r.pratica,{rotulo:'Aprovação 1ª prática',chave:'aprovacaoPratica',extra:[...comRede(r.pratica,'percentual'),...nDe(r.pratica)],
   dica:juntar(r.pratica?.dica,mediana?.dica),...ida.pratica,...bx('aprovacaoPratica')}),
  cartaoNumero(r.teorica,{rotulo:'Aprovação 1ª teórica',chave:'aprovacaoTeorica',extra:[...comRede(r.teorica,'percentual'),...nDe(r.teorica)],...ida.teorica,...bx('aprovacaoTeorica')}),
  cartaoNumero(r.custoReprovacao,{rotulo:'Custo da reprovação',chave:'custoReprovacao',
   extra:[...comRede(r.custoReprovacao,'aulas'),negrito(String(r.custoReprovacao?.n??0)),' ',(r.custoReprovacao?.n===1?'reprovação':'reprovações')],...ida.custo,...bx('custoReprovacao')}),
  cartaoNumero(r.satisfacao,{rotulo:'Satisfação líquida',chave:'satisfacaoLiquida',
   extra:[...comRede(r.satisfacao,'pontos'),...(r.satisfacao?.taxaResposta!=null?['resposta ',negrito(textoNumero(r.satisfacao.taxaResposta,'percentual'))]:nDe(r.satisfacao))],...ida.satisfacao,...bx('satisfacaoLiquida')})];
 return secao(titulo,gradeNumeros(cartoes,{colunas:4}),{chave});
}
// {aoClicar, rotuloAcao} de cada cartão (vazio sem a ida no ctx).
function idasDoResultado(ctx,rc){
 const ida=(nome,fn,rotulo)=>tem(ctx,nome)?{aoClicar:fn,rotuloAcao:rotulo}:{};
 return {pratica:ida('abrirProvas',()=>ctx.abrirProvas({visao:'historico',periodo:periodoProvas(rc.dias)}),'Aprovação 1ª prática: abrir o histórico de provas'),
  teorica:ida('abrirAlunos',()=>ctx.abrirAlunos({etapa:'Prova teórica',unidadeId:rc.unidadeId,categoria:rc.categoria,rotulo:'Prova teórica'}),'Aprovação 1ª teórica: abrir os alunos na prova teórica'),
  custo:ida('abrirRelatorio',()=>ctx.abrirRelatorio(filtroConsulta(rc,{tipo:'reprovados'})),'Custo da reprovação: abrir o relatório de alunos reprovados'),
  satisfacao:ida('abrir',()=>typeof ctx.abrirRelatorio==='function'?ctx.abrirRelatorio({tipo:'avaliacoes-alunos'}):ctx.abrir('relatorios'),'Satisfação líquida: abrir as avaliações dos alunos')};
}

// ---------------------------------------------------------------- placar das unidades (Master)
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): aoAbrirCelula(unidadeId, coluna), aoAbrirRede(coluna) e
// acoes(linha) (os itens a mais do ⋯), como no placarOrdenado.
// 15/12/2026 (exportar os dados): aoBaixar() = o botão de baixar no cabeçalho (chave placarResultado, um botão só).
export function placarDoResultado(placar,{aoAbrirUnidade,aoAbrirCelula,aoAbrirRede,acoes,aoBaixar}={}){
 if(!placar)return null;
 return secao('Aprovação por unidade',placarOrdenado(placar,{chave:'placarResultado',rotulo:'Resultado do aluno por unidade',aoAbrirUnidade,aoAbrirCelula,aoAbrirRede,acoes,posicao:true,
  brutas:['aprovacaoPratica','aprovacaoTeorica'],padrao:'aprovacaoPratica'}),{chave:'placarResultado',aoBaixar});
}

// ---------------------------------------------------------------- ranking dos instrutores
// ranking: RankingInstrutoresReadDto ({total, semAmostra, itens} já na ordem da API) ou {erro}. opções:
//  titulo · comUnidade (Master: a unidade embaixo do nome e o filtro "Todas as unidades") · unidades e unidadeId (as
//  opções e a escolhida) · carregar(unidadeId) → a resposta de GET aprovacao com aquela unidade (relê só o bloco) ·
//  ctx: abrirFichaInstrutor(id, {bloco, inicio, fim}) e abrirAgendas(filtro) para o ⋯ · hoje e fimSemana (a agenda).
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): recorte (destinos.js: a unidade e o período do painel) ·
// aoAbrirUnidade(unidadeId) (Master: a unidade embaixo do nome abre o detalhe dela). O nome e as células abrem a ficha do
// instrutor no período do painel (a satisfação, já nas Avaliações; o resto, no Desempenho: a ficha não tem as provas dos
// alunos dele); "Ver agenda" abre a Consulta de agendas filtrada nele e na unidade dele. sec.ranking ganha
// ordenarPor(chave) (a ordem da coluna, o melhor primeiro) e mostrar(chave) (Todas as unidades, a coluna e a rolagem).
// 15/12/2026 (exportar os dados): baixar(chave, extra) → aoBaixar (painel.js: baixadorDoPainel, grupo aprovacao) = o botão
// de baixar no cabeçalho (chave rankingInstrutores). Com comUnidade (Master), vai a unidade escolhida no bloco na hora do
// clique (Todas = sem unidade).
export function rankingDeInstrutores(ranking,{titulo='Instrutores por aprovação',comUnidade=false,unidades=[],unidadeId=null,carregar,ctx={},hoje,fimSemana,recorte={},aoAbrirUnidade,baixar}={}){
 if(ranking==null)return null;
 const aoBaixar=typeof baixar?.('rankingInstrutores')==='function'?()=>baixar('rankingInstrutores',comUnidade?()=>({unidadeId:escolhida||undefined}):undefined)():undefined;
 const sec=secao(titulo,[],{chave:'rankingInstrutores',aoBaixar}),caixa=el('div',undefined,'ind-ranking');sec.append(caixa);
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
  caixa.replaceChildren(tabelaDoRanking(atual,{comUnidade,extras,ctx,hoje,fimSemana,recorte,aoAbrirUnidade}));
 }
 // A coluna pela chave (pratica, aulas, custo, satisfacao), na direção padrão (o melhor primeiro). 15/12/2026 (revisão):
 // vale uma vez e não fica guardada (a troca de unidade não volta para a coluna da linha Rede).
 function ordenarPor(chave){
  const bloco=caixa.querySelector('[data-ind-bloco="ranking"]'),i=(bloco?.defs||[]).findIndex(d=>d.chave===chave);
  if(!bloco?.ordem||i<0)return false;
  const o=bloco.ordem.atual(),padrao=direcaoPadrao(bloco.defs[i].ordem?.sentido);
  if(o.indice!==i)bloco.ordem.ordenar(i);else if(o.direcao!==padrao)bloco.ordem.ordenar(i);
  return true;
 }
 // A linha Rede do placar: todas as unidades, a coluna e a rolagem até o bloco.
 async function mostrar(chave){
  if(escolhida&&carregar)await trocar('');
  if(chave)ordenarPor(chave);
  return rolarAte(sec);
 }
 desenhar();
 sec.ranking={dados:()=>atual,trocar,ordenarPor,mostrar};
 return sec;
}

// A ficha do instrutor no período do painel, no bloco pedido (sem a ida, null).
const fichaNoBloco=(ctx,recorte,bloco)=>tem(ctx,'abrirFichaInstrutor')?i=>ctx.abrirFichaInstrutor(i.id,{bloco,inicio:recorte.inicio,fim:recorte.fim}):null;
// A célula do ranking que abre a ficha: {..., aoClicar, rotulo} (sem a ida, a célula como antes).
const celulaComFicha=(c,abrir,i,rotulo)=>abrir?{...c,aoClicar:()=>abrir(i),rotulo:rotulo+' de '+i.nome+': abrir a ficha'}:c;

function tabelaDoRanking(ranking,{comUnidade,extras,ctx,hoje,fimSemana,recorte={},aoAbrirUnidade,comPosicao=true}){
 const itens=ranking?.itens||[];
 const desempenho=fichaNoBloco(ctx,recorte,'desempenho'),avaliacoes=fichaNoBloco(ctx,recorte,'avaliacoes');
 const nome={rotulo:'Instrutor',esquerda:true,classe:'ind-nome',ordem:{valor:i=>i.nome,sentido:'texto',rotulo:'Instrutor (A–Z)'},celula:i=>({no:nomeDoInstrutor(i,{comUnidade,abrir:desempenho,aoAbrirUnidade})})};
 const pratica={chave:'pratica',rotulo:'1ª prática',dica:'Aprovados na 1ª prova prática feita, pelo peso das aulas de cada instrutor e ajustada pela média da unidade. Embaixo, a bruta e o n (mínimo 8).',
  ordem:{valor:i=>i.aprovacao?.valor??null,sentido:'maior',rotulo:'Aprovação 1ª prática'},
  celula:i=>celulaComFicha(celulaNumero(i.aprovacao,{sub:linhaAmostra(i.aprovacao,'percentual'),dica:juntar(i.aprovacao?.dica,i.peso!=null&&i.aprovacao?.valor!=null?'Peso '+textoNumero(i.peso,'numero')+'.':'')}),desempenho,i,'1ª prática')};
 const aulas={chave:'aulas',rotulo:'Aulas até a prova',dica:'Mediana de aulas até a 1ª prova prática dos alunos dele. No title, a da unidade.',
  ordem:{valor:i=>i.medianaAulas??null,sentido:'menor',rotulo:'Aulas até a prova'},
  celula:i=>celulaComFicha({texto:textoValor(i.medianaAulas,'aulas'),dica:i.medianaAulasUnidade!=null?'Unidade: '+textoNumero(i.medianaAulasUnidade,'aulas')+'.':''},desempenho,i,'Aulas até a prova')};
 const custo={chave:'custo',rotulo:'Custo da reprovação',dica:'Aulas entre a reprovação e a próxima prova, pelo peso dele (mínimo 8 reprovações).',
  ordem:{valor:i=>i.custoReprovacao?.valor??null,sentido:'menor',rotulo:'Custo da reprovação'},
  celula:i=>celulaComFicha(celulaNumero(i.custoReprovacao,{sub:linhaAmostra(i.custoReprovacao,'aulas',{bruta:false})}),desempenho,i,'Custo da reprovação')};
 const satisfacao={chave:'satisfacao',rotulo:'Satisfação líquida',dica:'% de alunos com nota ≥ 4,5 menos % com nota ≤ 2 (mínimo 15 alunos).',
  ordem:{valor:i=>i.satisfacao?.valor??null,sentido:'maior',rotulo:'Satisfação líquida'},
  celula:i=>celulaComFicha(celulaNumero(i.satisfacao,{sub:linhaAmostra(i.satisfacao,'pontos',{bruta:false})}),avaliacoes,i,'Satisfação líquida')};
 const agenda=tem(ctx,'abrirAgendas')?i=>ctx.abrirAgendas({inicio:hoje,fim:fimSemana,instrutorId:i.id,unidade:i.unidade||recorte.unidade}):null;
 const acoes=desempenho||agenda?[colunaAcoes(i=>i.nome,i=>[['Abrir ficha',desempenho&&(()=>desempenho(i))],['Ver agenda',agenda&&(()=>agenda(i))]])]:[];
 // 14/12/2026 (João): posição também com "Todas as unidades" no Master, para ver quem é melhor na rede; a taxa de
 // cada um já encolhe para a média da própria unidade.
 const defs=[...(comPosicao?[colunaPosicao('Posição pela coluna ordenada (o melhor primeiro). Abaixo da amostra mínima, sem posição.')]:[]),
  nome,pratica,aulas,custo,satisfacao,...acoes];
 const bloco=blocoOrdenavel({rotulo:'Instrutores por aprovação',chave:'ranking',defs,itens,padrao:defs.indexOf(pratica),buscar:i=>i.nome+' '+(i.unidade||''),rotuloBusca:'Nome do instrutor',extras,
  contagem:(m,t)=>(m.length===t.length?plural(t.length,'instrutor','instrutores'):m.length+' de '+plural(t.length,'instrutor','instrutores'))
   +(ranking.semAmostra?' · '+ranking.semAmostra+' sem amostra':''),
  vazio:'Nenhum instrutor vinculado.',semResultado:'Nenhum instrutor com este nome.'});
 bloco.defs=defs;
 return bloco;
}
// O nome abre a ficha; no Master, a unidade embaixo abre o detalhe da unidade (no ranking dela).
function nomeDoInstrutor(i,{comUnidade,abrir,aoAbrirUnidade}){
 const caixa=el('span',undefined,'ind-carro');
 caixa.append(abrir
  ?Object.assign(el('button',i.nome,'ind-link ind-sem-seta'),{type:'button',onclick:e=>{e?.preventDefault?.();abrir(i);}})
  :el('strong',i.nome));
 if(comUnidade&&i.unidade){
  // O visual do texto de antes (cinza, pequeno) dentro do botão de célula (cursor, hover e foco do contrato base).
  if(typeof aoAbrirUnidade==='function'&&i.unidadeId){const b=el('button',undefined,'ind-celula-abrir ind-sub-abrir');b.type='button';b.append(el('span',i.unidade,'ind-carro-sub'));b.dataset.indUnidadeInstrutor=i.unidadeId;
   b.setAttribute('aria-label','Abrir a unidade '+i.unidade);b.onclick=e=>{e?.preventDefault?.();aoAbrirUnidade(i.unidadeId);};caixa.append(b);}
  else caixa.append(el('span',i.unidade,'ind-carro-sub'));
 }
 return caixa;
}
