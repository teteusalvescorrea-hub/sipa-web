// 06/12/2026 (indicadores): tela "Para resolver" da Recepção: o dia em listas compactas, sem indicador e sem período
// (GET api/indicadores/recepcao). Cada lista: contagem, o mais antigo, até 3 linhas e "Ver todos" para a tela que já
// existe no menu da Recepção (só quando o item está no menu). A explicação da lista e de cada linha fica só no title.
// ctx (montado em unidadeOperador.js, seção 'para-resolver'): servico, raiz, identidade, abrir(secao) (clica no item do
// menu, para as seções que montam no clique), abrirFicha(alunoId, aba), abrirAula(agendamentoId) (true quando achou a
// aula), iniciarConversa(alunoId, nome). agora: só nos testes (hora de Brasília fixa).
// 14/12/2026 (indicadores de negócio): no topo, 1 cartão "Minha conversão" (os pedidos de mais aulas que a própria pessoa
// atendeu, 30 dias; "—" abaixo de 10 pedidos, com a dica no title), sem a taxa da unidade e sem colegas. A lista nova
// "Contratos vencendo com saldo" (lista de ação, sem R$; abre a ficha na aba Créditos). No "Aguardando decisão", o
// cadastro, a liberação e o pedido abertos há 2 dias úteis ou mais vêm vencidos da API: o selo "Atrasado".
// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): cada clique (os
// 4 cartões, o título e o número de cada lista, cada linha e o "Ver todos") leva à tela que mostra aquilo, já filtrada,
// no registro e no bloco certos, pelas idas de idasUnidade.js no ctx: abrir(secao, opcoes), abrirAlunos(filtro),
// abrirFicha(id, aba, {bloco}), realocar({instrutorId | veiculoId}), agenda.abrirDia(dia) e
// agenda.abrirInstrutor(id, {data, status}). Sem a ida nova, o caminho de antes (a seção); sem nenhuma, não clica.
// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados"): cada um dos 4 cartões e cada
// lista ganha o botão de baixar (exportar.js), com a chave dele (= a chave da lista/cartão) no grupo 'recepcao', sem
// filtro (GET indicadores/recepcao/exportar?chave=...). Sem servico.exportarIndicador, sem botão.
import * as C from '../../../shared/components/indicadores/index.js';
import {agoraBrasil} from '../../../shared/js/calendario.js';

// A ordem é a do pedido do João. 15/12/2026: o destino do "Ver todos" de cada lista fica no switch de lista().
export const LISTAS_RECEPCAO=Object.freeze([
 {chave:'aulasEmRisco',titulo:'Aulas em risco · 7 dias',dica:'Aulas dos próximos 7 dias com carro ou instrutor fora de condição, recusadas ou sem aceite do instrutor.'},
 {chave:'aguardandoDecisao',titulo:'Aguardando decisão',dica:'Cadastros a validar, liberações de agenda, pedidos de aulas, atestados e antecipações que a Recepção resolve.'},
 {chave:'alunosParados',titulo:'Alunos parados com saldo',dica:'Alunos ativos com aulas compradas e nada agendado.'},
 {chave:'contratosVencendo',titulo:'Contratos vencendo com saldo',dica:'Alunos com contrato vencendo em até 60 dias e saldo maior do que o ritmo dos últimos 30 dias consegue usar.'},
 {chave:'conversasAguardando',titulo:'Conversas sem resposta',dica:'Conversas em que a última mensagem é do aluno. Atrasada depois de 1 hora.'},
 {chave:'aulasSit',titulo:'Aulas a lançar no SIT',dica:'Aulas dos últimos 30 dias ainda não lançadas no SIT do Detran, por dia.'},
 {chave:'filaProvaPratica',titulo:'Fila da prova prática',dica:'Provas práticas a agendar, já agendadas e as que passaram sem resultado.'},
 {chave:'examesVencendo',titulo:'Exames vencendo',dica:'Exames dos alunos que vencem nos próximos 30 dias ou venceram há até 30 dias.'}]);

