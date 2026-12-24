// 14/12/2026 (indicadores por carro): bloco "Carros" das telas de indicadores da Gerência e do Master, com os dados
// prontos de GET api/indicadores/carros. No padrão da tela de alunos: filtros numa linha no topo (busca pela placa,
// situação, categoria com 2 ou mais e, no Master, a unidade com "Todas as unidades"), "Limpar filtros", a contagem e a
// tabela com a coluna Ações (⋯) quando há para onde ir. Enxuto: rótulo, número, seta contra o período anterior e status
// com palavra; a explicação vai só no title. No bloco estreito a tabela vira cartões (sem rolagem lateral).
// As unidades do filtro são só as da resposta (as que o perfil lê); a Gerência não escolhe aqui: o seletor de unidade
// do painel já manda a dela. Fora de index.js de propósito: puxa o menu de ações da equipe (o Instrutor não carrega).
import {el,secao,tabela,botaoLink,estadoVazio,estadoErro} from './componentes.js';
import {formatarValor,textoNumero,variacao,plural} from './formato.js';
import {menuAcoes} from '../menuAcoes.js';

export const SITUACOES_CARRO=Object.freeze({pronto:Object.freeze({texto:'Pronto',classe:'ok'}),indisponivel:Object.freeze({texto:'Indisponível',classe:'warn'}),
 manutencao:Object.freeze({texto:'Em manutenção',classe:'crit'}),reserva:Object.freeze({texto:'Reserva',classe:''})});
const CATEGORIA=Object.freeze({1:'A',2:'B',3:'D'});
const TODAS='';
// 15/12/2026 (pedido do João): 'fora' = tudo o que não está pronto (o cartão Frota disponível abre o bloco assim).
const FORA='fora';
const normal=t=>String(t??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]/g,'');

export const contagemCarros=(mostrados,total,criticos)=>(mostrados===total?plural(total,'carro','carros'):mostrados+' de '+plural(total,'carro','carros'))+(criticos?' · '+plural(criticos,'crítico','críticos'):'');

// Filtro do lado da tela (a lista vem inteira): placa ou modelo, situação e categoria.
export function filtrarCarros(itens,{busca='',situacao='',categoria=''}={}){
 const termo=normal(busca);
 return (itens||[]).filter(c=>(!termo||normal(c.placa).includes(termo)||normal(c.modelo).includes(termo))&&(!situacao||(situacao===FORA?c.situacao!=='pronto':c.situacao===situacao))&&(!categoria||String(c.categoria)===String(categoria)));
}

function selecao(rotulo,opcoes,valor,chave){
 const s=el('select',undefined,'ind-sel');s.dataset.semBusca='';s.dataset.indCarrosFiltro=chave;s.setAttribute('aria-label',rotulo);
 for(const [v,t] of opcoes){const o=el('option',t);o.value=String(v);if(String(v)===String(valor))o.selected=true;s.append(o);}
 s.value=String(valor??'');const l=el('label',undefined,'ind-campo');l.append(el('span',rotulo,'ind-sr'),s);return {campo:l,controle:s};
}

// Número com a seta do período anterior (a dica da API no title).
function comSeta(n){
 const caixa=el('span',undefined,'ind-celula-num');if(n?.dica)caixa.title=n.dica;
 caixa.append(el('span',n?.valor==null?'—':textoNumero(n.valor,n.formato||'numero')));
 const v=variacao(n);if(v){const d=el('span',v.texto,'ind-delta ind-'+v.direcao+(v.classe!==v.direcao?' ind-'+v.classe:''));d.title='Contra o período anterior';caixa.append(d);}
 return caixa;
}
const tag=(texto,classe)=>el('span',texto,'ind-tag'+(classe?' ind-'+classe:''));

