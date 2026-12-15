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
// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): cada número,
// lista, item, nome e "Ver todos" abre a tela com a informação já filtrada na unidade, na categoria e no período do painel
// (o recorte, destinos.js), no registro e no bloco certos. As idas novas do ctx: abrirAgendas(filtro) e
// abrirRelatorio(filtro) com a unidade, a categoria, o instrutor, o veículo, a situação e as horas; abrirOcupacaoPorHora
// (filtro); abrirAtestado(id); abrirSubstituicoes(id); abrirVeiculo(id, {bloco}); abrirVeiculos e abrirInstrutores
// (filtro); abrirManutencoes(filtro); abrirProvas({visao, periodo}); abrirMensagens({filtro}); abrirLiberacoes({visao});
// abrirAlunos(filtro); abrirFicha(id, aba, {bloco}); abrirFichaInstrutor(id, {bloco, inicio, fim}); abrirVerificacoes
// (filtro). Sem a ida no ctx (laboratório, testes, perfil sem a tela), o elemento não clica ou fica com a ida antiga.
// O Master abre a unidade com unidadeDoMaster.foco ({secao, numero, linha}: destinos.irPara) e o painel rola até lá
// depois da 1ª leitura; o "← Rede" volta com voltar().
// 15/12/2026 (pedido do João: "quero que tenha como exportar os dados: um botão de baixar em cada indicador com os dados
// usados para fazer os indicadores"): o botão de baixar (exportar.js) em cada indicador, com a chave do contrato e o
// filtro do painel no momento do clique (período, categoria e a unidade do painel): grupo unidade (os 4 números, as 4
// listas, os instrutores e o gráfico), aprovacao (os 4 cartões e o ranking), negocio (os 4 cartões, as 2 tabelas e a lista
// de contratos) e carros. GET indicadores/<grupo>/exportar (ctx.servico.exportarIndicador); sem ele, sem botão. O Master
// numa unidade usa os mesmos endpoints da unidade.
import * as C from '../../shared/components/indicadores/index.js';
import {hojeBrasil,somarDias} from '../../shared/js/calendario.js';
import {resumoCelula} from '../../shared/js/ocupacaoPorHora.js';
import {blocoCarros} from '../../shared/components/indicadores/carros.js';
import {resultadoDoAluno,rankingDeInstrutores} from '../../shared/components/indicadores/aprovacao.js';
import {negocioDaUnidade} from '../../shared/components/indicadores/negocio.js';
import {colunaAcoes} from '../../shared/components/indicadores/placar.js';
import {tem,recorte as recorteDoPainel,filtroConsulta,irPara,rolarAte} from '../../shared/components/indicadores/destinos.js';

const CATEGORIA=Object.freeze({1:'A',2:'B',3:'D'});
const pct=v=>C.textoNumero(v,'percentual');
const frase=(...partes)=>partes.filter(Boolean).join(' ');
const chamar=(fn,...a)=>typeof fn==='function'?fn(...a):undefined;
const hojeDe=ctx=>String(ctx.agora||'').slice(0,10)||hojeBrasil();

