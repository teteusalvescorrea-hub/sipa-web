// 14/12/2026 (rodada da agIA, requisito 2.1): as peças da lista "Alunos autorizados", pela prévia previa-busca-alunos
// aprovada pelo João. Seis colunas: Aluno (nome, CPF e telefone; o e-mail quando a busca achou por ele), Categoria (a
// combinação e os nomes), Unidades (a principal e a de carro), Etapa (a etapa, os selos do status e dos exames e o que
// falta), Agendamento (a habilitação para agendar, os selos da LADV e da modalidade e, embaixo, a situação do agendamento
// e das aulas) e Ações. Abaixo de 760 px de lista, cada aluno vira um bloco com rótulos (data-label) e "Ordenar por".
// As regras ficam em ../buscaAlunos.js; aqui só a tela.
import {el,botao,iconeSvg} from './uiOperador.js';
import {tornarOrdenavel} from '../../../shared/js/ordenacaoTabela.js';
import {formatarCpf,formatarTelefone} from '../../../shared/js/formatacao.js';
import {dataBrasilia} from '../../../shared/js/calendario.js';
import {bateuPorEmail,avisosDaEtapa,resumoDoAgendamento,pendenciasDeAptidao,statusDoAluno} from '../buscaAlunos.js';

export const COLUNAS_DA_BUSCA=Object.freeze(['Aluno','Categoria','Unidades','Etapa','Agendamento','Ações']);
const PEDIU_LIBERACAO='Pediu liberação';
const selo=(texto,tipo,extra)=>el('span',texto,'op-badge'+(tipo?' op-status-'+tipo:'')+(extra?' '+extra:''));
const curto=s=>el('span',s,'op-busca-nw');

export function tabelaDaBusca(linhas,{estado,aoMudar}){
    const wrap=el('div',undefined,'op-table-scroll'),table=el('table',undefined,'op-table op-busca-tabela'),head=el('thead'),tr=el('tr'),body=el('tbody');
    wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Lista de alunos');
    for(const t of COLUNAS_DA_BUSCA){const th=el('th',t);th.scope='col';tr.append(th);}head.append(tr);
    for(const {id,celulas} of linhas){const linha=el('tr');linha.dataset.aluno=id;celulas.forEach((v,i)=>{const td=el('td');td.dataset.label=COLUNAS_DA_BUSCA[i];td.append(...[v].flat().filter(x=>x!=null&&x!==false).map(x=>x instanceof Node?x:document.createTextNode(String(x))));linha.append(td);});body.append(linha);}
    table.append(head,body);tornarOrdenavel(table,{estado,aoMudar});wrap.append(table);return wrap;
}

export function celulaAluno(a,{termo,abrir}){
    const caixa=el('div',undefined,'op-busca-aluno'),nome=botao(a.nome,abrir,'op-link');nome.dataset.opAluno=a.id;
    const dados=el('small');dados.append(curto(formatarCpf(a.cpf)));if(a.telefone)dados.append(' · ',curto(formatarTelefone(a.telefone)));
    caixa.append(nome,dados);if(bateuPorEmail(a,termo))caixa.append(el('small',a.email));return caixa;
}
export const celulaCategoria=(rotulo,nomes)=>[el('strong',rotulo||'—','op-busca-cat'),nomes?el('small',nomes):null];
export const celulaUnidades=(principal,carro)=>[el('span',principal),carro?el('small','Carro: '+carro):null];

export function celulaEtapa(a,etapa){
    const selos=el('div',undefined,'op-aluno-etapa op-etapa-celula');selos.append(selo(etapa));
    const {selos:extras,notas}=avisosDaEtapa(a);
    for(const [t,tipo] of extras){const s=selo(t,tipo);s.dataset.opSeloBusca=t;selos.append(s);}
    return [selos,...notas.map(n=>el('small',n))];
}