// dados: a resposta da API (ou {erro}); null: sem o bloco. opções:
//  ctx: abrir(secao, alvo) e abrirAgendas(filtro) para o ⋯ (sem eles, sem a coluna Ações)
//  escolherUnidade: true = o filtro de unidade com "Todas as unidades" (Master); carregar(unidadeId) relê o bloco
//  hoje e fimSemana: as datas da agenda (testes)
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): recorte (destinos.js: a unidade, a categoria e o período do
// painel). "Ver frota" abre Veículos e recursos já filtrado na unidade e na categoria (ctx.abrirVeiculos); a placa e o ⋯
// abrem os detalhes do carro no bloco certo (ctx.abrirVeiculo(id, {bloco})); Aulas e Ocupação abrem o relatório
// "Veículos e ocupação" do carro no período; Cancel. · faltas, o de cancelamentos do carro; Parado, o Status e manutenção;
// Checklist, os checklists do carro; "Ver agenda", a Consulta de agendas da semana no carro. sec.carros ganha
// filtrar({situacao, categoria, busca}) (o cartão Frota disponível mostra os carros fora de operação).
// 15/12/2026 (exportar os dados): aoBaixar() = o botão de baixar no cabeçalho (chave carros). Segue os filtros da API (o
// período, a categoria e a unidade: quem chama manda a unidade escolhida no bloco), não a busca nem a situação locais.
export function blocoCarros(dados,{ctx={},escolherUnidade=false,carregar,hoje,fimSemana,recorte={},aoBaixar}={}){
 if(dados==null)return null;
 const sec=secao('Carros',[],{chave:'carros',acao:verFrota(ctx,recorte),aoBaixar});
 const caixa=el('div',undefined,'ind-cartao ind-carros');sec.append(caixa);
 let atual=dados,versao=0;const filtro={busca:'',situacao:'',categoria:''};
 async function trocarUnidade(unidadeId){
  if(!carregar)return;const v=++versao;caixa.setAttribute('aria-busy','true');caixa.classList.add('ind-carros-lendo');
  // A leitura com erro mantém as unidades da anterior (o filtro continua lá para trocar).
  try{const r=await carregar(unidadeId||null);if(v!==versao)return;const antes=atual?.unidades||[];atual=r??{itens:[],unidades:antes};if(!atual.unidades?.length)atual={...atual,unidades:antes};}
  catch(e){if(v!==versao)return;atual={...atual,erro:e?.message||'Não foi possível carregar os carros.',unidadeId:unidadeId||null};}
  finally{if(v===versao){caixa.removeAttribute('aria-busy');caixa.classList.remove('ind-carros-lendo');}}
  desenhar();
 }
 function desenhar(){
  const itens=atual?.itens||[],unidades=Array.isArray(atual?.unidades)?atual.unidades:[];
  const barra=el('div',undefined,'ind-filtros ind-carros-filtros');barra.setAttribute('role','search');barra.setAttribute('aria-label','Filtros dos carros');
  if(escolherUnidade&&unidades.length>1){const u=selecao('Unidade',[[TODAS,'Todas as unidades'],...unidades.map(x=>[x.id,x.nome])],atual?.unidadeId??TODAS,'unidade');u.controle.onchange=()=>trocarUnidade(u.controle.value);barra.append(u.campo);}
  const busca=el('input',undefined,'ind-busca');busca.type='search';busca.placeholder='Placa ou modelo';busca.value=filtro.busca;busca.setAttribute('aria-label','Buscar placa ou modelo');busca.dataset.indCarrosFiltro='busca';
  const lb=el('label',undefined,'ind-campo ind-campo-busca');lb.append(el('span','Buscar','ind-sr'),busca);barra.append(lb);
  const sit=selecao('Situação',[[TODAS,'Todas as situações'],...Object.entries(SITUACOES_CARRO).map(([k,s])=>[k,s.texto]),[FORA,'Fora de operação']],filtro.situacao,'situacao');barra.append(sit.campo);
  const cats=[...new Set(itens.map(c=>c.categoria))].sort();let cat=null;
  if(cats.length>1){cat=selecao('Categoria',[[TODAS,'Todas as categorias'],...cats.map(c=>[c,'Categoria '+(CATEGORIA[c]||c)])],filtro.categoria,'categoria');barra.append(cat.campo);}
  const limpar=botaoLink('Limpar filtros',()=>{filtro.busca=filtro.situacao=filtro.categoria='';desenhar();},{semSeta:true,classe:'ind-carros-limpar'});limpar.dataset.indCarrosLimpar='';barra.append(limpar);
  const contagem=el('p',undefined,'ind-carros-contagem');contagem.dataset.indCarrosContagem='';contagem.setAttribute('aria-live','polite');
  const corpo=el('div',undefined,'ind-carros-corpo');
  const aplicar=()=>{
   const lista=filtrarCarros(itens,filtro);contagem.textContent=atual?.erro?'':contagemCarros(lista.length,itens.length,lista.filter(c=>c.critico).length);
   if(atual?.erro){corpo.replaceChildren(estadoErro(atual.erro,carregar?()=>trocarUnidade(atual.unidadeId):null));return;}
   if(!lista.length){corpo.replaceChildren(estadoVazio(itens.length?'Nenhum carro com estes filtros.':'Nenhum carro nesta unidade.'));return;}
   corpo.replaceChildren(tabelaCarros(lista,{ctx,geral:!atual?.unidadeId&&unidades.length>1,hoje,fimSemana,recorte}));
  };
  busca.addEventListener('input',()=>{filtro.busca=busca.value;aplicar();});
  sit.controle.onchange=()=>{filtro.situacao=sit.controle.value;aplicar();};
  if(cat)cat.controle.onchange=()=>{filtro.categoria=cat.controle.value;aplicar();};
  caixa.replaceChildren(barra,contagem,corpo);aplicar();
 }
 // Troca os filtros do bloco (o que não vier fica vazio) e redesenha.
 function filtrar(novo={}){filtro.busca=String(novo.busca??'');filtro.situacao=String(novo.situacao??'');filtro.categoria=String(novo.categoria??'');desenhar();}
 desenhar();
 sec.carros={dados:()=>atual,trocarUnidade,filtrar};
 return sec;
}
// "Ver frota": Veículos e recursos na unidade e na categoria do painel; sem a ida filtrada, a seção (como antes).
function verFrota(ctx,recorte){
 if(typeof ctx.abrirVeiculos==='function')return {texto:'Ver frota',aoClicar:()=>ctx.abrirVeiculos({unidade:recorte.unidade,categoria:recorte.categoria})};
 return typeof ctx.abrir==='function'?{texto:'Ver frota',aoClicar:()=>ctx.abrir('recursos')}:null;
}
// A unidade do carro (Master em "Todas") ou a do painel.
const unidadeDoCarro=(c,recorte)=>c.unidade||recorte.unidade;
// As idas do carro (null sem a função no ctx). 15/12/2026 (revisão): todas com a placa (o id da API pode não ser o do estado).
function idasDoCarro(c,{ctx,hoje,fimSemana,recorte}){
 const veiculo=typeof ctx.abrirVeiculo==='function'?bloco=>()=>ctx.abrirVeiculo(c.id,{bloco,placa:c.placa}):null;
 const relatorio=typeof ctx.abrirRelatorio==='function'?tipo=>()=>ctx.abrirRelatorio({tipo,veiculoId:c.id,placa:c.placa,unidade:unidadeDoCarro(c,recorte),inicio:recorte.inicio,fim:recorte.fim}):null;
 const agenda=typeof ctx.abrirAgendas==='function'?()=>ctx.abrirAgendas({inicio:hoje,fim:fimSemana,veiculoId:c.id,placa:c.placa,unidade:unidadeDoCarro(c,recorte)}):null;
 return {veiculo,relatorio,agenda};
}
// Ações da linha (só as que têm destino): os detalhes do carro (frota, manutenções, checklists) e a agenda da semana.
// Sem abrirVeiculo (laboratório antigo, testes), as idas antigas: a seção e os cartões gerais.
function acoesDoCarro(c,{ctx,hoje,fimSemana,recorte={}}){
 const {veiculo,agenda}=idasDoCarro(c,{ctx,hoje,fimSemana,recorte});
 const abrir=typeof ctx.abrir==='function'?(...a)=>()=>ctx.abrir(...a):()=>null;
 const manutencao=c.situacao==='manutencao'||c.diasParado>0;
 return [['Ver na frota',veiculo?veiculo('frota'):abrir('recursos')],
  ['Ver manutenções',manutencao&&(veiculo?veiculo('frota'):abrir('recursos','[data-op-manutencoes]'))],
  ['Ver alertas do checklist',c.alertaAberto&&(veiculo?veiculo('checklists'):abrir('recursos','[data-op-alertas-checklist]'))],
  ['Ver agenda',agenda]].filter(([,acao])=>acao);
}
// A célula vira botão com a ida (sem ela, como antes).
const comIda=(celula,fn,rotulo)=>fn?{...(celula!=null&&typeof celula==='object'&&!celula.tagName?celula:{texto:celula}),aoClicar:fn,rotulo}:celula;

function tabelaCarros(lista,{ctx,geral,hoje,fimSemana,recorte={}}){
 const comAcoes=lista.some(c=>acoesDoCarro(c,{ctx,hoje,fimSemana,recorte}).length);
 const colunas=[{rotulo:'Carro',esquerda:true},{rotulo:'Situação',esquerda:true},
  {rotulo:'Aulas',dica:'Aulas dadas com o carro no período, contra o período anterior.'},
  {rotulo:'Ocupação',dica:'Aulas ÷ horários da grade com o carro pronto, contra o período anterior.'},
  {rotulo:'Cancel. · faltas',dica:'Aulas canceladas (sem a antecipação) e faltas no período.'},
  {rotulo:'Parado',dica:'Dias de grade em manutenção ou bloqueio no período.'},
  {rotulo:'Checklist',dica:'Checklists com item a ver ou avaria no período.'},
  ...(comAcoes?[{rotulo:'Ações',classe:'ind-acoes'}]:[])];
 const linhas=lista.map(c=>{
  const {veiculo,relatorio}=idasDoCarro(c,{ctx,hoje,fimSemana,recorte});
  const carro=el('span',undefined,'ind-carro');
  if(veiculo){const b=botaoLink(c.placa,veiculo('frota'),{semSeta:true,rotulo:'Abrir os detalhes do carro '+c.placa});b.dataset.indCarroAbrir=c.id;carro.append(b);}
  else carro.append(el('strong',c.placa));
  const sub=[c.modelo,geral?c.unidade:null].filter(Boolean).join(' · ');if(sub)carro.append(el('span',sub,'ind-carro-sub'));
  if(c.critico&&c.alerta){const t=tag(c.alerta,'crit');t.dataset.indCarroAlerta='';carro.append(t);}
  const s=SITUACOES_CARRO[c.situacao]||{texto:c.situacao||'—',classe:''};
  const checklist=el('span',undefined,'ind-celula-num');checklist.append(el('span',formatarValor(c.checklistsComProblema??0,'numero')));if(c.alertaAberto)checklist.append(tag('Aberto','crit'));
  const celulas=[{no:carro},{no:tag(s.texto,s.classe)},
   comIda({no:comSeta(c.realizadas)},relatorio?.('veiculos'),'Aulas de '+c.placa+': abrir o relatório do carro'),
   comIda({no:comSeta(c.ocupacao)},relatorio?.('veiculos'),'Ocupação de '+c.placa+': abrir o relatório do carro'),
   comIda(formatarValor(c.canceladas??0,'numero')+' · '+formatarValor(c.faltas??0,'numero'),relatorio?.('cancelamentos'),'Cancelamentos de '+c.placa+': abrir o relatório'),
   comIda(c.diasParado?textoNumero(c.diasParado,'dias'):'0',veiculo?.('frota'),'Dias parado de '+c.placa+': abrir o status e as manutenções'),
   comIda({no:checklist},veiculo?.('checklists'),'Checklists de '+c.placa+': abrir os checklists do carro')];
  if(comAcoes){const acoes=acoesDoCarro(c,{ctx,hoje,fimSemana,recorte});if(acoes.length){const m=menuAcoes(c.placa,acoes);m.gatilho.dataset.indCarroAcoes=c.id;celulas.push({no:m.caixa});}else celulas.push({texto:' '});}
  return {chave:c.id,celulas};
 });
 return tabela({rotulo:'Indicadores por carro',colunas,linhas,cartoes:true});
}
