import {nomeDoVeiculo} from '../../shared/js/formatacao.js';
import {nomeCambio} from '../../shared/js/operacaoCarro.js';
import {NOMES_CATEGORIA,localDaReservaOperacional} from '../../shared/js/categorias.js';
import {localDaReserva} from '../../shared/components/localAula.js';
import {periodoMensal,moverMes,validarPeriodo,consultarAbaHistorico,paginarHistorico,numerosPaginas,pedidoHistorico} from './historico.js';
import {hojeBrasil,formatarData} from '../../shared/js/calendario.js';
import {obterUnidadeInstitucional,pesquisaMapsUnidade} from '../../shared/js/catalogoUnidades.js';
import {STATUS,podeRegistrar,resumoInstrutor} from './dominio.js';
import {agruparFaixas,resumoDoDia,proximaDoDia,aulaAtiva} from './agenda.js';
import {painelDesempenho,aulasDaSemana,escalaEixo} from '../../shared/js/desempenhoInstrutor.js';
import {garantirChecklist,montarSecaoChecklist,veiculoAtual,disponiveis} from './checklist.js';
import {montarChat,carregarCssChat} from '../../shared/components/chatWhats.js';
import {secaoProvasDoDia,painelProvasHistorico} from './provasInstrutor.js';
import {fonteInstrutor} from '../../shared/js/chatFontes.js';
import {cartaoSenha} from '../../shared/components/alterarSenha.js';
import {seloTipoAula,tipoDaAula,textoTipoAula,REPOSICAO_ATESTADO,legendaTiposAula} from '../../shared/js/tiposAula.js';
import {abrirAvaliacaoFinal} from './avaliacaoFinal.js';
import {montarIndicadoresInstrutor} from './indicadoresInstrutor.js';
import {cartaoAvaliacoes} from './avaliacoesInstrutor.js';
// 07/12/2026 (rodada da agIA, decisão #6): o nome da marca pela constante.
import {MARCA} from '../../shared/js/marca.js';
const el=(tag,texto,classe)=>{const n=document.createElement(tag);if(texto!=null)n.textContent=texto;if(classe)n.className=classe;return n;};
const paths={car:'<path d="M5 17h14M6 17v2m12-2v2M4 13l2-5a2 2 0 0 1 1.9-1.4h8.2A2 2 0 0 1 18 8l2 5v4H4v-4Zm0 0h16M7.5 14.5h.01M16.5 14.5h.01"/>',chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3V10Z"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-12 4h1m4 0h1m-6 3h1m4 0h1"/>',history:'<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',checklist:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2.5h6V4M9 13l2 2 4-4"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',exit:'<path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h12"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',moon:'<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',check:'<path d="m5 12 4 4L19 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.01"/>',left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m10 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>'};
function icone(nome){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.classList.add('in-icon');s.innerHTML=paths[nome]||paths.info;return s;}
export function marca(){const n=el('div',null,'in-brand');n.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M44 5h11L31 64H13Z" fill="currentColor" stroke="none"/><path d="M55 5l37 90H75L49 30Z" fill="#1fb6e8" stroke="none"/><path d="M6 95C14 72 34 56 70 50l1 8C42 63 26 76 22 95Z" fill="currentColor" stroke="none"/><path d="M15 91C22 76 36 65 60 58" fill="none" stroke="#1fb6e8" stroke-width="2.6" stroke-dasharray="6 5" stroke-linecap="round"/><path d="M40 71l10 11L86 38" fill="none" stroke="#1fb6e8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg><div><strong>ag<em style="color:#1fb6e8;font-style:normal">IA</em></strong><small>GESTÃO INTELIGENTE<br>DE AGENDA</small></div>';return n;}
export function aplicarTema(tema=globalThis.SipaTema.ler()){globalThis.SipaTema.aplicar(tema);}
const data=v=>new Date(v).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric'});
const hora=v=>new Date(v).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
const periodo=a=>hora(a.inicio)+' às '+hora(a.fim);
function campos(pares){const dl=el('dl',null,'in-dl');for(const [titulo,valor,wide] of pares){const div=el('div',null,wide?'wide':null);div.append(el('dt',titulo),el('dd',valor||'Não informado'));dl.append(div);}return dl;}
function botao(texto,acao,classe='in-button'){const b=el('button',texto,classe);b.type='button';b.onclick=acao;return b;}
const svgEl=(tag,atributos={},texto)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(atributos))n.setAttribute(k,v);if(texto!=null)n.textContent=texto;return n;};
const contar=(n,palavra)=>n+' '+palavra+(n===1?'':'s');
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): as idas dos números do Início (indicadoresInstrutor.js).
import {ligarMetrica,ligarProximaAula,ligarDesempenho,ligarSemana,ligarSemPresencaNoHistorico,rolarAte,mesmoId} from './indicadoresInstrutor.js';
export async function montarPainel(root,servico,{aoSair}={}){
 // Fase 4: o veículo do dia. 10/11/2026: o checklist não abre mais sozinho ao entrar; o instrutor faz pela seção
 // "Checklist do veículo" (início e fim do dia).
 let estado=await servico.dados();
 // 19/11/2026 (tarefa 18): a agenda do dia sai junto com a leitura do veículo de hoje (antes, uma depois da outra).
 const agendaInicial=servico.agendaHoje();agendaInicial.catch(()=>{});
 let veiculoHoje=await veiculoAtual(servico,{instrutorId:estado.instrutor?.id});
 // 17/11/2026 (pedido do usuário): sem o veículo de hoje escolhido, a agenda não mostra as aulas (só o aviso para escolher).
 // Vale para quem tem veículo vinculado; sem nenhum, a agenda segue normal.
 // 06/12/2026 (8.1 do Adriano): conta só o veículo disponível hoje (sem nenhum para escolher, a agenda segue normal).
 let temVeiculos=false;if(!veiculoHoje&&servico.veiculosDoDia){try{temVeiculos=disponiveis(await servico.veiculosDoDia()).length>0;}catch{temVeiculos=false;}}
 // 16/11/2026: a aula escolhida na agenda (o clique no nome do aluno) para registrar presença ou falta no quadro da direita.
 let aulaEscolhida=null;
 let secao=['inicio','agenda','historico','checklist','mensagens','perfil'].includes(location.hash.slice(1))?location.hash.slice(1):'inicio',agendaAtual=await agendaInicial,filtro='dia',diasDesempenho=30,cadastros=servico.cadastrosLocais?await servico.cadastrosLocais():[];
 const consultaHistorico={mes:null,periodo:null,aberto:false,inicio:'',fim:'',pagina:1,situacao:'todas'};
 const vida=new AbortController(),signal=vida.signal;root.replaceChildren();root.className='in-shell';
 const side=el('aside',null,'in-sidebar');side.id='in-sidebar';side.setAttribute('aria-label','Navegação do Instrutor');const fecharGaveta=botao('',()=>fecharMenu(true),'in-icon-button in-drawer-close');fecharGaveta.append(icone('close'));fecharGaveta.setAttribute('aria-label','Fechar menu');side.append(fecharGaveta,marca());const nav=el('nav');nav.setAttribute('aria-label','Menu do Instrutor');nav.append(el('p','Menu','in-nav-label'));
 for(const [id,texto,icon] of [['inicio','Início','home'],['agenda','Minha agenda','calendar'],['historico','Histórico','history'],...(servico.veiculosDoDia?[['checklist','Checklist do veículo','checklist']]:[]),...(servico.chatResumo?[['mensagens','Mensagens','chat']]:[]),['perfil','Meu perfil','user']]){if(id==='perfil')nav.append(el('p','Conta','in-nav-label'));const a=el('a');a.href='#'+id;a.dataset.nav=id;a.append(icone(icon),el('span',texto));nav.append(a);}side.append(nav);const foot=el('footer'),sair=botao('Sair da conta',()=>{encerrar();aoSair?.();});sair.prepend(icone('exit'));foot.append(sair);side.append(foot);
 // Até 1024px o menu vira gaveta: barra fixa no topo com menu e tema, véu que fecha ao tocar e conteúdo inerte enquanto aberta.
 const main=el('main',null,'in-main'),barra=el('div',null,'in-topbar'),veu=el('div',null,'in-drawer-backdrop'),telaEstreita=matchMedia('(max-width:1024px)');veu.hidden=true;veu.onclick=()=>fecharMenu(true);main.append(barra);if(servico.demonstracao){const faixa=el('div',null,'in-demo-banner');faixa.append(el('span','Desenvolvimento local · Dados fictícios · Sem conexão com a API'),botao('Reiniciar dados fictícios',()=>confirmarReinicio(),'in-link-button'));main.append(faixa);}
 const header=el('header',null,'in-header'),titulos=el('div'),h1=el('h1'),sub=el('p'),acoes=el('div',null,'in-header-actions');h1.tabIndex=-1;titulos.append(h1,sub);const menu=botao('',()=>{if(side.classList.contains('open'))fecharMenu(true);else abrirMenu();},'in-icon-button in-mobile-toggle');menu.append(icone('menu'));menu.setAttribute('aria-label','Abrir menu');menu.setAttribute('aria-controls',side.id);menu.setAttribute('aria-expanded','false');const tema=globalThis.SipaTema.montarBotao();tema.classList.add('in-icon-button');header.append(titulos,acoes);main.append(header);
 // Veículo de hoje: mostra a placa escolhida e deixa trocar (com o checklist, se for a 1ª vez do dia com ela).
 const seletorVeiculo=el('button',null,'in-veiculo-hoje');seletorVeiculo.type='button';seletorVeiculo.dataset.veiculoHoje='';
 function mostrarVeiculo(){seletorVeiculo.hidden=!servico.veiculosDoDia;seletorVeiculo.replaceChildren(icone('car'),el('span',veiculoHoje?.placa?'Veículo de hoje':'Escolher veículo','in-veiculo-rotulo'),el('strong',veiculoHoje?.placa||'—'),el('span','Trocar','in-veiculo-trocar'));seletorVeiculo.setAttribute('aria-label',veiculoHoje?.placa?'Veículo de hoje: '+veiculoHoje.placa+'. Trocar veículo':'Escolher o veículo de hoje');}
 seletorVeiculo.onclick=async()=>{seletorVeiculo.disabled=true;try{veiculoHoje=await garantirChecklist(servico,{instrutorId:estado.instrutor?.id,trocar:true})||veiculoHoje;mostrarVeiculo();if(secao==='agenda')render();}finally{seletorVeiculo.disabled=false;}};
 mostrarVeiculo();
 function posicionarTopo(){if(telaEstreita.matches)barra.append(menu,seletorVeiculo,tema);else acoes.append(seletorVeiculo,menu,tema);if(!telaEstreita.matches)fecharMenu();}
 const feedback=el('p',null,'in-feedback');feedback.setAttribute('role','status');feedback.hidden=true;const conteudo=el('div');conteudo.id='in-content';main.append(feedback,conteudo);const rodape=el('footer',null,'in-footer');rodape.append(el('span',MARCA+' · Ambiente do Instrutor'),el('span',servico.demonstracao?'Demonstração local':'Acesso individual'));main.append(rodape);root.append(side,veu,main);
 // Dica única dos gráficos do Início: segue o ponteiro (no toque, acima do dedo) e some ao rolar, ao tocar fora e a cada nova renderização.
 const dica=el('div',null,'in-tooltip');dica.setAttribute('aria-hidden','true');dica.hidden=true;root.append(dica);
 function posicionarDica(e){dica.hidden=false;const raiz=document.documentElement,w=dica.offsetWidth,h=dica.offsetHeight,toque=e.pointerType!=='mouse';let topo=toque?e.clientY-h-16:e.clientY+14;if(topo<8)topo=e.clientY+24;dica.style.left=Math.max(8,Math.min(toque?e.clientX-w/2:e.clientX+14,raiz.clientWidth-w-8))+'px';dica.style.top=Math.max(8,Math.min(topo,raiz.clientHeight-h-8))+'px';}
 addEventListener('scroll',()=>{dica.hidden=true;},{capture:true,passive:true,signal});document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.in-chart-svg'))dica.hidden=true;},{signal});
 function avisar(texto){feedback.textContent=texto;feedback.hidden=!texto;}
 function badge(a){return el('span',STATUS[a.status]||'Não informada','in-badge in-status-'+a.status);}
 // Veículo da aula: o da própria aula ou o vinculado, só quando a aula aponta para ele.
 const veiculoDaAula=a=>a.veiculo||((a.veiculoId===estado.veiculo?.id)?estado.veiculo:null);
 function dadosAula(a){const unidade=obterUnidadeInstitucional(a.unidade),veiculo=veiculoDaAula(a);return [['Aluno',a.aluno.nome],['Data',data(a.inicio)],['Horário',periodo(a)],['Categoria',a.categoria+' — '+(NOMES_CATEGORIA[a.categoria]||'Categoria não informada')],[a.categoria==='D'?'Vínculo administrativo':'Unidade',unidade?.nome||a.unidade],...(a.categoria==='B'?[['Tipo de carro',nomeCambio(a.tipoCambio)]]:[]),['Local',localDaReservaOperacional(a)?.nome],['Endereço',localDaReservaOperacional(a)?.endereco||a.endereco||unidade?.enderecoCompleto,true],['Instrutor',a.instrutor?.nome||(a.instrutorId===estado.instrutor.id?estado.instrutor.nome:null)],['Veículo',veiculo?.modelo],['Placa'+(servico.demonstracao?' de demonstração':''),veiculo?.placa],['Situação',STATUS[a.status]],...(textoTipoAula(a)?[['Tipo da aula',textoTipoAula(a)]]:[])];}
 function dialogo(titulo,mensagem,origem){const d=el('dialog',null,'in-dialog');const tituloId='in-dialog-title-'+crypto.randomUUID();d.setAttribute('aria-labelledby',tituloId);const header=el('header'),h=el('h2',titulo);h.id=tituloId;h.tabIndex=-1;header.append(icone('info'),h);d.append(header,el('p',mensagem));d.onclose=()=>{d.remove();if(document.querySelector('dialog[open]'))return;if(origem?.isConnected)origem.focus();else document.querySelector('.in-header h1')?.focus({preventScroll:true});};document.body.append(d);return d;}
 function detalhes(a,origem,somenteLeitura=false){
  const d=dialogo('Detalhes da aula',servico.demonstracao?'Registro de demonstração local · Sem conexão com a API.':'Confira os dados e as alterações registradas.',origem);d.classList.add('in-lesson-dialog');
  const fechar=botao('×',()=>d.close(),'in-icon-button in-dialog-close');fechar.setAttribute('aria-label','Fechar detalhes da aula');d.querySelector('header').append(fechar);
  const corpo=el('div',null,'in-lesson-content'),identidade=el('div',null,'in-lesson-head');identidade.append(el('strong',a.aluno.nome),badge(a));corpo.append(identidade,el('h3','Informações da aula'));
  const camposDaAula=dadosAula(a).filter(([titulo])=>!['Aluno','Local','Endereço','Situação'].includes(titulo));corpo.append(campos(camposDaAula));
  const local=el('section',null,'in-lesson-location');local.append(el('h3','Local da aula'),localDaReserva(a));corpo.append(local);
  if(a.duracaoAnterior)corpo.append(el('p','Registro anterior: o horário de término original foi preservado. Novas aulas têm duração de 50 minutos.','in-register-note'));
  const eventos=el('section',null,'in-events');eventos.append(el('h3','Histórico'));for(const e of a.historico||[]){const texto=e.acao==='cenario_demonstracao'?'Cenário de demonstração':STATUS[e.status]||e.descricao||'Atualização';eventos.append(el('p',texto+' · '+data(e.em)+' às '+hora(e.em)));}if(!(a.historico||[]).length)eventos.append(el('p','Sem informações adicionais.'));corpo.append(eventos);d.append(corpo);
  const f=el('footer',null,'in-lesson-result');
  if(a.status===1&&!somenteLeitura){
   f.append(el('h3','Registrar resultado da aula'));const permitido=podeRegistrar(a,estado.instrutor.id);if(!permitido)f.append(el('p','O registro estará disponível quando a aula confirmada começar.','in-register-note'));
   const acoes=el('div',null,'in-result-actions');for(const [status,texto] of [[5,'Aluno presente'],[6,'Aluno faltou']]){const b=botao(texto,()=>{d.close();confirmar(a,status,origem,()=>detalhes(estado.aulas.find(item=>item.id===a.id)||a,origem,somenteLeitura));},status===5?'in-button in-primary':'in-button');const icon=icone(status===5?'check':'info');if(status===6)icon.innerHTML='<path d="m6 6 12 12M6 18 18 6"/>';b.prepend(icon);b.dataset.registrar=status;b.disabled=!permitido;acoes.append(b);}f.append(acoes);
  }else f.append(el('p',somenteLeitura==='consulta'?'Consulta do histórico. O registro de presença e falta é feito em Minha agenda.':somenteLeitura?'Registro inconsistente, disponível para consulta. A correção exige autorização.':'Resultado encerrado. Alterações exigem um procedimento de correção autorizado.','in-register-note'));
  d.append(f);d.showModal();d.querySelector('h2').focus();
 }
 function confirmar(a,status,origem,aoCancelar){
  // 14/12/2026 (pedido do usuário): na última aula do aluno, a presença só vai com a avaliação final.
  if(status===5&&a.ultimaAula){abrirAvaliacaoFinal({aula:a,origem,aoCancelar,enviar:async avaliacao=>{estado=await servico.registrar(a.id,5,avaliacao);agendaAtual=await carregarAgenda();render();avisar('Presença e avaliação final registradas.');}});return;}
  const realizada=status===5,d=dialogo(realizada?'Confirmar presença':'Confirmar falta',`Você confirma que o aluno ${a.aluno.nome} ${realizada?'compareceu e realizou a aula':'não compareceu à aula'} do dia ${data(a.inicio)}, às ${hora(a.inicio)}?`,origem);d.classList.add('in-result-dialog');let concluida=false;
  const fechar=d.onclose;d.onclose=()=>{fechar();if(!concluida)aoCancelar?.();};
  const erro=el('p');erro.setAttribute('role','alert');const f=el('footer'),voltar=botao('Cancelar',()=>d.close()),ok=botao(realizada?'Confirmar presença':'Confirmar falta',async()=>{
   if(ok.disabled)return;ok.disabled=true;voltar.disabled=true;d.setAttribute('aria-busy','true');
   try{estado=await servico.registrar(a.id,status);agendaAtual=await carregarAgenda();concluida=true;d.close();render();avisar(realizada?'Aula registrada como realizada.':'Falta do aluno registrada.');}catch(e){erro.textContent=e.message;ok.disabled=false;voltar.disabled=false;}finally{d.removeAttribute('aria-busy');}
  },'in-button in-primary');ok.dataset.confirmar=status;f.append(voltar,ok);d.append(erro,f);d.oncancel=e=>{if(ok.disabled)e.preventDefault();};d.showModal();d.querySelector('h2').focus();
 }
 function linha(a,acoes=true){const n=el('article',null,'in-row');n.dataset.aula=a.id;n.append(el('p',periodo(a),'in-row-time'));const texto=el('div'),nomeLinha=el('strong',a.aluno.nome),seloLinha=seloTipoAula(a);if(seloLinha)nomeLinha.append(' ',seloLinha);if(a.ultimaAula&&a.status===1)nomeLinha.append(' ',el('span','Última aula','in-badge in-ultima-aula'));texto.append(nomeLinha,el('p','Categoria '+a.categoria+' · '+(obterUnidadeInstitucional(a.unidade)?.nome||a.unidade)));if(acoes)texto.append(el('small',nomeDoVeiculo((a.veiculo||estado.veiculo).modelo,(a.veiculo||estado.veiculo).placa)));n.append(texto,badge(a));const controles=el('div',null,'in-row-actions');const ver=botao('Ver detalhes',()=>detalhes(a,ver,secao==='historico'?'consulta':false));controles.append(ver);
 if(acoes&&a.status===1){for(const [status,texto] of [[5,'Aula realizada'],[6,'Aluno faltou']]){const b=botao(texto,()=>confirmar(a,status,b));b.dataset.registrar=status;b.disabled=!podeRegistrar(a,estado.instrutor.id);if(b.disabled)b.title='Disponível quando a aula confirmada já tiver começado.';controles.append(b);}}
 n.append(controles);return n;}
 function lista(aulas,acoes=true){const l=el('div',null,'in-list');for(const a of aulas)l.append(linha(a,acoes));if(!aulas.length)l.append(el('p','Nenhuma aula neste período.','in-empty'));return l;}
 // 06/12/2026 (indicadores): o bloco do Início com as aulas sem presença marcada e os 3 números do mês (tela em
 // indicadoresInstrutor.js). Montado uma vez e reaproveitado a cada desenho do Início (o atualizar() redesenha a cada 15 s
 // e depois de marcar presença ou falta); a tela decide quando reler (redesenhar). Sem a rota na API, o bloco some.
 let blocoIndicadores=null,controleIndicadores=null;
 // 15/12/2026 (pedido do João: o clique leva direto ao lugar): com aulaId, a agenda do dia abre com a aula escolhida (o
 // quadro da direita, com "Aula realizada" e "Aluno faltou"). abrirHistorico abre o Histórico já na aba, no período e na
 // situação pedidos (pedidoHistorico, historico.js); o pushState não dispara o hashchange, que voltaria a aba para "dia".
 // Revisão (15/12/2026): a agenda abre rolada até o cabeçalho do dia (ou até a aula escolhida) e o foco vai para o
 // título da página ou para a aula; antes, o clique largava o foco no body e a tela no scroll do Início.
 async function abrirAgendaNoDia(dia,{aulaId}={}){secao='agenda';if(location.hash!=='#agenda')history.pushState(null,'','#agenda');await irParaDia(dia);if(aulaId!=null&&escolherNaAgenda(aulaId))return;rolarAte(conteudo.querySelector('.in-agenda'));h1.focus({preventScroll:true});}
 function escolherNaAgenda(aulaId){const aula=conteudo.querySelector('.in-agenda-side')?(agendaVisivel().aulas||[]).find(a=>mesmoId(a.id,aulaId)):null;if(!aula)return false;escolher(aula);
  const t=conteudo.querySelector('#in-agenda-proxima h3');if(t){t.tabIndex=-1;t.focus({preventScroll:true});}else h1.focus({preventScroll:true});return true;}
 function abrirHistorico(opcoes={}){const p=pedidoHistorico(opcoes,{hoje:hojeBrasil(),aulas:estado.aulas,instrutorId:estado.instrutor?.id});filtro=p.filtro;Object.assign(consultaHistorico,p.consulta);secao='historico';if(location.hash!=='#historico')history.pushState(null,'','#historico');render(true);rolarAte(conteudo.querySelector('.in-history-card'));return true;}
 const idas={abrirAgendaNoDia,abrirHistorico,hoje:hojeBrasil};
 function indicadoresDoInicio(){
  if(!servico.indicadores)return null;
  if(!blocoIndicadores){blocoIndicadores=el('section',null,'in-indicadores');blocoIndicadores.dataset.inIndicadores='';
   montarIndicadoresInstrutor(blocoIndicadores,{servico,estado:()=>estado,linha,abrirAgendaNoDia,abrirHistorico,avisar,aoLer:acertarMetricas}).then(c=>{controleIndicadores=c;},()=>{blocoIndicadores.hidden=true;acertarMetricas();});}
  else controleIndicadores?.redesenhar?.();
  return blocoIndicadores;
 }
 // 07/12/2026 (indicadores): "Realizadas no mês" é a mesma conta do "Aulas dadas" do bloco (as aulas realizadas do
 // instrutor, em todas as autoescolas, do dia 1º até agora). Ele sai do Início só com o "Neste mês" do bloco na tela: a
 // leitura pronta (ou relendo, com os números de antes). Na 1ª leitura, sem a rota na API ou com erro, o 4º card fica.
 function mesNoBloco(){const raiz=blocoIndicadores&&!blocoIndicadores.hidden?blocoIndicadores.querySelector('[data-ind]'):null;return !!raiz&&['pronto','carregando'].includes(raiz.dataset.indEstado)&&!!raiz.querySelector('[data-ind-secao="mes"]');}
 function metricasDoInicio(resumo){
  const comBloco=mesNoBloco(),metricas=el('div',null,'in-metrics'),numeros=[['Agendadas hoje',resumo.agendadas,'agendadas'],['Realizadas hoje',resumo.realizadas,'realizadas'],['Faltas hoje',resumo.faltas,'faltas'],...(comBloco?[]:[['Realizadas no mês',resumo.realizadasMes,'realizadas-mes']])];
  if(comBloco)metricas.classList.add('in-metrics-3');
  for(const [texto,n,atributo] of numeros){const c=el('article',null,'in-card in-metric'),valor=el('strong',String(n));valor.dataset.metrica=atributo;c.append(el('span',texto),valor);metricas.append(ligarMetrica(c,atributo,idas));}
  return metricas;
 }
 // Fim de cada leitura do bloco (pronta, sem rota, erro ou "Tentar novamente"): com o Início na tela, troca só os números
 // do dia quando o 4º card mudou (sem esperar o próximo atualizar(), de 15 s).
 function acertarMetricas(){
  if(secao!=='inicio')return;const atual=conteudo.querySelector('.in-metrics');
  if(atual&&atual.classList.contains('in-metrics-3')!==mesNoBloco())atual.replaceWith(metricasDoInicio(resumoInstrutor(estado,estado.instrutor.id)));
 }
 function inicio(){
 const bloco=indicadoresDoInicio();if(bloco)conteudo.append(bloco);
 const resumo=resumoInstrutor(estado,estado.instrutor.id);
 conteudo.append(metricasDoInicio(resumo));
 const proxima=el('section',null,'in-card in-next-lesson');proxima.id='in-proxima';proxima.append(el('h2','Próxima aula'));
 if(resumo.proxima){const a=resumo.proxima,h=el('div',null,'in-lesson-head');h.append(el('strong',a.aluno.nome),badge(a));proxima.append(h,campos(dadosAula(a).filter(([campo])=>!['Aluno','Situação','Endereço','Instrutor'].includes(campo))));ligarProximaAula(proxima,a,idas);}
 else{proxima.classList.add('is-empty');proxima.append(el('p','Nenhuma outra aula confirmada hoje.','in-empty'));}
 conteudo.append(proxima,desempenho());
 }
 // Meu desempenho: indicadores e gráficos dos últimos 30 ou 90 dias com as aulas já carregadas.
 function desempenho(){
  const p=painelDesempenho(estado.aulas,estado.instrutor.id,diasDesempenho),bloco=el('section',null,'in-performance'),topo=el('div',null,'in-performance-head'),titulo=el('h2','Meu desempenho'),filtros=el('div',null,'in-segmented');bloco.setAttribute('aria-labelledby','in-performance-title');titulo.id='in-performance-title';filtros.setAttribute('role','group');filtros.setAttribute('aria-label','Período do desempenho');
  for(const n of [30,90]){const b=botao(n+' dias',()=>{if(diasDesempenho===n)return;diasDesempenho=n;dica.hidden=true;const novo=desempenho();bloco.replaceWith(novo);novo.querySelector('[data-dias="'+n+'"]').focus();},'');b.dataset.dias=n;b.setAttribute('aria-pressed',String(diasDesempenho===n));filtros.append(b);}
  topo.append(titulo,filtros);const kpis=el('div',null,'in-kpis');
  function kpi(texto,valor,detalhe,chave){const c=el('article',null,'in-card in-kpi'),v=el('strong',valor),d=el('small',detalhe);v.dataset.desempenho=chave;c.append(el('span',texto),v,d);kpis.append(c);return c;}
  const presenca=kpi('Presença dos alunos',p.presenca==null?'—':p.presenca+'%',p.presenca==null?'Sem registros no período':contar(p.realizadas,'realizada')+' · '+contar(p.faltas,'falta'),'presenca');
  if(p.presenca!=null){const m=el('div',null,'in-meter'),i=el('i');m.setAttribute('aria-hidden','true');i.style.width=p.presenca+'%';m.append(i);presenca.append(m);}
  kpi('Aulas realizadas',String(p.realizadas),'Média de '+p.mediaSemana.toLocaleString('pt-BR')+' por semana','realizadas');
  const pendente=kpi('Aguardando registro',String(p.aguardandoRegistro),p.aguardandoRegistro?'Aulas passadas sem realizada ou falta':'Nenhuma aula pendente','aguardando');if(p.aguardandoRegistro)pendente.querySelector('small').prepend(icone('info'));
  ligarDesempenho(kpis,p,idas);
  const graficos=el('div',null,'in-charts');
  function cartao(titulo,texto,corpo){const c=el('section',null,'in-card in-chart');c.append(el('h3',titulo),el('p',texto,'in-chart-hint'),corpo);graficos.append(c);}
  // 18/11/2026 (tarefa 8): as avaliações saíram do painel do instrutor (só Gerência e Master); volta "Aulas por semana".
  // Rodada da agIA (#25 b): as avaliações voltam, por ciclo fechado e sem o nome do aluno, abaixo de "Aulas por semana".
  cartao('Aulas por semana','Realizadas e faltas dos alunos',graficoSemanas(p.semanas));
  graficos.append(cartaoAvaliacoes(servico));
  bloco.append(topo,kpis,graficos);return bloco;
 }
 // Barras empilhadas (realizadas embaixo, faltas em cima) redesenhadas na largura real, sem texto escalado.
 function graficoSemanas(semanas){
  if(!semanas.some(s=>s.realizadas+s.faltas))return el('p','Sem aulas registradas no período.','in-chart-empty');
  const caixa=el('div'),legenda=el('div',null,'in-legend');for(const [texto,classe] of [['Realizadas','in-serie-real'],['Faltas','in-serie-falta']]){const s=el('span',texto);s.prepend(el('i',null,classe));legenda.append(s);}
  const nomeSemana=s=>'Semana de '+s.rotulo+(s.desde?' (contada desde '+s.desde+')':''),ticks=escalaEixo(Math.max(...semanas.map(s=>s.realizadas+s.faltas))),maximo=ticks.at(-1),H=170,L=26,B=146,T=8,y=v=>B-(B-T)*v/maximo;
  const svg=svgEl('svg',{class:'in-chart-svg',role:'img','aria-label':'Aulas por semana. '+semanas.map(s=>nomeSemana(s)+': '+contar(s.realizadas,'realizada')+' e '+contar(s.faltas,'falta')).join('; ')});let W=520,sumir=0;
  function desenhar(nova){W=nova;svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.replaceChildren();const bw=(W-L)/semanas.length,salto=Math.max(1,Math.ceil(40/bw));
   for(const v of ticks)svg.append(svgEl('line',{x1:L,x2:W,y1:y(v),y2:y(v),class:'in-grid-line'}),svgEl('text',{x:L-6,y:y(v)+4,'text-anchor':'end'},String(v)));
   semanas.forEach((s,i)=>{const g=svgEl('g'),w=Math.min(28,bw*.6),x=L+i*bw+(bw-w)/2,hr=B-y(s.realizadas),hf=B-y(s.faltas);
    if(s.realizadas)g.append(svgEl('rect',{x,y:B-hr,width:w,height:hr,rx:3,class:'in-serie-real'}));
    if(s.faltas)g.append(svgEl('rect',{x,y:B-hr-hf-(s.realizadas?2:0),width:w,height:hf,rx:3,class:'in-serie-falta'}));
    svg.append(g);ligarSemana(g,s,{x:L+i*bw,y:T,largura:bw,altura:B-T},idas);
    if((semanas.length-1-i)%salto===0)svg.append(svgEl('text',{x:x+w/2,y:B+16,'text-anchor':'middle'},s.rotulo));});}
  // A semana sai da posição x do ponteiro no svg inteiro: o dedo desliza sobre as barras estreitas sem precisar acertar cada uma.
  function mostrar(e){const r=svg.getBoundingClientRect();if(!r.width)return;const i=Math.floor(((e.clientX-r.left)*W/r.width-L)/((W-L)/semanas.length));if(i<0||i>=semanas.length){dica.hidden=true;return;}const s=semanas[i];dica.replaceChildren(el('strong',nomeSemana(s)),el('span',contar(s.realizadas,'realizada')+' · '+contar(s.faltas,'falta')));posicionarDica(e);clearTimeout(sumir);if(e.pointerType!=='mouse')sumir=setTimeout(()=>{dica.hidden=true;},2500);}
  svg.addEventListener('pointerdown',mostrar);svg.addEventListener('pointermove',mostrar);svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')dica.hidden=true;});svg.addEventListener('pointercancel',()=>{dica.hidden=true;});
  desenhar(520);let largura=0;if(globalThis.ResizeObserver){const ro=new ResizeObserver(([e])=>{if(!svg.isConnected){ro.disconnect();return;}const w=Math.round(e.contentRect.width);if(w&&w!==largura){largura=w;desenhar(w);}});ro.observe(svg);}
  caixa.append(legenda,svg);return caixa;
 }
 // 16/11/2026 (pedido do usuário): com uma moto em "Veículo de hoje", a agenda é a dessa moto. O instrutor atende as duas
 // motos no mesmo horário; as aulas de moto da outra ficam fora (com o aviso de quantas são) e as de carro e ônibus ficam.
 // 17/11/2026 (pedido do usuário): o instrutor escolhe um dia anterior da agenda (nunca um dia que vai vir) para
 // registrar presença ou falta que ficou pendente. diaAgenda null = hoje. 2ª rodada (pedido do usuário): a moto escolhida
 // vale também no dia anterior (um aluno por horário); para ver a outra moto, troca em Veículo de hoje.
 let diaAgenda=null;
 const carregarAgenda=()=>servico.agendaHoje(diaAgenda||undefined);
 const somarDias=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
 async function irParaDia(d){const hoje=hojeBrasil();if(!d||d>hoje)d=hoje;diaAgenda=d===hoje?null:d;aulaEscolhida=null;try{agendaAtual=await carregarAgenda();}catch(e){avisar(e.message);}render();}
 function navegadorDeDia(){const hoje=hojeBrasil(),atual=diaAgenda||hoje,nav=el('div',null,'in-agenda-dias');nav.dataset.agendaDias='';
  const antes=botao('‹ Dia anterior',()=>irParaDia(somarDias(atual,-1)),'in-button in-agenda-dia-btn');
  const campo=el('input');campo.type='date';campo.max=hoje;campo.value=atual;campo.className='in-agenda-dia-campo';campo.setAttribute('aria-label','Dia da agenda');campo.onchange=()=>irParaDia(campo.value);
  const depois=botao('Próximo dia ›',()=>irParaDia(somarDias(atual,1)),'in-button in-agenda-dia-btn');depois.disabled=atual>=hoje;
  const voltar=botao('Hoje',()=>irParaDia(hoje),'in-button in-agenda-dia-btn');voltar.hidden=atual>=hoje;
  nav.append(antes,campo,depois,voltar);return nav;}
 function motoDeHoje(){const id=veiculoHoje?.veiculoId;if(!id||agendaAtual.erro)return null;return veiculoHoje.categoria==='A'||(agendaAtual.aulas||[]).some(a=>a.veiculoId===id&&a.categoria==='A')?id:null;}
 function agendaVisivel(){const moto=motoDeHoje();if(!moto)return {...agendaAtual,moto:null,outraMoto:0};const daAgenda=a=>a.categoria!=='A'||a.veiculoId===moto;
  return {...agendaAtual,moto,aulas:agendaAtual.aulas.filter(daAgenda),inconsistencias:(agendaAtual.inconsistencias||[]).filter(daAgenda),outraMoto:agendaAtual.aulas.filter(a=>!daAgenda(a)&&aulaAtiva(a)).length};}
 // O quadro de presença e falta aparece só depois do clique no nome do aluno (16/11/2026, pedido do usuário).
 function escolher(aula){aulaEscolhida=aula.id;const velho=conteudo.querySelector('.in-agenda-side');if(!velho){render();return;}const novo=ladoDaAgenda(agendaVisivel());velho.replaceWith(novo);
  for(const b of conteudo.querySelectorAll('.in-agenda [data-aula]')){if(b.dataset.aula===String(aula.id))b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');}
  novo.querySelector('#in-agenda-proxima')?.scrollIntoView({block:'nearest',behavior:'smooth'});}
 // 17/11/2026 (pedido do usuário): clicar fora da aula (e fora do quadro da direita e das janelas) tira a seleção do horário.
 document.addEventListener('pointerdown',e=>{if(!aulaEscolhida||secao!=='agenda')return;if(e.target?.closest?.('.in-agenda-lesson,.in-agenda-side,dialog'))return;
  aulaEscolhida=null;for(const b of conteudo.querySelectorAll('.in-agenda [aria-current]'))b.removeAttribute('aria-current');
  const velho=conteudo.querySelector('.in-agenda-side');if(velho)velho.replaceWith(ladoDaAgenda(agendaVisivel()));},{signal});
 function agenda(){
 if(agendaAtual.erro){conteudo.append(el('p',agendaAtual.erro,'in-empty'));return;}
 if(!diaAgenda&&!veiculoHoje?.veiculoId&&temVeiculos&&servico.veiculosDoDia){
  const aviso=el('section',null,'in-agenda in-agenda-sem-veiculo');aviso.dataset.agendaSemVeiculo='';
  const escolher=botao('Escolher veículo',()=>seletorVeiculo.click(),'in-button in-primary');
  aviso.append(icone('car'),el('h2','Escolha o veículo de hoje'),el('p','A sua agenda aparece depois que você escolher o veículo que vai usar hoje (com o checklist do início do dia, se for a primeira vez com a placa).','muted'),escolher,navegadorDeDia());
  // 24/11/2026: no dia da prova, a lista dos alunos aparece mesmo sem o veículo escolhido (o instrutor escalado vai para a
  // prova e marca ali o resultado).
  conteudo.append(aviso,secaoProvasDoDia(servico,hojeBrasil()));return;}
 const vista=agendaVisivel(),{dia,agora,fechamento,faixas,periodoExibicao,aulas,inconsistencias}=vista;
 const layout=el('div',null,'in-agenda-layout'),card=el('section',null,'in-agenda'),toolbar=el('div',null,'in-agenda-toolbar');card.setAttribute('aria-label','Agenda de hoje do Instrutor');
 const diaExtenso=new Date(dia+'T12:00:00-03:00').toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',weekday:'long',day:'2-digit',month:'long',year:'numeric'});
 // 17/11/2026 (pedido do usuário): cabeçalho do dia organizado: o dia da semana em cima, a data em destaque e, abaixo,
 // selos com as aulas, o expediente e a moto da agenda; o aviso da outra moto numa linha própria.
 const titulo=el('div',null,'in-agenda-date in-agenda-cabecalho');const ativas=aulas.filter(aulaAtiva).length;
 const [semana,...resto]=diaExtenso.split(', ');titulo.append(el('span',semana.charAt(0).toUpperCase()+semana.slice(1),'in-agenda-semana'),el('h2',resto.join(', ')||diaExtenso));
 const selo=(texto,classe='')=>el('span',texto,'in-agenda-selo'+(classe?' '+classe:''));const selos=el('div',null,'in-agenda-selos');
 // 2ª rodada (pedido do usuário): os selos no mesmo padrão, sem ícone.
 selos.append(selo(ativas?contar(ativas,'aula'):'Nenhuma aula'),selo(faixas.length?'Expediente '+periodoExibicao.replace(' — ',' às '):'Sem expediente'));
 if(vista.moto)selos.append(selo('Moto '+(veiculoHoje.placa||'escolhida')));
 titulo.append(selos);if(vista.moto&&vista.outraMoto)titulo.append(el('p','A outra moto tem '+contar(vista.outraMoto,'aula')+' hoje. Para ver, troque em Veículo de hoje.','in-agenda-outra-moto'));
 if(diaAgenda)titulo.append(el('p','Dia anterior: registre aqui a presença ou a falta que ficou pendente.','in-agenda-outra-moto'));
 titulo.append(navegadorDeDia());titulo.title='Horários de Brasília';titulo.setAttribute('aria-live','polite');toolbar.append(titulo);
 if(servico.vincularCadastro){const label=el('label','Cadastro local de teste','in-cadastro-label'),select=el('select');select.setAttribute('aria-label','Cadastro do instrutor no ambiente local');const atual=servico.vinculoAtual();const original=el('option','Cadastro original preservado');original.value='cenario';select.append(original);const grupos={aluno:el('optgroup'),operador:el('optgroup')};grupos.aluno.label='Aluno';grupos.operador.label='Operador';for(const c of cadastros){const o=el('option',c.nome+' · '+c.unidade);o.value=JSON.stringify([c.origem,c.id]);grupos[c.origem==='aluno'?'aluno':'operador'].append(o);}for(const g of Object.values(grupos))if(g.children.length)select.append(g);select.value=atual.origem==='cenario'?'cenario':JSON.stringify([atual.origem,atual.id]);select.onchange=async()=>{select.disabled=true;try{await servico.vincularCadastro(select.value);estado=await servico.dados();agendaAtual=await servico.agendaHoje();render();}catch(e){avisar(e.message);select.disabled=false;}};label.append(select);toolbar.append(label);}
 card.append(toolbar);
 function bloco(aula,somenteLeitura=false){const abrir=botao('',()=>somenteLeitura?detalhes(aula,abrir,true):escolher(aula),'in-agenda-lesson');abrir.dataset.aula=aula.id;abrir.dataset.status=aula.status;if(!somenteLeitura&&aula.id===aulaEscolhida)abrir.setAttribute('aria-current','true');abrir.setAttribute('aria-label',aula.aluno.nome+', '+periodo(aula)+', Categoria '+aula.categoria+', '+STATUS[aula.status]+'. Abrir detalhes');const corpo=el('div',null,'in-agenda-body');/* 24/11/2026 (pedido do usuário): o tipo da aula em toda aula da agenda; a reposição de atestado em destaque. */const nomeAluno=el('strong',aula.aluno.nome),selo=seloTipoAula(aula);if(selo){nomeAluno.append(' ',selo);abrir.setAttribute('aria-label',abrir.getAttribute('aria-label').replace('. Abrir detalhes',', '+textoTipoAula(aula)+'. Abrir detalhes'));}if(tipoDaAula(aula)?.id===REPOSICAO_ATESTADO)abrir.classList.add('in-agenda-reposicao');/* 14/12/2026: a última aula do aluno (a presença abre a avaliação final). */if(aula.ultimaAula&&aula.status===1){nomeAluno.append(' ',el('span','Última aula','in-badge in-ultima-aula'));abrir.setAttribute('aria-label',abrir.getAttribute('aria-label').replace('. Abrir detalhes',', última aula do aluno. Abrir detalhes'));}corpo.append(nomeAluno,el('span','Categoria '+aula.categoria+' · '+periodo(aula)+' · '+(localDaReservaOperacional(aula)?.nome||obterUnidadeInstitucional(aula.unidade)?.nome||aula.unidade),'in-agenda-meta'));abrir.append(corpo,badge(aula),icone('right'));return abrir;}
 function conferir(grupo,titulo,origem){const d=dialogo(titulo,'Dados originais preservados. Selecione um registro para consultar os detalhes.',origem);for(const aula of grupo){const b=bloco(aula,inconsistencias.includes(aula));b.onclick=()=>{d.close();d.remove();if(inconsistencias.includes(aula))detalhes(aula,origem,true);else escolher(aula);};d.append(b);}d.classList.add('in-review-dialog');const f=el('footer');f.append(botao('Fechar',()=>d.close()));d.append(f);d.showModal();}
 if(fechamento)card.append(el('div','Hoje não há expediente. '+fechamento+'.','in-empty'));
 else{
 const grade=el('div',null,'in-timeline');grade.setAttribute('aria-label','Expediente de hoje. Faixas vazias não indicam disponibilidade para agendamento.');
 for(const item of agruparFaixas(faixas,aulas)){const linha=el('div',null,'in-time-slot'),varias=item.faixas.length>1;linha.dataset.horario=item.inicio;if(varias)linha.dataset.ate=item.ate;const tempo=el('time',item.inicio,'in-slot-time');tempo.dateTime=dia+'T'+item.inicio+':00-03:00';const conteudoFaixa=el('div',null,'in-slot-content');
 // 17/11/2026 (pedido do usuário): como na agenda da Recepção, o almoço é a célula toda cinza com "Horário de almoço".
 if(item.tipo==='pausa'){const almoco=/almo[çc]o/i.test(item.motivo||'')&&!/não configurado/i.test(item.motivo||''),motivo=almoco?'Horário de almoço':item.motivo||'Fora do expediente';linha.classList.add('in-blocked');if(almoco)linha.classList.add('in-almoco');conteudoFaixa.setAttribute('aria-label',motivo+(varias?' até '+item.ate:''));conteudoFaixa.append(el('small',motivo+(varias?' · até '+item.ate:'')));}
 // 18/11/2026 (tarefa 12): a faixa vaga que já passou fica inativa (apagada, sem texto), só com a dica no title.
 else if(item.tipo==='livre'&&(dia<agora.slice(0,10)||(dia===agora.slice(0,10)&&agora.slice(11,16)>=item.fim))){linha.classList.add('in-free','in-inativo');linha.title='Horário passado';linha.dataset.inativo='';conteudoFaixa.setAttribute('aria-label','Horário passado');}
 else if(item.tipo==='livre'){linha.classList.add('in-free');conteudoFaixa.append(el('small','Sem aluno nesse horário'+(varias?' · até '+item.ate:'')));}
 else{const grupo=item.aulas;if(grupo.length===1)conteudoFaixa.append(bloco(grupo[0]));else{const ver=botao(grupo.length+' registros neste horário',()=>conferir(grupo,'Registros do horário '+item.inicio,ver),'in-agenda-lesson');conteudoFaixa.append(ver);}linha.classList.add('has-lessons');}
 if(agora.slice(0,10)===dia&&agora.slice(11,16)>=item.inicio&&agora.slice(11,16)<item.fim){linha.classList.add('in-current');tempo.setAttribute('aria-label','Faixa atual de Brasília: '+item.inicio);}
 linha.append(tempo,conteudoFaixa);grade.append(linha);}
 // 07/12/2026 (rodada da agIA, seção 4): a legenda dos tipos de aula, fechada, abaixo da agenda.
 card.append(grade,legendaTiposAula({classe:'in-tipos-legenda'}));
 }
 if(inconsistencias.length){const ver=botao('Conferir '+inconsistencias.length+' registro(s) preservado(s) com pendência de horário',()=>conferir(inconsistencias,'Conferência de registros preservados',ver),'in-review-records');ver.dataset.revisar='true';card.append(ver);}
 card.append(secaoProvasDoDia(servico,dia));
 layout.append(card,ladoDaAgenda(vista));conteudo.append(layout);
 }
 // Coluna da direita: resumo do dia, aula a registrar (mesmo fluxo de confirmar) e contagem da semana.
 function ladoDaAgenda(vista=agendaVisivel()){
  const lado=el('div',null,'in-agenda-side'),r=resumoDoDia(vista),resumo=el('section',null,'in-card in-side-card'),numeros=el('div',null,'in-day-stats');resumo.setAttribute('aria-label','Resumo do dia');resumo.append(el('h3','Resumo do dia'));
  for(const [texto,valor,chave] of [['Aulas',String(r.aulas),'aulas'],['Realizadas',String(r.realizadas),'realizadas'],['Livres',r.horasLivres+' h','livres']]){const d=el('div'),v=el('strong',valor);v.dataset.resumo=chave;d.append(el('span',texto),v);numeros.append(d);}resumo.append(numeros);
  const a=vista.aulas.find(x=>x.id===aulaEscolhida)||null,proxima=el('section',null,'in-card in-side-card');proxima.id='in-agenda-proxima';
  if(a){const veiculo=veiculoDaAula(a),agora=Date.now();proxima.append(el('h3',(a.status!==1?(STATUS[a.status]||'Aula'):Date.parse(a.inicio)>agora?'Aula agendada':Date.parse(a.fim)>agora?'Aula em andamento':'Aguardando registro')+' · '+hora(a.inicio)),campos([['Aluno',a.aluno.nome],['Categoria',a.categoria+' · '+(NOMES_CATEGORIA[a.categoria]||'Não informada')],['Veículo',veiculo?.modelo?nomeDoVeiculo(veiculo.modelo,veiculo.placa):null,true],['Local',localDaReservaOperacional(a)?.nome||obterUnidadeInstitucional(a.unidade)?.nome||a.unidade],...(textoTipoAula(a)?[['Tipo',textoTipoAula(a)+(a.reposicao?.aulaOrigemInicio?' (repõe a aula de '+String(a.reposicao.aulaOrigemInicio).slice(8,10)+'/'+String(a.reposicao.aulaOrigemInicio).slice(5,7)+' às '+String(a.reposicao.aulaOrigemInicio).slice(11,16)+')':''),true]]:[])]));
   // O motivo do bloqueio fica visível (no toque o title não aparece) e ligado aos botões por aria-describedby.
   const acoes=el('div',null,'in-side-actions'),motivo='Disponível quando a aula confirmada já tiver começado.';let bloqueado=false;for(const [status,texto] of (a.status===1?[[5,'Aula realizada'],[6,'Aluno faltou']]:[])){const b=botao(texto,()=>confirmar(a,status,b),status===5?'in-button in-primary':'in-button');b.dataset.registrarProxima=status;b.disabled=!podeRegistrar(a,estado.instrutor.id);if(b.disabled){b.title=motivo;b.setAttribute('aria-describedby','in-proxima-aviso');bloqueado=true;}acoes.append(b);}
   if(bloqueado){const aviso=el('small',motivo,'in-side-empty in-side-hint');aviso.id='in-proxima-aviso';acoes.append(aviso);}
   const ver=botao('Ver detalhes',()=>detalhes(a,ver),'in-link-button');acoes.append(ver);proxima.append(acoes);}
  
  const semana=el('section',null,'in-card in-side-card'),dias=el('ol',null,'in-week');semana.append(el('h3','Esta semana'));
  for(const d of aulasDaSemana(estado.aulas,estado.instrutor.id,new Date(agendaAtual.dia+'T12:00:00-03:00'))){const li=el('li');li.setAttribute('aria-label',d.rotulo+' '+formatarData(d.dia)+': '+contar(d.total,'aula'));if(d.dia===agendaAtual.dia)li.setAttribute('aria-current','date');li.append(el('span',d.rotulo),el('strong',String(d.total)));dias.append(li);}
  semana.append(dias);lado.append(...(a?[resumo,proxima,semana]:[resumo,semana]));return lado;
 }
 function historico(){
 const mes=consultaHistorico.mes||hojeBrasil().slice(0,7),periodo=consultaHistorico.periodo||periodoMensal(mes),card=el('section',null,'in-card in-history-card');
 const abas=el('div',null,'in-history-tabs');abas.setAttribute('role','tablist');abas.setAttribute('aria-label','Consultas do Histórico');
 const opcoes=[['dia','Histórico do dia'],['5','Realizadas'],['6','Faltas'],['completo','Histórico completo'],['provas','Provas']];
 for(const [id,texto] of opcoes){const b=botao(texto,()=>{if(id==='completo'&&filtro!==id)Object.assign(consultaHistorico,{mes:null,periodo:null,aberto:false,inicio:'',fim:'',pagina:1,situacao:'todas'});filtro=id;render();conteudo.querySelector('[data-filter="'+id+'"]').focus({preventScroll:true});});b.dataset.filter=id;b.id='in-history-tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-selected',String(filtro===id));b.setAttribute('aria-controls','in-history-panel');b.tabIndex=filtro===id?0:-1;b.onkeydown=e=>{const indice=opcoes.findIndex(o=>o[0]===id),destino=e.key==='ArrowRight'?(indice+1)%opcoes.length:e.key==='ArrowLeft'?(indice+opcoes.length-1)%opcoes.length:e.key==='Home'?0:e.key==='End'?opcoes.length-1:null;if(destino!==null){e.preventDefault();conteudo.querySelector('[data-filter="'+opcoes[destino][0]+'"]').click();}};abas.append(b);}card.append(abas);
 const painel=el('div');painel.id='in-history-panel';painel.setAttribute('role','tabpanel');painel.setAttribute('aria-labelledby','in-history-tab-'+filtro);
 // 09/11/2026: a aba Provas (os alunos de prova com o veículo do instrutor: dia, mês ou todos).
 if(filtro==='provas'){painelProvasHistorico(painel,servico,{hoje:hojeBrasil(),estado:consultaHistorico});card.append(painel);conteudo.append(card);centralizar(abas,'[aria-selected=true]');return;}
 if(filtro==='completo'){
 const toolbar=el('div',null,'in-history-toolbar'),navegacao=el('div',null,'in-history-month');
 function escolherMes(valor,foco){consultaHistorico.mes=valor;consultaHistorico.pagina=1;consultaHistorico.periodo=null;consultaHistorico.aberto=false;render();conteudo.querySelector(foco)?.focus({preventScroll:true});}
 const anterior=botao('',()=>escolherMes(moverMes(mes,-1),'[data-mes=anterior]'),'in-icon-button');anterior.append(icone('left'));anterior.dataset.mes='anterior';anterior.setAttribute('aria-label','Mês anterior');anterior.disabled=mes==='1900-01';
 const proximo=botao('',()=>escolherMes(moverMes(mes,1),'[data-mes=proximo]'),'in-icon-button');proximo.append(icone('right'));proximo.dataset.mes='proximo';proximo.setAttribute('aria-label','Próximo mês');proximo.disabled=mes>=hojeBrasil().slice(0,7);
 const titulo=el('h2',consultaHistorico.periodo?'Consulta por período':new Date(mes+'-01T12:00:00Z').toLocaleDateString('pt-BR',{timeZone:'UTC',month:'long',year:'numeric'}));titulo.id='in-history-title';
 navegacao.setAttribute('role','group');navegacao.setAttribute('aria-label','Navegação mensal do Histórico');navegacao.append(el('span','Navegação mensal','in-history-month-label'),anterior,titulo,proximo);const acoes=el('div',null,'in-history-controls');
 const atual=botao('Voltar ao mês atual',()=>escolherMes(null,'[data-mes=atual]'));atual.dataset.mes='atual';
 const abrir=botao('Consultar período',()=>{consultaHistorico.aberto=!consultaHistorico.aberto;render();conteudo.querySelector(consultaHistorico.aberto?'#in-history-start':'[data-periodo]')?.focus({preventScroll:true});});abrir.dataset.periodo='true';abrir.setAttribute('aria-expanded',String(consultaHistorico.aberto));abrir.setAttribute('aria-controls','in-history-range');acoes.append(abrir,atual);toolbar.append(navegacao,acoes);painel.append(toolbar);
 const form=el('form',null,'in-history-range');form.id='in-history-range';form.hidden=!consultaHistorico.aberto;form.noValidate=true;
 for(const [id,titulo,chave,padrao] of [['in-history-start','Data inicial','inicio',periodo.inicio],['in-history-end','Data final','fim',periodo.fim>hojeBrasil()?hojeBrasil():periodo.fim]]){const label=el('label',titulo),input=el('input');input.type='date';input.id=id;input.min='1900-01-01';input.max=hojeBrasil();input.required=true;input.value=consultaHistorico[chave]||padrao;label.htmlFor=id;input.oninput=()=>{consultaHistorico[chave]=input.value;input.removeAttribute('aria-invalid');};label.append(input);form.append(label);}
 const consultar=el('button','Consultar','in-button in-primary');consultar.type='submit';const erro=el('p',null,'in-history-error');erro.id='in-history-error';erro.setAttribute('role','alert');erro.hidden=true;
 form.onsubmit=e=>{e.preventDefault();const inicio=form.querySelector('#in-history-start'),fim=form.querySelector('#in-history-end');try{const p=validarPeriodo(inicio.value,fim.value,hojeBrasil());consultaHistorico.inicio=p.inicio;consultaHistorico.fim=p.fim;consultaHistorico.periodo=p;consultaHistorico.pagina=1;render();conteudo.querySelector('#in-history-summary').focus({preventScroll:true});}catch(e){erro.textContent=e.message;erro.hidden=false;inicio.setAttribute('aria-describedby',erro.id);fim.setAttribute('aria-describedby',erro.id);fim.setAttribute('aria-invalid','true');}};
 form.append(consultar,erro);painel.append(form);
 }
 const resultado=consultarAbaHistorico(estado.aulas,estado.instrutor.id,filtro,{periodo,status:consultaHistorico.situacao});
 if(filtro==='completo'){
  const situacoes=el('div',null,'in-history-situations');situacoes.setAttribute('role','group');situacoes.setAttribute('aria-label','Filtrar registros por situação');
  // 15/12/2026 (pedido do João, revisão): "Realizadas e faltas" (a conta das barras e da presença do Início) só aparece
  // quando se chega por essas idas, como "Sem presença".
  const extras={pendentes:['pendentes','Sem presença'],registradas:['registradas','Realizadas e faltas']}[consultaHistorico.situacao];
  for(const [id,texto] of [['todas','Todas'],['5','Realizadas'],['6','Faltas'],['2','Canceladas'],...(extras?[extras]:[])]){const b=botao(texto+' ('+(id==='pendentes'?resultado.semPresenca:id==='registradas'?resultado.contagens[5]+resultado.contagens[6]:resultado.contagens[id])+')',()=>{consultaHistorico.situacao=id;consultaHistorico.pagina=1;render();conteudo.querySelector('[data-situacao="'+id+'"]').focus({preventScroll:true});});b.dataset.situacao=id;b.setAttribute('aria-pressed',String(consultaHistorico.situacao===id));situacoes.append(b);}painel.append(situacoes);
 }
 let exibicao=resultado;
 if(filtro==='completo'){const chave=estado.instrutor.id+'|'+periodo.inicio+'|'+periodo.fim+'|'+consultaHistorico.situacao;if(consultaHistorico.chavePagina!==chave){consultaHistorico.pagina=1;consultaHistorico.chavePagina=chave;}exibicao=paginarHistorico(resultado,consultaHistorico.pagina);consultaHistorico.pagina=exibicao.pagina;}
 const descricao=filtro==='completo'?'Período exibido: '+formatarData(resultado.inicio)+' a '+formatarData(resultado.fim):filtro==='dia'?'Histórico de hoje · '+formatarData(hojeBrasil()):filtro==='5'?'Todas as aulas realizadas':'Todas as faltas registradas';
 const resumo=el('p',descricao+' · '+resultado.total+' registro(s)','in-history-summary');resumo.id='in-history-summary';resumo.tabIndex=-1;resumo.setAttribute('role','status');painel.append(resumo);
 const resultados=el('div');resultados.id='in-history-results';resultados.tabIndex=-1;resultados.setAttribute('role','region');resultados.setAttribute('aria-label','Aulas encontradas');painel.append(resultados);
 if(!resultado.total)resultados.append(el('p',filtro==='completo'?({'5':'Nenhuma aula realizada neste período.','6':'Nenhuma falta registrada neste período.','2':'Nenhuma aula cancelada neste período.',pendentes:'Nenhuma aula sem presença neste período.',registradas:'Nenhuma aula realizada ou falta neste período.'}[consultaHistorico.situacao]||'Nenhuma aula encontrada para o período selecionado.'):'Nenhuma aula encontrada nesta aba.','in-empty'));
 for(const grupo of exibicao.grupos){const secaoDia=el('section',null,'in-history-day');secaoDia.dataset.dia=grupo.dia;const h=el('h3',new Date(grupo.dia+'T12:00:00Z').toLocaleDateString('pt-BR',{timeZone:'UTC',weekday:'long',day:'2-digit',month:'long',year:'numeric'}));if(filtro!=='dia')secaoDia.append(h);secaoDia.append(lista(grupo.aulas,false));resultados.append(secaoDia);}
 if(filtro==='completo'&&consultaHistorico.situacao==='pendentes')ligarSemPresencaNoHistorico(resultados,exibicao.grupos,idas);
 if(filtro==='completo'&&exibicao.total){
  const rodape=el('footer',null,'in-history-pagination'),indicador=el('p','Exibindo '+exibicao.inicioRegistro+'–'+exibicao.fimRegistro+' de '+exibicao.total+' aulas','in-page-summary');indicador.setAttribute('role','status');rodape.append(indicador);
  function irPagina(numero){consultaHistorico.pagina=numero;render();const lista=conteudo.querySelector('#in-history-results');lista?.focus({preventScroll:true});requestAnimationFrame(()=>{if(!lista?.isConnected)return;const r=lista.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.65)lista.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});}
  if(exibicao.totalPaginas>1)for(const compacta of [false,true]){
   const navPaginas=el('nav',null,'in-page-nav '+(compacta?'in-page-compact':'in-page-wide'));navPaginas.setAttribute('aria-label','Páginas do Histórico completo');
   const anterior=botao('',()=>irPagina(exibicao.pagina-1),'in-page-button');anterior.append(icone('left'));anterior.setAttribute('aria-label','Página anterior');anterior.dataset.pageAction='anterior';anterior.disabled=exibicao.pagina===1;navPaginas.append(anterior);
   for(const numero of numerosPaginas(exibicao.pagina,exibicao.totalPaginas,compacta)){if(typeof numero!=='number'){const reticencias=el('span','…','in-page-gap');reticencias.setAttribute('aria-hidden','true');navPaginas.append(reticencias);continue;}const b=botao(String(numero),()=>irPagina(numero),'in-page-button');b.dataset.page=numero;b.setAttribute('aria-label','Página '+numero);if(numero===exibicao.pagina)b.setAttribute('aria-current','page');navPaginas.append(b);}
   const proxima=botao('',()=>irPagina(exibicao.pagina+1),'in-page-button');proxima.append(icone('right'));proxima.setAttribute('aria-label','Próxima página');proxima.dataset.pageAction='proxima';proxima.disabled=exibicao.pagina===exibicao.totalPaginas;navPaginas.append(proxima);rodape.append(navPaginas);
  }
  painel.append(rodape);
 }
 card.append(painel);conteudo.append(card);centralizar(abas,'[aria-selected=true]');centralizar(painel.querySelector('.in-history-situations'),'[aria-pressed=true]');
 }
 // Faixas que deslizam (abas e situações): o render recria o DOM, então a opção ativa volta para dentro da faixa sem mexer na rolagem vertical.
 function centralizar(faixa,seletor){const ativo=faixa?.querySelector(seletor);if(!ativo||faixa.scrollWidth<=faixa.clientWidth)return;const r=ativo.getBoundingClientRect(),c=faixa.getBoundingClientRect();faixa.scrollLeft+=r.left-c.left-(c.width-r.width)/2;}
 // Checklist do veículo (09/11/2026): o veículo de hoje, os veículos do instrutor e o histórico dos checklists.