export function montarIndicadoresGerencia(host,ctx={}){
 const m=ctx.unidadeDoMaster;let focado=!m?.foco;
 return C.montarPainelIndicadores(host,{chave:m?'master-unidade':'gerencia',rotulo:'Indicadores da unidade',periodo:true,categoria:true,unidades:d=>d.unidades,
  forcar:m?{unidadeId:m.unidadeId,dias:m.dias,categoria:m.categoria}:undefined,
  inicio:m?.voltar?C.botaoLink('← Rede',()=>m.voltar(),{semSeta:true,rotulo:'Voltar para a rede',classe:'ind-voltar'}):undefined,
  carregar:async f=>{
   const u=(await ctx.servico?.indicadoresUnidade?.(f))??null;if(!u)return null;
   const g={...f,unidadeId:u.unidadeId},[aprovacao,negocio,c]=await Promise.all([opcional(ctx,'indicadoresAprovacao',g),opcional(ctx,'indicadoresNegocio',g),carros(ctx,g)]);
   return {...u,aprovacao,negocio,carros:c};},
  // 15/12/2026: o Master que abriu a unidade por um número cai direto nele (só na 1ª leitura).
  aoLer:estado=>{if(focado||estado!=='pronto')return;focado=true;irPara(host,m.foco);},
  desenhar:(d,api)=>{
   const rc=recorteDoPainel(d,api?.filtros?.()||{},hojeDe(ctx)),bx=baixadores(ctx,api,d),num=resultado(d.numeros,ctx,rc,d.carros?host:null,bx.unidade);
   return [...aprovacaoDaUnidade(d,ctx,api,rc,bx.aprovacao),negocioDaUnidade(d.negocio,{ctx,aoTentar:()=>api.recarregar(),recorte:rc,baixar:bx.negocio}),
    num,paraResolver(d.paraResolver,ctx,rc,bx.unidade),instrutores(d.instrutores,ctx,rc,bx.unidade),carrosDaUnidade(d,ctx,api,rc,bx.carros),grafico(d.ocupacaoPorHora,d.numeros?.ocupacao?.meta,ctx,rc,bx.unidade)];}});
}
// 15/12/2026 (exportar os dados): um baixador por grupo, com o filtro do painel lido no clique e a unidade do painel (a da
// resposta). O nome do arquivo leva a unidade.
export function baixadores(ctx,api,d={}){
 const filtro=()=>({...(api?.filtros?.()||{}),unidadeId:d.unidadeId}),meta=d.unidade?{unidade:d.unidade}:{};
 const de=grupo=>C.baixadorDoPainel(ctx,grupo,filtro,meta);
 return {unidade:de('unidade'),aprovacao:de('aprovacao'),negocio:de('negocio'),carros:de('carros')};
}

// 14/12/2026 (indicadores de negócio): as rotas novas são opcionais (sem o método ou sem a rota: null, sem o bloco); o erro
// fica no bloco ({erro}).
async function opcional(ctx,metodo,f){
 if(typeof ctx.servico?.[metodo]!=='function')return null;
 try{return (await ctx.servico[metodo](f))??null;}catch(e){return {erro:e?.message||'Não foi possível carregar os indicadores.'};}
}
// O resultado do aluno (4 cartões) e o ranking dos instrutores da unidade, primeiro na tela.
function aprovacaoDaUnidade(d,ctx,api,rc={},baixar){
 const a=d.aprovacao;if(!a)return [];
 if(a.erro)return [C.secao('Resultado do aluno',C.estadoErro(a.erro,()=>api.recarregar()),{chave:'resultadoAluno'})];
 const hoje=hojeDe(ctx);
 return [resultadoDoAluno(a.resumo,{ctx,recorte:rc,baixar}),rankingDeInstrutores(a.instrutores,{ctx,hoje,fimSemana:somarDias(hoje,6),recorte:rc,baixar})];
}

// Os carros da unidade do painel; o erro fica no bloco (o resto do painel aparece). Sem o método ou sem a rota: null.
async function carros(ctx,f){
 if(typeof ctx.servico?.indicadoresCarros!=='function')return null;
 try{return (await ctx.servico.indicadoresCarros(f))??null;}catch(e){return {erro:e?.message||'Não foi possível carregar os carros.',itens:[],unidades:[]};}
}
function carrosDaUnidade(d,ctx,api,rc={},baixar){
 const hoje=hojeDe(ctx);
 // "Tentar novamente" relê só os carros, com o período e a unidade do painel.
 return blocoCarros(d.carros,{ctx,hoje,fimSemana:somarDias(hoje,6),recorte:rc,carregar:()=>carros(ctx,{...api?.filtros?.(),unidadeId:d.unidadeId}),aoBaixar:baixar?.('carros')});
}

