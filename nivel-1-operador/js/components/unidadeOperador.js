// 15/12/2026 (pedido do João: o clique dos indicadores leva direto ao lugar): as idas já filtradas (contrato no topo de
// idasUnidade.js). No topo e fora do bloco de imports de propósito: a feature/agia mexe no fim dele.
import {criarIdas} from './idasUnidade.js';
import {guardarUnidadeEscolhida} from '../../../shared/js/permissoesAdministrativas.js';
import {MARCA} from '../../../shared/js/marca.js';
import {confirmarExclusao} from '../../../shared/components/excluirCadastro.js';
import {confirmarAcao} from '../../../shared/components/confirmarAcao.js';
import {montarAcessoAluno} from './redefinirSenhaAluno.js';
import {mostrarSenhaProvisoria} from '../../../shared/components/senhaProvisoria.js';
import {montarDetalhesRecurso} from './detalhesRecurso.js';
import {gerirSituacaoRecurso,alternarSituacaoRecurso,formularioAdministrativo} from '../../../shared/components/formularioAdministrativo.js';
import {abrirFichaInstrutor} from './fichaInstrutor.js';
import {montarFrotaVeiculo,contagem} from './frotaVeiculo.js';
import {abrirRealocacao} from './realocacao.js';
import {cartaoSubstituicoes} from './substituicao.js';
import {cartaoSenha} from '../../../shared/components/alterarSenha.js';
import {cartaoSit} from './relatorioSit.js';
import {cartaoDiasProva} from './diasProva.js';
import {blocoDocumentosAluno} from './documentosAluno.js';
import {cartaoPedidosAulas,cartaoChatEquipe} from './fase8Equipe.js';
import {TIPOS_CNH,ROTULO_MODALIDADE} from '../../../shared/js/services/administracaoIntegrada.js';
import {montarVerificacoesMedicas} from './verificacoesMedicas.js';
import {CAMBIOS,nomeCambio,unidadeCarroPermitida} from '../../../shared/js/operacaoCarro.js';
import {montarReservaRecepcao} from './reservaRecepcao.js';
import {botaoCadastroRecurso,abrirFormularioInstrutor,abrirFormularioVeiculo} from './cadastroRecurso.js';
import {AVISO_ONIBUS,NOMES_CATEGORIA,LOCAIS_ONIBUS,rotuloCategoria,OPCOES_MATRICULA,textoDaPista} from '../../../shared/js/categorias.js';
import {marcarErrosDoServidor} from '../../../shared/js/errosDeCampo.js';
import {montarEdicaoCadastro,montarJornada,etapaAtual,montarExamesProvas,montarProvas,montarHistoricoProvas,montarLinhaTempo} from './fichaEvolucao.js';
import {montarAbaJornada,faixaDaLiberacao,abaDaFicha,temJornadaNaFicha} from './jornadaFicha.js';
import {el,botao,campo,select,entrada,modal,card,iconeSvg,mostrarToast,campoArquivo,mostrarAviso} from './uiOperador.js';
import {montarEstruturaOperador} from './painelOperador.js';
import {menuAcoes} from '../../../shared/components/menuAcoes.js';
import {notaNaLista} from '../../../shared/components/avaliacoesInstrutorEquipe.js';
import {abrirEnvioArquivo} from './enviarArquivoAluno.js';
import {tornarOrdenavel,ordenarLinhas,estadoOrdenacao} from '../../../shared/js/ordenacaoTabela.js';
import {montarAgenda} from './agendaOperador.js';
import {criarDetalhesAula} from './aulaOperador.js';
import {UNIDADES,principal,carro,unidade,paresNaUnidade,consultarRecursos,situacaoLiberacaoDoAluno,faltaParaHabilitar,faltaParaValidar,textoAulasDepoisDoVencimento,seloLadv,textoLadvEnviada,desfechoDoCadastro} from '../dominioOperador.js';
import {hojeBrasil,formatarData,dataBrasilia,horaBrasilia,somarDias,comFusoBrasil} from '../../../shared/js/calendario.js';
import {formatarCpf,ativarMascaraCpf,formatarTelefone,nomeDoVeiculo} from '../../../shared/js/formatacao.js';
import {nomeUnidadeInstitucional} from '../../../shared/js/catalogoUnidades.js';
import {OPCOES_TIPO_AULA,TIPOS_AULA} from '../../../shared/js/tiposAula.js';
import {botaoAlterarTipoAula,linhaAulasPorTipo} from './alterarTipoAula.js';
import {montarAtestadosAluno,garantirCssAtestados} from './atestadosAluno.js';
// 07/12/2026 (plano item 7): a visão "Pendências" das Liberações.
import {montarPendenciasAlunos} from './pendenciasAlunos.js';
// 14/12/2026 (rodada da agIA, 2.1): a busca de alunos nova (prévia previa-busca-alunos).
import {STATUS_DO_ALUNO,SITUACOES_DOS_EXAMES,SITUACOES_DAS_AULAS,SITUACOES_DO_AGENDAMENTO,HABILITACAO_PARA_AGENDAR,ETAPAS_DA_BUSCA,MENSAGEM_BUSCA_CURTA,buscaCurta,filtrarAlunos,ordenarAlunos as ordenarPelaColuna,filtrosAtivos,contarMaisFiltros,textoMaisFiltros,statusDoAluno,ordemDaEtapa,ordemDaHabilitacao,nomesDasCategorias,FILTRO_DO_EVENTO,valorDoEvento} from '../buscaAlunos.js';
import {tabelaDaBusca,celulaAluno,celulaCategoria,celulaUnidades,celulaEtapa,celulaAgendamento,listaVazia,tabelaCarregando,etiquetasDosFiltros} from './buscaAlunosLista.js';

