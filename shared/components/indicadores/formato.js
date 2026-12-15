// 06/12/2026 (indicadores): textos comuns das telas de indicadores (sem DOM). O número vem pronto da API (bloco NUMERO:
// valor, anterior, variacao, formato, sentido, meta, status, dica); aqui só se escreve: valor com vírgula, unidade, seta
// e variação contra o período anterior, status com palavra e o prazo de cada item das listas.
import {agoraBrasil,somarDias} from '../../js/calendario.js';

export const PERIODOS=Object.freeze([7,30,90]);
export const PERIODO_PADRAO=30;
export const textoPeriodo=dias=>'Últimos '+dias+' dias';
export const MENOS='−';

const nf0=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:0});
const nf1=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
const nf1Fixo=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const numero=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
export const plural=(n,um,varios)=>nf0.format(n)+' '+(Math.abs(Number(n))===1?um:varios);

// Valor sem a unidade: número inteiro; percentual e dias com até 1 casa; nota com 1 casa sempre. Sem base: "—".
// 14/12/2026 (indicadores de negócio): "aulas" (1 casa: custo da reprovação, aulas até a prova) e "pontos" (com sinal,
// de −100 a +100: a satisfação líquida).
export function formatarValor(valor,formato='numero'){
 const v=numero(valor);if(v==null)return '—';
 if(formato==='nota')return nf1Fixo.format(v);
 if(formato==='numero')return nf0.format(Math.round(v));
 const r=Math.round(v*10)/10;
 if(formato==='pontos')return (r>0?'+':r<0?MENOS:'')+nf1.format(Math.abs(r));
 return nf1.format(r);
}
// Unidade escrita ao lado do valor ("%" colado; as outras com espaço).
export function unidadeDoFormato(formato,valor){
 if(formato==='percentual')return '%';
 if(formato==='nota')return 'de 5';
 if(formato==='dias')return Math.round((numero(valor)??0)*10)/10===1?'dia':'dias';
 if(formato==='aulas')return Math.round((numero(valor)??0)*10)/10===1?'aula':'aulas';
 if(formato==='pontos')return 'pts';
 return '';
}
export const textoNumero=(valor,formato)=>{const v=formatarValor(valor,formato),u=numero(valor)==null?'':unidadeDoFormato(formato,valor);return u?v+(u==='%'?'':' ')+u:v;};

// Variação contra o período anterior. null quando não há base (a tela não escreve nada).
// direcao: sobe | desce | estavel (o triângulo); classe: melhor | pior | estavel (a cor, pelo sentido do número).
export function variacao(n){
 const v=numero(n?.variacao);if(v==null||numero(n?.valor)==null)return null;
 const formato=n.formato||'numero',arredondada=formato==='numero'?Math.round(v):Math.round(v*10)/10;
 if(!arredondada)return {direcao:'estavel',classe:'estavel',texto:'estável'};
 const sobe=arredondada>0,melhor=n.sentido==='menor'?!sobe:sobe,a=Math.abs(arredondada);
 const unidade=formato==='percentual'?' p.p.':formato==='dias'?(a===1?' dia':' dias'):formato==='aulas'?(a===1?' aula':' aulas'):formato==='pontos'?' pts':'';
 return {direcao:sobe?'sobe':'desce',classe:melhor?'melhor':'pior',texto:(sobe?'+':MENOS)+(formato==='numero'?nf0.format(a):nf1.format(a))+unidade};
}

// Status da API (só quando há meta): ícone e palavra pela classe (ind-ok, ind-warn, ind-crit).
export const STATUS=Object.freeze({ok:Object.freeze({classe:'ok',texto:'No alvo'}),atencao:Object.freeze({classe:'warn',texto:'Atenção'}),fora:Object.freeze({classe:'crit',texto:'Fora'})});
export const statusDo=s=>STATUS[s]||null;
// "meta 90%" (ou outro prefixo, ex.: "limite"). Sem meta: ''.
export function textoMeta(n,prefixo='meta'){const m=numero(n?.meta);return m==null?'':prefixo+' '+textoNumero(m,n.formato||'numero');}

// ---------------------------------------------------------------- datas e prazos
// A API manda data e hora de Brasília sem fuso ("2026-10-20T09:00:00") ou só a data. Conta em "hora de parede": as duas
// pontas no mesmo relógio (agoraBrasil), sem converter fuso.
export function parede(iso){const t=String(iso||'');if(!t)return NaN;return Date.parse((t.length<=10?t.slice(0,10)+'T00:00:00':t.slice(0,19))+'Z');}
const agoraParede=agora=>parede(agora||agoraBrasil());

