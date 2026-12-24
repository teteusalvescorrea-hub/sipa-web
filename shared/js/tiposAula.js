// 24/11/2026 (pedido do usuário, "Diferenciação dos pacotes e tipos de aulas"): o tipo de cada aula, gravado no banco
// (AGENDAMENTOS.TIPO_AULA) e mostrado nas agendas do instrutor e da empresa. A reposição de atestado não remunera o
// instrutor (regra da KM Autoescola).
export const TIPOS_AULA = Object.freeze({
  1: {id: 1, nome: 'Pacote inicial', classe: 'pacote'},
  2: {id: 2, nome: 'Aula extra', classe: 'extra'},
  3: {id: 3, nome: 'Reposição com ônus', classe: 'onus'},
  4: {id: 4, nome: 'Cortesia', classe: 'cortesia'},
  5: {id: 5, nome: 'Habilitados', classe: 'habilitados'},
  // 25/11/2026 (pedido do usuário): nas agendas do instrutor e da recepção a reposição de atestado aparece abreviada.
  // 07/12/2026 (rodada da agIA, decisão #5 a): "Reposição de aula por atestado", selo "A.T.", em todas as telas.
  6: {id: 6, nome: 'Reposição de aula por atestado', sigla: 'A.T.', classe: 'atestado'},
});
export const REPOSICAO_ATESTADO = 6;

// Os que se escolhem ao lançar as aulas (a reposição de atestado só nasce do atestado aprovado).
export const OPCOES_TIPO_AULA = Object.freeze([1, 2, 3, 4, 5].map(id => [String(id), TIPOS_AULA[id].nome]));

// O tipo da aula: o gravado; sem ele, a reposição ligada ao atestado; sem nada, null (dado local antigo).
export function tipoDaAula(aula) {
  const id = Number(aula?.tipoAula?.valor ?? aula?.tipoAula) || (aula?.reposicao ? REPOSICAO_ATESTADO : 0);
  return TIPOS_AULA[id] || null;
}

export const remunera = aula => tipoDaAula(aula)?.id !== REPOSICAO_ATESTADO;

export function textoTipoAula(aula) {
  const t = tipoDaAula(aula);
  if (!t) return '';
  return t.id === REPOSICAO_ATESTADO ? t.nome + ' (' + t.sigla + ') · não remunera o instrutor' : t.nome;
}

// O selo do tipo (o CSS entra uma vez na página, nos dois temas).
export function seloTipoAula(aula, extra = '') {
  const t = tipoDaAula(aula);
  if (!t) return null;
  garantirCss();
  const s = document.createElement('span');
  s.className = `tipo-aula tipo-aula-${t.classe}${extra ? ' ' + extra : ''}`;
  s.textContent = t.sigla || t.nome;
  s.dataset.tipoAula = String(t.id);
  s.title = t.id === REPOSICAO_ATESTADO
    ? t.sigla + ' · ' + t.nome + origemDaReposicao(aula) + ' · não remunera o instrutor'
    : 'Tipo da aula: ' + t.nome;
  return s;
}

// 07/12/2026 (rodada da agIA, seção 4): os acréscimos abaixo não mudam os exports de cima.

// A frase de cada tipo (as da prévia de Minhas aulas), para a legenda e o "Alterar tipo".
export const DESCRICOES_TIPO_AULA = Object.freeze({
  1: 'Aula do pacote original contratado.',
  2: 'Aula comprada depois, fora do pacote inicial.',
  3: 'Reposição com cobrança, conforme as regras da autoescola.',
  4: 'Aula oferecida como cortesia.',
  5: 'Aula para quem já tem habilitação.',
  6: 'Reposição autorizada por um atestado aprovado.',
});

// O filtro "Tipo da aula" das agendas: os 6 tipos (a reposição de aula por atestado também).
export const OPCOES_FILTRO_TIPO_AULA = Object.freeze([1, 2, 3, 4, 5, 6].map(id => Object.freeze([String(id), TIPOS_AULA[id].nome])));

