// 06/12/2026 (indicadores): bloco do Início do Instrutor (celular primeiro), com GET api/indicadores/instrutor/me. Só o
// que o João escolheu, no visual enxuto:
// 1) "Aulas sem presença marcada": contagem, a mais antiga e até 3 aulas. Cada aula traz os botões que já existem na
//    agenda ("Aula realizada" e "Aluno faltou", os mesmos de ctx.linha, com a confirmação de sempre); o toque na aula abre
//    Minha agenda naquele dia e "Ver todos" (só quando há mais aulas do que as mostradas) abre o dia da mais antiga. Sem
//    nenhuma aula pendente, a lista não aparece.
// 2) "Neste mês": Aulas dadas, Aprovação na 1ª e Minha satisfação. Rótulo, valor e seta contra o mesmo trecho do mês
//    passado; a explicação fica só no title. Sem seletor de período: é sempre o mês corrente.
// ctx (instrutor/js/painel.js, indicadoresDoInicio): servico.indicadores(), estado() (estado().aulas, no formato da
// tela), linha(aula) (a linha da agenda, de onde saem os botões), abrirAgendaNoDia(dia), avisar(texto) e aoLer() (07/12/2026:
// o fim de cada leitura, pronta, sem rota ou com erro). agora: só nos testes (hora de Brasília fixa). Devolve
// {redesenhar()}: o painel chama a cada novo desenho do Início.
// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): cada número e
// cada aula leva ao lugar dela, já filtrado. ctx.abrirAgendaNoDia(dia,{aulaId}) abre Minha agenda no dia com a aula
// escolhida (o quadro com "Aula realizada" e "Aluno faltou"); ctx.abrirHistorico({filtro,situacao,mes,periodo,provas})
// abre o Histórico na aba e no filtro (instrutor/js/historico.js, pedidoHistorico). Sem a ida no ctx, nada vira clicável.
// As idas dos números do Início que ficam fora do bloco (painel.js) também saem daqui: ligarMetrica, ligarProximaAula,
// ligarDesempenho, ligarSemana e ligarSemPresencaNoHistorico (idas = {abrirAgendaNoDia, abrirHistorico, hoje()}).
// 15/12/2026 (pedido do João: "um botão de baixar em cada indicador com os dados usados"): a lista e cada cartão do mês
// ganham o botão de baixar das peças comuns (exportar.js) com a chave do contrato: semPresenca, aulasDadas e
// aprovacaoMeusAlunosPrimeira ("Minha satisfação" fica sem, como na API). Sem filtro: a API só devolve os dados dele.
// O serviço: ctx.servico.exportarIndicadorInstrutor (laboratório e demonstração local) ou, no serviço da API
// (demonstracao === false), o exportarIndicadorInstrutor de services/instrutorIntegrado.js, carregado só no clique
// (painel.js não muda). Sem serviço, sem botão. O erro vira o aviso curto do próprio bloco (exportar.js).
import * as C from '../../shared/components/indicadores/index.js';
import {agoraBrasil} from '../../shared/js/calendario.js';

const MAXIMO=3,RELER_MS=300000;
const DICA_LISTA='Aulas confirmadas que já começaram e ainda estão sem presença ou falta.';
const CSS=new URL('../css/indicadoresInstrutor.css',import.meta.url).href;

export async function montarIndicadoresInstrutor(host,ctx={}){
 carregarCss();
 const baixar=baixadorDoInstrutor(ctx.servico);
 let lido=ctx.estado?.(),em=Date.now();
 const api=await C.montarPainelIndicadores(host,{chave:'instrutor',rotulo:'Meus indicadores',
  carregar:async()=>(await ctx.servico?.indicadores?.())??null,
  semRota:()=>{host.hidden=true;},
  // 07/12/2026 (indicadores): o painel tira ou devolve o "Realizadas no mês" do Início conforme o fim de cada leitura.
  aoLer:()=>ctx.aoLer?.(),
  desenhar:d=>[secaoSemPresenca(d?.semPresenca,ctx,baixar),secaoMes(d?.mes,ctx,baixar)]});
 // Relê quando os dados do painel mudaram (presença ou falta marcada, aqui ou na agenda) ou a cada 5 minutos.
 return {redesenhar(){
  if(host.hidden)return;const atual=ctx.estado?.();
  if(assinatura(atual)===assinatura(lido)&&Date.now()-em<RELER_MS)return;
  lido=atual;em=Date.now();api.recarregar();
 }};
}
// Quantas aulas já têm presença ou falta: muda quando o instrutor marca uma.
const assinatura=e=>(e?.aulas||[]).filter(a=>[5,6].includes(a.status)).length;

