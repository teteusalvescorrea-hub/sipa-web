// 06/12/2026 (indicadores): ponto único de import das peças comuns das telas de indicadores.
// formato.js: textos (valor, unidade, variação, status, prazos) · componentes.js: cartões, listas, tabela, gráfico,
// seletores e estados · painel.js: a casca (filtros, leitura, carregando e erro).
export * from './formato.js';
export * from './componentes.js';
export * from './painel.js';
// 15/12/2026 (exportar os dados dos indicadores): exportar.js: o botão de baixar e o download em .xlsx.
export * from './exportar.js';
