// 14/12/2026 (pedido do usuário): a avaliação final do aluno, na última aula dele (o saldo da categoria acabou e não há
// outra aula marcada). O instrutor só registra a presença dessa aula respondendo: se o aluno está apto para a prova, como
// ele está na direção, uma nota de 0 a 10 e se precisaria de mais aulas (e quantas). Mesmo visual do checklist do
// instrutor (in-checklist, in-ck-secao e os botões in-seg). As respostas vão para o relatório "Avaliação dos alunos que
// finalizaram as aulas".
const el=(tag,texto,classe)=>{const n=document.createElement(tag);if(texto!=null)n.textContent=texto;if(classe)n.className=classe;return n;};

export const CONDICOES=Object.freeze([['1','Seguro e tranquilo'],['2','Precisa de atenção em alguns pontos'],['3','Inseguro ou nervoso','alerta']]);

function segmentado(nome,opcoes){
 const g=el('div',null,'in-seg');g.setAttribute('role','radiogroup');
 for(const [v,t,tom] of opcoes){const l=el('label',null,'in-seg-op'+(tom?' '+tom:''));const r=el('input');r.type='radio';r.name=nome;r.value=v;r.required=true;l.append(r,el('span',t));g.append(l);}
 return {el:g,get value(){return g.querySelector('input:checked')?.value||'';}};
}
function secao(titulo,...filhos){const s=el('section',null,'in-ck-secao');s.append(el('h3',titulo),...filhos);return s;}

// O corpo que vai junto com o "marcar-realizada": {aptoParaProva, condicao, nota, precisaMaisAulas, aulasSugeridas, observacoes}.
export function montarAvaliacao({apto,condicao,nota,maisAulas,quantas,observacoes}){
 const precisa=maisAulas==='true';
 return {aptoParaProva:apto==='true',condicao:Number(condicao),nota:Number(nota),precisaMaisAulas:precisa,aulasSugeridas:precisa?Number(quantas):null,observacoes:String(observacoes||'').trim()||null};
}

// O que falta responder (vazio quando dá para enviar).
export function faltando({apto,condicao,nota,maisAulas,quantas}){
 const f=[];
 if(!apto)f.push('se o aluno está apto para a prova');
 if(!condicao)f.push('como o aluno está na direção');
 if(nota==='')f.push('a nota de 0 a 10');
 if(!maisAulas)f.push('se precisaria de mais aulas');
 else if(maisAulas==='true'&&!(Number(quantas)>=1&&Number(quantas)<=30))f.push('quantas aulas a mais');
 return f;
}

// Abre o formulário; enviar(avaliacao) registra a presença com a avaliação (o erro dela aparece no próprio formulário).
export function abrirAvaliacaoFinal({aula,origem,enviar,aoCancelar}){
 let concluida=false;
 const id='in-af-'+Math.random().toString(36).slice(2,8);
 const d=el('dialog',null,'in-dialog in-checklist in-avaliacao-final');d.dataset.avaliacaoFinal='';d.setAttribute('aria-labelledby',id+'-titulo');
 const cab=el('header',null,'in-ck-cabecalho'),titulo=el('h2','Avaliação final do aluno');titulo.id=id+'-titulo';titulo.tabIndex=-1;
 const selo=el('span','Última aula','in-badge in-ultima-aula');
 cab.append(selo,titulo,el('p',`Esta é a última aula de ${aula.aluno?.nome||'aluno'} (categoria ${aula.categoria}). Para registrar a presença, conte como o aluno terminou as aulas. As respostas ficam com a Gerência.`,'in-muted'));

 const f=el('form',null,'in-checklist-form');f.noValidate=true;
 const erro=el('p',null,'in-error');erro.setAttribute('role','alert');
 const apto=segmentado(id+'-apto',[['true','Sim, está apto'],['false','Ainda não','alerta']]);
 const condicao=segmentado(id+'-condicao',CONDICOES);
 const nota=segmentado(id+'-nota',Array.from({length:11},(_,n)=>[String(n),String(n)]));nota.el.classList.add('in-af-notas');
 const mais=segmentado(id+'-mais',[['true','Sim'],['false','Não']]);
 const quantas=el('select');quantas.name='quantas';quantas.append(new Option('Escolha','',true,true),...Array.from({length:30},(_,n)=>new Option(String(n+1)+(n?' aulas':' aula'),String(n+1))));
 const cQuantas=el('label',null,'in-ck-campo in-af-quantas');cQuantas.append(el('span','Quantas aulas a mais?'),quantas);cQuantas.hidden=true;
 const obs=el('textarea');obs.name='observacoes';obs.maxLength=1000;obs.rows=3;obs.placeholder='Ex.: precisa treinar baliza e saída em ladeira.';
 const cObs=el('label',null,'in-ck-campo');cObs.append(el('span','Observações (opcional)'),obs);
 f.addEventListener('change',()=>{cQuantas.hidden=mais.value!=='true';erro.textContent='';});

 const corpo=el('div',null,'in-ck-corpo');
 corpo.append(secao('O aluno está apto para fazer a prova?',apto.el),secao('Como o aluno está na direção?',condicao.el),
  secao('Que nota você dá para o aluno? (0 a 10)',nota.el),secao('Seria necessário fazer mais aulas?',mais.el,cQuantas),secao('Observações',cObs));
 const cancelar=el('button','Cancelar','in-button');cancelar.type='button';cancelar.onclick=()=>d.close();
 const salvar=el('button','Registrar presença e avaliação','in-button in-primary');salvar.type='submit';salvar.dataset.avaliacaoEnviar='';
 const rodape=el('div',null,'in-checklist-acoes');rodape.append(cancelar,salvar);
 f.append(corpo,erro,rodape);d.append(cab,f);

 f.onsubmit=async e=>{
  e.preventDefault();erro.textContent='';
  const respostas={apto:apto.value,condicao:condicao.value,nota:nota.value,maisAulas:mais.value,quantas:quantas.value,observacoes:obs.value};
  const falta=faltando(respostas);
  if(falta.length){erro.textContent='Responda '+(falta.length>1?falta.slice(0,-1).join(', ')+' e '+falta.at(-1):falta[0])+'.';return;}
  salvar.disabled=cancelar.disabled=true;d.setAttribute('aria-busy','true');
  try{await enviar(montarAvaliacao(respostas));concluida=true;d.close();}
  catch(x){erro.textContent=x?.message||'Não foi possível registrar. Tente de novo.';}
  finally{salvar.disabled=cancelar.disabled=false;d.removeAttribute('aria-busy');}
 };
 d.oncancel=e=>{if(salvar.disabled)e.preventDefault();};
 d.onclose=()=>{d.remove();if(!concluida)aoCancelar?.();if(origem?.isConnected&&!document.querySelector('dialog[open]'))origem.focus();};
 document.body.append(d);d.showModal();titulo.focus();
 return d;
}
