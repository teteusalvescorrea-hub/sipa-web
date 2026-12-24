import {montarHistoricoAcessos} from './historicoAcessos.js';
import {confirmarExclusao} from './excluirCadastro.js';
import {montarMensagensPainel,carregarCssMensagens} from './mensagensPainel.js';
import {acompanharMensagens} from '../js/avisoMensagens.js';
import {apresentarRelatorio,dataRelatorio,metadadosRelatorio,ordenarRelatorio,comFiltroTipoAula} from '../js/apresentacaoRelatorios.js';
// 19/11/2026 (tarefa 18): o PDF, o Excel e o painel de BI da Gerência são carregados no primeiro uso (import()).
import {exportarCsvRelatorio} from '../js/csvRelatorios.js';
import {paginaRelatorio} from '../js/paginacaoRelatorio.js';
import {acoesDoAtestado} from '../js/acoesAtestado.js';
import {montarHistoricoMedico} from './historicoMedico.js';
import {el,botao,campo,entrada,select,modal,card,iconeSvg} from '../../nivel-1-operador/js/components/uiOperador.js';
import {formularioAdministrativo} from './formularioAdministrativo.js';
import {cartaoAlertasChecklist} from '../../nivel-1-operador/js/components/checklists.js';
import {cartaoSubstituicoes} from '../../nivel-1-operador/js/components/substituicao.js';
import {cartaoSenha} from './alterarSenha.js';
import {montarPerfilEditavel,carregarFoto,pintarSeloLateral} from './perfilEditavel.js';
import {montarChat,carregarCssChat} from './chatWhats.js';
import {fonteEquipe,atenderEnviarMensagem} from '../js/chatFontes.js';
import {cartaoManutencoes} from '../../nivel-1-operador/js/components/frotaVeiculo.js';
import {cartaoDiasProva} from '../../nivel-1-operador/js/components/diasProva.js';
import {criarIdasAdministracao} from './idasAdministracao.js';
import {diasSemAula as diasSemAulaDaUnidade} from '../js/disponibilidade.js';
import {cartaoPedidosAulas,cartaoChatEquipe,cartaoAvaliacoes,cartaoAtendimento} from '../../nivel-1-operador/js/components/fase8Equipe.js';
import {mostrarSenhaProvisoria} from './senhaProvisoria.js';
import {nomeUnidadeInstitucional,UNIDADES_INSTITUCIONAIS} from '../js/catalogoUnidades.js';
import {NOMES_PERFIL,permissoesDoPerfil,guardarUnidadeEscolhida} from '../js/permissoesAdministrativas.js';
import {hojeBrasil,formatarData,somarDias} from '../js/calendario.js';
import {formatarCpf,ativarMascaraCpf} from '../js/formatacao.js';
import {creditoDoAtestado,dataDecisaoMedica as dataDecisao,solicitacaoDecidida as decidida,STATUS_MEDICO} from '../js/solicitacoesMedicas.js';
import {MOTIVOS_ADMIN} from '../js/administracao.js';
import {tornarOrdenavel,ordenarLinhas,estadoOrdenacao} from '../js/ordenacaoTabela.js';
import {secaoAfastamento} from './afastamentoAtestado.js';
import {abrirCadastroUnidade} from './cadastroUnidade.js';
import {abrirPontosEncontro,resumoPontos} from './pontosEncontroUnidade.js';
import {tipoDaAula,OPCOES_FILTRO_TIPO_AULA} from '../js/tiposAula.js';
import {MARCA} from '../js/marca.js';
const nomesStatus={1:'Confirmada',2:'Cancelada',3:'Aguardando aceite',4:'Recusada',5:'Realizada',6:'Falta'},primario='op-button op-button-primary';
const rotulosIndicadores={aulas:'Total de aulas',excecoes:'Operações excepcionais',agendadas:'Agendadas',realizadas:'Realizadas',presencas:'Presenças',faltas:'Faltas',canceladas:'Canceladas',elegiveis:'Horários elegíveis',ocupados:'Horários ocupados',disponiveis:'Horários disponíveis',ocupacao:'Taxa de ocupação',solicitacoes:'Solicitações',pendentes:'Pendentes',aprovadas:'Aprovadas',reprovadas:'Reprovadas',creditosDevolvidos:'Créditos devolvidos',naoDevolvidos:'Sem devolução',remuneraveis:'Remuneráveis',reposicoesDeAtestado:'Reposições de aula por atestado (A.T.)',faltasAbonadas:'Faltas com atestado aprovado',avaliados:'Alunos avaliados',aptos:'Aptos para a prova',naoAptos:'Ainda não aptos',precisamMaisAulas:'Precisam de mais aulas',chanceAlta:'Chance alta de comprar aulas extras',notaMedia:'Nota média (0 a 10)'};
// Códigos gravados na auditoria, como a tela mostra.
const VALORES_AUDITORIA=Object.freeze({STATUS_AGENDAMENTO_ID:{1:'Confirmada',2:'Cancelada',3:'Aguardando aceite',4:'Recusada',5:'Realizada',6:'Falta',7:'Cancelada com ônus'},STATUS_SOLICITACAO_MEDICA_ID:{1:'Na Recepção',2:'Na Gerência',3:'Aprovada',4:'Reprovada'},SITUACAO:{1:'Aguardando',2:'Contatado',3:'Remarcado',4:'Descartado'}});
const grupo=(...itens)=>{const d=el('div',undefined,'adm-actions');d.append(...itens);return d;};
// Menu "Ações" da linha da tabela. Abre como popover, na camada superior: a rolagem da tabela não corta o menu, e o
// navegador fecha com Esc ou clique fora. Item: [texto, ação, {perigo, desabilitado, dica}].
function menuAcoes(itens,rotulo){
 const host=el('div',undefined,'adm-menu'),abrir=botao('Ações',()=>{},'op-button op-button-outline adm-menu-botao'),menu=el('div',undefined,'adm-menu-lista');
 abrir.setAttribute('aria-haspopup','menu');abrir.setAttribute('aria-expanded','false');abrir.setAttribute('aria-label','Ações de '+rotulo);
 menu.popover='auto';menu.setAttribute('role','menu');menu.setAttribute('aria-label','Ações de '+rotulo);abrir.popoverTargetElement=menu;
 for(const [texto,acao,{perigo,desabilitado,dica}={}] of itens){const b=botao(texto,()=>{menu.hidePopover();acao();},'adm-menu-item'+(perigo?' adm-perigo':''));b.setAttribute('role','menuitem');b.disabled=!!desabilitado;if(dica)b.title=dica;menu.append(b);}
 const fechar=()=>menu.hidePopover();
 menu.addEventListener('toggle',e=>{const aberto=e.newState==='open';abrir.setAttribute('aria-expanded',String(aberto));if(!aberto){window.removeEventListener('scroll',fechar,true);return;}
  const r=abrir.getBoundingClientRect(),m=menu.getBoundingClientRect();menu.style.left=Math.max(8,Math.min(r.right-m.width,innerWidth-m.width-8))+'px';menu.style.top=(r.bottom+m.height+8>innerHeight?Math.max(8,r.top-m.height-4):r.bottom+4)+'px';window.addEventListener('scroll',fechar,true);menu.querySelector('button:not(:disabled)')?.focus();});
 menu.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();const ativos=[...menu.querySelectorAll('button:not(:disabled)')],i=ativos.indexOf(document.activeElement);ativos[(i+(e.key==='ArrowDown'?1:-1)+ativos.length)%ativos.length]?.focus();});
 host.append(abrir,menu);return host;
}
const notas=t=>el('p',t,'adm-nota');
// 07/12/2026 (rodada da agIA, 4.2): as opções do filtro "Tipo da aula" da agenda geral e dos relatórios: os 5 tipos de
// lançamento e a reposição de aula por atestado, as mesmas de tiposAula.js (o "Todos" entra no comFiltroTipoAula).
const TIPOS_NO_FILTRO=OPCOES_FILTRO_TIPO_AULA;
function gradeTabela(titulos,linhas,ordem){const w=el('div',undefined,'op-table-scroll'),t=el('table',undefined,'op-table'),h=el('thead'),r=el('tr'),b=el('tbody');for(const titulo of titulos){const c=el('th',titulo);c.scope='col';r.append(c);}h.append(r);for(const linha of linhas){const row=el('tr');for(const v of linha){const c=el('td');c.append(v instanceof Node?v:document.createTextNode(String(v??'')));row.append(c);}b.append(row);}if(!linhas.length){const c=el('td','Nenhum registro encontrado.');c.colSpan=titulos.length;const r=el('tr');r.append(c);b.append(r);}t.append(h,b);tornarOrdenavel(t,ordem);w.append(t);return w;}
// Resultado do relatório: 25 linhas por página; ordenar por coluna volta à página 1. PDF e Excel exportam todas as linhas.
function tabelaRelatorio(r,ordem=estadoOrdenacao(),aoOrdenar){const v=apresentarRelatorio(r),host=el('div');let pagina=1;function mostrar(){const p=paginaRelatorio(ordenarLinhas(v.linhas,ordem),pagina);pagina=p.pagina;const t=gradeTabela(v.colunas,p.linhas,{estado:ordem,aoMudar:()=>{pagina=1;aoOrdenar?.();mostrar();}});t.classList.add('adm-report-table');for(const row of t.querySelectorAll('tr'))[...row.children].forEach((c,i)=>{c.dataset.coluna=v.colunas[i];});if(!v.linhas.length)t.querySelector('td').textContent='Nenhum registro encontrado para os filtros selecionados.';host.replaceChildren(t);if(!p.total)return;const n=el('nav',undefined,'adm-pagination'),resumo=el('span',p.resumo);n.setAttribute('aria-label','Páginas do relatório');resumo.dataset.relatorioPaginacao='';resumo.setAttribute('role','status');if(p.paginas>1){const ant=botao('Anterior',()=>{pagina--;mostrar();}),prox=botao('Próxima',()=>{pagina++;mostrar();});ant.disabled=p.pagina===1;prox.disabled=p.pagina===p.paginas;n.append(ant,resumo,prox);}else n.append(resumo);host.append(n);}mostrar();return host;}
function paginar(host,titulos,linhas){let pagina=1;const ordem=estadoOrdenacao();function mostrar(){host.replaceChildren(gradeTabela(titulos,ordenarLinhas(linhas,ordem).slice((pagina-1)*10,pagina*10),{estado:ordem,aoMudar:()=>{pagina=1;mostrar();}}));const total=Math.ceil(linhas.length/10);if(total>1){const n=el('nav',undefined,'adm-pagination'),ant=botao('Anterior',()=>{pagina--;mostrar();}),prox=botao('Próxima',()=>{pagina++;mostrar();});ant.disabled=pagina===1;prox.disabled=pagina===total;n.append(ant,el('span',pagina+' / '+total),prox);host.append(n);}}mostrar();}
function indicadores(itens){const grade=el('div',undefined,'adm-stats');for(const [titulo,n,aoAbrir] of itens){const c=aoAbrir?botao('',aoAbrir,'adm-stat adm-stat-link'):el('article',undefined,'adm-stat');const valor=el('strong',titulo==='ocupacao'&&typeof n==='number'?String(n).replace('.',',')+'%':String(n));
 // 16/11/2026 (pedido do usuário): valor em texto (ex.: "Sem horários disponíveis hoje") em letra menor, sem desproporção.
 if(!/^[\d.,%\s]+$/.test(valor.textContent))valor.classList.add('adm-stat-texto');c.append(el('span',rotulosIndicadores[titulo]||(String(titulo).charAt(0).toUpperCase()+String(titulo).slice(1))),valor);grade.append(c);}return grade;}