// situacao: {id,rotulo} do status único (null sem contrato no modo local); titulo: a dica do selo (tituloSituacao);
// extras: os selos da LADV e da modalidade.
export function celulaAgendamento(a,{situacao,titulo,falta,extras=[]}){
    const linha=el('div',undefined,'op-busca-hab'),pendencias=pendenciasDeAptidao(a);let principal;
    if(situacao?.id===4)principal=statusDoAluno(a)==='Bloqueio administrativo'?selo('Liberado · com bloqueio','erro'):el('span','Liberado','op-busca-ok');
    else if(situacao?.id===2)principal=selo('Pendente','pending');
    else if(situacao?.id===3){const em=a.contrato?.liberacaoSolicitadaEm;principal=el('span',PEDIU_LIBERACAO+(em?' · '+dataBrasilia(em).slice(0,5):''),'op-badge op-badge-liberacao');if(em)principal.dataset.opPedidoEm=em;}
    else if(situacao?.id===1||pendencias.length){
        const n=pendencias.length,detalhes=el('details',undefined,'op-busca-pendencias'),resumo=el('summary',(situacao?.rotulo||'Não elegível')+(n?' · '+n+(n===1?' pendência':' pendências'):''),'op-badge op-busca-nao-elegivel');
        resumo.dataset.opPendencias=a.id;detalhes.append(resumo);
        if(n){const lista=el('ul');for(const p of pendencias)lista.append(el('li',p));const corpo=el('div',undefined,'op-busca-falta');corpo.append(el('span','Falta para agendar:'),lista);detalhes.append(corpo);}
        else if(falta)resumo.title=falta;
        principal=detalhes;
    }
    if(principal){if(situacao){principal.dataset.opSituacaoLiberacao=String(situacao.id);if(titulo&&principal.tagName!=='DETAILS')principal.title=titulo;}linha.append(principal);}
    void extras;
    // 15/12/2026 (pedido do usuário): a coluna Agendamento mostra só a situação (o "Liberado" verde); a linha de baixo
    // ("Parado · 19 a agendar") e os selos da LADV e da modalidade saíram da lista (a LADV fica na ficha do aluno).
    return [linha.childElementCount?linha:null];
}
// "Carregando alunos…" (a prévia): seis linhas de esqueleto, escondidas do leitor de tela (o aviso fica na contagem).
const LARGURAS_ESQUELETO=[82,40,66,64,74,46];
export function tabelaCarregando(){
    const wrap=el('div',undefined,'op-table-scroll'),table=el('table',undefined,'op-table op-busca-tabela'),head=el('thead'),tr=el('tr'),body=el('tbody');
    for(const t of COLUNAS_DA_BUSCA){const th=el('th',t);th.scope='col';tr.append(th);}head.append(tr);
    for(let i=0;i<6;i++){const linha=el('tr');linha.setAttribute('aria-hidden','true');COLUNAS_DA_BUSCA.forEach((t,c)=>{const td=el('td'),barra=el('span',undefined,'op-busca-skel');td.dataset.label=t;barra.style.width=LARGURAS_ESQUELETO[c]+'%';td.append(barra);if([0,3,4].includes(c))td.append(el('span',undefined,'op-busca-skel'));linha.append(td);});body.append(linha);}
    table.append(head,body);wrap.append(table);return wrap;
}
export function listaVazia(aoLimpar){
    const caixa=el('div',undefined,'op-empty op-busca-vazio'),icone=el('span',undefined,'op-icon op-icon-large');icone.append(iconeSvg('search'));
    const limpar=botao('Limpar filtros',aoLimpar);limpar.dataset.opLimparVazio='';
    caixa.append(icone,el('h3','Nenhum aluno encontrado com esses filtros.'),el('p','Revise os filtros ou limpe a busca.'),limpar);return caixa;
}

// Etiquetas dos filtros ativos ("Categoria: A+D ×"). Ao remover uma, o foco vai para a próxima (ou para "Mais filtros").
export function etiquetasDosFiltros(caixa,ativos,{aoRemover,focoFinal}){
    caixa.replaceChildren();caixa.hidden=!ativos.length;if(!ativos.length)return;
    caixa.append(el('span','Filtros ativos:'));
    ativos.forEach(({chave,rotulo,valor},i)=>{const b=botao('',()=>aoRemover(chave,()=>{const chips=[...caixa.querySelectorAll('.op-busca-chip')];(chips[i]||chips[i-1]||focoFinal)?.focus();}),'op-busca-chip');
        b.title='Remover este filtro';b.setAttribute('aria-label','Remover filtro '+rotulo+': '+valor);b.dataset.opRemoverFiltro=chave;const x=el('span','×');x.setAttribute('aria-hidden','true');b.append(rotulo+': '+valor,x);caixa.append(b);});
}
