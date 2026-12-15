// Adaptador do Aluno com a API (contrato 3.1 do plano). Mantém a interface que as
// telas já usam (a mesma do serviço local da recepção): dadosAlunoLocal,
// consultarRecursosLocal, disponibilidadeLocal, reservarAulasLocais,
// cancelarReservaLocal, solicitarCancelamentoMedico, documentoMedico etc.
// O servidor é a autoridade: aqui só se converte o formato.
import {nomeDoVeiculo} from '../../../shared/js/formatacao.js';
import * as api from '../../../shared/js/api.js';
import {textoErro} from '../../../shared/js/apiErro.js';
import {sair} from '../../../shared/js/services/authService.js';
import {hojeBrasil,somarDias,comFusoBrasil} from '../../../shared/js/calendario.js';
import {MOTIVOS_CANCELAMENTO,identificarMotivo} from '../domain/agendamentoAluno.js';
import {traduzirPrimeiraAula} from '../domain/primeiraAula.js';
import {registrarUnidadesDaApi,completarUnidadeNovaComLocal} from '../../../shared/js/catalogoUnidades.js';
import {MARCA} from '../../../shared/js/marca.js';
import {adaptarJornadas} from '../../../shared/js/jornada.js';
// 24/11/2026 (pedido do usuário): a liberação para agendar da matrícula (pedido do aluno e liberação da Recepção).
function liberacaoDe(m){const l=m?.liberacao;if(!l)return null;return {solicitadaEm:l.solicitadaEm||null,liberadoEm:l.liberadoEm||null,podeSolicitar:l.podeSolicitar===true,pendencias:l.pendencias||[],liberadoNaMigracao:typeof l.liberadoNaMigracao==='boolean'?l.liberadoNaMigracao:null};}
const comLiberacao=(acompanhamento,liberacao)=>acompanhamento&&liberacao?{...acompanhamento,liberacao}:acompanhamento;

const numero=v=>v?.valor??v;
const LETRA=Object.freeze({1:'A',2:'B',3:'D'}),NUMERO=Object.freeze({A:1,B:2,D:3});
const CAMBIO=Object.freeze({1:'manual',2:'automatico'});
const STATUS_MEDICO_API=Object.freeze({1:'recepcao',2:'gerencia',3:'aprovado',4:'rejeitado'});
const categoria=c=>typeof c==='string'?c:/^[ABD]$/.test(c?.descricao)?c.descricao:LETRA[numero(c)];
const nomeDe=v=>v?.nome??v??'';
const statusMedico=v=>STATUS_MEDICO_API[numero(v)]??v;
// 06/12/2026 (Adriano 7.1): a recusa da primeira aula antes de 24 horas sai com o texto claro.
const comoErro=e=>{const n=new Error(traduzirPrimeiraAula(textoErro(e)));n.status=e?.status;return n;};
const chaveOperacao=()=>crypto.randomUUID();

// Motivo do horário indisponível (null, "ocupado", "passado" ou "alunoOcupado"); a API antiga não manda.
const motivoIndisponivel=h=>String(h.motivo?.descricao??h.motivo??'').toLowerCase();
const SITUACAO_INTERESSE=Object.freeze({1:'Aguardando',2:'Em contato',3:'Remarcado',4:'Encerrado'});
// Interesse em antecipar (aluno): horário ocupado em que ele quer aula.
export function adaptarInteresse(i){
 const inicio=comFusoBrasil(i?.dataHoraInicio),s=numero(i?.situacao);
 return {id:i?.id??i?.interesseId,categoria:categoria(i?.categoria),inicio,data:inicio?.slice(0,10),hora:inicio?.slice(11,16),unidade:nomeDe(i?.unidade),
  situacao:SITUACAO_INTERESSE[s]??i?.situacao?.descricao??(typeof s==='string'?s:'Aguardando'),aberto:![3,4].includes(s),marcadoEm:i?.marcadoEm??i?.criadoEm??null};
}

// 14/12/2026 (rodada da agIA, seção 7): a página Antecipar aulas (AntecipacaoDoAlunoDtos.cs, GET alunos/me/antecipacao).
// Datas em Brasília sem fuso ("2026-12-15T07:00"); o inicioApi volta igual no aceite e na recusa. Bloqueio = o motivo que
// o aceite daria (com ele, nenhuma oportunidade). Antecipadas: De = o horário anterior (null se a API não leu).
const minuto=v=>v?String(v).slice(0,16):null;
export function adaptarAntecipacao(r){
 const d=r?.disponibilidade,ac=r?.acompanhar;
 return {disponibilidade:{dias:(d?.dias||[]).map(Number),horarios:(d?.horarios||[]).map(h=>String(h).slice(0,5)),desde:minuto(d?.desde),ativa:d?.ativa===true},
  bloqueio:String(r?.bloqueio||'').trim()||null,
  oportunidades:(r?.oportunidades||[]).map(o=>({categoria:categoria(o.categoria),inicio:minuto(o.inicio),inicioApi:o.inicio,fim:minuto(o.fim),unidadeId:o.unidadeId||null,unidade:o.unidade||'',
   instrutorId:o.motoristaId,instrutor:o.instrutor||'Instrutor',veiculoId:o.veiculoId,veiculo:o.veiculo||'Veículo',aulaSugeridaId:o.aulaSugeridaId,
   aulas:(o.aulas||[]).map(a=>({id:a.id,inicio:minuto(a.dataHoraInicio)})),exigeAceite:o.exigeAceiteDoInstrutor===true})),
  acompanhar:{naFila:Number(ac?.naFila)||0,ofertasAbertas:Number(ac?.ofertasAbertas)||0,
   antecipadas:(ac?.antecipadas||[]).map(a=>({agendamentoId:a.agendamentoId,de:minuto(a.de),para:minuto(a.para),em:minuto(a.em)}))}};
}
// O horário e a categoria da oportunidade, como a API leu (aceite e recusa).
export const corpoOportunidade=o=>({inicio:o?.inicioApi??o?.inicio,categoria:NUMERO[o?.categoria]??null});

