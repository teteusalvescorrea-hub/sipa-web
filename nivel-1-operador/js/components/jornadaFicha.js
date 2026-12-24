// 14/12/2026 (rodada da agIA, seções 3 e 3.1, prévia "Jornada do aluno" aprovada): a aba "Jornada" da ficha. Tudo vem da
// jornada da API (GET alunos/{id} → Jornada, com os textos da equipe): o stepper por fase, o bloco da liberação e as
// etapas de cada fase. Os botões (habilitar e revogar) são os da ficha, passados por quem monta a aba.
import {el} from './uiOperador.js';
import {MARCA} from '../../../shared/js/marca.js';
import {fasesDaJornada,situacaoDaFase,contagemDaJornada,etapaDaJornada,dataDaEtapa} from '../../../shared/js/jornada.js';
import {dataBrasilia,horaBrasilia} from '../../../shared/js/calendario.js';
import {situacaoLiberacaoDoAluno,faltaParaHabilitar} from '../dominioOperador.js';

// Os selos da prévia: o texto é a situação da API (Aguardando e Atenção quando ela não tem uma).
const CLASSE_DO_ESTADO=Object.freeze({concluida:'ok',atual:'pendente',pendente:'pendente',aguardando:'neutro',alerta:'erro',dispensada:'na'});
function seloDaEtapa(e){
 const texto=e.tela==='aguardando'&&e.chave!=='liberacao'?'Aguardando':e.situacao||(e.tela==='alerta'?'Atenção':e.tela==='dispensada'?'Não se aplica':e.tela==='concluida'?'Concluída':'Pendente');
 const s=el('span',texto,'op-badge op-selo-'+CLASSE_DO_ESTADO[e.tela]);s.dataset.opSeloEtapa=e.tela;return s;
}
const quando=v=>v?dataBrasilia(v)+' às '+horaBrasilia(v):'';

// O stepper por fase: feito, atual (a fase com a etapa atual da API), falhou (alerta), pendente ou na (tracejado).
function stepper(fases){
 const ol=el('ol',undefined,'op-passos op-jornada-fases');ol.setAttribute('aria-label','Fases até a habilitação');
 let n=0;
 for(const f of fases){
  const estado=situacaoDaFase(f),conta=f.etapas.filter(e=>e.estado!=='nao-se-aplica'&&!e.informativa),ok=conta.filter(e=>e.estado==='concluida').length,alerta=conta.find(e=>e.estado==='alerta'),atual=conta.find(e=>e.estado==='atual');
  const detalhe=estado==='na'?(f.etapas.every(e=>e.situacao&&/^Dispensad/.test(e.situacao))?'Dispensada':'Não se aplica')
   :estado==='falhou'?alerta.titulo+': '+(alerta.situacao||'Atenção'):estado==='atual'&&atual?'Agora: '+atual.titulo:ok+' de '+conta.length+' concluídas';
  n++;const li=el('li',undefined,'op-passo op-passo-'+(estado==='na'?'pendente op-passo-na':estado)),marca=el('span',estado==='feito'?'✓':estado==='falhou'?'✕':estado==='na'?'–':String(n),'op-passo-marca'),texto=el('div',undefined,'op-passo-texto');
  marca.setAttribute('aria-hidden','true');texto.append(el('strong',f.titulo));
  if(estado==='atual'||estado==='falhou')texto.append(el('small',detalhe));else li.title=detalhe;
  li.dataset.opFase=f.id;li.setAttribute('aria-label',f.titulo+': '+detalhe);if(estado==='atual')li.setAttribute('aria-current','step');
  li.append(marca,texto);ol.append(li);
 }
 return ol;
}

// Os requisitos da liberação em chips (sim, não ou dispensado), com a situação de cada etapa.
const REQUISITOS=['documentacao','contrato','exames','psicologica','prova_teorica','ladv'];
function requisitos(etapas){
 const ul=el('ul',undefined,'op-jornada-reqs');ul.setAttribute('aria-label','Requisitos da liberação');
 for(const chave of REQUISITOS){const e=etapaDaJornada(etapas,chave);if(!e)continue;
  const li=el('li',e.titulo+': '+(e.situacao||(e.estado==='concluida'?'Concluída':'Pendente')),'op-jornada-req');li.dataset.ok=e.estado==='concluida'?'sim':e.estado==='nao-se-aplica'?'dispensado':'nao';ul.append(li);}
 return ul;
}

