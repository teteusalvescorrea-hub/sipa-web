// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): o recorte do
// painel (unidade, categoria e período) que as idas da Gerência e do Master levam às telas da equipe, e a ida para um
// bloco da própria tela de indicadores (o Master abrindo uma unidade num cartão, o "← Rede" na linha de onde saiu).
// As idas (ctx) são montadas em shared/components/painelAdministrativo.js (indicadoresPagina); sem a ida, quem chama não
// cria o clique (laboratório, testes, perfil sem a tela).
import {hojeBrasil,somarDias} from '../../js/calendario.js';

export const LETRA_CATEGORIA=Object.freeze({1:'A',2:'B',3:'D'});
export const tem=(ctx,nome)=>typeof ctx?.[nome]==='function';
const limpo=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!==''));

// d: a resposta da API (unidadeId, unidade, de, ate, dias, categoria); f: os filtros da casca (dias, categoria). Devolve
// {unidade (o nome: o painelAdministrativo converte na chave do catálogo), unidadeId, categoria (A, B ou D), inicio, fim,
// dias}. Sem de/ate na resposta, o período termina ontem (dias completos, como a API).
export function recorte(d,f={},hoje=hojeBrasil()){
 const dias=Number(f.dias??d?.dias)||30,fim=d?.ate||somarDias(hoje,-1),inicio=d?.de||somarDias(fim,-(dias-1));
 return limpo({unidade:d?.unidade,unidadeId:d?.unidadeId,categoria:LETRA_CATEGORIA[f.categoria??d?.categoria],inicio,fim,dias});
}
// Os filtros do recorte que a Consulta de agendas e os Relatórios aceitam (sem o id da API e os dias).
export const filtroConsulta=(r={},extra={})=>limpo({unidade:r.unidade,categoria:r.categoria,inicio:r.inicio,fim:r.fim,...extra});
// O período do Histórico de provas (30, 90, 180 ou 365 dias) que cobre o do painel.
export const periodoProvas=dias=>String([30,90,180,365].find(p=>p>=(Number(dias)||30))||365);

const suave=()=>!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
// Rola até o bloco e leva o foco para ele (o leitor de tela anuncia onde chegou).
export function rolarAte(no){
 if(!no)return false;no.scrollIntoView?.({behavior:suave()?'smooth':'auto',block:'start'});
 if(!no.matches?.('a,button,input,select,textarea,[tabindex]'))no.tabIndex=-1;no.focus?.({preventScroll:true});return true;
}
// foco: {secao, numero, linha} → o cartão (data-ind-numero), a linha da tabela (data-ind-linha) dentro da seção ou a
// seção (data-ind-secao). Sem o mais preciso, o que existir; sem nada, false.
export function irPara(host,foco){
 if(!host||!foco)return false;
 const sec=foco.secao?host.querySelector('[data-ind-secao="'+foco.secao+'"]'):null;
 const numero=foco.numero?host.querySelector('[data-ind-numero="'+foco.numero+'"]'):null;
 const linha=foco.linha!=null&&sec?sec.querySelector('[data-ind-linha="'+foco.linha+'"]'):null;
 return rolarAte(numero||linha||sec);
}