// Agendamento automático (F13Dtos.cs). Ida: categoria 1/2/3 e só ids da API (as unidades da tela são nomes do
// catálogo; vazias = a unidade da categoria). Volta: a proposta no formato de gerarPropostaAutomatica (sem reserva).
const GUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idsApi=l=>[...new Set((l||[]).map(String).filter(x=>GUID.test(x)))];
export const unidadeDaCategoria=(cat,aluno)=>cat==='D'?'Cobilândia':cat==='A'?'Vila Velha':aluno?.unidadeCarro||aluno?.unidade||'';
export const corpoPreferenciasAutomaticas=p=>({categoria:NUMERO[p?.categoria]??null,unidades:idsApi(p?.unidades),dias:[...new Set((p?.dias||[]).map(Number))],
 horarios:[...new Set((p?.horarios||[]).map(h=>String(h).slice(0,5)))],instrutores:idsApi(p?.instrutores),veiculos:idsApi(p?.veiculos),quantidade:Number(p?.quantidade)||null});
export function adaptarPreferenciasAutomaticas(p){
 if(!p)return null;
 return {categoria:categoria(p.categoria),unidades:p.unidades||[],dias:(p.dias||[]).map(Number),horarios:(p.horarios||[]).map(h=>String(h).slice(0,5)),
  instrutores:p.instrutores||[],veiculos:p.veiculos||[],quantidade:p.quantidade||1,atualizadoEm:p.atualizadoEm??null};
}
export function adaptarPropostaAutomatica(p,aluno){
 const cat=categoria(p?.categoria);
 return {categoria:cat,solicitadas:p?.solicitadas??0,horizonteDias:p?.horizonteDias??90,aulas:(p?.aulas||[]).map(a=>({
  data:String(a.data).slice(0,10),hora:String(a.hora).slice(0,5),inicio:comFusoBrasil(a.dataHoraInicio),fim:a.dataHoraFim?comFusoBrasil(a.dataHoraFim):null,
  unidadeId:a.unidadeId??null,unidade:unidadeDaCategoria(cat,aluno),instrutorId:a.motoristaId,veiculoId:a.veiculoId,
  instrutor:a.motorista||'Instrutor',veiculo:[a.veiculo,a.placa].filter(Boolean).join(' · ')||'Veículo',placa:a.placa||''}))};
}

// Conversa com a Recepção (ConversasDtos.cs): datas em Brasília sem fuso. O aluno vê o painel de quem escreveu
// ("Recepção", "Gerência"), não o nome do membro.
export const adaptarConversaAluno=c=>({autoescolaId:c?.autoescolaId,autoescola:c?.autoescola||'Autoescola',conversaId:c?.conversaId??null,ultimaMensagemEm:comFusoBrasil(c?.ultimaMensagemEm)??null,naoLidas:Number(c?.naoLidas)||0,podeEnviar:c?.podeEnviar===true});
export const adaptarMensagemConversa=m=>({id:m?.id,texto:m?.texto??'',em:comFusoBrasil(m?.em)??null,daEquipe:m?.daEquipe===true,remetente:m?.remetente||(m?.daEquipe?'Recepção':'Você'),lida:m?.lida===true,agendamentoId:m?.agendamentoId||null});

// Solicitação médica (SolicitacaoMedicaReadDto) no formato de solicitacoesMedicas.js.
export function adaptarSolicitacao(s,alunoId){
 if(!s)return null;
 return {...s,alunoId:s.alunoId??alunoId,status:statusMedico(s.status),categoria:categoria(s.categoria),
  eventos:(s.eventos||[]).map(e=>({...e,anterior:statusMedico(e.anterior),novo:statusMedico(e.novo)})),
  devolucao:s.devolucao?{...s.devolucao,aulas:(s.devolucao.aulas||[]).map(a=>({...a,categoria:categoria(a.categoria)}))}:s.devolucao,
  // 18/11/2026: as outras aulas do afastamento abonadas na aprovação do atestado de mais dias.
  aulasDoAfastamento:(s.aulasDoAfastamento||[]).map(a=>({id:a.id,inicio:comFusoBrasil(a.dataHoraInicio),fim:comFusoBrasil(a.dataHoraFim),categoria:categoria(a.categoria),instrutor:a.motoristaNome||'',unidade:a.unidade||'',veiculo:a.veiculo||''}))};
}

// Acompanhamento (MeuAcompanhamentoReadDto): situação vem como {descricao,valor} ou nula. A API só manda as provas
// com tentativa; a lista fica completa (teórica + prática de cada categoria do aluno), como no modo local.
const PROVAS_ALUNO=Object.freeze({teorica:{nome:'Prova teórica'},praticaCarro:{nome:'Prova prática de carro — Categoria B',categoria:'B'},praticaMoto:{nome:'Prova prática de moto — Categoria A',categoria:'A'},praticaOnibus:{nome:'Prova prática de ônibus — Categoria D',categoria:'D'}});
export const textoSituacao=s=>String((typeof s==='object'&&s!==null?s.descricao:s)??'').trim()||'Não informado';
// 14/12/2026 (rodada da agIA, jornada): as Jornadas da API (uma por matrícula ativa, na ordem dela), cada uma com a
// liberação da matrícula da mesma autoescola. Sem o campo (API antiga), a tela fica como antes.
export function adaptarAcompanhamento(a,categorias=[],matriculas=[]){
 if(!a)return null;
 const item=i=>({tipo:i.tipo,nome:i.nome||i.tipo,situacao:textoSituacao(i.situacao),data:i.data||'',validade:i.validade||''});
 const vindas=new Map((a.provas||[]).map(p=>[p.tipo,p]));
 const tipos=Object.entries(PROVAS_ALUNO).filter(([t,p])=>!p.categoria||categorias.includes(p.categoria)||vindas.has(t)).map(([t])=>t);
 for(const t of vindas.keys())if(!tipos.includes(t))tipos.push(t);
 const provas=tipos.map(tipo=>{const p=vindas.get(tipo);return {tipo,nome:PROVAS_ALUNO[tipo]?.nome||p?.nome||'Prova',
  tentativas:(p?.tentativas||[]).map(t=>({id:t.id,ordem:t.ordem||1,data:t.data||'',situacao:textoSituacao(t.situacao),resultado:t.resultado?textoSituacao(t.resultado):null,periodo:Number(t.periodo?.valor??t.periodo)||null,hora:t.horario?String(t.horario).slice(0,5):'',temAgendamento:!!t.temAgendamento}))};});
 const jornadas=adaptarJornadas(a.jornadas,id=>liberacaoDe((matriculas||[]).find(m=>m?.autoescolaId===id)));
 return {exames:(a.exames||[]).map(item),provas,processo:(a.processo||[]).map(item),...(jornadas?{jornadas}:{})};
}