// 14/12/2026 (revisão): o "Histórico da liberação" da prévia, montado com o histórico da ficha (GET alunos/{id}/historico,
// a.historico). A API registra cada alteração da matrícula com os campos que mudaram e a justificativa da transação: a
// liberação preenche AGENDAMENTO_LIBERADO_EM (justificativa "Situação anterior: …"), a revogação o esvazia e o pedido do
// aluno preenche LIBERACAO_SOLICITADA_EM. Do mais antigo ao mais novo.
const campoDoHistorico=(h,campo)=>(Array.isArray(h?.dados)?h.dados:[]).find(d=>String(d?.campo||'').toUpperCase()===campo)||null;
export function eventosDaLiberacao(historico){
 const ev=[];
 for(const h of Array.isArray(historico)?historico:[]){
  const lib=campoDoHistorico(h,'AGENDAMENTO_LIBERADO_EM'),ped=campoDoHistorico(h,'LIBERACAO_SOLICITADA_EM'),por=h.responsavel&&h.responsavel!=='Sistema'?h.responsavel:'';
  if(lib&&!lib.antes&&lib.depois)ev.push({tipo:'liberado',titulo:'Agendamento liberado',em:h.em,por,justificativa:h.justificativa||''});
  else if(lib&&lib.antes&&!lib.depois)ev.push({tipo:'revogado',titulo:'Liberação revogada',em:h.em,por,justificativa:h.justificativa||''});
  else if(ped&&!ped.antes&&ped.depois)ev.push({tipo:'pedido',titulo:'Liberação solicitada',em:h.em,por:'',justificativa:''});
 }
 return ev.sort((x,y)=>String(x.em).localeCompare(String(y.em)));
}
// A situação anterior gravada na liberação ("Situação anterior: Pedido, pedido em 20/10 09:30.").
const situacaoAnterior=ev=>String(ev?.justificativa||'').replace(/^Situação anterior:\s*/,'').replace(/\.$/,'');
function historicoDaLiberacao(eventos){
 const d=el('details',undefined,'op-jornada-lib-hist');d.dataset.opHistoricoLiberacao='';d.append(el('summary','Histórico da liberação'));
 const ol=el('ol');
 for(const e of eventos){const li=el('li');li.dataset.opEventoLiberacao=e.tipo;li.append(el('strong',e.titulo),' · '+quando(e.em));
  const detalhe=e.tipo==='pedido'?'Pelo aluno':e.tipo==='liberado'?[e.por&&'Por '+e.por,e.justificativa].filter(Boolean).join(' · '):[e.justificativa&&'Justificativa: '+e.justificativa,e.por&&'Por '+e.por].filter(Boolean).join(' · ');
  if(detalhe)li.append(el('small',detalhe));ol.append(li);}
 d.append(ol);return d;
}

