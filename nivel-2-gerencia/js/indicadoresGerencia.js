// 06/12/2026 (indicadores): tela "Indicadores" da Gerência: a unidade dela (com o seletor das unidades que ela atende) e
// o período (só o seletor "Últimos 7/30/90 dias" da casca, sem datas escritas). Visual enxuto aprovado
// (previas/paineis-indicadores/enxuto/gerencia.html), sem a linha da data no canto:
//  - Resultado: 6 números (rótulo curto, valor, seta com a variação e, com meta, o status com ícone e palavra);
//  - Para resolver: 4 listas (contagem, o mais antigo, até 3 linhas e "Ver todos" para a tela que já existe);
//  - Instrutores: os 5 que pedem atenção (documento vencido primeiro, depois a menor utilização) e "Ver todos";
//  - um gráfico só: a ocupação por hora do dia (a mesma conta do número Ocupação, com o link para o relatório).
// 14/12/2026 (indicadores por carro): + o bloco Carros (shared/components/indicadores/carros.js), de GET
// api/indicadores/carros com a unidade do painel (a API recusa unidade fora do escopo). Sem a rota no servidor, sem o bloco.
// 14/12/2026 (indicadores de negócio): primeiro o que o João mais quer ver ("quero taxa de aprovação que aí vejo quais têm
// os melhores"): o Resultado do aluno (aprovação na 1ª prática e na 1ª teórica, ajustadas, contra a média da rede quando a
// API manda; custo da reprovação; satisfação líquida) e os Instrutores por aprovação (ranking da unidade, ordenável), de
// GET api/indicadores/aprovacao; depois o Negócio (GET api/indicadores/negocio); depois o que já existia, com o Resultado
// operacional em 4 cartões (a aprovação e a satisfação saíram de lá) e sem a coluna Aprovação 1ª nos instrutores. O
// seletor de categoria da casca vale para todos os blocos. Cada bloco novo tem o próprio erro (o resto aparece).
// O Master abre uma unidade com ctx.unidadeDoMaster = {unidadeId, dias, categoria, voltar()}: o mesmo painel, com o
// "← Rede" no topo e os filtros guardados à parte (chave master-unidade).
// A explicação de cada número, coluna e linha vai só no title. Os dados vêm prontos de GET api/indicadores/unidade.
// ctx (montado em shared/components/painelAdministrativo.js, função indicadoresPagina): servico, abrir(secao, alvo),
// abrirVerificacoes(), abrirSubstituicoes(), abrirAgendas({inicio, fim}), abrirOcupacaoPorHora(), abrirAula(id),
// abrirFichaInstrutor(id). agora: só nos testes (hora de Brasília fixa).
import * as C from '../../shared/components/indicadores/index.js';
import {hojeBrasil,somarDias} from '../../shared/js/calendario.js';
import {resumoCelula} from '../../shared/js/ocupacaoPorHora.js';
import {blocoCarros} from '../../shared/components/indicadores/carros.js';
import {resultadoDoAluno,rankingDeInstrutores} from '../../shared/components/indicadores/aprovacao.js';
import {negocioDaUnidade} from '../../shared/components/indicadores/negocio.js';

const CATEGORIA=Object.freeze({1:'A',2:'B',3:'D'});
const pct=v=>C.textoNumero(v,'percentual');
const frase=(...partes)=>partes.filter(Boolean).join(' ');
const chamar=(fn,...a)=>typeof fn==='function'?fn(...a):undefined;

export function montarIndicadoresGerencia(host,ctx={}){
 const m=ctx.unidadeDoMaster;
 return C.montarPainelIndicadores(host,{chave:m?'master-unidade':'gerencia',rotulo:'Indicadores da unidade',periodo:true,categoria:true,unidades:d=>d.unidades,
  forcar:m?{unidadeId:m.unidadeId,dias:m.dias,categoria:m.categoria}:undefined,
  inicio:m?.voltar?C.botaoLink('← Rede',()=>m.voltar(),{semSeta:true,rotulo:'Voltar para a rede',classe:'ind-voltar'}):undefined,
  carregar:async f=>{
   const u=(await ctx.servico?.indicadoresUnidade?.(f))??null;if(!u)return null;
   const g={...f,unidadeId:u.unidadeId},[aprovacao,negocio,c]=await Promise.all([opcional(ctx,'indicadoresAprovacao',g),opcional(ctx,'indicadoresNegocio',g),carros(ctx,g)]);
   return {...u,aprovacao,negocio,carros:c};},
  desenhar:(d,api)=>[...aprovacaoDaUnidade(d,ctx,api),negocioDaUnidade(d.negocio,{ctx,aoTentar:()=>api.recarregar()}),
   resultado(d.numeros),paraResolver(d.paraResolver,ctx),instrutores(d.instrutores,ctx),carrosDaUnidade(d,ctx,api),grafico(d.ocupacaoPorHora,d.numeros?.ocupacao?.meta,ctx)]});
}

