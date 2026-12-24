// 07/12/2026 (rodada da agIA, decisão #15 a): "Alterar tipo das aulas" na ficha do aluno (aba Aulas). A Gerência e o
// Master escolhem a contratação, o tipo novo (1 a 5, sem o atual) e a justificativa; a API (POST
// contratacoes/{id}/tipo-aula) troca o tipo do lote e das aulas dele, menos as de reposição de aula por atestado, e grava
// o evento 13 em cada aula. O botão só aparece para a Gerência e o Master, nas contratações que a API marca com
// podeAlterarTipo (Contratações A, escopo de gravação e painel). A API confere tudo de novo (403, 400 e 409).
import {Post} from '../../../shared/js/api.js';
import {textoErro} from '../../../shared/js/apiErro.js';
import {MARCA} from '../../../shared/js/marca.js';
import {OPCOES_TIPO_AULA,TIPOS_AULA,REPOSICAO_ATESTADO,idTipoAula,opcoesTipoAula,textoAulasPorTipo} from '../../../shared/js/tiposAula.js';
import {formularioAdministrativo} from '../../../shared/components/formularioAdministrativo.js';
import {el,botao} from './uiOperador.js';

export const JUSTIFICATIVA_MINIMA=5,JUSTIFICATIVA_MAXIMA=2000;
export const MENSAGEM_JUSTIFICATIVA='Informe a justificativa da alteração (de 5 a 2000 caracteres).';
export const MENSAGEM_TIPO='Escolha o novo tipo das aulas.';
export const MENSAGEM_MESMO_TIPO='A contratação já está com este tipo.';
export const MENSAGEM_SUCESSO='Tipo das aulas atualizado.';

// Os painéis que trocam o tipo: Gerência e Master (o Administrador de Frotas, também nível 3, não).
export const PAINEIS_QUE_ALTERAM_TIPO=Object.freeze(['gerencia','master']);
export const painelAlteraTipo=identidade=>PAINEIS_QUE_ALTERAM_TIPO.includes(identidade?.perfil);

// A letra da categoria: a da API vem como {valor: 2, descricao: "Categoria B — Carro"}; a adaptada, como "B".
const LETRAS_CATEGORIA=Object.freeze({1:'A',2:'B',3:'D'});
const letraCategoria=x=>typeof x==='string'?(/^[ABD]$/.test(x)?x:null):/^[ABD]$/.test(x?.descricao)?x.descricao:LETRAS_CATEGORIA[Number(x?.valor)]??null;

// As contratações que a API deixa trocar (podeAlterarTipo): as da resposta da API (aluno.api.contratacoes) ou as já
// adaptadas (aluno.contratacoes), com o tipo atual em número e um rótulo curto.
export function contratacoesAlteraveis(aluno){
 const lista=Array.isArray(aluno?.api?.contratacoes)?aluno.api.contratacoes:Array.isArray(aluno?.contratacoes)?aluno.contratacoes:[];
 return lista.filter(c=>c?.id&&c.podeAlterarTipo===true).map(c=>{
  const tipoAula=idTipoAula(c.tipoAulaId??c.tipoAula),quantidade=Number(c.quantidadeAulas??c.quantidade)||0;
  const nome=c.pacoteNome||c.pacote||'Aulas avulsas',categorias=[...new Set((c.categorias||[]).map(letraCategoria).filter(Boolean))].join('/');
  const textoCategoria=categorias&&!nome.toLocaleLowerCase('pt-BR').includes('categoria '+categorias.toLocaleLowerCase('pt-BR'))?'Categoria '+categorias:'';
  const rotulo=[nome,quantidade?quantidade+(quantidade===1?' aula':' aulas'):'',textoCategoria,TIPOS_AULA[tipoAula]?.nome||''].filter(Boolean).join(' · ');
  return Object.freeze({id:c.id,tipoAula,rotulo});
 });
}

// O botão aparece: Gerência ou Master e pelo menos uma contratação com podeAlterarTipo.
export const podeAlterarTipoAula=(identidade,aluno)=>painelAlteraTipo(identidade)&&contratacoesAlteraveis(aluno).length>0;

// A mesma conferência da API, antes de enviar.
export function validarAlteracaoTipo({tipoAula,atual,justificativa}={}){
 const erros=[],tipo=Number(tipoAula),texto=String(justificativa??'').trim();
 if(!OPCOES_TIPO_AULA.some(([id])=>Number(id)===tipo))erros.push(MENSAGEM_TIPO);
 else if(tipo===idTipoAula(atual))erros.push(MENSAGEM_MESMO_TIPO);
 if(texto.length<JUSTIFICATIVA_MINIMA||texto.length>JUSTIFICATIVA_MAXIMA)erros.push(MENSAGEM_JUSTIFICATIVA);
 return erros;
}