// 15/12/2026: onde cada pedido do "Aguardando decisão" se resolve ficou em telaDaDecisao e abrirDecisao (já filtrado), e
// o "Ver todos" de cada lista, no switch de lista().
const DIA=86400000;
// 15/12/2026 (pedido do João): o "Ver todos" que abre Alunos já filtrada (chaves da busca: CHAVES_FILTRO_ALUNOS em
// idasUnidade.js; quem aplica é a busca da feature/agia, pelo evento 'sipa-alunos-filtrar').
// 15/12/2026 (revisão): cada valor é uma opção da busca da agia (SITUACOES_* e ETAPAS_DA_BUSCA de buscaAlunos.js); lá o
// valor fora das opções é descartado e o rótulo ficaria numa lista sem filtro. Sem a opção exata, a mais próxima, com o
// rótulo dela: o cadastro a validar vira Status "Incompleto" (como a jornada da Gerência) e os exames vencendo (±30
// dias), "Vencido" (a agia não tem "Vencendo"). O contrato é o FILTRO_CONTRATOS da Gerência (negocio.js), repetido aqui
// para não puxar o negocio.js (e o menu de ações da equipe) para a Recepção.
export const FILTROS_ALUNOS=Object.freeze({
 cadastro:Object.freeze({status:'Incompleto',rotulo:'Cadastros incompletos'}),
 alunosParados:Object.freeze({agendamento:'Parado',aulas:'Com saldo para agendar',rotulo:'Parados com saldo'}),
 contratosVencendo:Object.freeze({contrato:'Vencendo em 60 dias',aulas:'Com saldo para agendar',rotulo:'Contratos vencendo com saldo'}),
 filaProvaPratica:Object.freeze({etapa:'Prova prática',rotulo:'Fila da prova prática'}),
 examesVencendo:Object.freeze({exames:'Vencido',rotulo:'Exames vencidos'})});
// Os pedidos de mais aulas em Mensagens (o chip "Pedidos de aulas" do chat).
const PEDIDOS_DE_AULAS=Object.freeze({filtro:'Pedidos de aulas'});
const AGUARDANDO_ACEITE=3; // STATUS_AGENDAMENTO (shared/js/disponibilidade.js)

// 07/12/2026 (indicadores): o item de um aluno (alunoId da API; o "id" é o da prova, do exame, da conversa, do pedido...)
// abre a ficha dele, pelo mesmo abrirFicha do cadastro e da liberação, já na aba do assunto. Sem alunoId (ou sem
// abrirFicha), false: a linha segue o caminho de antes.
const ABA_FICHA=Object.freeze({provaSolicitada:'provas',provaAgendada:'provas',provaSemResultado:'provas',exame:'etapas',pedidoAulas:'creditos',contratoVencendo:'creditos'});
// 15/12/2026 (pedido do João): o bloco da aba em que a ficha já abre rolada (BLOCOS_FICHA em idasUnidade.js).
const BLOCO_FICHA=Object.freeze({exame:'exames'});
// 07/12/2026 (indicadores): a ficha (GET alunos/{id}) pede a tela de Alunos (Ler), a capacidade "consultar". A API manda
// o alunoId também em listas de outras telas (a prova e o exame: Acompanhamento; o atestado: Atestados); sem "consultar",
// a linha segue o destino de antes. Sem identidade (laboratório e testes), vale.
function podeAbrirFicha(ctx){
 if(typeof ctx.abrirFicha!=='function')return false;
 const p=ctx.identidade?.permissoes;return !Array.isArray(p)||p.includes('consultar');
}
// 07/12/2026 (indicadores): a antecipação fica na tela de Antecipação. O interesse entra pela unidade do horário (que
// pode ser a da pista), e a ficha na Recepção só abre o aluno de cadastro da unidade (base ou carro).
const SEM_FICHA=new Set(['antecipacao']);
function abrirFichaDoAluno(ctx,i){
 if(!i?.alunoId||SEM_FICHA.has(i.tipo)||!podeAbrirFicha(ctx))return false;
 const bloco=BLOCO_FICHA[i.tipo];
 ctx.abrirFicha(i.alunoId,i.tipo==='atestado'?(ctx.servico?.atestadosDoAluno?'atestados':undefined):ABA_FICHA[i.tipo],...(bloco?[{bloco}]:[]));return true;
}
// A lista abre a ficha quando algum item traz o aluno; o resto (sem alunoId) vai para o destino de antes, se houver.
const comFicha=(ctx,itens,antes)=>podeAbrirFicha(ctx)&&itens.some(i=>i?.alunoId)?i=>{if(!abrirFichaDoAluno(ctx,i))antes?.(i);}:antes;

