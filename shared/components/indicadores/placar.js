// 14/12/2026 (indicadores de negócio): a tabela ordenável dos indicadores (placares das unidades do Master e ranking dos
// instrutores), no padrão da tela de alunos: filtros numa linha no topo (busca, "Ordenar por" e o que o bloco pedir), a
// contagem e a tabela com Ações (⋯). Regras do João:
//  - ordenar pela coluna (clique no cabeçalho ou "Ordenar por", que fica também no celular, onde o cabeçalho some):
//    o padrão é o melhor primeiro (pelo sentido do indicador) e quem está abaixo da amostra fica sempre no fim, com "—";
//  - a posição (1º, 2º...) é a da coluna ordenada (o melhor primeiro); abaixo da amostra, sem posição;
//  - cada célula: o valor, a seta contra o período anterior e, embaixo, a linha curta (bruta · n); a explicação e a
//    amostra pequena ("Amostra pequena: 5 de 8 provas.") ficam no title.
// Fora de index.js de propósito: puxa o menu de ações da equipe (o Instrutor não carrega).
import {el,tabela,legendaDestaque,estadoVazio} from './componentes.js';
import {textoNumero,variacao,textoPosicao,compararOrdem,direcaoPadrao,plural} from './formato.js';
import {menuAcoes} from '../menuAcoes.js';
import {botaoBaixar} from './exportar.js';