// Cancelamento (CancelamentoReadDto). Status 7 sem o objeto: crédito retido.
function adaptarCancelamento(a,status,solicitacao){
 const c=a.cancelamento;
 if(!c)return status===7?{credito:'retido',frequencia:'falta',dentroPrazo:false}:null;
 const pendente=c.frequencia==='justificativa_pendente'&&!solicitacao;
 return {...c,motivo:c.motivo?.descricao??c.motivo,justificativa:pendente&&c.prazoAtestadoEm?{estado:'aguardando_apresentacao',prazoApresentacao:c.prazoAtestadoEm,resultado:null}:null};
}

// AgendamentoReadDto → aula do painel. O status 7 (cancelada com ônus) aparece
// como Cancelada (2), com o crédito retido no cancelamento. 07/12/2026 (rodada da agIA): com o tipo da aula (o número do
// TIPO_AULA; sem ele, null), que não muda quando a aula é antecipada ou reagendada.
export function adaptarAula(a,alunoId,solicitacoes={}){
 const status=numero(a.status),cat=categoria(a.categoria),inicio=comFusoBrasil(a.dataHoraInicio);
 const solicitacao=a.solicitacaoMedica?(solicitacoes[a.solicitacaoMedica.id]||adaptarSolicitacao({...a.solicitacaoMedica,aulaIds:[a.id],categoria:a.categoria},alunoId)):null;
 const cancelamento=adaptarCancelamento(a,status,solicitacao);
 return {id:a.id,tipo:'aula',nome:'Aula prática',aluno:a.alunoId??alunoId,alunoId:a.alunoId??alunoId,categoria:cat,contratacaoId:a.contratacaoId??null,
  unidade:a.unidade||'',unidadeId:a.unidadeId,enderecoReserva:a.local?.endereco||a.localAula||'',localAula:a.localAula||'',localAulaId:a.localAulaId,
  ...(a.local&&cat==='B'?{localReal:{nome:a.local.nome,endereco:a.local.endereco,mapsUrl:a.local.mapsUrl}}:{}),
  instrutor:a.motoristaId,instrutorId:a.motoristaId,veiculo:a.veiculoId,veiculoId:a.veiculoId,tipoCambio:CAMBIO[numero(a.veiculoTipoCambio)]??null,
  inicio,fim:a.dataHoraFim?comFusoBrasil(a.dataHoraFim):null,data:inicio?.slice(0,10),status:status===7?2:status,statusApi:status,
  cancelamento,...(cancelamento?.motivo?{motivoCancelamento:cancelamento.motivo}:{}),solicitacaoMedica:solicitacao,
  podeCancelar:a.podeCancelar,horasUteisAteAula:a.horasUteisAteAula,tipoAula:Number(numero(a.tipoAula))||null,historico:[],api:a};
}

function registrosDasAulas(aulas){
 const registros=[];
 for(const a of aulas){
  if(a.motoristaId&&!registros.some(r=>r.id===a.motoristaId))registros.push({id:a.motoristaId,tipo:'instrutor',nome:a.motoristaNome||'Não informado'});
  if(a.veiculoId&&!registros.some(r=>r.id===a.veiculoId))registros.push({id:a.veiculoId,tipo:'veiculo',nome:nomeDoVeiculo(a.veiculoModelo,a.veiculoPlaca)||'Não informado',modelo:a.veiculoModelo,placa:a.veiculoPlaca,documento:a.veiculoPlaca});
 }
 return registros;
}

// Saldo por categoria: o /me traz "saldos" (F1). Sem ele, soma as contratações
// de uma categoria só (pacote AB não é repartido: fica "não informado").
function resumoPorCategoria(aluno,contratacoes){
 const categorias={};
 for(const c of ['A','B','D']){
  const s=(aluno.saldos||[]).find(x=>categoria(x.categoria)===c);
  if(aluno.saldos){
   const total=s?.contratadas??0,realizadas=s?.realizadas??0;
   categorias[c]={total,disponiveis:s?.disponiveis??0,reservadas:s?.agendadas??0,realizadas,faltas:s?.faltas??0,retidas:s?.retidas??0,aguardando:s?.aguardandoRegistro??0,encerradas:s?.encerradas??0,percentual:total>0&&realizadas>0?Math.min(100,Math.round(100*realizadas/total)):null};
   continue;
  }
  const relevantes=contratacoes.filter(p=>[2,4].includes(numero(p.status))&&(p.categorias||[]).some(k=>categoria(k)===c)),ambiguo=relevantes.some(p=>p.categorias.length!==1);
  const soma=campo=>relevantes.reduce((n,p)=>n+p[campo],0);
  const completos=!ambiguo&&relevantes.every(p=>['quantidadeAulas','aulasRestantes','aulasRealizadas','aulasAgendadas'].every(k=>Number.isFinite(p[k])));
  categorias[c]={total:completos?soma('quantidadeAulas'):null,disponiveis:completos?soma('aulasRestantes'):null,reservadas:completos?soma('aulasAgendadas'):null,realizadas:completos?soma('aulasRealizadas'):null,percentual:null};
  if(categorias[c].total>0&&categorias[c].realizadas>0)categorias[c].percentual=Math.min(100,Math.round(100*categorias[c].realizadas/categorias[c].total));
 }
 return categorias;
}