// ---------------------------------------------------------------- baixar os dados
// Quem exporta: o próprio serviço (laboratório, demonstração) ou o da API, importado só no clique.
export function exportadorDoInstrutor(servico){
 if(typeof servico?.exportarIndicadorInstrutor==='function')return servico;
 if(servico?.demonstracao===false)return {exportarIndicadorInstrutor:async chave=>(await import('./services/instrutorIntegrado.js')).exportarIndicadorInstrutor(chave)};
 return null;
}
// chave => aoBaixar (undefined sem o serviço: as peças não põem o botão).
const baixadorDoInstrutor=servico=>{const s=exportadorDoInstrutor(servico);return s?C.baixador(s,'instrutor',{}):()=>undefined;};

// ---------------------------------------------------------------- aulas sem presença marcada
function secaoSemPresenca(lista,ctx,baixar=()=>undefined){
 const total=Number(lista?.total)||0;if(!total)return null;
 const agora=ctx.agora,abrirDia=funcao(ctx.abrirAgendaNoDia),abrirHist=funcao(ctx.abrirHistorico);
 // O item da API ({agendamentoId, aluno, inicio, veiculo}) no formato das listas comuns.
 const itens=(lista.itens||[]).slice(0,MAXIMO).map(i=>({id:i.agendamentoId,tipo:'aula',titulo:i.aluno||'Aluno',detalhe:i.veiculo||'',em:i.inicio,dica:abrirDia?'Abrir em Minha agenda':''}));
 // 15/12/2026 (pedido do João): a aula abre a agenda do dia já com ela escolhida. A lista toda (título, número e "Ver
 // todos") abre o Histórico completo em "Sem presença", desde a mais antiga (todas as pendentes, de todos os dias). Sem
 // o Histórico no ctx, "Ver todos" fica como antes: o dia da mais antiga.
 const desde=dia(lista.maisAntigoEm||itens[0]?.em);
 const todas=abrirHist?()=>abrirHist({filtro:'completo',situacao:'pendentes',...(desde?{periodo:{inicio:desde}}:{})}):abrirDia?()=>abrirDia(desde):null;
 const bloco=C.blocoLista({total,maisAntigoEm:lista.maisAntigoEm,itens},{titulo:'Aulas sem presença marcada',chave:'semPresenca',agora,aoBaixar:baixar('semPresenca'),
  // 15/12/2026: o horário vai na 1ª coluna da linha (como nas linhas da agenda), não mais solto à direita.
  item:()=>({meta:null}),
  aoAbrirItem:abrirDia?i=>abrirDia(dia(i.em),{aulaId:i.id}):undefined,
  aoVerTodos:todas&&total>itens.length?todas:undefined,
  aoAbrirLista:abrirHist?todas:false});
 // Revisão (15/12/2026): a dica vai no botão do título (o title "Ver todos" dele escondia a do h3); sem botão, no h3.
 const h=bloco.querySelector('[data-ind-abrir-lista="titulo"]')||bloco.querySelector('.ind-lista-titulo');if(h)h.title=DICA_LISTA;
 for(const li of bloco.querySelectorAll('[data-ind-item]')){
  const item=itens.find(i=>mesmoId(i.id,li.dataset.indItem)),botoes=botoesDaAula(item,ctx);
  // 15/12/2026: linha em 3 colunas (horário | aluno e veículo | botões), no padrão das linhas da agenda; "Aula realizada"
  // em destaque, como no detalhe da aula.
  const hora=document.createElement('span');hora.className='in-ind-quando';hora.textContent=C.quando(item?.em,agora);
  li.children?.[0]?.prepend?.(hora);
  for(const b of botoes)if(b.dataset.registrar==='5')b.classList.add('in-primary');
  if(!botoes.length)continue;
  const acoes=document.createElement('div');acoes.className='in-ind-acoes';acoes.setAttribute('role','group');acoes.setAttribute('aria-label','Registrar a aula de '+item.titulo);
  acoes.append(...botoes);li.append(acoes);
  // 14/12/2026: a última aula do aluno ganha o mesmo selo da agenda (a presença abre a avaliação final).
  const daAula=(ctx.estado?.()?.aulas||[]).find(x=>mesmoId(x.id,item.id));
  if(daAula?.ultimaAula){const selo=document.createElement('span');selo.className='in-badge in-ultima-aula';selo.textContent='Última aula';li.querySelector('.ind-item-txt strong')?.after(selo);}
 }
 return C.secao(null,bloco,{chave:'semPresenca',rotulo:'Aulas sem presença marcada'});
}
// Os botões "Aula realizada" e "Aluno faltou" da própria agenda (ctx.linha), quando a aula está nos dados do painel e
// ainda confirmada. Sem ela (ou sem linha, como no laboratório), a aula só abre a agenda do dia.
function botoesDaAula(item,ctx){
 if(!item||typeof ctx.linha!=='function')return [];
 const aula=(ctx.estado?.()?.aulas||[]).find(a=>mesmoId(a.id,item.id));if(!aula||aula.status!==1)return [];
 let botoes=[];try{botoes=[...ctx.linha(aula).querySelectorAll('[data-registrar]')];}catch{return [];}
 return botoes;
}
export const mesmoId=(a,b)=>a!=null&&b!=null&&String(a).toLowerCase()===String(b).toLowerCase();
// O dia (Brasília) de um horário: sem fuso, o texto já é de Brasília; com Z ou deslocamento, converte (uma aula da noite
// em UTC não cai no dia seguinte).
export function dia(em){
 const s=String(em||'');if(!s)return undefined;
 if(/(Z|[+-]\d{2}:?\d{2})$/i.test(s)&&Number.isFinite(Date.parse(s)))return agoraBrasil(new Date(s)).slice(0,10);
 return s.slice(0,10)||undefined;
}
const funcao=f=>typeof f==='function'?f:null;

