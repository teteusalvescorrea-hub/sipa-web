// 06/12/2026 (pedido do João): a ocupação por hora (GET relatorios/ocupacao-por-hora). Só apresentação: a conta (aulas que
// ocupam ÷ frota operacional, a capacidade com instrutor e a Geral como soma ÷ soma) vem pronta da API.
import {somarDias} from './calendario.js';

// As faixas do destaque: 85% ou mais (forte) e 60% a 84,9% (leve). Abaixo, sem destaque.
export const FAIXAS_OCUPACAO=Object.freeze([[85,'alta','85% ou mais'],[60,'media','60% a 84,9%']]);
export const NOMES_CATEGORIA=Object.freeze({B:'Carro (B)',A:'Moto (A)',D:'Ônibus (D)'});
export const DIAS_PADRAO=30;
const nf=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}),inteiro=new Intl.NumberFormat('pt-BR');

export function faixaOcupacao(taxa){
 if(taxa==null||taxa===''||!Number.isFinite(Number(taxa)))return '';
 for(const [minimo,id] of FAIXAS_OCUPACAO)if(Number(taxa)>=minimo)return id;
 return '';
}
export const taxaTexto=t=>t==null||!Number.isFinite(Number(t))?'—':nf.format(Number(t))+'%';
export const numeroTexto=n=>inteiro.format(Number(n)||0);
const plural=(n,um,varios)=>numeroTexto(n)+' '+(Number(n)===1?um:varios);

// "1 aula de 2 na frota" (ou "Sem frota nesta hora").
export function resumoCelula(c){
 if(!c?.frota)return 'Sem frota nesta hora';
 return plural(c.aulas,'aula','aulas')+' de '+numeroTexto(c.frota)+' na frota';
}

// O período padrão: os últimos 30 dias até hoje.
export function periodoPadrao(hoje){return {inicio:somarDias(hoje,-(DIAS_PADRAO-1)),fim:hoje};}

// A conferência antes de chamar a API (o limite de 92 dias e o resto são da API).
export function validarFiltros(f){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(f?.inicio||'')||!/^\d{4}-\d{2}-\d{2}$/.test(f?.fim||''))return 'Informe o período.';
 if(f.fim<f.inicio)return 'A data final deve ser igual ou posterior à inicial.';
 return '';
}

// A hora com a maior taxa geral (no empate, a mais cedo). Null sem frota.
export function picoOcupacao(r){
 let pico=null;
 for(const h of r?.horas||[])if(h.geral?.taxa!=null&&(pico==null||h.geral.taxa>pico.geral.taxa))pico=h;
 return pico;
}

// O estado da tela para a resposta: 'sem-unidade', 'sem-dia' ou 'tabela'.
export function estadoOcupacao(r){
 if(!r?.unidades?.length)return 'sem-unidade';
 if(!r.horas?.length)return 'sem-dia';
 return 'tabela';
}
export const MENSAGENS_VAZIAS=Object.freeze({'sem-unidade':'Nenhuma unidade no seu escopo para esta consulta.','sem-dia':'Nenhum dia de funcionamento no período (domingo, feriado ou unidade fechada).'});

// A tabela no formato dos relatórios (o PDF e o Excel que já existem): as horas nas linhas, a taxa de cada unidade, a
// Geral, e as aulas, a frota e a capacidade com instrutor da Geral; a última linha é o Total.
export function relatorioOcupacaoPorHora(r,f={}){
 const linha=h=>[h.rotulo,...h.unidades.map(c=>c.taxa),h.geral.taxa,h.geral.aulas,h.geral.frota,h.geral.capacidade];
 const g=r.total?.geral||{};
 return {
  nomes:{},
  filtros:{tipo:'ocupacao-hora',inicio:f.inicio,fim:f.fim,categoria:f.categoria||'B',unidade:f.unidade||''},
  totais:{ocupacao:g.taxa??null,aulasQueOcupam:g.aulas??0,frotaOperacional:g.frota??0,capacidadeInstrutor:g.capacidade??0},
  colunas:['Hora',...(r.unidades||[]).map(u=>u.nome+' (%)'),'Geral (%)','Aulas','Frota','Capacidade com instrutor'],
  linhas:r.horas?.length?[...r.horas.map(linha),linha(r.total)]:[],
  criterio:r.criterio||''
 };
}