function blocoLiberacao(a,etapas,{acoes=[],podeRevogar=true}={}){
 const c=a.contrato||{},sit=situacaoLiberacaoDoAluno(a),etapa=etapaDaJornada(etapas,'liberacao'),eventos=eventosDaLiberacao(a.historico);
 const bloco=el('section',undefined,'op-ficha-bloco op-jornada-liberacao');bloco.dataset.opJornadaLiberacao=sit?String(sit.id):'';
 const topo=el('div',undefined,'op-jornada-liberacao-topo');topo.append(el('h4','Habilitar agendamento de aulas'));
 if(sit){const s=el('span',sit.rotulo,'op-badge op-selo-'+(sit.classe||'neutro'));s.dataset.opSituacaoLiberacao=String(sit.id);topo.append(s);}
 else if(etapa?.situacao)topo.append(el('span',etapa.situacao,'op-badge op-selo-neutro'));
 bloco.append(topo);
 const pedido=c.liberacaoSolicitadaEm?'Pedido do aluno em '+(quando(c.liberacaoSolicitadaEm)||dataDaEtapa(etapa?.data)):'';
 if(sit?.id===4||(!sit&&etapa?.estado==='concluida')){
  // Liberação da migração: sem quem liberou e com o detalhe "Na migração em …" da API (JornadaHelper; sem campo próprio,
  // api_pendente). Nenhum aviso foi enviado ao aluno nesse caso.
  const migracao=!c.agendamentoLiberadoPor&&/^Na migração/.test(etapa?.detalhe||''),dia=quando(c.agendamentoLiberadoEm)||dataDaEtapa(etapa?.data);
  const diaDaMigracao=dataDaEtapa(etapa?.data)||(c.agendamentoLiberadoEm?dataBrasilia(c.agendamentoLiberadoEm):'');
  const texto=el('p',migracao?'Liberado na migração'+(diaDaMigracao?' em '+diaDaMigracao:'')+'. O aluno já tinha aula agendada.':'A '+MARCA+' liberou o agendamento e avisou o aluno.');
  texto.dataset.opLiberacaoTexto=migracao?'migracao':'equipe';bloco.append(texto);
  const ultima=[...eventos].reverse().find(e=>e.tipo==='liberado');
  const dl=el('dl',undefined,'op-fields op-ficha-campos');
  const campos=[['Liberado por',c.agendamentoLiberadoPor||(migracao?'Migração':'')],['Quando',dia],['Situação anterior',migracao?'':situacaoAnterior(ultima)],['Origem',migracao?'Migração':c.agendamentoLiberadoPor?'Equipe':'']];
  for(const [k,v] of campos){if(!v)continue;const d=el('div');d.append(el('dt',k),el('dd',v));dl.append(d);}
  if(dl.childElementCount)bloco.append(dl);else if(etapa?.detalhe)bloco.append(el('p',etapa.detalhe,'op-help'));
  if(!podeRevogar){const nota=el('p','Revogação: só Gerência e Master, com justificativa.','op-help');nota.dataset.opNotaRevogacao='';bloco.append(nota);}
 }else if(sit?.id===2||sit?.id===3){
  bloco.append(el('p','A '+MARCA+' conferiu os requisitos. O aluno já pode ser liberado.'),el('p',pedido||'O aluno ainda não pediu. Não é preciso esperar o pedido.','op-help'),requisitos(etapas));
 }else{
  const falta=faltaDaLiberacao(a);
  bloco.append(el('p','A '+MARCA+' identificou pendências para liberar o agendamento.'));
  if(falta){const p=el('p',falta,'op-jornada-falta');p.dataset.opPendencias='';bloco.append(p);}
  if(pedido)bloco.append(el('p',pedido+'. O pedido fica guardado.','op-help'));
  bloco.append(requisitos(etapas));
 }
 if(acoes.length){const barra=el('div',undefined,'op-ficha-acoes-notas');barra.append(...acoes);bloco.append(barra);}
 if(eventos.length)bloco.append(historicoDaLiberacao(eventos));
 return bloco;
}

// O "Falta: …" da liberação: o da etapa da API (na voz da agIA, sem setor) e, sem ele, o das pendências do aluno.
// Depende do texto da API começar com "Falta" (sem lista estruturada das faltas: api_pendente).
export function faltaDaLiberacao(a){
 const etapa=etapaDaJornada(Array.isArray(a?.jornada)?a.jornada:[],'liberacao');
 return etapa?.detalhe&&/^Falta/.test(etapa.detalhe)?etapa.detalhe:situacaoLiberacaoDoAluno(a)?faltaParaHabilitar(a):etapa?.detalhe||'';
}

// 14/12/2026 (revisão, prévia "Jornada do aluno"): a faixa da liberação na aba Aulas, na voz da agIA. O bloqueio da API
// (motivoBloqueio) vem antes; sem liberação, "Agendamento bloqueado" com o que falta (Não elegível) ou "Aguardando
// liberação" com o botão de habilitar. Com a chave TodosOsCaminhos, o balcão também exige a liberação.
// tipo: bloqueada, aguardando ou null (liberado: quem monta a aba decide entre saldo e sem saldo).
export function faixaDaLiberacao(a,{motivoBloqueio=''}={}){
 const c=a?.contrato||{};
 if(motivoBloqueio)return {tipo:'bloqueada',titulo:'Agendamento bloqueado',texto:motivoBloqueio};
 if(!a?.contrato||c.agendamentoLiberadoEm)return null;
 // O botão continua (desabilitado, com o que falta no título), como antes.
 if(situacaoLiberacaoDoAluno(a)?.id===1)return {tipo:'bloqueada',titulo:'Agendamento bloqueado',habilitar:true,texto:faltaDaLiberacao(a)};
 return {tipo:'aguardando',titulo:'Aguardando liberação para agendar',habilitar:true,
  texto:(c.liberacaoSolicitadaEm?'O aluno pediu a liberação em '+quando(c.liberacaoSolicitadaEm)+'. ':'')+'A '+MARCA+' está aguardando a liberação para o aluno agendar as próprias aulas.'};
}

