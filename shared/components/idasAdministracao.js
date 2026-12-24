// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): as idas da
// Gerência e do Master (painelAdministrativo.js) para as telas que já existem, já filtradas no recorte de quem chamou
// (indicadores e o painel de BI do Início): unidade, categoria, período, instrutor, veículo, situação e horas, no registro
// e no bloco certos. Separado do painelAdministrativo.js para não crescer o arquivo (e não mexer no trecho da agIA).
// A unidade chega pelo nome ou pela chave (convertida para a chave do catálogo; fora do escopo da conta, "Todas"); a
// categoria, pela letra (A, B, D) ou pelo código da API (1, 2, 3). O instrutor e o veículo dos indicadores (o id da API)
// viram o do estado carregado (o mesmo id sem diferença de caixa; o veículo também pela placa).
// p: {root, servico, ui, master, abrir(id, alvo), painel(id), memoria (memoriaConsultas), estado(), unidades
// (opcoesUnidades), verificacoes({aba}) (troca a aba das Verificações), abrirAtestado(a), chat() (o chat montado ou
// null), comChat (a seção Mensagens existe), provas(destino) (o destino do Histórico de provas no próximo desenho)}.
import {hojeBrasil,somarDias} from '../js/calendario.js';
import {normalizarChaveUnidade} from '../js/catalogoUnidades.js';
import {mesmoId,esperarAlvo,rolarAteBloco,mensagensNoDestino} from '../../nivel-1-operador/js/components/idasUnidade.js';

const LETRA={1:'A',2:'B',3:'D',A:'A',B:'B',D:'D'};
export const letraCategoria=c=>LETRA[String(c??'').toUpperCase()]||'';
// Os campos da Consulta de agendas e dos Relatórios (camposAgenda) que as idas preenchem; mais o tipo do relatório.
const CAMPOS=Object.freeze(['unidade','categoria','alunoId','tipoCnh','instrutorId','veiculoId','statusVeiculo','inicio','fim','horaInicio','horaFim','status']);
// Os blocos dos detalhes do veículo (frotaVeiculo.js e checklists.js) e da ficha do instrutor (fichaInstrutor.js).
export const BLOCOS_VEICULO=Object.freeze({frota:'[data-op-frota]',programadas:'[data-op-programadas]',checklists:'[data-op-checklists]'});
export const BLOCOS_INSTRUTOR=Object.freeze({desempenho:'.op-instrutor-indicadores',avaliacoes:'[data-avaliacoes-instrutor-equipe]',historico:'.op-instrutor-historico',checklists:'[data-op-checklists]'});
const semTraco=v=>String(v||'').toUpperCase().replace(/[^0-9A-Z]/g,'');