// ---------------------------------------------------------------- números do mês
// 06/12/2026 (indicadores): "Minha satisfação" só aparece quando a API manda a média (hoje vem sempre sem valor, pela
// tarefa 8): um cartão fixo em "—" é informação à toa.
const semValor=n=>!n||(n.valor==null&&n.anterior==null);
// 15/12/2026 (pedido do João): "Aulas dadas" abre o Histórico completo do mês atual em Realizadas. "Minha satisfação"
// fica sem clique (as notas ficam com a autoescola, tarefa 8).
function secaoMes(mes,ctx={},baixar=()=>undefined){
 if(!mes)return null;
 const hist=funcao(ctx.abrirHistorico);
 return C.secao('Neste mês',C.gradeNumeros([
  numeroClicavel(mes.aulasDadas,{rotulo:'Aulas dadas',chave:'aulasDadas',aoBaixar:baixar('aulasDadas'),rotuloBaixar:'Aulas dadas (neste mês)'},hist&&(()=>hist({filtro:'completo',situacao:'5'})),'Abrir as realizadas do mês no Histórico'),
  aprovacao(mes.aprovacaoMeusAlunosPrimeira,hist,baixar('aprovacaoMeusAlunosPrimeira')),
  semValor(mes.minhaSatisfacao)?null:C.cartaoNumero(mes.minhaSatisfacao,{rotulo:'Minha satisfação',chave:'minhaSatisfacao'})]),{chave:'mes'});
}