// O id do tipo: o número, o {valor} da API ou o nome por extenso; 0 quando não dá para saber.
export function idTipoAula(v) {
  const n = Number(v?.valor ?? v);
  if (TIPOS_AULA[n]) return n;
  const nome = String(v?.descricao ?? v ?? '').trim().toLocaleLowerCase('pt-BR');
  return Number(Object.values(TIPOS_AULA).find(t => t.nome.toLocaleLowerCase('pt-BR') === nome)?.id) || 0;
}

// As opções do "Alterar tipo" da contratação: de 1 a 5, sem o tipo atual.
export function opcoesTipoAula({exceto} = {}) {
  const atual = idTipoAula(exceto);
  return OPCOES_TIPO_AULA.filter(([id]) => Number(id) !== atual);
}

// Os itens da legenda (pura, sem DOM). publico: a variante do aluno, sem a remuneração do instrutor.
export function itensLegendaTiposAula({publico = false} = {}) {
  return [1, 2, 3, 4, 5, 6].map(id => {
    const t = TIPOS_AULA[id];
    return Object.freeze({
      id, nome: t.nome, selo: t.sigla || t.nome, classe: t.classe,
      descricao: DESCRICOES_TIPO_AULA[id] + (id === REPOSICAO_ATESTADO && !publico ? ' Não remunera o instrutor.' : ''),
    });
  });
}

// A legenda "Tipos de aula": um <details> fechado, com o selo e a frase de cada tipo (quebra em telas estreitas).
export function legendaTiposAula({publico = false, classe = ''} = {}) {
  garantirCss();
  const d = document.createElement('details');
  d.className = 'tipos-aula-legenda' + (classe ? ' ' + classe : '');
  d.dataset.legendaTiposAula = publico ? 'aluno' : 'equipe';
  const resumo = document.createElement('summary');
  resumo.textContent = 'Tipos de aula';
  const lista = document.createElement('ul');
  for (const item of itensLegendaTiposAula({publico})) {
    const li = document.createElement('li');
    const selo = document.createElement('span');
    selo.className = `tipo-aula tipo-aula-${item.classe}`;
    selo.textContent = item.selo;
    const texto = document.createElement('span');
    texto.textContent = (item.selo !== item.nome ? item.nome + '. ' : '') + item.descricao;
    li.append(selo, texto);
    lista.append(li);
  }
  d.append(resumo, lista);
  return d;
}

// A variante do aluno: o tipo sem a remuneração do instrutor (dado interno).
export function textoTipoAulaDoAluno(aula) {
  const t = tipoDaAula(aula);
  if (!t) return '';
  return t.sigla ? `${t.nome} (${t.sigla})` : t.nome;
}

export function seloTipoAulaDoAluno(aula, extra = '') {
  const s = seloTipoAula(aula, extra);
  if (!s) return null;
  const t = tipoDaAula(aula);
  s.title = t.id === REPOSICAO_ATESTADO ? t.sigla + ' · ' + t.nome + origemDaReposicao(aula) : 'Tipo da aula: ' + t.nome;
  return s;
}

// As aulas que contam por tipo (confirmadas, aguardando aceite, realizadas e faltas), de uma categoria ou de todas, na
// ordem dos tipos e só os que aparecem: [{id, nome, selo, total}].
const STATUS_QUE_CONTAM = new Set([1, 3, 5, 6]);
export function contarAulasPorTipo(aulas, {categoria = ''} = {}) {
  const totais = new Map();
  for (const a of aulas || []) {
    if (!STATUS_QUE_CONTAM.has(Number(a?.status)) || (categoria && a?.categoria !== categoria)) continue;
    const t = tipoDaAula(a);
    if (t) totais.set(t.id, (totais.get(t.id) || 0) + 1);
  }
  return [1, 2, 3, 4, 5, 6].filter(id => totais.has(id))
    .map(id => Object.freeze({id, nome: TIPOS_AULA[id].nome, selo: TIPOS_AULA[id].sigla || TIPOS_AULA[id].nome, total: totais.get(id)}));
}