export const textoValor=(v,formato='numero')=>v==null?'—':textoNumero(v,formato);
const normal=t=>String(t??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLocaleLowerCase('pt-BR');

// "Amostra pequena: 5 de 8." quando a API não mandou a dica (a dela já vem assim).
export function dicaAmostra(t){
 if(!t)return '';
 if(t.dica)return t.dica;
 return t.valor==null&&t.n!=null&&t.amostraMinima!=null&&Number(t.n)<Number(t.amostraMinima)?'Amostra pequena: '+t.n+' de '+t.amostraMinima+'.':'';
}
// A linha curta embaixo do valor: "bruta 72% · n 23" (a bruta só onde ela difere da ajustada) ou "n 5" abaixo da amostra.
export function linhaAmostra(t,formato,{bruta=true}={}){
 if(!t||t.n==null)return '';
 const partes=[];
 if(bruta&&t.valor!=null&&t.bruta!=null&&Number(t.bruta)!==Number(t.valor))partes.push('bruta '+textoNumero(t.bruta,formato));
 partes.push('n '+t.n);
 return partes.join(' · ');
}

// Célula de número para tabela(): {no, destaque, dica}. n: o bloco da API (TaxaReadDto ou NumeroReadDto ou a célula do
// placar); formato e sentido vêm da coluna quando a célula não traz.
export function celulaNumero(n,{formato,sentido,sub,dica,destaque}={}){
 const f=formato||n?.formato||'numero',s=sentido||n?.sentido||'maior';
 const caixa=el('span',undefined,'ind-celula-num ind-celula-taxa'),linha=el('span',undefined,'ind-celula-linha');
 linha.append(el('span',textoValor(n?.valor,f),'ind-celula-val'));
 const v=variacao({valor:n?.valor,variacao:n?.variacao,formato:f,sentido:s});
 if(v){const d=el('span',v.texto,'ind-delta ind-'+v.direcao+(v.classe!==v.direcao?' ind-'+v.classe:''));d.title='Contra o período anterior';linha.append(d);}
 caixa.append(linha);
 if(sub)caixa.append(el('span',sub,'ind-celula-sub'));
 return {no:caixa,dica:dica??dicaAmostra(n),destaque:destaque??null};
}

// ---------------------------------------------------------------- ordem
// defs: as colunas. Cada uma: {rotulo, dica, esquerda, classe, celula(linha, {posicao}), ordem: {valor(linha), sentido
// ('maior' | 'menor' | 'texto'), rotulo}}. A coluna sem "ordem" não ordena.
export const criarOrdem=(defs,indice)=>({indice,direcao:direcaoPadrao(defs[indice]?.ordem?.sentido)});
export function alternarOrdem(ordem,defs,indice){
 if(ordem?.indice===indice)return {indice,direcao:ordem.direcao==='asc'?'desc':'asc'};
 return criarOrdem(defs,indice);
}
// Ordem estável: o empate mantém a ordem da API (n e nome).
export function ordenarLinhas(linhas,defs,ordem){
 const d=defs[ordem?.indice]?.ordem;if(!d)return [...linhas];
 return [...linhas].sort((a,b)=>compararOrdem(d.valor(a),d.valor(b),ordem.direcao));
}
// Posição de cada linha pela coluna (o melhor primeiro), só de quem tem valor.
export function posicoes(linhas,ordemDef){
 if(!ordemDef)return new Map();
 const com=linhas.filter(l=>ordemDef.valor(l)!=null).sort((a,b)=>compararOrdem(ordemDef.valor(a),ordemDef.valor(b),direcaoPadrao(ordemDef.sentido)));
 return new Map(com.map((l,i)=>[l,i+1]));
}
function seletorOrdem(defs,ordem,aoEscolher){
 const s=el('select',undefined,'ind-sel');s.dataset.semBusca='';s.dataset.indOrdem='';s.setAttribute('aria-label','Ordenar por');
 defs.forEach((d,i)=>{if(!d.ordem)return;const o=el('option','Ordenar: '+(d.ordem.rotulo||d.rotulo));o.value=String(i);s.append(o);});
 s.value=String(ordem.indice);s.onchange=()=>aoEscolher(Number(s.value));
 const l=el('label',undefined,'ind-campo');l.append(el('span','Ordenar por','ind-sr'),s);return {campo:l,controle:s};
}

// O bloco: barra de filtros, contagem e a tabela. opções:
//  rotulo (a tabela e a barra) · chave (data-ind-bloco) · defs · itens · padrao (a coluna da ordem inicial) ·
//  posicaoPadrao (a coluna da posição quando a ordem é por texto) · rodape (linhas fixas no pé, ex.: a Rede: {chave,
//  celulas}) · buscar(item)=>texto (com ele, a busca) · rotuloBusca · extras (nós antes da busca, ex.: unidade) ·
//  contagem(mostrados, itens)=>texto · vazio · semResultado · legenda (true: "Melhor/Pior que a rede" quando há destaque) ·
//  textoMelhor e textoPior (o texto do leitor de tela da célula com destaque) · aoBaixar() e rotuloBaixar (15/12/2026: o
//  botão de baixar no fim da barra de filtros; padrão do rótulo: rotulo).
export function blocoOrdenavel({rotulo,chave,defs,itens=[],padrao=0,posicaoPadrao=padrao,rodape=[],buscar,rotuloBusca='Buscar',extras=[],contagem,
 vazio='Nada no período.',semResultado='Nada com estes filtros.',legenda=false,textoMelhor='melhor que a rede',textoPior='pior que a rede',aoBaixar,rotuloBaixar}={}){
 const caixa=el('div',undefined,'ind-cartao ind-bloco');if(chave)caixa.dataset.indBloco=chave;
 let ordem=criarOrdem(defs,padrao),termo='';
 const barra=el('div',undefined,'ind-filtros ind-bloco-filtros');barra.setAttribute('role','search');barra.setAttribute('aria-label','Filtros: '+rotulo);
 for(const x of extras)if(x)barra.append(x);
 let busca=null,limpar=null;
 if(typeof buscar==='function'){
  busca=el('input',undefined,'ind-busca');busca.type='search';busca.placeholder=rotuloBusca;busca.setAttribute('aria-label',rotuloBusca);busca.dataset.indBusca='';
  const lb=el('label',undefined,'ind-campo ind-campo-busca');lb.append(el('span',rotuloBusca,'ind-sr'),busca);barra.append(lb);
  busca.addEventListener('input',()=>{termo=busca.value;desenhar();});
 }
 const sel=seletorOrdem(defs,ordem,i=>{ordem=criarOrdem(defs,i);desenhar();});barra.append(sel.campo);
 if(busca){limpar=el('button','Limpar filtros','ind-link ind-sem-seta ind-bloco-limpar');limpar.type='button';limpar.dataset.indLimpar='';
  limpar.onclick=e=>{e?.preventDefault?.();termo='';busca.value='';ordem=criarOrdem(defs,padrao);desenhar();};barra.append(limpar);}
 const baixar=botaoBaixar({rotulo:rotuloBaixar||rotulo,aoBaixar});if(baixar)barra.append(baixar);
 const cont=el('p',undefined,'ind-bloco-contagem');cont.dataset.indContagem='';cont.setAttribute('aria-live','polite');
 const corpo=el('div',undefined,'ind-bloco-corpo');
 caixa.append(barra,cont,corpo);
 function desenhar(){
  sel.controle.value=String(ordem.indice);
  const t=normal(termo).trim(),lista=t&&buscar?itens.filter(i=>normal(buscar(i)).includes(t)):itens;
  cont.textContent=contagem?contagem(lista,itens):'';
  if(!itens.length){corpo.replaceChildren(estadoVazio(vazio));return;}
  if(!lista.length){corpo.replaceChildren(estadoVazio(semResultado));return;}
  const ordenadas=ordenarLinhas(lista,defs,ordem),texto=defs[ordem.indice]?.ordem?.sentido==='texto';
  const pos=posicoes(itens,defs[texto?posicaoPadrao:ordem.indice]?.ordem);
  const linhas=[...ordenadas.map(i=>({chave:i.id??i.unidadeId??i.chave,celulas:defs.map(d=>d.celula(i,{posicao:pos.get(i)??null}))})),
   ...rodape.map(r=>({...r,classe:'ind-rede'}))];
  const tab=tabela({rotulo,cartoes:true,textoMelhor,textoPior,ordem,aoOrdenar:i=>{ordem=alternarOrdem(ordem,defs,i);desenhar();},
   colunas:defs.map(d=>({rotulo:d.rotulo,dica:d.dica,esquerda:d.esquerda,classe:d.classe,ordenavel:!!d.ordem})),linhas});
  const comDestaque=legenda&&linhas.some(l=>l.celulas.some(c=>c?.destaque==='melhor'||c?.destaque==='pior'));
  corpo.replaceChildren(...[tab,comDestaque?legendaDestaque():null].filter(Boolean));
 }
 desenhar();
 caixa.ordem={atual:()=>({...ordem}),ordenar:i=>{ordem=alternarOrdem(ordem,defs,i);desenhar();}};
 return caixa;
}

// Colunas que se repetem: a posição e as ações (⋯).
export const colunaPosicao=(dica='Posição pela coluna ordenada (o melhor primeiro). Abaixo da amostra mínima, sem posição.')=>({rotulo:'Pos.',dica,classe:'ind-pos',
 celula:(_,{posicao})=>({texto:textoPosicao(posicao),dica:posicao==null?'Sem posição: abaixo da amostra mínima.':''})});
export function colunaAcoes(nome,acoes){
 return {rotulo:'Ações',classe:'ind-acoes',celula:i=>{const lista=acoes(i).filter(([,a])=>a);if(!lista.length)return {texto:' '};const m=menuAcoes(nome(i),lista);return {no:m.caixa};}};
}

// ---------------------------------------------------------------- placar das unidades (Master)
// placar: o PlacarReadDto da API ({colunas, linhas, rede}). opções: chave, rotulo, aoAbrirUnidade(unidadeId) (o nome da
// unidade e o ⋯ "Abrir a unidade"), posicao (true: a coluna Pos.), bruta (as colunas em que a linha curta mostra a bruta),
// padrao (a chave da coluna da ordem inicial; sem ela, a ordem da API).
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): aoAbrirCelula(unidadeId, chaveColuna, linha) faz cada
// célula de número da unidade abrir o bloco daquele número; aoAbrirRede(chaveColuna) faz o mesmo na linha da Rede.
// 15/12/2026: acoes(linha) → [[texto, ação]] a mais no ⋯ da unidade (ex.: "Ver instrutores da unidade").
// 15/12/2026 (exportar): aoBaixar() e rotuloBaixar = o botão de baixar do placar (um só, na barra de filtros).
export function placarOrdenado(placar,{chave,rotulo,aoAbrirUnidade,aoAbrirCelula,aoAbrirRede,acoes,posicao=false,brutas=[],padrao,textoUnidades=['unidade','unidades'],aoBaixar,rotuloBaixar}={}){
 const colunas=placar?.colunas||[],linhas=placar?.linhas||[];
 const dicaColuna=c=>[c.dica,c.amostraMinima?'Amostra mínima: '+c.amostraMinima+'.':''].filter(Boolean).join(' ');
 const abrir=typeof aoAbrirUnidade==='function';
 const nome={rotulo:'Unidade',esquerda:true,classe:'ind-nome',ordem:{valor:l=>l.unidade,sentido:'texto',rotulo:'Unidade (A–Z)'},
  celula:l=>abrir&&l.unidadeId?{no:botaoUnidade(l,aoAbrirUnidade)}:l.unidade};
 const destinoCelula=(l,c)=>l===placar?.rede?typeof aoAbrirRede==='function'&&{aoClicar:()=>aoAbrirRede(c.chave),rotulo:'Abrir '+c.rotulo+' da rede'}
  :typeof aoAbrirCelula==='function'&&l.unidadeId&&{aoClicar:()=>aoAbrirCelula(l.unidadeId,c.chave,l),rotulo:'Abrir '+c.rotulo+' de '+l.unidade};
 const defs=[...(posicao?[colunaPosicao()]:[]),nome,
  ...colunas.map(c=>({chaveColuna:c.chave,rotulo:c.rotulo,dica:dicaColuna(c),ordem:{valor:l=>l.celulas?.[c.chave]?.valor??null,sentido:c.sentido,rotulo:c.rotulo},
   celula:l=>({...celulaDoPlacar(l.celulas?.[c.chave],c,{bruta:brutas.includes(c.chave)}),...(destinoCelula(l,c)||{})})})),
  ...(abrir?[colunaAcoes(l=>l.unidade,l=>[['Abrir a unidade',l.unidadeId&&(()=>aoAbrirUnidade(l.unidadeId))],...(l.unidadeId&&typeof acoes==='function'?acoes(l)||[]:[])])]:[])];
 const iPadrao=padrao?defs.findIndex(d=>d.chaveColuna===padrao):-1;
 const iNome=defs.indexOf(nome);
 const rede=placar?.rede?[{chave:'rede',celulas:defs.map(d=>d===nome?(placar.rede.unidade||'Rede'):d.classe==='ind-pos'||d.classe==='ind-acoes'?{texto:' '}:d.celula(placar.rede,{posicao:null}))}]:[];
 // A linha da Rede: sem destaque (ela é a referência).
 for(const r of rede)r.celulas=r.celulas.map(c=>c&&typeof c==='object'&&!('nodeType' in c)&&!('tagName' in c)?{...c,destaque:null}:c);
 return blocoOrdenavel({rotulo,chave,defs,itens:linhas,padrao:iPadrao>=0?iPadrao:iNome,posicaoPadrao:iPadrao>=0?iPadrao:iNome,rodape:rede,legenda:true,aoBaixar,rotuloBaixar,
  contagem:(m,t)=>m.length===t.length?plural(t.length,...textoUnidades):m.length+' de '+plural(t.length,...textoUnidades),vazio:'Nenhuma unidade ativa.'});
}
function botaoUnidade(l,aoAbrir){
 const b=el('button',l.unidade,'ind-link ind-sem-seta');b.type='button';b.dataset.indAbrirUnidade=l.unidadeId;b.setAttribute('aria-label','Abrir a unidade '+l.unidade);
 b.onclick=e=>{e?.preventDefault?.();aoAbrir(l.unidadeId);};return b;
}
// A célula do placar (CelulaPlacarReadDto) com o formato e o sentido da coluna.
export function celulaDoPlacar(cel,c,{bruta=false}={}){
 const t={...cel,formato:c.formato,sentido:c.sentido,amostraMinima:c.amostraMinima};
 return celulaNumero(t,{sub:linhaAmostra(t,c.formato,{bruta}),destaque:cel?.destaque??null});
}