const nomeUnidade=u=>nomeUnidadeInstitucional(unidade(u));
const textoData=d=>d?formatarData(d):'Não informada';
const dataHoraCurta=d=>d?dataBrasilia(d)+' às '+horaBrasilia(d):'Não informado';
// Campos da ficha: o valor pode ser texto ou nó (etiqueta, link de ação).
// Contratação na ficha: 'Pacote X · 15 aulas · B' ou 'Avulsa · 15 aulas · B'; recusadas ficam de fora.
// 17/11/2026 (pedido do usuário): a contratação em etiquetas, uma por pacote ("Moto (A) · 20 aulas"), no lugar do texto corrido.
const NOME_CAT_FICHA={A:'Moto',B:'Carro',D:'Ônibus'};
function contratacoesFicha(lista){const ativas=(lista||[]).filter(c=>c.status!=='Recusado');if(!ativas.length)return 'Nenhuma contratação';const caixa=el('div',undefined,'op-ficha-contratacoes');for(const c of ativas){const cats=(c.categorias||[]).map(x=>(NOME_CAT_FICHA[x]||x)+' ('+x+')').join(' + ')||'Categoria não informada';const t=el('span',cats+' · '+c.quantidade+' aulas'+(c.tipoAula?' · '+c.tipoAula:'')+(c.status&&c.status!=='Aprovado'?' · '+c.status:''),'op-ficha-contratacao');t.title=c.pacote?'Pacote '+c.pacote:'Contratação avulsa';caixa.append(t);}return caixa;}
const textoContratacoes=lista=>lista.filter(c=>c.status!=='Recusado').map(c=>[c.pacote?'Pacote '+c.pacote:'Avulsa',c.quantidade+' aulas',c.categorias.join('/'),c.tipoAula||'',c.status&&c.status!=='Aprovado'?c.status:''].filter(Boolean).join(' · ')).join('; ')||'Nenhuma contratação';
function camposFicha(itens){const dl=el('dl',undefined,'op-fields op-ficha-campos');for(const [k,v] of itens){const item=el('div'),dd=el('dd');dd.append(v instanceof Node?v:document.createTextNode(v==null||v===''?'Não informado':String(v)));item.append(el('dt',k),dd);dl.append(item);}return dl;}
function blocoFicha(titulo,...filhos){const s=el('section',undefined,'op-ficha-bloco');s.append(el('h4',titulo),...filhos);return s;}
const badge=t=>el('span',t,'op-badge');
// Coluna Ações das listas (como no Simplea): chave ativo/inativo e o ⋯ que abre os detalhes.
function chaveSituacao(ativo,nome,aoClicar){const b=el('button',undefined,'op-chave');b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',String(!!ativo));b.setAttribute('aria-label',(ativo?'Inativar ':'Ativar ')+nome);b.title=ativo?'Ativo: clique para inativar':'Inativo: clique para ativar';b.onclick=aoClicar;return b;}
// Ação principal da seção no cabeçalho da página (como o "+ Cadastrar aluno"): um botão por seção, mostrado só nela.
function colocarNoTopo(secao,botaoAcao){const ancora=document.querySelector('[data-op-cadastro]');if(!ancora)return;document.querySelector(`[data-op-acao-topo="${secao}"]`)?.remove();
    botaoAcao.className='op-button op-button-primary';botaoAcao.dataset.opAcaoTopo=secao;if(!botaoAcao.querySelector('svg'))botaoAcao.prepend(iconeSvg('plus'));ancora.after(botaoAcao);}
// Status do aluno (decisão do João em 31/10): não existe mais o "Pendente". Inativo, Incompleto (faltam dados) ou a etapa
// da jornada até a habilitação — calculada aqui quando a ficha já trouxe exames e provas, senão a que a API manda.
// 08/12/2026 (rodada da agIA, B2): no modo API, a etapa vem sempre da API (etapaAtual devolve a da lista), que agora separa
// a "Avaliação psicológica" dos exames médicos.
const ETAPAS_ALUNO=['Incompleto','Exames médicos','Avaliação psicológica','Prova teórica','Aulas práticas','Prova prática','Habilitado','Inativo'];
// 07/12/2026 (rodada da agIA, B1, #23): o e-mail é opcional para o aluno com CPF; sem ele, o cadastro não fica Incompleto.
// 14/12/2026 (rodada da agIA, 2.1): o Inativo e o Incompleto pela mesma regra da lista e da API (statusDoAluno: sem
// telefone não fica Incompleto); senão, a etapa.
const situacaoCadastro=a=>{const s=statusDoAluno(a);return s==='Inativo'||s==='Incompleto'?s:etapaDaBusca(a);};
// 14/12/2026 (rodada da agIA, 2.1): a etapa da busca sem o Inativo e o Incompleto (agora são o Status do aluno): o aluno
// inativo ou incompleto continua no filtro da etapa em que está.
const etapaDaBusca=a=>(a.examesAdministrativos||a.tentativasProvas?etapaAtual(a):a.etapa)||'Exames médicos';
function campos(itens) {const dl=el('dl',undefined,'op-fields');for(const [k,v] of itens){const item=el('div');item.append(el('dt',k),el('dd',v==null||v===''?'Não informado':String(v)));dl.append(item);}return dl;}
function tabela(titulos,linhas,vazio='Nenhum registro disponível.',ordem) {
    const wrap=el('div',undefined,'op-table-scroll'), table=el('table',undefined,'op-table'),head=el('thead'),tr=el('tr'),body=el('tbody');
    wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',titulos.join(', '));
    titulos.forEach(t=>{const th=el('th',t);th.scope='col';tr.append(th);});head.append(tr);
    linhas.forEach(valores=>{const linha=el('tr');valores.forEach(v=>{const td=el('td');td.append(v instanceof Node?v:document.createTextNode(String(v??'Não informado')));linha.append(td);});body.append(linha);});
    if(!linhas.length){const row=el('tr'),td=el('td',vazio,'op-demo-no-results');td.colSpan=titulos.length;row.append(td);body.append(row);}
    table.append(head,body);tornarOrdenavel(table,ordem);wrap.append(table);return wrap;
}

// 16/11/2026 (bug apontado pelo usuário): o aluno com moto, carro e ônibus aparecia como "AB". A lista, o filtro, a ficha
// e as aulas extras usam todas as categorias do aluno (a.categorias, da API); sem ela, vale o campo antigo (a.categoria).
const categoriasDoAluno=a=>a?.categorias?.length?a.categorias:['A','B','D'].filter(c=>String(a?.categoria||'').includes(c));
// 07/12/2026 (rodada da agIA, B1, #13): o rótulo da combinação ("A+D"; as antigas pelas letras).
const textoCategorias=a=>rotuloCategoria(categoriasDoAluno(a).join(''));
const temCategoria=(a,filtro)=>[...String(filtro)].every(c=>categoriasDoAluno(a).includes(c));
export async function montarUnidade(raiz,template,servico,{sair,avisoInicial=''}) {
    const identidade=servico.identidade, propria=unidade(identidade.unidade), permissoes=identidade.permissoes;
    let dados=await servico.consultar(), pagina=1, agenda, alunoAtual, atualizando=false;
    const $=s=>raiz.querySelector(s), painel=id=>$(`[data-op-panel=${id}]`);
    const navegacao=montarEstruturaOperador(raiz,template,{aoSair:sair});
    // 09/11/2026: o Lançamento no SIT tem seção própria na barra lateral (Recepção) e um indicador no Início.
    const comSit=!!servico.relatorioSit&&(servico.identidade?.nivel||1)===1;
    let pendentesSit=null;
    async function contarSit(){if(!comSit)return;try{const r=await servico.relatorioSit(somarDias(hojeBrasil(),-1));pendentesSit=(r?.itens||[]).filter(i=>!i.lancado).length;}catch{pendentesSit=null;}
        navegacao.marcarContador?.('sit',pendentesSit||0,'aulas para lançar no SIT');const n=raiz.querySelector('[data-op-metrica=sit] strong');if(n)n.textContent=pendentesSit==null?'—':String(pendentesSit);}
    // 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): as idas dos
    // indicadores (contrato no topo de idasUnidade.js), no ctx do Para resolver (Recepção) e em ui.idas (Gerência e Master,
    // pelo painelAdministrativo.js). As seções que montam no clique (SIT, Provas, Antecipação, Mensagens) leem o destino
    // pendente; as já montadas (Verificações, Liberações) recebem o destino logo depois do clique.
    const idas=criarIdas({raiz,navegar:id=>navegacao.navegar(id),painel,ficha:()=>ficha,abrirFicha:(id,aba,o)=>abrirFicha(id,aba,o),aulas:()=>dados.aulas,
        abrirDetalhes:a=>detalhes.abrir(a),recursos:()=>dados.recursos,realocar:servico.realocar?origem=>realocar(origem):undefined,agenda:()=>agenda});
    idas.aoAbrirSecao('verificacoes',({aba,solicitacaoId})=>{if(aba)medicas?.mostrarAba(aba);if(solicitacaoId)medicas?.abrir(solicitacaoId);});
    idas.aoAbrirSecao('liberacoes',({visao,busca,periodo})=>{if(visao)estadoLib.visao=visao;if(busca!=null)estadoLib.busca=String(busca);if(periodo!=null)estadoLib.periodo=String(periodo);liberacoes();});
    navegacao.idas=idas; // vai no ui devolvido (o return espalha a navegacao) sem mexer na linha do return
    // 13/11/2026: a seção "Provas" (dias de prova) também na Recepção, logo depois de "Agendas"; recarrega ao abrir.
    if(servico.diasProva&&(servico.identidade?.nivel||1)===1&&identidade.permissoes.includes('registrar-frequencia')){const hostProvas=navegacao.registrarSecao('provas','Provas','Os dias de prova prática: quantos alunos vão, com qual instrutor e com qual veículo.');
        const linkProvas=raiz.querySelector('[data-op-nav=provas]'),linkAgenda=raiz.querySelector('[data-op-nav=agenda]');if(linkProvas&&linkAgenda)linkAgenda.after(linkProvas);
        const montarProvas=()=>hostProvas.replaceChildren(cartaoDiasProva(servico,{...idas.pegarDestino('provas'),veiculos:(dados.recursos||[]).filter(r=>r.tipo==='Veículos'&&r.ativo!==false),instrutores:(dados.recursos||[]).filter(r=>r.tipo==='Instrutores'&&r.ativo!==false),alunos:dados.alunos||[]}));linkProvas?.addEventListener('click',montarProvas);}
    // 25/11/2026 (pedido do usuário): "Liberações" no menu, logo depois de "Alunos", com o número de pedidos pendentes.
    const comLiberacoes=!!servico.liberarAgendamentoDoAluno&&identidade.perfil!=='frota';
    if(comLiberacoes){navegacao.registrarSecao('liberacoes','Liberações para agendar','Alunos que pediram para agendar as próprias aulas práticas. Confira a ficha e habilite o agendamento.');
        const linkLib=document.querySelector('.sipa-sidebar-menu [data-op-nav=liberacoes]'),linkAlunos=document.querySelector('.sipa-sidebar-menu [data-op-nav=alunos]');if(linkLib&&linkAlunos)linkAlunos.after(linkLib);
        if(linkLib)linkLib.lastChild.textContent='Liberações';}
    // 06/12/2026 (indicadores): "Para resolver" no menu da Recepção, logo depois do Início: as listas do dia (tela em
    // paraResolver.js, baixada no 1º clique; ao voltar ao item, só relê). Só a Recepção (a Gerência e o Master têm os
    // Indicadores). ctx: as idas para as telas que já existem ("Ver todos" e o clique em cada item).
    if(servico.indicadoresRecepcao&&(identidade.nivel||1)===1&&identidade.perfil!=='frota'){const hostResolver=navegacao.registrarSecao('para-resolver','Para resolver','');
        // 15/12/2026: as idas de idasUnidade.js (abrir com destino, abrirAlunos, abrirFicha com bloco, realocar, agenda...).
        const ctxResolver={servico,raiz,identidade,...idas};
        const montarResolver=async()=>{try{if(hostResolver.indicadores?.recarregar&&hostResolver.firstElementChild){await hostResolver.indicadores.recarregar();return;}
            await (await import('./paraResolver.js')).montarParaResolver(hostResolver,ctxResolver);}catch(e){hostResolver.textContent=e.message;}};
        raiz.querySelector('[data-op-nav=para-resolver]')?.addEventListener('click',montarResolver);}
    if(comSit){const hostSit=navegacao.registrarSecao('sit','Lançamento no SIT','Confira as aulas agendadas e marque as que já foram lançadas no SIT do Detran.');
        const linkSit=raiz.querySelector('[data-op-nav=sit]');if(linkSit)linkSit.dataset.opUltimo='1';
        // 19/11/2026 (tarefa 18): o cartão monta no clique (antes já na entrada, com a seção fechada); o número do menu sai
        // do contarSit, que divide o pedido do dia com o cartão (cache curto do serviço).
        const montarSit=()=>hostSit.replaceChildren(cartaoSit(servico,{...idas.pegarDestino('sit'),aoMudar:contarSit}));
        raiz.querySelector('[data-op-nav=sit]')?.addEventListener('click',montarSit);contarSit();}
    raiz.addEventListener('close',e=>{if(e.target.matches('dialog'))e.target.querySelector(':scope>.op-modal-feedback')?.remove();},true);
    raiz.hidden=false;raiz.classList.add('op-mode-demo','op-unidade');
    $('.op-operator-label strong').textContent=identidade.nome;
    $('.op-operator-label small').textContent='Recepção (ADM 1)';
    $('.sipa-sidebar-unit-text strong').textContent=nomeUnidade(propria);
    $('.sipa-sidebar-unit-text small').textContent='Unidade vinculada';
    $('.op-unit-chip').textContent=nomeUnidade(propria);
    $('.op-notice').hidden=true;
    const feedback=el('p',avisoInicial,'op-demo-feedback');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.hidden=!avisoInicial;$('.op-header').after(feedback);
    const informar=(texto,erro=false)=>{
        if(!texto){feedback.hidden=true;return;}
        // A faixa da página fica oculta (decisão do João em 03/11): o aviso rápido no canto e o do diálogo bastam.
        feedback.textContent=texto;feedback.hidden=true;feedback.dataset.erro=String(erro);
        const aberto=[...raiz.querySelectorAll('dialog[open]')].at(-1);
        if(aberto){let aviso=aberto.querySelector(':scope>.op-modal-feedback');if(!aviso){aviso=el('p',undefined,'op-modal-feedback op-help');aberto.querySelector('.op-dialog-heading').after(aviso);}aviso.textContent=texto;aviso.setAttribute('role',erro?'alert':'status');}
        // 11/11/2026: o diálogo de baixo (a ficha) não fica com o aviso da ação anterior quando o de cima fecha.
        for(const outro of raiz.querySelectorAll('dialog[open]'))if(outro!==aberto){const antigo=outro.querySelector(':scope>.op-modal-feedback');if(antigo){antigo.textContent=texto;antigo.setAttribute('role',erro?'alert':'status');}}
        mostrarToast(texto,erro);
    };
    const tema=globalThis.SipaTema.montarBotao({texto:true});tema.dataset.opTema='';const contexto=el('div',undefined,'op-header-context');contexto.append($('.op-topbar .op-unit-chip'),tema);$('.op-topbar').append(contexto);
    // 13/11/2026: conta com mais de uma unidade (fora o Master, que tem o seletor próprio) troca a unidade de atendimento aqui.
    if(identidade.nivel!==3&&(identidade.unidades||[]).length>1){
        const ordem=['Cobilândia','Vila Velha','Itaparica','Santa Rita','Terra Vermelha','Novo Milênio'],minhas=[...ordem.filter(id=>identidade.unidades.includes(id)),...identidade.unidades.filter(id=>!ordem.includes(id))];
        const seletor=document.createElement('select');seletor.className='adm-unit op-unit-select';seletor.dataset.opUnidadeSeletor='';seletor.setAttribute('aria-label','Unidade de atendimento');seletor.title='Trocar a unidade de atendimento';
        for(const id of minhas)seletor.append(new Option(nomeUnidade(id),id,false,id===identidade.unidade));
        seletor.onchange=()=>{guardarUnidadeEscolhida(seletor.value,identidade.id);location.reload();};
        const chip=contexto.querySelector('.op-unit-chip');chip.hidden=true;chip.before(seletor);
        $('.sipa-sidebar-unit-text small').textContent='Unidade de atendimento';
    }
    const menu=botao('Menu',()=>{const aberto=$('.op-sidebar').classList.toggle('op-open');menu.setAttribute('aria-expanded',String(aberto));if(aberto)$('.op-sidebar a').focus();});menu.classList.add('op-menu-mobile');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-controls','op-menu-lateral');$('.op-sidebar').id='op-menu-lateral';$('.op-topbar').prepend(menu);
    raiz.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.op-sidebar').classList.contains('op-open')){$('.op-sidebar').classList.remove('op-open');menu.setAttribute('aria-expanded','false');menu.focus();}});
    raiz.querySelectorAll('[data-op-nav]').forEach(n=>n.addEventListener('click',()=>{$('.op-sidebar').classList.remove('op-open');menu.setAttribute('aria-expanded','false');}));
    const nomeNav=(id,nome)=>{const a=$(`[data-op-nav=${id}]`);a.lastChild.textContent=nome;};nomeNav('recursos','Veículos e recursos');nomeNav('agenda','Agendas');
    // Ordem do atendimento; verificações legadas continuam acessíveis na ficha.
    // 16/11/2026 (pedido do usuário): "Provas" logo abaixo de "Agendas". Antes ela ficava fora desta lista e, com os outros
    // itens movidos para o fim, acabava no topo do menu.
    const nav=$('.sipa-sidebar-menu');for(const id of ['visao-geral','para-resolver','alunos','liberacoes','cadastro','agenda','provas','instrutores','recursos','verificacoes','perfil']){const link=$(`[data-op-nav=${id}]`);if(link)nav.append(link);}$('[data-op-nav=perfil]')?.setAttribute('data-op-ultimo',''); // 18/11/2026: as seções que entram depois (Antecipação, Mensagens, SIT) ficam antes de Meu perfil
    // 09/11/2026: o Lançamento no SIT fica por último (as seções registradas depois entram antes dele).
    for(const n of nav.querySelectorAll('[data-op-ultimo]'))nav.append(n);
    $('.sipa-sidebar-logo').href='#visao-geral';$('.sipa-sidebar-logo').addEventListener('click',e=>{e.preventDefault();navegacao.navegar('visao-geral');});
    const antigo=$('[data-op-dialog]');antigo.remove();
    // O listener antigo pertence à estrutura e só abria o diálogo sem dados.
    const cadastrar=$('[data-op-cadastro]'),novo=cadastrar.cloneNode(true);cadastrar.replaceWith(novo);novo.addEventListener('click',()=>abrirCadastro());
    // O cadastro do aluno abre em popup (decisão do João em 31/10): o link do menu e o atalho não trocam de aba.
    raiz.addEventListener('click',e=>{if(e.target.closest('[data-op-nav=cadastro],[data-op-go=cadastro]')){e.preventDefault();e.stopImmediatePropagation();abrirCadastro();}},true);

    // A agenda lê o estado várias vezes por horário: ele só é refeito quando os dados mudam (cada consulta troca o objeto).
    let origemAgenda=null,estadoAgendaAtual=null,recursosAgenda=new Map();
    const estadoAgenda=()=>{if(origemAgenda!==dados){origemAgenda=dados;recursosAgenda=new Map();estadoAgendaAtual={...dados,alunos:[...dados.alunos,...dados.pista],recursos:dados.recursos.map(r=>({...r,unidade:unidade(r.unidade)})),aulas:dados.aulas.map(a=>({...a,unidade:unidade(a.unidade)}))};}return estadoAgendaAtual;};
    // Os recursos que cada acesso enxerga, uma vez por estado, e não uma cópia da frota a cada horário.
    const recursosDaAgenda=acesso=>{const e=estadoAgenda(),chave=(acesso.nivel||0)+'|'+acesso.unidade;if(!recursosAgenda.has(chave))recursosAgenda.set(chave,consultarRecursos(e,acesso));return recursosAgenda.get(chave);};
    const detalhes=criarDetalhesAula(raiz,estadoAgenda,{servico,executar});
    async function executar(acao,mensagem,apos) {
        if(atualizando)return false;atualizando=true;raiz.setAttribute('aria-busy','true');
        try{await acao();dados=await servico.consultar();atualizar();informar(mensagem);await apos?.();return true;}
        catch(e){const campos=marcarErrosDoServidor(e);informar(campos?(campos>1?'Corrija os campos destacados em vermelho.':'Corrija o campo destacado em vermelho.'):e.message||'Não foi possível concluir a operação.',true);return false;}
        finally{atualizando=false;raiz.removeAttribute('aria-busy');}
    }
    // Consultas que alimentam filtros nunca alteram a coleção persistida.
    // 07/12/2026 (Adriano 7.2 e 7.6): a modalidade de ingresso e a LADV também filtram, na mesma contagem e no "Limpar
    // filtros". Só com o contrato da API (o modo local não tem esses dados).
    const comContrato=!!servico.salvarContrato;
    // 14/12/2026 (rodada da agIA, 2.1, prévia previa-busca-alunos aprovada pelo João): a busca nova. Na linha: busca (nome,
    // CPF, telefone ou e-mail, a regra da API), Categoria, Status do aluno, Etapa e Unidade principal. Em "Mais filtros":
    // unidade de carro, as situações da API (#12: exames médicos, avaliação psicológica, aulas e agendamento; só com a API,
    // o modo local não tem esses dados), a habilitação para agendar e, com o contrato da API, a modalidade e a LADV.
    // Todos combináveis, com as etiquetas dos filtros ativos.
    const comSituacoes=comContrato;
    const filtros={busca:entrada('search'),categoria:select([['','Todas'],...OPCOES_MATRICULA]),status:select([['','Todos'],...STATUS_DO_ALUNO]),situacao:select([['','Todas'],...ETAPAS_DA_BUSCA]),principal:select([['','Todas'],...UNIDADES]),carro:select([['','Todas'],...UNIDADES]),
        ...(comSituacoes?{exames:select([['','Todos'],...SITUACOES_DOS_EXAMES]),psicologica:select([['','Todas'],...SITUACOES_DOS_EXAMES]),aulas:select([['','Todas'],...SITUACOES_DAS_AULAS]),agendamento:select([['','Todas'],...SITUACOES_DO_AGENDAMENTO])}:{}),
        // A habilitação para agendar sai do contrato (situacaoLiberacaoDoAluno): o modo local não tem, então não mostra.
        ...(comSituacoes?{habilitacao:select([['','Todas'],...HABILITACAO_PARA_AGENDAR])}:{}),
        ...(comContrato?{modalidade:select([['','Todas'],...TIPOS_CNH,['sem','Não informada']]),ladv:select([['','Todas'],['regular','Regular'],['vencida','Vencida'],['sem-validade','Sem validade'],['nao-informada','Não informada']])}:{})};
    filtros.busca.placeholder='Nome, CPF, telefone ou e-mail';filtros.busca.maxLength=200;filtros.busca.autocomplete='off';filtros.busca.dataset.opBusca='';
    const filtrosVazios=()=>Object.fromEntries(Object.keys(filtros).map(k=>[k,'']));let filtrosAplicados=filtrosVazios();
    const barra=el('form',undefined,'op-local-filters op-busca-filtros');barra.noValidate=true;barra.setAttribute('role','search');barra.setAttribute('aria-label','Pesquisa de alunos autorizados');
    function pesquisar(){const novos=Object.fromEntries(Object.entries(filtros).map(([k,c])=>[k,c.value]));if(pagina===1&&JSON.stringify(novos)===JSON.stringify(filtrosAplicados))return;filtrosAplicados=novos;pagina=1;listar();}
    barra.addEventListener('submit',e=>{e.preventDefault();pesquisar();});
    const NA_LINHA=['busca','categoria','status','situacao','principal'];
    const maisFiltros=el('details',undefined,'op-agenda-filter-panel op-busca-mais'),resumoMais=el('summary','Mais filtros'),painelMais=el('div',undefined,'op-busca-painel');maisFiltros.dataset.opMaisFiltros='';maisFiltros.append(resumoMais,painelMais);
    const ativos=el('div',undefined,'op-busca-ativos');ativos.hidden=true;ativos.dataset.opFiltrosAtivos='';
    const rotulosFiltro=[['busca','Buscar aluno'],['categoria','Categoria'],['status','Status do aluno'],['situacao','Etapa'],['principal','Unidade principal'],['carro','Unidade de carro'],['exames','Exames médicos'],['psicologica','Avaliação psicológica'],['aulas','Situação das aulas'],['agendamento','Situação do agendamento'],['habilitacao','Habilitação para agendar'],['modalidade',ROTULO_MODALIDADE],['ladv','LADV']].filter(([k])=>filtros[k]);
    for(const [k,t] of rotulosFiltro){
        const grupo=el('div',undefined,'op-aluno-filter'),label=el('label',t),linha=el('div',undefined,'op-aluno-filter-input'),lupa=botao('',pesquisar,'op-aluno-search-button');
        filtros[k].dataset.opFiltro=k;filtros[k].id=`op-alunos-filtro-${k}`;label.htmlFor=filtros[k].id;
        lupa.dataset.opPesquisar=k;lupa.setAttribute('aria-label',`Pesquisar com todos os filtros: ${t}`);lupa.title='Pesquisar com todos os filtros';
        lupa.append(iconeSvg('search'));
        // Dropdown aplica ao escolher (sem lupa); a lupa fica só na busca.
        if(k==='busca')linha.append(filtros[k],lupa);else{linha.append(filtros[k]);filtros[k].addEventListener('change',pesquisar);}grupo.append(label,linha);(NA_LINHA.includes(k)?barra:painelMais).append(grupo);
    }
    // 15/12/2026 (pedido da sessão de indicadores): filtros sem campo na tela, que só chegam pelo evento sipa-alunos-filtrar
    // (o clique num painel de indicadores): contrato, período do cadastro e o rótulo do painel. Viram etiquetas removíveis.
    const EXTRAS=[['contrato','Contrato'],['cadastradoDe','Cadastrado desde'],['cadastradoAte','Cadastrado até'],['painel','Indicador']];
    for(const [k] of EXTRAS){filtros[k]=entrada('hidden');filtros[k].dataset.opFiltro=k;filtros[k].addEventListener('change',pesquisar);}
    const rotulosEtiquetas=[...rotulosFiltro,...EXTRAS],SEM_CAMPO_NO_PAINEL=[...NA_LINHA,...EXTRAS.map(([k])=>k)];
    const limparFiltros=()=>{Object.values(filtros).forEach(c=>c.value='');filtrosAplicados=filtrosVazios();pagina=1;listar();};
    const limparBusca=botao('Limpar filtros',limparFiltros,'op-button op-button-outline');limparBusca.dataset.opLimparBusca='';const acoesBusca=el('div',undefined,'op-aluno-filter-actions');acoesBusca.append(limparBusca);barra.append(acoesBusca,maisFiltros,ativos);
    // A máscara de CPF saiu da busca (a prévia): o mesmo campo recebe telefone e e-mail, e a busca ignora a pontuação.
    filtros.busca.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();pesquisar();}});
    // Etiquetas dos filtros aplicados (a busca curta não conta) e o "Mais filtros · N ativo(s)".
    const textoDoFiltro=(k,v)=>k==='cadastradoDe'||k==='cadastradoAte'?formatarData(v):filtros[k].selectedOptions?.[0]?.textContent||v;
    function etiquetas(){
        const f=filtrosAplicados;
        // A etiqueta do painel (Indicador) tira o filtro inteiro que veio do clique.
        etiquetasDosFiltros(ativos,filtrosAtivos(f,rotulosEtiquetas,textoDoFiltro),{focoFinal:resumoMais,aoRemover:(k,focar)=>{if(k==='painel'){limparFiltros();focar();return;}filtros[k].value='';filtros[k].dispatchEvent(new Event('change'));if(k==='busca')pesquisar();focar();}});
        resumoMais.textContent=textoMaisFiltros(contarMaisFiltros(f,SEM_CAMPO_NO_PAINEL));
    }
    // 15/12/2026 (pedido da sessão de indicadores): o clique num painel abre Alunos e dispara no raiz
    // sipa-alunos-filtrar com {status, etapa, exames, psicologico, aulas, agendamento, liberacao, contrato, cadastradoDe,
    // cadastradoAte, unidadeId, rotulo}. Limpa os filtros, aplica os que a tela tem (valor fora das opções e chave
    // desconhecida ficam de fora) e lista.
    const chaveDaUnidade=id=>{const s=String(id??'').trim();if(!s)return '';if([...filtros.principal.options].some(o=>o.value===s))return s;
        for(const a of dados.alunos||[])for(const u of a.api?.unidades||[])if(String(u?.id??'')===s)return unidade(u.nome)||'';return unidade(s)||'';};
    function aplicarFiltroDoEvento(detalhe){
        if(!detalhe||typeof detalhe!=='object')return;
        Object.values(filtros).forEach(c=>c.value='');
        for(const [chave,campo] of Object.entries(FILTRO_DO_EVENTO)){
            const c=filtros[campo];if(!c||!Object.hasOwn(detalhe,chave))continue;
            const v=campo==='principal'?chaveDaUnidade(detalhe[chave]):valorDoEvento(campo,detalhe[chave]);if(!v)continue;
            if(c.tagName==='SELECT'){if([...c.options].some(o=>o.value===v))c.value=v;}else c.value=v;
        }
        filtrosAplicados=Object.fromEntries(Object.entries(filtros).map(([k,c])=>[k,c.value]));pagina=1;listar();
    }
    raiz.addEventListener('sipa-alunos-filtrar',e=>aplicarFiltroDoEvento(e.detail));
    const lista=el('div'),paginacao=el('nav',undefined,'op-local-pagination');paginacao.setAttribute('aria-label','Páginas de alunos');const quantidade=el('p',undefined,'op-help');quantidade.dataset.opContagem='';quantidade.setAttribute('role','status');lista.id='op-busca-lista';
    const cardAlunos=card('Alunos autorizados',barra,quantidade,lista,paginacao);painel('alunos').replaceChildren(cardAlunos);
    const ordemAlunos=estadoOrdenacao();
    // 24/11/2026 (pente-fino): o pedido de liberação para agendar aparece na lista, no Início e na aba Aulas, e o
    // "Habilitar agendamento" é o mesmo em todos os lugares.
    const pedidoDeLiberacao=a=>!!(a.contrato?.liberacaoSolicitadaEm&&!a.contrato?.agendamentoLiberadoEm);
    // 07/12/2026 (Adriano 6.1): o status único (Não elegível, Pendente, Pedido, Liberado) manda no "Habilitar agendamento":
    // só em Pendente ou Pedido; em Não elegível ele aparece desabilitado, com o que falta no título (a API recusa).
    const situacaoLib=a=>situacaoLiberacaoDoAluno(a),naoElegivel=a=>situacaoLib(a)?.id===1;
    const podeHabilitarAgendamento=a=>!!(a.contrato&&!a.contrato.agendamentoLiberadoEm&&situacaoLib(a)?.id!==4&&servico.liberarAgendamentoDoAluno&&permissoes.includes('anotar'));
    async function habilitarAgendamento(a,apos){if(naoElegivel(a))return;if(!await confirmarAcao(a.nome+' vai poder agendar as próprias aulas práticas. A '+MARCA+' avisa o aluno.',{titulo:'Habilitar agendamento',confirmar:'Habilitar'}))return;await executar(()=>servico.liberarAgendamentoDoAluno(a.id),'Agendamento habilitado. A '+MARCA+' avisou o aluno.',apos);}
    function botaoHabilitarAgendamento(a,apos){const b=botao('Habilitar agendamento',()=>habilitarAgendamento(a,apos),pedidoDeLiberacao(a)&&!naoElegivel(a)?'op-button op-button-primary':'op-button op-button-outline');b.dataset.opHabilitarAgendamento='';if(naoElegivel(a)){b.disabled=true;b.title=faltaParaHabilitar(a);}return b;}
    // 07/12/2026 (Adriano 6.1 e 7.6): os selos da lista e da ficha (status do agendamento, LADV e modalidade).
    const selo=(texto,classe)=>el('span',texto,'op-badge op-selo-'+(classe||'neutro'));
    const tituloSituacao=(a,s)=>{const c=a.contrato||{};return 'Agendamento pelo aluno: '+s.rotulo.toLocaleLowerCase('pt-BR')+(s.id===4&&c.agendamentoLiberadoEm?' em '+dataHoraCurta(c.agendamentoLiberadoEm):s.id===3&&c.liberacaoSolicitadaEm?' em '+dataHoraCurta(c.liberacaoSolicitadaEm):'')+'.'+(s.id===1?' '+faltaParaHabilitar(a):'');};
    const seloDaLadv=a=>{const t=seloLadv(a.ladv);if(!t)return null;const s=selo(t,a.ladv.regular?'ok':'pendente');s.dataset.opSeloLadv=String(a.ladv.situacaoId||0);return s;};
    // 14/12/2026 (rodada da agIA, 2.1): a lista nova (colunas Aluno, Categoria, Unidades, Etapa, Agendamento e Ações). A
    // ordenação usa a ordem da etapa e da habilitação, não o texto; abaixo de 760 px, um bloco por aluno (CSS).
    const chavesDeOrdem=[a=>a.nome,a=>textoCategorias(a),a=>nomeUnidade(principal(a)),a=>ordemDaEtapa(etapaDaBusca(a)),a=>ordemDaHabilitacao(a)];
    const ordenarAlunos=alunos=>ordenarPelaColuna(alunos,ordemAlunos,chavesDeOrdem);
    function linhaDoAluno(a,termo){
        const acoes=el('div',undefined,'op-linha-acoes');{const podeAlterar=!!servico.corrigirAluno&&permissoes.includes('corrigir-registro'),ativo=a.situacao!=='Inativo',chave=chaveSituacao(ativo,a.nome,()=>formularioAdministrativo(raiz,(ativo?'Inativar':'Ativar')+' aluno',[['justificativa','Justificativa','textarea','']],async d=>{await servico.corrigirAluno(a.id,{situacao:ativo?'Inativo':'Regular'},d.justificativa);await dadosAtualizados();},{descricao:a.nome+(ativo?' deixa de poder reservar aulas.':' volta a poder reservar aulas.')}));chave.dataset.opSituacaoAluno=a.id;if(!podeAlterar){chave.disabled=true;chave.title=(ativo?'Ativo':'Inativo')+' · sem permissão para alterar';}acoes.append(chave);}const podeEditar=permissoes.includes('editar-cadastro');
        // 07/12/2026 (Adriano 6.1): "Habilitar agendamento" no ⋯ só em Pendente ou Pedido; em Não elegível, desabilitado com o que falta.
        const habilitar=podeHabilitarAgendamento(a)?[naoElegivel(a)?['Habilitar agendamento',false,undefined,faltaParaHabilitar(a)]:['Habilitar agendamento',()=>habilitarAgendamento(a)]]:[];
        const menu=menuAcoes(a.nome,[['Visualizar',()=>abrirFicha(a.id),'olho'],['Editar',podeEditar&&(()=>abrirFicha(a.id,'cadastro',{editar:true})),'lapis'],['Enviar mensagem',podeEnviarMensagem()&&(()=>pedirMensagem(a))],...habilitar]);menu.gatilho.dataset.opAlunoAcoes=a.id;acoes.append(menu.caixa);
        // 06/12/2026 a 07/12/2026 (Adriano 6.1 e 7.2): o status do agendamento, as pendências (agora abrem com clique,
        // toque ou teclado) e o "Sem modalidade" (contrato sem modalidade de ingresso) seguem na lista, na coluna Agendamento.
        // 15/12/2026 (Matheus): o selo da LADV saiu da lista (fica só liberado ou não); continua na ficha do aluno.
        const sit=situacaoLib(a),extras=[];
        if(a.contrato&&!a.contrato.tipoCnh){const m=selo('Sem modalidade','pendente');m.title=ROTULO_MODALIDADE+' não informada.';m.dataset.opSemModalidade='';extras.push(m);}
        const cats=categoriasDoAluno(a);
        return {id:a.id,celulas:[celulaAluno(a,{termo,abrir:()=>abrirFicha(a.id)}),celulaCategoria(textoCategorias(a),nomesDasCategorias(cats)),celulaUnidades(nomeUnidade(principal(a)),carro(a)?nomeUnidade(carro(a)):''),celulaEtapa(a,etapaDaBusca(a)),
            celulaAgendamento(a,{situacao:sit,titulo:sit?tituloSituacao(a,sit):'',falta:faltaParaHabilitar(a),extras}),acoes]};
    }
    function listar(){
        const f=filtrosAplicados,curta=buscaCurta(f.busca);
        const alunos=ordenarAlunos(filtrarAlunos(dados.alunos,f,{etapa:etapaDaBusca,categorias:categoriasDoAluno,principal,carro}));
        etiquetas();
        const total=Math.ceil(alunos.length/10);pagina=Math.max(1,Math.min(pagina,total||1));quantidade.textContent=(curta?MENSAGEM_BUSCA_CURTA+' ':'')+(alunos.length===1?'1 aluno':alunos.length+' alunos')+' · somente vínculos autorizados';
        paginacao.replaceChildren();
        if(!alunos.length){lista.replaceChildren(listaVazia(()=>{limparFiltros();filtros.busca.focus();}));return;}
        lista.replaceChildren(tabelaDaBusca(alunos.slice((pagina-1)*10,pagina*10).map(a=>linhaDoAluno(a,f.busca)),{estado:ordemAlunos,aoMudar:()=>{pagina=1;listar();lista.querySelector(`thead th:nth-child(${ordemAlunos.coluna+1}) .op-ordenar`)?.focus();}}));
        if(total>1){paginacao.append(botao('Anterior',()=>{pagina=Math.max(1,pagina-1);listar();}));for(let i=Math.max(1,pagina-2);i<=Math.min(total,pagina+2);i++){const b=botao(String(i),()=>{pagina=i;listar();});if(i===pagina)b.setAttribute('aria-current','page');paginacao.append(b);}paginacao.append(botao('Próxima',()=>{pagina=Math.min(total,pagina+1);listar();}));}
    }
    // 14/12/2026 (rodada da agIA, 2.1, a prévia): ao recarregar os dados, a lista mostra "Carregando alunos…" (card com
    // aria-busy, esqueleto e filtros desabilitados) até a resposta; se a consulta falhar, volta com os dados anteriores.
    function marcarCarregando(sim){
        for(const c of Object.values(filtros))c.disabled=sim;for(const b of barra.querySelectorAll('button'))b.disabled=sim;maisFiltros.inert=sim;
        if(!sim){cardAlunos.removeAttribute('aria-busy');return;}
        cardAlunos.setAttribute('aria-busy','true');quantidade.textContent='Carregando alunos…';paginacao.replaceChildren();ativos.replaceChildren();ativos.hidden=true;lista.replaceChildren(tabelaCarregando());
    }
    async function consultarDados(){marcarCarregando(true);try{dados=await servico.consultar();}finally{marcarCarregando(false);atualizar();}}

    const form=el('form',undefined,'op-form-fields op-form-grid'),camposCadastro={nome:entrada('text'),cpf:entrada('text'),nascimento:entrada('date'),telefone:entrada('tel'),email:entrada('email'),categoria:select([['','Selecione'],['A','A — Moto'],['B','B — Carro'],['D','D — Ônibus'],['AB','AB — Carro e Moto'],['AD','A+D — Moto e Ônibus']]),tipoCambio:select([['','Selecione o tipo de carro'],...CAMBIOS]),unidade:entrada('text',nomeUnidade(propria)),quantidadeCarro:entrada('number'),quantidadeMoto:entrada('number'),quantidadeOnibus:entrada('number'),unidadeCarro:select([['','Escolha a unidade de carro'],...UNIDADES]),tipoCnh:select([['','Selecione'],...TIPOS_CNH.filter(([id])=>servico.identidade?.nivel===3||!['3','4'].includes(id))]),dataContrato:entrada('date'),tipoAula:select(OPCOES_TIPO_AULA,'1'),contratoArquivo:entrada('file'),
        // 07/12/2026 (Adriano 7.6): a LADV opcional do cadastro no balcão (só com o contrato da API).
        ...(comContrato?{ladvSituacao:select([['','Não informada'],'Pendente','Aprovada']),ladvValidade:entrada('date'),ladvArquivo:entrada('file')}:{}),observacoes:el('textarea')};
    form.noValidate=true;let validacaoIniciada=false;const rotulosCadastro={},avisosCadastro={},quantidades=el('div',undefined,'op-cadastro-quantidades op-wide');
    const opcionaisCadastro=['contratoArquivo','email','ladvSituacao','ladvValidade','ladvArquivo'],arquivosCadastro=['contratoArquivo','ladvArquivo'];
    camposCadastro.unidade.readOnly=true;camposCadastro.dataContrato.max=hojeBrasil();for(const k of arquivosCadastro)if(camposCadastro[k])camposCadastro[k].accept='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';camposCadastro.cpf.inputMode='numeric';camposCadastro.cpf.maxLength=14;camposCadastro.telefone.maxLength=16;camposCadastro.nome.maxLength=180;camposCadastro.email.maxLength=200;camposCadastro.observacoes.maxLength=2000;camposCadastro.nascimento.max=hojeBrasil();
    // 07/12/2026 (revisão da onda 1): a validade da LADV não vem antes de hoje (a data da LADV do balcão).
    if(camposCadastro.ladvValidade)camposCadastro.ladvValidade.min=hojeBrasil();
    ativarMascaraCpf(camposCadastro.cpf);
    camposCadastro.telefone.addEventListener('input',()=>{const n=camposCadastro.telefone.value.replace(/\D/g,'').slice(0,11);camposCadastro.telefone.value=n.replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{4,5})(\d{4})$/,'$1-$2');});
    for(const [key,titulo] of Object.entries({nome:'Nome completo',cpf:'CPF',nascimento:'Data de nascimento',telefone:'Telefone com DDD',email:'E-mail (opcional)',unidade:'Unidade principal (vínculo do operador)',categoria:'Categoria',tipoCambio:'Tipo de carro para as aulas práticas',tipoCnh:ROTULO_MODALIDADE,dataContrato:'Data do contrato',tipoAula:'Tipo das aulas lançadas',contratoArquivo:'Contrato assinado (PDF ou imagem, opcional)',ladvSituacao:'LADV',ladvValidade:'Validade da LADV',ladvArquivo:'Arquivo da LADV (opcional)',quantidadeCarro:'Quantidade de aulas de carro adquiridas',quantidadeMoto:'Quantidade de aulas de moto adquiridas',quantidadeOnibus:'Quantidade de aulas de ônibus adquiridas',unidadeCarro:'Unidade escolhida para aulas de carro',observacoes:'Observações administrativas'}).filter(([key])=>camposCadastro[key])){
        const controle=camposCadastro[key];controle.name=key;controle.required=!opcionaisCadastro.includes(key);if(key==='observacoes')controle.disabled=!permissoes.includes('anotar');
        if(key.startsWith('quantidade')){controle.min='1';controle.step='1';controle.inputMode='numeric';}
        const label=campo(titulo,arquivosCadastro.includes(key)?campoArquivo(controle):controle),aviso=el('small','','op-cadastro-erro');aviso.id=`cadastro-erro-${key}`;aviso.hidden=true;controle.setAttribute('aria-describedby',aviso.id);label.append(aviso);avisosCadastro[key]=aviso;rotulosCadastro[key]=label;
        if(key==='categoria'||key==='observacoes')label.classList.add('op-wide');
        if(key.startsWith('quantidade'))quantidades.append(label);else form.append(label);
        if(key==='categoria')form.append(quantidades);
        controle.addEventListener(controle.tagName==='SELECT'?'change':'input',()=>{if(validacaoIniciada)mostrarErrosCadastro(servico.validarCadastro(Object.fromEntries(new FormData(form)),dados.alunos));});
    }
    const pista=el('aside',undefined,'op-pista-aviso'),textoPista=el('span','Categoria A · pista KM Centro de Vila Velha: Av. Luciano das Neves, 1335 – Divino, Vila Velha – ES.');
    pista.append(textoPista);
    const unidadesCadastro=el('div',undefined,'op-cadastro-unidades op-wide');
    rotulosCadastro.unidadeCarro.before(unidadesCadastro);unidadesCadastro.append(rotulosCadastro.unidadeCarro,pista);
    rotulosCadastro.categoria.after(rotulosCadastro.tipoCambio,unidadesCadastro,quantidades);
    function categoriaCadastro(){
        const categoria=camposCadastro.categoria.value,b=categoria.includes('B');camposCadastro.tipoCambio.disabled=!b;camposCadastro.tipoCambio.required=b;rotulosCadastro.tipoCambio.hidden=!b;if(!b)camposCadastro.tipoCambio.value='';
        const anterior=camposCadastro.unidadeCarro.value;camposCadastro.unidadeCarro.replaceChildren(...[['','Escolha a unidade de carro'],...UNIDADES.filter(([id])=>unidadeCarroPermitida(camposCadastro.tipoCambio.value,id))].map(([id,nome])=>new Option(nome,id)));if(unidadeCarroPermitida(camposCadastro.tipoCambio.value,anterior))camposCadastro.unidadeCarro.value=anterior;camposCadastro.unidadeCarro.disabled=!b;camposCadastro.unidadeCarro.required=b;camposCadastro.unidadeCarro.hidden=!b;rotulosCadastro.unidadeCarro.hidden=!b;unidadesCadastro.hidden=!categoria;if(!b)camposCadastro.unidadeCarro.value='';pista.hidden=!categoria.includes('A')&&!categoria.includes('D');textoPista.textContent=textoDaPista(categoria);quantidades.hidden=!categoria;
        for(const [key,cat] of [['quantidadeCarro','B'],['quantidadeMoto','A'],['quantidadeOnibus','D']]){const ativo=categoria.includes(cat);camposCadastro[key].disabled=!ativo;camposCadastro[key].required=ativo;rotulosCadastro[key].hidden=!ativo;if(!ativo)camposCadastro[key].value='';}
        if(validacaoIniciada)mostrarErrosCadastro(servico.validarCadastro(Object.fromEntries(new FormData(form)),dados.alunos));
    }
    // 07/12/2026 (Adriano 7.6): a LADV num bloco próprio, com o aviso de registro interno. A validade só na aprovada (aí é
    // obrigatória) e o arquivo só com a situação informada.
    const blocoLadv=comContrato?el('div',undefined,'op-cadastro-ladv op-wide'):null;
    if(blocoLadv){blocoLadv.dataset.opCadastroLadv='';rotulosCadastro.ladvSituacao.before(blocoLadv);rotulosCadastro.ladvArquivo.classList.add('op-wide');blocoLadv.append(rotulosCadastro.ladvSituacao,rotulosCadastro.ladvValidade,rotulosCadastro.ladvArquivo,el('p','Registro interno. A LADV é emitida pelo Detran.','op-help op-wide'));}
    function ladvCadastro(){
        if(!blocoLadv)return;const situacao=camposCadastro.ladvSituacao.value;camposCadastro.ladvValidade.required=situacao==='Aprovada';
        for(const [key,ativo] of [['ladvValidade',situacao==='Aprovada'],['ladvArquivo',!!situacao]]){const c=camposCadastro[key];c.disabled=!ativo;rotulosCadastro[key].hidden=!ativo;if(!ativo&&c.value){c.value='';if(c.type==='file')c.dispatchEvent(new Event('change'));}}
        if(validacaoIniciada)mostrarErrosCadastro(servico.validarCadastro(Object.fromEntries(new FormData(form)),dados.alunos));
    }
    camposCadastro.ladvSituacao?.addEventListener('change',ladvCadastro);
    camposCadastro.categoria.addEventListener('change',categoriaCadastro);camposCadastro.tipoCambio.addEventListener('change',categoriaCadastro);categoriaCadastro();ladvCadastro();const erroCadastro=el('p','','op-wide');erroCadastro.setAttribute('role','alert');erroCadastro.dataset.opCadastroErro='';
    function mostrarErrosCadastro(erros){for(const [key,controle] of Object.entries(camposCadastro)){const texto=erros[key]||'';avisosCadastro[key].textContent=texto;avisosCadastro[key].hidden=!texto;if(texto)controle.setAttribute('aria-invalid','true');else controle.removeAttribute('aria-invalid');}erroCadastro.textContent=Object.keys(erros).length?'Existem campos pendentes. Confira as informações destacadas.':'';}
    const revisar=el('button','Confirmar cadastro','op-button op-button-primary');revisar.type='submit';revisar.disabled=!permissoes.includes('cadastrar')||!permissoes.includes('anotar');form.append(erroCadastro,revisar);const dialogoCadastro=modal(raiz,'Cadastrar aluno','opCadastroAluno');dialogoCadastro.append(el('p','Registre as aulas adquiridas por categoria. As aulas adquiridas ficam disponíveis automaticamente para agendamento.','op-help'),form);
    function abrirCadastro(){if(!dialogoCadastro.open)dialogoCadastro.showModal();}
    const confirmarCadastro=modal(raiz,'Confirmar cadastro?','opConfirmarCadastro'),resumoCadastro=el('div',undefined,'op-confirm-grid'),erroConfirmacao=el('p');erroConfirmacao.setAttribute('role','alert');let cadastroPendente,chaveCadastro;
    let salvandoCadastro=false;
    const voltarCadastro=botao('Voltar',()=>confirmarCadastro.close());
    const salvarCadastro=botao('Confirmar cadastro',async()=>{if(salvandoCadastro)return;salvandoCadastro=true;salvarCadastro.disabled=true;voltarCadastro.disabled=true;confirmarCadastro.querySelector('.op-close').disabled=true;salvarCadastro.textContent='Criando cadastro e acesso…';confirmarCadastro.setAttribute('aria-busy','true');try{let criado;const nomeCriado=cadastroPendente.nome,cpfCriado=cadastroPendente.cpf;const ok=await executar(async()=>{criado=await servico.cadastrar(cadastroPendente,chaveCadastro);},'',()=>{confirmarCadastro.close();form.reset();validacaoIniciada=false;mostrarErrosCadastro({});cadastroPendente=null;chaveCadastro=null;camposCadastro.unidade.value=nomeUnidade(propria);categoriaCadastro();ladvCadastro();dialogoCadastro.close();navegacao.navegar('alunos');
                // 07/12/2026 (Adriano 7.2): convite (202) e aluno da casa habilitado nesta unidade (200) só avisam, sem senha
                // provisória; os avisos dos anexos (contrato e LADV) vão juntos (desfechoDoCadastro).
                const desfecho=desfechoDoCadastro(criado,nomeCriado);if(desfecho.mensagem)informar(desfecho.mensagem,desfecho.erro);if(desfecho.senha)mostrarSenhaProvisoria(raiz,{titulo:'Acesso do aluno criado',nome:nomeCriado,cpf:cpfCriado,senha:criado?.senhaProvisoria});});if(!ok)erroConfirmacao.textContent=feedback.textContent;}finally{salvandoCadastro=false;salvarCadastro.disabled=false;voltarCadastro.disabled=false;confirmarCadastro.querySelector('.op-close').disabled=false;salvarCadastro.textContent='Confirmar cadastro';confirmarCadastro.removeAttribute('aria-busy');}},'op-button op-button-primary');
    confirmarCadastro.addEventListener('cancel',e=>{if(salvandoCadastro)e.preventDefault();});const rodapeCadastro=el('footer',undefined,'op-confirm-actions');rodapeCadastro.append(voltarCadastro,salvarCadastro);confirmarCadastro.append(resumoCadastro,el('p',servico.senhaPeloServidor?'A conta será vinculada a este cadastro. O servidor gera a senha provisória, mostrada uma única vez, que deve ser trocada no primeiro acesso.':'A conta será vinculada a este cadastro. A senha provisória usa os seis primeiros dígitos do CPF e deve ser trocada no primeiro acesso.','op-help'),erroConfirmacao,rodapeCadastro);
    form.addEventListener('submit',e=>{e.preventDefault();if(salvandoCadastro)return;validacaoIniciada=true;
        if(!permissoes.includes('cadastrar')||!permissoes.includes('anotar')){informar('Permissão insuficiente para confirmar cadastros.',true);return;}
        const d=Object.fromEntries(new FormData(form));
        const erros=servico.validarCadastro(d,dados.alunos);mostrarErrosCadastro(erros);
        if(Object.keys(erros).length){const primeiro=camposCadastro[Object.keys(erros)[0]];primeiro.focus();primeiro.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return;}
        if(JSON.stringify(cadastroPendente)!==JSON.stringify(d))chaveCadastro=crypto.randomUUID();cadastroPendente=d;erroConfirmacao.textContent='';resumoCadastro.replaceChildren();
        for(const [rotulo,valor] of [['Nome completo',d.nome],['CPF',formatarCpf(d.cpf)],['Categoria',rotuloCategoria(d.categoria)],['Unidade principal',nomeUnidade(propria)],[ROTULO_MODALIDADE,TIPOS_CNH.find(([id])=>id===d.tipoCnh)?.[1]||'Não informada'],['Data do contrato',textoData(d.dataContrato)],['Tipo das aulas',TIPOS_AULA[Number(d.tipoAula)||1]?.nome],['Contrato anexado',d.contratoArquivo?.size?d.contratoArquivo.name:'Não'],
            // 07/12/2026 (Adriano 7.6): a LADV do cadastro (situação, validade e arquivo).
            ...('ladvSituacao' in d?[['LADV',d.ladvSituacao?[d.ladvSituacao,d.ladvSituacao==='Aprovada'&&d.ladvValidade?'até '+textoData(d.ladvValidade):'',d.ladvArquivo?.size?d.ladvArquivo.name:''].filter(Boolean).join(' · '):'Não informada']]:[]),...(d.categoria.includes('B')?[['Tipo de carro',nomeCambio(d.tipoCambio)]]:[]),['Unidade das aulas de carro',d.unidadeCarro?nomeUnidade(d.unidadeCarro):'Não se aplica'],['Aulas de carro adquiridas',d.categoria.includes('B')?d.quantidadeCarro:'Não se aplica'],['Aulas de moto adquiridas',d.categoria.includes('A')?d.quantidadeMoto:'Não se aplica'],...(d.categoria.includes('D')?[['Aulas de ônibus adquiridas',d.quantidadeOnibus]]:[])]){
            const item=el('div',undefined,'op-confirm-item');item.append(el('strong',`${rotulo}:`),document.createTextNode(' '),el('span',valor,'op-confirm-value'));resumoCadastro.append(item);
        }
        if(!confirmarCadastro.open)confirmarCadastro.showModal();
    });

    // "Enviar mensagem" (lista e ficha): a seção Mensagens (Recepção e Gerência) abre o chat já na conversa do aluno
    // (atenderEnviarMensagem, em shared/js/chatFontes.js).
    function podeEnviarMensagem(){return permissoes.includes('responder-mensagem')&&!!servico.enviarMensagemAluno&&identidade.nivel!==3;}
    function pedirMensagem(a){raiz.dispatchEvent(new CustomEvent('sipa-mensagem-iniciar',{detail:{alunoId:a.id,nome:a.nome}}));}
    const ficha=modal(raiz,'Ficha completa do aluno','opFicha'),fichaConteudo=el('div',undefined,'op-ficha-conteudo');ficha.append(fichaConteudo);let abaFicha='cadastro',consultaFicha=0;
    let editarAoAbrir=false;
    // Fase 1: o contrato (tipo de CNH, data, validade de 12 meses, KM e arquivo) e a validação do cadastro pela Recepção.
    // 7.7: vigente, vencendo (30 dias) ou vencido, pela validade de 12 meses.
    // 07/12/2026 (Adriano 7.7): a situação e os dias vêm do back (SituacaoContratoEnum: 1 sem data, 2 vigente, 3 vence em até
    // 30 dias, 4 vencido); o cálculo local fica só como reserva sem API. Devolve [texto, vigente].
    function situacaoContrato(c){
        const id=Number(c?.situacaoId)||0,validade=c?.validade;let dias=c?.diasParaVencer;
        if(!id){if(!validade)return ['Sem data do contrato',false];dias=Math.round((new Date(validade+'T12:00:00')-new Date(hojeBrasil()+'T12:00:00'))/864e5);}
        else if(id===1)return [c.situacao||'Sem data do contrato',false];
        else if(id===2)return ['Vigente',true];
        else if(id===4||dias==null)return [id===4&&validade?'Vencido em '+textoData(validade):c.situacao,false];
        return dias<0?['Vencido em '+textoData(validade),false]:dias<=30?['Vigente · vence '+(dias===0?'hoje':'em '+dias+(dias===1?' dia':' dias')),false]:['Vigente',true];
    }
    // 07/12/2026 (Adriano 6.1): desfazer a validação (a liberação e o pedido saem junto) e revogar a liberação, com
    // justificativa de 5 a 2000 caracteres (capacidade de correção: Gerência e Master). As aulas marcadas continuam.
    function corrigirLiberacao(a,desfazer){
        formularioAdministrativo(raiz,desfazer?'Desfazer validação':'Revogar liberação',[['justificativa','Justificativa','textarea','']],async d=>{
            await (desfazer?servico.desfazerValidacaoDoAluno(a.id,d.justificativa):servico.revogarLiberacaoDoAluno(a.id,d.justificativa));
            await executar(async()=>{},desfazer?'Validação desfeita.':'Liberação revogada. A '+MARCA+' avisou o aluno.',renderizarFicha);
        },{descricao:a.nome+(desfazer?'. A liberação sai junto; as aulas marcadas continuam.':'. O agendamento pelo aluno fica suspenso; as aulas marcadas continuam.')});
    }
    function blocoContrato(a){
        const c=a.contrato||{},podeAlterar=permissoes.includes('anotar')&&!!(servico.validarCadastroDoAluno||servico.validarCadastro),podeCorrigir=permissoes.includes('corrigir-registro');
        // 17/11/2026 (pedido do usuário): a validação em texto que quebra linha (o selo invadia a coluna ao lado).
        const validado=el('span',undefined,'op-ficha-validado'+(c.validadoEm?' ok':''));validado.append(c.validadoEm?'✓ Validado em '+dataHoraCurta(c.validadoEm):'A '+MARCA+' está aguardando a validação do cadastro.');if(c.validadoEm&&c.validadoPor)validado.append(el('small','por '+c.validadoPor));
        const arquivo=c.temArquivo?botao('Ver contrato',async()=>{try{const b=await servico.arquivoContrato(a.id);window.open(URL.createObjectURL(b),'_blank','noopener');}catch(e){informar(e.message,true);}},'op-link'):'Não anexado';
        const acoes=el('div',undefined,'op-ficha-acoes-notas');
        // 07/12/2026 (Adriano 7.2): "Validar cadastro" desabilitado sem modalidade, data do contrato ou KM (a API recusa).
        if(podeAlterar&&!c.validadoEm&&servico.validarCadastroDoAluno){const falta=faltaParaValidar(c),b=botao('Validar cadastro',()=>executar(()=>servico.validarCadastroDoAluno(a.id),'Cadastro validado.',renderizarFicha),'op-button op-button-primary');b.dataset.opValidarCadastro='';if(falta.length){b.disabled=true;b.title='Falta: '+falta.join(', ')+'.';}acoes.append(b);}
        if(podeCorrigir&&c.validadoEm&&servico.desfazerValidacaoDoAluno){const b=botao('Desfazer validação',()=>corrigirLiberacao(a,true));b.dataset.opDesfazerValidacao='';acoes.append(b);}
        // 24/11/2026 (pedido do usuário): "Habilitar agendamento": libera o próprio aluno para agendar (com os requisitos cumpridos).
        // 07/12/2026 (Adriano 6.1): o selo do status único, quando e por quem, e o que falta (no lugar do "Agendamento
        // bloqueado. Falta: ..."). Sem o status (modo local), o texto de antes.
        const sit=situacaoLib(a),pendencias=Array.isArray(a.pendencias)?a.pendencias:[];
        const liberacao=el('span',undefined,'op-ficha-validado'+((sit?sit.id===4:c.agendamentoLiberadoEm)?' ok':''));liberacao.dataset.opLiberacaoAgendamento=c.agendamentoLiberadoEm?'liberado':c.liberacaoSolicitadaEm?'pedido':'nao';
        if(sit){const s=selo(sit.rotulo,sit.classe);s.dataset.opSituacaoLiberacao=String(sit.id);liberacao.append(s);if(c.agendamentoLiberadoEm)liberacao.append(el('small','Em '+dataHoraCurta(c.agendamentoLiberadoEm)+(c.agendamentoLiberadoPor?' por '+c.agendamentoLiberadoPor:'')));else if(c.liberacaoSolicitadaEm)liberacao.append(el('small','Pediu em '+dataHoraCurta(c.liberacaoSolicitadaEm)));}
        else{liberacao.append(c.agendamentoLiberadoEm?'✓ Liberado em '+dataHoraCurta(c.agendamentoLiberadoEm):c.liberacaoSolicitadaEm?'O aluno pediu a liberação em '+dataHoraCurta(c.liberacaoSolicitadaEm):'Ainda não liberado');if(c.agendamentoLiberadoEm&&c.agendamentoLiberadoPor)liberacao.append(el('small','por '+c.agendamentoLiberadoPor));}
        if(pendencias.length){const p=el('small','Falta: '+pendencias.join(', ')+'.');p.dataset.opPendencias='';liberacao.append(p);}
        // 14/12/2026 (rodada da agIA, jornada): o detalhe da liberação fica na aba Jornada.
        if(Array.isArray(a.jornada)&&a.jornada.length){const ver=botao('Ver na Jornada',()=>{abaFicha='jornada';renderizarFicha(false).catch(e=>informar(e.message,true));},'op-link');ver.dataset.opVerJornada='';liberacao.append(ver);}
        if(podeAlterar&&podeHabilitarAgendamento(a))acoes.append(botaoHabilitarAgendamento(a,renderizarFicha));
        if(podeCorrigir&&c.agendamentoLiberadoEm&&servico.revogarLiberacaoDoAluno){const b=botao('Revogar liberação',()=>corrigirLiberacao(a,false));b.dataset.opRevogarLiberacao='';acoes.append(b);}
        if(podeAlterar){const b=botao('Editar contrato',()=>editarContrato(a));b.dataset.opEditarContrato='';acoes.append(b);const anexo=botao(c.temArquivo?'Trocar arquivo':'Anexar contrato',()=>anexarContrato(a));anexo.dataset.opAnexarContrato='';acoes.append(anexo);}
        // 07/12/2026 (Adriano 7.2 e 7.7): a modalidade de ingresso (vazia, no estilo pendente), a situação do contrato do back e
        // as aulas marcadas depois do vencimento (continuam marcadas).
        const modalidade=c.tipoCnhNome||el('span','Não informada','op-ficha-validado');
        const [textoSituacao,vigente]=situacaoContrato(c),situacao=el('span',textoSituacao,'op-ficha-validado'+(vigente?' ok':''));situacao.dataset.opSituacaoContrato=String(c.situacaoId||0);
        if(c.aulasDepoisDoVencimento>0){const n=c.aulasDepoisDoVencimento,depois=el('small',n+(n===1?' aula depois do vencimento':' aulas depois do vencimento'));depois.dataset.opAulasDepoisVencimento='';situacao.append(depois);}
        // 07/12/2026 (Adriano 7.6): a LADV (selo da situação do back) e "Ver LADV" com o anexo de categoria 3.
        let ladv=null;if(a.ladv){ladv=el('span',undefined,'op-ficha-valor-acao');ladv.dataset.opLadv='';// 15/12/2026 (pedido do usuário): "LADV enviada" (verde) ou "LADV não enviada" (laranja), pelo documento enviado.
            const seloEnvio=selo(textoLadvEnviada(a.ladv),a.ladv.arquivoId?'ok':'pendente');seloEnvio.dataset.opSeloLadv=a.ladv.arquivoId?'enviada':'nao-enviada';ladv.append(seloEnvio);
            if(a.ladv.arquivoId&&servico.arquivoDocumentoAluno){const ver=botao('Ver LADV',async()=>{try{const b=await servico.arquivoDocumentoAluno(a.id,a.ladv.arquivoId);window.open(URL.createObjectURL(b),'_blank','noopener');}catch(e){informar(e.message,true);}},'op-link');ver.dataset.opVerLadv='';ladv.append(ver);}}
        const bloco=blocoFicha('Contrato',camposFicha([['Cadastro',validado],['Agendamento pelo aluno',liberacao],[ROTULO_MODALIDADE,modalidade],['Data do contrato',textoData(c.dataContrato)],['Válido até',textoData(c.validade)],['Situação do contrato',situacao],['KM',c.km?'KM '+nomeUnidade(c.km).replace(/^Unidade /,''):'Não informado'],['Arquivo',arquivo],...(ladv?[['LADV',ladv]]:[])]),acoes);
        bloco.dataset.opContrato='';return bloco;
    }
    function editarContrato(a){
        const c=a.contrato||{},master=servico.identidade?.nivel===3,tipos=TIPOS_CNH.filter(([id])=>master||!['3','4'].includes(id)||id===c.tipoCnh);
        const d=modal(raiz,'Editar contrato','opEditarContrato'),f=el('form',undefined,'op-form-fields'),tipo=select([['','Selecione'],...tipos],c.tipoCnh||''),data=entrada('date',c.dataContrato||''),km=select([['','Selecione o KM'],...UNIDADES.map(([id,nome])=>[id,'KM '+nome.replace(/^Unidade /,'')])],c.km||''),erro=el('p');erro.setAttribute('role','alert');
        tipo.required=data.required=km.required=true;data.max=hojeBrasil();tipo.disabled=!master&&['3','4'].includes(c.tipoCnh);
        const salvar=el('button','Salvar contrato','op-button op-button-primary');salvar.type='submit';
        f.append(campo(ROTULO_MODALIDADE,tipo),campo('Data do contrato',data),campo('KM (local de aula e prova)',km),erro,salvar);d.append(f);
        f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity())return;salvar.disabled=true;try{const r=await servico.salvarContrato(a.id,{tipoCnh:tipo.value,dataContrato:data.value,km:km.value});d.close();await executar(async()=>{},'Contrato salvo.',renderizarFicha);avisarAulasDepoisDoVencimento(r);}catch(x){erro.textContent=x.message;}finally{salvar.disabled=false;}};
        d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
    }
    // 07/12/2026 (Adriano 7.2): a nova data deixa aulas marcadas depois do vencimento: só o aviso e a lista (nada é cancelado).
    const dataHoraDaAula=v=>{const t=comFusoBrasil(String(v||''));return t?dataBrasilia(t).slice(0,5)+' '+horaBrasilia(t):'';};
    function avisarAulasDepoisDoVencimento(r){
        const aulas=r?.aulasDepoisDoVencimento||[];if(!aulas.length)return;
        const lista=el('ul',undefined,'op-aulas-depois-vencimento');for(const x of aulas)lista.append(el('li',[dataHoraDaAula(x.dataHoraInicio),x.categoria?'Categoria '+x.categoria:''].filter(Boolean).join(' · ')));
        mostrarAviso(raiz,'Aulas depois do vencimento','opAulasDepoisVencimento',el('p',textoAulasDepoisDoVencimento(aulas,r.validadeContrato),'op-help'),lista);
    }
    function anexarContrato(a){
        const d=modal(raiz,'Anexar contrato','opAnexarContrato'),f=el('form',undefined,'op-form-fields'),arquivo=entrada('file'),erro=el('p');erro.setAttribute('role','alert');
        arquivo.accept='.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';arquivo.required=true;
        const salvar=el('button','Anexar','op-button op-button-primary');salvar.type='submit';
        f.append(campo('Contrato assinado',campoArquivo(arquivo)),erro,salvar);d.append(f);
        f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity())return;salvar.disabled=true;try{await servico.anexarContrato(a.id,arquivo.files[0]);d.close();await executar(async()=>{},'Contrato anexado.',renderizarFicha);}catch(x){erro.textContent=x.message;}finally{salvar.disabled=false;}};
        d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
    }
    // 14/12/2026 (rodada da agIA, jornada): sem aba pedida, a ficha abre na Jornada (com a jornada da API; sem ela, no Cadastro).
    async function abrirFicha(id,aba='jornada',{editar=false}={}) {alunoAtual=id;abaFicha=aba;editarAoAbrir=editar;ficha.dataset.opAlunoAtual=id;try{await renderizarFicha();if(!ficha.open)ficha.showModal();}catch(e){informar(e.message,true);}finally{editarAoAbrir=false;}}
    // Trocar de aba reaproveita a última consulta do mesmo aluno; abrir a ficha ou salvar algo (reabrir) consulta de novo.
    let fichaEmCache=null;
    async function renderizarFicha(recarregar=true){
        const consulta=++consultaFicha;let resposta;
        if(!recarregar&&fichaEmCache?.id===alunoAtual)resposta=fichaEmCache.resposta;
        else{const carregando=el('p','Consultando registros…','op-help');carregando.setAttribute('role','status');fichaConteudo.prepend(carregando);fichaConteudo.setAttribute('aria-busy','true');
        try{resposta=await servico.ficha(alunoAtual);fichaEmCache={id:alunoAtual,resposta};}catch(erro){if(consulta===consultaFicha){fichaConteudo.replaceChildren(el('p','Não foi possível consultar os registros. Feche e reabra a ficha para tentar novamente.','op-help'));}throw erro;}finally{carregando.remove();if(consulta===consultaFicha)fichaConteudo.removeAttribute('aria-busy');}}
        if(consulta!==consultaFicha)return;
        if(abaFicha==='senha')abaFicha='acesso';
        const {aluno:a,resumoAulas,resumoLiberacao,aulas,linhaTempo}=resposta;
        // 14/12/2026 (rodada da agIA, jornada): a aba Jornada (a primeira) só com a jornada da API; no modo local, o stepper
        // de antes continua no Cadastro.
        const temJornada=temJornadaNaFicha(a);abaFicha=abaDaFicha(abaFicha,a);
        ficha.dataset.opAba=abaFicha;ficha.querySelector('.op-dialog-heading h2').textContent=a.nome;
        const subtitulo=el('p',undefined,'op-ficha-subtitulo');subtitulo.append(`${formatarCpf(a.cpf)} · Categoria ${textoCategorias(a)||'não informada'} · `,badge(situacaoCadastro(a)));fichaConteudo.replaceChildren(subtitulo);
        const abas=el('div',undefined,'op-local-tabs');abas.setAttribute('aria-label','Seções da ficha');
        for(const [id,titulo] of [...(temJornada?[['jornada','Jornada']]:[]),['cadastro','Cadastro'],['etapas','Exames médicos'],['provas','Provas'],['creditos','Aulas'],...(servico.atestadosDoAluno?[['atestados','Atestados']]:[]),['historico','Histórico'],['acesso','Acesso']]){const b=botao(titulo,()=>{abaFicha=id;renderizarFicha(false).catch(e=>informar(e.message,true));});b.dataset.opFichaAba=id;b.setAttribute('aria-pressed',String(abaFicha===id));b.className='op-ficha-aba';abas.append(b);}fichaConteudo.append(abas);
        // 17/11/2026 (pedido do usuário): "Enviar arquivo para o aluno" em todas as abas da ficha.
        if(permissoes.includes('anotar')&&servico.anexarDocumentoAluno){const enviarArq=botao('Enviar arquivo para o aluno',()=>abrirEnvioArquivo(raiz,servico,a,categoriasDoAluno(a),{informar,aoConcluir:()=>renderizarFicha().catch(()=>{})}),'op-button op-button-primary op-ficha-enviar-arquivo');enviarArq.dataset.opEnviarArquivo='';
            // 15/12/2026 (pedido do usuário): na linha das abas, logo depois de "Acesso", numa linha só (a ficha ficou mais larga).
            abas.append(enviarArq);}
        const contextoFicha={raiz,servico,permissoes,executar,reabrir:renderizarFicha};
        if(abaFicha==='jornada'){
            const podeAlterar=permissoes.includes('anotar'),acoes=[];
            if(podeAlterar&&podeHabilitarAgendamento(a))acoes.push(botaoHabilitarAgendamento(a,renderizarFicha));
            if(permissoes.includes('corrigir-registro')&&a.contrato?.agendamentoLiberadoEm&&servico.revogarLiberacaoDoAluno){const b=botao('Revogar liberação',()=>corrigirLiberacao(a,false));b.dataset.opRevogarLiberacao='';acoes.push(b);}
            const area=el('section');area.dataset.opFichaJornada='';fichaConteudo.append(area);montarAbaJornada(area,a,{acoes,podeRevogar:permissoes.includes('corrigir-registro')});
        }
        if(abaFicha==='cadastro'){
            const cadastroArea=el('section');fichaConteudo.append(cadastroArea);
            let aulasDeCarro=carro(a)?nomeUnidade(carro(a)):'Não se aplica';
            if(a.categoria.includes('B')){const valor=el('span',undefined,'op-ficha-valor-acao'),alterar=botao('Alterar',()=>abrirTransferencia(a),'op-link');alterar.dataset.opTransferir='';alterar.disabled=!permissoes.includes('transferir');alterar.setAttribute('aria-label','Alterar unidade de aulas de carro');valor.append(aulasDeCarro+' ',alterar);aulasDeCarro=valor;}
            cadastroArea.append(blocoFicha('Dados pessoais',camposFicha([['Nome completo',a.nome],['CPF',formatarCpf(a.cpf)],['Nascimento',textoData(a.nascimento)],['Telefone',formatarTelefone(a.telefone)],['E-mail',a.email]])),
                blocoFicha('Matrícula',camposFicha([['Categoria',textoCategorias(a)],['Unidade principal',nomeUnidade(principal(a))],...(a.categoria.includes('B')?[['Tipo de carro',nomeCambio(a.tipoCambio)]]:[]),['Aulas de carro',aulasDeCarro],['Etapa',badge(situacaoCadastro(a))],['Criado em',dataHoraCurta(a.criadoEm)],...(a.contratacoes?[['Contratação',contratacoesFicha(a.contratacoes)]]:[])]),
                // 17/11/2026: os locais da moto e do ônibus dentro da Matrícula (antes, avisos soltos entre os blocos).
                ...(textoCategorias(a).includes('A')||textoCategorias(a).includes('D')?[(()=>{const l=el('div',undefined,'op-ficha-locais');l.append(el('strong','Local das aulas'));if(textoCategorias(a).includes('A'))l.append(el('span','Moto (A): pista KM Centro de Vila Velha · Av. Luciano das Neves, 1335 – Divino, Vila Velha – ES.'));if(textoCategorias(a).includes('D'))l.append(el('span','Ônibus (D): segunda a sexta na '+LOCAIS_ONIBUS.semana.nome+' ('+String(LOCAIS_ONIBUS.semana.endereco).replace(/\.$/,'')+'); sábados na '+LOCAIS_ONIBUS.sabado.nome+'.'));return l;})()]:[])));
            cadastroArea.append(blocoContrato(a));
            // 09/11/2026: os documentos que aparecem para o aluno em "Meus documentos".
            cadastroArea.append(blocoDocumentosAluno(raiz,servico,a,{podeAlterar:permissoes.includes('anotar'),informar}));
            const notas=el('textarea');notas.value=a.observacoes||'';notas.maxLength=2000;notas.rows=3;notas.disabled=!permissoes.includes('anotar');const salvar=botao('Salvar observações',()=>executar(()=>servico.anotar(a.id,notas.value),'Observações salvas.',renderizarFicha),'op-button op-button-primary');salvar.disabled=true;notas.addEventListener('input',()=>{salvar.disabled=notas.disabled||notas.value===(a.observacoes||'');});
            const acoesNotas=el('div',undefined,'op-ficha-acoes-notas');acoesNotas.append(salvar);cadastroArea.append(blocoFicha('Observações administrativas',notas,acoesNotas));notas.setAttribute('aria-label','Observações administrativas');
            // Editar cadastro e correções (Gerência e Master) ficam numa barra no topo; a edição troca a aba pelo formulário.
            const antes=cadastroArea.childElementCount;montarEdicaoCadastro(cadastroArea,a,contextoFicha,{aberto:editarAoAbrir&&abaFicha==='cadastro'});const extras=[...cadastroArea.children].slice(antes);if(podeEnviarMensagem()){const enviar=botao('Enviar mensagem',()=>pedirMensagem(a));enviar.dataset.opEnviarMensagem='';extras.push(enviar);}if(extras.length){const barra=el('div',undefined,'op-ficha-barra');barra.append(...extras);
                // 15/12/2026 (pedido do usuário: "tudo flutuando"): as ações ficam no cabeçalho de "Dados pessoais", à direita do título.
                const dados=cadastroArea.querySelector('.op-ficha-bloco'),h=dados?.querySelector(':scope>h4');if(h){const cab=el('div',undefined,'op-ficha-bloco-cab');h.replaceWith(cab);cab.append(h,barra);}else cadastroArea.prepend(barra);}
            if(!temJornada&&!cadastroArea.querySelector('[data-op-editar-cadastro]'))montarJornada(cadastroArea,a);
            if(servico.identidade.nivel===3&&permissoes.includes('excluir-cadastro')&&servico.excluirCadastro)cadastroArea.append(botao('Excluir',()=>confirmarExclusao(raiz,servico,'aluno',a,()=>location.reload())));

        }
        if(abaFicha==='etapas')montarExamesProvas(fichaConteudo,a,contextoFicha);
        if(abaFicha==='provas'){montarProvas(fichaConteudo,a,contextoFicha);const painel=el('section');painel.dataset.opProvasAgendadas='';montarHistoricoProvas(painel,a,contextoFicha);fichaConteudo.append(painel);}
        if(abaFicha==='creditos'){
            // Aba Aulas enxuta: uma faixa com a liberação (bloqueio em destaque) e, por categoria, o progresso das aulas
            // realizadas sobre as adquiridas e os números que importam para agendar.
            // 14/12/2026 (revisão, prévia "Jornada do aluno"): a faixa da liberação na voz da agIA (faixaDaLiberacao); o
            // balcão também exige a liberação (chave TodosOsCaminhos), então a frase antiga sobre o balcão saiu.
            const lib=faixaDaLiberacao(a,{motivoBloqueio:resumoLiberacao.motivoBloqueio}),semSaldo=!lib&&Object.values(resumoLiberacao.categorias||{}).every(s=>!(s?.disponiveis>0));
            const faixa=el('div',undefined,'op-aulas-liberacao'+(lib?' op-aulas-'+lib.tipo:semSaldo?' op-aulas-sem-saldo':''));faixa.setAttribute('role',lib?.tipo==='bloqueada'?'alert':'status');faixa.dataset.opFaixaLiberacao=lib?.tipo||'liberado';
            faixa.append(el('strong',lib?lib.titulo:semSaldo?'Sem aulas disponíveis':'Liberado para agendar'),el('span',lib?lib.texto:semSaldo?'Todas as aulas já estão reservadas ou realizadas. Contrate um pacote ou adicione aulas avulsas abaixo.':'Há aulas disponíveis para agendar.'));
            if(lib?.habilitar&&podeHabilitarAgendamento(a))faixa.append(botaoHabilitarAgendamento(a,renderizarFicha));fichaConteudo.append(faixa);
            const grade=el('div',undefined,'op-resumo-aulas'),numero=(chave,v)=>{const n=el('strong',v===null||v===undefined?'—':String(v));n.dataset.opTotal=chave;return n;};
            for(const [c,resumo] of Object.entries(resumoAulas)){
                const saldos=resumoLiberacao.categorias[c],item=el('section',undefined,'op-resumo-aulas-card');item.dataset.opResumoCategoria=c;
                const topo=el('header'),progresso=el('p',undefined,'op-resumo-progresso');progresso.append(numero('adquiridas',resumo.adquiridas),' aulas adquiridas');
                topo.append(el('h4',`${NOMES_CATEGORIA[c]} · Categoria ${c}`),progresso);
                // Barra em segmentos com a mesma cor de cada número: realizadas, reservadas, faltas e disponíveis.
                const retidas=Number(a.creditos?.[c]?.retidas)||0,partes=[['realizadas','Realizadas',saldos.realizadas],['reservadas','Reservadas',saldos.reservadas],['faltas','Faltas',resumo.faltas],...(retidas>0?[['retidas','Crédito retido',retidas]]:[]),['disponiveis','Disponíveis',saldos.disponiveis]];
                const total=Math.max(Number(resumo.adquiridas)||0,partes.reduce((t,[,,v])=>t+(Number(v)||0),0),1),barra=el('div',undefined,'op-resumo-barra');barra.setAttribute('aria-hidden','true');
                for(const [chave,,v] of partes){const seg=el('span',undefined,'op-resumo-seg op-resumo-'+chave);seg.style.width=Math.min(100,(Number(v)||0)/total*100)+'%';barra.append(seg);}
                const numeros=el('dl');for(const [chave,titulo,v] of ['disponiveis','reservadas','realizadas','faltas','retidas'].map(k=>partes.find(x=>x[0]===k)).filter(Boolean)){const linha=el('div',undefined,'op-resumo-item op-resumo-'+chave),dd=el('dd');dd.append(numero(chave,v));linha.append(el('dt',titulo),dd);numeros.append(linha);}
                // 07/12/2026 (rodada da agIA, área A): as aulas da categoria por tipo.
                item.append(topo,barra,numeros);{const porTipo=linhaAulasPorTipo(aulas,c);if(porTipo)item.append(porTipo);}grade.append(item);
            }
            fichaConteudo.append(grade);
            // Aulas extras (decisão do João em 03/11): pacote da autoescola ou aulas avulsas por categoria, aqui na aba Aulas.
            if(permissoes.includes('cadastrar')&&servico.contratarPacote&&['A','B','D'].some(c=>temCategoria(a,c))){
                const acoes=el('div',undefined,'op-ficha-acoes op-aulas-extras'),cats=['A','B','D'].filter(c=>temCategoria(a,c));
                const pacote=botao('Contratar pacote',async()=>{
                    // Só os pacotes das categorias do aluno.
                    let pacotes;try{pacotes=(await servico.pacotes()).filter(p=>p.categorias.length&&p.categorias.every(c=>cats.includes(c)));}catch(e){informar(e.message,true);return;}
                    if(!pacotes.length){informar(`Nenhum pacote da categoria ${cats.join('/')||'do aluno'} cadastrado nesta autoescola.`,true);return;}
                    formularioAdministrativo(raiz,'Contratar pacote',[['pacote','Pacote','select',pacotes[0].id,pacotes.map(p=>[p.id,[p.nome,/aulas/i.test(p.nome)?'':p.quantidade+' aulas',p.categorias.length&&!p.nome.includes(p.categorias.join('/'))?'Categoria '+p.categorias.join('/'):''].filter(Boolean).join(' · ')])],tipoDasAulas()],
                        d=>executar(()=>servico.contratarPacote(a.id,d.pacote,d.tipoAula),'Pacote contratado.',()=>renderizarFicha()),
                        {confirmacao:false,descricao:`${a.nome}. As aulas do pacote entram já liberadas para agendar.`});
                });pacote.dataset.opContratarPacote='';
                // Uma quantidade por categoria do aluno (ex.: A e B de uma vez); categoria com 0 fica de fora.
                const avulsas=botao('Adicionar aulas avulsas',()=>{const dialogo=formularioAdministrativo(raiz,'Adicionar aulas avulsas',[...cats.map(c=>['qtd'+c,`Aulas de ${NOMES_CATEGORIA[c].toLocaleLowerCase('pt-BR')} · Categoria ${c}`,'number',cats.length===1?'1':'']),tipoDasAulas()],
                    d=>{const pedidos=cats.map(c=>[c,Number(d['qtd'+c])||0]).filter(([,q])=>q>0);if(!pedidos.length)throw new Error('Informe a quantidade de aulas em pelo menos uma categoria.');if(pedidos.some(([,q])=>q>100||!Number.isInteger(q)))throw new Error('Informe de 1 a 100 aulas por categoria.');
                        return executar(async()=>{for(const [c,q] of pedidos)await servico.adicionarAulasAvulsas(a.id,c,q,d.tipoAula);},'Aulas adicionadas.',()=>renderizarFicha());},{confirmacao:false,descricao:`${a.nome}. Preencha só as categorias que vai lançar agora; em branco fica de fora.`});
                    for(const campo of dialogo.querySelectorAll('input[type=number]')){campo.required=false;campo.min='0';campo.max='100';campo.placeholder='0';}});avulsas.dataset.opAulasAvulsas='';
                acoes.append(pacote,avulsas);fichaConteudo.append(acoes);
                // 24/11/2026: o tipo das aulas lançadas. Automático: a agIA marca o 1º pacote da categoria como pacote inicial e os seguintes como aula extra.
                function tipoDasAulas(){return ['tipoAula','Tipo das aulas','select','',[['','Automático (a '+MARCA+' classifica: 1º pacote = pacote inicial; depois, aula extra)'],...OPCOES_TIPO_AULA]];}
            }
            // 07/12/2026 (rodada da agIA, área A): "Alterar tipo das aulas", só para a Gerência e o Master.
            {const alterarTipo=botaoAlterarTipoAula({raiz,servico,aluno:a,aoConcluir:r=>executar(async()=>{},r?.mensagem||'Tipo das aulas atualizado.',()=>renderizarFicha())});if(alterarTipo){const caixa=el('div',undefined,'op-ficha-acoes op-aulas-tipo');caixa.append(alterarTipo);fichaConteudo.append(caixa);}}
        }
        // 24/11/2026 (pedido do usuário): o relatório de atestados do aluno (períodos, aulas abrangidas e reposições).
        if(abaFicha==='atestados'&&servico.atestadosDoAluno){garantirCssAtestados();await montarAtestadosAluno(fichaConteudo,a,servico);}
        if(abaFicha==='historico')montarLinhaTempo(fichaConteudo,linhaTempo,{abrirAula:id=>{const aula=aulas.find(a=>a.id===id);if(aula)detalhes.abrir(aula);},aulaExiste:id=>aulas.some(a=>a.id===id)});
        if(abaFicha==='acesso'){fichaConteudo.append(campos([['Login (CPF)',formatarCpf(a.cpf)],['E-mail',a.email||'Não cadastrado'],['Último acesso',a.ultimoAcessoEm?dataHoraCurta(a.ultimoAcessoEm):'Ainda não entrou']]));

        }
        if(abaFicha==='acesso')await montarAcessoAluno(fichaConteudo,a,contextoFicha);
    }

    const transfer=modal(raiz,'Alterar unidade de aulas de carro','opTransferencia'),tcorpo=el('div');transfer.append(tcorpo);let versaoPrevia=0;
    // 5.4: só a Gerência e o Master cancelam as reservas da origem; a Recepção transfere e, se preciso, pede o cancelamento.
    const cancelaNaTransferencia=(identidade?.nivel||1)>=2;
    function abrirTransferencia(a){
        tcorpo.replaceChildren(el('p',`Unidade atual: ${nomeUnidade(carro(a))}`));const nova=select([['','Selecione a nova unidade'],...UNIDADES.filter(([id])=>id!==carro(a)&&unidadeCarroPermitida(a.tipoCambio,id))]),motivo=el('textarea'),previa=el('div'),erro=el('p');motivo.rows=2;motivo.maxLength=1000;motivo.dataset.opMotivoTransferencia='';nova.dataset.opNovaUnidade='';erro.setAttribute('role','alert');
        const confirmar=botao('Confirmar transferência',async()=>{const ids=[...previa.querySelectorAll('input:checked')].map(n=>n.value);const ok=await executar(()=>servico.transferir(a.id,nova.value,motivo.value,ids),'Unidade de novos agendamentos atualizada. Reservas anteriores preservadas.',async()=>{transfer.close();try{await renderizarFicha();}catch{ficha.close();informar('Transferência salva. O vínculo anterior não autoriza mais a ficha completa.');}});if(!ok)erro.textContent=feedback.textContent;},'op-button op-button-primary');confirmar.disabled=true;confirmar.dataset.opConfirmarTransferencia='';
        nova.addEventListener('change',async()=>{const ticket=++versaoPrevia;confirmar.disabled=true;previa.replaceChildren(el('p','Consultando reservas…'));try{const p=await servico.previa(a.id,nova.value);if(ticket!==versaoPrevia)return;
            const linhas=p.aulas.map(x=>{const c=entrada('checkbox');c.value=x.id;c.disabled=!x.cancelavel||!cancelaNaTransferencia;c.setAttribute('aria-label',`Cancelar ${textoData(x.data)} às ${x.inicio}`);return [c,`${textoData(x.data)} · ${x.inicio}–${x.fim}`,nomeUnidade(x.unidade),!x.cancelavel?'Mantida · fora das 48 horas úteis':cancelaNaTransferencia?'Pode cancelar · seleção opcional':'Mantida · cancelamento só pela Gerência'];});
            previa.replaceChildren(tabela(['Cancelar','Aula na origem','Unidade original','Prazo'],linhas,'Nenhuma reserva futura na unidade anterior.'),el('p','Nenhuma aula será migrada ou cancelada automaticamente. Aulas fora do prazo permanecem confirmadas na origem. A transferência, por si só, não devolve créditos.','op-inline-note'));confirmar.disabled=false;
        }catch(e){previa.replaceChildren(el('p',e.message));}});
        tcorpo.append(campo('Nova unidade para carro',nova),campo('Motivo informado pelo aluno',motivo),previa,erro,botao('Voltar',()=>{versaoPrevia++;transfer.close();}),confirmar);transfer.showModal();
    }

    // Fase 2: a realocação dos alunos (veículo, instrutor ou agenda) recarrega os dados ao concluir.
    async function recarregarDados(){await consultarDados();}
    function realocar(origem){abrirRealocacao(raiz,servico,{origem,recursos:dados.recursos,informar:t=>informar(t),aoConcluir:recarregarDados});}

    const agendaPanel=painel('agenda');
    const abrirAgendamento=montarReservaRecepcao(raiz,servico,executar);
    const todasAsUnidades=identidade.nivel===3&&!identidade.unidadeConsulta;
    agenda=montarAgenda(raiz,agendaPanel,estadoAgenda,{aoRealocar:servico.realocar&&(a=>realocar({instrutorId:a.instrutor.id,veiculoId:a.veiculo?.id,nome:a.instrutor.nome+(a.veiculo?' · '+nomeDoVeiculo(a.veiculo.modelo||a.veiculo.nome,a.veiculo.placa,' '):''),categorias:[...new Set(a.veiculos.map(v=>v.categoria))]})),unidade:propria,todasAsUnidades,recursosDaAgenda,detalhesAula:detalhes,obterPares:(estado,d,h,{unidadeDoVeiculo,...f})=>{const acesso=todasAsUnidades&&unidadeDoVeiculo?{...identidade,unidade:unidadeDoVeiculo}:identidade;return paresNaUnidade(estado,acesso,d,h,{...f,consultaOperacional:true,recursosConsultados:recursosDaAgenda(acesso)});},aoAgendar:(data,hora,filtros)=>{abrirAgendamento(data,hora,filtros);return true;}});

    function inicio(){
        const alunosVinculados=card('Alunos vinculados',el('strong',String(dados.alunos.length)));
        alunosVinculados.dataset.opMetrica='alunos';alunosVinculados.classList.add('op-home-count');
        // 10/11/2026: clicar no número abre a lista de alunos (como o cartão do SIT).
        alunosVinculados.classList.add('op-home-link');alunosVinculados.tabIndex=0;alunosVinculados.setAttribute('role','button');alunosVinculados.setAttribute('aria-label','Alunos vinculados: '+dados.alunos.length+'. Abrir a lista de alunos');
        const irAlunos=()=>navegacao.navegar('alunos');alunosVinculados.onclick=irAlunos;alunosVinculados.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();irAlunos();}};
        const indicador=el('div',undefined,'op-home-indicadores');indicador.append(alunosVinculados);
        if(comSit){const sit=card('Lançamento no SIT',el('strong',pendentesSit==null?'—':String(pendentesSit)));sit.dataset.opMetrica='sit';sit.classList.add('op-home-count','op-home-link');
            sit.tabIndex=0;sit.setAttribute('role','button');sit.setAttribute('aria-label','Lançamento no SIT: abrir a lista de ontem');
            const ir=()=>{navegacao.navegar('sit');raiz.querySelector('[data-op-nav=sit]')?.click();};sit.onclick=ir;sit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();ir();}};indicador.append(sit);}
        const grade=el('div',undefined,'op-quick-grid');
        for(const [secao,titulo,descricao,simbolo] of [
            ['cadastro','Cadastrar aluno','Abra o formulário de cadastro e vínculos do aluno.','user-plus'],
            ['alunos','Consultar alunos','Busque os alunos autorizados para sua unidade.','users'],
            ['agenda','Consultar agendas','Consulte aulas e disponibilidade da unidade.','calendar'],
            ['instrutores','Consultar instrutores','Veja os profissionais vinculados à unidade.','badge'],
            ['recursos','Veículos e recursos','Consulte veículos e equipamentos da unidade.','car'],
        ]){
            const atalho=botao('',()=>secao==='cadastro'?abrirCadastro():navegacao.navegar(secao),'op-quick-action'),texto=el('span',undefined,'op-quick-copy');
            atalho.dataset.opAtalho=secao;texto.append(el('strong',titulo),el('span',descricao));
            atalho.append(iconeSvg(simbolo),texto,iconeSvg('arrow'));grade.append(atalho);
        }
        // 25/11/2026 (pedido do usuário): os pedidos de liberação saíram do Início para a seção "Liberações" do menu.
        painel('visao-geral').replaceChildren(indicador,card('Funções rápidas',grade),...(servico.substituicoes&&identidade.perfil!=='frota'?[cartaoSubstituicoes(raiz,servico,{executar,aoConcluir:dadosAtualizados})]:[]));
    }
    const filtrosInstrutores={busca:'',categoria:'',unidade:'',situacao:''};
    // 17/11/2026 (pedido do usuário): a nota atual de cada instrutor (Gerência e Master), carregada uma vez por abertura da
    // seção e redesenhada quando chega.
    const verAvaliacoes=identidade.nivel>=2&&!!servico.mediasInstrutores;let mediasInstrutores=null,carregandoMedias=false,mediasEm=0;
    function garantirMedias(tipo,secao){if(!verAvaliacoes||carregandoMedias||mediasInstrutores&&Date.now()-mediasEm<120000)return;carregandoMedias=true;servico.mediasInstrutores().then(m=>{mediasInstrutores=m;mediasEm=Date.now();}).catch(()=>{mediasInstrutores=new Map();mediasEm=Date.now();}).finally(()=>{carregandoMedias=false;if(tipo==='Instrutores')recursos(tipo,secao);});}
    // 13/11/2026: os filtros próprios da lista de veículos (a unidade e a situação são os mesmos da barra).
    const filtrosVeiculos={busca:'',categoria:'',cambio:''},ORDEM_CATEGORIA={A:1,B:2,D:3},semTraco=v=>String(v||'').toLocaleUpperCase('pt-BR').replace(/[^0-9A-Z]/g,'');
    async function dadosAtualizados(){await consultarDados();}
    // 19/11/2026 (tarefa 18): as notas são lidas quando a seção Instrutores está à vista (antes, já na entrada, com ela
    // fechada). Sem como observar a troca de seção, vale o de antes.
    const observaSecao=typeof MutationObserver!=='undefined';
    if(verAvaliacoes&&observaSecao)new MutationObserver(()=>{if(raiz.dataset.opSecao==='instrutores')garantirMedias('Instrutores','instrutores');}).observe(raiz,{attributes:true,attributeFilter:['data-op-secao']});
    function recursos(tipo,secao){
        if(tipo==='Instrutores'&&(!observaSecao||raiz.dataset.opSecao===secao))garantirMedias(tipo,secao);
        // 13/11/2026: moto e ônibus são operação compartilhada: os de outra unidade também aparecem na lista de veículos (só
        // para consulta; editar continua só para a unidade dona). O ônibus de Cobilândia sumia com outra unidade no topo.
        // 17/11/2026 (pedido do usuário): os instrutores de moto e de ônibus atendem todas as unidades: os ativos de outra
        // unidade, com moto ou ônibus vinculado, entram na lista só para consulta (a Gerência acompanha as avaliações).
        const veiculosAD=(dados.recursos||[]).filter(v=>v.tipo==='Veículos'&&['A','D'].includes(v.categoria));
        const instrutoresCompartilhados=tipo==='Instrutores'?(dados.recursos||[]).filter(r=>r.tipo==='Instrutores'&&r.ativo!==false&&!dados.cadastrosRecursos.some(c=>c.id===r.id)&&veiculosAD.some(v=>v.instrutorId===r.id||r.veiculoIds?.includes(v.id))).map(r=>({...r,compartilhado:true})):[];
        const fonte=tipo==='Instrutores'?[...dados.cadastrosRecursos,...instrutoresCompartilhados]:[...dados.cadastrosRecursos,...(dados.recursos||[]).filter(r=>r.tipo==='Veículos'&&['A','D'].includes(r.categoria)&&!dados.cadastrosRecursos.some(c=>c.id===r.id))];
        let registros=fonte.filter(r=>tipo==='Instrutores'?r.tipo==='Instrutores'&&(!filtrosInstrutores.categoria||r.categorias?.includes(filtrosInstrutores.categoria))&&(!filtrosInstrutores.busca||[r.nome,r.identificacao,r.cpf,r.documento].some(v=>String(v||'').toLocaleLowerCase('pt-BR').includes(filtrosInstrutores.busca.toLocaleLowerCase('pt-BR'))||/^[\d.\-\s]+$/.test(filtrosInstrutores.busca)&&String(v||'').replace(/\D/g,'').includes(filtrosInstrutores.busca.replace(/\D/g,'')))):r.tipo!=='Instrutores');
        if(identidade.nivel>=2)registros=registros.filter(r=>(!filtrosInstrutores.unidade||(filtrosInstrutores.unidade==='sem-unidade'?!r.unidade:r.unidade===filtrosInstrutores.unidade))&&(!filtrosInstrutores.situacao||String(r.ativo)===filtrosInstrutores.situacao));
        // 13/11/2026: veículos por placa ou modelo, categoria e câmbio; em ordem de categoria (A, B, D), modelo e placa.
        if(tipo!=='Instrutores'){const termo=filtrosVeiculos.busca.trim().toLocaleLowerCase('pt-BR'),placa=semTraco(filtrosVeiculos.busca);
            registros=registros.filter(r=>(!termo||String(r.nome||r.modelo||'').toLocaleLowerCase('pt-BR').includes(termo)||(placa&&semTraco(r.placa||r.identificacao).includes(placa)))&&(!filtrosVeiculos.categoria||r.categoria===filtrosVeiculos.categoria)&&(!filtrosVeiculos.cambio||(r.categoria==='B'&&r.tipoCambio===filtrosVeiculos.cambio)))
                .sort((a,b)=>(ORDEM_CATEGORIA[a.categoria]||9)-(ORDEM_CATEGORIA[b.categoria]||9)||String(a.nome||a.modelo||'').localeCompare(String(b.nome||b.modelo||''),'pt-BR')||String(a.placa||'').localeCompare(String(b.placa||'')));}
        const barra=el('div',undefined,'op-instrutor-filtros');barra.hidden=false;
        const busca=entrada('search',filtrosInstrutores.busca),cat=select([['','Todos'],['B','Carro — Categoria B'],['A','Moto — Categoria A'],['D','Ônibus — Categoria D']],filtrosInstrutores.categoria);busca.dataset.opBuscaInstrutor='';cat.dataset.opCategoriaInstrutor='';busca.placeholder='Nome, CPF ou identificação';
        busca.oninput=()=>{filtrosInstrutores.busca=busca.value;const pos=busca.selectionStart;recursos(tipo,secao);const n=painel(secao).querySelector('[data-op-busca-instrutor]');n.focus();n.setSelectionRange(pos,pos);};cat.onchange=()=>{filtrosInstrutores.categoria=cat.value;recursos(tipo,secao);};if(tipo==='Instrutores')barra.append(campo('Buscar instrutor',busca),campo('Categoria',cat));
        else{const buscaV=entrada('search',filtrosVeiculos.busca),catV=select([['','Todas'],['A','A — Moto'],['B','B — Carro'],['D','D — Ônibus']],filtrosVeiculos.categoria),camb=select([['','Todos'],...CAMBIOS],filtrosVeiculos.cambio);
            buscaV.placeholder='Placa ou modelo';buscaV.dataset.opBuscaVeiculo='';catV.dataset.opCategoriaVeiculo='';camb.dataset.opCambioVeiculo='';
            buscaV.oninput=()=>{filtrosVeiculos.busca=buscaV.value;const pos=buscaV.selectionStart;recursos(tipo,secao);const n=painel(secao).querySelector('[data-op-busca-veiculo]');n.focus();n.setSelectionRange(pos,pos);};
            catV.onchange=()=>{filtrosVeiculos.categoria=catV.value;recursos(tipo,secao);};camb.onchange=()=>{filtrosVeiculos.cambio=camb.value;recursos(tipo,secao);};
            barra.append(campo('Buscar veículo',buscaV),campo('Categoria',catV),campo('Câmbio',camb));}
        if(identidade.nivel>=2){barra.hidden=false;const u=select([['','Todas as unidades'],...UNIDADES.filter(([id])=>identidade.nivel===3||identidade.unidades?.includes(id)),['sem-unidade','Sem unidade fixa']],filtrosInstrutores.unidade),st=select([['','Todas as situações'],['true','Ativos'],['false','Inativos']],filtrosInstrutores.situacao);u.onchange=()=>{filtrosInstrutores.unidade=u.value;recursos(tipo,secao);};st.onchange=()=>{filtrosInstrutores.situacao=st.value;recursos(tipo,secao);};barra.append(campo('Unidade',u),campo('Situação',st));}
        barra.append(botao('Limpar filtros',()=>{for(const k of Object.keys(filtrosInstrutores))filtrosInstrutores[k]='';if(tipo!=='Instrutores')for(const k of Object.keys(filtrosVeiculos))filtrosVeiculos[k]='';recursos(tipo,secao);}));
        const criar=botaoCadastroRecurso(raiz,tipo==='Instrutores'?'Instrutores':'Veículos',servico,executar,()=>recursos(tipo,secao));criar.disabled=criar.hidden=!permissoes.includes('cadastrar-recurso');
        colocarNoTopo(secao,criar);painel(secao).replaceChildren(card(tipo==='Instrutores'?'Instrutores vinculados':'Veículos e equipamentos',barra,el('p',`${registros.length} ${tipo==='Instrutores'?'instrutor(es)':'veículo(s)'}`,'op-help'),tabela(tipo==='Instrutores'?['Nome','Identificação','Categorias','Unidade','Veículo vinculado',...(verAvaliacoes?['Avaliação']:[]),'Situação','Ações']:['Identificação / modelo','Placa','Categoria','Câmbio','Unidade','Disponibilidade','Ações'],registros.map(recurso=>{let r=recurso;
            const ver=botao('Ver detalhes',async()=>{if(r.compartilhado){abrirFichaInstrutor(raiz,servico,r.id,{verAvaliacoes,somenteConsulta:true});return;}try{r=await servico.recursoAdministrativo(r.id);}catch(e){informar(e.message,true);return;}if(r.tipo==='Instrutores'){abrirFichaInstrutor(raiz,servico,r.id,{verAvaliacoes,aoRealocar:servico.realocar&&(i=>realocar({instrutorId:i.id,nome:i.nome,categorias:i.categorias||[]})),aoEditar:(i,d)=>abrirFormularioInstrutor(raiz,servico,executar,()=>{d.close();recursos(tipo,secao);painel(secao).querySelector('[data-op-recurso=\"'+i.id+'\"]')?.click();},i)});return;}const d=modal(raiz,'Detalhes do recurso','opRecurso'),acoes=montarDetalhesRecurso(d,r,dados.recursos);if(r.tipo==='Veículos'&&servico.alterarStatusVeiculo)montarFrotaVeiculo(d,acoes,r,{raiz,servico,podeAlterar:identidade.nivel>=2,aoAtualizar:async texto=>{d.close();informar(texto);await recarregarDados();recursos(tipo,secao);painel(secao).querySelector('[data-op-recurso="'+r.id+'"]')?.click();},aoRealocar:identidade.perfil!=='frota'&&servico.realocar&&(v=>realocar({veiculoId:v.id,nome:nomeDoVeiculo(v.modelo||v.nome,v.placa,' '),categorias:[v.categoria]}))});if(r.tipo==='Instrutores'&&unidade(r.unidade)===propria&&permissoes.includes('editar-instrutor'))acoes.append(botao('Editar instrutor',()=>abrirFormularioInstrutor(raiz,servico,executar,()=>{d.close();recursos(tipo,secao);const atual=dados.recursos.find(x=>x.id===r.id);if(atual){const b=painel(secao).querySelector('[data-op-recurso="'+r.id+'"]');b?.click();}},r),'op-button op-button-primary'));if(r.tipo==='Veículos'&&permissoes.includes('editar-veiculo'))acoes.append(botao('Editar veículo',()=>abrirFormularioVeiculo(raiz,servico,executar,()=>{d.close();recursos(tipo,secao);painel(secao).querySelector('[data-op-recurso="'+r.id+'"]')?.click();},r),'op-button op-button-primary'));if(servico.situacaoRecurso&&permissoes.includes('gerenciar-situacao'))acoes.append(botao('Gerenciar situação',()=>gerirSituacaoRecurso(raiz,servico,r,async()=>{await dadosAtualizados();d.close();})));if(r.tipo==='Veículos'&&servico.identidade.nivel===3&&permissoes.includes('excluir-cadastro')&&servico.excluirCadastro)acoes.append(botao('Excluir',()=>confirmarExclusao(raiz,servico,'veiculo',r,()=>location.reload())));d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();});
            ver.dataset.opRecurso=r.id;const acoesLinha=el('div',undefined,'op-linha-acoes');if(tipo==='Instrutores'){
                // 13/11/2026: no sistema com a API, a chave é só do Master e muda a situação num clique, sem justificativa.
                const umClique=servico.senhaPeloServidor===true;
                if(!r.compartilhado&&servico.situacaoRecurso&&permissoes.includes('gerenciar-situacao')&&(!umClique||identidade.nivel===3)){const sit=chaveSituacao(r.ativo,r.nome,umClique?async()=>{if(sit.disabled)return;const novo=!r.ativo;sit.disabled=true;sit.setAttribute('aria-checked',String(novo));try{await servico.situacaoRecurso(r.id,novo);informar(r.nome+(novo?' ativado.':' desativado.'));await dadosAtualizados();}catch(e){sit.setAttribute('aria-checked',String(r.ativo));sit.disabled=false;informar(e.message,true);}}:()=>alternarSituacaoRecurso(raiz,servico,r,dadosAtualizados));sit.dataset.opSituacaoRecurso=r.id;acoesLinha.append(sit);}
                const editarInstrutor=!r.compartilhado&&permissoes.includes('editar-instrutor')&&(async()=>{try{const i=await servico.recursoAdministrativo(r.id);abrirFormularioInstrutor(raiz,servico,executar,()=>recursos(tipo,secao),i);}catch(e){informar(e.message,true);}});
                const menu=menuAcoes(r.nome,[['Visualizar',()=>ver.click(),'olho'],['Editar',editarInstrutor,'lapis']]);menu.gatilho.dataset.opInstrutorAcoes=r.id;ver.hidden=true;acoesLinha.append(menu.caixa);}
            else{
                // 13/11/2026: a mesma chave dos instrutores (sistema com a API, só o Master, num clique e sem justificativa).
                if(servico.situacaoRecurso&&servico.senhaPeloServidor===true&&identidade.nivel===3){const sit=chaveSituacao(r.ativo!==false,r.nome+(r.placa?' '+r.placa:''),async()=>{if(sit.disabled)return;const novo=r.ativo===false;sit.disabled=true;sit.setAttribute('aria-checked',String(novo));try{await servico.situacaoRecurso(r.id,novo);informar((r.placa||r.nome)+(novo?' ativado.':' desativado.'));await dadosAtualizados();}catch(e){sit.setAttribute('aria-checked',String(!novo));sit.disabled=false;informar(e.message,true);}});sit.dataset.opSituacaoRecurso=r.id;acoesLinha.append(sit);}
                const editarVeiculo=permissoes.includes('editar-veiculo')&&(()=>abrirFormularioVeiculo(raiz,servico,executar,()=>recursos(tipo,secao),r));const menu=menuAcoes(r.nome,[['Visualizar',()=>ver.click(),'olho'],['Editar',editarVeiculo,'lapis']]);menu.gatilho.dataset.opVeiculoAcoes=r.id;ver.hidden=true;acoesLinha.append(menu.caixa);}
            acoesLinha.append(ver);return tipo==='Instrutores'?[r.nome,r.identificacao||'Não informada',r.categorias?.join(', ')||'Não informadas',r.unidade?nomeUnidade(r.unidade):'Sem unidade fixa',dados.recursos.filter(v=>v.tipo==='Veículos'&&(v.instrutorId?v.instrutorId===r.id:r.veiculoIds?.includes(v.id))).map(v=>v.nome).join('; ')||'Sem veículo',...(verAvaliacoes?[notaNaLista(mediasInstrutores?(mediasInstrutores.get(r.id)||null):undefined)]:[]),r.ativo?(r.disponivel===false?'Indisponível':'Ativo'):'Inativo',acoesLinha]:[`${r.nome}${r.modelo&&r.modelo!==r.nome?' / '+r.modelo:''}`,r.placa||'Não informada',r.categoria||r.tipo,r.categoria==='B'?nomeCambio(r.tipoCambio):'Não se aplica',(r.unidadeAdministrativa??r.unidade)?nomeUnidade(r.unidadeAdministrativa??r.unidade):'Sem unidade fixa',r.ativo===false?'Inativo':r.statusVeiculo&&r.statusVeiculo!=='Ativo'?r.statusVeiculo+(r.manutencao?.diasRestantes!=null?' · '+contagem(r.manutencao.diasRestantes):''):r.disponivel===false?'Indisponível':'Ativo · sujeito à agenda'+(r.preventiva?.proxima?' · preventiva próxima':''),acoesLinha];
        }))));
    }
    // 16/11/2026 (pedido do usuário): sem a permissão de atestados (a Central de agendamento), a seção Verificações sai do
    // menu; ela só mostra os atestados, que esse papel não vê.
    const comVerificacoes=identidade.nivel!==1||permissoes.includes('verificar');
    if(!comVerificacoes){$('[data-op-nav=verificacoes]')?.remove();painel('verificacoes')?.remove();}
    const medicas=identidade.nivel===1&&comVerificacoes?montarVerificacoesMedicas(raiz,painel('verificacoes'),servico,executar,tabela):null;
    function verificacoes(){medicas?.atualizar(dados);}
    painel('perfil').replaceChildren(card('Identidade do atendimento',campos([['Nome',identidade.nome],['Perfil','Recepção (ADM 1)'],['Unidade vinculada',nomeUnidade(propria)],['Acesso','Recepção da unidade']]),el('p','A unidade vinculada à conta não pode ser alterada neste painel.','op-inline-note')),cartaoSenha({classeCartao:'op-card'}));
    // 25/11/2026 (pedido do usuário): a seção "Liberações" do menu. Os pedidos pendentes (do mais antigo para o mais novo),
    // com o CPF, a categoria, quando pediu e há quanto tempo, "Abrir ficha" e "Habilitar agendamento"; embaixo, quem foi
    // habilitado nos últimos 7 dias e por quem. O número de pedidos aparece ao lado do item do menu.
    function liberacoes(){
        if(!comLiberacoes)return;const host=painel('liberacoes');if(!host)return;
        const pedidos=dados.alunos.filter(pedidoDeLiberacao).sort((x,y)=>String(x.contrato.liberacaoSolicitadaEm).localeCompare(String(y.contrato.liberacaoSolicitadaEm)));
        navegacao.marcarContador?.('liberacoes',pedidos.length,pedidos.length===1?'pedido de liberação para agendar':'pedidos de liberação para agendar');
        // Dias de calendário em Brasília (o pedido das 21:00 de ontem é 'Ontem', não 'Hoje').
        const diaBr=d=>new Date(d).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
        const ha=d=>{const n=Math.round((new Date(hojeBrasil()+'T12:00:00')-new Date(diaBr(d)+'T12:00:00'))/864e5);return n<=0?'Hoje':n===1?'Ontem':'Há '+n+' dias';};
        const pessoa=a=>{const c=el('div',undefined,'op-lib-aluno');c.append(el('strong',a.nome),el('span',a.cpf?'CPF '+formatarCpf(a.cpf):'CPF não informado'));return c;};
        const quando=(d,extra)=>{const c=el('div',undefined,'op-lib-quando');c.append(el('span',dataHoraCurta(d)),el('small',extra));return c;};
        const linhas=pedidos.map(a=>{const acoes=el('div',undefined,'op-linha-acoes op-lib-acoes');acoes.append(botao('Abrir ficha',()=>abrirFicha(a.id)));if(podeHabilitarAgendamento(a))acoes.append(botaoHabilitarAgendamento(a,dadosAtualizados));
            return [pessoa(a),textoCategorias(a)||'—',quando(a.contrato.liberacaoSolicitadaEm,ha(a.contrato.liberacaoSolicitadaEm)),acoes];});
        const vazio=el('div',undefined,'op-dias-prova-vazio');vazio.append(el('strong','Nenhum pedido pendente'),el('span','Quando um aluno aprovado na teórica pedir para agendar, ele aparece aqui.'));
        const cartao=card('Pedidos para agendar',el('p','Alunos aprovados na teórica que pediram para agendar as próprias aulas práticas. Confira a ficha e habilite o agendamento; a '+MARCA+' avisa o aluno na hora.','op-help'),pedidos.length?tabela(['Aluno','Categoria','Pedido em',''],linhas):vazio);
        cartao.dataset.opPedidosLiberacao='';cartao.classList.add('op-lib-cartao');
        // 25/11/2026 (pedido do usuário): o histórico dos habilitados é outra tela, no padrão de Provas: os dois botões no topo
        // trocam entre "Pedidos para agendar" e "Histórico de habilitados" (este com o período e a busca pelo nome ou CPF).
        // Só entram os habilitados por alguém da equipe (os liberados na migração de 24/11 não têm responsável).
        const habilitados=dados.alunos.filter(a=>a.contrato?.agendamentoLiberadoEm&&a.contrato.agendamentoLiberadoPor)
            .sort((x,y)=>String(y.contrato.agendamentoLiberadoEm).localeCompare(String(x.contrato.agendamentoLiberadoEm)));
        const historico=el('article',undefined,'op-card op-lib-cartao');historico.dataset.opLiberacoesHistorico='';
        const periodoLib=select([['7','Últimos 7 dias'],['30','Últimos 30 dias'],['90','Últimos 90 dias'],['365','Último ano'],['','Todo o período']],estadoLib.periodo);
        const buscaLib=el('input');buscaLib.type='search';buscaLib.placeholder='Nome ou CPF do aluno';buscaLib.value=estadoLib.busca;buscaLib.autocomplete='off';
        const filtrosLib=el('div',undefined,'op-lib-filtros');filtrosLib.append(campo('Período',periodoLib),campo('Buscar aluno',buscaLib));
        const corpoHist=el('div');
        const pintarHistorico=()=>{
            const limite=estadoLib.periodo?Date.now()-Number(estadoLib.periodo)*864e5:0,termo=estadoLib.busca.trim().toLocaleLowerCase('pt-BR'),nums=termo.replace(/\D/g,'');
            const lista=habilitados.filter(a=>new Date(a.contrato.agendamentoLiberadoEm).getTime()>=limite&&(!termo||a.nome.toLocaleLowerCase('pt-BR').includes(termo)||(nums.length>=3&&String(a.cpf||'').includes(nums))));
            const resumo=el('p',lista.length?(lista.length===1?'1 aluno habilitado':lista.length+' alunos habilitados')+' no período.':'','op-help');
            const nada=el('div',undefined,'op-dias-prova-vazio');nada.append(el('strong','Nenhum aluno habilitado no período'),el('span','Troque o período ou a busca para ver outros.'));
            corpoHist.replaceChildren(...(lista.length?[resumo,tabela(['Aluno','Categoria','Pediu em','Habilitado em','Por'],lista.map(a=>[pessoa(a),textoCategorias(a)||'—',a.contrato.liberacaoSolicitadaEm?quando(a.contrato.liberacaoSolicitadaEm,ha(a.contrato.liberacaoSolicitadaEm)):el('span','Sem pedido (pela equipe)','op-help'),quando(a.contrato.agendamentoLiberadoEm,ha(a.contrato.agendamentoLiberadoEm)),a.contrato.agendamentoLiberadoPor]))]:[nada]));
        };
        periodoLib.addEventListener('change',()=>{estadoLib.periodo=periodoLib.value;pintarHistorico();});
        buscaLib.addEventListener('input',()=>{estadoLib.busca=buscaLib.value;pintarHistorico();});
        historico.append(el('h2','Histórico de habilitados'),el('p','Os alunos que a equipe habilitou para agendar as próprias aulas, com quem habilitou e quando.','op-help'),filtrosLib,corpoHist);
        pintarHistorico();
        // Os botões do topo: o ativo fica preenchido; o outro, contornado.
        const topo=el('div',undefined,'op-provas-topo-acoes op-lib-topo');
        const botaoVisao=(id,texto)=>{const b=botao(texto,()=>{estadoLib.visao=id;mostrar();},'op-button');b.dataset.opLibVisao=id;return b;};
        const bPedidos=botaoVisao('pedidos','Pedidos para agendar'+(pedidos.length?' ('+pedidos.length+')':'')),bHistorico=botaoVisao('historico','Histórico de habilitados');
        // 07/12/2026 (plano item 7): a terceira visão, "Pendências" (GET alunos/pendencias), entre os pedidos e o histórico.
        // Só com a API; o "Abrir ficha" é a mesma ficha da lista de alunos. Monta (e consulta) só quando está à vista.
        // 07/12/2026 (revisão da onda 1): o "Abrir ficha" só para quem está na lista de alunos desta unidade (o vínculo de
        // cadastro que a ficha exige); o de outra unidade ou da pista fica sem link.
        const comPendencias=!!servico.pendenciasDosAlunos;if(!comPendencias&&estadoLib.visao==='pendencias')estadoLib.visao='pedidos';
        const bPendencias=comPendencias?botaoVisao('pendencias','Pendências'):null,pendenciasHost=el('div',undefined,'op-pendencias-host');pendenciasHost.dataset.opLiberacoesPendencias='';
        topo.append(bPedidos,...(bPendencias?[bPendencias]:[]),bHistorico);
        const mostrar=()=>{const v=estadoLib.visao;cartao.hidden=v!=='pedidos';historico.hidden=v!=='historico';pendenciasHost.hidden=v!=='pendencias';
            if(v==='pendencias'&&!pendenciasHost.childElementCount)montarPendenciasAlunos(pendenciasHost,{servico,unidades:unidadesPendencias(),abrirFicha:id=>abrirFicha(id),podeAbrirFicha:id=>dados.alunos.some(a=>a.id===id),informar});
            for(const [b,ativo] of [[bPedidos,v==='pedidos'],[bPendencias,v==='pendencias'],[bHistorico,v==='historico']])if(b){b.classList.toggle('op-provas-acao',ativo);b.classList.toggle('op-button-outline',!ativo);b.setAttribute('aria-pressed',String(ativo));}};
        host.replaceChildren(topo,cartao,pendenciasHost,historico);mostrar();
    }
    // 07/12/2026 (plano item 7): estadoLib.visao: 'pedidos', 'pendencias' ou 'historico'. As unidades do filtro de
    // Pendências: as da conta (o Master, todas); sem a lista, a unidade vinculada.
    const estadoLib={visao:'pedidos',periodo:'30',busca:''};
    const unidadesPendencias=()=>{const minhas=UNIDADES.filter(([id])=>identidade.nivel===3||identidade.unidades?.includes(id));return minhas.length?minhas:[[propria,nomeUnidade(propria)]];};
    function atualizar(){listar();inicio();liberacoes();recursos('Instrutores','instrutores');recursos('Outros','recursos');verificacoes();agenda?.atualizar();}
    atualizar();document.title='Recepção | '+MARCA;
    // Alterações feitas pelo Instrutor em outra aba são relidas, sem sobrescrever
    // registros com um snapshot antigo. O adaptador também relê antes de escrever.
    window.addEventListener('storage',async e=>{if(e.key==='sipa.operador.demo.v2'){try{dados=await servico.consultar();atualizar();if(ficha.open)await renderizarFicha();}catch(erro){informar(erro.message,true);}}});
    return {...navegacao,executar,abrirFicha,abrirAula:id=>{const a=dados.aulas.find(a=>a.id===id);if(a)detalhes.abrir(a);},recarregar:async()=>{await consultarDados();if(ficha.open)await renderizarFicha();}};
}
