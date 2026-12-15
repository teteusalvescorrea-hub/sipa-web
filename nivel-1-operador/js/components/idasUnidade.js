// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): as idas das
// telas de indicadores para as telas da equipe, já filtradas, no registro certo e roladas até o bloco certo. Criadas no
// montarUnidade (unidadeOperador.js); a Recepção recebe no ctx do Para resolver e a Gerência e o Master pegam em ui.idas
// (painelAdministrativo.js). Sem a ida (laboratório, testes, perfil sem a tela), o elemento não vira clicável.
//
// CONTRATO (as idas devolvem true ou false; false = não havia para onde ir: quem chamou cai no destino mais próximo)
//  abrir(secao, opcoes)          abre a seção do menu. opcoes (objeto) vira o "destino pendente" da seção: a montagem que
//                                roda no clique o consome (pegarDestino) ou ele é aplicado depois do clique (aoAbrirSecao).
//                                Uma string (ou opcoes.alvo) é um seletor: rola até ele quando aparecer na seção.
//                                Opções de cada seção:
//                                  sit           {dia: 'AAAA-MM-DD', filtro: 'todas' | 'pendentes' | 'lancadas'}
//                                  provas        {visao: 'marcadas' | 'historico', periodo: '30' | '90' | '180' | '365'}
//                                  antecipacao   {aba: 'pedidos' | 'liberados' | 'espera', busca, interesseId}
//                                  mensagens     {filtro: 'Tudo' | 'Não lidas' | categoria do chat (ex.: 'Pedidos de aulas')}
//                                                ou {conversa: a chave do chat (ex.: 'a:' + alunoId)}
//                                  verificacoes  {aba: 'pendentes' | 'historico', solicitacaoId} (a da Recepção)
//                                  liberacoes    {visao: 'pedidos' | 'historico', busca, periodo}
//  abrirAlunos(filtro)           abre Alunos e dispara no raiz CustomEvent('sipa-alunos-filtrar', {detail: filtro,
//                                cancelable: true}); quem atende (a busca da feature/agia) aplica e chama preventDefault().
//                                Chaves do filtro: CHAVES_FILTRO_ALUNOS (as outras são descartadas; vazias também).
//  abrirFicha(id, aba, {bloco, editar})   a ficha do aluno na aba; bloco: um nome de BLOCOS_FICHA ou um seletor, rolado
//                                até ele (devolve Promise<boolean>).
//  abrirAula(id)                 os detalhes da aula (false se ela não está nos dados da tela).
//  realocar(origem)              "Realocar alunos" com a origem {instrutorId} ou {veiculoId}; o nome e as categorias vêm
//                                do cadastro. Só existe com servico.realocar.
//  agenda.abrirDia(data)         Agendas no dia (visão Dia).
//  agenda.abrirInstrutor(instrutorId, {data, status, veiculoId})   Agendas na agenda do instrutor, no dia e na situação
//                                (status 1 a 6, como STATUS_AGENDAMENTO). false se o instrutor não tem agenda aqui.
//  iniciarConversa(alunoId, nome)  Mensagens já na conversa do aluno (evento 'sipa-mensagem-iniciar').
//  temSecao(id)                  a seção está no menu (ou o painel dela existe).
//  pegarDestino(secao)           (para as montagens) devolve e apaga o destino pendente da seção (ou null). Ex.: a
//                                montagem de uma seção do painelAdministrativo.js lê ui.idas.pegarDestino('provas').
//  aoAbrirSecao(secao, fn)       (para as telas já montadas) fn(opcoes) roda logo depois do clique no menu (uma por
//                                seção: a nova substitui a anterior).
//  mensagensNoDestino(chat, destino)  (export solto) aplica {conversa} ou {filtro} no chat montado (montarChat).
// Quem já usa: SIT e Provas (montarUnidade), Verificações e Liberações (aoAbrirSecao no montarUnidade), Antecipação e
// Mensagens (shared/js/entradaEquipeIntegrada.js).
export const EVENTO_FILTRAR_ALUNOS='sipa-alunos-filtrar';
// As chaves da busca de alunos da feature/agia (+ categoria e busca, que existem nas duas branches).
export const CHAVES_FILTRO_ALUNOS=Object.freeze(['status','etapa','exames','psicologico','aulas','agendamento','liberacao','contrato','cadastradoDe','cadastradoAte','unidadeId','categoria','busca','rotulo']);
// Os blocos da ficha do aluno com âncora (o nome ou o seletor direto).
export const BLOCOS_FICHA=Object.freeze({contrato:'[data-op-contrato]',liberacao:'[data-op-liberacao-agendamento]',pendencias:'[data-op-pendencias]',
 documentos:'[data-op-documentos]',contratacao:'.op-ficha-contratacoes',aulas:'[data-op-resumo-categoria]',faixaLiberacao:'.op-aulas-liberacao',
 provasAgendadas:'[data-op-provas-agendadas]',exames:'[data-op-exames-ficha]',linhaTempo:'[data-op-linha-tempo]'});

export const mesmoId=(a,b)=>a!=null&&b!=null&&String(a).toLowerCase()===String(b).toLowerCase();
const vazio=v=>v==null||v===''||(Array.isArray(v)&&!v.length);
export function filtroDeAlunos(filtro){return Object.fromEntries(Object.entries(filtro||{}).filter(([k,v])=>CHAVES_FILTRO_ALUNOS.includes(k)&&!vazio(v)));}

