// Ações da solicitação médica no painel administrativo. Fluxo: aluno -> Gerência decide (a Recepção só acompanha).
// A Gerência só aguarda enquanto está com a Recepção; o Master mantém a correção da decisão.
// 06/12/2026 (Adriano 6.5): ninguém encaminha mais pela tela: o atestado já nasce na Gerência (os antigos foram pelo
// script da fase 3). O campo fica, sempre falso, para quem ainda lê o formato.
export function acoesDoAtestado(s,{master=false,inconsistente=false}={}){
 const status=s?.status;
 return {encaminhar:false,aguardandoRecepcao:!master&&status==='recepcao',decidir:!inconsistente&&(status==='gerencia'||master&&['aprovado','rejeitado'].includes(status))};
}