// ---------------------------------------------------------------- Operação (4 números)
// 14/12/2026 (indicadores de negócio): a aprovação e a satisfação saíram daqui (estão no Resultado do aluno, primeiro na
// tela); o bloco passou a se chamar Operação, para não confundir com o Resultado do aluno.
// 15/12/2026 (pedido do João): as aulas abrem o relatório de aulas realizadas do período; a ocupação, a Ocupação por hora;
// a capacidade, a Consulta de agendas dos próximos 14 dias; a frota, o bloco Carros do painel nos carros fora de operação
// (sem o bloco, Veículos e recursos da unidade).
function resultado(n,ctx={},rc={},host,baixar){
 if(!n)return null;
 const ar=n.aulasRealizadas,cap=n.capacidade14Dias,frota=n.frotaDisponivel,ida=idasDaOperacao(ctx,rc,host),bx=c=>({aoBaixar:baixar?.(c)});
 const perdas=ar&&(ar.perdaAluno!=null||ar.perdaAutoescola!=null)?['Perda do aluno ',C.negrito(pct(ar.perdaAluno)),' · da autoescola ',C.negrito(pct(ar.perdaAutoescola))]:null;
 const cartoes=[
  C.cartaoNumero(ar,{rotulo:'Aulas realizadas',chave:'aulasRealizadas',extra:perdas,...ida.aulas,...bx('aulasRealizadas')}),
  C.cartaoNumero(n.ocupacao,{rotulo:'Ocupação',chave:'ocupacao',...ida.ocupacao,...bx('ocupacao')}),
  // Capacidade: a "foto" dos próximos 14 dias (sem período anterior, sem seta). A fila e cada categoria, só no title.
  C.cartaoNumero({valor:cap?.percentualVendido??null,formato:'percentual',meta:cap?.limite??null,status:cap?.status??null},
   {rotulo:'Capacidade 14 dias',chave:'capacidade14Dias',unidade:cap?.percentualVendido==null?'':'% vendida',prefixoMeta:'limite',dica:dicaCapacidade(cap),...ida.capacidade,...bx('capacidade14Dias')}),
  // Frota: os veículos prontos agora; a seta é a do % dos horários da grade com o veículo pronto no período.
  // 06/12/2026 (indicadores): "13 de 14 carros", como na prévia aprovada.
  C.cartaoNumero(frota?.periodo,{rotulo:'Frota disponível',chave:'frotaDisponivel',valorTexto:frota?String(frota.disponiveis??0):undefined,unidade:frota?'de '+C.plural(frota.total??0,'carro','carros'):undefined,dica:frase(frota?.dica,frota?.periodo?.dica),...ida.frota,...bx('frotaDisponivel')})];
 return C.secao('Operação',C.gradeNumeros(cartoes,{colunas:4}),{chave:'resultado'});
}
function idasDaOperacao(ctx,rc,host){
 const ida=(ok,fn,rotulo)=>ok?{aoClicar:fn,rotuloAcao:rotulo}:{},hoje=hojeDe(ctx);
 const blocoCarros=()=>host?.querySelector?.('[data-ind-secao="carros"]');
 const frota=()=>{const b=blocoCarros();if(b?.carros){b.carros.filtrar({situacao:'fora'});rolarAte(b);return;}chamar(ctx.abrirVeiculos,{unidade:rc.unidade,categoria:rc.categoria});};
 return {aulas:ida(tem(ctx,'abrirRelatorio'),()=>ctx.abrirRelatorio(filtroConsulta(rc,{tipo:'aulas',status:'5'})),'Aulas realizadas: abrir o relatório de aulas realizadas'),
  ocupacao:ida(tem(ctx,'abrirOcupacaoPorHora'),()=>ctx.abrirOcupacaoPorHora(filtroConsulta(rc)),'Ocupação: abrir a ocupação por hora'),
  capacidade:ida(tem(ctx,'abrirAgendas'),()=>ctx.abrirAgendas({unidade:rc.unidade,categoria:rc.categoria,inicio:hoje,fim:somarDias(hoje,13)}),'Capacidade 14 dias: abrir a agenda dos próximos 14 dias'),
  frota:ida(tem(ctx,'abrirVeiculos')||!!host,frota,'Frota disponível: ver os carros fora de operação')};
}
function dicaCapacidade(cap){
 if(!cap)return '';
 const fila=f=>f==null?'sem horário livre':'fila de '+C.textoNumero(f,'dias');
 const cats=(cap.categorias||[]).length>1?'Por categoria: '+cap.categorias.map(c=>(CATEGORIA[c.categoria]||c.categoria)+' '+pct(c.percentualVendido)+' ('+fila(c.filaDias)+')').join('; ')+'.':'';
 return frase(cap.dica,cats);
}