// "agora", "há 5 min", "há 3 h", "há 2 d", "em 9 d".
export function tempoRelativo(em,agora){
 const ms=agoraParede(agora)-parede(em);if(!Number.isFinite(ms))return '';
 const min=Math.abs(ms)/60000;if(min<1)return 'agora';
 const t=min<60?Math.floor(min)+' min':min<1440?Math.floor(min/60)+' h':Math.floor(min/1440)+' d';
 return ms<0?'em '+t:'há '+t;
}
// "hoje às 15:00", "amanhã às 09:00", "ontem", "22/10 às 09:00" (sem hora quando é só a data).
export function quando(em,agora){
 const s=String(em||'');if(!s)return '';
 const hoje=String(agora||agoraBrasil()).slice(0,10),dia=s.slice(0,10),hora=s.length>10?s.slice(11,16):'';
 const rotulo=dia===hoje?'hoje':dia===somarDias(hoje,1)?'amanhã':dia===somarDias(hoje,-1)?'ontem':dia.slice(8,10)+'/'+dia.slice(5,7);
 return hora&&hora!=='00:00'?rotulo+' às '+hora:rotulo;
}
export const dataCurta=em=>{const s=String(em||'');return s.length>=10?s.slice(8,10)+'/'+s.slice(5,7):'';};

// Linha embaixo da contagem da lista: o item mais antigo ("mais antigo há 2 d") ou, quando ainda vai acontecer, o
// primeiro ("a 1ª hoje às 15:00"). Lista vazia: ''.
export function textoMaisAntigo(lista,{agora,passado='mais antigo há',futuro='a 1ª'}={}){
 if(!lista?.total||!lista.maisAntigoEm)return '';
 const ms=agoraParede(agora)-parede(lista.maisAntigoEm);if(!Number.isFinite(ms))return '';
 if(ms<0)return futuro+' '+quando(lista.maisAntigoEm,agora);
 return passado+' '+tempoRelativo(lista.maisAntigoEm,agora).replace(/^há /,'');
}
// Prazo de um item (coluna da direita da lista): {texto, classe ('' | ok | warn | crit), dica}.
// Com quantidade (aulas em risco, SIT): "5 aulas" (crit quando vencido). Vencido: a palavra (padrão "Vencido") com o ícone.
// Ainda vai vencer: "em 9 d" (warn). Já passou: "há 2 d".
export function prazoDoItem(item,{agora,vencido='Vencido'}={}){
 const dica=item?.dica||'';
 if(item?.quantidade!=null)return {texto:plural(item.quantidade,'aula','aulas'),classe:item.vencido?'crit':'',dica};
 if(item?.vencido)return {texto:vencido,classe:'crit',dica};
 const t=tempoRelativo(item?.em,agora);
 return {texto:t,classe:t.startsWith('em ')?'warn':'',dica};
}

// ---------------------------------------------------------------- amostra mínima e ordem
// 14/12/2026 (indicadores de negócio): a taxa da API (TaxaReadDto) vem com valor null abaixo da amostra mínima (n menor
// que amostraMinima); a tela mostra "—" e a dica da API ("Amostra pequena: 5 de 8 provas.") vai no title.
export const semAmostra=t=>!!t&&t.valor==null&&t.amostraMinima!=null&&Number(t.n??0)<Number(t.amostraMinima);
// Posição no ranking: "1º", "2º"... (null: abaixo da amostra, sem posição).
export const textoPosicao=p=>p==null?'—':nf0.format(p)+'º';
// Ordem de uma coluna. direcao: 'desc' ou 'asc'. Sem valor (abaixo da amostra): sempre no fim, nas duas direções.
// Empate: 0 (quem ordena mantém a ordem que veio, a da API: n e nome).
export function compararOrdem(a,b,direcao){
 const va=a==null||a===''?null:a,vb=b==null||b===''?null:b;
 if(va==null||vb==null)return va==null&&vb==null?0:va==null?1:-1;
 const d=typeof va==='string'||typeof vb==='string'?String(va).localeCompare(String(vb),'pt-BR',{sensitivity:'base'}):Number(va)-Number(vb);
 return direcao==='desc'?-d:d;
}
// O melhor primeiro: sentido "maior" = decrescente; "menor" e texto = crescente.
export const direcaoPadrao=sentido=>sentido==='maior'?'desc':'asc';
