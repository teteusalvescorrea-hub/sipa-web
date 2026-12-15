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
export function cartoesDoNegocio(n){
 const c=n?.conversao,a=n?.abono,at=n?.atendimento,cv=n?.contratosVencendo;
 const cartoes=[
  c&&cartaoNumero(c,{rotulo:'Conversão de mais aulas',chave:'conversao',dica:juntar(c.dica,dicaFaixas(c.porTempoDeRetorno)),
   extra:[negrito(String(c.aulasVendidas??0)),' ',c.aulasVendidas===1?'aula vendida':'aulas vendidas',' · n ',negrito(String(c.n??0))]}),
  a&&cartaoNumero(a,{rotulo:'Aula sem receita',chave:'abono',
   extra:['atestado ',negrito(String(a.atestados??0)),' · outro motivo ',negrito(String(a.outroAdministrativo??0))]}),
  cv&&cartaoNumero({valor:Number(cv.total)||0,formato:'numero',sentido:'menor',dica:DICA_CONTRATOS},{rotulo:'Contratos vencendo com saldo',chave:'contratosVencendo',unidade:''}),
  at&&cartaoNumero(at.alunos,{rotulo:'Alunos esperando a equipe',chave:'alunosEsperando',dica:juntar(at.alunos?.dica,at.idadeMaisAntigo?.dica,at.acimaDe2DiasUteis?.dica),
   extra:at.itens?['mais antigo ',negrito(textoValor(at.idadeMaisAntigo?.valor,'dias')),' · ',negrito(textoValor(at.acimaDe2DiasUteis?.valor,'percentual')),' acima de 2 dias úteis']:'Nada esperando'})];
 return gradeNumeros(cartoes.filter(Boolean),{colunas:4});
}

// ---------------------------------------------------------------- por pessoa
function tabelaConversao(lista){
 const defs=[
  {rotulo:'Atendente',esquerda:true,classe:'ind-nome',ordem:{valor:p=>p.nome,sentido:'texto',rotulo:'Atendente (A–Z)'},celula:p=>({no:el('strong',p.nome||'—')})},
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
function tabelaAbono(lista){
 const defs=[
  {rotulo:'Quem decidiu',esquerda:true,classe:'ind-nome',ordem:{valor:p=>p.nome,sentido:'texto',rotulo:'Quem decidiu (A–Z)'},celula:p=>({no:el('strong',p.nome||'—')})},
  {rotulo:'Cancelamentos',dica:'Cancelamentos fora do prazo abonados sem lastro.',ordem:{valor:p=>p.cancelamentos??0,sentido:'menor',rotulo:'Cancelamentos'},celula:p=>textoValor(p.cancelamentos??0)},
  {rotulo:'Outro motivo',dica:'Desses, os com "outro motivo administrativo".',ordem:{valor:p=>p.outroAdministrativo??0,sentido:'menor',rotulo:'Outro motivo'},celula:p=>textoValor(p.outroAdministrativo??0)},
  {rotulo:'Cortesias',dica:'Aulas de cortesia realizadas.',ordem:{valor:p=>p.cortesias??0,sentido:'menor',rotulo:'Cortesias'},celula:p=>textoValor(p.cortesias??0)},
  {rotulo:'Atestados',dica:'Atestados com o crédito devolvido (à parte: não entram na taxa).',ordem:{valor:p=>p.atestados??0,sentido:'menor',rotulo:'Atestados'},celula:p=>textoValor(p.atestados??0)}];
 return blocoOrdenavel({rotulo:'Aula sem receita por quem decidiu',chave:'abonoPorPessoa',defs,itens:(lista||[]).map((p,i)=>({...p,id:p.usuarioId??'outros-'+i})),padrao:0,
  contagem:(m,t)=>plural(t.length,'pessoa','pessoas'),vazio:'Nenhuma aula sem receita no período.'});
}

// A lista de ação dos contratos vencendo (a mesma da Recepção). Cada aluno abre a ficha na aba Créditos.
export function listaContratos(lista,{ctx={},agora}={}){
 if(lista==null)return null;
 const ficha=typeof ctx.abrirFicha==='function'&&(!Array.isArray(ctx.op?.permissoes)||ctx.op.permissoes.includes('consultar'));
 const b=blocoLista({...lista,itens:(lista.itens||[]).map(i=>({...i,id:i.alunoId,tipo:'contratoVencendo'}))},{titulo:'Contratos vencendo com saldo',chave:'contratosVencendo',agora,
  sub:l=>l.total?textoMaisAntigo(l,{agora,futuro:'o 1º vence'}):'Nada vencendo',vazio:'Nada vencendo',
  item:i=>({meta:{texto:tempoRelativo(i.em,agora),classe:i.vencido?'crit':'warn',dica:i.dica}}),
  aoAbrirItem:ficha?i=>ctx.abrirFicha(i.alunoId,'creditos'):undefined,
  aoVerTodos:Number(lista.total)>0&&typeof ctx.abrir==='function'?()=>ctx.abrir('alunos'):undefined});
 const h=b?.querySelector?.('.ind-lista-titulo');if(h)h.title=DICA_CONTRATOS;
 return b;
}

// O bloco inteiro da unidade (Gerência e o Master numa unidade). n: a resposta ou {erro}.
export function negocioDaUnidade(n,{ctx={},aoTentar}={}){
 if(n==null)return null;
 if(n.erro)return secao('Negócio',estadoErro(n.erro,aoTentar),{chave:'negocio'});
 const lado=el('div',undefined,'ind-duas');
 lado.append(secao('Conversão por atendente',tabelaConversao(n.conversaoPorPessoa),{chave:'conversaoPorPessoa'}),
  secao('Aula sem receita por quem decidiu',tabelaAbono(n.abonoPorPessoa),{chave:'abonoPorPessoa'}));
 const contratos=listaContratos(n.contratosVencendo,{ctx,agora:ctx.agora});
 if(contratos){const s=secao('',contratos,{chave:'contratos',rotulo:'Contratos vencendo com saldo'});lado.append(s);}
 return secao('Negócio',[cartoesDoNegocio(n),lado],{chave:'negocio'});
}

// ---------------------------------------------------------------- placar das unidades (Master)
export function placarDoNegocio(placar,{aoAbrirUnidade}={}){
 if(!placar)return null;
 return secao('Negócio por unidade',placarOrdenado(placar,{chave:'placarNegocio',rotulo:'Negócio por unidade',aoAbrirUnidade}),{chave:'placarNegocio'});
}