// ---------------------------------------------------------------- Para resolver (4 listas)
// Onde cada pedido do "Aguardando sua decisão" se resolve. 15/12/2026 (pedido do João): o atestado abre ele mesmo (sem
// abrirAtestado, a lista de verificações); a substituição, a linha dela; a contratação, a ficha do aluno no bloco
// Contratação (a contratação não tem tela própria).
const DECISAO=Object.freeze({
 atestado:(i,ctx)=>tem(ctx,'abrirAtestado')?()=>ctx.abrirAtestado(i.id):tem(ctx,'abrirVerificacoes')?()=>ctx.abrirVerificacoes():null,
 substituicao:(i,ctx)=>tem(ctx,'abrirSubstituicoes')?()=>ctx.abrirSubstituicoes(i.id):null});
// 07/12/2026 (indicadores): a contratação (sem tela) com alunoId abre a ficha do aluno; sem alunoId, segue sem clique.
// A ficha (GET alunos/{id}) pede a tela de Alunos (Ler), a capacidade "consultar", e a lista vem pela tela de
// Contratações: sem "consultar", a linha também fica sem clique. Sem op (testes), vale.
const podeAbrirFicha=ctx=>typeof ctx.abrirFicha==='function'&&(!Array.isArray(ctx.op?.permissoes)||ctx.op.permissoes.includes('consultar'));
const destinoDecisao=(i,ctx)=>DECISAO[i?.tipo]?DECISAO[i.tipo](i,ctx)
 :i?.alunoId&&podeAbrirFicha(ctx)?()=>ctx.abrirFicha(i.alunoId,'cadastro',{bloco:i.tipo==='contratacao'?'contratacao':'contrato'}):null;
const PALAVRA_VENCIDO=Object.freeze({atestado:'Vencido',substituicao:'Vencida',contratacao:'Vencida',manutencao:'Atrasada',preventiva:'Vencida',alerta:'Vencido'});
// O bloco dos detalhes do veículo por tipo de pendência da frota.
const BLOCO_FROTA=Object.freeze({alerta:'checklists',preventiva:'programadas',manutencao:'frota'});

