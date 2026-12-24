// Sua habilitação (Meu progresso): situação dos exames pela validade e das provas como etapas.
// Vale nos dois modos: os dados vêm de adaptarAcompanhamento (API) ou de acompanhamentoDaConta (laboratório).
import {MARCA} from '../../../shared/js/marca.js';
import {fasesDaJornada,etapaDaJornada,diaDoInstante,ETAPAS_INFORMATIVAS} from '../../../shared/js/jornada.js';
export const DIAS_AVISO_VALIDADE=30;
const PRATICAS=Object.freeze({praticaCarro:'Prática · Carro B',praticaMoto:'Prática · Moto A',praticaOnibus:'Prática · Ônibus D'});
const dia=d=>/^\d{4}-\d{2}-\d{2}/.test(String(d||''))?String(d).slice(0,10):'';
const diasEntre=(de,ate)=>Math.round((Date.parse(ate+'T12:00:00Z')-Date.parse(de+'T12:00:00Z'))/86400000);
export const diaMes=d=>dia(d)?dia(d).slice(8,10)+'/'+dia(d).slice(5,7):'';

// Selo do exame. tom: ok (verde), neutro (cinza) ou alerta (laranja); só o ícone e a borda do selo usam essa cor.
export function situacaoExame(exame,hoje){
 const s=exame?.situacao||'Não informado',validade=dia(exame?.validade),restam=validade&&dia(hoje)?diasEntre(dia(hoje),validade):null;
 if(s==='Vencido'||(s==='Aprovado'&&restam!==null&&restam<0))return {chave:'vencido',rotulo:'Vencido',tom:'alerta',emDia:false};
 if(s==='Aprovado'&&restam!==null&&restam<DIAS_AVISO_VALIDADE)return {chave:'vencendo',rotulo:'Vence em breve',tom:'alerta',emDia:true};
 if(s==='Aprovado')return {chave:'aprovado',rotulo:'Aprovado',tom:'ok',emDia:true};
 if(s==='Reprovado')return {chave:'reprovado',rotulo:'Reprovado',tom:'alerta',emDia:false};
 if(s==='Não se aplica')return {chave:'dispensado',rotulo:'Não se aplica',tom:'neutro',emDia:true};
 return {chave:'pendente',rotulo:'Pendente',tom:'neutro',emDia:false};
}
// 07/12/2026 (rodada da agIA, B1, #11 e #12): "Exames médicos" = oftalmológico e médico, como a API
// (SituacaoDoAlunoHelper). O toxicológico é informativo e a avaliação psicológica é uma etapa à parte.
export const EXAMES_MEDICOS=Object.freeze(['oftalmologico','medico']);
export function resumoExames(exames,hoje){
 const lista=(exames||[]).filter(e=>EXAMES_MEDICOS.includes(e?.tipo)),emDia=lista.filter(e=>situacaoExame(e,hoje).emDia).length;
 return {emDia,total:lista.length,texto:emDia+' de '+lista.length+' exames médicos em dia'};
}

// Situação da prova pela última tentativa válida (cancelada ou arquivada não conta). estado: feito, atual, falhou ou pendente.
const resultado=t=>t.resultado||t.situacao;
function agendada(t){
 const hora=t.hora||(/T\d{2}:\d{2}/.test(String(t.data||''))?String(t.data).slice(11,16):'');
 return [diaMes(t.data)+(hora?' às '+hora:''),t.local].filter(Boolean).join(' · ');
}
export function situacaoProva(prova){
 const tentativas=[...(prova?.tentativas||[])].filter(t=>!t.arquivada&&resultado(t)!=='Cancelado').sort((a,b)=>(a.ordem||1)-(b.ordem||1));
 const aprovada=tentativas.find(t=>resultado(t)==='Aprovado');
 if(aprovada)return {estado:'feito',situacao:'Aprovado'+(diaMes(aprovada.data)?' em '+diaMes(aprovada.data):''),detalhe:''};
 const ultima=tentativas.at(-1),reprovada=tentativas.filter(t=>['Reprovado','Faltou'].includes(resultado(t))).at(-1);
 const proxima=ultima&&resultado(ultima)==='Agendado'?ultima:null;
 if(reprovada)return {estado:'falhou',situacao:(resultado(reprovada)==='Faltou'?'Faltou':'Reprovado')+' · '+(reprovada.ordem||1)+'ª tentativa',detalhe:proxima?'Nova prova: '+(agendada(proxima)||'data a definir'):''};
 if(proxima)return {estado:'atual',situacao:'Agendada'+(agendada(proxima)?' · '+agendada(proxima):''),detalhe:''};
 return {estado:'pendente',situacao:'Aguardando agendamento',detalhe:''};
}