// A aba com que a ficha abre: a pedida; a Jornada só com a jornada da API (sem ela, o Cadastro).
export const temJornadaNaFicha=a=>Array.isArray(a?.jornada)&&a.jornada.length>0;
export const abaDaFicha=(aba,a)=>(aba||'jornada')==='jornada'&&!temJornadaNaFicha(a)?'cadastro':aba||'jornada';

export function montarAbaJornada(destino,a,{acoes=[],podeRevogar=true}={}){
 // 15/12/2026 (pedido do usuário): a LADV na Jornada diz só se a Recepção já enviou o documento (categoria LADV):
 // "LADV enviada" (verde) ou "LADV não enviada" (laranja). A dispensada e a que ainda aguarda (pendente) ficam como vieram da API.
 const etapas=(Array.isArray(a?.jornada)?a.jornada:[]).map(e=>e?.chave!=='ladv'||e.estado==='pendente'||/^Dispensad/.test(e.situacao||'')?e:a?.ladv?.arquivoId
  ?{...e,situacao:'LADV enviada',detalhe:'Documento enviado pela Recepção'+(a.ladv.arquivoEnviadoEm?' em '+dataBrasilia(a.ladv.arquivoEnviadoEm):'')+'.',telaForcada:'concluida'}
  :{...e,situacao:'LADV não enviada',detalhe:'Envie a LADV em "Enviar arquivo para o aluno".',telaForcada:'pendente'});
 const fases=fasesDaJornada(etapas),c=contagemDaJornada(etapas);
 const naoContam=etapas.filter(e=>e.estado==='nao-se-aplica'),dispensadas=naoContam.filter(e=>/^Dispensad/.test(e.situacao||'')).length,naoSeAplicam=naoContam.length-dispensadas;
 const secao=el('section',undefined,'op-jornada op-jornada-aba');secao.dataset.opJornada='api';
 const topo=el('div',undefined,'op-jornada-topo');
 topo.append(el('h3','Jornada até a habilitação'),el('p',[c.concluidas+' de '+c.total+' etapas concluídas',dispensadas?dispensadas+(dispensadas===1?' dispensada':' dispensadas'):'',naoSeAplicam?naoSeAplicam+(naoSeAplicam===1?' não se aplica':' não se aplicam'):''].filter(Boolean).join(' · ')));
 secao.append(topo,stepper(fases));
 const grade=el('div',undefined,'op-jornada-grade');
 for(const f of fases){
  const conta=f.etapas.filter(e=>e.estado!=='nao-se-aplica'&&!e.informativa),bloco=el('section',undefined,'op-jornada-fase');bloco.dataset.opFase=f.id;
  const cab=el('div',undefined,'op-jornada-fase-topo');cab.append(el('h4',f.titulo),el('span',conta.length?conta.filter(e=>(e.telaForcada||e.estado)==='concluida').length+' de '+conta.length:situacaoDaFase(f)==='na'&&f.etapas.every(e=>/^Dispensad/.test(e.situacao||''))?'Dispensada':'Não se aplica'));
  const ol=el('ol',undefined,'op-jornada-etapas');
  for(const e of f.etapas){
   const li=el('li',undefined,'op-jornada-etapa');li.dataset.estado=e.tela;li.dataset.opEtapa=e.chave;
   const marca=el('span',e.tela==='concluida'?'✓':e.tela==='alerta'?'!':e.tela==='dispensada'?'–':'','op-jornada-etapa-marca');marca.setAttribute('aria-hidden','true');
   const texto=el('div',undefined,'op-jornada-etapa-texto'),nome=el('strong',e.titulo);if(e.informativa)nome.append(el('span','Informativa','op-jornada-info'));
   texto.append(nome);if(e.detalhe&&e.tela!=='dispensada')texto.append(el('small',e.detalhe));else if(e.tela==='concluida'&&e.data&&!e.detalhe)texto.append(el('small','Em '+dataDaEtapa(e.data)));
   if(e.tela==='atual')li.setAttribute('aria-current','step');
   li.append(marca,texto,seloDaEtapa(e));ol.append(li);
  }
  bloco.append(cab,ol);grade.append(bloco);
 }
 destino.append(secao,blocoLiberacao(a,etapas,{acoes,podeRevogar}),grade);
 return secao;
}