export function criarIdasAdministracao(p){
 const {root,servico,ui,abrir,painel,memoria}=p,hoje=()=>hojeBrasil();
 const chaveUnidade=v=>{if(!v)return '';const k=normalizarChaveUnidade(v);return (p.unidades||[]).some(([id])=>id===k)?k:'';};
 const recursos=()=>p.estado()?.recursos||[];
 const recurso=(id,tipo,placa)=>recursos().find(r=>r.tipo===tipo&&(mesmoId(r.id,id)||(placa&&semTraco(r.placa)===semTraco(placa))))||null;
 const aluno=id=>(p.estado()?.alunos||[]).find(a=>mesmoId(a.id,id))||null;

 // O filtro de quem chamou → os valores dos campos (só os que vieram).
 function filtroConsulta(f={}){
  const s={};
  for(const k of CAMPOS){const v=f[k];if(v==null||v==='')continue;s[k]=String(v);}
  if('unidade' in s)s.unidade=chaveUnidade(s.unidade);
  if('categoria' in s)s.categoria=letraCategoria(s.categoria);
  if(s.instrutorId)s.instrutorId=recurso(s.instrutorId,'Instrutores')?.id??s.instrutorId;
  if(s.veiculoId)s.veiculoId=recurso(s.veiculoId,'Veículos',f.placa)?.id??s.veiculoId;
  if(s.alunoId)s.alunoId=aluno(s.alunoId)?.id??s.alunoId;
  return s;
 }
 // Consulta de agendas: a memória da seção é trocada inteira (os campos que não vieram voltam ao padrão: de hoje a
 // hoje + 7, "Todas"); a consulta roda ao abrir. alvo: um bloco da seção (ex.: as pendências e exceções).
 function abrirAgendas(f={},alvo){
  memoria['agenda-global']={inicio:hoje(),fim:somarDias(hoje(),7),...filtroConsulta(f)};
  abrir('agenda-global',alvo);return true;
 }
 // Relatórios: o tipo (aulas, veiculos, cancelamentos, creditos, reprovados, unidades...) e os mesmos campos.
 function abrirRelatorio(f={},alvo){
  memoria.relatorios={tipo:f.tipo||'aulas',...filtroConsulta(f)};
  abrir('relatorios',alvo);return true;
 }
 // A Ocupação por hora (no fim dos Relatórios) já no período, na categoria e na unidade.
 async function abrirOcupacaoPorHora(f={}){
  try{(await import('./ocupacaoPorHora.js')).definirFiltrosOcupacao({inicio:f.inicio,fim:f.fim,categoria:letraCategoria(f.categoria),unidade:chaveUnidade(f.unidade)});}catch{}
  // 15/12/2026: a Ocupação por hora é um tipo do "Relatório" (quadro único).
  memoria.relatorios={...(memoria.relatorios||{}),tipo:'ocupacao-hora'};abrir('relatorios');return true;
 }
 // Verificações: a aba (pendentes | historico) e, no Master, a unidade-base e a situação.
 function abrirVerificacoes(f={}){
  p.verificacoes({aba:f.aba||'pendentes'});
  if(p.master)memoria.verificacoes={...(f.unidade?{unidade:chaveUnidade(f.unidade)}:{}),...(f.status?{status:f.status}:{})};
  abrir('verificacoes');return true;
 }
 // O atestado aberto (o modal da decisão), com as Verificações atrás.
 function abrirAtestado(id){
  if(id==null)return abrirVerificacoes();
  abrirVerificacoes();p.abrirAtestado({solicitacaoMedica:{id}});return true;
 }
 // A solicitação da Recepção (substituição ou cancelamento) no Início: a linha dela; sem a linha, o cartão.
 async function abrirSubstituicoes(id){
  abrir('visao-geral');
  const sec=()=>painel('visao-geral')||root;
  const linha=id!=null?await esperarAlvo(()=>[...sec().querySelectorAll('[data-op-substituicao]')].find(n=>mesmoId(n.dataset.opSubstituicao,id)),20):null;
  return rolarAteBloco(linha||await esperarAlvo(()=>sec().querySelector('[data-op-substituicoes]'),20));
 }
 // A barra de filtros de Veículos e recursos ou de Instrutores (unidadeOperador.js): limpa e escolhe a unidade e a
 // categoria (cada troca redesenha a lista, por isso o controle é buscado de novo a cada passo).
 async function filtrarLista(secao,{unidade,categoria,busca},seletorCategoria,seletorBusca){
  const barra=()=>painel(secao)?.querySelector('.op-instrutor-filtros');
  if(!await esperarAlvo(barra))return false;
  [...barra().querySelectorAll('button')].find(b=>/Limpar filtros/.test(b.textContent))?.click();
  const escolher=(achar,valor)=>{const s=achar();if(!s||valor==null||valor==='')return;s.value=String(valor);if(typeof s.onchange==='function')s.onchange({target:s});else s.dispatchEvent(new Event('change',{bubbles:true}));};
  escolher(()=>[...(barra()?.querySelectorAll('select')||[])].find(s=>[...s.options||[]].some(o=>o.value==='sem-unidade')),chaveUnidade(unidade));
  escolher(()=>barra()?.querySelector(seletorCategoria),letraCategoria(categoria));
  if(busca){const b=barra()?.querySelector(seletorBusca);if(b){b.value=String(busca);b.oninput?.({target:b});}}
  rolarAteBloco(barra());return true;
 }
 function abrirVeiculos(f={}){abrir('recursos');return filtrarLista('recursos',f,'[data-op-categoria-veiculo]','[data-op-busca-veiculo]');}
 function abrirInstrutores(f={}){abrir('instrutores');return filtrarLista('instrutores',f,'[data-op-categoria-instrutor]','[data-op-busca-instrutor]');}
 // Os detalhes do veículo (o modal da frota) no bloco: frota (status e manutenção), programadas ou checklists.
 async function abrirVeiculo(id,{bloco='frota',placa}={}){
  const r=recurso(id,'Veículos',placa),rid=r?.id??id;
  abrir('recursos');
  const achar=()=>[...(painel('recursos')?.querySelectorAll('[data-op-recurso]')||[])].find(b=>b.tagName==='BUTTON'&&mesmoId(b.dataset.opRecurso,rid));
  let botao=await esperarAlvo(achar,20);
  if(!botao){[...(painel('recursos')?.querySelectorAll('.op-instrutor-filtros button')||[])].find(b=>/Limpar filtros/.test(b.textContent))?.click();botao=await esperarAlvo(achar,10);}
  if(!botao)return rolarAteBloco(painel('recursos'));
  botao.click();
  const dialogo=await esperarAlvo(()=>root.querySelector('dialog[open][data-op-recurso]'),30);
  const alvo=dialogo&&await esperarAlvo(()=>dialogo.querySelector(BLOCOS_VEICULO[bloco]||BLOCOS_VEICULO.frota),30);
  return rolarAteBloco(alvo||dialogo);
 }
 // O cartão Manutenções (Veículos e recursos) com os filtros: unidade, status do veículo, tipo (1 preventiva, 2 reativa)
 // e situação.
 async function abrirManutencoes(f={}){
  abrir('recursos');
  const cartao=await esperarAlvo(()=>painel('recursos')?.querySelector('[data-op-manutencoes]'));
  if(!cartao)return false;
  const valores={unidade:chaveUnidade(f.unidade),status:f.status,tipo:f.tipo,situacao:f.situacao};
  for(const [k,v] of Object.entries(valores)){const s=cartao.querySelector('[data-op-manutencoes-filtro="'+k+'"]');if(!s)continue;const novo=v==null?'':String(v);if(s.value===novo)continue;s.value=novo;s.dispatchEvent(new Event('change'));}
  return rolarAteBloco(cartao);
 }
 // Provas: o Histórico de provas no período (o desenho da seção lê o destino).
 function abrirProvas(destino={}){p.provas(destino);abrir('provas');return true;}
 // Mensagens (Gerência com o chat): a lista no filtro (ex.: Pedidos de aulas) ou a conversa.
 async function abrirMensagens(destino={}){
  abrir('mensagens');
  const chat=await esperarAlvo(()=>painel('mensagens')?.querySelector('[data-adm-chat]')?p.chat():null);
  return mensagensNoDestino(chat,destino);
 }
 // Liberações de agendamento: a visão (pedidos | historico) pela ida da unidade (idasUnidade.js).
 const abrirLiberacoes=(destino={})=>ui.idas?.abrir?.('liberacoes',destino)??false;
 // 15/12/2026 (revisão): a Antecipação de aulas na aba (pedidos | liberados | espera), só com a seção no menu.
 const abrirAntecipacao=(destino={})=>ui.idas?.abrir?.('antecipacao',destino)??false;
 // A ficha do instrutor no bloco e, com inicio e fim, o Desempenho naquele período.
 async function abrirFichaInstrutor(id,{bloco,inicio,fim}={}){
  const r=recurso(id,'Instrutores'),{abrirFichaInstrutor:abrirFicha}=await import('../../nivel-1-operador/js/components/fichaInstrutor.js');
  const d=abrirFicha(root,servico,r?.id??id,{verAvaliacoes:true});
  if(!d)return false;
  if(inicio&&fim){const i=d.querySelector('[data-instrutor-inicio]'),f=d.querySelector('[data-instrutor-fim]'),periodo=d.querySelector('[data-instrutor-periodo="periodo"]');
   if(i&&f&&periodo){i.value=inicio;f.value=fim;periodo.click();}}
  const seletor=BLOCOS_INSTRUTOR[bloco];if(!seletor)return true;
  const alvo=await esperarAlvo(()=>d.querySelector(seletor),20);
  return rolarAteBloco(alvo?.closest?.('.op-resource-section')||alvo);
 }
 return {abrirAgendas,abrirRelatorio,abrirOcupacaoPorHora,abrirVerificacoes,abrirAtestado,abrirSubstituicoes,abrirVeiculos,abrirInstrutores,abrirVeiculo,
  abrirManutencoes,abrirProvas,...(p.comChat?{abrirMensagens}:{}),...(ui.idas?.temSecao?.('liberacoes')?{abrirLiberacoes}:{}),
  ...(ui.idas?.temSecao?.('antecipacao')?{abrirAntecipacao}:{}),abrirFichaInstrutor,
  ...(ui.idas?{abrirAlunos:f=>ui.idas.abrirAlunos({...f,unidadeId:f.unidadeId}),abrirFicha:(id,aba,o)=>ui.idas.abrirFicha(id,aba,o)}:{abrirFicha:(id,aba)=>ui.abrirFicha(id,aba)}),
  abrirAula:id=>ui.idas?.abrirAula?ui.idas.abrirAula(id):ui.abrirAula(id),
  temSecao:id=>ui.idas?.temSecao?.(id)??!!painel(id),filtroConsulta,chaveUnidade};
}