// Etapas: Exames → Prova teórica → prática de cada categoria. A primeira etapa não concluída fica como a atual.
// 24/11/2026: a etapa da liberação para agendar. acao 'solicitar' = o aluno já pode pedir (aprovado na teórica).
export function etapaLiberacao(l){
 if(l?.liberadoEm)return {tipo:'liberacao',titulo:'Liberação para agendamento',estado:'feito',situacao:'Liberado'+(diaMes(l.liberadoEm)?' em '+diaMes(l.liberadoEm):''),detalhe:'Você já pode agendar suas aulas práticas.'};
 if(l?.solicitadaEm)return {tipo:'liberacao',titulo:'Liberação para agendamento',estado:'pendente',situacao:'Pedido enviado'+(diaMes(l.solicitadaEm)?' em '+diaMes(l.solicitadaEm):''),detalhe:'A '+MARCA+' avisa você quando o agendamento for liberado.'};
 if(l?.podeSolicitar)return {tipo:'liberacao',titulo:'Liberação para agendamento',estado:'pendente',situacao:'Disponível para pedir',detalhe:'Peça a liberação para agendar suas aulas práticas.',acao:'solicitar'};
 return {tipo:'liberacao',titulo:'Liberação para agendamento',estado:'pendente',situacao:'Depois da aprovação na prova teórica',detalhe:''};
}
export function etapasHabilitacao(acompanhamento,hoje){
 // 25/11/2026 (pedido do usuário): o toxicológico pode ser feito por último; não segura a etapa dos exames.
 const todos=acompanhamento?.exames||[],exames=todos.filter(e=>EXAMES_MEDICOS.includes(e.tipo)),resumo=resumoExames(exames,hoje);
 const toxico=todos.find(e=>e.tipo==='toxicologico'),toxicoFeito=toxico&&situacaoExame(toxico,hoje).emDia;
 const alerta=exames.some(e=>['vencido','reprovado'].includes(situacaoExame(e,hoje).chave));
 const etapas=[{tipo:'exames',titulo:'Exames médicos',estado:exames.length&&resumo.emDia===resumo.total?'feito':alerta?'falhou':'pendente',situacao:exames.length&&resumo.emDia===resumo.total?'Em dia':resumo.emDia+' de '+resumo.total+' em dia',detalhe:toxico&&!toxicoFeito?'O toxicológico pode ser feito depois.':''}];
 // 07/12/2026 (rodada da agIA, B1): a avaliação psicológica logo depois dos exames médicos, quando vem no acompanhamento.
 const psicologica=todos.find(e=>e.tipo==='psicologico');
 if(psicologica){const s=situacaoExame(psicologica,hoje);etapas.push({tipo:'psicologica',titulo:'Avaliação psicológica',estado:s.emDia?'feito':['vencido','reprovado'].includes(s.chave)?'falhou':'pendente',situacao:s.emDia?'Em dia':s.rotulo,detalhe:''});}
 for(const prova of acompanhamento?.provas||[]){etapas.push({tipo:prova.tipo,titulo:prova.tipo==='teorica'?'Prova teórica':PRATICAS[prova.tipo]||prova.nome||'Prova',...situacaoProva(prova)});
  // 24/11/2026 (pedido do usuário): depois da teórica, a liberação para agendar as aulas práticas.
  if(prova.tipo==='teorica'&&acompanhamento?.liberacao)etapas.push(etapaLiberacao(acompanhamento.liberacao));}
 const proxima=etapas.find(e=>e.estado!=='feito');if(proxima?.estado==='pendente')proxima.estado='atual';
 return etapas;
}

