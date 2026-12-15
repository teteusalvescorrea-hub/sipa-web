// 14/12/2026 (indicadores de negócio): a receita (em aulas: não existe o valor da venda) e o atendimento que trava o
// aluno, com os dados prontos de GET api/indicadores/negocio:
//  - negocioDaUnidade (Gerência e o Master numa unidade): 4 cartões (conversão do pedido de mais aulas, aula sem receita,
//    contratos vencendo com saldo, alunos esperando a equipe), a conversão por atendente (por nome, sem posição), a aula
//    sem receita por quem decidiu e a lista de contratos vencendo (lista de ação, sem R$);
//  - placarDoNegocio (Master): uma linha por unidade com destaque melhor/pior que a rede e "Abrir a unidade".
// Enxuto: rótulo, número, comparação e status; a explicação vai no title. Abaixo da amostra, "—" com a dica.
// Fora de index.js de propósito: puxa o menu de ações da equipe (o Instrutor não carrega).
import {el,secao,cartaoNumero,gradeNumeros,negrito,blocoLista,estadoErro} from './componentes.js';
import {textoNumero,plural,tempoRelativo,textoMaisAntigo} from './formato.js';
import {blocoOrdenavel,placarOrdenado,celulaNumero,linhaAmostra,textoValor} from './placar.js';
import {tem,filtroConsulta,rolarAte} from './destinos.js';

const juntar=(...p)=>p.filter(Boolean).join(' ');
const FAIXAS=Object.freeze({ate2h:'até 2 h',de2a24h:'2 a 24 h',mais24h:'mais de 24 h',semAtendimento:'sem atendimento'});
const pct=v=>textoNumero(v,'percentual');

export const DICA_CONTRATOS='Alunos com contrato vencendo em até 60 dias e saldo maior do que o ritmo dos últimos 30 dias consegue usar. Sem comparação: não há histórico do saldo.';
// As faixas de tempo de retorno (horas úteis do pedido ao atendimento), só no title.
export function dicaFaixas(faixas){
 const lista=(faixas||[]).filter(f=>f.pedidos>0);if(!lista.length)return '';
 return 'Por tempo de retorno: '+lista.map(f=>(FAIXAS[f.faixa]||f.faixa)+' '+(f.taxa==null?'—':pct(f.taxa))+' ('+f.convertidos+' de '+f.pedidos+')').join('; ')+'.';
}

// ---------------------------------------------------------------- cartões
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): ir = {conversao, abono, contratos, esperando} → a função de
// cada cartão (sem ela, o cartão não clica). Montado em negocioDaUnidade.
// 15/12/2026 (exportar os dados): baixar(chave) → aoBaixar (painel.js: baixadorDoPainel, grupo negocio) = o botão de baixar
// de cada cartão (conversao, abono, contratosVencendo, alunosEsperando). Sem ele, sem botão.
export function cartoesDoNegocio(n,ir={},baixar){
 const c=n?.conversao,a=n?.abono,at=n?.atendimento,cv=n?.contratosVencendo;
 const abre=(fn,rotulo,chave)=>({...(typeof fn==='function'?{aoClicar:fn,rotuloAcao:rotulo}:{}),aoBaixar:baixar?.(chave)});
 const cartoes=[
  c&&cartaoNumero(c,{rotulo:'Conversão de mais aulas',chave:'conversao',dica:juntar(c.dica,dicaFaixas(c.porTempoDeRetorno)),
   extra:[negrito(String(c.aulasVendidas??0)),' ',c.aulasVendidas===1?'aula vendida':'aulas vendidas',' · n ',negrito(String(c.n??0))],...abre(ir.conversao,'Conversão de mais aulas: ver por atendente','conversao')}),
  a&&cartaoNumero(a,{rotulo:'Aula sem receita',chave:'abono',
   extra:['atestado ',negrito(String(a.atestados??0)),' · outro motivo ',negrito(String(a.outroAdministrativo??0))],...abre(ir.abono,'Aula sem receita: abrir o relatório de devoluções e decisões','abono')}),
  cv&&cartaoNumero({valor:Number(cv.total)||0,formato:'numero',sentido:'menor',dica:DICA_CONTRATOS},{rotulo:'Contratos vencendo com saldo',chave:'contratosVencendo',unidade:'',...abre(ir.contratos,'Contratos vencendo com saldo: abrir os alunos','contratosVencendo')}),
  at&&cartaoNumero(at.alunos,{rotulo:'Alunos esperando a equipe',chave:'alunosEsperando',dica:juntar(at.alunos?.dica,at.idadeMaisAntigo?.dica,at.acimaDe2DiasUteis?.dica),
   extra:at.itens?['mais antigo ',negrito(textoValor(at.idadeMaisAntigo?.valor,'dias')),' · ',negrito(textoValor(at.acimaDe2DiasUteis?.valor,'percentual')),' acima de 2 dias úteis']:'Nada esperando',
   ...abre(ir.esperando,'Alunos esperando a equipe: abrir os pedidos de liberação','alunosEsperando')})];
 return gradeNumeros(cartoes.filter(Boolean),{colunas:4});
}