export async function montarAdministracao(root,servico,ui){
 // 25/11/2026 (pedido do usuário): os estilos da aba Mensagens já baixam em segundo plano, para ela abrir pronta.
 (window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>{carregarCssChat();carregarCssMensagens();});
 root.classList.add('op-admin');root.dataset.opNivel=servico.identidade.nivel;
 const {consultarAcessos,gerirAcesso,configurarPermissoes}=servico;const op=servico.identidade,frota=op.perfil==='frota',master=op.nivel===3&&!frota,unidades=UNIDADES_INSTITUCIONAIS.filter(u=>op.unidades.includes(u.id)),opcoesUnidades=unidades.map(u=>[u.id,u.nome]),q=s=>root.querySelector(s);let estado=await servico.estado(),versaoRender=0;const memoriaConsultas={};
 // Conversa com os alunos: a Gerência vê a mesma caixa da Recepção; o Master não recebe o item (como a antecipação).
 const mensagens=!master&&!frota&&op.permissoes.includes('mensagens');
 // Auditoria: Master e, no ambiente integrado, a Gerência (a API limita às unidades dela).
 const podeAuditar=master||op.permissoes.includes('auditoria')&&!!servico.auditoriaDoAluno;
 // 06/12/2026 (indicadores): o item "Indicadores", logo depois do Início (Gerência: a unidade; Master: a rede).
 const comIndicadores=!frota&&op.permissoes.includes('relatorios')&&!!(master?servico.indicadoresRede:servico.indicadoresUnidade);
 document.title=NOMES_PERFIL[op.perfil]+' | '+MARCA;q('.op-operator-label small').textContent=NOMES_PERFIL[op.perfil]+(frota?'':' \u00b7 ADM '+op.nivel);q('.op-notice').replaceChildren(el('strong',NOMES_PERFIL[op.perfil]),notas('Consultas e operações no escopo autorizado da conta.'));
 const contexto=q('.op-header-context');const tema=q('[data-op-tema]');
 if(master){const ordem=['Cobil\u00e2ndia','Vila Velha','Itaparica','Santa Rita','Terra Vermelha','Novo Mil\u00eanio'],lista=ordem.map(id=>unidades.find(u=>u.id===id)).filter(Boolean);const seletor=select([['','Todas as unidades'],...lista.map(u=>[u.id,u.nome])],op.unidadeConsulta||'');seletor.className='adm-unit';seletor.setAttribute('aria-label','Unidade operacional');seletor.onchange=()=>{guardarUnidadeEscolhida(seletor.value,op.id);location.reload();};q('.op-topbar .op-unit-chip').remove();contexto.prepend(seletor);}
 // 13/11/2026: o seletor de unidade (conta com várias unidades) já está no topo, montado pela unidadeOperador; não sai do
 // lugar (movê-lo separava o select da caixa com busca e aparecia duas vezes). O chip some quando ele existe.
 else{const chip=q('.op-topbar .op-unit-chip'),seletor=q('.op-topbar [data-op-unidade-seletor]');chip.hidden=!!seletor;contexto.append(chip);}
 contexto.append(tema);q('.op-topbar').append(contexto);q('.op-header .op-eyebrow').textContent=NOMES_PERFIL[op.perfil];q('.op-notice').hidden=true;q('.op-footer').lastElementChild.textContent=NOMES_PERFIL[op.perfil];q('.op-footer').firstElementChild.textContent=MARCA;q('.op-sidebar').setAttribute('aria-label','Menu '+NOMES_PERFIL[op.perfil]);if(op.temFoto&&servico.minhaFoto)carregarFoto(servico,true).then(url=>pintarSeloLateral(root,url));
 // 24/11/2026 (pedido do usuário): o Administrador de Frotas só tem os veículos: a seção "Veículos e recursos" (lista,
 // estado, manutenções e alertas dos checklists) e o "Controle de veículos" (desgaste, observações e avarias), os mesmos
 // componentes do Master. As outras seções não entram no menu, e a API nega as rotas delas.
 if(frota){ui.registrarSecao('controle-veiculos','Controle de veículos','Quilometragem, observações dos instrutores, desgaste e o que precisa de manutenção em cada veículo.');
  // 24/11/2026 (pente-fino): os textos da página falam da frota (antes, "Atendimento" e "Recursos da unidade" da Recepção).
  ui.registrarSecao('recursos','Frota da autoescola','Todos os veículos da autoescola: o estado de cada um, as manutenções e os alertas dos checklists.');
  const link=q('[data-op-nav=recursos]');if(link)link.lastChild.textContent='Frota da autoescola';
  const tituloMenu=q('.sipa-sidebar-title');if(tituloMenu)tituloMenu.textContent='FROTA';
  const unidadeMenu=q('.sipa-sidebar-unit-text');if(unidadeMenu){unidadeMenu.querySelector('strong').textContent='Todas as unidades';unidadeMenu.querySelector('small').textContent='Frota da autoescola';}
  const avatarMenu=q('.op-operator-label .op-avatar');if(avatarMenu)avatarMenu.textContent=String(op.nome||'').trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase()||'FR';q('.sipa-sidebar-menu')?.setAttribute('aria-label','Frota da autoescola');
  const raizMigalha=q('.op-topbar > span');if(raizMigalha?.firstChild?.nodeType===3)raizMigalha.firstChild.textContent='Frota ';
  const chip=q('.op-topbar .op-unit-chip');if(chip){const texto=[...chip.childNodes].reverse().find(n=>n.nodeType===3||n.nodeName==='SPAN'||n.nodeName==='STRONG');if(texto)texto.textContent='Todas as unidades';}}
 else for(const [id,titulo,descricao] of [['visao-geral',master?'Visão global':'Início da Gerência'],...(comIndicadores?[['indicadores','Indicadores','']]:[]),['agenda-global','Consulta de agendas'],...(servico.diasProva?[['provas','Provas','Os dias de prova prática: quantos alunos vão, com qual instrutor e com qual veículo.']]:[]),...(master?[['acessos','Gest\u00e3o de acessos']]:[]),['relatorios','Relatórios'],...(servico.chatEquipe||mensagens?[['mensagens','Mensagens']]:[]),...(podeAuditar?[['auditoria','Controle de veículos','Quilometragem, observações dos instrutores, desgaste e o que precisa de manutenção em cada veículo.']]:[]),...(master?[['unidades','Unidades'],['permissoes','Permissões'],['configuracoes','Configurações']]:[])])ui.registrarSecao(id,titulo,descricao);
 // Apenas navegacao: os paineis, comandos e capacidades continuam registrados.
 const ocultas=new Set(frota?[...root.querySelectorAll('[data-op-nav]')].map(n=>n.dataset.opNav).filter(id=>!['recursos','controle-veiculos','perfil'].includes(id)):master?['configuracoes','antecipacao','permissoes']:['antecipacao']);
 for(const id of ocultas)q('[data-op-nav="'+id+'"]')?.remove();
 const menu=q('.sipa-sidebar-menu');for(const id of frota?['recursos','controle-veiculos','perfil']:['visao-geral',...(comIndicadores?['indicadores']:[]),'alunos','cadastro','agenda','provas','instrutores','recursos',...(master?['unidades']:[]),'verificacoes',...(master?['acessos']:[]),...(master?['permissoes']:[]),'relatorios',...(servico.chatEquipe||mensagens?['mensagens']:[]),...(podeAuditar?['auditoria']:[]),...(master?['configuracoes']:[]),'perfil'].filter(id=>!ocultas.has(id)))menu.append(q('[data-op-nav="'+id+'"]'));{const lib=q('[data-op-nav=liberacoes]'),alunos=q('[data-op-nav=alunos]');if(lib&&alunos)alunos.after(lib);}q('[data-op-nav=agenda-global]')?.remove();
 const pain=id=>q('[data-op-panel="'+id+'"]');
 const notificar=texto=>{let p=q('[data-adm-retorno]');if(!p){p=el('p',undefined,'op-help');p.dataset.admRetorno='';p.setAttribute('role','status');q('.op-header').after(p);}p.textContent=texto;};
 async function atualizar(texto='Operação registrada.'){estado=await servico.estado();await ui.recarregar();await render(root.dataset.opSecao);ultimaVersao=localStorage.getItem('sipa.operador.demo.v2');notificar(texto);}
 async function executar(fn,texto){await fn();try{await atualizar(texto);}catch(e){window.dispatchEvent(new Event('focus'));throw e;}return true;}
 function filtrar(campos,consultar){const f=el('form',undefined,'adm-filtros'),controles={},chave=root.dataset.opSecao;for(const [id,titulo,tipo,valor,opcoes] of campos){const inicial=memoriaConsultas[chave]?.[id]??(id==='unidade'&&master&&op.unidadeConsulta?op.unidadeConsulta:valor);const c=tipo==='select'?select(opcoes||[],inicial||''):entrada(tipo,inicial??'');c.name=id;controles[id]=c;f.append(campo(titulo,c));}const b=el('button','Consultar',primario);b.type='submit';f.append(b);const erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');f.append(erro);const executarConsulta=async()=>{b.disabled=true;erro.textContent='';try{const valores=Object.fromEntries(Object.entries(controles).map(([k,c])=>[k,c.value]));memoriaConsultas[chave]=valores;await consultar(valores);}catch(e){erro.textContent=e.message;}finally{b.disabled=false;}};f.onsubmit=e=>{e.preventDefault();executarConsulta();};return {f,controles,consultar:executarConsulta};}
 // 06/12/2026 (8.4 do Adriano): o atalho do contador abre a seção e desce até o cartão (que entra depois do desenho).
 function rolarAte(id,seletor,tentativas=80){const alvo=root.dataset.admSecaoPronta===id&&pain(id)?.querySelector(seletor);if(alvo){alvo.scrollIntoView({behavior:'smooth',block:'start'});return;}if(tentativas>0)setTimeout(()=>rolarAte(id,seletor,tentativas-1),100);}
 async function home(){
  if(!master&&!biIndisponivel&&servico.painelGerencia&&op.permissoes.includes('relatorios'))return homeGerencia();
  // 19/11/2026 (tarefa 18): a ocupação e as substituições saem juntas (antes uma esperava a outra).
  // 06/12/2026 (8.4 do Adriano): e os alertas de checklist abertos (contador do Master, até serem resolvidos).
  const [ocupacao,listaSubstituicoes,alertasChecklist]=await Promise.all([op.permissoes.includes('relatorios')?servico.relatorio({tipo:'aulas',inicio:hojeBrasil(),fim:hojeBrasil()}):null,servico.substituicoes?servico.substituicoes().catch(()=>null):null,master&&servico.checklists?servico.checklists({alertas:true}).catch(()=>null):null]);
  const s=estado.aulas.filter(a=>a.solicitacaoMedica).map(a=>a.solicitacaoMedica),destino=pain('visao-geral'),atalhos=el('div',undefined,'op-quick-grid');
  const acoes=[
   ['verificacoes','Verifica\u00e7\u00f5es','Analisar solicita\u00e7\u00f5es e atestados.','check','decidir-atestado'],
   ['agenda-global','Agendas',master?'Consultar e gerenciar agendamentos.':'Consultar agendas e disponibilidade.','calendar','consultar'],
   ...(master?[['acessos','Gest\u00e3o de acessos','Administrar usu\u00e1rios e acessos.','key','gestao-acessos']]:[]),
   ['relatorios','Relat\u00f3rios','Consultar indicadores operacionais.','chart','relatorios']
  ];
  const icone=id=>iconeSvg(id,'0 0 24 24'),abrirSecao=id=>{ui.navegar(id);render(id);};
  for(const [id,titulo,descricao,simbolo]of acoes.filter(a=>op.permissoes.includes(a[4]))){
   const b=botao('',()=>abrirSecao(id),'op-quick-action'),texto=el('span',undefined,'op-quick-copy');b.dataset.opAtalho=id;texto.append(el('strong',titulo),el('span',descricao));b.append(icone(simbolo),texto,icone('arrow'));atalhos.append(b);
  }
  // 10/11/2026 (pente-fino): as solicitações de cancelamento e substituição que a Recepção envia à Gerência não tinham onde ser
  // decididas: o Início da Gerência e do Master era remontado sem o cartão. Agora ele entra aqui, com o total pendente no topo.
  let pendentesDaRecepcao=0,solicitacoes=null;
  if(servico.substituicoes){
   try{pendentesDaRecepcao=listaSubstituicoes.filter(x=>(x.status?.valor??x.status)===1).length;}catch{}
   solicitacoes=cartaoSubstituicoes(root,servico,{executar:ui.executar,aoConcluir:()=>atualizar('Solicita\u00e7\u00e3o aprovada.')});
  }
  // 15/12/2026 (pedido do João: o clique leva direto ao lugar): os atestados abrem as Verificações em "Na Gerência"; as
  // pendências, o cartão das exceções da agenda; a ocupação, o relatório de aulas de hoje.
  destino.replaceChildren(indicadores([['Atestados \u00e0 Ger\u00eancia',s.filter(s=>s.status==='gerencia').length,()=>idasAdm().abrirVerificacoes({status:'gerencia'})],['Alunos',estado.alunos.length,()=>abrirSecao('alunos')],['Pend\u00eancias administrativas',estado.excecoesAgenda.filter(x=>x.status==='pendente').length,()=>{abrirSecao('agenda-global');rolarAte('agenda-global','[data-adm-excecoes]');}],...(solicitacoes?[['Solicita\u00e7\u00f5es da Recep\u00e7\u00e3o',pendentesDaRecepcao,()=>solicitacoes.scrollIntoView({behavior:'smooth',block:'start'})]]:[]),...(Array.isArray(alertasChecklist)?[['Alertas de checklist',alertasChecklist.length,()=>{abrirSecao('recursos');rolarAte('recursos','[data-op-alertas-checklist]');}]]:[]),...(ocupacao?[['Ocupa\u00e7\u00e3o hoje',ocupacao.totais.ocupacao===null?'Sem hor\u00e1rios dispon\u00edveis hoje':String(ocupacao.totais.ocupacao).replace('.',',')+'%',()=>idasAdm().abrirRelatorio({tipo:'aulas',inicio:hojeBrasil(),fim:hojeBrasil()})]]:[])]),card('Fun\u00e7\u00f5es r\u00e1pidas',atalhos),...(solicitacoes?[solicitacoes]:[]));
 }
 // 18/11/2026 (tarefa 15): a Gerência (ambiente integrado) abre o painel de BI da própria unidade. A faixa "Precisa de
 // você" reaproveita os contadores que já existiam no Início (atestados, solicitações da Recepção e pendências), a
 // ocupação de hoje vai para o medidor do painel e o cartão de solicitações continua embaixo. As funções rápidas saem
 // (repetiam o menu). O Master e o ambiente local seguem com o Início de antes.
 let biIndisponivel=false;
 async function homeGerencia(){
  const destino=pain('visao-geral'),s=estado.aulas.filter(a=>a.solicitacaoMedica).map(a=>a.solicitacaoMedica);
  // 06/12/2026 (8.4): alvo = o cartão da seção para descer até ele (os alertas de checklist).
  const abrir=(id,alvo)=>{if(id==='antecipacao'&&!pain('antecipacao'))id='agenda-global';const link=q('[data-op-nav="'+id+'"]');if(link)link.click();else{ui.navegar(id);render(id);}if(alvo)rolarAte(id,alvo);};
  let pendentesDaRecepcao=0,solicitacoes=null;
  if(servico.substituicoes){
   try{pendentesDaRecepcao=(await servico.substituicoes()).filter(x=>(x.status?.valor??x.status)===1).length;}catch{}
   solicitacoes=cartaoSubstituicoes(root,servico,{executar:ui.executar,aoConcluir:()=>atualizar('Solicitação aprovada.')});
  }
  const atestados=s.filter(x=>x.status==='gerencia').length,pendencias=estado.excecoesAgenda.filter(x=>x.status==='pendente').length;
  // 15/12/2026 (pedido do João): as pendências descem até o cartão das exceções; o painel de BI recebe as idas filtradas.
  const acoes=[['Atestados para decidir',atestados,'na Gerência',()=>idasAdm().abrirVerificacoes()],
   ...(solicitacoes?[['Solicitações da Recepção',pendentesDaRecepcao,'cancelamento ou substituição',()=>solicitacoes.scrollIntoView({behavior:'smooth',block:'start'})]]:[]),
   ['Pendências administrativas',pendencias,'exceções da agenda',()=>abrir('agenda-global','[data-adm-excecoes]')]];
  const extras=solicitacoes?[solicitacoes]:[],atual=destino.querySelector('[data-bi-gerencia]');
  if(atual?.atualizar)return atual.atualizar({acoes,extras});
  await (await import('./painelGerencia.js')).montarPainelGerencia(destino,{servico,acoes,abrir,idas:idasAdm(),extras,semRota:()=>{biIndisponivel=true;home();}});
 }
 // 06/12/2026 (indicadores): a tela do item "Indicadores" (Gerência: nivel-2-gerencia/js/indicadoresGerencia.js; Master:
 // nivel-3-master/js/indicadoresMaster.js), baixada no 1º clique. Monta uma vez; ao voltar ao item, só relê (com o período
 // escolhido). ctx: as idas para as telas que já existem ("Ver todos" e o clique em cada item).
 async function indicadoresPagina(){
  const host=pain('indicadores');if(!host)return;
  if(host.indicadores?.recarregar&&host.firstElementChild){await host.indicadores.recarregar();return;}
  // 15/12/2026 (pedido do João: o clique leva direto ao lugar): as idas já filtradas (idasAdministracao.js).
  // 15/12/2026 (exportar os dados): notificar = o aviso de erro do botão de baixar de cada indicador.
  const ctx={servico,raiz:root,op,master,ui,abrir:abrirNaSecao,notificar,...idasAdm()};
  if(master)await (await import('../../nivel-3-master/js/indicadoresMaster.js')).montarIndicadoresMaster(host,ctx);
  else await (await import('../../nivel-2-gerencia/js/indicadoresGerencia.js')).montarIndicadoresGerencia(host,ctx);
 }
 // 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): abre a seção
 // (pelo link do menu) e desce até o bloco (alvo). As idas filtradas (agenda, relatórios, veículos, instrutores, ficha,
 // atestado...) ficam em idasAdministracao.js, usadas pelos indicadores e pelo painel de BI do Início.
 function abrirNaSecao(id,alvo){if(id==='antecipacao'&&!pain('antecipacao'))id='agenda-global';const link=q('[data-op-nav="'+id+'"]');if(link)link.click();else{ui.navegar(id);render(id);}if(alvo)rolarAte(id,alvo);}
 let destinoProvas=null,idasCriadas=null;
 const comMarca=(marca,no)=>{no.dataset[marca]='';return no;};
 const idasAdm=()=>idasCriadas??=criarIdasAdministracao({root,servico,ui,master,abrir:abrirNaSecao,painel:pain,memoria:memoriaConsultas,estado:()=>estado,unidades:opcoesUnidades,
  verificacoes:({aba})=>{abaVerificacoes=aba;},abrirAtestado:a=>abrirAtestado(a),chat:()=>chatAberto,comChat:!!(fonteChat&&pain('mensagens')),provas:d=>{destinoProvas=d;}});
 // 13/11/2026: o Master edita o próprio perfil (foto, nome, e-mail, telefone e CPF); os outros só consultam.
 let versaoPerfil=0;
 function perfil(){if(master&&servico.meuPerfil){const v=++versaoPerfil,host=el('div',undefined,'adm-perfil');pain('perfil').replaceChildren(host);montarPerfilEditavel(host,{raiz:root,servico,op,nomePerfil:NOMES_PERFIL[op.perfil],unidades,notas,cartaoSenha,vigente:()=>v===versaoPerfil});return;}
  const nomePerfil=NOMES_PERFIL[op.perfil],iniciais=String(op.nome||'').trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase(),host=el('div',undefined,'adm-perfil'),capa=el('header',undefined,'adm-perfil-capa'),identidade=el('div',undefined,'adm-perfil-identidade'),avatar=el('span',iniciais,'adm-perfil-avatar'),dados=el('dl',undefined,'adm-perfil-dados'),etiquetas=el('ul',undefined,'adm-perfil-unidades'),colunas=el('div',undefined,'adm-perfil-colunas');
  avatar.setAttribute('aria-hidden','true');identidade.append(el('h2',op.nome),el('p',op.email||'Conta da equipe'));capa.append(avatar,identidade,el('span',nomePerfil+(frota?'':' · ADM '+op.nivel),'adm-perfil-selo'));
  // 24/11/2026 (pente-fino): o Administrador de Frotas não tem nível ADM; o acesso dele é a frota.
  for(const [titulo,valor] of [['Perfil',nomePerfil],['Nível de acesso',frota?'Somente a frota de veículos':'ADM '+op.nivel],['Unidade vinculada',unidades.find(u=>u.id===op.unidade)?.nome||op.unidade||'Não informada']]){const item=el('div');item.append(el('dt',titulo),el('dd',valor));dados.append(item);}
  for(const u of unidades)etiquetas.append(el('li',u.nome.replace(/^Unidade\s+/,'')));
  colunas.append(card('Dados do acesso',dados,notas('A unidade vinculada à conta não pode ser alterada neste painel.')),card('Unidades que você acessa',notas(master?'Acesso a todas as unidades da autoescola.':frota?'Acesso aos veículos de todas as unidades da autoescola.':unidades.length===1?'Este acesso consulta 1 unidade.':'Este acesso consulta '+unidades.length+' unidades.'),etiquetas),cartaoSenha({classeCartao:'op-card'}));host.append(capa,colunas);pain('perfil').replaceChildren(host);}
 // Pendentes: ainda com a Recepção ou a Gerência. Histórico: aprovadas e reprovadas, com a data da decisão.
 let abaVerificacoes='pendentes';
 async function verificacoes(){const host=pain('verificacoes'),lista=el('div'),historico=abaVerificacoes==='historico',comSolicitacao=estado.aulas.filter(a=>a.solicitacaoMedica),totalHistorico=comSolicitacao.filter(a=>decidida(a.solicitacaoMedica)).length,abas=el('div',undefined,'op-resource-tabs');abas.setAttribute('role','group');abas.setAttribute('aria-label','Visualização das verificações');
  for(const [id,nome,total] of [['pendentes','Pendentes',comSolicitacao.length-totalHistorico],['historico','Histórico',totalHistorico]]){const b=botao(nome+' ('+total+')',()=>{if(abaVerificacoes===id)return;abaVerificacoes=id;delete memoriaConsultas[root.dataset.opSecao]?.status;verificacoes();});b.dataset.admVerificacoesAba=id;b.setAttribute('aria-pressed',String(abaVerificacoes===id));abas.append(b);}
  const situacoes=historico?[['aprovado','Aprovados'],['rejeitado','Reprovados']]:Object.entries(STATUS_MEDICO).filter(([id])=>!['aprovado','rejeitado'].includes(id));
  // Recepção e Gerência buscam só por nome ou CPF; o Master mantém os filtros para consultar todas as unidades.
  const campos=[['busca',master?'Aluno ou CPF':'Nome do aluno ou CPF','search',''],...(master?[['unidade','Unidade-base','select','',[['','Todas'],...opcoesUnidades]],['categoria','Categoria','select','',[['','Todas'],['A','Moto'],['B','Carro'],['D','Ônibus']]],['status',historico?'Resultado':'Situação','select','',[['','Todas'],...situacoes]],...(historico?[['credito','Crédito','select','',[['','Todos'],['devolvido','Devolvido'],['retido','Não devolvido']]]]:[]),['inicio','Solicitado desde','date',''],['fim','Solicitado até','date','']]:[])];
  const consulta=filtrar(campos,async f=>{if(f.inicio&&f.fim&&f.inicio>f.fim)throw new Error('Período inválido.');const aulas=comSolicitacao.filter(a=>decidida(a.solicitacaoMedica)===historico).filter(a=>{const s=a.solicitacaoMedica,aluno=estado.alunos.find(x=>x.id===a.alunoId),t=f.busca.replace(/\D/g,'');return (!f.busca||aluno?.nome.toLocaleLowerCase('pt-BR').includes(f.busca.toLocaleLowerCase('pt-BR'))||t&&aluno?.cpf.includes(t))&&(!f.unidade||a.unidadeBaseAdministrativa===f.unidade)&&(!f.categoria||a.categoria===f.categoria)&&(!f.status||s.status===f.status)&&(!f.credito||a.cancelamento?.credito===f.credito)&&(!f.inicio||s.criadaEm.slice(0,10)>=f.inicio)&&(!f.fim||s.criadaEm.slice(0,10)<=f.fim);});if(historico)aulas.sort((a,b)=>String(dataDecisao(b.solicitacaoMedica)||b.solicitacaoMedica.criadaEm).localeCompare(String(dataDecisao(a.solicitacaoMedica)||a.solicitacaoMedica.criadaEm)));if(!aulas.length){lista.replaceChildren(notas(historico?'Nenhuma decisão encontrada.':'Nenhuma verificação pendente encontrada.'));return;}paginar(lista,['Aluno','Unidade-base','Categoria','Solicitado em',...(historico?['Decidido em','Resultado','Crédito']:['Situação']),''],aulas.map(a=>{const s=a.solicitacaoMedica,aluno=estado.alunos.find(x=>x.id===a.alunoId);return [aluno?.nome||'Aluno com vínculo inconsistente',a.unidadeBaseAdministrativa&&(nomeUnidadeInstitucional(a.unidadeBaseAdministrativa)||a.unidadeBaseAdministrativa)||'Vínculo inconsistente - verificar cadastro',a.categoria,new Date(s.criadaEm).toLocaleString('pt-BR'),...(historico?[dataDecisao(s)?new Date(dataDecisao(s)).toLocaleString('pt-BR'):'Não informado',s.status==='aprovado'?'Aprovado':'Reprovado',creditoDoAtestado(s).texto]:[STATUS_MEDICO[s.status]||s.status]),(()=>{const b=botao(historico?'Ver detalhes':'Analisar',()=>abrirAtestado(a));b.dataset.adminSolicitacao=s.id;return b;})()];}));});if(!master){consulta.f.classList.add('adm-filtros-busca');consulta.f.querySelector('button[type=submit]').hidden=true;consulta.controles.busca.addEventListener('input',()=>consulta.consultar());}host.replaceChildren(card('Verificações e atestados',abas,consulta.f,lista));await consulta.consultar();
 }
 async function abrirAtestado(a){let registro;try{registro=await servico.solicitacaoMedica(a.solicitacaoMedica.id);a={...registro.aula,unidadeBaseAdministrativa:registro.unidadeBase,vinculoAdministrativoInconsistente:registro.inconsistencia};}catch(e){notificar(e.message);return;}const s=a.solicitacaoMedica,aluno=registro.aluno,d=modal(root,'Solicitação médica','adminAtestado'),doc=el('div');d.classList.add('adm-dialog');d.append(gradeTabela(['Campo','Informação'],[['Aluno',aluno?.nome],['CPF',formatarCpf(aluno?.cpf)],['Aula',formatarData(a.data)+' · '+a.inicio+'–'+a.fim+' · '+a.categoria],['Unidade-base',a.unidadeBaseAdministrativa&&(nomeUnidadeInstitucional(a.unidadeBaseAdministrativa)||a.unidadeBaseAdministrativa)||'Vínculo inconsistente - tratar pelo Master'],['Justificativa',s.observacoes||'Não informada'],...(s.parecer?.texto?[['Recepção',s.parecer.texto]]:[]),['Situação',STATUS_MEDICO[s.status]],['Crédito',creditoDoAtestado(s).texto]]),doc);let url;
  doc.append(botao('Visualizar documento',async()=>{try{const arquivo=await servico.documentoMedico(s.id);if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(arquivo);const n=arquivo.type==='application/pdf'?el('iframe'):el('img');n.src=url;n.title='Atestado';n.style.cssText='width:100%;max-height:360px;min-height:220px;object-fit:contain';doc.replaceChildren(n);}catch(e){doc.append(notas(e.message));}}));
  d.append(montarHistoricoMedico(s,{aluno,responsaveis:estado.responsaveis}));
  // Gerência: com a Recepção (registro antigo), só aguarda; aprova ou reprova o que está na Gerência.
  const acoes=acoesDoAtestado(s,{master,inconsistente:!!a.vinculoAdministrativoInconsistente});
  if(acoes.aguardandoRecepcao){const aviso=notas('Aguardando conferência da Recepção.');aviso.dataset.admAguardandoRecepcao='';aviso.setAttribute('role','status');d.append(aviso);}
  // 06/12/2026 (Adriano 6.5): sem o "Conferir e encaminhar": o atestado já nasce na Gerência.
  // 17/11/2026 (pedido do usuário): no atestado de mais dias, a Gerência escolhe as outras aulas do afastamento.
  const afastamento=acoes.decidir&&s.status==='gerencia'&&servico.aulasDoAfastamento?secaoAfastamento(servico,s.id,a):null;if(afastamento)d.append(afastamento.elemento);
  if(acoes.decidir)for(const [resultado,titulo] of [['aprovado','Aprovar atestado'],['rejeitado','Reprovar atestado']])d.append(botao(titulo,()=>formularioAdministrativo(root,titulo,[['justificativa','Justificativa administrativa','textarea','']],v=>executar(()=>servico.decidirAtestado(s.id,{...v,resultado,operacaoId:crypto.randomUUID(),...(resultado==='aprovado'&&afastamento?{aulasDoPeriodo:afastamento.selecionadas()}:{})}),'Decisão registrada; os demais perfis consultam a mesma atualização.').then(()=>d.close()),{descricao:s.status==='gerencia'?(resultado==='aprovado'?(afastamento&&afastamento.total()>1?afastamento.total()+' aulas serão devolvidas ao aluno: a do atestado e '+(afastamento.total()-1)+' do afastamento (essas são canceladas agora).':'A aula permanecerá cancelada. A aprovação devolverá o crédito uma única vez.'):'A aula permanecerá cancelada e o crédito continuará retido.'):'Esta correção preservará a decisão anterior na auditoria.'})));
  d.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url);d.remove();},{once:true});d.showModal();
 }
 const TIPOS_CNH_FILTRO=[['1','CNH Brasil'],['2','CNH Social'],['3','Cortesia'],['4','Permuta']],SITUACOES_VEICULO=[['1','Ativo'],['2','Reserva'],['3','Manutenção preventiva'],['4','Manutenção reativa']];
 // 12/11/2026 (pedido do Adriano, 4.1 e 7.2): a situação operacional atual do veículo e o tipo de CNH do aluno entram nos filtros.
 // 07/12/2026 (Adriano 7.2): o filtro do contrato passa a "Modalidade de ingresso" (Todas).
 const situacaoDoVeiculo=id=>estado.recursos.find(r=>r.id===id)?.statusVeiculo||'Ativo',codigoSituacaoVeiculo=id=>SITUACOES_VEICULO.find(([,n])=>n===situacaoDoVeiculo(id))?.[0]||'',tipoCnhDoAluno=id=>String(estado.alunos.find(a=>a.id===id)?.contrato?.tipoCnh||'');
 const camposAgenda=()=>[['unidade','Unidade','select','',[['','Todas'],...opcoesUnidades]],['categoria','Categoria','select','',[['','Todas'],['A','Moto'],['B','Carro'],['D','Ônibus']]],['alunoId','Aluno','select','',[['','Todos'],...estado.alunos.map(a=>[a.id,a.nome])]],['tipoCnh','Modalidade de ingresso','select','',[['','Todas'],...TIPOS_CNH_FILTRO]],['instrutorId','Instrutor','select','',[['','Todos'],...estado.recursos.filter(r=>r.tipo==='Instrutores').map(r=>[r.id,r.nome])]],['veiculoId','Veículo','select','',[['','Todos'],...estado.recursos.filter(r=>r.tipo==='Veículos').map(r=>[r.id,r.nome])]],['statusVeiculo','Situação do veículo','select','',[['','Todas'],...SITUACOES_VEICULO]],['inicio','Data inicial','date',hojeBrasil()],['fim','Data final','date',somarDias(hojeBrasil(),7)],['horaInicio','Horário inicial','time',''],['horaFim','Horário final','time',''],['status','Situação','select','',[['','Todas'],...Object.entries(nomesStatus)]]];
 // Fase 9 (2.1): na consulta de agendas, a unidade restringe os instrutores e os veículos aos daquela unidade (moto e ônibus, compartilhados, ficam sempre).
 function filtrosDependentes(form){const fu=form.querySelector('[name=unidade]'),fi=form.querySelector('[name=instrutorId]'),fv=form.querySelector('[name=veiculoId]');if(!fu||!fi||!fv)return;
  const compartilhado=r=>['A','D'].includes(r.categoria)||(r.categorias||[]).some(c=>c==='A'||c==='D');
  const opcoes=(sel,tipo)=>{const atual=sel.value,u=fu.value,rs=estado.recursos.filter(r=>r.tipo===tipo&&(tipo!=='Veículos'||!fs?.value||codigoSituacaoVeiculo(r.id)===fs.value)&&(!u||r.unidade===u||(r.unidades||[]).includes(u)||compartilhado(r)));sel.replaceChildren(new Option('Todos',''),...rs.map(r=>new Option(r.nome,r.id)));sel.value=rs.some(r=>r.id===atual)?atual:'';};
  const fs=form.querySelector('[name=statusVeiculo]');const aplicar=()=>{opcoes(fi,'Instrutores');opcoes(fv,'Veículos');};fu.addEventListener('change',aplicar);fs?.addEventListener('change',aplicar);aplicar();}
 async function consultaAgenda(){const host=pain('agenda-global'),lista=el('div'),consulta=filtrar(comFiltroTipoAula(camposAgenda(),TIPOS_NO_FILTRO),async f=>{const r=await servico.relatorio({...f,tipo:'aulas'});const aulas=estado.aulas.filter(a=>a.data>=f.inicio&&a.data<=f.fim&&(!f.unidade||a.unidade===f.unidade)&&(!f.categoria||a.categoria===f.categoria)&&(!f.alunoId||a.alunoId===f.alunoId)&&(!f.instrutorId||a.instrutorId===f.instrutorId)&&(!f.veiculoId||a.veiculoId===f.veiculoId)&&(!f.statusVeiculo||codigoSituacaoVeiculo(a.veiculoId)===f.statusVeiculo)&&(!f.tipoCnh||tipoCnhDoAluno(a.alunoId)===f.tipoCnh)&&(!f.tipoAula||String(tipoDaAula(a)?.id??'')===f.tipoAula)&&(!f.status||String(a.status)===f.status)&&(!f.horaInicio||a.inicio>=f.horaInicio)&&(!f.horaFim||a.inicio<=f.horaFim)).sort((a,b)=>(a.data+a.inicio).localeCompare(b.data+b.inicio));const nome=(col,id)=>estado[col].find(x=>x.id===id)?.nome||id,veiculoComPlaca=id=>{const v=estado.recursos.find(x=>x.id===id);return v?[v.nome||v.modelo,v.placa].filter(Boolean).join(' · '):id;};paginar(lista,['Data / hora','Aluno','Unidade','Categoria','Tipo da aula','Instrutor','Veículo','Situação','Ações'],aulas.map(a=>[formatarData(a.data)+' · '+a.inicio+'–'+a.fim,nome('alunos',a.alunoId),nomeUnidadeInstitucional(a.unidade)||a.unidade,a.categoria,tipoDaAula(a)?.nome||'—',nome('recursos',a.instrutorId),veiculoComPlaca(a.veiculoId)+(situacaoDoVeiculo(a.veiculoId)!=='Ativo'?' · '+situacaoDoVeiculo(a.veiculoId):''),nomesStatus[a.status],grupo(botao('Ver aula',()=>ui.abrirAula(a.id)),...(master?[botao('Operação excepcional',()=>excecao(a))]:[]))]));lista.prepend(indicadores([['Agendadas',r.totais.agendadas],['Realizadas',r.totais.realizadas],['Faltas',r.totais.faltas]]));});filtrosDependentes(consulta.f);host.replaceChildren(card('Consulta de agendas',grupo(botao('Agendar pela grade',()=>ui.navegar('agenda')),...(master?[botao('Inclusão excepcional',()=>excecao())]:[])),consulta.f,lista));await consulta.consultar();if(master&&servico.diasBloqueados)host.append(await cartaoDiasBloqueados());if(estado.excecoesAgenda.length)host.append(comMarca('admExcecoes',card('Pendências e exceções',gradeTabela(['Data','Aluno','Situação','Bloqueio',''],estado.excecoesAgenda.map(x=>[x.em,estado.alunos.find(a=>a.id===x.alunoId)?.nome,x.status,x.bloqueio||'Sem conflito',master&&!x.vinculoAdministrativoInconsistente?botao('Tratar',()=>excecao(x.dados)):x.vinculoAdministrativoInconsistente?'Vínculo cadastral inconsistente':'Somente consulta'])))));}
 // Dia enforcado: some da agenda de todas as unidades. As aulas marcadas ficam para a Gerência cancelar.
 async function cartaoDiasBloqueados(){const dias=await servico.diasBloqueados();return card('Dias bloqueados',el('p','Bloqueia o dia em todas as agendas. Os horários livres somem; as aulas já marcadas continuam e a Gerência cuida do cancelamento.','op-help'),grupo(botao('Bloquear dia',bloquearDiaNaAgenda)),dias.length?gradeTabela(['Dia','Motivo','Aulas mantidas',''],dias.map(d=>[formatarData(d.data),d.justificativa,String(d.aulasNoDia),botao('Liberar dia',()=>liberarDiaDaAgenda(d))])):el('p','Nenhum dia bloqueado.','op-help'));}
 function bloquearDiaNaAgenda(){formularioAdministrativo(root,'Bloquear dia na agenda',[['data','Dia','date',hojeBrasil()],['justificativa','Motivo','textarea','']],async d=>{const r=await servico.bloquearDia(d);await render('agenda-global');notificar('Dia '+formatarData(r.data)+' bloqueado. '+(r.aulasNoDia?r.aulasNoDia+' aula(s) mantida(s) para a Gerência cancelar.':'Nenhuma aula marcada no dia.'));},{descricao:'O dia sai da agenda de todas as unidades.'});}
 function liberarDiaDaAgenda(d){formularioAdministrativo(root,'Liberar dia',[['justificativa','Motivo','textarea','']],async v=>{await servico.liberarDia(d.data,v.justificativa);await render('agenda-global');notificar('Dia '+formatarData(d.data)+' liberado.');},{descricao:formatarData(d.data)+' volta a aceitar agendamentos em todas as unidades.'});}
 function excecao(a){formularioAdministrativo(root,'Operação excepcional',[['acao','Operação','select',a?.acao||(a?.id?'cancelar':'incluir'),[['incluir','Inclusão de aula'],['ajustar','Ajustar reserva selecionada'],['cancelar','Cancelamento administrativo'],['desmarcar','Desmarcar aula']]],['alunoId','Aluno','select',a?.alunoId||estado.alunos[0]?.id,estado.alunos.map(s=>[s.id,s.nome])],['categoria','Categoria','select',a?.categoria||'B',['A','B','D']],['data','Data','date',a?.data||hojeBrasil()],['inicio','Horário','time',a?.inicio||'09:00'],['instrutorId','Instrutor','select',a?.instrutorId||'',estado.recursos.filter(r=>r.tipo==='Instrutores').map(r=>[r.id,r.nome])],['veiculoId','Veículo','select',a?.veiculoId||'',estado.recursos.filter(r=>r.tipo==='Veículos').map(r=>[r.id,r.nome])],['motivo','Motivo administrativo','select',MOTIVOS_ADMIN[0],MOTIVOS_ADMIN],['credito','Crédito no cancelamento','select','devolvido',[['devolvido','Devolver crédito'],['retido','Manter consumo']]],['justificativa','Justificativa','textarea','']],async v=>{if(['cancelar','desmarcar'].includes(v.acao)){if(!a?.id)throw new Error('Selecione uma aula na consulta para cancelar.');return executar(()=>servico.cancelarExcepcional(a.id,v),'Cancelamento e aviso interno registrados.');}if(v.acao==='ajustar'&&!a?.id&&!a?.aulaId)throw new Error('Selecione uma reserva para ajustar.');return executar(()=>servico.excecao({...v,aulaId:v.acao==='ajustar'?(a?.aulaId||a?.id):undefined,pendenciaId:a?.operacaoId,operacaoId:crypto.randomUUID()}),'Exceção analisada. Consulte a situação: operações fisicamente inviáveis ficam pendentes, sem reserva duplicada.');},{descricao:'Conflitos físicos não são liberados. Aulas concluídas permanecem protegidas. Revise o aluno, os recursos e as consequências.'});}
 async function acessos(){if(!master)throw new Error('Gest\u00e3o de acessos exclusiva do Master.');const host=pain('acessos'),lista=el('div'),contas=await consultarAcessos(),consulta=filtrar([['busca','Nome, CPF ou e-mail','search',''],['perfil','Perfil','select','',[['','Todos'],...Object.entries(NOMES_PERFIL)]],['unidade','Unidade','select','',[['','Todas'],...opcoesUnidades]]],f=>paginar(lista,['Nome','Login','Perfil','Unidade','Situação','Primeiro acesso',''],contas.filter(c=>(!f.busca||c.nome?.toLowerCase().includes(f.busca.toLowerCase())||c.email?.toLowerCase().includes(f.busca.toLowerCase())||f.busca.replace(/\D/g,'')&&c.login?.includes(f.busca.replace(/\D/g,'')))&&(!f.perfil||c.perfil===f.perfil)&&(!f.unidade||c.unidade===f.unidade||c.unidades?.includes(f.unidade))).map(c=>[c.nome,[c.email,c.cpf&&formatarCpf(c.cpf)].filter(Boolean).join(' · ')||formatarCpf(c.login),NOMES_PERFIL[c.perfil],c.perfil==='master'?'Todas as unidades':c.unidades?.length>1?(c.unidades.length>=UNIDADES_INSTITUCIONAIS.length?'Todas ('+c.unidades.length+' unidades)':c.unidades.map(x=>nomeUnidadeInstitucional(x).replace(/^Unidade /,'')).join(', ')):nomeUnidadeInstitucional(c.unidade)||'Não informada',c.ativa?'Ativo':'Desativado',c.trocaObrigatoria?'Troca de senha pendente':'Concluído',menuAcoes([['Editar',()=>editarConta(c)],...(c.perfil==='aluno'?[]:[['Redefinir acesso',()=>editarConta(c,'redefinir')]]),['Excluir perfil',()=>confirmarExclusao(root,servico,'conta',c,acessos),{perigo:true,desabilitado:c.id===op.id,dica:c.id===op.id?'Você não pode excluir o próprio perfil.':''}]],c.nome)])));
  // A lista filtra sozinha; "Criar acesso" fica no topo do cartão, como ação principal da tela.
  consulta.f.classList.add('adm-filtros-acessos');consulta.f.querySelector('button[type=submit]').hidden=true;for(const c of Object.values(consulta.controles))c.addEventListener(c.tagName==='SELECT'?'change':'input',()=>consulta.consultar());
  const cartao=card(master?'Gestão de usuários':'Gestão de acessos',consulta.f,lista),titulo=cartao.querySelector('h2'),topo=el('div',undefined,'adm-card-topo');titulo.replaceWith(topo);topo.append(titulo,botao('Criar acesso',()=>escolherTipoDeAcesso(),'op-button op-button-primary'));host.replaceChildren(cartao);await consulta.consultar();
  // Relógio flutuante: o histórico só é lido ao abrir, sempre atualizado, e fica fora da página.
  const relogio=botao('',async()=>{relogio.disabled=true;try{const [eventos,identidades]=await Promise.all([servico.historicoAcessos(),servico.identidadesHistorico()]),d=modal(root,'Histórico de acessos','adminHistorico');d.classList.add('adm-dialog','adm-historico-dialog');d.append(montarHistoricoAcessos(root,eventos,identidades));d.addEventListener('close',()=>{d.remove();relogio.focus();},{once:true});d.showModal();}catch(e){notificar(e.message);}finally{relogio.disabled=false;}},'adm-historico-relogio');
  relogio.dataset.admHistoricoAbrir='';relogio.title='Histórico de acessos';relogio.setAttribute('aria-label','Abrir histórico de acessos');relogio.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>';host.append(relogio);
 }
 // Duas opções não pedem um select: cada cartão diz o que o perfil faz e já abre o cadastro.
 function escolherTipoDeAcesso({titulo='Criar acesso',ajuda='Escolha o perfil da pessoa. Depois você preenche os dados de acesso.',atual=null,aoEscolher=id=>editarConta(null,'criar',id)}={}){const d=modal(root,titulo,'adminTipoAcesso'),lista=el('div',undefined,'adm-tipo-lista');d.classList.add('adm-tipo-acesso');
  for(const [id,nome,nivel,texto] of [['operador','Recepção','ADM 1','Atende os alunos da unidade, agenda aulas e acompanha os atestados.'],['gerencia','Gerência','ADM 2','Acompanha a unidade, decide os atestados e consulta os relatórios.'],['frota','Administrador de Frotas','Frotas','Cuida só dos veículos da autoescola: estado de cada um, manutenções, checklists e avarias.']]){const b=botao('',()=>{d.close();aoEscolher(id);},'adm-tipo-opcao'),textos=el('span',undefined,'adm-tipo-texto');b.dataset.admTipoAcesso=id;if(id===atual)b.setAttribute('aria-current','true');textos.append(el('strong',nome+(id===atual?' (perfil atual)':'')),el('span',texto));b.append(el('span',nivel,'adm-tipo-nivel'),textos);lista.append(b);}
  d.append(el('p',ajuda,'op-help'),lista);d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
 function editarConta(c,acao='salvar',perfil=c?.perfil){if(c?.perfil==='aluno'&&acao==='redefinir')throw new Error('Use a aba Redefinir senha da ficha do aluno.');if(!master)throw new Error('Acesso exclusivo do Master.');const integrado=!!servico.senhaPeloServidor;
  const salvarAcesso=async d=>{let r;const ok=await executar(async()=>{r=await gerirAcesso({...d,id:c?.id,perfil,acao});},!c?'Acesso criado.':acao==='redefinir'?'Acesso redefinido. As sessões abertas foram encerradas.':d.ativa===false&&c.ativa?'Acesso desativado. As sessões abertas foram encerradas.':'Acesso atualizado.');mostrarSenhaProvisoria(root,{nome:d.nome||c?.nome,cpf:d.cpf||c?.cpf,senha:r?.senhaProvisoria,aluno:(perfil||c?.perfil)==='aluno',login:['aluno','instrutor'].includes(perfil||c?.perfil)||!(d.email??c?.email)?'o CPF':'o e-mail'+(d.cpf||c?.cpf?' (ou o CPF)':'')});return ok;};
  // Redefinir só precisa do motivo: o servidor gera a senha provisória.
  if(integrado&&acao==='redefinir'){formularioAdministrativo(root,'Redefinir acesso',[['justificativa','Justificativa','textarea','']],salvarAcesso,{descricao:'Uma nova senha provisória será gerada para '+c.nome+'. As sessões abertas serão encerradas.'});return;}
  if(integrado&&perfil==='aluno'){formularioAdministrativo(root,'Acesso do aluno',[['ativa','Conta ativa','checkbox',c?.ativa??true],['justificativa','Justificativa','textarea','']],salvarAcesso,{descricao:c.nome+' · dados pessoais são alterados na ficha do aluno.'});return;}
  if(integrado&&perfil==='instrutor'){formularioAdministrativo(root,'Acesso do instrutor',[['nome','Nome','text',c?.nome||''],['ativa','Conta ativa','checkbox',c?.ativa??true],['justificativa','Justificativa','textarea','']],salvarAcesso);return;}
  const campos=integrado?[['nome','Nome','text',c?.nome||''],['email','E-mail de acesso','email',c?.email||''],['cpf','CPF de acesso','text',c?.cpf?formatarCpf(c.cpf):''],['telefone','Telefone com DDD (opcional)','tel',c?.telefone||''],['unidade','Unidade vinculada','select',c?.unidade||op.unidade,opcoesUnidades]]:[['nome','Nome','text',c?.nome||''],['cpf','CPF (11 dígitos)','text',c?.login||''],['unidade','Unidade vinculada','select',c?.unidade||op.unidade,opcoesUnidades]];if((!c||acao==='redefinir')&&!integrado)campos.push(['senha',['operador','gerencia'].includes(perfil)?'Senha provis\u00f3ria individual (12 a 128 caracteres)':'Senha provis\u00f3ria individual','password','']);if(!integrado&&perfil==='aluno')campos.push(['alunoId','Cadastro do aluno','select',c?.alunoId||'',estado.alunos.map(a=>[a.id,a.nome+' · '+formatarCpf(a.cpf)])]);if(!integrado&&perfil==='instrutor')campos.push(['recursoId','Cadastro do instrutor','select',c?.recursoId||'',estado.recursos.filter(r=>r.tipo==='Instrutores').map(r=>[r.id,r.nome+' · '+r.unidade])]);campos.push(['ativa','Conta ativa','checkbox',c?.ativa??true],['justificativa','Justificativa','textarea','']);formularioAdministrativo(root,c?'Editar acesso':'Criar acesso',campos,salvarAcesso,integrado?{descricao:(c?'':'A pessoa entra com o e-mail ou com o CPF. ')+'Informe o CPF ou o e-mail. Sem e-mail, só o Master redefine o acesso.'+(c?'':' O servidor gera uma senha provisória, mostrada uma única vez ao confirmar.')}:undefined);if(integrado){const cpf=q('[data-admin-formulario][open] [name=cpf]');cpf.required=false;ativarMascaraCpf(cpf);const email=q('[data-admin-formulario][open] [name=email]');if(email)email.required=false;const tel=q('[data-admin-formulario][open] [name=telefone]');if(tel)tel.required=false;
   // 13/11/2026: a conta com mais de uma unidade mantém todas se a unidade não for trocada aqui.
   if(c?.unidades?.length>1){const dialog=q('[data-admin-formulario][open]'),aviso=el('p','Esta conta atende '+c.unidades.length+' unidades ('+c.unidades.map(nomeUnidadeInstitucional).join(', ')+'). Mantendo a unidade abaixo, todas continuam; trocando, fica só a escolhida.','op-help');(dialog.querySelector('form')||dialog.lastChild).before(aviso);}}const senha=q('[data-admin-formulario][open] [name=senha]');if(senha&&['operador','gerencia'].includes(perfil))senha.minLength=12;if(c&&master){
   const dialog=q('[data-admin-formulario][open]');if(perfil!==c.perfil){const aviso=el('p','Novo perfil: '+(perfil==='gerencia'?'Gerência (ADM 2)':perfil==='operador'?'Recepção (ADM 1)':NOMES_PERFIL[perfil]||perfil)+'. A alteração só vale depois de confirmar.','op-help');aviso.setAttribute('role','status');aviso.dataset.admPerfilNovo='';(dialog.querySelector('form')||dialog.lastChild).before(aviso);}if(c.perfil!=='master')dialog.append(botao('Alterar perfil administrativo',()=>{dialog.close();escolherTipoDeAcesso({titulo:'Alterar perfil',ajuda:'Escolha o novo perfil de '+c.nome+'. A alteração só vale depois de confirmar.',atual:c.perfil,aoEscolher:id=>editarConta(c,'salvar',id)});}));
  }}
 async function relatorios(){const host=pain('relatorios'),resultado=el('div'),tipos=[['aulas','Aulas'],['instrutores','Instrutores'],['veiculos','Veículos e ocupação'],['cancelamentos','Cancelamentos'],['motivos','Cancelamentos por motivo'],['alunos','Aulas por aluno'],['tipos','Aulas por tipo'],['atestados','Atestados'],['unidades','Comparativo entre unidades'],['dias','Distribuição por dia'],['creditos','Devoluções e decisões'],['frequencia','Frequência: presenças, faltas e A.T.'],['avaliacoes-finais','Avaliação dos alunos que finalizaram as aulas'],...(master?[['excecoes','Operações excepcionais']]:[]),...(master?[['usuarios','Gest\u00e3o de usu\u00e1rios']]:[]),...(master?[['auditoria','Auditoria']]:[]),['finalizaram','Marketing: alunos que finalizaram as aulas'],['prova-agendada','Marketing: alunos com prova agendada'],['reprovados','Marketing: alunos reprovados'],...(servico.ocupacaoPorHora?[['ocupacao-hora','Ocupação por hora']]:[]),...(servico.avaliacoesResumo?[['avaliacoes-alunos','Avaliações das aulas pelos alunos']]:[])];let atual,meta;
  // 15/12/2026 (pedido do usuário): a Ocupação por hora e as Avaliações deixam de ser quadros soltos embaixo e viram tipos
  // do "Relatório": o resultado aparece dentro do quadro principal, com os filtros próprios deles.
  const ESPECIAIS=['ocupacao-hora','avaliacoes-alunos'];
  const painelEspecial=async tipo=>{if(tipo==='avaliacoes-alunos')return cartaoAvaliacoes(servico);const c=el('div');c.dataset.admOcupacaoHora='';(await import('./ocupacaoPorHora.js')).montarOcupacaoPorHora(c,{servico,unidades:opcoesUnidades,master});return c;};
  // Uma ordem só para o seletor, o clique no título da coluna, o PDF e o Excel.
  const ordem=estadoOrdenacao(),colunaOrdem=select([['','Padrão do relatório']],''),direcaoOrdem=select([['1','Crescente (A–Z, menor primeiro)'],['-1','Decrescente (Z–A, maior primeiro)']],'1'),tabelaHost=el('div'),ordenacao=el('div',undefined,'adm-ordenacao');
  colunaOrdem.name='ordenarPor';direcaoOrdem.name='ordem';ordenacao.append(campo('Ordenar por',colunaOrdem),campo('Ordem',direcaoOrdem));
  const refletirOrdem=()=>{colunaOrdem.value=ordem.coluna==null?'':String(ordem.coluna);direcaoOrdem.value=String(ordem.direcao);direcaoOrdem.disabled=ordem.coluna==null;};
  const mostrarTabela=()=>{refletirOrdem();if(atual)tabelaHost.replaceChildren(tabelaRelatorio(atual,ordem,refletirOrdem));};
  colunaOrdem.onchange=()=>{ordem.coluna=colunaOrdem.value===''?null:Number(colunaOrdem.value);mostrarTabela();};direcaoOrdem.onchange=()=>{ordem.direcao=Number(direcaoOrdem.value);mostrarTabela();};refletirOrdem();
  const paraExportar=()=>[ordenarRelatorio(atual,ordem),{...meta,filtros:[...(meta.filtros||[]),...(ordem.coluna==null?[]:[['Ordenado por',atual.colunas[ordem.coluna]+(ordem.direcao>0?' (crescente)':' (decrescente)')]])]}];
  const consulta=filtrar([['tipo','Relatório','select','aulas',tipos],...comFiltroTipoAula(camposAgenda(),TIPOS_NO_FILTRO)],async f=>{if(ESPECIAIS.includes(f.tipo)){atual=null;exportar.disabled=true;excel.disabled=true;delete resultado.dataset.relatorioPronto;resultado.replaceChildren(await painelEspecial(f.tipo));return;}const colunaAnterior=ordem.coluna==null?null:atual?.colunas[ordem.coluna];atual=null;exportar.disabled=true;excel.disabled=true;delete resultado.dataset.relatorioPronto;resultado.replaceChildren();atual=await servico.relatorio(f);const mantida=atual.colunas.indexOf(colunaAnterior);ordem.coluna=mantida>=0?mantida:null;colunaOrdem.replaceChildren(new Option('Padrão do relatório',''),...atual.colunas.map((c,i)=>new Option(c,String(i))));meta=metadadosRelatorio(consulta.f,tipos.find(([id])=>id===f.tipo)?.[1],op.nivel===3?'Todas as unidades autorizadas':op.unidade);exportar.disabled=false;excel.disabled=false;resultado.dataset.relatorioPronto='true';resultado.replaceChildren(indicadores(Object.entries(atual.totais).map(([k,v])=>[k,v??'Sem horários disponíveis no período'])),notas(atual.criterio),tabelaHost);mostrarTabela();});const exportar=botao('Exportar PDF',async()=>{if(!atual)return;exportar.disabled=true;try{await imprimirRelatorio(...paraExportar());}catch(e){notificar(e.message);}finally{exportar.disabled=false;}});exportar.disabled=true;const excel=botao('Exportar Excel',async()=>{if(!atual)return;excel.disabled=true;try{await (await import('../js/excelRelatorios.js')).exportarExcelRelatorio(...paraExportar());}catch(e){notificar(e.message);}finally{excel.disabled=false;}});excel.disabled=true;const csv=botao('Exportar CSV',()=>{if(!atual)return;try{const [r,m]=paraExportar();exportarCsvRelatorio(r,m);}catch(e){notificar(e.message);}});csv.dataset.admExportarCsv='';// 15/12/2026 (pedido do usuário): sem o "Exportar CSV" (ficam o PDF e o Excel).
  void csv;const acoes=grupo(exportar,excel);host.replaceChildren(card('Relatórios',consulta.f,ordenacao,acoes,resultado));
  // Com um tipo especial, só o campo "Relatório" e o "Consultar" ficam; ele já abre ao escolher.
  const tipoSel=consulta.controles.tipo,ajustarCampos=()=>{const esp=ESPECIAIS.includes(tipoSel.value);for(const [id,c] of Object.entries(consulta.controles))if(id!=='tipo'){const l=c.closest('label')||c.parentElement;if(l)l.hidden=esp;}ordenacao.hidden=esp;acoes.hidden=esp;};
  tipoSel.addEventListener('change',()=>{ajustarCampos();if(ESPECIAIS.includes(tipoSel.value))consulta.consultar();});ajustarCampos();
  await consulta.consultar();}
 // Mensagens: o chat da equipe, os pedidos de mais aulas, o horário do chat com o aluno e (com a permissão) as
 // conversas dos alunos. O item do menu mostra as mensagens da equipe ainda não lidas.
 // Mensagens (09/11/2026): o chat estilo WhatsApp (grupos da unidade, equipe, instrutores e alunos transferidos pela
 // Recepção) e os pedidos de mais aulas. O item do menu mostra o total de não lidas.
 const fonteChat=servico.chatResumo&&!frota?fonteEquipe(servico):null;
 const marcarNaoLidas=n=>ui.marcarContador?.('mensagens',n,'mensagens não lidas');
 let chatAberto=null;
 async function caixaMensagens(){
  // 19/11/2026: o chat não consulta com a seção escondida; ao voltar para ela, relê a lista na hora.
  const host=pain('mensagens');if(!host)return;if(host.querySelector('[data-adm-chat]')){chatAberto?.recarregar();return;}
  const chat=el('div');chat.dataset.admChat='';
  host.replaceChildren(...(fonteChat?[chat]:[]));
  if(fonteChat)chatAberto=montarChat(chat,fonteChat,{aoMudarNaoLidas:marcarNaoLidas});
 }
 async function contarNaoLidas(){if(!fonteChat)return;try{marcarNaoLidas((await fonteChat.listar()).reduce((s,i)=>s+(i.naoLidas||0),0));}catch{}}
 // Os cartões das funções novas ficam na seção de cada assunto, no fim do painel (recriados quando a seção redesenha).
 const vigiadas=new Set();
 function anexarNaSecao(id,marca,criar){const host=pain(id);if(!host)return;const anexar=()=>{if(host.querySelector('[data-adm-extra="'+marca+'"]'))return;const caixa=el('div');caixa.dataset.admExtra=marca;caixa.append(...criar());host.append(caixa);};anexar();
  // A seção se redesenha sozinha depois de uma edição (replaceChildren): o cartão volta no fim.
  if(!vigiadas.has(marca)){vigiadas.add(marca);new MutationObserver(()=>{if(!host.hidden)anexar();}).observe(host,{childList:true});}}
 function extrasDaSecao(id){
  if(id==='recursos')anexarNaSecao('recursos','frota',()=>[...(servico.painelManutencoes?[cartaoManutencoes(servico)]:[]),...(servico.checklists?[cartaoAlertasChecklist(servico)]:[])]);
  // 06/12/2026 (pedido do João): a ocupação por hora, logo abaixo dos relatórios (carregada no primeiro uso).
  // 15/12/2026 (pedido do usuário): a Ocupação por hora e as Avaliações agora são tipos do "Relatório" (quadro único).
  if(false)anexarNaSecao('relatorios','ocupacao-hora',()=>{const c=el('div');import('./ocupacaoPorHora.js').then(m=>m.montarOcupacaoPorHora(c,{servico,unidades:opcoesUnidades,master})).catch(e=>c.replaceChildren(notas(e.message)));return [c];});
  if(false)anexarNaSecao('relatorios','avaliacoes',()=>[cartaoAvaliacoes(servico)]);
 }
 async function permissoes(){const host=pain('permissoes'),contas=(await consultarAcessos()).filter(c=>['operador','gerencia'].includes(c.perfil)),lista=el('div'),usuario=select(contas.map(c=>[c.id,c.nome+' · '+NOMES_PERFIL[c.perfil]]));function mostrar(){const c=contas.find(c=>c.id===usuario.value);lista.replaceChildren();if(!c){lista.append(notas('Nenhuma conta elegível.'));return;}const checks=el('div',undefined,'adm-permissoes');for(const p of permissoesDoPerfil(c.perfil)){const b=entrada('checkbox');b.checked=!c.permissoesNegadas?.includes(p);b.dataset.permissao=p;b.disabled=p==='consultar';checks.append(campo(p.replaceAll('-',' '),b));}lista.append(checks,botao('Salvar restrições',()=>formularioAdministrativo(root,'Confirmar permissões',[['justificativa','Justificativa','textarea','']],d=>executar(()=>configurarPermissoes(c.id,[...checks.querySelectorAll('input:not(:checked)')].map(i=>i.dataset.permissao),d.justificativa),'Restrições aplicadas. A sessão afetada foi invalidada.'))));}usuario.onchange=mostrar;host.replaceChildren(card('Permissões por conta',notas('A hierarquia é fixa. Este controle restringe capacidades específicas; não eleva um perfil inferior a Master.'),campo('Conta',usuario),lista));mostrar();}
 // 18/11/2026 (tarefa 19): no padrão das listagens: "Cadastrar unidade" no topo (Master), a contagem e as Ações em menu
 // (consultar agendas, configurar bloqueio e realocar instrutores e veículos para a unidade).
 // 04/12/2026 (ponta solta da tarefa 19): a coluna "Pontos de encontro" (as categorias com ponto; "Nenhum" na unidade nova
 // sem ponto) e, nas Ações, "Pontos de encontro": cadastrar, trocar o endereço e excluir.
 async function unidadesPagina(){const lista=unidades.filter(u=>!op.unidadeConsulta||u.id===op.unidadeConsulta),podeCadastrar=master&&!!servico.cadastrarUnidade;
  const pontos=servico.pontosDeEncontro?await servico.pontosDeEncontro().catch(()=>null):null;
  const concluir=async({nova})=>{if(nova){notificar('Unidade cadastrada. Atualizando o painel…');setTimeout(()=>location.reload(),700);return;}await atualizar('Instrutores e veículos realocados.');};
  const abrir=u=>abrirCadastroUnidade(root,servico,estado.recursos,{unidade:u?[u.id,u.nome]:null,aoConcluir:concluir});
  const tabela=gradeTabela(['Unidade','Alunos','Instrutores','Veículos',...(pontos?['Pontos de encontro']:[]),''],lista.map(u=>[u.nome,estado.alunos.filter(a=>(a.unidadePrincipal||a.unidade)===u.id).length,estado.recursos.filter(r=>r.tipo==='Instrutores'&&r.unidade===u.id).length,estado.recursos.filter(r=>r.tipo==='Veículos'&&r.unidade===u.id).length,...(pontos?[resumoPontos(pontos.get(u.id))]:[]),
   menuAcoes([['Consultar agendas',()=>{memoriaConsultas['agenda-global']={unidade:u.id};ui.navegar('agenda-global');render('agenda-global');}],['Configurar bloqueio',()=>configurar(u.id)],...(podeCadastrar&&servico.realocarNaUnidade?[['Realocar instrutores e veículos',()=>abrir(u)]]:[]),...(master&&servico.pontosDeEncontro?[['Pontos de encontro',()=>abrirPontosEncontro(root,servico,[u.id,u.nome],{aoAlterar:atualizar})]]:[])],u.nome)]));
  const cartao=card('Unidades',notas(lista.length+(lista.length===1?' unidade':' unidades')),tabela),titulo=cartao.querySelector('h2'),topo=el('div',undefined,'adm-card-topo');titulo.replaceWith(topo);
  topo.append(titulo,...(podeCadastrar?[botao('Cadastrar unidade',()=>abrir(null),'op-button op-button-primary')]:[]));
  pain('unidades').replaceChildren(cartao);}
 // 16/11/2026 (pedido do usuário): na agenda do Master e da Gerência, "Dia sem aula": a unidade (o Master escolhe; a
 // Gerência, entre as dela), a data e o motivo. O dia fica fechado na agenda com o motivo ("Sem aula · …") e ninguém
 // agenda. Com aula já marcada no dia, a API recusa (remanejar antes). A lista mostra os dias já fechados, com "Reabrir".
 const MOTIVOS_DIA_SEM_AULA=['Sem expediente','Reunião ou treinamento da equipe','Feriado municipal','Manutenção ou reforma da unidade','Evento externo','Outro motivo'];
 function diaSemAula(){
  const d=modal(root,'Dia sem aula','adminDiaSemAula');d.classList.add('adm-dialog','adm-dia-sem-aula-dialog');
  // 17/11/2026 (pedido do usuário): com mais de uma unidade, a opção de fechar o dia em todas de uma vez ("*").
  const TODAS='*',opcoesDoDia=[...(opcoesUnidades.length>1?[[TODAS,master?'Todas as unidades':'Todas as minhas unidades']]:[]),...opcoesUnidades];
  const f=el('form',undefined,'adm-form adm-dia-sem-aula-form'),unidade=select(opcoesDoDia,opcoesUnidades.find(([id])=>id===op.unidade)?.[0]||opcoesUnidades[0]?.[0]||''),data=entrada('date',somarDias(hojeBrasil(),1)),motivo=select(MOTIVOS_DIA_SEM_AULA.map(m=>[m,m]),MOTIVOS_DIA_SEM_AULA[0]),detalhe=el('textarea');
  // 17/11/2026 (pedido do usuário): o período (de/até): vários dias seguidos fechados de uma vez, com uma mensagem só por
  // aluno (todas as aulas canceladas dele no período). Sem o "Até", é um dia só. O domingo do meio fica de fora.
  const ate=entrada('date','');ate.dataset.adminDiaSemAulaAte='';
  data.min=hojeBrasil();data.required=true;ate.min=data.value;detalhe.rows=2;detalhe.maxLength=300;detalhe.placeholder='Opcional: detalhe para a equipe (aparece na agenda).';
  const erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');
  const lista=el('div',undefined,'adm-dias-sem-aula');
  const todas=()=>unidade.value===TODAS,idsEscolhidos=()=>todas()?opcoesUnidades.map(([id])=>id):[unidade.value];
  const fimDoPeriodo=()=>ate.value&&ate.value>data.value?ate.value:'',periodo=()=>!!fimDoPeriodo();
  const curta=dia=>dia.slice(8,10)+'/'+dia.slice(5,7);
  function desenharLista(){const dias=idsEscolhidos().flatMap(id=>diasSemAulaDaUnidade(id)).filter(x=>x.data>=hojeBrasil()).sort((a,b)=>a.data.localeCompare(b.data)||a.unidade.localeCompare(b.unidade));lista.replaceChildren(el('h3','Dias sem aula já informados'));
   if(!dias.length){lista.append(el('p',todas()?'Nenhum dia fechado nas unidades.':'Nenhum dia fechado nesta unidade.','op-help'));return;}
   const ul=el('ul');for(const x of dias){const li=el('li'),reabrir=botao('Reabrir',async()=>{reabrir.disabled=true;erro.textContent='';try{await servico.configurarUnidade(x.unidade,{fechada:false,data:x.data,justificativa:'Dia reaberto pela agenda.'});await atualizar('Dia '+formatarData(x.data)+' reaberto em '+nomeUnidadeInstitucional(x.unidade)+'.');desenharLista();}catch(e){erro.textContent=e.message;reabrir.disabled=false;}},'op-link');li.append(el('strong',formatarData(x.data)),el('span',(todas()?nomeUnidadeInstitucional(x.unidade)+' · ':'')+(x.motivo||'Sem aula')),reabrir);ul.append(li);}lista.append(ul);}
  // 17/11/2026 (pedido do usuário): fechar o dia mesmo com aula marcada: as aulas abertas são canceladas, o crédito volta
  // para o aluno e ele recebe a "Mensagem da diretoria" na conversa com a unidade (a Recepção e a Gerência da unidade dele
  // veem e seguem o atendimento). Marcado por padrão; desmarcado, a unidade com aula no dia não é fechada nesse dia.
  const cancelar=entrada('checkbox');cancelar.checked=true;cancelar.dataset.adminCancelarAulas='';
  const campoCancelar=campo('Cancelar as aulas já marcadas: o crédito volta para o aluno e ele recebe uma mensagem só da diretoria, com todas as aulas canceladas',cancelar);campoCancelar.classList.add('adm-dia-sem-aula-cancelar');
  const ajuda=el('p','','op-help'),textoAjuda=()=>{const p=periodo();ajuda.textContent=(todas()?(p?'Os dias ficam fechados em todas as unidades':'O dia fica fechado em todas as unidades'):(p?'Os dias ficam fechados nesta unidade':'O dia fica fechado nesta unidade'))+': ninguém consegue agendar e a agenda mostra o motivo.'+(p?' O domingo fica de fora (já não tem expediente).':'')+(cancelar.checked?' As aulas já marcadas são canceladas e cada aluno recebe uma mensagem só.':' A unidade que já tiver aula marcada no dia não é fechada nesse dia (remaneje antes).');};textoAjuda();
  const acoes=el('footer',undefined,'op-dialog-actions'),salvar=el('button','Fechar o dia','op-button op-button-primary');salvar.type='submit';acoes.append(botao('Voltar',()=>d.close()),salvar);
  const textoBotao=()=>{salvar.textContent=periodo()?'Fechar os dias':'Fechar o dia';};
  unidade.onchange=()=>{textoAjuda();desenharLista();};cancelar.onchange=textoAjuda;
  data.addEventListener('change',()=>{ate.min=data.value;if(ate.value&&ate.value<=data.value)ate.value='';textoAjuda();textoBotao();});ate.addEventListener('change',()=>{textoAjuda();textoBotao();});
  // 17/11/2026 (pedido do usuário): a confirmação do dia (ou do período) desmarcado, em verde, dentro da própria janela.
  const confirmacao=el('div',undefined,'adm-dia-sem-aula-ok');confirmacao.hidden=true;confirmacao.setAttribute('role','status');confirmacao.dataset.adminDiaSemAulaOk='';
  const campoAte=campo('Até (opcional, para vários dias seguidos)',ate);
  f.append(ajuda,...(opcoesUnidades.length>1?[campo('Unidade',unidade)]:[]),campo('De',data),campoAte,campo('Motivo',motivo),campo('Detalhe (opcional)',detalhe),campoCancelar,confirmacao,erro,acoes,lista);
  const nomes=ids=>[...new Set(ids)].map(id=>nomeUnidadeInstitucional(id)).join(', ');
  // resultados: [{unidade, situacao, data, aulasCanceladas, mensagem}] da API (um por unidade e dia).
  function confirmar(dia,fim,resultados,canceladas){
   confirmacao.replaceChildren();
   const fechadas=resultados.filter(x=>x.situacao==='fechada'),ja=resultados.filter(x=>x.situacao==='ja-fechada');
   if(fechadas.length){
    const dias=[...new Set(fechadas.map(x=>x.data))].sort();
    confirmacao.append(el('strong',fim?'Período de '+formatarData(dia)+' a '+formatarData(fim)+' desmarcado':'Dia '+formatarData(dia)+' desmarcado'),
     el('p','Sem aula em: '+nomes(fechadas.map(x=>x.unidade))+(fim?' · dias '+dias.map(curta).join(', '):'')+'. Ninguém consegue agendar e a agenda mostra o motivo.'));
    confirmacao.append(el('p',canceladas?canceladas+(canceladas===1?' aula foi cancelada':' aulas foram canceladas')+' com o crédito devolvido, e cada aluno recebeu uma mensagem só da diretoria, com todas as aulas dele.':(fim?'Não havia aula marcada nesses dias.':'Não havia aula marcada nesse dia.')));
   }else confirmacao.append(el('strong','Nada a desmarcar'));
   if(ja.length){
    const porUnidade=new Map();for(const x of ja){if(!porUnidade.has(x.unidade))porUnidade.set(x.unidade,[]);porUnidade.get(x.unidade).push(x.data);}
    const partes=[...porUnidade].map(([u,dias])=>nomeUnidadeInstitucional(u)+(fim?' ('+dias.sort().map(curta).join(', ')+')':''));
    confirmacao.append(el('p',(partes.length===1&&!fim?'Já estava sem aula: ':'Já estavam sem aula: ')+partes.join(', ')+'.','adm-dia-sem-aula-ja'));
   }
   confirmacao.classList.toggle('adm-dia-sem-aula-info',!fechadas.length);confirmacao.hidden=false;confirmacao.scrollIntoView({block:'nearest',behavior:'smooth'});
  }
  unidade.addEventListener('change',()=>{confirmacao.hidden=true;});data.addEventListener('change',()=>{confirmacao.hidden=true;});ate.addEventListener('change',()=>{confirmacao.hidden=true;});
  f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity())return;salvar.disabled=true;erro.textContent='';confirmacao.hidden=true;
   const texto=motivo.value+(detalhe.value.trim()?': '+detalhe.value.trim():'');
   const justificativa=texto.length<5?texto+' (sem aula)':texto,dia=data.value,fim=fimDoPeriodo(),pedido={fechada:true,data:dia,...(fim?{ate:fim}:{}),justificativa,cancelarAulas:cancelar.checked};
   const resultados=[],recusadas=[];let canceladas=0;
   if(servico.fecharDiaEmLote){
    // Uma chamada só: todas as unidades e todos os dias juntos; cada aluno recebe uma mensagem só (a API diz, por unidade e
    // dia, o que foi fechado, o que já estava fechado e o que não pôde ser fechado).
    try{const r=await servico.fecharDiaEmLote(idsEscolhidos(),pedido);canceladas=r.aulasCanceladas;resultados.push(...r.unidades);}
    catch(e){recusadas.push(e?.message||'Não foi possível fechar.');}
   }else for(const id of idsEscolhidos()){
    // Sem a rota em lote (ambiente local): um dia, unidade por unidade.
    if(diasSemAulaDaUnidade(id).some(x=>x.data===dia)){resultados.push({unidade:id,situacao:'ja-fechada',data:dia});continue;}
    try{const r=await servico.configurarUnidade(id,pedido);resultados.push({unidade:id,situacao:'fechada',data:dia,aulasCanceladas:r?.aulasCanceladas||0});canceladas+=r?.aulasCanceladas||0;}
    catch(e){if(/Já existe uma exceção/i.test(e?.message||''))resultados.push({unidade:id,situacao:'ja-fechada',data:dia});else resultados.push({unidade:id,situacao:'recusada',data:dia,mensagem:e?.message});}
   }
   for(const x of resultados.filter(x=>x.situacao==='recusada'))recusadas.push(nomeUnidadeInstitucional(x.unidade)+(fim&&x.data?' em '+curta(x.data):'')+': '+(x.mensagem||'não foi possível fechar'));
   const fechadas=resultados.filter(x=>x.situacao==='fechada');
   try{if(fechadas.length)await atualizar((fim?'Período de '+formatarData(dia)+' a '+formatarData(fim):'Dia '+formatarData(dia))+' sem aula em '+(todas()&&new Set(fechadas.map(x=>x.unidade)).size===idsEscolhidos().length?'todas as unidades':nomes(fechadas.map(x=>x.unidade)))+'.');}catch{}
   confirmar(dia,fim,resultados,canceladas);
   erro.textContent=recusadas.length?'Não foi possível fechar: '+recusadas.join(' · '):'';
   desenharLista();salvar.disabled=false;};
  d.append(f);desenharLista();d.showModal();
 }
 function configurar(u=op.unidade){formularioAdministrativo(root,'Bloqueio operacional da unidade',[['unidade','Unidade','select',u,opcoesUnidades],['data','Data','date',hojeBrasil()],['fechada','Bloquear a operação na data','checkbox',true],['justificativa','Justificativa','textarea','']],d=>executar(()=>servico.configurarUnidade(d.unidade,d),'Configuração registrada sem alterar aulas concluídas.'),{descricao:'A retirada do bloqueio não altera feriados, almoço ou o expediente. Reservas existentes impedem um novo fechamento.'});}
 function configuracoes(){pain('configuracoes').replaceChildren(card('Configurações operacionais',notas('Configurações aplicadas aos recursos existentes, com confirmação e auditoria. Não alteram regras de duração, créditos, deslocamentos ou registros históricos.'),botao('Configurar bloqueio por data',()=>configurar()),gradeTabela(['Unidade','Data','Configuração'],Object.entries(estado.configuracoesUnidades).flatMap(([u,dias])=>Object.entries(dias).map(([d,s])=>[u,d,s])))));}
 // Auditoria por aluno: quem fez o quê, com a ação já em linguagem da operação. A paginação é do servidor.
 // 07/12/2026 (rodada da agIA, decisão #29): + a unidade do responsável (a do carimbo da transação), na grade e nos detalhes.
 async function auditoriaAlunos(host=pain('auditoria')){const lista=el('div'),hoje=hojeBrasil(),inicioPadrao=somarDias(hoje,-29),{tipos=[]}=await servico.auditoriaDoAluno({de:hoje,ate:hoje,tamanho:10});let pagina=1,filtro={};
  async function carregar(){const r=await servico.auditoriaDoAluno({de:filtro.inicio,ate:filtro.fim,alunoId:filtro.aluno,responsavel:filtro.responsavel,tipo:filtro.tipo,pagina}),paginas=Math.max(1,Math.ceil(r.total/r.tamanho));
   if(!r.itens.length){lista.replaceChildren(notas('Nenhuma ação encontrada para os filtros selecionados.'));return;}
   const tabela=gradeTabela(['Data e hora','Responsável','Perfil','Unidade','Aluno','Ação','Detalhe',''],r.itens.map(a=>[new Date(a.quando).toLocaleString('pt-BR'),a.responsavel,perfilLegivel(a.perfilResponsavel),a.unidadeResponsavel||'—',a.aluno,el('span',a.tipo,'op-badge'),a.detalhe||'—',botao('Ver detalhes',()=>detalheAuditoria(a))])),nav=el('nav',undefined,'adm-pagination'),resumo=el('span',r.total+' ação(ões) · Página '+pagina+' de '+paginas),anterior=botao('Anterior',()=>{pagina--;carregar().catch(e=>notificar(e.message));}),proxima=botao('Próxima',()=>{pagina++;carregar().catch(e=>notificar(e.message));});
   nav.setAttribute('aria-label','Páginas da auditoria');resumo.setAttribute('role','status');anterior.disabled=pagina===1;proxima.disabled=pagina>=paginas;nav.append(anterior,resumo,proxima);lista.replaceChildren(tabela,nav);}
  const consulta=filtrar([['aluno','Aluno','select','',[['','Todos'],...estado.alunos.map(a=>[a.id,a.nome])]],['responsavel','Responsável','search',''],['tipo','Ação','select','',[['','Todas'],...tipos.map(t=>[t,t])]],['inicio','Data inicial','date',inicioPadrao],['fim','Data final','date',hoje]],async f=>{filtro=f;pagina=1;await carregar();});
  host.replaceChildren(card('Auditoria',notas('Tudo o que foi feito com os alunos, por cada login: agendamentos, cancelamentos, atestados, cadastro, financeiro, provas e acessos. Consulte até 92 dias por vez.'),consulta.f,lista));await consulta.consultar();
 }
 // 11/11/2026: nome do papel (PapeisPadraoHelper.cs) → o nome do painel usado nas telas.
