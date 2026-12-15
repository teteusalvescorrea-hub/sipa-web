// 06/12/2026 (indicadores): laboratório das telas de indicadores (ver indicadores-previa.html). Monta a tela de cada perfil
// com os serviços locais de dev/indicadoresLocal.js e um ctx que só avisa no console o que abriria.
import {indicadoresLocal,indicadoresInstrutorLocal} from './indicadoresLocal.js';
import {permissoesDoPerfil} from '../shared/js/permissoesAdministrativas.js';

const perfil=new URLSearchParams(location.search).get('perfil')||'gerencia';
const host=document.getElementById('lab-tela'),titulo=document.getElementById('lab-titulo');
document.querySelector('.lab-topo').append(globalThis.SipaTema.montarBotao({texto:true}));
document.querySelector(`.lab-topo a[href="?perfil=${perfil}"]`)?.setAttribute('aria-current','page');
const conta=(p,nivel)=>({id:'lab-'+p,nome:'Laboratório',perfil:p,nivel,unidade:'Cobilândia',unidades:['Cobilândia','Santa Rita'],permissoes:permissoesDoPerfil(p)});
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): cada ida também aparece na linha #lab-ida ("para onde iria",
// com os parâmetros) e devolve true, como a ida real que achou o destino.
const textoIda=(nome,a)=>nome+'('+a.map(x=>typeof x==='function'?'ƒ':JSON.stringify(x)).join(', ')+')';
const avisar=nome=>(...a)=>{console.info('[laboratório]',nome,...a);const l=document.getElementById('lab-ida');if(l){l.hidden=false;l.textContent='Iria para: '+textoIda(nome,a);}return true;};
const ctxEquipe=op=>({servico:indicadoresLocal(op),raiz:document.body,op,master:op.nivel===3,abrir:avisar('abrir'),abrirVerificacoes:avisar('abrirVerificacoes'),abrirSubstituicoes:avisar('abrirSubstituicoes'),
 abrirAgendas:avisar('abrirAgendas'),abrirRelatorio:avisar('abrirRelatorio'),abrirOcupacaoPorHora:avisar('abrirOcupacaoPorHora'),abrirAula:avisar('abrirAula'),abrirFicha:avisar('abrirFicha'),abrirFichaInstrutor:avisar('abrirFichaInstrutor'),
 identidade:op,iniciarConversa:avisar('iniciarConversa'),
 // 15/12/2026: as idas novas (contrato em nivel-1-operador/js/components/idasUnidade.js).
 abrirAlunos:avisar('abrirAlunos'),realocar:avisar('realocar'),agenda:{abrirDia:avisar('agenda.abrirDia'),abrirInstrutor:avisar('agenda.abrirInstrutor')},
 abrirAtestado:avisar('abrirAtestado'),abrirVeiculo:avisar('abrirVeiculo'),temSecao:()=>true,
 // 15/12/2026 (Gerência e Master): as idas filtradas de shared/components/idasAdministracao.js.
 abrirVeiculos:avisar('abrirVeiculos'),abrirInstrutores:avisar('abrirInstrutores'),abrirManutencoes:avisar('abrirManutencoes'),abrirProvas:avisar('abrirProvas'),
 abrirMensagens:avisar('abrirMensagens'),abrirLiberacoes:avisar('abrirLiberacoes'),abrirAntecipacao:avisar('abrirAntecipacao'),
 // 15/12/2026 (exportar, Gerência e Master): o botão de baixar usa o stub (servico.exportarIndicador), baixa o .xlsx e
 // escreve aqui o arquivo, as linhas e o pedido (grupo/chave e o filtro).
 aposBaixar:(r,{grupo,chave,filtro})=>{const l=document.getElementById('lab-ida');if(l){l.hidden=false;l.textContent='Baixou: '+r.nome+' ('+r.linhas+' linhas) · '+grupo+'/'+chave+'('+JSON.stringify(filtro)+')';}}});