// 14/12/2026 (indicadores de negócio): a aprovação na 1ª prova prática feita dos alunos dele (AprovacaoInstrutorReadDto),
// pela mesma conta da Gerência (peso das aulas dele, ajustada), em janela móvel de 90 dias (no mês quase nunca daria as 8
// provas da amostra mínima). Abaixo de 8, "—" com a dica no title. Embaixo, a mediana de aulas até a prova dos alunos
// dele e a da unidade. Só os números dele: sem ranking, sem colegas e sem nota de aula.
// 15/12/2026 (pedido do João): a lista dos alunos com a 1ª prova e o resultado pede rota na API; até lá, o cartão abre
// Histórico > Provas em "Todos" (as provas com o veículo dele), o lugar mais próximo.
function aprovacao(a,hist,aoBaixar){
 if(!a)return null;
 const dias=a.dias||90,extra=a.medianaAulas!=null
  ?[C.negrito(C.formatarValor(a.medianaAulas,'aulas')),' ',Number(a.medianaAulas)===1?'aula':'aulas',' até a prova',...(a.medianaAulasUnidade!=null?[' · unidade ',C.negrito(C.formatarValor(a.medianaAulasUnidade,'aulas'))]:[])]
  :null;
 return numeroClicavel(a,{rotulo:'Aprovação na 1ª · '+dias+' dias',chave:'aprovacaoMeusAlunosPrimeira',extra,aoBaixar},
  hist&&(()=>hist({filtro:'provas',provas:'todos'})),'Abrir as provas no Histórico','sem amostra');
}
// Revisão (15/12/2026): o aria-label do cartão clicável é o texto dele (rótulo, valor, variação, status e a linha de
// baixo) mais a ida; só a ida escondia o número do leitor de tela (os filhos de um botão não são lidos).
function numeroClicavel(n,opcoes,aoClicar,acao,semValor){
 const c=C.cartaoNumero(n,{...opcoes,aoClicar:aoClicar||undefined});
 if(aoClicar)c.setAttribute('aria-label',textoDoCartao(c,{semValor})+'. '+acao);
 return c;
}