// 14/12/2026 (rodada da agIA, seções 3 e 3.1, prévia "Jornada do aluno" aprovada): "Sua jornada" lida da API
// (acompanhamento.jornadas, uma por matrícula ativa). Só traduz o estado e o texto de cada etapa para o aluno; as regras
// (o que está concluído, a etapa atual, o que falta para liberar) vêm prontas do JornadaHelper.
// estado na tela do aluno: feito, atual, pendente, aguardando, falhou ou dispensada.
const ESTADO_DO_ALUNO=Object.freeze({concluida:'feito',atual:'atual',pendente:'pendente',aguardando:'aguardando',alerta:'falhou',dispensada:'dispensada'});
const diaDe=diaDoInstante;
const frase=t=>{const s=String(t||'').trim();return !s||/[.!?]$/.test(s)?s:s+'.';};
// A etapa da liberação para o aluno: o pedido dele e se ele já pode pedir vêm da matrícula (GET alunos/me).
function liberacaoParaOAluno(e,l){
 if(e.estado==='concluida')return {estado:'feito',selo:e.situacao||'Liberado',detalhe:diaDe(e.data)?'Em '+diaDe(e.data):''};
 if(!l)return {estado:ESTADO_DO_ALUNO[e.tela],selo:e.situacao||'Pendente',detalhe:e.detalhe};
 const espera=e.tela==='atual'?'atual':'pendente';
 if(l.solicitadaEm)return {estado:espera,selo:'Pedido enviado',detalhe:diaDe(l.solicitadaEm)?'Em '+diaDe(l.solicitadaEm):''};
 if(l.podeSolicitar)return {estado:espera,selo:'Disponível para pedir',detalhe:''};
 return {estado:e.tela==='atual'?'atual':'aguardando',selo:e.tela==='atual'?'Você está aqui':'Aguardando',detalhe:'Você pode pedir depois da aprovação na prova teórica'};
}
function seloDoAluno(e){
 if(e.tela==='concluida')return e.chave==='conclusao'&&e.situacao?e.situacao:'Concluída';
 if(e.tela==='atual')return 'Você está aqui';
 if(e.tela==='aguardando')return 'Aguardando';
 if(e.tela==='alerta')return e.situacao||'Atenção';
 if(e.tela==='dispensada')return e.situacao||'Não se aplica';
 return 'Pendente';
}
export function fasesDoAluno(jornada){
 return fasesDaJornada(jornada?.etapas).map(f=>({...f,etapas:f.etapas.map(e=>{
  if(e.chave==='liberacao')return {chave:e.chave,titulo:e.titulo,informativa:e.informativa,...liberacaoParaOAluno(e,jornada?.liberacao)};
  return {chave:e.chave,titulo:e.titulo,informativa:e.informativa,estado:ESTADO_DO_ALUNO[e.tela]||'pendente',selo:seloDoAluno(e),detalhe:e.tela==='dispensada'?'':e.detalhe};
 })}));
}
const TRAVAS_DEPOIS_DA_LIBERACAO=Object.freeze(['cadastro','contrato','exames','psicologica','ladv']);
const alertaDaEtapa=e=>({tom:'alerta',titulo:e.titulo+': '+String(e.situacao||'atenção').toLocaleLowerCase('pt-BR')+'.',texto:[frase(e.detalhe),'Fale com a sua unidade pelo chat.'].filter(Boolean).join(' ')});
// O quadro "Próximo passo". tom: ok (verde), espera (laranja), alerta (vermelho) ou vazio (azul). pedir = mostra o botão.
export function proximoPassoDaJornada(jornada,{agendadas=0}={}){
 const etapas=jornada?.etapas||[],l=jornada?.liberacao,lib=etapaDaJornada(etapas,'liberacao'),fim=etapaDaJornada(etapas,'conclusao');
 const teorica=etapaDaJornada(etapas,'prova_teorica'),teoricaFeita=!teorica||['concluida','nao-se-aplica'].includes(teorica.estado);
 if(fim?.estado==='concluida')return {tom:'ok',titulo:'Sua jornada está concluída.',texto:''};
 // 14/12/2026 (revisão): liberado, mas com uma trava em alerta no caminho (contrato, exames, avaliação psicológica ou LADV
 // vencidos): o agendamento fica bloqueado, então o próximo passo é o alerta, não "Agendar aula".
 const trava=lib?.estado==='concluida'&&etapas.find(e=>e.estado==='alerta'&&TRAVAS_DEPOIS_DA_LIBERACAO.includes(e.chave));
 if(trava)return alertaDaEtapa(trava);
 if(lib?.estado==='concluida')return {tom:'ok',titulo:'Suas aulas práticas estão liberadas.',texto:agendadas?'Você tem '+agendadas+(agendadas===1?' aula agendada':' aulas agendadas')+'. Acompanhe em Minhas aulas.':'Escolha o dia e o horário em Agendar aula.'};
 if(l?.solicitadaEm)return {tom:'espera',titulo:'Seu pedido de liberação está com a '+MARCA+'.',texto:[frase(lib?.detalhe),'A '+MARCA+' avisa quando o agendamento for liberado.'].filter(Boolean).join(' ')};
 if(l?.podeSolicitar)return {tom:'',titulo:'Você já pode pedir a liberação das aulas práticas.',texto:lib?.detalhe?frase(lib.detalhe)+' A '+MARCA+' libera depois disso.':'',pedir:true};
 const prox=etapas.find(e=>e.estado==='alerta'&&!ETAPAS_INFORMATIVAS.includes(e.chave))||etapas.find(e=>e.estado==='atual');
 if(!prox)return null;
 const depois='Depois da aprovação, você já pode pedir a liberação das aulas práticas.';
 if(prox.chave==='prova_teorica')return prox.estado==='alerta'
  ?{tom:'espera',titulo:'Próximo passo: nova prova teórica.',texto:'A '+MARCA+' avisa quando a nova prova for agendada. '+depois}
  :{tom:'espera',titulo:'Próximo passo: prova teórica.',texto:[frase(prox.detalhe),depois].filter(Boolean).join(' ')};
 if(prox.estado==='alerta')return alertaDaEtapa(prox);
 return {tom:'espera',titulo:'Próximo passo: '+prox.titulo.toLocaleLowerCase('pt-BR')+'.',texto:teoricaFeita?frase(prox.detalhe):'Depois da aprovação na prova teórica, você pode pedir a liberação das aulas práticas.'};
}
// O aviso da agIA no topo do Meu progresso: liberado e ainda sem aula agendada ou feita (some com a primeira aula).
// 14/12/2026 (revisão): na liberação da migração nenhuma mensagem foi enviada, e a prévia não mostra o aviso. Só aparece
// quando a API diz que a liberação não foi da migração (liberadoNaMigracao === false, D-13); sem o campo, não aparece.
export const avisoDeLiberacao=(jornadas,{agendadas=0,realizadas=0}={})=>agendadas||realizadas?null:(jornadas||[]).map(j=>j.liberacao).find(l=>l?.liberadoEm&&l.liberadoNaMigracao===false)||null;
export const jornadaDispensada=j=>['exames','psicologica'].every(c=>etapaDaJornada(j?.etapas,c)?.estado==='nao-se-aplica');