// Vitrine: todas as peças comuns com os dados fictícios (para conferir o visual sem as telas). 15/12/2026: com os
// clicáveis (2 cartões, títulos e números das listas, barras e células do placar), para conferir hover e foco.
// 15/12/2026 (pedido do João: baixar os dados de cada indicador): o botão de baixar em cartão, lista, seção (tabela),
// tabela, gráfico e placar, com o stub dev/indicadoresExportarLocal.js (baixa o .xlsx de verdade e escreve em #lab-ida).
const mostrarIda=t=>{const l=document.getElementById('lab-ida');if(l){l.hidden=false;l.textContent=t;}};
async function vitrine(){
 const C=await import('../shared/components/indicadores/index.js'),{indicadoresUnidadeLocal,indicadoresRedeLocal}=await import('./indicadoresLocal.js');
 const {placarOrdenado}=await import('../shared/components/indicadores/placar.js'),servicoLab=indicadoresLocal(conta('master',3));
 let filtroLab={dias:30};
 const baixar=(grupo,chave)=>async()=>{const r=await C.baixarIndicador(servicoLab,grupo,chave,filtroLab);mostrarIda('Baixou: '+r.nome+' ('+r.linhas+' linhas)');};
 await C.montarPainelIndicadores(host,{chave:'vitrine',rotulo:'Vitrine',periodo:true,unidades:d=>d.u.unidades,carregar:async f=>{filtroLab={dias:f.dias,unidadeId:f.unidadeId};return {u:indicadoresUnidadeLocal(f),r:indicadoresRedeLocal(f)};},desenhar:({u,r})=>{const n=u.numeros,res=u.paraResolver;
  return [C.secao('Resultado',C.gradeNumeros([
    C.cartaoNumero(n.aulasRealizadas,{rotulo:'Aulas realizadas',aoClicar:avisar('cartão Aulas realizadas'),aoBaixar:baixar('unidade','aulasRealizadas'),extra:['Perda do aluno ',C.negrito(C.textoNumero(n.aulasRealizadas.perdaAluno,'percentual')),' · da autoescola ',C.negrito(C.textoNumero(n.aulasRealizadas.perdaAutoescola,'percentual'))]}),
    C.cartaoNumero(n.ocupacao,{rotulo:'Ocupação',aoClicar:avisar('cartão Ocupação'),aoBaixar:baixar('unidade','ocupacao')}),
    C.cartaoNumero({valor:n.capacidade14Dias.percentualVendido,formato:'percentual',meta:n.capacidade14Dias.limite,status:n.capacidade14Dias.status,dica:n.capacidade14Dias.dica},{rotulo:'Capacidade 14 dias',unidade:'% vendida',prefixoMeta:'limite',aoBaixar:baixar('unidade','capacidade14Dias')}),
    C.cartaoNumero(n.frotaDisponivel.periodo,{rotulo:'Frota disponível',valorTexto:String(n.frotaDisponivel.disponiveis),unidade:'de '+n.frotaDisponivel.total+' carros',dica:n.frotaDisponivel.dica}),
    C.cartaoNumero(n.aprovacaoPrimeiraPratica,{rotulo:'Aprovação na 1ª prática'}),
    C.cartaoNumero(n.satisfacao,{rotulo:'Satisfação dos alunos'})])),
   C.secao('Instrutores',C.tabela({rotulo:'Instrutores',colunas:[{rotulo:'Instrutor',esquerda:true},{rotulo:'Utilização'},{rotulo:'Aprovação 1ª'},{rotulo:'Satisfação'},{rotulo:'Documento',esquerda:true}],
    linhas:u.instrutores.itens.map(i=>({celulas:[i.nome,C.textoNumero(i.utilizacao,'percentual'),i.aprovacaoPrimeira==null?null:C.textoNumero(i.aprovacaoPrimeira,'percentual'),i.satisfacao==null?null:C.formatarValor(i.satisfacao,'nota'),i.documento?{no:C.el('span',i.documento,'ind-tag'+(i.critico?' ind-crit':' ind-warn'))}:'']}))}),{acao:{texto:'Ver todos',aoClicar:avisar('verTodosInstrutores')},aoBaixar:baixar('unidade','instrutores'),rotuloBaixar:'Instrutores que pedem atenção'}),
   C.secao('Para resolver',C.gradeListas([
    C.blocoLista(res.aulasEmRisco,{titulo:'Aulas em risco · 7 dias',aoBaixar:baixar('unidade','aulasEmRisco'),aoVerTodos:avisar('ver'),aoAbrirItem:avisar('item')}),
    C.blocoLista(res.aguardandoDecisao,{titulo:'Aguardando sua decisão',aoBaixar:baixar('unidade','aguardandoDecisao'),aoVerTodos:avisar('ver'),aoAbrirItem:avisar('item')}),
    C.blocoLista(res.frota,{titulo:'Pendências da frota',vencido:'Atrasada',aoVerTodos:avisar('ver')}),
    C.blocoLista(res.documentosInstrutor,{titulo:'Documentos de instrutor',aoVerTodos:avisar('ver')})])),
   C.secao('',C.graficoBarras({titulo:'Ocupação por hora do dia',aoBaixar:baixar('unidade','ocupacaoPorHora'),aoAbrirPonto:avisar('barra'),pontos:u.ocupacaoPorHora.map(h=>({rotulo:h.hora+'h',valor:h.taxa,dica:h.hora+'h–'+(h.hora+1)+'h · '+C.textoNumero(h.taxa,'percentual')})),referencia:{valor:80,texto:'meta 80%'},descricao:'Ocupação por hora do dia.'}),{rotulo:'Ocupação por hora do dia'}),
   C.secao('Placar',[C.tabela({rotulo:'Placar das unidades',aoBaixar:baixar('rede','placar'),colunas:[{rotulo:'Unidade',esquerda:true},...r.placar.colunas.map(c=>({rotulo:c.rotulo,dica:c.dica}))],
    linhas:[...r.placar.linhas,{...r.placar.rede,classe:'ind-rede'}].map(l=>({classe:l.classe,celulas:[l.unidade,...r.placar.colunas.map(c=>({texto:l.celulas[c.chave].valor==null?null:C.textoNumero(l.celulas[c.chave].valor,c.formato),destaque:l.celulas[c.chave].destaque,aoClicar:l.classe?undefined:avisar('célula '+l.unidade+' · '+c.rotulo),rotulo:'Abrir '+c.rotulo+' de '+l.unidade}))]}))}),C.legendaDestaque()]),
   C.secao('Placar ordenado',placarOrdenado(r.placar,{chave:'placarVitrine',rotulo:'Operação por unidade',posicao:true,aoBaixar:baixar('rede','placar'),aoAbrirUnidade:avisar('abrirUnidade')}))];}});
}