export function adaptarDadosAluno(aluno,contratacoes,aulas,extras={}){
 const solicitacoes=extras.solicitacoes||{};
 const vistas=aulas.map(a=>adaptarAula(a,aluno.id,solicitacoes));
 const registros=registrosDasAulas(aulas);
 const categorias=resumoPorCategoria(aluno,contratacoes);
 const matricula=aluno.matriculas?.[0];
 const letras=[...new Set([...(aluno.saldos||[]).filter(s=>s.contratadas>0).map(s=>categoria(s.categoria)),...(aluno.saldos?[]:(aluno.categoriasFormacao||[]).map(categoria))].filter(Boolean))].sort();
 const mensagens=(extras.mensagens||[]).map(m=>({...m,unidade:nomeDe(m.unidade),remetente:nomeDe(m.remetente)||MARCA}));
 const cadastro={id:aluno.id,tipo:'aluno',nome:aluno.nome,documento:aluno.cpf,email:aluno.email,telefone:aluno.telefone,
  unidade:nomeDe(matricula?.unidadeBase)||aluno.unidades?.[0]?.nome||'Não informada',unidadeBaseId:matricula?.unidadeBase?.id??null,
  unidadeCarro:nomeDe(matricula?.unidadeCarro)||null,tipoCambio:CAMBIO[numero(matricula?.tipoCambio)]??null,
  // 14/12/2026 (rodada da agIA, jornada): a autoescola da matrícula usada no agendamento (a jornada do bloqueio é a dela).
  autoescolaId:matricula?.autoescolaId??null,
  // Fase 1: o que falta para agendar, a validade do contrato e se o próximo pedido é o primeiro (24h).
  pendenciasAgendamento:matricula?.liberacao?.pendencias||[],
  // 24/11/2026: a liberação para agendar (pedido do aluno e liberação da Recepção).
  liberacaoAgendamento:liberacaoDe(matricula),
  // Fase 3 (5.4): as reposições por atestado (a aula que faltou e a que repõe).
  reposicoes:(aluno.reposicoes||[]).map(r=>({id:r.id,categoria:r.categoria?.descricao??r.categoria,aulaOrigemId:r.aulaOrigemId,aulaReposicaoId:r.aulaReposicaoId||null,criadaEm:r.criadaEm})),validadeContrato:matricula?.liberacao?.validadeContrato||null,primeiroAgendamento:matricula?.liberacao?.primeiroAgendamento===true,nascimento:aluno.dataNascimento||null,
  categoria:letras.join(''),categoriasFormacao:aluno.categoriasFormacao,
  preferenciasAutomaticas:adaptarPreferenciasAutomaticas(aluno.preferenciasAutomaticas),
  avisosInternos:mensagens,leiturasMensagens:{}};
 registros.push(cadastro,...vistas);
 return {integrado:true,aluno:cadastro,aulas:vistas,registros,credito:null,categorias:letras,
  resumo:{categorias,total:aluno.aulasContratadas??null,realizadas:aluno.aulasRealizadas??null,percentual:aluno.aulasContratadas>0?aluno.percentualProgresso:null},
  acompanhamento:comLiberacao(adaptarAcompanhamento(extras.acompanhamento,letras,aluno.matriculas),liberacaoDe(matricula)),contratacoes};
}

// 04/12/2026 (tarefa 19): as unidades que o aluno conhece pela API (as do alunos/me, as da matrícula, as das aulas e as
// dos avisos). O aluno não lê o GET unidades (é da equipe): a que o catálogo fixo não tem (a nova do Master) entra nele
// pelo registrarUnidadesDaApi antes de as telas montarem as listas. Vem só o nome: o alunos/me não manda o endereço.
// O registrarUnidadesDaApi ignora o nome repetido e o que o catálogo já conhece.
export function unidadesDoAlunoNaApi(aluno,aulas=[],mensagens=[]){
 return [...(aluno?.unidades||[]),...(aluno?.matriculas||[]).flatMap(m=>[m?.unidadeBase,m?.unidadeCarro]),...(aulas||[]).map(a=>a?.unidade),...(mensagens||[]).map(m=>m?.unidade)]
  .map(u=>typeof u==='string'?{nome:u}:u).filter(u=>String(u?.nome||'').trim());
}