// "Pacote inicial 10 · Aula extra 2 · A.T. 1"; vazio sem aulas.
export const textoAulasPorTipo = (aulas, opcoes) => contarAulasPorTipo(aulas, opcoes).map(t => `${t.selo} ${t.total}`).join(' · ');

// A linha do tempo da ficha (fichaEvolucao.js): o campo TIPO_AULA da auditoria por extenso e o valor pelo nome do tipo.
export const CAMPOS_HISTORICO_TIPO_AULA = Object.freeze({TIPO_AULA: 'Tipo das aulas'});
export function valorHistoricoTipoAula(campo, valor) {
  if (String(campo || '').toUpperCase() !== 'TIPO_AULA' || valor === null || valor === undefined || valor === '') return undefined;
  return TIPOS_AULA[Number(valor)]?.nome;
}

function origemDaReposicao(aula) {
  return aula?.reposicao?.aulaOrigemInicio ? ' · repõe a aula de ' + dataHora(aula.reposicao.aulaOrigemInicio) : '';
}

function dataHora(v) {
  const s = String(v || '');
  return s.length >= 16 ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} às ${s.slice(11, 16)}` : s;
}

function garantirCss() {
  if (typeof document === 'undefined' || document.getElementById('css-tipos-aula')) return;
  const st = document.createElement('style');
  st.id = 'css-tipos-aula';
  st.textContent = `
.tipo-aula{display:inline-block;justify-self:start;width:max-content;max-width:100%;margin:1px 0;padding:1px 8px;border-radius:999px;border:1px solid transparent;font-size:10.5px;font-weight:700;line-height:1.5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.tipo-aula-pacote{background:#eef2f6;color:#334155;border-color:#d7dee7}
.tipo-aula-extra{background:#e0efff;color:#0b4a8b;border-color:#b9d8fb}
.tipo-aula-onus{background:#fff1dc;color:#8a4b00;border-color:#f6d39f}
.tipo-aula-cortesia{background:#dcf7e8;color:#106b3c;border-color:#a8e4c3}
.tipo-aula-habilitados{background:#efe7ff;color:#5b21b6;border-color:#d6c6fb}
.tipo-aula-atestado{background:#ffe3e6;color:#a1122a;border-color:#f7b4bd;box-shadow:0 0 0 2px rgba(225,29,72,.12)}
html[data-theme=dark] .tipo-aula-pacote{background:#1f2a37;color:#cbd5e1;border-color:#334155}
html[data-theme=dark] .tipo-aula-extra{background:#0f2c4a;color:#bcdcff;border-color:#1f4f80}
html[data-theme=dark] .tipo-aula-onus{background:#3a2608;color:#ffd79a;border-color:#6b4510}
html[data-theme=dark] .tipo-aula-cortesia{background:#0f3524;color:#a9efc8;border-color:#1d6544}
html[data-theme=dark] .tipo-aula-habilitados{background:#2e1f52;color:#d8c7ff;border-color:#5b3fa0}
html[data-theme=dark] .tipo-aula-atestado{background:#4a1220;color:#ffc2cb;border-color:#8a2638}
.tipos-aula-legenda{margin:8px 0;font-size:12.5px;max-width:100%}
.tipos-aula-legenda>summary{cursor:pointer;font-weight:700;width:max-content;max-width:100%}
.tipos-aula-legenda ul{list-style:none;margin:6px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:6px 14px}
.tipos-aula-legenda li{display:flex;align-items:flex-start;gap:8px;min-width:0}
.tipos-aula-legenda li>span:last-child{min-width:0;overflow-wrap:anywhere}
.tipos-aula-legenda .tipo-aula{flex:none}
`;
  document.head.append(st);
}