if(perfil==='componentes'){titulo.textContent='Vitrine das peças comuns';await vitrine();}
else if(perfil==='master'){titulo.textContent='Indicadores · Master';await (await import('../nivel-3-master/js/indicadoresMaster.js')).montarIndicadoresMaster(host,ctxEquipe(conta('master',3)));}
else if(perfil==='recepcao'){titulo.textContent='Para resolver · Recepção';await (await import('../nivel-1-operador/js/components/paraResolver.js')).montarParaResolver(host,ctxEquipe(conta('operador',1)));}
else if(perfil==='instrutor'){titulo.textContent='Início · Instrutor';const estado={aulas:[]};
 await (await import('../instrutor/js/indicadoresInstrutor.js')).montarIndicadoresInstrutor(host,{servico:{indicadores:async()=>indicadoresInstrutorLocal(),
  // 15/12/2026 (exportar): o stub de GET indicadores/instrutor/me/exportar.
  exportarIndicadorInstrutor:async c=>(await import('./indicadoresExportarLocal.js')).exportarIndicadorLocal('instrutor',c,{})},estado:()=>estado,linha:null,abrirAgendaNoDia:avisar('abrirAgendaNoDia'),abrirHistorico:avisar('abrirHistorico'),avisar:(...a)=>{console.info('[laboratório] avisar',...a);}});}
else{titulo.textContent='Indicadores · Gerência';await (await import('../nivel-2-gerencia/js/indicadoresGerencia.js')).montarIndicadoresGerencia(host,ctxEquipe(conta('gerencia',2)));}