// Até 92 dias por consulta (DA17): uma janela para trás e outra para frente. 14/12/2026 (rodada da agIA, seção 8): o
// "Ver aulas anteriores" de Minhas aulas soma mais uma janela de 92 dias para trás por clique (anteriores).
export function janelas(hoje=hojeBrasil(),anteriores=0){
 const status=[1,2,3,4,5,6,7],lista=[{de:somarDias(hoje,-91),ate:somarDias(hoje,1),status},{de:somarDias(hoje,1),ate:somarDias(hoje,93),status}];
 for(let i=1;i<=anteriores;i++)lista.push({de:somarDias(hoje,-91-92*i),ate:somarDias(hoje,-91-92*(i-1)),status});
 return lista;
}
// O primeiro dia do histórico lido (para o "Mostrando desde").
export const inicioDoHistorico=(hoje=hojeBrasil(),anteriores=0)=>somarDias(hoje,-91-92*anteriores);
// O começo do histórico: o dia da primeira contratação (criadoEm, horário de Brasília). Sem data, ou com aula lida antes
// dela, null (aí o fim do histórico é a janela anterior que vier vazia).
const diaDe=v=>{const s=String(v||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:null;};
export function comecoDoHistorico(contratacoes,aulas){
 const primeira=(contratacoes||[]).map(c=>diaDe(c?.criadoEm)).filter(Boolean).sort()[0]||null;
 if(!primeira)return null;
 return (aulas||[]).some(a=>{const d=diaDe(a?.dataHoraInicio);return d&&d<primeira;})?null:primeira;
}
// Se ainda há histórico para buscar e de quando a tela mostra as aulas ("Mostrando desde").
export function situacaoDoHistorico({hoje=hojeBrasil(),anteriores=0,comeco=null,ultimaVazia=false}={}){
 const desde=inicioDoHistorico(hoje,anteriores),completo=comeco?desde<=comeco:anteriores>0&&ultimaVazia;
 return {historicoDesde:completo&&comeco&&comeco>desde?comeco:desde,historicoEstendido:anteriores>0,historicoCompleto:completo};
}

export function criarServicoAluno(){
 let dados=null,carregando=null,anteriores=0;
 // As janelas antigas do "Ver aulas anteriores" (passadas há mais de 91 dias) são lidas uma vez só.
 const dias=new Map(),recursosVistos=new Map(),janelasAntigas=new Map();
 const capacidades=Object.freeze({cancelamento:true,reservas:true,senha:true,interesse:true,conversa:true,automatico:true,configuracaoRecursos:false});
 // Categorias em que cada instrutor e veículo já apareceu para o aluno (aulas, consultas e propostas).
 const porCategoria=new Map();
 const anotar=(id,cat)=>{if(!id||!cat)return;const s=porCategoria.get(id)||new Set();s.add(cat);porCategoria.set(id,s);};
 const invalidar=()=>{dados=null;dias.clear();};
 const opcional=p=>p.then(v=>v,()=>null);

 async function carregar(){
  // 19/11/2026 (tarefa 18): o alunos/me sai junto com as outras leituras (nenhuma depende dele).
  const [aluno,contratacoes,listas,mensagens,acompanhamento]=await Promise.all([
   api.Get('alunos/me'),
   api.Get('contratacoes'),
   Promise.all(janelas(hojeBrasil(),anteriores).map((j,i)=>{
    if(i<2)return api.Get(api.ComParams('agendamentos',j));
    const chave=j.de+'|'+j.ate;if(janelasAntigas.has(chave))return janelasAntigas.get(chave);
    const lida=api.Get(api.ComParams('agendamentos',j));janelasAntigas.set(chave,lida);lida.catch(()=>janelasAntigas.delete(chave));return lida;})),
   opcional(api.Get(api.ComParams('alunos/me/mensagens',{pagina:1,tamanho:100}))),
   opcional(api.Get('alunos/me/acompanhamento'))]);
  const porId=new Map();for(const a of listas.flat())porId.set(a.id,a);
  const aulas=[...porId.values()];
  const ids=[...new Set(aulas.map(a=>a.solicitacaoMedica?.id).filter(Boolean))];
  const solicitacoes={};
  for(const [i,s] of (await Promise.all(ids.map(id=>opcional(api.Get('solicitacoes-medicas/'+id))))).entries())if(s)solicitacoes[ids[i]]=adaptarSolicitacao(s,aluno.id);
  // 04/12/2026 (tarefa 19): a unidade nova entra no catálogo antes de as telas montarem as listas de unidades.
  registrarUnidadesDaApi(unidadesDoAlunoNaApi(aluno,aulas,mensagens||[]));
  const novo=adaptarDadosAluno(aluno,contratacoes||[],aulas,{mensagens:mensagens||[],acompanhamento,solicitacoes});
  for(const r of recursosVistos.values())if(!novo.registros.some(x=>x.id===r.id))novo.registros.push(r);
  Object.assign(novo,situacaoDoHistorico({anteriores,comeco:comecoDoHistorico(contratacoes,aulas),ultimaVazia:!(listas.at(-1)||[]).length}));
  dados=novo;return dados;
 }
 const dadosAlunoLocal=async()=>dados||(carregando??=carregar().finally(()=>{carregando=null;}));

 function lembrar(r){recursosVistos.set(r.id,r);if(dados&&!dados.registros.some(x=>x.id===r.id))dados.registros.push(r);}

 // Calendário: um dias-disponiveis por mês e categoria, em cache até reservar ou cancelar.
 async function diaDoCalendario(cat,data){
  const chave=cat+'|'+data.slice(0,7);
  if(!dias.has(chave))dias.set(chave,api.Get(api.ComParams('agendamentos/dias-disponiveis',{categoria:NUMERO[cat],mes:data.slice(0,7)})).catch(()=>({dias:[]})));
  return (await dias.get(chave)).dias?.find(d=>String(d.data).slice(0,10)===data);
 }
 async function disponibilidadeLocal({categoria:cat,data}){
  if(!NUMERO[cat]||!data)return [];
  const dia=await diaDoCalendario(cat,data);
  return dia&&!dia.fechado&&dia.temHorario?[{data}]:[];
 }
 // Por que o dia fecha na API (feriado, dia bloqueado pelo Master); vazio quando abre.
 async function motivoFechamentoDoDia({categoria:cat,data}){return NUMERO[cat]&&data?(await diaDoCalendario(cat,data))?.motivo||'':'';}

 // Horários do dia com os pares instrutor × veículo livres (incluirMotoristas). O horário ocupado por outro aluno
 // (motivo "ocupado") vem sem pares, para o "Tenho interesse"; passado e aula própria no horário ficam de fora.
 // 22/11/2026 (tarefa 4): o reagendamento manda a contratação da aula, para a consulta não exigir saldo (a aula já conta nele).
 async function consultarRecursosLocal({categoria:cat,data,contratacaoId}){
  const vazio={horarios:[],contagem:{instrutores:0,veiculos:0},permiteAgendar:true};
  if(!data)return {...vazio,mensagem:'Escolha uma data no calendário para consultar os horários.'};
  let r;
  try{r=await api.Get(api.ComParams('agendamentos/horarios-disponiveis',{categoria:NUMERO[cat],data,incluirMotoristas:true,contratacaoId:contratacaoId||undefined}));}
  catch(e){if(e?.status===400||e?.status===404){const motivo=textoErro(e);return {...vazio,mensagem:motivo,permiteAgendar:false,motivoElegibilidade:motivo};}throw comoErro(e);}
  const instrutores=new Set(),veiculos=new Set();
  const horarios=(r.horarios||[]).map(h=>{
   const hora=String(h.horario).slice(0,5),fim=String(h.dataHoraFim).slice(11,16);
   if(h.disponivel===false)return motivoIndisponivel(h)==='ocupado'?{hora,fim,inicio:h.dataHoraInicio,pares:[],ocupado:true,interesseId:h.interesseId??null}:null;
   const pares=[];
   // O carro segue o cadastro do aluno: quem é manual só vê carro manual e os instrutores dele; o automático, idem.
   const cambioDoAluno=cat==='B'?dados?.aluno?.tipoCambio:null;
   for(const m of h.motoristas||[]){
    const doCadastro=(m.veiculos||[]).filter(v=>{const tipo=CAMBIO[numero(v.tipoCambio)];return !cambioDoAluno||!tipo||tipo===cambioDoAluno;});
    if(m.veiculos?.length&&!doCadastro.length)continue;
    lembrar({id:m.motoristaId,tipo:'instrutor',nome:m.nome});anotar(m.motoristaId,cat);instrutores.add(m.motoristaId);
    for(const v of doCadastro){const tipoCambio=CAMBIO[numero(v.tipoCambio)]??null;lembrar({id:v.veiculoId,tipo:'veiculo',nome:nomeDoVeiculo(v.modelo,v.placa)||'Veículo',modelo:v.modelo,placa:v.placa,documento:v.placa,tipoCambio});anotar(v.veiculoId,cat);veiculos.add(v.veiculoId);pares.push({instrutorId:m.motoristaId,veiculoId:v.veiculoId,...(tipoCambio?{tipoCambio}:{})});}
   }
   return {hora,fim,inicio:h.dataHoraInicio,pares};
  }).filter(h=>h&&(h.ocupado||h.pares.length));
  const mensagem=r.fechado?'Não há expediente nesta data.':horarios.some(h=>!h.ocupado)?'':'Nenhum horário com instrutor e veículo livres nesta data.';
  // 04/12/2026 (pontos de encontro): o ponto de carro do dia (r.local) completa a unidade nova, que veio só com o nome.
  if(cat==='B'&&r.local)completarUnidadeNovaComLocal(dados?.aluno?.unidadeCarro||dados?.aluno?.unidade,r.local);
  return {horarios,contagem:{instrutores:instrutores.size,veiculos:veiculos.size},mensagem,permiteAgendar:true,unidade:r.unidade,local:r.local};
 }

 // POST /api/agendamentos em lote (tudo ou nada), com o operacaoId como Idempotency-Key.
 // 06/12/2026 (5.7 do Adriano): a aula da proposta do automático leva a unidade dela (unidadeId); a do manual não tem.
 async function reservarAulasLocais(pedido){
  const n=NUMERO[pedido.categoria];
  if(!n||!Array.isArray(pedido.aulas)||!pedido.aulas.length)throw new Error('Seleção de aulas inválida.');
  let resposta;
  try{resposta=await api.Post('agendamentos',{categoria:n,aulas:pedido.aulas.map(x=>({dataHoraInicio:x.data+'T'+x.hora+':00',categoria:n,motoristaId:x.instrutorId,veiculoId:x.veiculoId,...(x.unidadeId?{unidadeId:x.unidadeId}:{})}))},{cabecalhos:{'Idempotency-Key':pedido.operacaoId||chaveOperacao()}});}
  catch(e){invalidar();throw comoErro(e);}
  invalidar();const novo=await dadosAlunoLocal(),ids=resposta?.ids||[];
  const salvas=ids.map(id=>novo.aulas.find(a=>a.id===id)).filter(Boolean);
  return salvas.length?salvas:pedido.aulas.map((x,i)=>({id:ids[i],categoria:pedido.categoria,inicio:x.data+'T'+x.hora+':00-03:00',fim:null,status:1,instrutor:x.instrutorId,veiculo:x.veiculoId,unidade:''}));
 }

 async function cancelarReservaLocal(id,motivo,{aceitarConsequencias=false}={}){
  const m=identificarMotivo(motivo);if(!m)throw new Error('Selecione o motivo do cancelamento para continuar.');
  try{await api.Post('agendamentos/'+id+'/cancelar',{motivoCancelamentoId:MOTIVOS_CANCELAMENTO.indexOf(m)+1,motivo:m.nome,aceitarConsequencias:aceitarConsequencias===true},{cabecalhos:{'Idempotency-Key':chaveOperacao()}});}
  catch(e){throw comoErro(e);}finally{invalidar();}
 }

 async function solicitarCancelamentoMedico({aulaId,arquivo,observacoes='',operacaoId}){
  const corpo=new FormData();corpo.append('arquivo',arquivo,arquivo?.name||'atestado');if(observacoes)corpo.append('observacoes',observacoes);
  try{return adaptarSolicitacao(await api.Post('agendamentos/'+aulaId+'/atestado',corpo,{cabecalhos:{'Idempotency-Key':operacaoId||chaveOperacao()}}),dados?.aluno?.id);}
  catch(e){throw comoErro(e);}finally{invalidar();}
 }

 // Interesse num horário ocupado: a Recepção vê quando o horário vaga e liga para remarcar.
 async function marcarInteresse({categoria:cat,data,hora}){
  if(!NUMERO[cat]||!data||!hora)throw new Error('Escolha a categoria, a data e o horário.');
  try{return adaptarInteresse(await api.Post('alunos/me/interesses-antecipacao',{categoria:NUMERO[cat],dataHoraInicio:data+'T'+hora+':00'},{cabecalhos:{'Idempotency-Key':chaveOperacao()}}));}
  catch(e){throw comoErro(e);}
 }
 async function desmarcarInteresse(id){try{await api.Delete('alunos/me/interesses-antecipacao/'+id);}catch(e){throw comoErro(e);}}
 async function listarInteresses(){
  try{const r=await api.Get('alunos/me/interesses-antecipacao');return (Array.isArray(r)?r:r?.itens||[]).map(adaptarInteresse).sort((a,b)=>String(a.inicio).localeCompare(String(b.inicio)));}
  catch(e){throw comoErro(e);}
 }

 // Agendamento automático (F13): a proposta dos próximos 90 dias só lê; a reserva é o reservarAulasLocais.
 async function buscarAgendamentoAutomatico(p){
  let r;try{r=await api.Post('agendamentos/automatico',corpoPreferenciasAutomaticas(p));}catch(e){throw comoErro(e);}
  const proposta=adaptarPropostaAutomatica(r,(await dadosAlunoLocal()).aluno);
  for(const a of proposta.aulas){
   lembrar({id:a.instrutorId,tipo:'instrutor',nome:a.instrutor});lembrar({id:a.veiculoId,tipo:'veiculo',nome:a.veiculo,placa:a.placa,documento:a.placa});
   anotar(a.instrutorId,proposta.categoria);anotar(a.veiculoId,proposta.categoria);
  }
  return proposta;
 }
 async function salvarPreferenciasAutomaticas(p){
  try{await api.Put('alunos/me/preferencias-automaticas',corpoPreferenciasAutomaticas(p));}catch(e){throw comoErro(e);}finally{invalidar();}
 }
 // Instrutores e veículos para marcar como preferidos: os que o aluno já teve ou viu livres na categoria (a API não
 // lista a frota para o aluno). Carro com câmbio diferente do da matrícula fica de fora.
 function recursosAutomaticos(cat){
  if(!dados)return [];
  for(const a of dados.aulas){anotar(a.instrutorId,a.categoria);anotar(a.veiculoId,a.categoria);}
  const cambio=dados.aluno?.tipoCambio;
  return dados.registros.filter(r=>['instrutor','veiculo'].includes(r.tipo)&&porCategoria.get(r.id)?.has(cat)&&!(cat==='B'&&r.tipo==='veiculo'&&r.tipoCambio&&cambio&&r.tipoCambio!==cambio))
   .sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR'));
 }

 // Fase 8: o horário do chat, o pedido de mais aulas e a avaliação pós-aula.
 const atendimento=async autoescolaId=>{try{return await api.Get('alunos/me/atendimento/'+autoescolaId);}catch(e){throw comoErro(e);}};
 const pedirMaisAulas=async()=>{try{return await api.Post('alunos/me/pedidos-aulas',{});}catch(e){throw comoErro(e);}};
 const avaliacoesPendentes=async()=>{try{return await api.Get('alunos/me/avaliacoes-pendentes');}catch(e){throw comoErro(e);}};
 const avaliarAula=async(id,d)=>{try{return await api.Post('alunos/me/aulas/'+id+'/avaliacao',d);}catch(e){throw comoErro(e);}};
 // 24/11/2026: o pedido de liberação para agendar (depois da aprovação na teórica).
 const solicitarLiberacao=async()=>{try{await api.Post('alunos/me/liberacao-agendamento',{});invalidar();}catch(e){throw comoErro(e);}};
 return {capacidades,atendimento,pedirMaisAulas,avaliacoesPendentes,avaliarAula,solicitarLiberacao,carregar:()=>{invalidar();return dadosAlunoLocal();},dadosAlunoLocal,
  registros:async()=>(await dadosAlunoLocal()).registros,sair,
  // 14/12/2026 (rodada da agIA, seção 8): Minhas aulas. "Ver aulas anteriores" (mais 92 dias de histórico, que ficam
  // nas próximas leituras; sem mais histórico, historicoCompleto e nenhuma leitura a mais). A faixa da agIA usa o
  // consultarAntecipacao da página Antecipar aulas (feature/agia-antecipacao, com o adaptarAntecipacao): até ela entrar,
  // o serviço não tem a consulta e a faixa não aparece (o link dela levaria a uma página que ainda não existe).
  carregarAulasAnteriores:async()=>{if(dados?.historicoCompleto)return dados;anteriores++;invalidar();try{return await dadosAlunoLocal();}catch(e){anteriores--;throw comoErro(e);}},
  consultarHistorico:async id=>(await api.Get('agendamentos/'+id)).historico||[],
  disponibilidadeLocal,motivoFechamentoDoDia,consultarRecursosLocal,reservarAulasLocais,cancelarReservaLocal,solicitarCancelamentoMedico,
  consultarPoliticaCancelamento:id=>api.Get('agendamentos/'+id+'/politica-cancelamento'),
  // 18/11/2026: "Reagendar aula" (Minhas aulas). 22/11/2026 (tarefa 4): a mesma aula muda de data e horário, no par livre
  // escolhido, dentro do prazo. Devolve {agendamentoId, dataHoraInicio, aguardandoAceite}.
  reagendarAula:async(id,{data,hora,instrutorId,veiculoId},chave)=>{try{return await api.Post('agendamentos/'+id+'/reagendar',{dataHoraInicio:data+'T'+hora+':00',motoristaId:instrutorId,veiculoId},{cabecalhos:{'Idempotency-Key':chave||chaveOperacao()}});}catch(e){throw comoErro(e);}finally{invalidar();}},
  documentoMedico:async id=>{try{return await api.Get('solicitacoes-medicas/'+id+'/documento',{binario:true});}catch(e){throw comoErro(e);}},
  metadadosDocumentoMedico:id=>api.Get('solicitacoes-medicas/'+id+'/documento/metadados'),
  alterarSenhaLocal:async({atual,nova})=>{try{await api.Put('usuarios/me/senha',{senhaAtual:atual,novaSenha:nova});}catch(e){throw comoErro(e);}},
  politicaSenhaLocal:{minimo:4,maximo:100},
  marcarInteresse,desmarcarInteresse,listarInteresses,
  ofertaAntecipacao:async id=>{try{return await api.Get('alunos/me/ofertas-antecipacao/'+id);}catch(e){throw comoErro(e);}},
  responderOferta:async(id,acao,aulaAnteriorId,chave)=>{try{return await api.Post('alunos/me/ofertas-antecipacao/'+id+'/resposta',{acao,aulaAnteriorId:aulaAnteriorId||null},{cabecalhos:{'Idempotency-Key':chave}});}catch(e){throw comoErro(e);}finally{invalidar();}},
  consultarAvisos:async filtro=>{try{const r=await api.Get(api.ComParams('alunos/me/mensagens',filtro),{comTotal:true});return {...r,itens:r.itens.map(m=>({...m,unidade:nomeDe(m.unidade),remetente:nomeDe(m.remetente)||MARCA}))};}catch(e){throw comoErro(e);}},
  // 18/11/2026 (pedido do usuário): avisos ainda não lidos (resultado do atestado = tipo 4, aula cancelada pela
  // autoescola, ofertas), para o número no item "Minhas aulas" e nas abas "Avisos e ofertas" e "Atestados médicos".
  avisosNaoLidos:async()=>{const r=await api.Get(api.ComParams('alunos/me/mensagens',{lidas:false,pagina:1,tamanho:100}));return (Array.isArray(r)?r:r?.itens||[]).filter(m=>!m.lidaEm).map(m=>({id:m.id,tipo:Number(m.tipo?.valor??m.tipo)||0,atualizadoEm:m.atualizadoEm||null}));},
  marcarMensagemLida:async id=>{try{await api.Post('alunos/me/mensagens/'+id+'/leitura');}catch(e){throw comoErro(e);}finally{invalidar();}},
  // Conversa com a Recepção (uma por autoescola em que o aluno tem matrícula), separada dos avisos.
  conversas:async()=>{try{return (await api.Get('alunos/me/conversas')||[]).map(adaptarConversaAluno);}catch(e){throw comoErro(e);}},
  mensagensConversa:async autoescolaId=>{try{return (await api.Get(api.ComParams('alunos/me/conversas/'+autoescolaId+'/mensagens',{tamanho:100}))||[]).map(adaptarMensagemConversa);}catch(e){throw comoErro(e);}},
  enviarMensagemRecepcao:async(autoescolaId,texto,chave)=>{
   const t=String(texto??'').trim();if(!t||t.length>2000)throw new Error('Mensagem deve ter entre 1 e 2000 caracteres.');
   try{return adaptarMensagemConversa(await api.Post('alunos/me/conversas/'+autoescolaId+'/mensagens',{texto:t},{cabecalhos:{'Idempotency-Key':chave||chaveOperacao()}}));}catch(e){throw comoErro(e);}
  },
  marcarConversaLida:async autoescolaId=>{try{await api.Post('alunos/me/conversas/'+autoescolaId+'/leitura');}catch(e){throw comoErro(e);}},
  // Conversas que a Gerência ou o Master começaram com o aluno (09/11/2026).
  chatResumo:async()=>{try{return await api.Get('alunos/me/chat/resumo');}catch(e){throw comoErro(e);}},
  chatConversa:async id=>{try{return (await api.Get('alunos/me/chat/conversas/'+id))||[];}catch(e){throw comoErro(e);}},
  chatEnviar:async(id,texto)=>{const t=String(texto??'').trim();if(!t||t.length>2000)throw new Error('Mensagem deve ter entre 1 e 2000 caracteres.');try{return await api.Post('alunos/me/chat/conversas/'+id+'/mensagens',{texto:t});}catch(e){throw comoErro(e);}},
  chatLer:async id=>{try{await api.Post('alunos/me/chat/conversas/'+id+'/leitura');}catch(e){throw comoErro(e);}},
  // Sino e item Mensagens: somente os avisos ainda não lidos.
  // 09/11/2026: a página Mensagens é só o chat; o número do menu soma as não lidas da Recepção e da Gerência.
  totalNaoLidas:async()=>{const [recepcao,diretas]=await Promise.all([opcional(api.Get('alunos/me/conversas/nao-lidas')),opcional(api.Get('alunos/me/chat/resumo'))]);return (Number(recepcao?.total??recepcao)||0)+(Number(diretas?.naoLidas)||0);},
  // 14/12/2026 (rodada da agIA, seção 7): a página Antecipar aulas. O aceite move a mesma aula (aulaId: a escolhida; sem
  // ela, a sugerida) e devolve {agendamentoId, dataHoraInicio, aguardandoAceite}; a recusa guarda o horário (204). Os dias
  // e horários são os do "Quero adiantar minhas aulas" (o mesmo pedido).
  consultarAntecipacao:async()=>{try{return adaptarAntecipacao(await api.Get('alunos/me/antecipacao'));}catch(e){throw comoErro(e);}},
  aceitarAntecipacao:async(o,aulaId,chave)=>{try{return await api.Post('alunos/me/antecipacao/aceite',{...corpoOportunidade(o),motoristaId:o.instrutorId,veiculoId:o.veiculoId,unidadeId:o.unidadeId||null,aulaId:aulaId||null},{cabecalhos:{'Idempotency-Key':chave||chaveOperacao()}});}catch(e){throw comoErro(e);}finally{invalidar();}},
  recusarAntecipacao:async o=>{try{await api.Post('alunos/me/antecipacao/recusa',corpoOportunidade(o));}catch(e){throw comoErro(e);}},
  salvarDisponibilidade:async({diasDaSemana,horarios})=>{try{return await api.Post('alunos/me/pedido-adiantamento',{diasDaSemana,horarios});}catch(e){throw comoErro(e);}},
  // Agendamento automático: F13 (D19).
  buscarAgendamentoAutomatico,salvarPreferenciasAutomaticas,recursosAutomaticos};
}