export const corpoAlteracaoTipo=(tipoAula,justificativa)=>({tipoAula:Number(tipoAula),justificativa:String(justificativa??'').trim()});
export const rotaAlteracaoTipo=id=>`contratacoes/${encodeURIComponent(id)}/tipo-aula`;

// A confirmação, na voz da agIA (D6 da análise 4, com o nome da decisão #5).
export const textoConfirmacaoTipo=()=>`A ${MARCA} vai atualizar o tipo de todas as aulas desta contratação, inclusive as realizadas e as canceladas. As ${TIPOS_AULA[REPOSICAO_ATESTADO].nome.toLocaleLowerCase('pt-BR').replace(/^reposição/,'reposições')} (${TIPOS_AULA[REPOSICAO_ATESTADO].sigla}) ficam como estão.`;

// O POST da troca: o do serviço, quando existe (o integrado descarta o cache das leituras); senão, a rota direta.
export async function alterarTipoAulaContratacao(servico,id,tipoAula,justificativa,post=Post){
 if(typeof servico?.alterarTipoAulaContratacao==='function')return servico.alterarTipoAulaContratacao(id,Number(tipoAula),String(justificativa??'').trim());
 try{return await post(rotaAlteracaoTipo(id),corpoAlteracaoTipo(tipoAula,justificativa));}
 catch(e){const n=new Error(textoErro(e));n.status=e?.status;if(Array.isArray(e?.erros))n.mensagens=e.erros.map(x=>x?.mensagem??x).filter(x=>typeof x==='string');throw n;}
}

// O formulário: a contratação (com mais de uma), o tipo novo sem o atual e a justificativa. aoConcluir recebe a resposta
// da API ({tipoAnterior, tipoAula, aulasAtualizadas, aulasAtestadoMantidas, mensagem}).
export function abrirAlterarTipoAula({raiz,servico,aluno,aoConcluir}={}){
 const lista=contratacoesAlteraveis(aluno);if(!lista.length)return null;
 const opcoesDoTipo=c=>[['','Selecione o novo tipo'],...opcoesTipoAula({exceto:c?.tipoAula})];
 const campos=[...(lista.length>1?[['contratacao','Contratação','select',lista[0].id,lista.map(c=>[c.id,c.rotulo])]]:[]),['tipoAula','Novo tipo das aulas','select','',opcoesDoTipo(lista[0])],['justificativa','Justificativa','textarea','']];
 const descricao=(lista.length===1?lista[0].rotulo+'. ':'')+textoConfirmacaoTipo();
 const dialogo=formularioAdministrativo(raiz,'Alterar tipo das aulas',campos,async d=>{
  const contratacao=lista.find(c=>c.id===d.contratacao)||lista[0];
  const erros=validarAlteracaoTipo({tipoAula:d.tipoAula,atual:contratacao.tipoAula,justificativa:d.justificativa});
  if(erros.length)throw new Error(erros.join(' '));
  const resposta=await alterarTipoAulaContratacao(servico,contratacao.id,d.tipoAula,d.justificativa);
  await aoConcluir?.(resposta);
 },{confirmacao:false,descricao});
 dialogo.dataset.opAlterarTipoAula='';
 const seletor=dialogo.querySelector('select[name=contratacao]'),tipo=dialogo.querySelector('select[name=tipoAula]');
 seletor?.addEventListener('change',()=>{const c=lista.find(x=>x.id===seletor.value);tipo.replaceChildren(...opcoesDoTipo(c).map(([valor,texto])=>{const o=el('option',texto);o.value=valor;return o;}));tipo.value='';});
 return dialogo;
}

// O botão da aba Aulas da ficha; null para quem não pode.
export function botaoAlterarTipoAula({raiz,servico,aluno,aoConcluir}={}){
 if(!podeAlterarTipoAula(servico?.identidade,aluno))return null;
 const b=botao('Alterar tipo das aulas',()=>abrirAlterarTipoAula({raiz,servico,aluno,aoConcluir}),'op-button op-button-outline');
 b.dataset.opAlterarTipoAula='';
 return b;
}

// "Aulas por tipo" em cada categoria da aba Aulas: "Por tipo: Pacote inicial 10 · Aula extra 2 · A.T. 1"; null sem aulas.
export function linhaAulasPorTipo(aulas,categoria){
 const texto=textoAulasPorTipo(aulas,{categoria});if(!texto)return null;
 const p=el('p','Por tipo: '+texto,'op-help op-resumo-tipos');p.dataset.opAulasPorTipo=categoria||'';
 return p;
}
