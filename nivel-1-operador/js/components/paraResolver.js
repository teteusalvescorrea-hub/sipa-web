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
import * as C from '../../../shared/components/indicadores/index.js';
import {agoraBrasil} from '../../../shared/js/calendario.js';

// A ordem é a do pedido do João. ver: a seção do menu do "Ver todos" (a de "aguardandoDecisao" sai do 1º item).
export const LISTAS_RECEPCAO=Object.freeze([
 {chave:'aulasEmRisco',titulo:'Aulas em risco · 7 dias',ver:'agenda',dica:'Aulas dos próximos 7 dias com carro ou instrutor fora de condição, recusadas ou sem aceite do instrutor.'},
 {chave:'aguardandoDecisao',titulo:'Aguardando decisão',dica:'Cadastros a validar, liberações de agenda, pedidos de aulas, atestados e antecipações que a Recepção resolve.'},
 {chave:'alunosParados',titulo:'Alunos parados com saldo',ver:'alunos',dica:'Alunos ativos com aulas compradas e nada agendado.'},
 {chave:'contratosVencendo',titulo:'Contratos vencendo com saldo',ver:'alunos',dica:'Alunos com contrato vencendo em até 60 dias e saldo maior do que o ritmo dos últimos 30 dias consegue usar.'},
 {chave:'conversasAguardando',titulo:'Conversas sem resposta',ver:'mensagens',dica:'Conversas em que a última mensagem é do aluno. Atrasada depois de 1 hora.'},
 {chave:'aulasSit',titulo:'Aulas a lançar no SIT',ver:'sit',dica:'Aulas dos últimos 30 dias ainda não lançadas no SIT do Detran, por dia.'},
 {chave:'filaProvaPratica',titulo:'Fila da prova prática',ver:'provas',dica:'Provas práticas a agendar, já agendadas e as que passaram sem resultado.'},
 {chave:'examesVencendo',titulo:'Exames vencendo',ver:'alunos',dica:'Exames dos alunos que vencem nos próximos 30 dias ou venceram há até 30 dias.'}]);

// Onde cada pedido do "Aguardando decisão" se resolve.
const DESTINO_DECISAO=Object.freeze({cadastro:'alunos',liberacao:'liberacoes',pedidoAulas:'mensagens',atestado:'verificacoes',antecipacao:'antecipacao'});
const DIA=86400000;

// 07/12/2026 (indicadores): o item de um aluno (alunoId da API; o "id" é o da prova, do exame, da conversa, do pedido...)
// abre a ficha dele, pelo mesmo abrirFicha do cadastro e da liberação, já na aba do assunto. Sem alunoId (ou sem
// abrirFicha), false: a linha segue o caminho de antes.
const ABA_FICHA=Object.freeze({provaSolicitada:'provas',provaAgendada:'provas',provaSemResultado:'provas',exame:'etapas',pedidoAulas:'creditos',contratoVencendo:'creditos'});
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
 ctx.abrirFicha(i.alunoId,i.tipo==='atestado'?(ctx.servico?.atestadosDoAluno?'atestados':undefined):ABA_FICHA[i.tipo]);return true;
}
// A lista abre a ficha quando algum item traz o aluno; o resto (sem alunoId) vai para o destino de antes, se houver.
const comFicha=(ctx,itens,antes)=>podeAbrirFicha(ctx)&&itens.some(i=>i?.alunoId)?i=>{if(!abrirFichaDoAluno(ctx,i))antes?.(i);}:antes;

export function montarParaResolver(host,ctx={}){
 return C.montarPainelIndicadores(host,{chave:'recepcao',rotulo:'Para resolver',
  carregar:async()=>(await ctx.servico?.indicadoresRecepcao?.())??null,
  desenhar:d=>{const grade=C.gradeListas(LISTAS_RECEPCAO.map(def=>lista(d?.[def.chave],def,ctx)));
   return [minhaConversao(d?.minhaConversao),grade||C.estadoVazio('Sem listas para este acesso.')];}});
}

// 14/12/2026 (indicadores de negócio): os números da própria pessoa em 30 dias (sem colegas, sem a taxa da unidade). null:
// sem a linha. 14/12/2026 (João, "não está simétrico"): 4 cartões na mesma grade de 4 colunas das listas de baixo (4, 2
// e 1 coluna nas mesmas larguras), em vez de 1 cartão sozinho no canto.
function minhaConversao(m){
 if(!m?.conversao)return null;
 const qtd=v=>({valor:v??0,formato:'numero'});
 return C.secao('',C.gradeNumeros([
  C.cartaoNumero(m.conversao,{rotulo:'Minha conversão · 30 dias',chave:'minhaConversao'}),
  C.cartaoNumero(qtd(m.atendidos),{rotulo:'Pedidos atendidos',chave:'pedidosAtendidos',dica:'Pedidos de mais aulas que você atendeu nos últimos 30 dias.',
   extra:m.atendidos?[C.negrito(String(m.convertidos??0)),' viraram compra']:'Nenhum pedido atendido'}),
  C.cartaoNumero(qtd(m.aulasVendidas),{rotulo:'Aulas vendidas',chave:'aulasVendidas',dica:'Aulas compradas depois do seu atendimento, nos últimos 30 dias.'}),
  C.cartaoNumero({valor:m.medianaHorasUteisRetorno??null,formato:'numero'},{rotulo:'Tempo de retorno',chave:'tempoRetorno',unidade:m.medianaHorasUteisRetorno==null?'':' h',
   dica:'Mediana de horas úteis do pedido ao seu atendimento. Quanto menor, melhor.'})],{colunas:4}),{chave:'minhaConversao',rotulo:'Minha conversão'});
}

