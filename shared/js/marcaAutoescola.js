// 14/12/2026 (pedido do usuário e do Adriano): a logo da autoescola contratada no topo de todas as telas, junto com a
// marca da AgIA (que continua na barra lateral). Fica no canto superior direito, como primeiro item do grupo dos botões do
// topo (selo da unidade, veículo do dia, tema), num selo branco que mantém a logo legível também no tema escuro. Em telas
// estreitas (celular) ela sai, para o topo não apertar. Carregado pelo shared/js/tema.js em todas as páginas que têm o
// botão de tema. A logo é um SVG (nítida em qualquer tamanho).
export const AUTOESCOLA_CONTRATADA = Object.freeze({
  nome: 'Autoescola KM',
  logo: new URL('../../assets/autoescolas/autoescola-km.svg', import.meta.url).href,
});

const CLASSE = 'sipa-marca-autoescola';

function garantirCss() {
  if (document.getElementById('css-marca-autoescola')) return;
  const st = document.createElement('style');
  st.id = 'css-marca-autoescola';
  st.textContent = `
.${CLASSE}{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;height:40px;padding:0 10px;box-sizing:border-box;background:#fff;border:1px solid rgba(23,61,99,.16);border-radius:10px;line-height:0}
.${CLASSE} img{display:block;height:30px;width:auto;max-width:160px}
.in-header-actions .${CLASSE}{height:42px}
.sipa-theme-header>.${CLASSE}{height:44px;border-radius:12px}
html[data-theme=dark] .${CLASSE}{border-color:rgba(255,255,255,.22);box-shadow:none}
@media (max-width:640px){.${CLASSE}{display:none}}
@media print{.${CLASSE}{border-color:#ccd}}`;
  document.head.append(st);
}

function criar() {
  const caixa = document.createElement('span');
  caixa.className = CLASSE;
  caixa.title = AUTOESCOLA_CONTRATADA.nome;
  caixa.dataset.marcaAutoescola = '';
  const img = document.createElement('img');
  img.src = AUTOESCOLA_CONTRATADA.logo;
  img.alt = AUTOESCOLA_CONTRATADA.nome;
  img.decoding = 'async';
  caixa.append(img);
  return caixa;
}

// Ao lado do botão de tema de cada topo: no grupo dos botões (equipe e instrutor), como primeiro item; nos topos do aluno
// (sipa-theme-header), logo antes do botão de tema.
function colocar() {
  for (const tema of document.querySelectorAll('.sipa-theme-control')) {
    const grupo = tema.parentElement;
    if (!grupo || grupo.querySelector(':scope > .' + CLASSE)) continue;
    if (!grupo.matches('.op-header-context, .in-header-actions, .sipa-theme-header')) continue;
    // Nas Mensagens do aluno o botão de tema fica fixo sobre o chat: ali a logo não entra.
    if (getComputedStyle(tema).position === 'fixed') continue;
    garantirCss();
    if (grupo.matches('.sipa-theme-header')) grupo.insertBefore(criar(), tema);
    else grupo.prepend(criar());
  }
}

export function iniciarMarcaAutoescola() {
  colocar();
  // Os painéis montam (e remontam) o topo depois de carregar: confere de novo quando a página muda.
  let agendado = false;
  new MutationObserver(() => {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(() => { agendado = false; colocar(); });
  }).observe(document.body, {childList: true, subtree: true});
}

if (typeof document !== 'undefined' && document.body) iniciarMarcaAutoescola();
else if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', iniciarMarcaAutoescola, {once: true});