function paraResolver(p,ctx,rc={},baixar){
 if(!p)return null;
 const agora=ctx.agora,hoje=hojeDe(ctx),fimSemana=somarDias(hoje,6);
 const prazo=i=>({meta:C.prazoDoItem(i,{agora,vencido:PALAVRA_VENCIDO[i.tipo]||'Vencido'})});
 const sub=(passado,futuro)=>l=>l.total?C.textoMaisAntigo(l,{agora,passado,futuro}):'Nada pendente';
 // 15/12/2026 (revisão): sem a ida no ctx, nem o "Ver todos" nem o título, o número e os itens viram botão.
 const ver=(l,fn)=>Number(l?.total)>0&&typeof fn==='function'?fn:undefined;
 // A agenda da semana na unidade e na categoria do painel.
 const agenda=tem(ctx,'abrirAgendas')?(inicio,extra={})=>ctx.abrirAgendas(filtroConsulta(rc,{inicio,fim:fimSemana,...extra})):null;
 const risco=i=>destinoAulaEmRisco(i,ctx,{hoje,agenda}),frota=i=>destinoFrota(i,ctx);
 const instrutor=tem(ctx,'abrirFichaInstrutor')?i=>()=>ctx.abrirFichaInstrutor(i.id,{bloco:'documentos'}):()=>null;
 const verFrota=tem(ctx,'abrirManutencoes')?()=>ctx.abrirManutencoes({unidade:rc.unidade}):tem(ctx,'abrir')?()=>ctx.abrir('recursos','[data-op-manutencoes]'):null;
 const blocos=[
  semClique(lista(p.aulasEmRisco,{titulo:'Aulas em risco · 7 dias',chave:'aulasEmRisco',agora,dica:'Aulas dos próximos 7 dias com carro ou instrutor fora de condição, recusadas ou sem aceite do instrutor.',aoBaixar:baixar?.('aulasEmRisco'),
   aoVerTodos:ver(p.aulasEmRisco,agenda&&(()=>agenda(hoje))),aoAbrirItem:i=>risco(i)?.()}),i=>!!risco(i),p.aulasEmRisco?.itens),
  semClique(lista(p.aguardandoDecisao,{titulo:'Aguardando sua decisão',chave:'aguardandoDecisao',agora,item:prazo,dica:'Atestados, substituições e contratações que esperam a Gerência.',aoBaixar:baixar?.('aguardandoDecisao'),
   aoVerTodos:ver(p.aguardandoDecisao,verDecisoes(ctx,rc)),aoAbrirItem:i=>destinoDecisao(i,ctx)?.()}),i=>!!destinoDecisao(i,ctx),p.aguardandoDecisao?.itens),
  semClique(lista(p.frota,{titulo:'Pendências da frota',chave:'frota',agora,item:prazo,sub:sub('mais antiga há','a 1ª vence'),dica:'Alertas do checklist, manutenções abertas e preventivas vencendo.',aoBaixar:baixar?.('frota'),
   aoVerTodos:ver(p.frota,verFrota),aoAbrirItem:i=>frota(i)?.()}),i=>!!frota(i),p.frota?.itens),
  semClique(lista(p.documentosInstrutor,{titulo:'Documentos de instrutor',chave:'documentosInstrutor',agora,sub:sub('o 1º venceu há','o 1º vence'),dica:'CNH e credenciamento vencidos ou que vencem em até 30 dias.',aoBaixar:baixar?.('documentosInstrutor'),
   aoVerTodos:ver(p.documentosInstrutor,verInstrutores(ctx,rc)),aoAbrirItem:i=>instrutor(i)?.()}),i=>!!instrutor(i),p.documentosInstrutor?.itens)];
 const grade=C.gradeListas(blocos);
 return grade?C.secao('Para resolver',grade,{chave:'paraResolver'}):null;
}
// A aula abre os detalhes (fora da lista carregada, a agenda do dia). O carro com alerta no checklist abre os checklists
// dele (lá se libera); o carro em manutenção e o instrutor abrem a Consulta de agendas da semana nele, onde se troca.
// 15/12/2026 (revisão): devolve a ida (ou null, sem clique); o carro vai com a placa (o id da API pode não ser o do estado).
function destinoAulaEmRisco(i,ctx,{hoje,agenda}){
 const dia=String(i?.em||hoje).slice(0,10),daqui=dia<hoje?hoje:dia;
 if(i?.tipo==='aula'){if(tem(ctx,'abrirAula'))return ()=>ctx.abrirAula(i.id)!==false||agenda?.(dia);return agenda&&(()=>agenda(dia));}
 if(i?.tipo==='veiculo'&&/checklist/i.test(i.detalhe||'')&&tem(ctx,'abrirVeiculo'))return ()=>ctx.abrirVeiculo(i.id,{bloco:'checklists',placa:i.titulo});
 if(!agenda)return null;
 if(i?.tipo==='veiculo')return ()=>agenda(daqui,{veiculoId:i.id,placa:i.titulo});
 if(i?.tipo==='instrutor')return ()=>agenda(daqui,{instrutorId:i.id});
 return ()=>agenda(dia);
}
// A pendência da frota: os detalhes do veículo no bloco dela; sem a ida, Veículos e recursos no cartão; sem nada, null.
function destinoFrota(i,ctx){
 if(tem(ctx,'abrirVeiculo'))return ()=>ctx.abrirVeiculo(i.id,{bloco:BLOCO_FROTA[i.tipo]||'frota',placa:i.titulo});
 return tem(ctx,'abrir')?()=>ctx.abrir('recursos',i?.tipo==='alerta'?'[data-op-alertas-checklist]':'[data-op-manutencoes]'):null;
}
// "Ver todos" do Aguardando: a Gerência, o Início já na faixa "Precisa de você" (atestados, substituições e
// contratações juntos); o Master na unidade, as verificações filtradas nela. Sem a ida, null.
const verDecisoes=(ctx,rc)=>ctx.unidadeDoMaster&&tem(ctx,'abrirVerificacoes')?()=>ctx.abrirVerificacoes({unidade:rc.unidade})
 :tem(ctx,'abrir')?()=>ctx.abrir('visao-geral',ctx.unidadeDoMaster?undefined:'[data-bi-acao]'):null;
