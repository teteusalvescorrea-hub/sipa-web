// 17/11/2026 (pedido do usuário): "Enviar arquivo para o aluno" na ficha. A Recepção escolhe rápido o que é o arquivo
// (agendamento da prova emitido pelo SIT, resultado, LADV, contrato…), anexa e envia: o arquivo vai para "Meus documentos"
// do aluno (com o tipo e o título certos) e o aluno recebe na conversa uma mensagem pronta explicando o que é.
import {el,botao,campo,entrada,campoArquivo,modal} from './uiOperador.js';

const NOMES={A:'moto',B:'carro',D:'ônibus'};
const RODAPE='\n\nO arquivo já está no app, em Meus documentos.';

// 18/11/2026 (tarefa 13): "Data de agendamento da prova": a Recepção informa a data e a mensagem sai pronta com ela.
// 22/11/2026 (decisão do João): a data e o PDF do agendamento (que traz todas as informações) são obrigatórios e só
// aceita PDF; o horário e o local são opcionais. A API confere de novo (400 sem data ou sem PDF).
export const ID_DATA_PROVA='data-prova';
export const ehPdf=f=>!!f&&/\.pdf$/i.test(f.name||'')&&(!f.type||f.type==='application/pdf');
const hojeSaoPaulo=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
export function faltaNaDataProva({data='',arquivo=null,hoje=hojeSaoPaulo()}={}){
 if(!data&&!arquivo)return 'Para enviar, informe a data da prova e anexe o PDF do agendamento.';
 if(!data)return 'Informe a data da prova.';
 if(data<hoje)return 'A data da prova não pode ser no passado.';
 if(!arquivo)return 'Anexe o PDF do agendamento da prova.';
 return ehPdf(arquivo)?'':'Nesta opção, envie o agendamento em PDF.';
}
const dataPorExtenso=iso=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||''))return '';const t=new Date(iso+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1);};
export function mensagemDataProva({data='',hora='',local=''}={},comArquivo=false){
 const linhas=[data&&'Data: '+dataPorExtenso(data),hora&&'Horário: '+hora,String(local).trim()&&'Local: '+String(local).trim()].filter(Boolean);
 return 'ÓTIMA NOTÍCIA!\n\nSua prova foi agendada!'+(linhas.length?'\n\n'+linhas.join('\n'):'')+'\n\nNo dia, leve o documento original com foto e a LADV, use calçado fechado e chegue com antecedência.\n\nBoa prova!'+(comArquivo?RODAPE:'');
}

// Os tipos que aparecem para este aluno (as provas práticas só das categorias dele).
export function tiposDeArquivo(categorias=[]){
 const praticas=['B','A','D'].filter(c=>categorias.includes(c)).map(c=>({
  id:'pratica-'+c,categoria:'5',titulo:'Agendamento da prova prática de '+NOMES[c]+' ('+c+')',rotulo:'Prova prática de '+NOMES[c]+' ('+c+')',grupo:'Agendamento de prova',
  mensagem:'ÓTIMA NOTÍCIA!\n\nSua prova prática de '+NOMES[c]+' ('+c+') foi agendada!\n\nAbra o arquivo do agendamento para ver a data, o horário e o local da prova. No dia, leve o documento original com foto e a LADV, use calçado fechado e chegue com antecedência.\n\nBoa prova!'
 }));
 return [
  {id:ID_DATA_PROVA,categoria:'5',titulo:'Agendamento da prova',rotulo:'Data de agendamento da prova',grupo:'Agendamento de prova',mensagem:mensagemDataProva()},
  {id:'teorica',categoria:'5',titulo:'Agendamento da prova teórica',rotulo:'Prova teórica',grupo:'Agendamento de prova',
   mensagem:'ÓTIMA NOTÍCIA!\n\nSua prova teórica foi agendada!\n\nAbra o arquivo do agendamento para ver a data, o horário e o local. Leve o documento original com foto e chegue com antecedência.\n\nBoa prova!'},
  ...praticas,
  {id:'resultado',categoria:'4',titulo:'Resultado de prova',rotulo:'Resultado de prova',grupo:'Outros',mensagem:'O resultado da sua prova chegou! Abra o arquivo para conferir.'},
  {id:'ladv',categoria:'3',titulo:'LADV (licença de aprendizagem)',rotulo:'LADV',grupo:'Outros',mensagem:'Sua LADV (licença de aprendizagem) foi emitida! Leve o documento original em todas as aulas práticas.'},
  {id:'contrato',categoria:'1',titulo:'Contrato',rotulo:'Contrato',grupo:'Outros',mensagem:'Seu contrato está disponível para consulta.'},
  {id:'outro',categoria:'6',titulo:'',rotulo:'Outro arquivo',grupo:'Outros',mensagem:'Enviamos um novo arquivo para você.'}
 ].map(t=>t.id===ID_DATA_PROVA?t:{...t,mensagem:t.mensagem+RODAPE});
}