// ---------------------------------------------------------------- por pessoa
// 15/12/2026 (pedido do João): o nome abre onde está o que a pessoa fez: o atendente, os pedidos de aulas em Mensagens
// (não há a lista dos pedidos atendidos por ele); quem decidiu, o relatório de devoluções e decisões no período (sem
// filtro por responsável). Sem a ida, o nome fica em negrito, sem clique. 15/12/2026 (revisão): no Master (detalhe da
// unidade) o atendente também clica e abre os Pedidos de aulas de todas as unidades: o chat não filtra por unidade.
const nomePessoa=(p,abrir,rotulo)=>typeof abrir==='function'
 ?Object.assign(el('button',p.nome||'—','ind-link ind-sem-seta'),{type:'button',onclick:e=>{e?.preventDefault?.();abrir(p);}},{title:rotulo})
 :el('strong',p.nome||'—');
function tabelaConversao(lista,{aoAbrirPessoa}={}){
 const defs=[
  {rotulo:'Atendente',esquerda:true,classe:'ind-nome',ordem:{valor:p=>p.nome,sentido:'texto',rotulo:'Atendente (A–Z)'},celula:p=>({no:nomePessoa(p,aoAbrirPessoa,'Abrir os pedidos de aulas')})},
  {rotulo:'Conversão',dica:'Pedidos atendidos que viraram compra depois do atendimento, em até 14 dias (mínimo 10).',
   ordem:{valor:p=>p.conversao?.valor??null,sentido:'maior',rotulo:'Conversão'},celula:p=>celulaNumero(p.conversao,{sub:linhaAmostra(p.conversao,'percentual',{bruta:false})})},
  {rotulo:'Aulas vendidas',dica:'Aulas das compras convertidas.',ordem:{valor:p=>p.aulasVendidas??0,sentido:'maior',rotulo:'Aulas vendidas'},celula:p=>textoValor(p.aulasVendidas??0)},
  {rotulo:'Retorno',dica:'Mediana de horas úteis do pedido ao atendimento.',ordem:{valor:p=>p.medianaHorasUteisRetorno??null,sentido:'menor',rotulo:'Retorno'},
   celula:p=>p.medianaHorasUteisRetorno==null?'—':textoNumero(p.medianaHorasUteisRetorno,'numero')+' h'},
  {rotulo:'Depois da venda',dica:'Pedidos marcados como atendidos depois da compra (não contam para a pessoa).',
   ordem:{valor:p=>p.marcadosDepoisDaVenda??null,sentido:'menor',rotulo:'Marcados depois da venda'},celula:p=>textoValor(p.marcadosDepoisDaVenda,'percentual')}];
 return blocoOrdenavel({rotulo:'Conversão por atendente',chave:'conversaoPorPessoa',defs,itens:lista||[],padrao:0,
  contagem:(m,t)=>plural(t.length,'atendente','atendentes'),vazio:'Nenhum pedido atendido no período.'});
}
function tabelaAbono(lista,{aoAbrirPessoa}={}){
 const defs=[
  {rotulo:'Quem decidiu',esquerda:true,classe:'ind-nome',ordem:{valor:p=>p.nome,sentido:'texto',rotulo:'Quem decidiu (A–Z)'},celula:p=>({no:nomePessoa(p,aoAbrirPessoa,'Abrir o relatório de devoluções e decisões')})},
  {rotulo:'Cancelamentos',dica:'Cancelamentos fora do prazo abonados sem lastro.',ordem:{valor:p=>p.cancelamentos??0,sentido:'menor',rotulo:'Cancelamentos'},celula:p=>textoValor(p.cancelamentos??0)},
  {rotulo:'Outro motivo',dica:'Desses, os com "outro motivo administrativo".',ordem:{valor:p=>p.outroAdministrativo??0,sentido:'menor',rotulo:'Outro motivo'},celula:p=>textoValor(p.outroAdministrativo??0)},
  {rotulo:'Cortesias',dica:'Aulas de cortesia realizadas.',ordem:{valor:p=>p.cortesias??0,sentido:'menor',rotulo:'Cortesias'},celula:p=>textoValor(p.cortesias??0)},
  {rotulo:'Atestados',dica:'Atestados com o crédito devolvido (à parte: não entram na taxa).',ordem:{valor:p=>p.atestados??0,sentido:'menor',rotulo:'Atestados'},celula:p=>textoValor(p.atestados??0)}];
 return blocoOrdenavel({rotulo:'Aula sem receita por quem decidiu',chave:'abonoPorPessoa',defs,itens:(lista||[]).map((p,i)=>({...p,id:p.usuarioId??'outros-'+i})),padrao:0,
  contagem:(m,t)=>plural(t.length,'pessoa','pessoas'),vazio:'Nenhuma aula sem receita no período.'});
}