export function montarParaResolver(host,ctx={}){
 const baixar=C.baixador(ctx.servico,'recepcao',{});
 return C.montarPainelIndicadores(host,{chave:'recepcao',rotulo:'Para resolver',
  carregar:async()=>(await ctx.servico?.indicadoresRecepcao?.())??null,
  desenhar:d=>{const grade=C.gradeListas(LISTAS_RECEPCAO.map(def=>lista(d?.[def.chave],def,ctx,baixar)));
   return [minhaConversao(d?.minhaConversao,ctx,baixar),grade||C.estadoVazio('Sem listas para este acesso.')];}});
}

// 14/12/2026 (indicadores de negócio): os números da própria pessoa em 30 dias (sem colegas, sem a taxa da unidade). null:
// sem a linha. 14/12/2026 (João, "não está simétrico"): 4 cartões na mesma grade de 4 colunas das listas de baixo (4, 2
// e 1 coluna nas mesmas larguras), em vez de 1 cartão sozinho no canto.
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): os 4 cartões abrem os pedidos de mais aulas em Mensagens
// (o chip "Pedidos de aulas"), o lugar mais próximo que existe: a lista dos pedidos que a pessoa atendeu, com a compra e
// o tempo de cada um, ainda não existe (nem o dado na API). Sem Mensagens no menu, os cartões não clicam.
// 15/12/2026 (revisão): o aria-label do cartão clicável toma o lugar do conteúdo no leitor de tela; por isso o nome leva
// o que o cartão mostra (rótulo, valor, variação e o "N viraram compra") e depois a ação (nomeFalado).
const ACAO_PEDIDOS='Abrir os pedidos de aulas em Mensagens';
function minhaConversao(m,ctx={},baixar=()=>undefined){
 if(!m?.conversao)return null;
 const qtd=v=>({valor:v??0,formato:'numero'}),pedidos=irPara(ctx,'mensagens',PEDIDOS_DE_AULAS);
 const abre=pedidos?{aoClicar:pedidos,rotuloAcao:ACAO_PEDIDOS}:{};
 return C.secao('',C.gradeNumeros([
  C.cartaoNumero(m.conversao,{rotulo:'Minha conversão · 30 dias',chave:'minhaConversao',aoBaixar:baixar('minhaConversao'),...abre}),
  C.cartaoNumero(qtd(m.atendidos),{rotulo:'Pedidos atendidos',chave:'pedidosAtendidos',aoBaixar:baixar('pedidosAtendidos'),dica:'Pedidos de mais aulas que você atendeu nos últimos 30 dias.',
   extra:m.atendidos?[C.negrito(String(m.convertidos??0)),' viraram compra']:'Nenhum pedido atendido',...abre}),
  C.cartaoNumero(qtd(m.aulasVendidas),{rotulo:'Aulas vendidas',chave:'aulasVendidas',aoBaixar:baixar('aulasVendidas'),dica:'Aulas compradas depois do seu atendimento, nos últimos 30 dias.',...abre}),
  C.cartaoNumero({valor:m.medianaHorasUteisRetorno??null,formato:'numero'},{rotulo:'Tempo de retorno',chave:'tempoRetorno',aoBaixar:baixar('tempoRetorno'),unidade:m.medianaHorasUteisRetorno==null?'':' h',
   dica:'Mediana de horas úteis do pedido ao seu atendimento. Quanto menor, melhor.',...abre})].map(nomeFalado),{colunas:4}),{chave:'minhaConversao',rotulo:'Minha conversão'});
}
// Ex.: "Pedidos atendidos: 12, 6 viraram compra. Abrir os pedidos de aulas em Mensagens". Só no cartão que clica.
const textoDe=(c,sel)=>String(c.querySelector?.(sel)?.textContent||'').replace(/\s+/g,' ').trim();
function nomeFalado(c){
 if(c?.getAttribute?.('aria-label')!==ACAO_PEDIDOS)return c;
 const partes=[textoDe(c,'.ind-num-linha'),textoDe(c,'.ind-num-extra')].filter(Boolean);
 c.setAttribute('aria-label',textoDe(c,'.ind-num-rot')+': '+[textoDe(c,'.ind-num-val'),...partes].join(', ')+'. '+ACAO_PEDIDOS);return c;
}