// 14/12/2026 (indicadores de negócio): as rotas novas são opcionais (sem o método ou sem a rota: null, sem o bloco); o erro
// fica no bloco ({erro}).
async function opcional(ctx,metodo,f){
 if(typeof ctx.servico?.[metodo]!=='function')return null;
 try{return (await ctx.servico[metodo](f))??null;}catch(e){return {erro:e?.message||'Não foi possível carregar os indicadores.'};}
}
// O resultado do aluno (4 cartões) e o ranking dos instrutores da unidade, primeiro na tela.
function aprovacaoDaUnidade(d,ctx,api){
 const a=d.aprovacao;if(!a)return [];
 if(a.erro)return [C.secao('Resultado do aluno',C.estadoErro(a.erro,()=>api.recarregar()),{chave:'resultadoAluno'})];
 const hoje=String(ctx.agora||'').slice(0,10)||hojeBrasil();
 return [resultadoDoAluno(a.resumo),rankingDeInstrutores(a.instrutores,{ctx,hoje,fimSemana:somarDias(hoje,6)})];
}

// Os carros da unidade do painel; o erro fica no bloco (o resto do painel aparece). Sem o método ou sem a rota: null.
async function carros(ctx,f){
 if(typeof ctx.servico?.indicadoresCarros!=='function')return null;
 try{return (await ctx.servico.indicadoresCarros(f))??null;}catch(e){return {erro:e?.message||'Não foi possível carregar os carros.',itens:[],unidades:[]};}
}
function carrosDaUnidade(d,ctx,api){
 const hoje=String(ctx.agora||'').slice(0,10)||hojeBrasil();
 // "Tentar novamente" relê só os carros, com o período e a unidade do painel.
 return blocoCarros(d.carros,{ctx,hoje,fimSemana:somarDias(hoje,6),carregar:()=>carros(ctx,{...api?.filtros?.(),unidadeId:d.unidadeId})});
}

// ---------------------------------------------------------------- Operação (4 números)
// 14/12/2026 (indicadores de negócio): a aprovação e a satisfação saíram daqui (estão no Resultado do aluno, primeiro na
// tela); o bloco passou a se chamar Operação, para não confundir com o Resultado do aluno.
function resultado(n){
 if(!n)return null;
 const ar=n.aulasRealizadas,cap=n.capacidade14Dias,frota=n.frotaDisponivel;
 const perdas=ar&&(ar.perdaAluno!=null||ar.perdaAutoescola!=null)?['Perda do aluno ',C.negrito(pct(ar.perdaAluno)),' · da autoescola ',C.negrito(pct(ar.perdaAutoescola))]:null;
 const cartoes=[
  C.cartaoNumero(ar,{rotulo:'Aulas realizadas',chave:'aulasRealizadas',extra:perdas}),
  C.cartaoNumero(n.ocupacao,{rotulo:'Ocupação',chave:'ocupacao'}),
  // Capacidade: a "foto" dos próximos 14 dias (sem período anterior, sem seta). A fila e cada categoria, só no title.
  C.cartaoNumero({valor:cap?.percentualVendido??null,formato:'percentual',meta:cap?.limite??null,status:cap?.status??null},
   {rotulo:'Capacidade 14 dias',chave:'capacidade14Dias',unidade:cap?.percentualVendido==null?'':'% vendida',prefixoMeta:'limite',dica:dicaCapacidade(cap)}),
  // Frota: os veículos prontos agora; a seta é a do % dos horários da grade com o veículo pronto no período.
  // 06/12/2026 (indicadores): "13 de 14 carros", como na prévia aprovada.
  C.cartaoNumero(frota?.periodo,{rotulo:'Frota disponível',chave:'frotaDisponivel',valorTexto:frota?String(frota.disponiveis??0):undefined,unidade:frota?'de '+C.plural(frota.total??0,'carro','carros'):undefined,dica:frase(frota?.dica,frota?.periodo?.dica)})];
 return C.secao('Operação',C.gradeNumeros(cartoes,{colunas:4}),{chave:'resultado'});
}
function dicaCapacidade(cap){
 if(!cap)return '';
 const fila=f=>f==null?'sem horário livre':'fila de '+C.textoNumero(f,'dias');
 const cats=(cap.categorias||[]).length>1?'Por categoria: '+cap.categorias.map(c=>(CATEGORIA[c.categoria]||c.categoria)+' '+pct(c.percentualVendido)+' ('+fila(c.filaDias)+')').join('; ')+'.':'';
 return frase(cap.dica,cats);
}

