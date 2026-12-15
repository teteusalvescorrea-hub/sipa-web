// Acompanhamento administrativo. Ausência, pendência ou resultado destes campos
// não condicionam a consulta/reserva de horários. Não representa consulta ao DETRAN.
// 08/12/2026 (rodada da agIA, B2): sai a 'pratica' (a liberação para agendar é o status único; a API recusa a chave).
export const ETAPAS = Object.freeze({medico:'Exame médico',psicologico:'Avaliação psicológica',teorica:'Prova teórica',ladv:'LADV'});
// 08/12/2026 (rodada da agIA, B2, #10): etapas informativas (o curso teórico), fora de pendenciasAgendamento e do "Verificado".
export const ETAPAS_INFORMATIVAS = Object.freeze({curso_teorico:'Curso teórico'});

export function etapaParaAgendamento(aluno,tipo){
 if(['medico','psicologico'].includes(tipo)){
  const atual=aluno.examesAdministrativos?.[tipo]||aluno.acompanhamentoExames?.[tipo];
  if(atual)return atual;
 }
 if(tipo==='teorica'){
  const tentativas=(aluno.tentativasProvas||[]).filter(p=>p.tipo==='teorica'&&!p.arquivada);
  if(tentativas.length)return tentativas.at(-1);
  if(aluno.acompanhamentoExames?.teorica)return aluno.acompanhamentoExames.teorica;
 }
 return aluno.etapas?.[tipo]||aluno.exames?.[tipo==='psicologico'?'psicotecnico':tipo]||null;
}

export function pendenciasAgendamento(aluno,data){
 const requisitos={...ETAPAS};
 // Esses exames, quando explicitamente registrados na ficha, também são respeitados. 25/11/2026: o toxicológico não trava
 // (pode ser feito por último; a Recepção acompanha na ficha).
 for(const [tipo,nome] of [['oftalmologico','Exame oftalmológico']]){
  if(aluno.examesAdministrativos?.[tipo])requisitos[tipo]=nome;
 }
 return Object.entries(requisitos).flatMap(([tipo,nome])=>{
  const item=aluno.examesAdministrativos?.[tipo]||etapaParaAgendamento(aluno,tipo);
  const status=item?.status||'Não informado';
  const vencido=!!(data&&item?.validade&&item.validade<data);
  if(!vencido&&(status==='Aprovado'||(['medico','psicologico','toxicologico','oftalmologico'].includes(tipo)&&status==='Não se aplica')))return [];
  return [{tipo,nome,situacao:vencido?'Vencido':status}];
 });
}