const verInstrutores=(ctx,rc)=>tem(ctx,'abrirInstrutores')?()=>ctx.abrirInstrutores({unidade:rc.unidade,categoria:rc.categoria}):tem(ctx,'abrir')?()=>ctx.abrir('instrutores'):null;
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
// 15/12/2026 (pedido do João): o nome e a utilização abrem a ficha no Desempenho do período; a satisfação, nas
// Avaliações; o documento, na ficha; o ⋯ tem "Abrir ficha" e "Ver agenda" (a semana dele); "Ver todos", os instrutores da
// unidade.
function instrutores(ins,ctx,rc={},baixar){
 if(!ins)return null;
 const itens=ins.itens||[],talvez=(v,f)=>v==null?null:f(v),hoje=hojeDe(ctx);
 const ficha=tem(ctx,'abrirFichaInstrutor')?(i,bloco)=>()=>ctx.abrirFichaInstrutor(i.id,{bloco,inicio:rc.inicio,fim:rc.fim}):null;
 const agenda=tem(ctx,'abrirAgendas')?i=>()=>ctx.abrirAgendas(filtroConsulta(rc,{inicio:hoje,fim:somarDias(hoje,6),instrutorId:i.id})):null;
 const acoes=ficha||agenda?colunaAcoes(i=>i.nome,i=>[['Abrir ficha',ficha&&ficha(i,'desempenho')],['Ver agenda',agenda&&agenda(i)]]):null;
 const celula=(texto,fn,rotulo)=>fn&&texto!=null?{texto,aoClicar:fn,rotulo}:texto;
 // 15/12/2026 (revisão): cartoes, como os placares (com o ⋯ a tabela passava de 375 px; no cartão o ⋯ fica no canto).
 const conteudo=itens.length?C.tabela({rotulo:'Instrutores que pedem atenção',cartoes:true,colunas:[
   {rotulo:'Instrutor',esquerda:true},
   {rotulo:'Utilização',dica:'Horários com aula ÷ horários livres ou em aula, no período.'},
   {rotulo:'Satisfação',dica:'Nota média das aulas dele, de 1 a 5, no período.'},
   ...(acoes?[{rotulo:'Ações',classe:'ind-acoes'}]:[])],
  linhas:itens.map(i=>({chave:i.id,celulas:[{no:nomeInstrutor(i,ctx,ficha)},
   celula(talvez(i.utilizacao,pct),ficha?.(i,'desempenho'),'Utilização de '+i.nome+': abrir o desempenho'),
   celula(talvez(i.satisfacao,v=>C.formatarValor(v,'nota')),ficha?.(i,'avaliacoes'),'Satisfação de '+i.nome+': abrir as avaliações'),
   ...(acoes?[acoes.celula(i)]:[])]}))})
  :C.estadoVazio('Nenhum instrutor vinculado.');
 const verTodos=verInstrutores(ctx,rc);
 return C.secao('Instrutores que pedem atenção',conteudo,{chave:'instrutores',acao:verTodos?{texto:'Ver todos',aoClicar:verTodos}:undefined,aoBaixar:baixar?.('instrutores')});
}
// O nome abre a ficha; o documento vencido (o que põe o instrutor no topo) aparece embaixo, com ícone e palavra, e também
// abre a ficha (no bloco dos documentos, quando a ficha tiver).
function nomeInstrutor(i,ctx,ficha){
 const caixa=C.el('span');
 caixa.append(ficha?C.botaoLink(i.nome,ficha(i,'desempenho'),{semSeta:true,rotulo:'Abrir a ficha de '+i.nome}):C.el('span',i.nome));
 if(i.critico&&i.documento){
  const tag=C.el('span',i.documento,'ind-tag ind-crit');tag.dataset.indDocumento='';caixa.append(C.el('br'));
  if(!ficha){caixa.append(tag);return caixa;}
  // A etiqueta com o visual de antes dentro do botão de célula (cursor, hover e foco do contrato base).
  const b=C.el('button',undefined,'ind-celula-abrir');b.type='button';b.append(tag);b.setAttribute('aria-label',i.documento+': abrir a ficha de '+i.nome);
  b.onclick=e=>{e?.preventDefault?.();ficha(i,'documentos')();};caixa.append(b);}
 return caixa;
}