// O destino de Mensagens no chat montado (montarChat): {conversa: chave do chat} abre a conversa; {filtro} deixa a lista
// no filtro (Tudo, Não lidas ou uma categoria, ex.: Pedidos de aulas). Usado em shared/js/entradaEquipeIntegrada.js.
export function mensagensNoDestino(chat,destino){
 if(!chat||!destino)return false;
 if(destino.conversa){chat.abrirChave(destino.conversa);return true;}
 if(destino.filtro&&typeof chat.filtrar==='function'){chat.filtrar(destino.filtro);return true;}
 return false;
}

const suave=()=>!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
// Rola até o bloco e leva o foco para ele (o leitor de tela anuncia onde chegou).
export function rolarAteBloco(no){
 if(!no)return false;no.scrollIntoView?.({behavior:suave()?'smooth':'auto',block:'start'});
 if(!no.matches?.('a,button,input,select,textarea,[tabindex]'))no.tabIndex=-1;no.focus?.({preventScroll:true});return true;
}
// O alvo pode demorar (a seção desenha depois do clique ou da consulta): tenta a cada 100 ms.
export function esperarAlvo(achar,tentativas=30,intervalo=100){
 return new Promise(ok=>{const tentar=n=>{const a=achar();if(a||n<=0){ok(a||null);return;}setTimeout(()=>tentar(n-1),intervalo);};tentar(tentativas);});
}

// raiz: o painel da equipe. navegar(id): troca de seção sem o link do menu. painel(id): o [data-op-panel]. ficha(): o
// diálogo da ficha. abrirFicha(id, aba, {editar}): a do montarUnidade. aulas(), recursos(): os dados atuais.
// abrirDetalhes(aula), realocar(origem) e agenda(): os do montarUnidade (realocar só com servico.realocar).
export function criarIdas({raiz,navegar,painel=()=>null,ficha=()=>null,abrirFicha,aulas=()=>[],abrirDetalhes,recursos=()=>[],realocar,agenda=()=>null}){
 const pendentes=new Map(),aplicadores=new Map();
 const linkDe=id=>raiz.querySelector(`[data-op-nav="${id}"]`);
 const temSecao=id=>!!id&&(!!linkDe(id)||!!painel(id));
 function pegarDestino(secao){const o=pendentes.get(secao)??null;pendentes.delete(secao);return o;}
 const aoAbrirSecao=(secao,fn)=>{if(typeof fn==='function')aplicadores.set(secao,fn);};

 function abrir(secao,opcoes){
  if(!temSecao(secao))return false;
  const o=typeof opcoes==='string'?{alvo:opcoes}:{...(opcoes||{})},alvo=o.alvo;delete o.alvo;
  if(Object.keys(o).length)pendentes.set(secao,o);else pendentes.delete(secao);
  const link=linkDe(secao);if(link)link.click();else navegar?.(secao);
  const sobra=pegarDestino(secao);if(sobra)aplicadores.get(secao)?.(sobra);
  if(alvo)esperarAlvo(()=>painel(secao)?.querySelector(alvo)||raiz.querySelector(alvo)).then(rolarAteBloco);
  return true;
 }
 function abrirAlunos(filtro){
  if(!abrir('alunos'))return false;
  raiz.dispatchEvent(new CustomEvent(EVENTO_FILTRAR_ALUNOS,{detail:filtroDeAlunos(filtro),cancelable:true}));
  return true;
 }
 async function abrirFichaNoBloco(id,aba,{bloco,editar}={}){
  if(id==null||typeof abrirFicha!=='function')return false;
  await abrirFicha(id,aba||undefined,editar?{editar:true}:undefined);
  const dialogo=ficha();if(dialogo&&dialogo.open===false)return false;
  if(!bloco)return true;
  return rolarAteBloco(await esperarAlvo(()=>dialogo?.querySelector(BLOCOS_FICHA[bloco]||bloco),10));
 }
 function abrirAula(id){const a=(aulas()||[]).find(x=>mesmoId(x.id,id));if(!a||typeof abrirDetalhes!=='function')return false;abrirDetalhes(a);return true;}
 function realocarOrigem(origem={}){
  const instrutor=origem.instrutorId!=null,id=instrutor?origem.instrutorId:origem.veiculoId;if(id==null)return false;
  const r=(recursos()||[]).find(x=>mesmoId(x.id,id)),chave=instrutor?'instrutorId':'veiculoId';
  const nome=origem.nome||(r?(instrutor?r.nome:[r.nome||r.modelo,r.placa].filter(Boolean).join(' · ')):'')||(instrutor?'Instrutor':'Veículo');
  const categorias=origem.categorias||(r?(instrutor?r.categorias||[]:[r.categoria].filter(Boolean)):[]);
  realocar({...origem,[chave]:r?.id??id,nome,categorias});return true;
 }
 const agendaIdas={
  abrirDia(data){const a=agenda();if(!a?.abrirDia||!abrir('agenda'))return false;a.abrirDia(data);return true;},
  abrirInstrutor(instrutorId,opcoes={}){const a=agenda();if(!a||!abrir('agenda'))return false;
   if(a.abrirInstrutor)return a.abrirInstrutor(instrutorId,opcoes);if(opcoes.data)a.abrirDia?.(opcoes.data);return false;}
 };
 const iniciarConversa=(alunoId,nome)=>{raiz.dispatchEvent(new CustomEvent('sipa-mensagem-iniciar',{detail:{alunoId,nome}}));return true;};
 return {abrir,abrirAlunos,abrirFicha:abrirFichaNoBloco,abrirAula,...(typeof realocar==='function'?{realocar:realocarOrigem}:{}),agenda:agendaIdas,iniciarConversa,
  temSecao,pegarDestino,aoAbrirSecao};
}