// ---------------------------------------------------------------- Para resolver (4 listas)
// Onde cada pedido do "Aguardando sua decisão" se resolve. A contratação não tem tela: a linha fica sem clique.
const DECISAO=Object.freeze({atestado:ctx=>chamar(ctx.abrirVerificacoes),substituicao:ctx=>chamar(ctx.abrirSubstituicoes)});
// 07/12/2026 (indicadores): a contratação (sem tela) com alunoId abre a ficha do aluno; sem alunoId, segue sem clique.
// A ficha (GET alunos/{id}) pede a tela de Alunos (Ler), a capacidade "consultar", e a lista vem pela tela de
// Contratações: sem "consultar", a linha também fica sem clique. Sem op (testes), vale.
const podeAbrirFicha=ctx=>typeof ctx.abrirFicha==='function'&&(!Array.isArray(ctx.op?.permissoes)||ctx.op.permissoes.includes('consultar'));
const destinoDecisao=(i,ctx)=>DECISAO[i?.tipo]?()=>DECISAO[i.tipo](ctx)
 :i?.alunoId&&podeAbrirFicha(ctx)?()=>ctx.abrirFicha(i.alunoId):null;
const PALAVRA_VENCIDO=Object.freeze({atestado:'Vencido',substituicao:'Vencida',contratacao:'Vencida',manutencao:'Atrasada',preventiva:'Vencida',alerta:'Vencido'});

function paraResolver(p,ctx){
 if(!p)return null;
 const agora=ctx.agora,hoje=hojeBrasil(),fimSemana=somarDias(hoje,6);
 const prazo=i=>({meta:C.prazoDoItem(i,{agora,vencido:PALAVRA_VENCIDO[i.tipo]||'Vencido'})});
 const sub=(passado,futuro)=>l=>l.total?C.textoMaisAntigo(l,{agora,passado,futuro}):'Nada pendente';
 const ver=(l,fn)=>Number(l?.total)>0?fn:undefined;
 const agenda=inicio=>chamar(ctx.abrirAgendas,{inicio,fim:fimSemana});
 const blocos=[
  lista(p.aulasEmRisco,{titulo:'Aulas em risco · 7 dias',chave:'aulasEmRisco',agora,dica:'Aulas dos próximos 7 dias com carro ou instrutor fora de condição, recusadas ou sem aceite do instrutor.',
   aoVerTodos:ver(p.aulasEmRisco,()=>agenda(hoje)),
   // A aula abre os detalhes; o carro e o instrutor (várias aulas) levam à consulta de agendas, onde se troca.
   aoAbrirItem:i=>i.tipo==='aula'&&ctx.abrirAula?ctx.abrirAula(i.id):agenda(String(i.em||hoje).slice(0,10))}),
  semClique(lista(p.aguardandoDecisao,{titulo:'Aguardando sua decisão',chave:'aguardandoDecisao',agora,item:prazo,dica:'Atestados, substituições e contratações que esperam a Gerência.',
   aoVerTodos:ver(p.aguardandoDecisao,()=>chamar(ctx.abrir,'visao-geral')),aoAbrirItem:i=>destinoDecisao(i,ctx)?.()}),i=>!!destinoDecisao(i,ctx),p.aguardandoDecisao?.itens),
  lista(p.frota,{titulo:'Pendências da frota',chave:'frota',agora,item:prazo,sub:sub('mais antiga há','a 1ª vence'),dica:'Alertas do checklist, manutenções abertas e preventivas vencendo.',
   aoVerTodos:ver(p.frota,()=>chamar(ctx.abrir,'recursos','[data-op-manutencoes]')),
   aoAbrirItem:i=>chamar(ctx.abrir,'recursos',i.tipo==='alerta'?'[data-op-alertas-checklist]':'[data-op-manutencoes]')}),
  lista(p.documentosInstrutor,{titulo:'Documentos de instrutor',chave:'documentosInstrutor',agora,sub:sub('o 1º venceu há','o 1º vence'),dica:'CNH e credenciamento vencidos ou que vencem em até 30 dias.',
   aoVerTodos:ver(p.documentosInstrutor,()=>chamar(ctx.abrir,'instrutores')),aoAbrirItem:i=>chamar(ctx.abrirFichaInstrutor,i.id)})];
 const grade=C.gradeListas(blocos);
 return grade?C.secao('Para resolver',grade,{chave:'paraResolver'}):null;
}
function lista(dados,{dica,...opcoes}){
 const bloco=C.blocoLista(dados,opcoes);
 const h=bloco?.querySelector?.('.ind-lista-titulo');if(h&&dica)h.title=dica;
 return bloco;
}
// Linha sem tela de destino (ex.: contratação sem alunoId): texto comum, sem botão. 07/12/2026 (indicadores): temDestino
// recebe o item da linha (as linhas seguem a ordem dos itens).
function semClique(bloco,temDestino,itens=[]){
 for(const [n,li] of [...(bloco?.querySelectorAll?.('.ind-item')||[])].entries()){
  const b=li.firstElementChild;if(!b||String(b.tagName).toUpperCase()!=='BUTTON'||temDestino(itens[n]||{tipo:li.dataset.indTipo}))continue;
  const linha=C.el('div',undefined,'ind-item-linha');if(b.title)linha.title=b.title;linha.append(...b.children);b.replaceWith(linha);
 }
 return bloco;
}