// 04/12/2026 (tarefa 13): no Meu progresso, o "Agendamento da prova" mostra só as provas de hoje em diante (hoje =
// hojeBrasil(), fuso America/Sao_Paulo), da mais próxima à mais distante; com mais de uma, a primeira vem com proxima.
// As passadas continuam em "Meus documentos". Sem data (tentativa sem dia marcado), fica no fim, sem destaque.
const TITULO_DATA_PROVA=/^Agendamento da prova · (\d{2})\/(\d{2})\/(\d{4})(?: às (\d{2}:\d{2}))?/;
export function dataDoAgendamentoDaProva(titulo){
 const m=TITULO_DATA_PROVA.exec(String(titulo||''));
 return m?{data:m[3]+'-'+m[2]+'-'+m[1],hora:m[4]||''}:null;
}
export function agendamentosDeProvaFuturos(itens,hoje){
 const h=dia(hoje),chave=i=>dia(i.data)?dia(i.data)+' '+(i.hora||''):'~';
 const lista=(itens||[]).filter(i=>!dia(i.data)||!h||dia(i.data)>=h).sort((a,b)=>chave(a)<chave(b)?-1:chave(a)>chave(b)?1:0);
 return lista.map((i,n)=>({...i,proxima:n===0&&lista.length>1&&!!dia(i.data)}));
}
