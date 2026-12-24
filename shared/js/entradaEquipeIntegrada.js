// Entrada integrada dos painéis da equipe (ADM 1, 2 e 3): sessão da API,
// identidade pelo equipe/me e serviço HTTP. Sem nada de dev/ (M4).
import {exigirLogin} from './sessao.js';
import {sair} from './services/authService.js';
import {carregarIdentidadeEquipe,criarServicoAdministrativoIntegrado} from './services/administracaoIntegrada.js';
import {montarUnidade} from '../../nivel-1-operador/js/components/unidadeOperador.js';
import {mensagensNoDestino} from '../../nivel-1-operador/js/components/idasUnidade.js';
import {acompanharHorariosLiberados} from './avisoAntecipacao.js';
import {acompanharVerificacoes} from './avisoVerificacoes.js';
import {montarChat,carregarCssChat} from '../components/chatWhats.js';
// 25/11/2026: o estilo do chat já baixa em segundo plano, para a aba Mensagens abrir pronta (sem o texto cru).
if(typeof window!=='undefined')(window.requestIdleCallback||(f=>setTimeout(f,1500)))(()=>carregarCssChat());
import {fonteEquipe,atenderEnviarMensagem} from './chatFontes.js';
import {cartaoPedidosAulas} from '../../nivel-1-operador/js/components/fase8Equipe.js';

// Unidade de consulta do Master (seletor do painel, por aba).
// 16/11/2026 (bug apontado pelo usuário): lia a primeira chave "sipa.admin.unidade.<conta>" da sessão, de qualquer conta;
// com a de outra conta usada antes no navegador, a troca de unidade recarregava e não mudava nada. Agora vale a chave
// única "sipa.admin.unidade.atual" (gravada pelo seletor, que apaga as antigas).
function unidadeEscolhida(){try{const atual=sessionStorage.getItem('sipa.admin.unidade.atual');if(atual!==null)return atual||null;return null;}catch{return null;}}

// raiz: onde o painel monta. template: o <template id="operador-template">.
// administracao: true nos painéis da Gerência e do Master.
export async function montarPainelEquipe({perfil,raiz,template,administracao=false}){
 if(!exigirLogin(['Autoescola']))return null;
 const {identidade,unidades}=await carregarIdentidadeEquipe(perfil,{unidadeEscolhida:unidadeEscolhida()});
 const servico=criarServicoAdministrativoIntegrado(identidade,unidades);
 // 19/11/2026 (tarefa 18): o módulo do painel administrativo baixa enquanto a unidade monta; a montagem dele continua
 // depois, porque usa o ui que o montarUnidade devolve.
 const moduloAdministracao=administracao?import('../components/painelAdministrativo.js'):null;moduloAdministracao?.catch(()=>{});
 const ui=await montarUnidade(raiz,template,servico,{sair:async()=>sair()});
 if(administracao){const {montarAdministracao}=await moduloAdministracao;await montarAdministracao(raiz,servico,ui);}
 else{
  // 19/11/2026: a leitura vencida desenha na hora e é relida em segundo plano; se mudou, as listas da Recepção redesenham
  // (como depois de um comando), menos com um diálogo aberto ou com alguém digitando num campo do painel.
  const digitando=()=>{const a=document.activeElement;return !!a&&raiz.contains(a)&&!!a.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]),textarea,select,[contenteditable=true]');};
  let redesenhando=false;
  servico.aoMudarDados?.(async()=>{if(redesenhando||!raiz.isConnected||raiz.querySelector('dialog[open]')||digitando())return;redesenhando=true;try{await ui.recarregar();}catch{}finally{redesenhando=false;}});
  if(identidade.permissoes.includes('antecipar')){
   const host=ui.registrarSecao('antecipacao','Antecipação de aulas');
   // 15/12/2026 (pedido do João: o clique dos indicadores leva direto ao lugar): o destino pendente (aba, busca e
   // interesse, de ui.idas.abrir) é lido já no clique, antes do import.
   raiz.querySelector('[data-op-nav=antecipacao]')?.addEventListener('click',async()=>{const destino=ui.idas?.pegarDestino('antecipacao')||{};try{await (await import('../components/antecipacaoPainel.js')).montarAntecipacaoPainel(host,servico,raiz,destino);}catch(e){host.textContent=e.message;}});
   acompanharHorariosLiberados(raiz,servico,ui);
  }
  // Mensagens (09/11/2026): o chat estilo WhatsApp (alunos, grupo da unidade, equipe e instrutores) e os pedidos de
  // mais aulas, com o total de não lidas no item do menu.
  if(identidade.permissoes.includes('mensagens')&&servico.chatResumo){
   const host=ui.registrarSecao('mensagens','Mensagens','Conversas com os alunos, a equipe e os instrutores.');
   const fonte=fonteEquipe(servico),marcar=n=>ui.marcarContador('mensagens',n,'mensagens não lidas');
   let chatAtual=null;
   // 19/11/2026: o chat não consulta com a seção escondida; ao voltar para ela, relê a lista na hora.
   const montarMensagens=()=>{if(host.querySelector('[data-op-chat]')){chatAtual?.recarregar();return chatAtual;}const chat=document.createElement('div');chat.dataset.opChat='';host.replaceChildren(chat);chatAtual=montarChat(chat,fonte,{aoMudarNaoLidas:marcar});return chatAtual;};
   // 15/12/2026 (pedido do João): o destino pendente de Mensagens (ui.idas.abrir): a conversa ou o filtro da lista.
   raiz.querySelector('[data-op-nav=mensagens]')?.addEventListener('click',()=>mensagensNoDestino(montarMensagens(),ui.idas?.pegarDestino('mensagens')));
   // 10/11/2026: o "Conversar" (e o nome do aluno) da Antecipação de aulas abre Mensagens já na conversa do aluno.
   // 11/11/2026: o "Enviar mensagem" da ficha e da lista de alunos (sipa-mensagem-iniciar) também: antes ninguém atendia
   // o evento na Recepção e o botão não fazia nada. A ficha fecha para a conversa aparecer.
   // 04/12/2026: a mesma ligação da Gerência e do Master (atenderEnviarMensagem, em chatFontes.js).
   atenderEnviarMensagem(raiz,{abrirChat:()=>{ui.navegar('mensagens');return montarMensagens();}});
   const contar=async()=>{try{marcar((await fonte.listar()).reduce((s,i)=>s+(i.naoLidas||0),0));}catch{}};
   contar();const relogio=setInterval(()=>{if(!raiz.isConnected){clearInterval(relogio);return;}if(document.visibilityState==='visible'&&raiz.dataset.opSecao!=='mensagens')contar();},60000);
  }
 }
 // 18/11/2026: atestados sem decisão no item Verificações do menu (Recepção, Gerência e Master).
 // 24/11/2026: o Administrador de Frotas não acompanha atestados.
 if(perfil!=='frota')acompanharVerificacoes(raiz,servico,ui);
 return {servico,ui};
}