// ---------------------------------------------------------------- idas do Início (painel.js)
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): os números do Início que ficam fora do bloco viram botões
// (role, teclado, foco visível e cursor; instrutor/css/indicadoresInstrutor.css) com a explicação só no title e no
// aria-label. Cada um abre a tela que mostra aquele número, já filtrada. Sem a ida, nada muda.
const hojeDe=idas=>(typeof idas?.hoje==='function'?idas.hoje():idas?.hoje)||agoraBrasil().slice(0,10);
function botaoDoCartao(no,acao,aoClicar,nome=textoDoCartao(no)){
 carregarCss();no.classList.add('in-abre');no.title=acao;
 return C.tornarClicavel(no,aoClicar,(nome?nome+'. ':'')+acao);
}
// Revisão (15/12/2026): o texto de um cartão para o nome do botão, em partes separadas por ponto: cada filho; numa
// lista de campos (dl), "Horário: 14:00"; a variação com "contra o período anterior"; "—" vira semValor. Partes com
// aria-hidden ficam fora. Serve aos cartões do bloco e aos do Início (painel.js).
const nos=n=>[...(n?.childNodes||n?.children||[])];
const ehTexto=n=>n.nodeType===3||n.tagName==='#TEXT';
const limpo=t=>String(t??'').replace(/\s+/g,' ').trim();
export function textoDoCartao(no,{semValor='sem valor'}={}){
 return nos(no).filter(n=>!ehTexto(n)).map(n=>parte(n,semValor)).filter(Boolean).join('. ');
}
function parte(n,semValor){
 if(ehTexto(n))return limpo(n.textContent);
 // O botão de baixar do cartão não entra no nome do cartão (tem o nome dele).
 if(n.getAttribute?.('aria-hidden')==='true'||n.dataset?.indBaixar!=null)return '';
 const elementos=nos(n).filter(x=>!ehTexto(x));
 if(n.tagName==='DL')return elementos.map(d=>nos(d).filter(x=>!ehTexto(x)).map(x=>limpo(x.textContent)).filter(Boolean).join(': ')).filter(Boolean).join(', ');
 if(n.classList?.contains('ind-delta'))return limpo(n.textContent)&&limpo(n.textContent)+' contra o período anterior';
 if(!elementos.length){const t=limpo(n.textContent);return t==='—'?semValor:t;}
 // Texto solto com elementos no meio (o valor com a unidade, a linha de baixo com negrito): o texto corrido.
 if(limpo(n.textContent)!==limpo(elementos.map(x=>x.textContent).join('')))return emLinha(n);
 return elementos.map(x=>parte(x,semValor)).filter(Boolean).join(', ');
}
function emLinha(n){
 let t='';for(const x of nos(n)){const s=x.textContent||'';if(!s)continue;
  if(!ehTexto(x)&&t&&!/\s$/.test(t)&&!/^\s/.test(s)&&!x.classList?.contains('ind-colado'))t+=' ';t+=s;}
 // Sem os nós de texto (o DOM dos testes), fica o textContent.
 const sem=s=>String(s).replace(/\s/g,'');return sem(t)===sem(n.textContent)?limpo(t):limpo(n.textContent);
}
// Números do dia (chave = data-metrica): agendadas → Minha agenda de hoje; realizadas e faltas de hoje → Histórico
// completo de hoje em Realizadas ou Faltas; realizadas no mês → Histórico completo do mês em Realizadas.
export function idaDaMetrica(chave,hoje){
 const hojeAHoje={inicio:hoje,fim:hoje};
 return ({
  agendadas:{acao:'Abrir Minha agenda de hoje',agenda:{dia:hoje}},
  realizadas:{acao:'Abrir as realizadas de hoje no Histórico',historico:{filtro:'completo',situacao:'5',periodo:hojeAHoje}},
  faltas:{acao:'Abrir as faltas de hoje no Histórico',historico:{filtro:'completo',situacao:'6',periodo:hojeAHoje}},
  'realizadas-mes':{acao:'Abrir as realizadas do mês no Histórico',historico:{filtro:'completo',situacao:'5'}}})[chave]||null;
}
function irPara(ida,idas){
 if(ida.agenda)return idas.abrirAgendaNoDia(ida.agenda.dia,ida.agenda.aulaId!=null?{aulaId:ida.agenda.aulaId}:undefined);
 return idas.abrirHistorico(ida.historico);
}
const podeIr=(ida,idas)=>!!ida&&(ida.agenda?!!funcao(idas?.abrirAgendaNoDia):!!funcao(idas?.abrirHistorico));
export function ligarMetrica(cartao,chave,idas){
 const ida=idaDaMetrica(chave,hojeDe(idas));if(!cartao||!podeIr(ida,idas))return cartao;
 return botaoDoCartao(cartao,ida.acao,()=>irPara(ida,idas));
}
// "Próxima aula": Minha agenda de hoje com ela escolhida (o quadro da direita). O nome do botão é o texto do cartão
// (aluno, data, horário, categoria, veículo e local; revisão de 15/12/2026); cartão vazio fica com o nome do aluno.
export function ligarProximaAula(cartao,aula,idas){
 if(!cartao||aula?.id==null||!funcao(idas?.abrirAgendaNoDia))return cartao;
 return botaoDoCartao(cartao,'Abrir a aula em Minha agenda',()=>idas.abrirAgendaNoDia(dia(aula.inicio)||hojeDe(idas),{aulaId:aula.id}),textoDoCartao(cartao)||'Próxima aula: '+(aula.aluno?.nome||'aluno'));
}
// "Meu desempenho" (p = painelDesempenho): Presença dos alunos e Aulas realizadas abrem o Histórico completo nos mesmos
// 30 ou 90 dias (Realizadas e faltas, a conta da presença, ou Realizadas); Aguardando registro abre "Sem presença"
// (desde a mais antiga).
export function ligarDesempenho(kpis,p,idas){
 if(!kpis||!funcao(idas?.abrirHistorico))return kpis;
 const periodo=p?.periodo,dias=p?.dias||30;
 const idasKpi={presenca:{acao:'Abrir as realizadas e faltas dos últimos '+dias+' dias no Histórico',historico:{filtro:'completo',situacao:'registradas',periodo}},
  realizadas:{acao:'Abrir as realizadas dos últimos '+dias+' dias no Histórico',historico:{filtro:'completo',situacao:'5',periodo}},
  aguardando:{acao:'Abrir as aulas sem presença no Histórico',historico:{filtro:'completo',situacao:'pendentes'}}};
 for(const valor of kpis.querySelectorAll('[data-desempenho]')){
  const ida=idasKpi[valor.dataset.desempenho],cartao=valor.parentNode;
  if(ida&&cartao&&(ida.historico.periodo||!('periodo' in ida.historico)))botaoDoCartao(cartao,ida.acao,()=>irPara(ida,idas));
 }
 return kpis;
}
// Barra do "Aulas por semana" (semana de painelDesempenho, com periodo): o Histórico completo naqueles dias, em
// "Realizadas e faltas" (revisão de 15/12/2026: em Todas entravam canceladas e confirmadas e a lista não batia).
// area: a coluna da semana no svg ({x,y,largura,altura}), que vira o alvo do toque. Semana sem aula fica sem clique.
const SVG='http://www.w3.org/2000/svg';
export function ligarSemana(g,semana,area,idas){
 if(!g||!semana?.periodo||!(semana.realizadas+semana.faltas)||!funcao(idas?.abrirHistorico))return g;
 carregarCss();
 const svg=g.parentNode;if(svg?.getAttribute?.('role')==='img')svg.setAttribute('role','group');
 if(area&&typeof document.createElementNS==='function'){const alvo=document.createElementNS(SVG,'rect');
  for(const [k,v] of Object.entries({x:area.x,y:area.y,width:area.largura,height:area.altura,class:'in-semana-alvo'}))alvo.setAttribute(k,String(v));
  g.prepend(alvo);}
 g.classList.add('in-semana-abrir');g.dataset.semana=semana.inicio;
 const texto='Semana de '+semana.rotulo+': '+semana.realizadas+' '+(semana.realizadas===1?'realizada':'realizadas')+' e '+semana.faltas+' '+(semana.faltas===1?'falta':'faltas')+'. Abrir no Histórico';
 return C.tornarClicavel(g,()=>idas.abrirHistorico({filtro:'completo',situacao:'registradas',periodo:semana.periodo}),texto);
}
// Histórico completo em "Sem presença": cada aula ganha "Registrar", que abre Minha agenda no dia dela com a aula
// escolhida (os botões de presença e falta ficam na agenda). grupos: [{dia, aulas}] da página mostrada.
export function ligarSemPresencaNoHistorico(resultados,grupos,idas){
 if(!resultados||!funcao(idas?.abrirAgendaNoDia))return resultados;
 const diaDe=new Map();for(const g of grupos||[])for(const a of g.aulas||[])diaDe.set(String(a.id),{dia:g.dia,aula:a});
 for(const linha of resultados.querySelectorAll('[data-aula]')){
  const achado=diaDe.get(String(linha.dataset.aula)),acoes=linha.querySelector('.in-row-actions');if(!achado||!acoes)continue;
  const b=document.createElement('button');b.type='button';b.className='in-button in-primary';b.textContent='Registrar';b.dataset.registrarNaAgenda='';
  b.setAttribute('aria-label','Registrar a aula de '+(achado.aula.aluno?.nome||'aluno')+' em Minha agenda');b.title='Abrir em Minha agenda';
  b.onclick=()=>idas.abrirAgendaNoDia(achado.dia,{aulaId:achado.aula.id});acoes.prepend(b);
 }
 return resultados;
}
// Rola até o bloco de destino depois da ida (instantâneo com movimento reduzido). O CSS dá a folga da barra fixa do topo.
export function rolarAte(no,bloco='start'){
 if(!no?.scrollIntoView)return false;
 const reduzido=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 no.scrollIntoView({block:bloco,behavior:reduzido?'instant':'smooth'});return true;
}

// A linha dos botões em cada aula (instrutor/css/indicadoresInstrutor.css), carregada uma vez com a tela.
function carregarCss(){
 if(typeof document==='undefined'||document.querySelector('[data-css-indicadores-instrutor]'))return;
 const l=document.createElement('link');l.rel='stylesheet';l.href=CSS;l.dataset.cssIndicadoresInstrutor='';document.head.append(l);
}