// A lista de ação dos contratos vencendo (a mesma da Recepção). 15/12/2026 (pedido do João): cada aluno abre a ficha no
// bloco Contrato (a validade e a situação do contrato; o saldo está na aba Aulas) e o "Ver todos" (o título e o número
// também), Alunos já filtrada em "contrato vencendo em 60 dias com saldo" na unidade do painel (recorte).
// 15/12/2026 (exportar os dados): aoBaixar() = o botão de baixar da lista (chave contratosVencendo, a mesma do cartão).
export function listaContratos(lista,{ctx={},agora,recorte={},aoBaixar}={}){
 if(lista==null)return null;
 const ficha=typeof ctx.abrirFicha==='function'&&(!Array.isArray(ctx.op?.permissoes)||ctx.op.permissoes.includes('consultar'));
 const b=blocoLista({...lista,itens:(lista.itens||[]).map(i=>({...i,id:i.alunoId,tipo:'contratoVencendo'}))},{titulo:'Contratos vencendo com saldo',chave:'contratosVencendo',agora,
  sub:l=>l.total?textoMaisAntigo(l,{agora,futuro:'o 1º vence'}):'Nada vencendo',vazio:'Nada vencendo',
  item:i=>({meta:{texto:tempoRelativo(i.em,agora),classe:i.vencido?'crit':'warn',dica:i.dica}}),
  aoAbrirItem:ficha?i=>ctx.abrirFicha(i.alunoId,'cadastro',{bloco:'contrato'}):undefined,
  aoVerTodos:Number(lista.total)>0?verContratos(ctx,recorte):undefined,aoBaixar});
 const h=b?.querySelector?.('.ind-lista-titulo');if(h)h.title=DICA_CONTRATOS;
 return b;
}
// Alunos já filtrada (abrirAlunos); sem ela, a lista de Alunos (abrir).
export const FILTRO_CONTRATOS=Object.freeze({contrato:'Vencendo em 60 dias',aulas:'Com saldo para agendar',rotulo:'Contratos vencendo com saldo'});
function verContratos(ctx,recorte){
 if(typeof ctx.abrirAlunos==='function')return ()=>ctx.abrirAlunos({...FILTRO_CONTRATOS,unidadeId:recorte.unidadeId});
 return typeof ctx.abrir==='function'?()=>ctx.abrir('alunos'):undefined;
}

