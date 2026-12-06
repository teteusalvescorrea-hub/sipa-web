// 06/12/2026 (Adriano 7.1): a primeira aula do aluno só com 24 horas de antecedência. A regra é do back
// (ContratacaoDoPedido.InicioMinimo, com o PrimeiroAgendamento do alunos/me); aqui só o texto claro, igual em todas as
// telas de agendamento do aluno e no automático.
export const MENSAGEM_PRIMEIRA_AULA_24H='A primeira aula precisa ser marcada com pelo menos 24 horas de antecedência.';

// A recusa do back ("20/10/2026 15:00: o primeiro agendamento precisa ser feito com pelo menos 24h de antecedência."),
// uma por aula pedida.
const RECUSA_DO_BACK=/(?:\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}: )?o primeiro agendamento precisa ser feito com pelo menos 24 ?h de anteced[eê]ncia\.?/gi;

// O texto do erro com a recusa do back trocada pela mensagem clara (uma vez só, mesmo com várias aulas recusadas); as
// outras mensagens continuam depois dela.
export function traduzirPrimeiraAula(texto){
 const s=String(texto??'');
 if(!s.match(RECUSA_DO_BACK))return s;
 const resto=s.replace(RECUSA_DO_BACK,' ').replace(/\s+/g,' ').trim();
 return resto?MENSAGEM_PRIMEIRA_AULA_24H+' '+resto:MENSAGEM_PRIMEIRA_AULA_24H;
}

// O horário (início em milissegundos) cai antes das 24 horas da primeira aula?
export const antesDas24Horas=(inicio,agora=Date.now())=>inicio>agora&&inicio<agora+24*36e5;