const PERFIL_DO_PAPEL={'Operador de CFC':'Recepção','Operador interunidades':'Recepção','Administrador operacional':'Gerência','Gerenciador':'Gerência','Administrador Master':'Master','Motorista':'Instrutor'};
 const perfilLegivel=p=>PERFIL_DO_PAPEL[p]||p||'Não informado';
 function detalheAuditoria(a){const d=modal(root,'Detalhes da ação','adminAuditoriaAcao'),dl=el('dl',undefined,'adm-access-fields');d.classList.add('adm-dialog');for(const [nome,valor] of [['Data e hora',new Date(a.quando).toLocaleString('pt-BR')],['Responsável',a.responsavel],['Perfil do responsável',perfilLegivel(a.perfilResponsavel)],['Unidade do responsável',a.unidadeResponsavel||'Não informada'],['Aluno',a.aluno],['Ação',a.tipo],['Detalhe',a.detalhe||'Não informado'],['Justificativa',a.justificativa||'Não informada'],['Endereço IP',a.ip||'Não informado']]){const linha=el('div');linha.append(el('dt',nome),el('dd',valor));dl.append(linha);}d.append(dl);
  const antes=a.dadosAntigos||{},depois=a.dadosNovos||{},rotulo=k=>{const t=k.toLowerCase().replace(/_id$/,'').replaceAll('_',' ');return t[0].toUpperCase()+t.slice(1);},valor=(k,v)=>v==null||v===''?'—':typeof v==='boolean'?(v?'Sim':'Não'):VALORES_AUDITORIA[k]?.[v]||(/_EM$/.test(k)?dataRelatorio(String(v)):String(v));if(a.dadosAntigos){const campos=Object.keys(depois);if(campos.length)d.append(el('h3','O que mudou'),gradeTabela(['Campo','Antes','Depois'],campos.map(k=>[rotulo(k),valor(k,antes[k]),valor(k,depois[k])])));}
  d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();}
 // 09/11/2026: a Auditoria abre no acompanhamento dos veículos (KM, observações, desgaste e o que precisa trocar); o
 // registro das ações com os alunos continua na aba "Registro de ações". 13/11/2026: a seção virou "Controle de veículos".
 async function auditoriaComVeiculos(){
  const host=pain('auditoria'),abas=el('div',undefined,'adm-auditoria-abas'),pVeiculos=el('div'),pAcoes=el('div');pAcoes.hidden=true;abas.setAttribute('role','tablist');abas.setAttribute('aria-label','Controle de veículos');
  let acoesMontadas=false;
  const aba=(rotulo,painel,ativa)=>{const b=el('button',rotulo,'adm-auditoria-aba');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(ativa));
   b.onclick=async()=>{for(const x of abas.children)x.setAttribute('aria-selected',String(x===b));pVeiculos.hidden=painel!==pVeiculos;pAcoes.hidden=painel!==pAcoes;
    if(painel===pAcoes&&!acoesMontadas){acoesMontadas=true;try{await auditoriaAlunos(pAcoes);}catch(e){acoesMontadas=false;pAcoes.replaceChildren(notas(e.message));}}};return b;};
  abas.append(aba('Veículos',pVeiculos,true),aba('Registro de ações',pAcoes,false));host.replaceChildren(abas,pVeiculos,pAcoes);
  const {montarAuditoriaVeiculos}=await import('./auditoriaVeiculos.js');
  await montarAuditoriaVeiculos(pVeiculos,servico,{veiculos:()=>estado.recursos.filter(r=>r.tipo==='Veículos'&&r.ativo!==false),unidades,raiz:root});
 }
 // 24/11/2026: o Controle de veículos do Administrador de Frotas: o mesmo acompanhamento do Master, sem o registro de ações
 // com os alunos.
 async function controleDeVeiculos(){const {montarAuditoriaVeiculos}=await import('./auditoriaVeiculos.js');
  await montarAuditoriaVeiculos(pain('controle-veiculos'),servico,{veiculos:()=>estado.recursos.filter(r=>r.tipo==='Veículos'&&r.ativo!==false),unidades,raiz:root});}
 // 18/11/2026: a Gerência também abre no Controle de veículos (decisão de 13/11), com o Registro de ações na 2ª aba.
 async function auditoria(){if(servico.auditoriaDoAluno)return auditoriaComVeiculos();
  const contas=await consultarAcessos(),nomeUsuario=id=>contas.find(c=>c.id===id)?.nome||estado.recursos.find(r=>r.id===id)?.nome||id;
  const nomeReferencia=id=>estado.alunos.find(a=>a.id===id)?.nome||estado.recursos.find(r=>r.id===id)?.nome||String(id||'').slice(0,12);
  const host=pain('auditoria'),lista=el('div'),consulta=filtrar([['usuario','Usuário','search',''],['perfil','Perfil','select','',[['','Todos'],...Object.entries(NOMES_PERFIL)]],['unidade','Unidade','select','',[['','Todas'],...opcoesUnidades]],['tipo','Tipo de evento','search',''],['inicio','Data inicial','date',''],['fim','Data final','date','']],f=>{
   if(f.inicio&&f.fim&&f.inicio>f.fim)throw new Error('Período inválido.');
   const dados=estado.auditoria.filter(x=>(!f.usuario||(String(x.usuario)+' '+nomeUsuario(x.usuario)).toLocaleLowerCase('pt-BR').includes(f.usuario.toLocaleLowerCase('pt-BR')))&&(!f.perfil||x.perfil===f.perfil)&&(!f.unidade||x.unidade===f.unidade)&&(!f.tipo||x.tipo.includes(f.tipo))&&(!f.inicio||x.em.slice(0,10)>=f.inicio)&&(!f.fim||x.em.slice(0,10)<=f.fim)).sort((a,b)=>b.em.localeCompare(a.em));
   paginar(lista,['Data','Usuário','Perfil','Unidade','Operação','Referência',''],dados.map(a=>[new Date(a.em).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}),nomeUsuario(a.usuario),NOMES_PERFIL[a.perfil],unidades.find(u=>u.id===a.unidade)?.nome||a.unidade,a.tipo,nomeReferencia(a.referencia),botao('Ver alteração',()=>{
    const d=modal(root,'Registro de auditoria','adminAuditoria');d.append(notas(a.justificativa||'Operação registrada'),el('pre',JSON.stringify({id:a.id,usuario:a.usuario,referencia:a.referencia,antes:a.antes,depois:a.depois},null,2),'adm-detail'));d.onclose=()=>d.remove();d.showModal();
   })]));
  });host.replaceChildren(card('Auditoria',consulta.f,lista));await consulta.consultar();
 }
 async function render(id){if(id==='acessos'&&!master){notificar('Acesso exclusivo do Master.');return;}if(id==='perfil')perfil();const pedido=++versaoRender;root.dataset.admSecaoPronta='';try{const novo=await servico.estado();if(pedido!==versaoRender)return;estado=novo;if(id==='visao-geral')await home();if(id==='agenda'&&!pain('agenda').querySelector('[data-admin-consulta-agendas]')){const b=botao('Consultar todas as agendas',()=>{ui.navegar('agenda-global');render('agenda-global');},'op-button op-button-primary adm-agenda-acao');b.dataset.adminConsultaAgendas='';const topo=el('div',undefined,'adm-agenda-topo');topo.append(b);if(servico.configurarUnidade&&(master||op.permissoes?.includes('registrar-frequencia'))){const s=botao('',()=>diaSemAula(),'op-button op-button-primary adm-agenda-acao adm-dia-sem-aula');s.textContent='Dia sem aula';s.dataset.adminDiaSemAula='';topo.append(s);}pain('agenda').prepend(topo);}if(id==='perfil')perfil();if(id==='indicadores'&&comIndicadores)await indicadoresPagina();if(id==='verificacoes')await verificacoes();if(id==='agenda-global')await consultaAgenda();if(id==='provas'&&servico.diasProva){const destino=destinoProvas||{};destinoProvas=null;pain('provas').replaceChildren(cartaoDiasProva(servico,{...destino,veiculos:(estado.recursos||[]).filter(r=>r.tipo==='Ve\u00edculos'&&r.ativo!==false),instrutores:(estado.recursos||[]).filter(r=>r.tipo==='Instrutores'&&r.ativo!==false),alunos:estado.alunos||[]}));}if(id==='acessos'){if(!master)throw new Error('Acesso exclusivo do Master.');await acessos();}if(id==='relatorios')await relatorios();if(id==='mensagens')await caixaMensagens();if(master){if(id==='unidades')await unidadesPagina();if(id==='permissoes')await permissoes();if(id==='configuracoes')configuracoes();}if(id==='auditoria'&&podeAuditar)await auditoria();if(id==='controle-veiculos'&&frota)await controleDeVeiculos();extrasDaSecao(id);if(pedido===versaoRender)root.dataset.admSecaoPronta=id;}catch(e){notificar(e.message);}}
 let ultimaVersao=localStorage.getItem('sipa.operador.demo.v2'),sincronizando=false;
 async function sincronizar(){const atual=localStorage.getItem('sipa.operador.demo.v2');if(sincronizando||atual===ultimaVersao||root.querySelector('dialog[open]'))return;sincronizando=true;try{await ui.recarregar();await render(root.dataset.opSecao);ultimaVersao=atual;}catch(e){notificar(e.message);}finally{sincronizando=false;}}
 window.addEventListener('storage',e=>{if(e.key==='sipa.operador.demo.v2')sincronizar();});window.addEventListener('focus',sincronizar);root.addEventListener('close',sincronizar,true);setInterval(sincronizar,15000);
 // 19/11/2026 (tarefa 18): com a leitura vencida, a seção desenha na hora com os dados guardados e o serviço relê em segundo
 // plano. Se algo mudou, as listas são redesenhadas como depois de um comando (com os filtros de cada uma) e o Início
 // também; as seções com filtro próprio (relatórios, agendas, acessos) ficam como estão e usam os dados novos na próxima
 // consulta. Nada é redesenhado com um diálogo aberto ou com alguém digitando num campo do painel.
 const digitando=()=>{const a=document.activeElement;return !!a&&root.contains(a)&&!!a.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=true]');};
 servico.aoMudarDados?.(async()=>{if(!root.isConnected||sincronizando||root.querySelector('dialog[open]')||digitando())return;sincronizando=true;try{estado=await servico.estado();await ui.recarregar();if(root.dataset.opSecao==='visao-geral')await render('visao-geral');}catch(e){notificar(e.message);}finally{sincronizando=false;}});
 // 18/11/2026: com o chat, o número do menu é só o dele (o que a pessoa vê e lê ao abrir a conversa).
 // 04/12/2026 (ponta solta da tarefa 16): com o chat, o "Enviar mensagem" da lista e da ficha do aluno abre o chat já na
 // conversa (antes abria o diálogo e o painel antigo de mensagens no lugar do chat). O aviso antigo fica só sem o chat.
 if(fonteChat&&pain('mensagens'))atenderEnviarMensagem(root,{gerencia:true,abrirChat:async()=>{ui.navegar('mensagens');await render('mensagens');return chatAberto;}});
 else if(mensagens)acompanharMensagens(root,servico,ui);
 root.addEventListener('click',e=>{const n=e.target.closest('[data-op-nav]');if(n)render(n.dataset.opNav);});const inicial=frota?'recursos':'visao-geral';ui.navegar(inicial,false);await render(inicial);
 contarNaoLidas();const relogioNaoLidas=setInterval(()=>{if(!root.isConnected){clearInterval(relogioNaoLidas);return;}if(document.visibilityState==='visible'&&root.dataset.opSecao!=='mensagens')contarNaoLidas();},60000);
}
export async function imprimirRelatorio(r,meta){const {exportarPdfRelatorio}=await import('../js/pdfRelatorios.js');return exportarPdfRelatorio(r,typeof meta==='string'?{titulo:meta}:meta);}
