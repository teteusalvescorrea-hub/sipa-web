// 14/12/2026 (rodada da agIA, seção 7): entrada da página Antecipar aulas. Funciona só com a API (como a antecipação da
// equipe no modo local): no modo de desenvolvimento, a página avisa e não simula oportunidades.
import {desenvolvimentoAtivo} from '../../shared/js/ambiente.js';
import {MARCA} from '../../shared/js/marca.js';
const main=document.querySelector('main.antecipar-main');

async function iniciar(){
 if(desenvolvimentoAtivo()){
  const p=document.createElement('p');p.className='antecipar-so-api';p.textContent='Antecipar aulas funciona com a API (fora do modo de desenvolvimento). A '+MARCA+' busca as oportunidades no servidor.';
  document.getElementById('antecipar-conteudo')?.replaceChildren(p);return;
 }
 const {exigirLogin}=await import('../../shared/js/sessao.js');
 if(!exigirLogin(['Aluno']))return;
 const {criarServicoAluno}=await import('./services/alunoIntegrado.js');
 const servico=criarServicoAluno();
 document.querySelectorAll('.sipa-sidebar-logout').forEach(b=>{b.onclick=e=>{e.preventDefault();servico.sair();};});
 const {montarAntecipacao}=await import('./components/antecipacaoAluno.js');
 montarAntecipacao(servico,{main});
 // Sino e item Mensagens, como nas outras páginas do aluno (a cada 30 s, ao voltar para a janela e ao mostrar a aba).
 try{
  const {marcarIndicadorMensagens,atualizarIndicadorNovidades}=await import('./components/mensagensAluno.js');
  const contar=()=>{if(!document.hidden){servico.totalNaoLidas().then(marcarIndicadorMensagens,()=>{});atualizarIndicadorNovidades(servico);}};
  setInterval(contar,30000);addEventListener('focus',contar);document.addEventListener('visibilitychange',()=>{if(!document.hidden)contar();});contar();
 }catch{}
}
if(main)iniciar();
