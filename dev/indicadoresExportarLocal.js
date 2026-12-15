// 15/12/2026 (pedido do João: baixar os dados de cada indicador): o stub do laboratório para GET
// indicadores/<grupo>/exportar e indicadores/instrutor/me/exportar. Monta um IndicadorExportacaoReadDto com as colunas do
// contrato (scratchpad/exportar/contrato.json, as mesmas da API) e linhas fictícias a partir dos dados de
// dev/indicadoresLocal.js (nomes, placas, unidades, itens das listas, carros, ocupação por hora, placar). Os números são
// só de vitrine: quem prova que as linhas batem com o número é o teste da API. Mesmo corte: chave desconhecida e unidade
// fora do escopo dão erro (400 e 403 na API). Não vai na entrega (dev/).
import {hojeBrasil,somarDias} from '../shared/js/calendario.js';
import {indicadoresUnidadeLocal,indicadoresCarrosLocal,indicadoresRedeLocal,indicadoresRecepcaoLocal,UNIDADES_LOCAIS} from './indicadoresLocal.js';
import {UNIDADES_REDE} from './indicadoresNegocioLocal.js';

// grupo → chave → [título, 'Coluna:tipo|...'] (do contrato).
const COLUNAS=Object.freeze({
 unidade:{
  aulasRealizadas:['Aulas realizadas','Período:texto|Aula:texto|Data e hora:dataHora|Unidade:texto|Categoria:texto|Aluno:texto|Instrutor:texto|Veículo:texto|Situação da aula:texto|Motivo do cancelamento:texto|Cancelada no prazo:texto|Classificação:texto|Entra na base:numero'],
  ocupacao:['Ocupação','Período:texto|Unidade:texto|Categoria:texto|Data:data|Hora:numero|Aulas:numero|Frota total:numero|Frota pronta:numero|Capacidade com instrutor:numero'],
  capacidade14Dias:['Capacidade 14 dias','Tipo:texto|Categoria:texto|Data:data|Hora:numero|Aulas marcadas:numero|Capacidade com instrutor:numero|Aluno:texto|Aulas compradas sem data:numero'],
  frotaDisponivel:['Frota disponível','Período:texto|Placa:texto|Modelo:texto|Categoria:texto|Dia:data|Horários na grade:numero|Horários prontos:numero|Horários parados:numero|Pronto agora:texto|Situação agora:texto'],
  aulasEmRisco:['Aulas em risco · 7 dias','Aula:texto|Início:dataHora|Aluno:texto|Instrutor:texto|Veículo:texto|Categoria:texto|Situação da aula:texto|Recurso:texto|Causa:texto|Nas próximas 24 h:texto'],
  aguardandoDecisao:['Aguardando sua decisão','Tipo:texto|Aluno:texto|Desde:dataHora|Aula em:dataHora|Detalhe:texto|Vencido:texto'],
  frota:['Pendências da frota','Tipo:texto|Placa:texto|Desde ou vence em:data|Detalhe:texto|Previsão de entrega:data|Km atual:numero|Preventiva no km:numero|Vencido:texto'],
  documentosInstrutor:['Documentos de instrutor','Instrutor:texto|Documento:texto|Validade:data|Vencido:texto'],
  instrutores:['Instrutores que pedem atenção','Tipo:texto|Instrutor:texto|Dia:data|Horários disponíveis ou em aula:numero|Horários com aula:numero|Nota da aula:numero|Documento:texto|CNH válida até:data|Credenciamento válido até:data'],
  ocupacaoPorHora:['Ocupação por hora do dia','Unidade:texto|Categoria:texto|Data:data|Hora:numero|Aulas:numero|Frota pronta:numero|Capacidade com instrutor:numero']
 },
 rede:{
  aulasRealizadas:['Aulas realizadas (rede)','Período:texto|Aula:texto|Data e hora:dataHora|Unidade:texto|Categoria:texto|Aluno:texto|Instrutor:texto|Veículo:texto|Situação da aula:texto|Motivo do cancelamento:texto|Cancelada no prazo:texto|Classificação:texto|Entra na base:numero'],
  ocupacao:['Ocupação (rede)','Período:texto|Unidade:texto|Categoria:texto|Data:data|Aulas:numero|Frota total:numero|Frota pronta:numero|Capacidade com instrutor:numero'],
  novosAlunos:['Novos alunos','Período:texto|Aluno:texto|Unidade base:texto|Cadastrado em:dataHora|Situação:texto'],
  tempoAteHabilitar:['Tempo até habilitar','Período:texto|Aluno:texto|Unidade base:texto|Categoria:texto|Início do contrato:data|Aprovado em:data|Dias:numero'],
  placar:['Operação por unidade (placar)','Indicador:texto|Unidade:texto|Data:data|Referência:texto|Categoria:texto|Detalhe:texto|Numerador:numero|Denominador:numero'],
  preventivaEmDia:['Preventiva em dia','Unidade:texto|Placa:texto|Modelo:texto|Próxima preventiva:data|Preventiva no km:numero|Km atual:numero|Em dia:numero']
 },
 carros:{
  carros:['Carros','Período:texto|Placa:texto|Modelo:texto|Categoria:texto|Unidade:texto|Dia:data|Horários na grade:numero|Horários prontos:numero|Horários parados:numero|Aulas na grade:numero|Aulas realizadas:numero|Canceladas (sem antecipação):numero|Faltas:numero|Checklists com problema:numero|Situação agora:texto|Alerta:texto']
 },
 aprovacao:{
  aprovacaoPratica:['Aprovação 1ª prática','Período:texto|Aluno:texto|Unidade base:texto|Categoria:texto|Data da prova:data|Tentativa:numero|Resultado:texto|Aprovado:numero|Aulas realizadas antes:numero|Instrutor principal:texto'],
  aprovacaoTeorica:['Aprovação 1ª teórica','Período:texto|Aluno:texto|Unidade base:texto|Data da prova:data|Tentativa:numero|Resultado:texto|Aprovado:numero'],
  aulasAtePratica:['Aulas até a 1ª prática','Período:texto|Aluno:texto|Unidade base:texto|Categoria:texto|Data da prova:data|Tentativa:numero|Resultado:texto|Aprovado:numero|Aulas realizadas antes:numero|Instrutor principal:texto'],
  custoReprovacao:['Custo da reprovação','Período:texto|Aluno:texto|Unidade base:texto|Categoria:texto|Data da reprovação:data|Tentativa:numero|Próxima prova em:data|Em aberto:texto|Aulas depois:numero|Instrutor principal:texto'],
  satisfacaoLiquida:['Satisfação líquida','Período:texto|Aluno:texto|Unidade:texto|Avaliações:numero|Média da nota do instrutor:numero|Classe:texto'],
  rankingInstrutores:['Instrutores por aprovação','Período:texto|Tipo:texto|Instrutor:texto|Unidade do instrutor:texto|Aluno:texto|Unidade base:texto|Categoria:texto|Data:data|Resultado:texto|Aprovado:numero|Aulas até a prova:numero|Peso:numero|Aulas depois:numero|Média da nota do instrutor:numero|Média da unidade (ajuste):percentual'],
  placarResultado:['Aprovação por unidade (placar)','Indicador:texto|Unidade:texto|Aluno:texto|Categoria:texto|Data:data|Resultado:texto|Aprovado:numero|Aulas antes:numero|Aulas depois:numero|Avaliações:numero|Média da nota do instrutor:numero|Classe:texto']
 },
 negocio:{
  conversao:['Conversão de mais aulas','Período:texto|Pedido:texto|Aluno:texto|Unidade:texto|Pedido em:dataHora|Atendido em:dataHora|Atendido por:texto|Horas úteis até o atendimento:numero|Faixa de retorno:texto|Desfecho:texto|Compra em:dataHora|Aulas compradas:numero|Compra antes do atendimento:texto'],
  conversaoPorPessoa:['Conversão por atendente','Período:texto|Atendido por:texto|Pedido:texto|Aluno:texto|Unidade:texto|Pedido em:dataHora|Atendido em:dataHora|Horas úteis até o atendimento:numero|Desfecho:texto|Compra em:dataHora|Aulas compradas:numero|Compra antes do atendimento:texto|Na base:texto'],
  abono:['Aula sem receita','Período:texto|Tipo:texto|Unidade:texto|Dia:data|Aluno:texto|Aula em:dataHora|Motivo:texto|Outro administrativo:texto|Decidiu:texto|Entra na taxa:numero|Aulas realizadas:numero'],
  abonoPorPessoa:['Aula sem receita por quem decidiu','Decidiu:texto|Tipo:texto|Unidade:texto|Dia:data|Aluno:texto|Aula em:dataHora|Motivo:texto|Outro administrativo:texto'],
  contratosVencendo:['Contratos vencendo com saldo','Aluno:texto|Unidade base:texto|Vence em:data|Dias até vencer:numero|Saldo (aulas):numero|Aulas nos últimos 30 dias:numero|Ritmo semanal:numero|Sobra:numero|Urgente:texto'],
  alunosEsperando:['Alunos esperando a equipe','Período:texto|Tipo:texto|Aluno:texto|Unidade:texto|Aberto desde:dataHora|Dias em aberto:numero|Horas úteis em aberto:numero|Acima de 2 dias úteis:texto'],
  placarNegocio:['Negócio por unidade (placar)','Indicador:texto|Unidade:texto|Tipo:texto|Aluno:texto|Data:dataHora|Desfecho ou situação:texto|Aulas:numero|Entra na conta:numero|Dias em aberto:numero|Acima de 2 dias úteis:texto']
 },
 recepcao:{
  minhaConversao:['Minha conversão · 30 dias','Período:texto|Pedido:texto|Aluno:texto|Unidade:texto|Pedido em:dataHora|Atendido em:dataHora|Horas úteis até o atendimento:numero|Desfecho:texto|Compra em:dataHora|Aulas compradas:numero|Na base:texto'],
  pedidosAtendidos:['Pedidos atendidos','Período:texto|Pedido:texto|Aluno:texto|Unidade:texto|Pedido em:dataHora|Atendido em:dataHora|Horas úteis até o atendimento:numero|Desfecho:texto|Compra em:dataHora|Aulas compradas:numero|Na base:texto'],
  aulasVendidas:['Aulas vendidas','Período:texto|Pedido:texto|Aluno:texto|Unidade:texto|Pedido em:dataHora|Atendido em:dataHora|Horas úteis até o atendimento:numero|Desfecho:texto|Compra em:dataHora|Aulas compradas:numero|Na base:texto'],
  tempoRetorno:['Tempo de retorno','Período:texto|Pedido:texto|Aluno:texto|Unidade:texto|Pedido em:dataHora|Atendido em:dataHora|Horas úteis até o atendimento:numero|Desfecho:texto|Compra em:dataHora|Aulas compradas:numero|Na base:texto'],
  aulasEmRisco:['Aulas em risco · 7 dias','Aula:texto|Início:dataHora|Unidade:texto|Aluno:texto|Instrutor:texto|Veículo:texto|Categoria:texto|Situação da aula:texto|Recurso:texto|Causa:texto|Nas próximas 24 h:texto'],
  aguardandoDecisao:['Aguardando decisão','Tipo:texto|Aluno:texto|Unidade:texto|Desde:dataHora|Detalhe:texto|Atrasado:texto'],
  alunosParados:['Alunos parados com saldo','Aluno:texto|Unidade base:texto|Saldo (aulas):numero|Categorias:texto|Última aula ou início do contrato:data|Dias parado:numero|Etapa:texto|Contrato vence em:data'],
  contratosVencendo:['Contratos vencendo com saldo','Aluno:texto|Unidade base:texto|Vence em:data|Dias até vencer:numero|Saldo (aulas):numero|Aulas nos últimos 30 dias:numero|Ritmo semanal:numero|Sobra:numero|Urgente:texto'],
  conversasAguardando:['Conversas sem resposta','Aluno:texto|Unidade:texto|Última mensagem do aluno:dataHora|Minutos esperando:numero|Na Gerência:texto|Atrasada:texto'],
  aulasSit:['Aulas a lançar no SIT','Data:data|Aulas:numero|Lançadas:numero|A lançar:numero|Vencido:texto'],
  filaProvaPratica:['Fila da prova prática','Aluno:texto|Categoria:texto|Situação:texto|Pedida em:dataHora|Data da prova:data|Horário:texto|Vencido:texto'],
  examesVencendo:['Exames vencendo','Aluno:texto|Exame:texto|Validade:data|Vencido:texto']
 },
 instrutor:{
  semPresenca:['Aulas sem presença marcada','Aula:texto|Início:dataHora|Aluno:texto|Veículo:texto|Categoria:texto|Autoescola:texto'],
  aulasDadas:['Aulas dadas (neste mês)','Período:texto|Data e hora:dataHora|Aluno:texto|Veículo:texto|Categoria:texto|Autoescola:texto'],
  aprovacaoMeusAlunosPrimeira:['Aprovação na 1ª · 90 dias','Período:texto|Autoescola:texto|Aluno:texto|Categoria:texto|Data da prova:data|Resultado:texto|Aprovado:numero|Aulas até a prova:numero|Peso:numero']
 }
});