export function abrirEnvioArquivo(raiz,servico,aluno,categorias,{informar=()=>{},aoConcluir}={}){
 const d=modal(raiz,'Enviar arquivo para o aluno','opEnviarArquivo');d.classList.add('op-enviar-arquivo');
 const f=el('form',undefined,'op-form-fields op-envio-form');f.noValidate=true;
 const tipos=tiposDeArquivo(categorias);let escolhido=null;
 const textoAjuda='O arquivo vai para "Meus documentos" de '+(aluno.nome||'aluno')+' e ele recebe a mensagem abaixo na conversa.',textoAjudaProva='Informe a data e anexe o PDF do agendamento. O PDF vai para "Meus documentos" e o aluno recebe a data na conversa.';
 const ajuda=el('p',textoAjuda,'op-envio-ajuda');
 const grade=el('div',undefined,'op-envio-tipos');grade.setAttribute('role','radiogroup');grade.setAttribute('aria-label','O que é este arquivo?');
 for(const grupo of ['Agendamento de prova','Outros']){const bloco=el('div',undefined,'op-envio-grupo');bloco.append(el('span',grupo,'op-envio-grupo-titulo'));const linha=el('div',undefined,'op-envio-opcoes');
  for(const t of tipos.filter(x=>x.grupo===grupo)){const b=el('button',t.rotulo,'op-envio-opcao');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked','false');b.dataset.opEnvioTipo=t.id;b.onclick=()=>escolher(t,b);linha.append(b);}
  bloco.append(linha);grade.append(bloco);}
 const titulo=entrada('text');titulo.maxLength=150;titulo.placeholder='Ex.: Comprovante de pagamento';const campoTitulo=campo('Título do arquivo',titulo);campoTitulo.hidden=true;
 // Os campos da "Data de agendamento da prova" (só aparecem nessa opção).
 const dataProva=entrada('date'),horaProva=entrada('time'),localProva=entrada('text');dataProva.min=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
 dataProva.name='dataProva';horaProva.name='horaProva';localProva.name='localProva';localProva.maxLength=150;localProva.placeholder='Ex.: Detran, Av. Principal, 100, Centro';
 dataProva.required=true;
 const camposProva=el('div',undefined,'op-envio-prova');camposProva.dataset.opEnvioProva='';camposProva.hidden=true;
 camposProva.append(campo('Data da prova',dataProva),campo('Horário (opcional)',horaProva),campo('Local da prova (opcional)',localProva));
 const ACEITA_TODOS='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png',ACEITA_PDF='.pdf,application/pdf';
 const arquivo=entrada('file');arquivo.accept=ACEITA_TODOS;
 const mensagem=el('textarea');mensagem.rows=7;mensagem.maxLength=2000;mensagem.placeholder='Escolha acima o que é o arquivo para preencher a mensagem.';
 const semMensagem=!servico.enviarMensagemAluno;
 const erro=el('p',undefined,'op-envio-erro');erro.setAttribute('role','alert');
 const pendente=el('p',undefined,'op-envio-ajuda op-envio-pendente');pendente.dataset.opEnvioPendente='';pendente.setAttribute('aria-live','polite');pendente.hidden=true;
 const enviar=el('button','Enviar para o aluno','op-button op-button-primary');enviar.type='submit';enviar.disabled=true;
 const acoes=el('div',undefined,'op-envio-acoes');acoes.append(botao('Cancelar',()=>d.close()),enviar);
 const rotuloArquivo=campo('Arquivo (PDF, JPG ou PNG)',campoArquivo(arquivo));
 f.append(ajuda,campo('O que é este arquivo?',grade),campoTitulo,camposProva,rotuloArquivo,...(semMensagem?[]:[campo('Mensagem para o aluno',mensagem)]),pendente,erro,acoes);
 d.append(f);
 const eDataProva=()=>escolhido?.id===ID_DATA_PROVA,dadosProva=()=>({data:dataProva.value,hora:horaProva.value,local:localProva.value});
 const faltaProva=()=>faltaNaDataProva({data:dataProva.value,arquivo:arquivo.files?.[0]||null});
 const pronto=()=>{const falta=eDataProva()?faltaProva():'';pendente.textContent=falta;pendente.hidden=!falta;
  enviar.disabled=!escolhido||(eDataProva()?!!falta:!arquivo.files?.length||(escolhido.id==='outro'&&!titulo.value.trim()));};
 const atualizarMensagemProva=()=>{if(eDataProva())mensagem.value=mensagemDataProva(dadosProva(),true);pronto();};
 for(const c of [dataProva,horaProva,localProva])c.addEventListener('input',atualizarMensagemProva);
 function escolher(t,b){escolhido=t;grade.querySelectorAll('[role=radio]').forEach(x=>x.setAttribute('aria-checked',String(x===b)));campoTitulo.hidden=t.id!=='outro';camposProva.hidden=t.id!==ID_DATA_PROVA;
  const prova=t.id===ID_DATA_PROVA;rotuloArquivo.firstChild.textContent=prova?'Agendamento da prova (PDF)':'Arquivo (PDF, JPG ou PNG)';arquivo.accept=prova?ACEITA_PDF:ACEITA_TODOS;arquivo.required=prova;ajuda.textContent=prova?textoAjudaProva:textoAjuda;
  const dica=rotuloArquivo.querySelector('.op-arquivo-zona small');if(dica)dica.textContent=prova?'Só PDF · até 5 MB':'PDF, JPG ou PNG · até 5 MB';
  mensagem.value=prova?mensagemDataProva(dadosProva(),true):t.mensagem;erro.textContent='';pronto();if(t.id==='outro')titulo.focus();if(prova)dataProva.focus();}
 for(const ev of ['change','input'])arquivo.addEventListener(ev,()=>{if(eDataProva())atualizarMensagemProva();else pronto();});titulo.addEventListener('input',()=>{if(escolhido?.id==='outro'){const tt=titulo.value.trim();mensagem.value='Enviamos um novo arquivo para você'+(tt?': '+tt:'')+'.'+RODAPE;}pronto();});
 f.onsubmit=async e=>{e.preventDefault();if(enviar.disabled)return;
  const t=escolhido,prova=t.id===ID_DATA_PROVA;
  if(prova){const falta=faltaProva();if(falta){erro.textContent=falta;return;}}
  enviar.disabled=true;erro.textContent='';
  const nome=t.id==='outro'?titulo.value.trim():prova?t.titulo+' · '+dataProva.value.split('-').reverse().join('/')+(horaProva.value?' às '+horaProva.value:''):t.titulo;
  const extras=prova?{agendamentoDaProva:true,dataProva:dataProva.value,horaProva:horaProva.value||''}:{};
  try{await servico.anexarDocumentoAluno(aluno.id,{categoria:t.categoria,titulo:nome,paraTodos:false,arquivo:arquivo.files[0],...extras});}
  catch(x){erro.textContent=x.message||'Não foi possível anexar o arquivo.';enviar.disabled=false;return;}
  let avisado=false;
  if(!semMensagem&&mensagem.value.trim()){try{await servico.enviarMensagemAluno(aluno.id,mensagem.value.trim());avisado=true;}catch(x){informar('Arquivo enviado, mas a mensagem não foi: '+(x.message||'tente pela conversa.'),true);}}
  d.close();informar(avisado?'Arquivo enviado. O aluno recebeu a mensagem e o arquivo está em Meus documentos.':'Arquivo enviado para Meus documentos do aluno.');aoConcluir?.();
 };
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
}