// O bloco inteiro da unidade (Gerência e o Master numa unidade). n: a resposta ou {erro}. recorte: a unidade, a
// categoria e o período do painel (destinos.js), que as idas levam. 15/12/2026 (exportar os dados): baixar(chave) →
// aoBaixar (painel.js: baixadorDoPainel, grupo negocio): o botão em cada cartão, nas 2 tabelas (conversaoPorPessoa e
// abonoPorPessoa, no cabeçalho) e na lista de contratos (contratosVencendo).
export function negocioDaUnidade(n,{ctx={},aoTentar,recorte={},baixar}={}){
 if(n==null)return null;
 if(n.erro)return secao('Negócio',estadoErro(n.erro,aoTentar),{chave:'negocio'});
 const lado=el('div',undefined,'ind-duas'),relatorioDecisoes=tem(ctx,'abrirRelatorio')?()=>ctx.abrirRelatorio(filtroConsulta(recorte,{tipo:'creditos'})):null;
 const conversao=secao('Conversão por atendente',tabelaConversao(n.conversaoPorPessoa,{aoAbrirPessoa:tem(ctx,'abrirMensagens')?()=>ctx.abrirMensagens({filtro:'Pedidos de aulas'}):null}),{chave:'conversaoPorPessoa',aoBaixar:baixar?.('conversaoPorPessoa')});
 const abono=secao('Aula sem receita por quem decidiu',tabelaAbono(n.abonoPorPessoa,{aoAbrirPessoa:relatorioDecisoes}),{chave:'abonoPorPessoa',aoBaixar:baixar?.('abonoPorPessoa')});
 lado.append(conversao,abono);
 const contratos=listaContratos(n.contratosVencendo,{ctx,agora:ctx.agora,recorte,aoBaixar:baixar?.('contratosVencendo')});
 let caixaContratos=null;if(contratos){caixaContratos=secao('',contratos,{chave:'contratos',rotulo:'Contratos vencendo com saldo'});lado.append(caixaContratos);}
 const ir={conversao:()=>rolarAte(conversao),abono:relatorioDecisoes||(()=>rolarAte(abono)),
  contratos:verContratos(ctx,recorte)||(caixaContratos?()=>rolarAte(caixaContratos):null),
  esperando:tem(ctx,'abrirLiberacoes')?()=>ctx.abrirLiberacoes({visao:'pedidos'}):null};
 return secao('Negócio',[cartoesDoNegocio(n,ir,baixar),lado],{chave:'negocio'});
}

// ---------------------------------------------------------------- placar das unidades (Master)
// 15/12/2026 (pedido do João): aoAbrirCelula(unidadeId, coluna) e acoes(linha), como no placarOrdenado. aoBaixar() (exportar
// os dados) = o botão de baixar no cabeçalho (chave placarNegocio, um botão só).
export function placarDoNegocio(placar,{aoAbrirUnidade,aoAbrirCelula,acoes,aoBaixar}={}){
 if(!placar)return null;
 return secao('Negócio por unidade',placarOrdenado(placar,{chave:'placarNegocio',rotulo:'Negócio por unidade',aoAbrirUnidade,aoAbrirCelula,acoes}),{chave:'placarNegocio',aoBaixar});
}