const ALUNOS=['Maria da Silva','Carlos Souza','Júlia Ramos','Bruno Teixeira','Lara Mendes','Igor Fernandes','Ana Clara','Davi Melo','Rui Campos','Sofia Prado','Tiago Lopes','Pedro Nunes','Mariana Costa','Leandro Vieira','Vitor Almeida'];
const SIM_NAO=/^(Vencido|Urgente|Atrasado|Atrasada|Em aberto|Pronto agora|Na base|Na Gerência|Nas próximas 24 h|Cancelada no prazo|Compra antes do atendimento|Acima de 2 dias úteis|Outro administrativo)$/;
const ZERO_UM=/^(Aprovado|Entra na base|Entra na taxa|Entra na conta|Em dia)$/;
const VALORES={'Classificação':['Realizada','Realizada','Realizada','Perda do aluno','Perda da autoescola','Sem presença marcada','Fora da base'],
 'Resultado':['Aprovado','Aprovado','Reprovado'],'Desfecho':['Convertido','Não convertido','Em andamento'],'Classe':['Promotor','Neutro','Detrator'],
 'Situação da aula':['Realizada','Confirmada','Falta','Cancelada'],'Categoria':['B','B','A','D'],'Faixa de retorno':['Até 4 h úteis','4 a 24 h úteis','Mais de 24 h úteis'],
 'Documento':['CNH','Credenciamento'],'Exame':['Exame médico','Avaliação psicológica'],'Etapa':['Aulas práticas','Prova teórica']};
