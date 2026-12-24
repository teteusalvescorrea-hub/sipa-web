import {el,botao,campo,select,entrada,modal} from './uiOperador.js';
import {EXAMES_FICHA,GRUPOS_EXAMES_FICHA,SITUACOES_EXAME,PROVAS_FICHA,SITUACOES_PROVA,lerExameFicha,examesAlterados,provasDoAluno} from '../fichaOperador.js';
import {OPCOES_MATRICULA} from '../../../shared/js/categorias.js';
import {formatarData,dataValida,hojeBrasil,horaBrasilia} from '../../../shared/js/calendario.js';
import {ETAPAS,etapaParaAgendamento} from '../../../shared/js/elegibilidadeAluno.js';
import {formularioAdministrativo} from '../../../shared/components/formularioAdministrativo.js';
import {UNIDADES_INSTITUCIONAIS} from '../../../shared/js/catalogoUnidades.js';
import {formatarCpf,ativarMascaraCpf} from '../../../shared/js/formatacao.js';
import {CAMPOS_HISTORICO_TIPO_AULA,valorHistoricoTipoAula} from '../../../shared/js/tiposAula.js';
import {MARCA} from '../../../shared/js/marca.js';
import {situacaoLiberacaoDoAluno} from '../dominioOperador.js';
const data=d=>d?formatarData(d):'Não informada';
const final=s=>['Aprovado','Reprovado','Cancelado','Faltou'].includes(s);
const primario='op-button op-button-primary';
function erroFormulario(f){const p=el('p',undefined,'op-acompanhamento-erro');p.setAttribute('role','alert');f.append(p);return p;}
function envio(f,fn){let ocupado=false;f.addEventListener('submit',async e=>{e.preventDefault();if(ocupado)return;ocupado=true;const botoes=[...f.querySelectorAll('button')];botoes.forEach(b=>b.disabled=true);try{await fn();}finally{ocupado=false;botoes.forEach(b=>b.disabled=false);}});}
// Passos (stepper): cada item com título, detalhe e estado — feito, atual, falhou ou pendente. Para ficar enxuto,
// o detalhe só aparece na etapa atual ou reprovada; nas outras vai no title (passar o mouse).
function passos(rotulo,itens){
 const ol=el('ol',undefined,'op-passos');ol.setAttribute('aria-label',rotulo);
 itens.forEach((p,i)=>{const li=el('li',undefined,'op-passo op-passo-'+p.estado),marca=el('span',p.estado==='feito'?'✓':p.estado==='falhou'?'✕':String(i+1),'op-passo-marca'),texto=el('div',undefined,'op-passo-texto');marca.setAttribute('aria-hidden','true');texto.append(el('strong',p.titulo));if(p.estado==='atual'||p.estado==='falhou')texto.append(el('small',p.detalhe));else li.title=p.detalhe;li.setAttribute('aria-label',p.titulo+': '+p.detalhe);li.append(marca,texto);if(p.estado==='atual')li.setAttribute('aria-current','step');ol.append(li);});
 return ol;
}
const ultimaProva=(tentativas,tipo)=>tentativas.filter(p=>p.tipo===tipo&&!p.arquivada).at(-1);
function passoProva(titulo,p){
 const s=p?.status||'Não solicitado';
 if(s==='Aprovado')return {titulo,estado:'feito',detalhe:'Aprovado'+(p.data?' em '+data(p.data):'')};
 if(s==='Reprovado'||s==='Cancelado'||s==='Faltou')return {titulo,estado:'falhou',detalhe:`${s} · tentativa ${p.ordem||1}`};
 if(s==='Agendado')return {titulo,estado:'atual',detalhe:'Agendada'+(p.data?' para '+data(p.data):'')};
 if(s==='Solicitado')return {titulo,estado:'atual',detalhe:'Solicitada, aguardando data'};
 return {titulo,estado:'pendente',detalhe:'Não solicitada'};
}
function passoEtapa(titulo,item,feito){
 const s=item?.status||'Não informado';
 if(s==='Aprovado')return {titulo,estado:'feito',detalhe:feito};
 if(s==='Reprovado'||s==='Vencido')return {titulo,estado:'falhou',detalhe:s};
 return {titulo,estado:s==='Pendente'?'atual':'pendente',detalhe:s==='Não informado'?'Não informada':s};
}
// 08/12/2026 (rodada da agIA, B2, revisão): sem a liberação, o passo "Aulas práticas" mostra a situação do status único
// (Não elegível, Pendente ou Pedido), e não mais o "Não informada" da 'pratica'; sem situação (laboratório), fica como antes.
function passoAulasPraticas(a){
 const liberacao=situacaoLiberacaoDoAluno(a);
 if(liberacao?.id===4||etapaParaAgendamento(a,'pratica')?.status==='Aprovado')return {titulo:'Aulas práticas',estado:'feito',detalhe:'Liberadas'};
 return liberacao?{titulo:'Aulas práticas',estado:'pendente',detalhe:liberacao.rotulo}:passoEtapa('Aulas práticas',null,'Liberadas');
}
// Jornada até a habilitação: exames, prova teórica, liberação das aulas práticas, provas práticas e habilitação.
function jornada(a,tentativas){
 // 07/12/2026 (rodada da agIA, B1, #11, C8): o toxicológico é informativo e não conta, como na API (JornadaHelper).
 const exames=Object.keys(EXAMES_FICHA).filter(t=>t!=='toxicologico').map(t=>lerExameFicha(a,t).status),ok=exames.filter(s=>s==='Aprovado'||s==='Não se aplica').length;
 const itens=[exames.includes('Reprovado')?{titulo:'Exames médicos',estado:'falhou',detalhe:'Há exame reprovado'}:ok===exames.length?{titulo:'Exames médicos',estado:'feito',detalhe:'Todos aprovados'}:{titulo:'Exames médicos',estado:ok||exames.includes('Pendente')?'atual':'pendente',detalhe:`${ok} de ${exames.length} aprovados`}];
 // 08/12/2026 (rodada da agIA, B2, D-12): no modo API, o já habilitado (etapas "Não se aplica" na jornada da API) fica com
 // os exames e a prova teórica feitos, como dispensados; o resto do stepper espera a prévia.
 const dispensada=(...chaves)=>a.origem==='api'&&Array.isArray(a.jornada)&&chaves.every(c=>a.jornada.some(e=>e.chave===c&&e.estado==='nao-se-aplica'));
 if(dispensada('exames','psicologica'))itens[0]={titulo:'Exames médicos',estado:'feito',detalhe:'Dispensados'};
 // 08/12/2026 (rodada da agIA, B2): "Aulas práticas" pela liberação para agendar (o status único, 4 = Liberado); a 'pratica'
 // local antiga (laboratório) só é lida.
 itens.push(dispensada('prova_teorica')?{titulo:'Prova teórica',estado:'feito',detalhe:'Dispensada'}:passoProva('Prova teórica',ultimaProva(tentativas,'teorica')),passoAulasPraticas(a));
 const praticas=Object.entries(PROVAS_FICHA).filter(([t,c])=>t!=='teorica'&&c.categoria&&a.categoria.includes(c.categoria));
 for(const [t,c] of praticas)itens.push(passoProva('Prova prática '+c.categoria,ultimaProva(tentativas,t)));
 const habilitado=praticas.length>0&&praticas.every(([t])=>ultimaProva(tentativas,t)?.status==='Aprovado');
 itens.push({titulo:'Habilitação',estado:habilitado?'feito':'pendente',detalhe:habilitado?'Concluída':'Após as provas práticas'});
 // A próxima etapa a cumprir aparece como a atual. 08/12/2026 (rodada da agIA, B2): com todas as práticas aprovadas,
 // nenhuma vira atual (como na API: Habilitado mesmo sem a liberação).
 if(!habilitado){const proxima=itens.find(p=>p.estado!=='feito');if(proxima?.estado==='pendente')proxima.estado='atual';}
 return itens;
}
// A jornada em passos, no topo da aba Cadastro (decisão do João em 31/10: é a primeira coisa que se vê na ficha).
// 08/12/2026 (rodada da agIA, B2): os passos de hoje ficam até a prévia da jornada (aba "Jornada" e passos por fase, com a.jornada).
export function montarJornada(destino,a){const resumo=el('section',undefined,'op-jornada');resumo.dataset.opJornada='';resumo.append(passos('Jornada até a habilitação',jornada(a,provasDoAluno(a))));destino.prepend(resumo);}
// Status do aluno (sem o antigo "Pendente"): a primeira etapa da jornada ainda não concluída, ou Habilitado.
// 08/12/2026 (rodada da agIA, B2): no modo API, a etapa que a API calcula (a mesma da lista); no local, Habilitado quando a
// habilitação está feita (todas as práticas aprovadas), mesmo sem a liberação.
export function etapaAtual(a){if(a.origem==='api'&&a.etapa)return a.etapa;const itens=jornada(a,provasDoAluno(a));if(itens.at(-1)?.estado==='feito')return 'Habilitado';const p=itens.find(x=>x.estado!=='feito'&&x.titulo!=='Habilitação');return p?p.titulo:'Habilitado';}
export function montarEdicaoCadastro(destino,a,ctx,{aberto=false}={}){
 if(!ctx.permissoes.includes('editar-cadastro'))return;
 if(ctx.servico.corrigirAluno&&ctx.permissoes.includes('corrigir-registro'))destino.append(botao('Vínculo e situação cadastral',()=>formularioAdministrativo(ctx.raiz,'Correção administrativa',[['unidadePrincipal','Unidade principal','select',a.unidadePrincipal||a.unidade,UNIDADES_INSTITUCIONAIS.filter(u=>ctx.servico.identidade.nivel===3||ctx.servico.identidade.unidades?.includes(u.id)).map(u=>[u.id,u.nome])],['situacao','Situação cadastral','select',a.situacao==='Inativo'?'Inativo':a.situacao==='Pendente'?'Pendente':'Regular',a.situacao==='Pendente'?['Pendente','Regular','Inativo']:['Regular','Inativo']],['bloqueado','Bloquear novos agendamentos','checkbox',a.bloqueioAdministrativo?.ativo===true],['justificativa','Justificativa','textarea','']],d=>ctx.executar(()=>ctx.servico.corrigirAluno(a.id,{unidadePrincipal:d.unidadePrincipal,situacao:d.situacao,bloqueioAdministrativo:{ativo:d.bloqueado,motivo:d.justificativa}},d.justificativa),'Correção registrada.',ctx.reabrir))));
 const abrir=()=>{
  const f=el('form',undefined,'op-form-grid');f.dataset.opEditarCadastro='';f.noValidate=true;
  const controles={};for(const [k,titulo,tipo] of [['nome','Nome completo','text'],['cpf','CPF','text'],['nascimento','Data de nascimento','date'],['telefone','Telefone','tel'],['email','E-mail (opcional)','email'],['categoria','Categoria','select'],['observacoes','Observações administrativas','textarea']]){
   const c=tipo==='select'?select(OPCOES_MATRICULA,a[k]):tipo==='textarea'?el('textarea'):entrada(tipo,a[k]||'');c.name=k;c.value=a[k]||'';c.disabled=k==='categoria'&&!ctx.permissoes.includes('editar-categoria');if(tipo==='textarea'){c.rows=3;c.maxLength=2000;}if(k==='nome')c.maxLength=180;if(k==='email')c.maxLength=200;if(k==='cpf')c.maxLength=14;
   if(k==='cpf'){c.inputMode='numeric';c.value=formatarCpf(c.value);ativarMascaraCpf(c);}
   controles[k]=c;f.append(campo(titulo,c));
  }
  f.append(el('p','Unidade principal protegida. A unidade de carro é alterada exclusivamente pelo fluxo de transferência.','op-help'));
  const motivo=el('textarea');motivo.required=true;motivo.minLength=5;f.append(campo('Justificativa da correção',motivo));const erro=erroFormulario(f),acoes=el('div',undefined,'op-ficha-acoes'),salvar=el('button','Salvar',primario);salvar.type='submit';acoes.append(botao('Cancelar',()=>ctx.reabrir()),salvar);f.append(acoes);destino.replaceChildren(f);
  envio(f,async()=>{
   erro.textContent='';Object.values(controles).forEach(c=>c.removeAttribute('aria-invalid'));
   const valores=Object.fromEntries(Object.entries(controles).map(([k,c])=>[k,c.value]));
   await ctx.executar(async()=>{try{return await ctx.servico.editarCadastro(a.id,valores,motivo.value);}catch(e){erro.textContent=e.message;for(const k of Object.keys(e.campos||{}))controles[k]?.setAttribute('aria-invalid','true');f.querySelector('[aria-invalid=true]')?.focus();throw e;}},'Cadastro atualizado.',ctx.reabrir);
  });
 };
 if(aberto)abrir();
}
export function montarExamesProvas(destino,a,ctx){
 const permitido=ctx.permissoes.includes('verificar');
 destino.append(el('p','Acompanhamento administrativo local. Não realiza consulta, agendamento ou cancelamento oficial no DETRAN.','op-inline-note'));
 // 07/12/2026 (rodada da agIA, B1, #11 e #12): "Exames médicos" (o toxicológico só informativo) e "Avaliação psicológica"
 // em blocos separados, cada um com o seu botão; o PUT alunos/{id}/exames grava só os tipos enviados.
 for(const [grupo,titulo,rotulo,sucesso] of [['exames','Exames médicos','Salvar exames médicos','Exames médicos salvos.'],['psicologica','Avaliação psicológica','Salvar avaliação psicológica','Avaliação psicológica salva.']]){
  const exames=el('form',undefined,'op-acompanhamento');exames.dataset.opExamesFicha=grupo;exames.append(el('h4',titulo));const controles={};
  for(const tipo of GRUPOS_EXAMES_FICHA[grupo].tipos){
   const atual=lerExameFicha(a,tipo),c=select(SITUACOES_EXAME,atual.status),linha=el('div',undefined,'op-acompanhamento-linha op-acompanhamento-simples');c.name=tipo;c.disabled=!permitido||atual.origem==='oficial';controles[tipo]=c;linha.append(campo(EXAMES_FICHA[tipo],c));
   if(tipo==='toxicologico'){const nota=el('small','Não trava o agendamento.','op-help');nota.id='op-nota-toxicologico-'+a.id;c.setAttribute('aria-describedby',nota.id);linha.append(nota);}
   exames.append(linha);
  }
  const salvar=el('button',rotulo,primario);salvar.type='submit';salvar.disabled=!permitido;exames.append(salvar);envio(exames,()=>ctx.executar(()=>ctx.servico.salvarExames(a.id,examesAlterados(a,Object.fromEntries(Object.entries(controles).filter(([,c])=>!c.disabled).map(([k,c])=>[k,c.value])))),sucesso,ctx.reabrir));destino.append(exames);
 }
 // 08/12/2026 (rodada da agIA, B2, #10 a): o curso teórico (TIPOS_EXAME 7), manual e informativo, no bloco
 // "Processo de formação", pelo mesmo PUT de exames. Não trava nada. Reprovado e Não se aplica só aparecem quando já gravados.
 {const atual=etapaParaAgendamento(a,'curso_teorico'),bloqueado=!permitido||atual?.origem==='oficial';
  // 08/12/2026 (rodada da agIA, B2, revisão): o curso não tem validade (#10 a: situação e data). Um "Vencido" (validade
  // gravada fora da tela) aparece como Concluído, para salvar sem apagar o registro.
  const situacao=atual?.status==='Vencido'?'Aprovado':atual?.status;
  const OPCOES=[['Não informado','Não informado'],['Pendente','Em andamento'],['Aprovado','Concluído']];
  const opcoes=!situacao||OPCOES.some(([v])=>v===situacao)?OPCOES:[...OPCOES,[situacao,situacao]];
  const f=el('form',undefined,'op-acompanhamento');f.dataset.opCursoTeorico='';
  const status=select(opcoes,situacao||'Não informado'),dia=entrada('date',atual?.data||hojeBrasil()),fonte=entrada('text',atual?.fonte||'');
  for(const [nome,c] of Object.entries({status,data:dia,fonte})){c.name=nome;c.disabled=bloqueado;}
  dia.required=fonte.required=true;dia.max=hojeBrasil();fonte.maxLength=240;
  const nota=el('small','Não trava o agendamento.','op-help');nota.id='op-nota-curso-'+a.id;status.setAttribute('aria-describedby',nota.id);
  const b=el('button','Salvar curso teórico',primario);b.type='submit';b.disabled=bloqueado;
  f.append(el('h4','Processo de formação'),campo('Curso teórico',status),nota,campo('Data',dia),campo('Fonte da informação',fonte),b);
  envio(f,()=>ctx.executar(()=>ctx.servico.verificar(a.id,'curso_teorico',{status:status.value,data:dia.value,validade:'',fonte:fonte.value}),`A ${MARCA} registrou o curso teórico.`,ctx.reabrir));
  destino.append(f);}
 // Os requisitos já exigidos pelo motor precisam ter um fluxo administrativo
 // acessível. Usa o mesmo comando autorizado, com fonte, data e auditoria.
 destino.append(el('h4','Autorizações para aulas práticas'));
 // 08/12/2026 (rodada da agIA, B2): só a LADV; a 'pratica' saiu (a liberação para agendar é o "Habilitar agendamento").
 // Na junção com a onda 1 (combinado com a outra sessão), sem o laço e sem os ramos dos outros tipos.
 {const tipo='ladv';
  const atual=etapaParaAgendamento(a,tipo),f=el('form',undefined,'op-acompanhamento'),bloqueado=!permitido||atual?.origem==='oficial';f.dataset.opAutorizacao=tipo;
  // 07/12/2026 (Adriano 7.6): a LADV sem "Vencido" (a vencida se corrige com a nova validade) e sem "Não se aplica"; a linha
  // antiga abre como o back a lê (Vencido = aprovada com a validade passada; Não se aplica = não informada).
  const SITUACOES_LADV=['Não informado','Pendente','Aprovado','Reprovado'],legado={Vencido:'Aprovado','Não se aplica':'Não informado'};
  const status=select(SITUACOES_LADV,legado[atual?.status]||atual?.status||'Não informado'),dia=entrada('date',atual?.data||hojeBrasil()),validade=entrada('date',atual?.validade||''),fonte=entrada('text',atual?.fonte||'');
  for(const [nome,c] of Object.entries({status,data:dia,validade,fonte})){c.name=nome;c.disabled=bloqueado;}
  dia.required=fonte.required=true;dia.max=hojeBrasil();fonte.maxLength=240;
  // 07/12/2026 (Adriano 7.6): a LADV aprovada exige a validade (a API recusa sem ela).
  const exigeValidade=()=>{validade.required=status.value==='Aprovado';};status.addEventListener('change',exigeValidade);exigeValidade();
  f.append(el('h4',ETAPAS[tipo]),el('p','Registro interno. A LADV é emitida pelo Detran.','op-help'),campo('Situação',status),campo('Data da conferência',dia),campo('Validade',validade),campo('Fonte da informação',fonte));
  const erro=erroFormulario(f),b=el('button','Salvar autorização',primario);b.type='submit';b.disabled=bloqueado;f.append(b);
  envio(f,async()=>{
   if(erro){erro.textContent='';validade.removeAttribute('aria-invalid');if(status.value==='Aprovado'&&!dataValida(validade.value)){erro.textContent='Informe a validade da LADV.';validade.setAttribute('aria-invalid','true');validade.focus();return;}}
   await ctx.executar(()=>ctx.servico.verificar(a.id,tipo,{status:status.value,data:dia.value,validade:validade.value,fonte:fonte.value}),'Autorização registrada.',ctx.reabrir);
  });destino.append(f);
  // 07/12/2026 (Adriano 7.6): o arquivo da LADV (categoria 3, só deste aluno): "Ver LADV" com o anexo e "Anexar LADV". Fora do
  // formulário (o envio reabilita os botões dele). Só com as funções no serviço (o modo local não tem a rota).
  if(ctx.servico.arquivoDocumentoAluno||ctx.servico.anexarDocumentoAluno){
   const acoes=el('div',undefined,'op-ficha-acoes');acoes.dataset.opArquivoLadv='';
   if(a.ladv?.arquivoId&&ctx.servico.arquivoDocumentoAluno){const ver=botao('Ver LADV',async()=>{try{const arq=await ctx.servico.arquivoDocumentoAluno(a.id,a.ladv.arquivoId);window.open(URL.createObjectURL(arq),'_blank','noopener');}catch(e){alert(e.message);}},'op-link');ver.dataset.opVerLadv='';acoes.append(ver);}
   if(ctx.servico.anexarDocumentoAluno){
    const arquivo=el('input');arquivo.type='file';arquivo.accept='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';arquivo.hidden=true;arquivo.dataset.opArquivoLadvEntrada='';
    arquivo.addEventListener('change',async()=>{const x=arquivo.files[0];arquivo.value='';if(x)await ctx.executar(()=>ctx.servico.anexarDocumentoAluno(a.id,{categoria:3,arquivo:x,paraTodos:false}),'LADV anexada.',ctx.reabrir);});
    const anexar=botao('Anexar LADV',()=>arquivo.click());anexar.disabled=!ctx.permissoes.includes('anotar');anexar.dataset.opAnexarLadv='';acoes.append(anexar,arquivo);
   }
   if(acoes.childElementCount)destino.append(acoes);
  }
 }
}
// Aba Provas: um card por prova. O card só agenda (Não solicitado, Solicitado, Agendado + data);
// agendada, mostra a data e Registrar resultado; reprovada ou cancelada, Nova tentativa; aprovada, só o cabeçalho.
export function montarProvas(destino,a,ctx){
 const permitido=ctx.permissoes.includes('verificar'),tentativas=provasDoAluno(a);
 function formularioProva(tipo,atual,host){
  const cfg=PROVAS_FICHA[tipo],f=el('form',undefined,'op-prova-form'),situacao=select(['Não solicitado','Solicitado','Agendado'],atual?.status||'Não solicitado'),dia=entrada('date',atual?.data||''),dataCampo=campo('Data da prova',dia),erro=erroFormulario(f),acoes=el('div',undefined,'op-ficha-acoes');
  f.dataset.opProva=tipo;f.noValidate=true;situacao.name='status';dia.name='data';situacao.disabled=dia.disabled=!permitido||atual?.origem==='oficial';
  // 17/11/2026 (pedido do usuário): no lugar do período (manhã ou tarde), a Recepção digita o horário da prova; a API tira
  // o período do horário (antes das 12:00, manhã) para a capacidade do dia de prova.
  const horario=entrada('time',atual?.horario||'');horario.name='horario';horario.min='06:00';horario.max='20:00';horario.step=300;horario.disabled=situacao.disabled;
  const periodoCampo=campo('Horário da prova',horario);periodoCampo.dataset.opPeriodoProva='';periodoCampo.dataset.opHorarioProva='';
  const sincronizar=()=>{dataCampo.hidden=situacao.value!=='Agendado';periodoCampo.hidden=dataCampo.hidden;dia.required=!dataCampo.hidden;erro.textContent='';dia.removeAttribute('aria-invalid');};situacao.addEventListener('change',sincronizar);
  const b=el('button','Salvar prova',primario);b.type='submit';b.disabled=situacao.disabled;acoes.append(b);
  situacao.setAttribute('aria-label','Situação da '+cfg.nome.toLocaleLowerCase('pt-BR'));f.prepend(campo('Situação',situacao),dataCampo,periodoCampo);f.append(acoes);sincronizar();
  const pedido=crypto.randomUUID();envio(f,async()=>{
   if(situacao.value==='Agendado'&&!dataValida(dia.value)){erro.textContent='Informe uma data de prova válida.';dia.setAttribute('aria-invalid','true');dia.focus();return;}
   if(situacao.value==='Agendado'&&horario.value&&(horario.value<'06:00'||horario.value>'20:00')){erro.textContent='Informe o horário da prova entre 06:00 e 20:00.';horario.focus();return;}
   await ctx.executar(()=>ctx.servico.movimentarProva(a.id,{tipo,tentativaId:atual?.id,status:situacao.value,data:dia.value,horario:horario.value,confirmado:false},pedido),'Prova atualizada.',ctx.reabrir);
  });host.replaceChildren(f);
 }
 function agendada(p,host){
  const cfg=PROVAS_FICHA[p.tipo],linha=el('div',undefined,'op-prova-agendada'),dataConsulta=entrada('text',data(p.data)+(p.horario?' às '+p.horario:'')),acoes=el('div',undefined,'op-ficha-acoes');
  linha.dataset.opTentativa=p.id;dataConsulta.readOnly=true;dataConsulta.dataset.opDataProva='';dataConsulta.setAttribute('aria-readonly','true');
  const autorizada=permitido&&p.origem!=='oficial'&&(!cfg.categoria||a.categoria.includes(cfg.categoria));
  function acao(titulo,rotulo,controle,dados){const d=modal(ctx.raiz,titulo,'opAcaoProva'),f=el('form'),erro=erroFormulario(f),b=el('button','Confirmar',primario),chave=crypto.randomUUID();f.noValidate=true;b.type='submit';f.prepend(campo(rotulo,controle));f.append(botao('Voltar',()=>d.close()),b);d.append(f);envio(f,async()=>{if(controle.type==='date'&&!dataValida(controle.value)){erro.textContent='Informe uma data válida.';controle.setAttribute('aria-invalid','true');return;}if(dados.acao==='arquivar'&&controle.value.trim().length<5){erro.textContent='Informe o motivo (mínimo de 5 caracteres).';controle.setAttribute('aria-invalid','true');return;}const ok=await ctx.executar(()=>ctx.servico.movimentarProva(a.id,{tipo:p.tipo,tentativaId:p.id,...dados,[dados.acao==='arquivar'?'motivo':controle.type==='date'?'data':'status']:controle.value},chave),'Tentativa atualizada.',ctx.reabrir);if(ok)d.close();});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
  // 18/11/2026: antes do dia da prova só dá para cancelar (a API recusa aprovado ou reprovado).
  const futura=!!p.data&&String(p.data).slice(0,10)>hojeBrasil(),resultados=futura?(ctx.permissoes.includes('cancelar-prova')?['Cancelado']:[]):(ctx.permissoes.includes('cancelar-prova')?['Aprovado','Reprovado','Faltou','Cancelado']:['Aprovado','Reprovado','Faltou']);
  const acoesPermitidas=resultados.length?[[futura?'Cancelar prova':'Registrar resultado',()=>acao(futura?'Cancelar prova':'Registrar resultado','Resultado da prova',select(resultados,resultados[0]),{confirmado:true}),futura?undefined:primario]]:[];
  if(ctx.servico.identidade.nivel>=2&&ctx.permissoes.includes('editar-prova'))acoesPermitidas.push(['Editar data',()=>acao('Editar data da prova','Nova data',entrada('date',p.data),{status:'Agendado'})]);
  if(ctx.servico.identidade.nivel>=2&&ctx.permissoes.includes('excluir-prova'))acoesPermitidas.push(['Excluir agendamento',()=>acao('Excluir agendamento administrativo','Motivo obrigatório — não cancela a prova no DETRAN',el('textarea'),{acao:'arquivar'})]);
  for(const [titulo,fn,classe] of acoesPermitidas){const b=botao(titulo,fn,classe);b.disabled=!autorizada;acoes.append(b);}
  // Fase 6: o PDF do agendamento (o aluno recebe o aviso e baixa no app).
  if(ctx.servico.anexarAgendamentoProva){
   if(p.temAgendamento){const ver=botao('Ver agendamento (PDF)',async()=>{try{const b=await ctx.servico.agendamentoProva(a.id,p.id);window.open(URL.createObjectURL(b),'_blank','noopener');}catch(e){alert(e.message);}},'op-link');ver.dataset.opVerAgendamentoProva=p.id;acoes.append(ver);}
   const arquivo=el('input');arquivo.type='file';arquivo.accept='application/pdf,.pdf';arquivo.hidden=true;arquivo.dataset.opArquivoProva=p.id;
   arquivo.addEventListener('change',async()=>{const f=arquivo.files[0];if(f)await ctx.executar(()=>ctx.servico.anexarAgendamentoProva(a.id,p.id,f),'Agendamento anexado. O aluno foi avisado.',ctx.reabrir);});
   const anexar=botao(p.temAgendamento?'Trocar PDF do agendamento':'Anexar PDF do agendamento',()=>arquivo.click());anexar.disabled=!autorizada;anexar.dataset.opAnexarProva=p.id;acoes.append(anexar,arquivo);
  }
  linha.append(campo('Data da prova',dataConsulta),...(p.periodo&&!p.horario?[el('p','Período: '+(p.periodo===1?'manhã':'tarde'),'op-help')]:[]),...(futura?[el('p','O resultado (aprovado ou reprovado) é registrado a partir do dia da prova.','op-help')]:[]),acoes);host.replaceChildren(linha);
 }
 for(const [tipo,cfg] of Object.entries(PROVAS_FICHA).filter(([,c])=>!c.categoria||a.categoria.includes(c.categoria))){
  const lista=tentativas.filter(p=>p.tipo===tipo),atual=lista.find(p=>!p.arquivada&&['Solicitado','Agendado'].includes(p.status))||lista.at(-1),host=el('div');
  const s=!atual||atual.arquivada?'Não solicitado':atual.status;
  if(s==='Agendado')agendada(atual,host);
  else if(s==='Reprovado'||s==='Cancelado'||s==='Faltou'){if(permitido){const nova=botao('Nova tentativa',()=>formularioProva(tipo,null,host));nova.dataset.opNovaTentativa=tipo;host.append(nova);}}
  else if(s!=='Aprovado')formularioProva(tipo,atual,host);
  const card=el('article',undefined,'op-prova-card'),topo=el('header',undefined,'op-prova-card-topo'),titulo=el('div');titulo.append(el('h5',cfg.nome));if(s!=='Não solicitado')titulo.append(el('small',`Tentativa ${atual.ordem||1}${atual.data&&s!=='Agendado'?' · '+data(atual.data):''}`));
  topo.append(titulo,el('span',s,'op-badge op-prova-situacao op-prova-situacao-'+(s==='Aprovado'?'ok':s==='Reprovado'||s==='Cancelado'||s==='Faltou'?'erro':s==='Não solicitado'?'neutra':'andamento')));
  card.dataset.opProvaCard=tipo;card.append(topo,host);destino.append(card);
 }
}
// Histórico das tentativas encerradas (só aparece quando há alguma) e a correção de registro.
export function montarHistoricoProvas(destino,a,ctx){
 const tentativas=provasDoAluno(a);
 // 11/11/2026: só para quem pode corrigir (editar-prova, Gerência e Master); antes a Recepção via o botão e tomava erro.
 const corrigir=ctx.servico.corrigirProva&&ctx.permissoes.includes('editar-prova')&&tentativas.length&&botao('Corrigir registro de prova',()=>{const janela=formularioAdministrativo(ctx.raiz,'Correção de prova',[['tentativa','Tentativa','select',tentativas[0].id,tentativas.map(p=>[p.id,PROVAS_FICHA[p.tipo].nome+' · Tentativa '+p.ordem+' · '+p.status])],['data','Data da prova','date',tentativas[0].data||hojeBrasil()],['status','Situação corrigida','select',tentativas[0].status,SITUACOES_PROVA],['justificativa','Justificativa','textarea','']],d=>ctx.executar(()=>ctx.servico.corrigirProva(a.id,d.tentativa,d),'Correção preservada no histórico.',ctx.reabrir));
   // 18/11/2026: ao escolher a tentativa, a data e a situação dela (antes ficavam as da primeira e a correção gravava a data errada).
   const sel=janela?.querySelector('[name=tentativa]'),dia=janela?.querySelector('[name=data]'),sit=janela?.querySelector('[name=status]');
   sel?.addEventListener('change',()=>{const p=tentativas.find(x=>x.id===sel.value);if(!p)return;dia.value=p.data||hojeBrasil();if(SITUACOES_PROVA.includes(p.status)){sit.value=p.status;sit.dispatchEvent(new Event('change',{bubbles:true}));}});},'op-link');
 const encerradas=tentativas.filter(p=>p.arquivada||final(p.status)||!SITUACOES_PROVA.includes(p.status));
 if(encerradas.length){
  const anteriores=el('section',undefined,'op-tentativas-anteriores');anteriores.append(el('h4','Histórico de provas e resultados'));
  for(const p of encerradas){
   const linha=el('article',undefined,'op-prova-resultado'),texto=el('div'),situacao=p.arquivada?'Arquivada':p.status;linha.dataset.opResultadoProva=p.id;
   texto.append(el('strong',PROVAS_FICHA[p.tipo]?.nome||p.tipo),el('small',`Tentativa ${p.ordem} · ${data(p.data)}${!SITUACOES_PROVA.includes(p.status)?' · registro anterior, somente consulta':''}${p.motivoExclusao?' · Motivo: '+p.motivoExclusao:''}`));
   linha.append(texto,el('span',situacao,'op-badge op-prova-situacao op-prova-situacao-'+(situacao==='Aprovado'?'ok':['Reprovado','Cancelado'].includes(situacao)?'erro':'neutra')));anteriores.append(linha);
  }
  destino.append(anteriores);
 }
 if(corrigir){const rodape=el('div',undefined,'op-provas-rodape');rodape.append(corrigir);destino.append(rodape);}
}
// Histórico enxuto: filtros numa linha (aplicam ao mudar) e um evento por linha, com a hora, o título e um resumo.
const datasBrasileiras=t=>String(t).replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,'$3/$2/$1');
// O histórico vem da auditoria (colunas do banco): some com o técnico (ids, chaves, datas de controle) e traduz o resto.
const CAMPOS_HISTORICO={NOME:'Nome',EMAIL:'E-mail',TELEFONE:'Telefone',DOCUMENTO:'CPF',CPF:'CPF',DATA_NASCIMENTO:'Nascimento',OBSERVACOES:'Observações',QUANTIDADE_AULAS:'Aulas',ACEITA_WHATSAPP:'Aceita WhatsApp',RECEBE_OFERTAS_ANTECIPACAO:'Ofertas de antecipação',BLOQUEIO_ADMINISTRATIVO:'Bloqueio administrativo',LOGIN:'Login',DATA:'Data',VALIDADE:'Validade',FONTE:'Fonte',ORDEM:'Tentativa',MOTIVO:'Motivo',JUSTIFICATIVA:'Justificativa',...CAMPOS_HISTORICO_TIPO_AULA};
const GUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tecnico=c=>/^id$|_id$|^id_|_em$|^criado|^atualizado|^deletado|senha|hash|token/i.test(c);
function valorHistorico(v){if(v===null||v===undefined||v==='')return 'vazio';if(typeof v==='object')return '';const t=String(v);if(/^true$/i.test(t))return 'Sim';if(/^false$/i.test(t))return 'Não';const d=/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(t);if(d)return `${d[3]}/${d[2]}/${d[1]}`;return t.length>60?t.slice(0,57)+'…':t;}
// 11/11/2026: a situação do exame e da prova (SITUACOES_EXAME e STATUS_PROVA da API) por extenso.
const SITUACOES_HISTORICO={SITUACAO_ALUNO_ID:{1:'Pendente',2:'Regular',3:'Inativo'},SITUACAO_EXAME_ID:{1:'Pendente',2:'Aprovado',3:'Reprovado',4:'Não se aplica'},STATUS_PROVA_ID:{1:'Solicitado',2:'Agendado',3:'Aprovado',4:'Reprovado',5:'Cancelado'}};
function situacoesLegiveis(h,criacao){return (h.dados||[]).filter(d=>SITUACOES_HISTORICO[String(d?.campo).toUpperCase()]).map(d=>{const nomes=SITUACOES_HISTORICO[String(d.campo).toUpperCase()],nome=v=>nomes[v]||'vazio';return !criacao&&d.antes!==undefined&&d.antes!==null?`Situação: ${nome(d.antes)} → ${nome(d.depois)}`:`Situação: ${nome(d.depois)}`;});}
function dadosLegiveis(h){
 if(/cria[çc][aã]o$/i.test(h.titulo||''))return situacoesLegiveis(h,true);
 return [...situacoesLegiveis(h,false),...(h.dados||[]).filter(d=>d?.campo&&!tecnico(d.campo)&&!GUID.test(String(d.depois??''))&&typeof d.depois!=='object').map(d=>{const nome=CAMPOS_HISTORICO[String(d.campo).toUpperCase()]||String(d.campo).toLowerCase().replace(/_/g,' ').replace(/^./,x=>x.toUpperCase()),valor=v=>valorHistoricoTipoAula(d.campo,v)??valorHistorico(v);return d.antes!==undefined&&d.antes!==null?`${nome}: ${valor(d.antes)} → ${valor(d.depois)}`:`${nome}: ${valor(d.depois)}`;})];
}
export function montarLinhaTempo(destino,eventos,{abrirAula,aulaExiste}={}){
 const box=el('section',undefined,'op-linha-tempo');box.dataset.opLinhaTempo='';box.setAttribute('aria-label','Histórico do aluno');
 const filtros=el('form',undefined,'op-timeline-filtros'),tipo=select([['','Todos os eventos'],['cadastro','Cadastro e alterações'],['aulas','Aulas e pacotes'],['exames','Exames médicos'],['psicologica','Avaliação psicológica'],['autorizacoes','Autorizações para aulas práticas'],['curso_teorico','Curso teórico'],['provas','Provas'],['unidades','Unidades'],['acessos','Acessos']]),inicio=entrada('date'),fim=entrada('date'),erro=erroFormulario(filtros),lista=el('div',undefined,'op-timeline-lista'),paginacao=el('nav',undefined,'op-timeline-paginas');let pagina=1;
 tipo.name='tipo';inicio.name='inicio';fim.name='fim';filtros.prepend(campo('Eventos',tipo),campo('De',inicio),campo('Até',fim));
 filtros.append(botao('Limpar',()=>{filtros.reset();pagina=1;render();},'op-link'));
 for(const c of [tipo,inicio,fim])c.addEventListener('change',()=>{pagina=1;render();});
 filtros.addEventListener('submit',e=>{e.preventDefault();pagina=1;render();});box.append(filtros,lista,paginacao);destino.append(box);
 const dia=em=>em&&Number.isFinite(Date.parse(em))?new Date(em).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}):'';
 function render(){
  lista.replaceChildren();paginacao.replaceChildren();erro.textContent='';if((inicio.value&&!dataValida(inicio.value))||(fim.value&&!dataValida(fim.value))||(inicio.value&&fim.value&&inicio.value>fim.value)){erro.textContent='Informe um período válido.';return;}
  const resultado=eventos.filter(h=>(!tipo.value||h.grupo===tipo.value)&&(!inicio.value||(dia(h.em)&&dia(h.em)>=inicio.value))&&(!fim.value||(dia(h.em)&&dia(h.em)<=fim.value))),total=Math.ceil(resultado.length/10);pagina=Math.min(pagina,Math.max(1,total));let grupo;
  for(const h of resultado.slice((pagina-1)*10,pagina*10)){
   const chave=dia(h.em);if(chave!==grupo){grupo=chave;lista.append(el('h5',chave?data(chave):'Data não informada','op-timeline-dia'));}
   const item=el('article',undefined,'op-timeline-evento'),corpo=el('div',undefined,'op-timeline-corpo'),titulo=el('div',undefined,'op-timeline-titulo');item.dataset.opEvento=h.id;item.dataset.opGrupo=h.grupo;
   titulo.append(el('strong',h.titulo));if(h.grupo==='aulas'&&h.referencia&&abrirAula&&(!aulaExiste||aulaExiste(h.referencia)))titulo.append(botao('Ver aula',()=>abrirAula(h.referencia),'op-link'));corpo.append(titulo);
   const resumo=[h.descricao&&datasBrasileiras(h.descricao),...dadosLegiveis(h),h.motivo&&'Motivo: '+h.motivo,h.mantidas&&`${h.mantidas.length} aula(s) mantida(s), ${h.canceladas?.length||0} cancelada(s)`,h.responsavel&&'Por '+h.responsavel].filter(Boolean);
   if(resumo.length)corpo.append(el('small',resumo.join(' · '),'op-timeline-detalhe'));
   item.append(el('time',chave?horaBrasilia(h.em):'—','op-timeline-hora'),corpo);lista.append(item);
  }
  if(!resultado.length)lista.append(el('p','Nenhum evento encontrado para os filtros informados.','op-help'));
  if(total>1){const anterior=botao('Anterior',()=>{pagina--;render();},'op-link'),proximo=botao('Próxima',()=>{pagina++;render();},'op-link');anterior.disabled=pagina===1;proximo.disabled=pagina===total;paginacao.append(anterior,el('span',`Página ${pagina} de ${total}`),proximo);}
 }
 render();
}