// ---------------------------------------------------------------- gráfico único: ocupação por hora do dia
// 15/12/2026 (pedido do João): "Ver relatório" abre a Ocupação por hora no recorte do painel; cada barra, a Consulta de
// agendas da unidade no período, naquela hora.
function grafico(horas,meta,ctx,rc={},baixar){
 if(!Array.isArray(horas))return null;
 const hora=h=>h+'h',pontos=horas.map(h=>({rotulo:hora(h.hora),valor:h.taxa??0,texto:h.taxa==null?'—':C.formatarValor(h.taxa,'numero'),
  dica:hora(h.hora)+'–'+hora(h.hora+1)+' · '+(h.taxa==null?'':pct(h.taxa)+' · ')+resumoCelula(h),hora:h.hora}));
 const com=horas.filter(h=>h.taxa!=null),pico=com.reduce((m,h)=>m==null||h.taxa>m.taxa?h:m,null);
 const vazias=[...com].sort((a,b)=>a.taxa-b.taxa||a.hora-b.hora).slice(0,3).sort((a,b)=>a.hora-b.hora);
 const descricao=horas.length?frase('Ocupação por hora, de '+hora(horas[0].hora)+' a '+hora(horas.at(-1).hora+1)+'.',
  pico?'Pico às '+hora(pico.hora)+', '+pct(pico.taxa)+'.':'',
  vazias.length>1?'Mais vazias: '+vazias.map(h=>hora(h.hora)+' ('+pct(h.taxa)+')').join(', ')+'.':''):'';
 const hh=h=>String(h).padStart(2,'0');
 const aoAbrirPonto=tem(ctx,'abrirAgendas')?p=>ctx.abrirAgendas(filtroConsulta(rc,{horaInicio:hh(p.hora)+':00',horaFim:hh(p.hora)+':59'})):undefined;
 const g=C.graficoBarras({titulo:'Ocupação por hora do dia',pontos,referencia:meta!=null?{valor:meta,texto:'meta '+pct(meta)}:null,descricao,chave:'ocupacaoPorHora',vazio:'Sem horários na grade no período.',aoAbrirPonto,aoBaixar:baixar?.('ocupacaoPorHora')});
 // O detalhe por unidade e por dia já existe nos Relatórios (Ocupação por hora): o link fica à direita do título.
 if(ctx.abrirOcupacaoPorHora){const cab=g.querySelector?.('.ind-grafico-cab'),leg=cab?.querySelector?.('.ind-grafico-leg');
  if(cab){const link=C.botaoLink('Ver relatório',()=>ctx.abrirOcupacaoPorHora(filtroConsulta(rc)),{rotulo:'Ver o relatório de ocupação por hora'});if(leg)leg.style.marginLeft='auto';cab.append(link);
   // 15/12/2026 (exportar): o botão de baixar fica por último, no canto (depois do "Ver relatório").
   const bb=cab.querySelector?.('[data-ind-baixar]');if(bb){bb.remove();cab.append(bb);}}}
 return C.secao('',g,{chave:'ocupacaoPorHora',rotulo:'Ocupação por hora do dia'});
}