const colunasDe=texto=>texto.split('|').map(c=>{const i=c.lastIndexOf(':');return {nome:c.slice(0,i),tipo:c.slice(i+1)};});
const r1=v=>Math.round(v*10)/10;

function contexto(grupo,filtro,{unidades=UNIDADES_LOCAIS}={}){
 const dias=[7,30,90].includes(Number(filtro.dias))?Number(filtro.dias):30,ate=somarDias(hojeBrasil(),-1),de=somarDias(ate,-(dias-1));
 if(filtro.unidadeId&&!unidades.some(u=>u.id===filtro.unidadeId))throw new Error('Você não tem acesso aos indicadores desta unidade.');
 const unidade=filtro.unidadeId?unidades.find(u=>u.id===filtro.unidadeId):grupo==='unidade'?unidades[0]:null;
 const escopo=grupo==='instrutor'?'Meus dados':grupo==='recepcao'?'Minhas unidades':unidade?'Unidade '+unidade.nome:'Rede ('+unidades.length+' unidades)';
 return {dias,de,ate,unidade,unidades:unidade?[unidade]:unidades,escopo};
}
// Valor de vitrine para a coluna (pelo nome e pelo tipo), na linha i.
function valor(c,i,cx,{periodo,base}){
 const n=c.nome,dia=somarDias(periodo==='Anterior'?somarDias(cx.de,-cx.dias):cx.de,(i*3)%cx.dias);
 if(n==='Período')return periodo;
 if(/^(Unidade|Unidade base|Unidade do instrutor|Autoescola)$/.test(n))return cx.unidades[i%cx.unidades.length].nome;
 if(n==='Aluno')return ALUNOS[i%ALUNOS.length];
 if(/^(Instrutor|Instrutor principal|Atendido por|Decidiu)$/.test(n))return base.instrutores[i%base.instrutores.length];
 if(/^(Veículo|Placa)$/.test(n))return base.placas[i%base.placas.length];
 if(n==='Modelo')return base.modelos[i%base.modelos.length];
 if(/^(Aula|Pedido)$/.test(n))return (n==='Aula'?'AG-':'PD-')+(1001+i);
 if(SIM_NAO.test(n))return i%4===0?'Sim':'Não';
 if(ZERO_UM.test(n))return i%5===4?0:1;
 if(VALORES[n])return VALORES[n][i%VALORES[n].length];
 if(n==='Hora')return 7+(i%12);
 if(c.tipo==='data')return dia;
 if(c.tipo==='dataHora')return dia+'T'+String(7+(i%11)).padStart(2,'0')+':00:00';
 if(c.tipo==='percentual')return r1(60+(i*7)%38);
 if(c.tipo==='numero')return /Peso|Nota|Média|Ritmo/.test(n)?r1(/Nota|Média/.test(n)?3.5+(i%3)/2:0.5+(i%5)/10):1+(i*3)%9;
 return n+' '+(i%5+1);
}
function base(){
 const u=indicadoresUnidadeLocal({}),carros=indicadoresCarrosLocal({}).itens;
 return {u,instrutores:u.instrutores.itens.map(i=>i.nome),placas:carros.map(c=>c.placa),modelos:carros.map(c=>c.modelo)};
}
// Linhas de vitrine: as da lista (os itens da fixture primeiro) ou um punhado por período.
function linhasGenericas(colunas,cx,b,{total}){
 const comPeriodo=colunas.some(c=>c.nome==='Período'),linhas=[];
 const atual=total??(comPeriodo?14:8),anterior=comPeriodo&&total==null?10:0;
 for(let i=0;i<atual+anterior;i++){const periodo=i<atual?'Atual':'Anterior';linhas.push(colunas.map(c=>valor(c,i,cx,{periodo,base:b})));}
 return linhas;
}
// As peças que a fixture já tem por inteiro: a ocupação por hora, os carros, os instrutores e o placar da rede.
function linhasDaFixture(grupo,chave,colunas,cx,b){
 const montar=obj=>colunas.map(c=>obj[c.nome]??null);
 if(chave==='ocupacaoPorHora')return b.u.ocupacaoPorHora.map(h=>montar({'Unidade':b.u.unidade,'Categoria':'B','Data':cx.ate,'Hora':h.hora,'Aulas':h.aulas,'Frota pronta':h.frota,'Capacidade com instrutor':h.capacidade}));
 if(grupo==='carros')return indicadoresCarrosLocal({dias:cx.dias},{}).itens.filter(c=>cx.unidades.some(u=>u.id===c.unidadeId)).flatMap(c=>['Atual','Anterior'].map(periodo=>montar({'Período':periodo,'Placa':c.placa,'Modelo':c.modelo,
  'Categoria':({1:'A',2:'B',3:'D'})[c.categoria],'Unidade':c.unidade,'Dia':cx.ate,'Horários na grade':12,'Horários prontos':c.situacao==='pronto'?12:6,'Horários parados':c.situacao==='pronto'?0:6,
  'Aulas na grade':periodo==='Atual'?c.realizadas.valor:c.realizadas.anterior,'Aulas realizadas':periodo==='Atual'?c.realizadas.valor:c.realizadas.anterior,'Canceladas (sem antecipação)':c.canceladas,'Faltas':c.faltas,
  'Checklists com problema':c.checklistsComProblema,'Situação agora':c.situacao,'Alerta':c.alerta||''})));
 if(chave==='instrutores')return b.u.instrutores.itens.map(i=>montar({'Tipo':'Grade','Instrutor':i.nome,'Dia':cx.ate,'Horários disponíveis ou em aula':10,'Horários com aula':Math.round((i.utilizacao||0)/10),'Documento':i.documento||''}));
 if(chave==='placar'){const r=indicadoresRedeLocal({dias:cx.dias});return r.placar.linhas.flatMap(l=>r.placar.colunas.filter(c=>l.celulas[c.chave]?.valor!=null).map(c=>montar({'Indicador':c.chave,'Unidade':l.unidade,'Data':cx.ate,'Numerador':l.celulas[c.chave].valor,'Denominador':100})));}
 return null;
}
const totalDaLista=(grupo,chave,b)=>{
 if(grupo==='unidade'&&b.u.paraResolver[chave])return b.u.paraResolver[chave].total;
 if(grupo==='recepcao'){const l=indicadoresRecepcaoLocal()[chave];return l?.total??null;}
 return null;
};