// ---------------------------------------------------------------- Instrutores (os 5 que pedem atenção)
// 14/12/2026 (indicadores de negócio): sem a coluna Aprovação 1ª (a aprovação está no ranking, no topo).
function instrutores(ins,ctx){
 if(!ins)return null;
 const itens=ins.itens||[],talvez=(v,f)=>v==null?null:f(v);
 const conteudo=itens.length?C.tabela({rotulo:'Instrutores que pedem atenção',colunas:[
   {rotulo:'Instrutor',esquerda:true},
   {rotulo:'Utilização',dica:'Horários com aula ÷ horários livres ou em aula, no período.'},
   {rotulo:'Satisfação',dica:'Nota média das aulas dele, de 1 a 5, no período.'}],
  linhas:itens.map(i=>({chave:i.id,celulas:[{no:nomeInstrutor(i,ctx)},talvez(i.utilizacao,pct),talvez(i.satisfacao,v=>C.formatarValor(v,'nota'))]}))})
  :C.estadoVazio('Nenhum instrutor vinculado.');
 return C.secao('Instrutores que pedem atenção',conteudo,{chave:'instrutores',acao:{texto:'Ver todos',aoClicar:()=>chamar(ctx.abrir,'instrutores')}});
}
// O nome abre a ficha; o documento vencido (o que põe o instrutor no topo) aparece embaixo, com ícone e palavra.
function nomeInstrutor(i,ctx){
 const caixa=C.el('span');
 caixa.append(ctx.abrirFichaInstrutor?C.botaoLink(i.nome,()=>ctx.abrirFichaInstrutor(i.id),{semSeta:true,rotulo:'Abrir a ficha de '+i.nome}):C.el('span',i.nome));
 if(i.critico&&i.documento){const tag=C.el('span',i.documento,'ind-tag ind-crit');tag.dataset.indDocumento='';caixa.append(C.el('br'),tag);}
 return caixa;
}

// ---------------------------------------------------------------- gráfico único: ocupação por hora do dia
function grafico(horas,meta,ctx){
 if(!Array.isArray(horas))return null;
 const hora=h=>h+'h',pontos=horas.map(h=>({rotulo:hora(h.hora),valor:h.taxa??0,texto:h.taxa==null?'—':C.formatarValor(h.taxa,'numero'),
  dica:hora(h.hora)+'–'+hora(h.hora+1)+' · '+(h.taxa==null?'':pct(h.taxa)+' · ')+resumoCelula(h)}));
 const com=horas.filter(h=>h.taxa!=null),pico=com.reduce((m,h)=>m==null||h.taxa>m.taxa?h:m,null);
 const vazias=[...com].sort((a,b)=>a.taxa-b.taxa||a.hora-b.hora).slice(0,3).sort((a,b)=>a.hora-b.hora);
 const descricao=horas.length?frase('Ocupação por hora, de '+hora(horas[0].hora)+' a '+hora(horas.at(-1).hora+1)+'.',
  pico?'Pico às '+hora(pico.hora)+', '+pct(pico.taxa)+'.':'',
  vazias.length>1?'Mais vazias: '+vazias.map(h=>hora(h.hora)+' ('+pct(h.taxa)+')').join(', ')+'.':''):'';
 const g=C.graficoBarras({titulo:'Ocupação por hora do dia',pontos,referencia:meta!=null?{valor:meta,texto:'meta '+pct(meta)}:null,descricao,chave:'ocupacaoPorHora',vazio:'Sem horários na grade no período.'});
 // O detalhe por unidade e por dia já existe nos Relatórios (Ocupação por hora): o link fica à direita do título.
 if(ctx.abrirOcupacaoPorHora){const cab=g.querySelector?.('.ind-grafico-cab'),leg=cab?.querySelector?.('.ind-grafico-leg');
  if(cab){const link=C.botaoLink('Ver relatório',()=>ctx.abrirOcupacaoPorHora(),{rotulo:'Ver o relatório de ocupação por hora'});if(leg)leg.style.marginLeft='auto';cab.append(link);}}
 return C.secao('',g,{chave:'ocupacaoPorHora',rotulo:'Ocupação por hora do dia'});
}
