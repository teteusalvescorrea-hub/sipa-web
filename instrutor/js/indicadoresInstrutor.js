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
import * as C from '../../shared/components/indicadores/index.js';

const MAXIMO=3,RELER_MS=300000;
const DICA_LISTA='Aulas confirmadas que já começaram e ainda estão sem presença ou falta.';
const CSS=new URL('../css/indicadoresInstrutor.css',import.meta.url).href;

export async function montarIndicadoresInstrutor(host,ctx={}){
 carregarCss();
 let lido=ctx.estado?.(),em=Date.now();
 const api=await C.montarPainelIndicadores(host,{chave:'instrutor',rotulo:'Meus indicadores',
  carregar:async()=>(await ctx.servico?.indicadores?.())??null,
  semRota:()=>{host.hidden=true;},
  // 07/12/2026 (indicadores): o painel tira ou devolve o "Realizadas no mês" do Início conforme o fim de cada leitura.
  aoLer:()=>ctx.aoLer?.(),
  desenhar:d=>[secaoSemPresenca(d?.semPresenca,ctx),secaoMes(d?.mes)]});
 // Relê quando os dados do painel mudaram (presença ou falta marcada, aqui ou na agenda) ou a cada 5 minutos.
 return {redesenhar(){
  if(host.hidden)return;const atual=ctx.estado?.();
  if(assinatura(atual)===assinatura(lido)&&Date.now()-em<RELER_MS)return;
  lido=atual;em=Date.now();api.recarregar();
 }};
}
// Quantas aulas já têm presença ou falta: muda quando o instrutor marca uma.
const assinatura=e=>(e?.aulas||[]).filter(a=>[5,6].includes(a.status)).length;

// ---------------------------------------------------------------- aulas sem presença marcada
function secaoSemPresenca(lista,ctx){
 const total=Number(lista?.total)||0;if(!total)return null;
 const agora=ctx.agora,abrirDia=typeof ctx.abrirAgendaNoDia==='function'?ctx.abrirAgendaNoDia:null;
 // O item da API ({agendamentoId, aluno, inicio, veiculo}) no formato das listas comuns.
 const itens=(lista.itens||[]).slice(0,MAXIMO).map(i=>({id:i.agendamentoId,tipo:'aula',titulo:i.aluno||'Aluno',detalhe:i.veiculo||'',em:i.inicio,dica:abrirDia?'Abrir em Minha agenda':''}));
 const bloco=C.blocoLista({total,maisAntigoEm:lista.maisAntigoEm,itens},{titulo:'Aulas sem presença marcada',chave:'semPresenca',agora,
  item:i=>({meta:C.quando(i.em,agora)}),
  aoAbrirItem:abrirDia?i=>abrirDia(dia(i.em)):undefined,
  aoVerTodos:abrirDia&&total>itens.length?()=>abrirDia(dia(lista.maisAntigoEm||itens[0]?.em)):undefined});
 const h=bloco.querySelector('.ind-lista-titulo');if(h)h.title=DICA_LISTA;
 for(const li of bloco.querySelectorAll('[data-ind-item]')){
  const item=itens.find(i=>mesmoId(i.id,li.dataset.indItem)),botoes=botoesDaAula(item,ctx);
  if(!botoes.length)continue;
  const acoes=document.createElement('div');acoes.className='in-ind-acoes';acoes.setAttribute('role','group');acoes.setAttribute('aria-label','Registrar a aula de '+item.titulo);
  acoes.append(...botoes);li.append(acoes);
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
const mesmoId=(a,b)=>a!=null&&b!=null&&String(a).toLowerCase()===String(b).toLowerCase();
const dia=em=>String(em||'').slice(0,10)||undefined;

// ---------------------------------------------------------------- números do mês
// 06/12/2026 (indicadores): "Minha satisfação" só aparece quando a API manda a média (hoje vem sempre sem valor, pela
// tarefa 8): um cartão fixo em "—" é informação à toa.
const semValor=n=>!n||(n.valor==null&&n.anterior==null);
function secaoMes(mes){
 if(!mes)return null;
 return C.secao('Neste mês',C.gradeNumeros([
  C.cartaoNumero(mes.aulasDadas,{rotulo:'Aulas dadas',chave:'aulasDadas'}),
  aprovacao(mes.aprovacaoMeusAlunosPrimeira),
  semValor(mes.minhaSatisfacao)?null:C.cartaoNumero(mes.minhaSatisfacao,{rotulo:'Minha satisfação',chave:'minhaSatisfacao'})]),{chave:'mes'});
}

// 14/12/2026 (indicadores de negócio): a aprovação na 1ª prova prática feita dos alunos dele (AprovacaoInstrutorReadDto),
// pela mesma conta da Gerência (peso das aulas dele, ajustada), em janela móvel de 90 dias (no mês quase nunca daria as 8
// provas da amostra mínima). Abaixo de 8, "—" com a dica no title. Embaixo, a mediana de aulas até a prova dos alunos
// dele e a da unidade. Só os números dele: sem ranking, sem colegas e sem nota de aula.
function aprovacao(a){
 if(!a)return null;
 const dias=a.dias||90,extra=a.medianaAulas!=null
  ?[C.negrito(C.formatarValor(a.medianaAulas,'aulas')),' ',Number(a.medianaAulas)===1?'aula':'aulas',' até a prova',...(a.medianaAulasUnidade!=null?[' · unidade ',C.negrito(C.formatarValor(a.medianaAulasUnidade,'aulas'))]:[])]
  :null;
 return C.cartaoNumero(a,{rotulo:'Aprovação na 1ª · '+dias+' dias',chave:'aprovacaoMeusAlunosPrimeira',extra});
}

// A linha dos botões em cada aula (instrutor/css/indicadoresInstrutor.css), carregada uma vez com a tela.
function carregarCss(){
 if(typeof document==='undefined'||document.querySelector('[data-css-indicadores-instrutor]'))return;
 const l=document.createElement('link');l.rel='stylesheet';l.href=CSS;l.dataset.cssIndicadoresInstrutor='';document.head.append(l);
}