// grupo, chave, filtro ({dias, unidadeId, categoria}), op ({nivel, unidades}: as unidades que o perfil lê).
export async function exportarIndicadorLocal(grupo,chave,filtro={},op={}){
 const item=COLUNAS[grupo]?.[chave];
 if(!item)throw new Error('Indicador desconhecido: '+chave+'.');
 if(grupo==='rede'&&op.nivel!==3)throw new Error('Somente o Master vê os indicadores da rede.');
 const unidades=grupo==='rede'||op.nivel===3?UNIDADES_REDE:op.unidades||UNIDADES_LOCAIS;
 const [titulo,texto]=item,colunas=colunasDe(texto),cx=contexto(grupo,filtro||{},{unidades}),b=base();
 const linhas=linhasDaFixture(grupo,chave,colunas,cx,b)??linhasGenericas(colunas,cx,b,{total:totalDaLista(grupo,chave,b)});
 return {chave,titulo,criterio:'Laboratório: linhas fictícias montadas dos dados de exemplo (a conta de verdade é da API).',escopo:cx.escopo,de:cx.de,ate:cx.ate,colunas,linhas};
}
export const CHAVES_EXPORTACAO=Object.freeze(Object.fromEntries(Object.entries(COLUNAS).map(([g,o])=>[g,Object.keys(o)])));