// O menu da Recepção (no laboratório e nos testes sem menu, vale tudo).
function temSecao(ctx,id){
 if(!id||typeof ctx.abrir!=='function')return false;
 const raiz=ctx.raiz;if(!raiz?.querySelector?.('[data-op-nav]'))return true;
 return !!raiz.querySelector(`[data-op-nav="${id}"]`);
}
const abrirSe=(ctx,id)=>temSecao(ctx,id)?()=>ctx.abrir(id):null;
// 07/12/2026 (indicadores): a conversa do aluno (iniciarConversa, atendido pelo chat de Mensagens); sem alunoId, a seção
// Mensagens. Sem Mensagens no menu, a linha não abre (ninguém atende o evento).
function abrirConversa(ctx){
 const mensagens=abrirSe(ctx,'mensagens');if(!mensagens)return undefined;
 return i=>{if(i?.alunoId&&typeof ctx.iniciarConversa==='function'){ctx.iniciarConversa(i.alunoId,i.titulo);return;}mensagens();};
}

function lista(dados,def,ctx){
 if(dados==null)return null;
 const agora=ctx.agora,itens=dados.itens||[],total=Number(dados.total)||0;
 let ver=def.ver,aoAbrirItem,item,vencido;
 switch(def.chave){
  case 'aulasEmRisco':
   // A aula abre os detalhes; o carro e o instrutor (várias aulas) levam à agenda, onde se troca.
   if(ctx.abrirAula||temSecao(ctx,'agenda'))aoAbrirItem=i=>{if(i.tipo==='aula'&&ctx.abrirAula?.(i.id))return;abrirSe(ctx,'agenda')?.();};break;
  case 'aguardandoDecisao':
   ver=itens.map(i=>DESTINO_DECISAO[i.tipo]).find(id=>temSecao(ctx,id));vencido='Atrasado';
   // 07/12/2026 (indicadores): com alunoId (e "consultar"), o pedido abre a ficha, menos a antecipação (SEM_FICHA); sem
   // ele, o cadastro e a liberação (id = o aluno) abrem a ficha (também só com "consultar") e o resto vai para a tela do
   // pedido.
   if(ctx.abrirFicha||typeof ctx.abrir==='function')aoAbrirItem=i=>{if(abrirFichaDoAluno(ctx,i))return;if((i.tipo==='cadastro'||i.tipo==='liberacao')&&podeAbrirFicha(ctx)&&i.id){ctx.abrirFicha(i.id);return;}abrirSe(ctx,DESTINO_DECISAO[i.tipo])?.();};break;
  case 'alunosParados':
   aoAbrirItem=ctx.abrirFicha?i=>ctx.abrirFicha(i.alunoId||i.id):undefined;
   item=i=>({meta:metaParado(i,agora)});break;
  case 'conversasAguardando':
   // O id é o da conversa (não o do aluno). 07/12/2026 (indicadores): com alunoId, abre a conversa daquele aluno em
   // Mensagens (iniciarConversa); sem ele, Mensagens, como antes. Só a atrasada ganha selo (o tempo já está no detalhe).
   aoAbrirItem=abrirConversa(ctx);
   item=i=>({meta:i.vencido?{texto:'Atrasada',classe:'crit',dica:i.dica}:null});break;
  case 'aulasSit':
   // Uma linha por dia: "ontem" ou "05/12" e a quantidade (o título da lista já diz o que é).
   aoAbrirItem=abrirSe(ctx,'sit')||undefined;
   item=i=>({titulo:C.quando(String(i.em||'').slice(0,10),agora)||i.titulo,detalhe:''});break;
  case 'filaProvaPratica':
   // 07/12/2026 (indicadores): com alunoId (e "consultar"), a ficha na aba Provas; sem eles, a tela de Provas (se estiver no menu).
   aoAbrirItem=comFicha(ctx,itens,abrirSe(ctx,'provas'))||undefined;vencido='Atrasado';
   // A prova marcada mais adiante não é problema: o prazo sem o selo de atenção.
   item=i=>i.tipo==='provaAgendada'&&!i.vencido?{meta:{texto:C.tempoRelativo(i.em,agora),classe:'',dica:i.dica}}:{};break;
  case 'contratosVencendo':
   // A ficha na aba Créditos. O prazo é o vencimento ("em 9 d"); até 15 dias, em vermelho.
   aoAbrirItem=comFicha(ctx,itens,null)||undefined;
   item=i=>({meta:{texto:C.tempoRelativo(i.em,agora),classe:i.vencido?'crit':'warn',dica:i.dica}});break;
  case 'examesVencendo':
   // 07/12/2026 (indicadores): com alunoId (e "consultar"), a ficha na aba dos exames; sem eles, a linha não abre (como antes).
   aoAbrirItem=comFicha(ctx,itens,null)||undefined;break;
 }
 const temVer=total>0&&temSecao(ctx,ver);
 const corpo=def.chave==='alunosParados'?{...dados,itens:itens.map(i=>({...i,dica:i.dica||dicaParado(i)}))}
  :def.chave==='contratosVencendo'?{...dados,itens:itens.map(i=>({...i,id:i.alunoId,tipo:'contratoVencendo'}))}:dados;
 const sub=def.chave==='contratosVencendo'?l=>l.total?C.textoMaisAntigo(l,{agora,futuro:'o 1º vence'}):'Nada vencendo':undefined;
 const bloco=C.blocoLista(corpo,
  {titulo:def.titulo,chave:def.chave,agora,vencido,item,sub,aoAbrirItem:aoAbrirItem||undefined,
   aoVerTodos:temVer?()=>ctx.abrir(ver):undefined});
 const h=bloco?.querySelector?.('.ind-lista-titulo');if(h)h.title=def.dica;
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