function checklist(){const host=el('div',null,'in-ck-pagina');conteudo.append(host);montarSecaoChecklist(host,servico,{instrutorId:estado.instrutor?.id,aoMudar:r=>{if(r){veiculoHoje=r;mostrarVeiculo();}}});}
// Mensagens (09/11/2026): o chat estilo WhatsApp com a Recepção e a Gerência das unidades do instrutor.
function mensagens(){const host=el('div');conteudo.append(host);if(servico.chatResumo)montarChat(host,fonteInstrutor(servico),{aoMudarNaoLidas:marcarNaoLidas});else host.append(el('p','Mensagens indisponíveis.'));}
if(servico.chatResumo){carregarCssChat();fonteInstrutor(servico).listar().then(l=>marcarNaoLidas(l.reduce((s,i)=>s+(i.naoLidas||0),0))).catch(()=>{});}
function marcarNaoLidas(n){const a=nav.querySelector('a[data-nav=mensagens]');if(!a)return;let b=a.querySelector('.in-nav-count');if(!b){b=el('span',null,'in-nav-count');a.append(b);}b.textContent=n>99?'99+':String(n);b.hidden=!n;}
function perfil(){const grade=el('div',null,'in-profile-layout'),pessoa=el('section',null,'in-card'),i=estado.instrutor;pessoa.append(el('div',i.nome.slice(0,1),'in-avatar'),el('h2',i.nome,'in-profile-name'),el('p','Instrutor · Categoria '+i.categorias.join(' e '),'muted'),el('span',i.ativo?'Ativo':'Inativo','in-badge'));const unidade=obterUnidadeInstitucional(i.unidade),local=el('div',null,'in-location');local.append(el('h3',unidade?.nome||i.unidade),el('p',unidade?.enderecoCompleto||'Endereço não informado'));const url=pesquisaMapsUnidade(i.unidade);if(url){const mapa=el('a','Ver localização');mapa.href=url;mapa.target='_blank';mapa.rel='noopener noreferrer';local.append(mapa);}pessoa.append(local);const v=el('section',null,'in-card');v.id='in-vehicle';
 // 10/11/2026 (pente-fino): os veículos vinculados de verdade (antes: "Não informado" e "Placa de demonstração").
 const categoriasTexto=i.categorias.map(c=>c+' — '+(NOMES_CATEGORIA[c]||'Categoria')).join(', ')||'Não informada',lista=el('ul',null,'in-veiculos-lista');
 v.append(el('h2',servico.veiculosDoDia?'Veículos vinculados':'Veículo vinculado'),campos([['Veículo de hoje',veiculoHoje?.placa?veiculoHoje.placa+(veiculoHoje.modelo?' · '+veiculoHoje.modelo:''):(servico.veiculosDoDia?'Nenhum escolhido hoje':estado.veiculo.modelo)],...(servico.veiculosDoDia?[]:[['Placa',estado.veiculo.placa]]),['Categoria',categoriasTexto],['Unidade',unidade?.nome||i.unidade]]));
 if(servico.veiculosDoDia){lista.append(el('li','Carregando os veículos…'));v.append(el('h3','Meus veículos','in-veiculos-titulo'),lista);
  servico.veiculosDoDia().then(vs=>{lista.replaceChildren(...((vs||[]).length?vs.map(x=>{const li=el('li');li.append(el('strong',x.placa||'Sem placa'),el('span',x.modelo||''));return li;}):[el('li','Nenhum veículo vinculado ao seu cadastro.')]));}).catch(()=>lista.replaceChildren(el('li','Não foi possível carregar os veículos.')));}
 v.append(el('p','Unidade, habilitação e veículos são definidos pela '+MARCA+'. Estes dados estão disponíveis apenas para consulta.','in-profile-note'));grade.append(pessoa,v);/* Rodada da agIA (#25 b): o quadro de avaliações também aqui, como no do Matheus. */if(servico.minhasAvaliacoes)grade.append(cartaoAvaliacoes(servico));if(servico.demonstracao===false)grade.append(cartaoSenha({classeCartao:'in-card'}));conteudo.append(grade);}
 function render(focar=false){root.dataset.secao=secao;conteudo.replaceChildren();dica.hidden=true;avisar('');nav.querySelectorAll('a').forEach(a=>{if(a.dataset.nav===secao)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});h1.textContent=secao==='inicio'?'Olá, '+estado.instrutor.nome+'!':({agenda:'Minha agenda',historico:'Histórico',checklist:'Checklist do veículo',mensagens:'Mensagens',perfil:'Meu perfil'})[secao];sub.textContent=({inicio:'Confira seus próximos compromissos e acompanhe suas aulas.',agenda:'Visualize sua programação diária e registre a realização das aulas.',historico:'Consulte os registros das suas aulas.',checklist:'Escolha o veículo de hoje e faça o checklist antes de começar as aulas.',mensagens:'Converse com a equipe da sua unidade.',perfil:'Seus dados profissionais e veículo vinculado.'})[secao];({inicio,agenda,historico,checklist,mensagens,perfil})[secao]();if(focar)h1.focus({preventScroll:true});}
 function confirmarReinicio(){const origem=document.activeElement,d=dialogo('Reiniciar dados fictícios?','Somente as aulas e o cadastro fictícios deste ambiente do Instrutor serão restaurados. A conta de acesso e os demais painéis serão preservados.',origem),erro=el('p'),f=el('footer');erro.setAttribute('role','alert');const voltar=botao('Voltar',()=>d.close()),ok=botao('Reiniciar demonstração',async()=>{ok.disabled=true;voltar.disabled=true;try{estado=await servico.reiniciar(true);agendaAtual=await servico.agendaHoje();d.close();render();avisar('Dados de demonstração restaurados.');}catch(e){erro.textContent=e.message;ok.disabled=false;voltar.disabled=false;}},'in-button in-primary');ok.dataset.resetConfirm='true';d.oncancel=e=>{if(ok.disabled)e.preventDefault();};f.append(voltar,ok);d.append(erro,f);d.showModal();d.querySelector('h2').focus();}
 function abrirMenu(){side.classList.add('open');menu.setAttribute('aria-expanded','true');menu.setAttribute('aria-label','Fechar menu');veu.hidden=false;main.inert=true;document.documentElement.style.overflow='hidden';(nav.querySelector('[aria-current=page]')||nav.querySelector('a'))?.focus();}
 function fecharMenu(focar=false){const estava=side.classList.contains('open');side.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Abrir menu');veu.hidden=true;main.inert=false;document.documentElement.style.overflow='';if(focar&&estava)menu.focus();}
 posicionarTopo();telaEstreita.addEventListener('change',posicionarTopo,{signal});
 nav.addEventListener('click',e=>{if(e.target.closest('a'))fecharMenu(telaEstreita.matches);},{signal});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&side.classList.contains('open'))fecharMenu(true);},{signal});
 function mudar(){const proxima=location.hash.slice(1);if(!['inicio','agenda','historico','checklist','mensagens','perfil'].includes(proxima)||proxima==='checklist'&&!servico.veiculosDoDia||proxima==='mensagens'&&!servico.chatResumo)return;if(proxima==='historico'&&secao!=='historico')filtro='dia';secao=proxima;fecharMenu();render(true);}
 addEventListener('hashchange',mudar,{signal});addEventListener('storage',e=>{if(e.key==='sipa.ui.tema'){aplicarTema(e.newValue);}},{signal});
 let atualizando=false;
 // 15/12/2026 (pedido do João, revisão): os números do Início viraram botões; o redesenho de 15 s devolve o foco do
 // teclado ao mesmo cartão (pela chave dele) em vez de largá-lo no body. O bloco de indicadores é o mesmo nó.
 function guardarFoco(){
  const a=document.activeElement;if(!a||a===document.body||!conteudo.contains(a))return ()=>{};
  const valor=a.querySelector?.(':scope>[data-metrica],:scope>[data-desempenho]'),d=a.dataset||{};
  const achar=a.id?()=>conteudo.querySelector('#'+CSS.escape(a.id)):d.semana?()=>conteudo.querySelector('[data-semana="'+d.semana+'"]'):d.dias?()=>conteudo.querySelector('[data-dias="'+d.dias+'"]')
   :valor?()=>conteudo.querySelector(valor.dataset.metrica!=null?'[data-metrica="'+valor.dataset.metrica+'"]':'[data-desempenho="'+valor.dataset.desempenho+'"]')?.parentNode:()=>null;
  return ()=>{if(document.activeElement&&document.activeElement!==document.body)return;(a.isConnected?a:achar())?.focus?.({preventScroll:true});};
 }
 async function atualizar(){
  if(atualizando||signal.aborted)return;atualizando=true;
  try{const nova=await carregarAgenda(),novoEstado=await servico.dados();if(servico.cadastrosLocais)cadastros=await servico.cadastrosLocais();if(signal.aborted)return;const virou=nova.dia!==agendaAtual.dia;agendaAtual=nova;estado=novoEstado;
   if(virou)document.querySelectorAll('.in-dialog').forEach(d=>d.close());
   // 16/11/2026 (pedido do usuário): em Mensagens, o chat se atualiza sozinho (a cada 8 s, só as mensagens). Redesenhar a
   // seção aqui (a cada 15 s e ao voltar para a janela) fechava a conversa e apagava o que o instrutor estava escrevendo.
   if(secao==='mensagens'){if(virou)avisar('A programação foi atualizada para o novo dia de Brasília.');}
   else if(virou||(!document.querySelector('.in-dialog')&&!document.activeElement?.closest('#in-history-range'))){const scroll=conteudo.querySelector('.in-timeline')?.scrollTop,voltarFoco=guardarFoco();render();voltarFoco();if(!virou&&scroll!=null)conteudo.querySelector('.in-timeline')?.scrollTo(0,scroll);if(virou)avisar('A programação foi atualizada para o novo dia de Brasília.');}
  }catch(e){document.querySelectorAll('.in-dialog').forEach(d=>d.close());agendaAtual={dia:hojeBrasil(),erro:'Agenda indisponível: '+e.message};if(secao==='agenda')render();avisar('Não foi possível atualizar a agenda: '+e.message);}finally{atualizando=false;}
 }
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')atualizar();},{signal});
 addEventListener('focus',atualizar,{signal});
 addEventListener('storage',e=>{if(['sipa.instrutor.dev.dados.v1','sipa.operador.demo.v2'].includes(e.key))atualizar();},{signal});
 // 19/11/2026: com a aba escondida não consulta (ao voltar, o visibilitychange acima atualiza na hora).
 const timer=setInterval(()=>{if(!document.hidden)atualizar();},15000);
 function encerrar(){clearInterval(timer);vida.abort();document.documentElement.style.overflow='';root.replaceChildren();}
 aplicarTema();render();return encerrar;
}