// O menu da Recepção (no laboratório e nos testes sem menu, vale tudo).
function temSecao(ctx,id){
 if(!id||typeof ctx.abrir!=='function')return false;
 const raiz=ctx.raiz;if(!raiz?.querySelector?.('[data-op-nav]'))return true;
 return !!raiz.querySelector(`[data-op-nav="${id}"]`);
}
const abrirSe=(ctx,id)=>temSecao(ctx,id)?()=>ctx.abrir(id):null;
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): a seção já no destino (as opções de cada seção estão no
// contrato de idasUnidade.js: sit {dia, filtro}, antecipacao {aba, busca, interesseId}, mensagens {filtro}, ...).
const irPara=(ctx,secao,opcoes)=>temSecao(ctx,secao)?()=>ctx.abrir(secao,opcoes):null;
const diaDe=iso=>{const d=String(iso||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(d)?d:null;};
// Alunos já filtrada (abrirAlunos); sem a ida, Alunos como antes.
function alunosFiltrada(ctx,filtro){
 if(!temSecao(ctx,'alunos'))return null;
 return ()=>typeof ctx.abrirAlunos==='function'?ctx.abrirAlunos(filtro):ctx.abrir('alunos');
}
// A agenda no dia (agenda.abrirDia); sem a ida ou sem o dia, Agendas como antes.
function agendaNoDia(ctx,dia){
 if(!temSecao(ctx,'agenda'))return null;
 return ()=>{if(dia&&typeof ctx.agenda?.abrirDia==='function'&&ctx.agenda.abrirDia(dia))return;ctx.abrir('agenda');};
}
const funcao=f=>typeof f==='function';
// Aulas em risco: a aula abre os detalhes (sem ela nos dados, a agenda no dia dela); o carro e o instrutor fora de
// condição abrem "Realocar alunos" com a origem (de hoje a +7 dias); o carro com alerta no checklist, o veículo (se a
// tela tiver a ida); o instrutor sem aceite, a agenda dele no dia, em "Aguardando aceite". Sem as idas, a agenda no dia.
function abrirRisco(ctx,i){
 const dia=diaDe(i.em),detalhe=String(i.detalhe||'');
 if(i.tipo==='aula'&&ctx.abrirAula?.(i.id))return;
 if(i.tipo==='veiculo'){
  if(/checklist/i.test(detalhe)&&funcao(ctx.abrirVeiculo)&&ctx.abrirVeiculo(i.id)!==false)return;
  if(funcao(ctx.realocar)&&ctx.realocar({veiculoId:i.id})!==false)return;}
 if(i.tipo==='instrutor'){
  const semAceite=/aceite/i.test(detalhe);
  if(!semAceite&&funcao(ctx.realocar)&&ctx.realocar({instrutorId:i.id})!==false)return;
  if(temSecao(ctx,'agenda')&&funcao(ctx.agenda?.abrirInstrutor)&&ctx.agenda.abrirInstrutor(i.id,{data:dia,...(semAceite?{status:AGUARDANDO_ACEITE}:{})}))return;}
 agendaNoDia(ctx,dia)?.();
}
// Aguardando decisão. O "Adiantar aulas" vem como pedidoAulas (só o detalhe muda): é da Antecipação.
const adiantar=i=>i?.tipo==='pedidoAulas'&&/^\s*adiantar/i.test(String(i.detalhe||''));
// A tela de cada tipo, já filtrada (o "Ver todos" da lista).
function telaDaDecisao(ctx,i){
 switch(i?.tipo){
  case 'cadastro':return alunosFiltrada(ctx,FILTROS_ALUNOS.cadastro);
  case 'liberacao':return irPara(ctx,'liberacoes',{visao:'pedidos'});
  case 'pedidoAulas':return (adiantar(i)&&irPara(ctx,'antecipacao',{aba:'pedidos'}))||irPara(ctx,'mensagens',PEDIDOS_DE_AULAS);
  case 'atestado':return irPara(ctx,'verificacoes',{aba:'pendentes'});
  case 'antecipacao':return irPara(ctx,'antecipacao',{aba:'liberados'});
  default:return null;
 }
}
// O pedido em si: a ficha rolada até o bloco (cadastro: Contrato, com "Validar cadastro"; liberação: a faixa "Aguardando
// liberação" da aba Aulas), a conversa do aluno (mais aulas), a linha na Antecipação (adiantar e interesse) e a
// solicitação aberta em Verificações (atestado). Sem o registro, a tela do tipo.
function abrirDecisao(ctx,i){
 const aluno=i.alunoId||(i.tipo==='cadastro'||i.tipo==='liberacao'?i.id:null);
 const ficha=(aba,bloco)=>{if(!aluno||!podeAbrirFicha(ctx))return false;ctx.abrirFicha(aluno,aba,...(bloco?[{bloco}]:[]));return true;};
 const ir=(secao,opcoes)=>{const f=irPara(ctx,secao,opcoes);if(f)f();return !!f;};
 switch(i.tipo){
  case 'cadastro':if(ficha('cadastro','contrato'))return;break;
  case 'liberacao':if(ficha('creditos','faixaLiberacao'))return;break;
  case 'pedidoAulas':
   if(adiantar(i)){if(ir('antecipacao',{aba:'pedidos',busca:i.titulo,interesseId:i.id}))return;}
   else if(i.alunoId&&funcao(ctx.iniciarConversa)&&temSecao(ctx,'mensagens')){ctx.iniciarConversa(i.alunoId,i.titulo);return;}
   if(ficha('creditos'))return;break;
  case 'atestado':if(ir('verificacoes',{aba:'pendentes',solicitacaoId:i.id})||abrirFichaDoAluno(ctx,i))return;break;
  case 'antecipacao':if(ir('antecipacao',{busca:i.titulo,interesseId:i.id}))return;break;
 }
 telaDaDecisao(ctx,i)?.();
}
// 07/12/2026 (indicadores): a conversa do aluno (iniciarConversa, atendido pelo chat de Mensagens); sem alunoId, a seção
// Mensagens. Sem Mensagens no menu, a linha não abre (ninguém atende o evento).
function abrirConversa(ctx){
 const mensagens=abrirSe(ctx,'mensagens');if(!mensagens)return undefined;
 return i=>{if(i?.alunoId&&typeof ctx.iniciarConversa==='function'){ctx.iniciarConversa(i.alunoId,i.titulo);return;}mensagens();};
}

function lista(dados,def,ctx,baixar=()=>undefined){
 if(dados==null)return null;
 const agora=ctx.agora,itens=dados.itens||[],total=Number(dados.total)||0;
 // 15/12/2026 (pedido do João): ver = o destino do "Ver todos", do título e do número da lista (já filtrado).
 let ver=null,aoAbrirItem,item,vencido;
 switch(def.chave){
  case 'aulasEmRisco':
   // A lista completa das aulas em risco não existe (a API manda 3 grupos): o "Ver todos" abre a agenda no dia da 1ª.
   if(ctx.abrirAula||funcao(ctx.realocar)||temSecao(ctx,'agenda'))aoAbrirItem=i=>abrirRisco(ctx,i);
   ver=agendaNoDia(ctx,diaDe(dados.maisAntigoEm||itens[0]?.em));break;
  case 'aguardandoDecisao':
   // A lista é mista: o "Ver todos" vai para a tela filtrada do 1º pedido (o mais antigo) que tem tela no menu.
   ver=itens.map(i=>telaDaDecisao(ctx,i)).find(Boolean)||null;vencido='Atrasado';
   // 07/12/2026 (indicadores): com alunoId (e "consultar"), o pedido abre a ficha, menos a antecipação (SEM_FICHA).
   // 15/12/2026: cada tipo no seu registro (abrirDecisao).
   if(ctx.abrirFicha||typeof ctx.abrir==='function')aoAbrirItem=i=>abrirDecisao(ctx,i);break;
  case 'alunosParados':
   // 15/12/2026: a ficha na aba Aulas (o saldo por categoria), só com "consultar"; "Ver todos": Alunos parados com saldo.
   aoAbrirItem=podeAbrirFicha(ctx)?i=>ctx.abrirFicha(i.alunoId||i.id,'creditos'):undefined;
   ver=alunosFiltrada(ctx,FILTROS_ALUNOS.alunosParados);
   item=i=>({meta:metaParado(i,agora)});break;
  case 'conversasAguardando':
   // O id é o da conversa (não o do aluno). 07/12/2026 (indicadores): com alunoId, abre a conversa daquele aluno em
   // Mensagens (iniciarConversa); sem ele, Mensagens, como antes. Só a atrasada ganha selo (o tempo já está no detalhe).
   // 15/12/2026: "Ver todos" = Mensagens nas conversas de alunos (o chat não tem o filtro "sem resposta").
   aoAbrirItem=abrirConversa(ctx);ver=irPara(ctx,'mensagens',{filtro:'Alunos'});
   item=i=>({meta:i.vencido?{texto:'Atrasada',classe:'crit',dica:i.dica}:null});break;
  case 'aulasSit':
   // Uma linha por dia: "ontem" ou "05/12" e a quantidade (o título da lista já diz o que é). 15/12/2026: o SIT naquele
   // dia, só as pendentes; "Ver todos": o dia pendente mais antigo (o calendário do mês marca os outros).
   if(temSecao(ctx,'sit'))aoAbrirItem=i=>ctx.abrir('sit',{...(diaDe(i.em)?{dia:diaDe(i.em)}:{}),filtro:'pendentes'});
   ver=irPara(ctx,'sit',{...(diaDe(dados.maisAntigoEm||itens[0]?.em)?{dia:diaDe(dados.maisAntigoEm||itens[0]?.em)}:{}),filtro:'pendentes'});
   item=i=>({titulo:C.quando(String(i.em||'').slice(0,10),agora)||i.titulo,detalhe:''});break;
  case 'filaProvaPratica':
   // 07/12/2026 (indicadores): com alunoId (e "consultar"), a ficha na aba Provas; sem eles, a tela de Provas (se estiver no menu).
   // 15/12/2026: "Ver todos" = Alunos na etapa Prova prática (a fila não tem tela); sem Alunos, a tela de Provas.
   aoAbrirItem=comFicha(ctx,itens,abrirSe(ctx,'provas'))||undefined;vencido='Atrasado';
   ver=alunosFiltrada(ctx,FILTROS_ALUNOS.filaProvaPratica)||abrirSe(ctx,'provas');
   // A prova marcada mais adiante não é problema: o prazo sem o selo de atenção.
   item=i=>i.tipo==='provaAgendada'&&!i.vencido?{meta:{texto:C.tempoRelativo(i.em,agora),classe:'',dica:i.dica}}:{};break;
  case 'contratosVencendo':
   // A ficha na aba Créditos. O prazo é o vencimento ("em 9 d"); até 15 dias, em vermelho.
   aoAbrirItem=comFicha(ctx,itens,null)||undefined;ver=alunosFiltrada(ctx,FILTROS_ALUNOS.contratosVencendo);
   item=i=>({meta:{texto:C.tempoRelativo(i.em,agora),classe:i.vencido?'crit':'warn',dica:i.dica}});break;
  case 'examesVencendo':
   // 07/12/2026 (indicadores): com alunoId (e "consultar"), a ficha na aba dos exames (15/12/2026: rolada até eles);
   // sem eles, a linha não abre (como antes).
   aoAbrirItem=comFicha(ctx,itens,null)||undefined;ver=alunosFiltrada(ctx,FILTROS_ALUNOS.examesVencendo);break;
 }
 const temVer=total>0&&!!ver;
 const corpo=def.chave==='alunosParados'?{...dados,itens:itens.map(i=>({...i,dica:i.dica||dicaParado(i)}))}
  :def.chave==='contratosVencendo'?{...dados,itens:itens.map(i=>({...i,id:i.alunoId,tipo:'contratoVencendo'}))}:dados;
 const sub=def.chave==='contratosVencendo'?l=>l.total?C.textoMaisAntigo(l,{agora,futuro:'o 1º vence'}):'Nada vencendo':undefined;
 const bloco=C.blocoLista(corpo,
  {titulo:def.titulo,chave:def.chave,agora,vencido,item,sub,aoAbrirItem:aoAbrirItem||undefined,
   aoVerTodos:temVer?()=>ver():undefined,aoBaixar:baixar(def.chave)});
 // 15/12/2026 (revisão): com destino, o texto do título fica no botão (title "Ver todos"), e o title dele ganha no
 // hover: a explicação da lista vai nele também.
 const h=bloco?.querySelector?.('.ind-lista-titulo');if(h)h.title=def.dica;
 const abrirTitulo=h?.querySelector?.('.ind-lista-abrir');if(abrirTitulo)abrirTitulo.title=def.dica;
 return bloco;
}

// Aluno parado: o contrato vencendo (até 30 dias) ou vencido ganha o selo; senão, a etapa da jornada.
function metaParado(i,agora){
 const dias=diasAte(i.contratoVenceEm,agora);
 if(dias!=null&&dias<0)return {texto:'Contrato vencido',classe:'crit',dica:'Contrato venceu em '+dataLonga(i.contratoVenceEm)+'.'};
 if(dias!=null&&dias<=30)return {texto:'Contrato '+C.dataCurta(i.contratoVenceEm),classe:'warn',dica:'Contrato vence em '+dataLonga(i.contratoVenceEm)+'.'};
 return i.etapa||null;
}
function dicaParado(i){
 return [i.etapa?'Etapa: '+i.etapa:'',i.contratoVenceEm?'contrato até '+dataLonga(i.contratoVenceEm):''].filter(Boolean).join(' · ');
}
function diasAte(iso,agora){
 if(!iso)return null;const hoje=String(agora||agoraBrasil()).slice(0,10);
 const ms=C.parede(String(iso).slice(0,10))-C.parede(hoje);return Number.isFinite(ms)?Math.round(ms/DIA):null;
}
const dataLonga=iso=>{const s=String(iso||'');return s.length>=10?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'';};
