// 14/12/2026 (rodada da agIA, requisito 2.1): a busca de alunos da equipe, pela prévia previa-busca-alunos aprovada pelo
// João. Só regras, sem tela (a lista fica em components/buscaAlunosLista.js).
// - A busca segue a regra da API (AlunosEquipeAppService.ConsultaDeAlunos): nome ou e-mail por pedaço, sem acento, sem
//   caixa e sem pontuação; só números: o pedaço do CPF (exato com 11 dígitos) ou do telefone. Mínimo de 3 letras ou
//   números; abaixo disso a busca não filtra e a tela avisa.
// - As situações vêm prontas da API (SituacoesDoAlunoReadDto, decisão #12): Status, Exames médicos, Avaliação psicológica,
//   Aulas e Agendamento; o front só compara. A habilitação para agendar é o status único (situacaoLiberacaoDoAluno).
//   Sem as situações (modo local), o Status sai do que as sementes têm, pela mesma regra da API
//   (SituacaoDoAlunoHelper.Status); Exames, Aulas e Agendamento não filtram (a tela nem mostra esses filtros).
import {situacaoLiberacaoDoAluno,pendenciasDeAptidao} from './dominioOperador.js';
import {daModalidade,daLadv} from '../../shared/js/services/administracaoIntegrada.js';

export const BUSCA_MINIMA=3;
export const STATUS_DO_ALUNO=Object.freeze(['Ativo','Inativo','Incompleto','Bloqueio administrativo']);
export const SITUACOES_DOS_EXAMES=Object.freeze(['Em dia','Pendente','Vencido','Reprovado']);
export const SITUACOES_DAS_AULAS=Object.freeze(['Sem aulas contratadas','Com saldo para agendar','Todas agendadas','Concluídas']);
export const SITUACOES_DO_AGENDAMENTO=Object.freeze(['Parado','Com aula marcada','Sem aula marcada']);
export const HABILITACAO_PARA_AGENDAR=Object.freeze(['Não elegível','Pendente','Pedido','Liberado']);
// A Etapa da busca não leva mais o Inativo e o Incompleto: eles são Status (o aluno inativo continua na etapa em que está).
export const ETAPAS_DA_BUSCA=Object.freeze(['Exames médicos','Avaliação psicológica','Prova teórica','Aulas práticas','Prova prática','Habilitado']);

// A chave do TextoHelper.Chave da API: NFKC, pontuação e traços viram espaço, sem acento, espaços juntos, minúsculas.
export const chaveDeBusca=s=>String(s??'').normalize('NFKC').replace(/\p{P}/gu,' ').normalize('NFD').replace(/\p{Mn}/gu,'').normalize('NFC').replace(/\s+/g,' ').trim().toLocaleLowerCase('pt-BR');
const digitos=s=>String(s??'').replace(/\D/g,'');
const letrasENumeros=s=>[...chaveDeBusca(s)].filter(c=>/[\p{L}\p{N}]/u.test(c)).length;
// Termo informado, mas com menos de 3 letras ou números (a API recusa com a mesma mensagem).
export const buscaCurta=termo=>!!String(termo??'').trim()&&letrasENumeros(termo)<BUSCA_MINIMA;
export const MENSAGEM_BUSCA_CURTA='Digite pelo menos 3 letras ou números para buscar.';
// Só números (e espaço ou +), como o SoNumeros da API.
const soNumeros=chave=>!!chave&&/^[\d +]+$/.test(chave)&&/\d/.test(chave);
const termoValido=termo=>!!String(termo??'').trim()&&!buscaCurta(termo);

export function bateBusca(a,termo){
    if(!termoValido(termo))return true;
    const chave=chaveDeBusca(termo);
    if(chaveDeBusca(a?.nome).includes(chave))return true;
    if(!soNumeros(chave))return !!a?.email&&chaveDeBusca(a.email).includes(chave);
    const d=digitos(chave),cpf=digitos(a?.cpf);
    return (d.length===11?cpf===d:cpf.includes(d))||digitos(a?.telefone).includes(d);
}
// O aluno achado só pelo e-mail: a lista mostra o e-mail embaixo do nome (senão ele não aparece).
export function bateuPorEmail(a,termo){
    if(!termoValido(termo))return false;const chave=chaveDeBusca(termo);
    return !soNumeros(chave)&&!chaveDeBusca(a?.nome).includes(chave)&&!!a?.email&&chaveDeBusca(a.email).includes(chave);
}

export function statusDoAluno(a){
    if(a?.situacoes?.status)return a.situacoes.status;
    if(a?.situacao==='Inativo')return 'Inativo';
    if(a?.situacao==='Incompleto'||!a?.nascimento)return 'Incompleto';
    return a?.bloqueioAdministrativo?.ativo?'Bloqueio administrativo':'Ativo';
}
// "Ativo" inclui o Incompleto e o Bloqueio administrativo (premissa 5 da prévia): só o Inativo fica de fora.
const bateStatus=(status,filtro)=>filtro==='Ativo'?status!=='Inativo':status===filtro;
// A prova prática de cada categoria ("Prova prática A") entra no filtro "Prova prática".
export const etapaDoFiltro=etapa=>String(etapa||'').startsWith('Prova prática')?'Prova prática':String(etapa||'');
export const habilitacaoDoAluno=a=>situacaoLiberacaoDoAluno(a)?.rotulo||'';

// Status, Etapa (situacao), Exames médicos, Avaliação psicológica, Aulas, Agendamento e Habilitação, todos combináveis.
export function bateSituacoes(a,f,etapa){
    const s=a?.situacoes||{};
    return (!f.status||bateStatus(statusDoAluno(a),f.status))
        &&(!f.situacao||etapaDoFiltro(etapa)===f.situacao)
        &&(!f.exames||s.examesMedicos===f.exames)
        &&(!f.psicologica||s.avaliacaoPsicologica===f.psicologica)
        &&(!f.aulas||s.aulas===f.aulas)
        &&(!f.agendamento||s.agendamento===f.agendamento)
        &&(!f.habilitacao||habilitacaoDoAluno(a)===f.habilitacao);
}

// Ordem das colunas Etapa e Agendamento (a habilitação: quem já agenda primeiro).
const ORDEM_HABILITACAO=['Liberado','Pedido','Pendente','Não elegível'];
export const ordemDaEtapa=etapa=>{const i=ETAPAS_DA_BUSCA.indexOf(etapaDoFiltro(etapa));return i<0?ETAPAS_DA_BUSCA.length:i;};
export const ordemDaHabilitacao=a=>{const i=ORDEM_HABILITACAO.indexOf(habilitacaoDoAluno(a));return i<0?ORDEM_HABILITACAO.length:i;};

// "Carro e moto", "Moto e ônibus", "Carro, moto e ônibus" (as letras do aluno; a ordem segue a da prévia).
const NOMES={B:'carro',A:'moto',D:'ônibus'};
const juntar=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
export function nomesDasCategorias(categorias){
    const nomes=['B','A','D'].filter(c=>(categorias||[]).includes(c)).map(c=>NOMES[c]);const t=juntar(nomes);
    return t?t.charAt(0).toLocaleUpperCase('pt-BR')+t.slice(1):'';
}

// O que a coluna Etapa mostra além da etapa: os selos do Status e dos exames (Vencido, Reprovado) e o que falta.
// O detalhe (qual exame, a data do vencimento) fica na ficha: a lista da API manda só a situação de cada grupo.
export function avisosDaEtapa(a){
    const status=statusDoAluno(a),s=a?.situacoes||{},selos=[],notas=[],falta=[];
    if(status==='Inativo')selos.push(['Inativo','']);
    if(status==='Incompleto'){selos.push(['Incompleto','pending']);if(!a?.nascimento)notas.push('Sem data de nascimento');}
    if(status==='Bloqueio administrativo')selos.push(['Bloqueio administrativo','erro']);
    // Os exames médicos que faltam pelo nome ("oftalmológico"), quando a API mandar a lista (examesMedicosFaltando,
    // pendente na API); sem ela, "exames médicos".
    const faltando=Array.isArray(s.examesMedicosFaltando)?s.examesMedicosFaltando.map(n=>String(n||'').trim().toLocaleLowerCase('pt-BR')).filter(Boolean):[];
    for(const [grupo,valor,nomes] of [['Exames médicos',s.examesMedicos,faltando.length?faltando:['exames médicos']],['Avaliação psicológica',s.avaliacaoPsicologica,['avaliação psicológica']]]){
        if(valor==='Vencido'||valor==='Reprovado')selos.push([grupo+': '+valor,'erro']);
        else if(valor==='Pendente')falta.push(...nomes);
    }
    if(falta.length)notas.push('Falta: '+juntar(falta));
    return {selos,notas};
}

// A linha de baixo da coluna Agendamento: a situação do agendamento e a das aulas (com o saldo). Só com as situações da
// API. A data da próxima aula só quando a API mandar (situacoes.proximaAulaEm, pendente na API): a agenda carregada na
// tela é só a das unidades de leitura e perderia a aula marcada em outra unidade.
const diaMes=d=>/^\d{4}-\d{2}-\d{2}/.test(String(d||''))?String(d).slice(8,10)+'/'+String(d).slice(5,7):'';
export function resumoDoAgendamento(a){
    const s=a?.situacoes;if(!s?.agendamento&&!s?.aulas)return '';
    const saldo=Object.values(a?.creditos||{}).reduce((t,c)=>t+(Number(c?.disponiveis)||0),0);
    const agendamento=s.agendamento==='Com aula marcada'&&diaMes(s.proximaAulaEm)?'Próxima aula '+diaMes(s.proximaAulaEm):s.agendamento;
    const aulas=s.aulas==='Com saldo para agendar'&&saldo>0?saldo+' a agendar':s.aulas;
    return [agendamento,aulas].filter(Boolean).join(' · ');
}

// Todos os filtros da busca juntos (busca, categoria, unidades, situações, modalidade e LADV). ctx traz o que depende da
// tela: etapa(a), categorias(a), principal(a) e carro(a).
export const bateCategoria=(categorias,filtro)=>!filtro||[...String(filtro)].every(c=>(categorias||[]).includes(c));
// 15/12/2026 (pedido da sessão de indicadores): filtros que só chegam pelo evento sipa-alunos-filtrar (clique num painel),
// sem campo na tela. Contrato pelos dias até vencer que a API calcula (diasParaVencer); cadastro pela data de criação do aluno.
export const SITUACOES_DO_CONTRATO=Object.freeze(['Vencendo em 60 dias','Vencido']);
export function bateContrato(a,filtro){
    if(!filtro)return true;
    const d=a?.contrato?.diasParaVencer;if(typeof d!=='number'||!Number.isFinite(d))return false;
    return filtro==='Vencendo em 60 dias'?d>=0&&d<=60:filtro==='Vencido'?d<0:false;
}
export const DATA_ISO=/^\d{4}-\d{2}-\d{2}$/;
export function bateCadastro(a,de,ate){
    if(!de&&!ate)return true;
    const c=String(a?.criadoEm||'').slice(0,10);if(!DATA_ISO.test(c))return false;
    return (!de||c>=de)&&(!ate||c<=ate);
}
export function bateFiltros(a,f,ctx){
    return bateBusca(a,f.busca)&&bateCategoria(ctx.categorias(a),f.categoria)
        &&(!f.principal||ctx.principal(a)===f.principal)&&(!f.carro||ctx.carro(a)===f.carro)
        &&bateSituacoes(a,f,ctx.etapa(a))&&daModalidade(a,f.modalidade||'')&&daLadv(a,f.ladv||'')
        &&bateContrato(a,f.contrato)&&bateCadastro(a,f.cadastradoDe,f.cadastradoAte);
}
export const filtrarAlunos=(alunos,f,ctx)=>(alunos||[]).filter(a=>bateFiltros(a,f,ctx));
// Ordena pela coluna escolhida (o estado da ordenacaoTabela): número compara como número; texto em pt-BR.
export function ordenarAlunos(alunos,estado,chaves){
    const chave=chaves[estado?.coluna];if(!chave)return alunos;
    return [...alunos].sort((x,y)=>{const a=chave(x),b=chave(y);return (typeof a==='number'?a-b:String(a).localeCompare(String(b),'pt-BR',{numeric:true,sensitivity:'base'}))*(estado.direcao||1);});
}
// As etiquetas dos filtros aplicados (a busca vazia ou curta não conta) e quantos estão em "Mais filtros".
export function filtrosAtivos(f,rotulos,texto=(k,v)=>v){
    return rotulos.filter(([k])=>f[k]&&!(k==='busca'&&(buscaCurta(f.busca)||!String(f.busca).trim())))
        .map(([chave,rotulo])=>({chave,rotulo,valor:chave==='busca'?String(f.busca).trim():texto(chave,f[chave])}));
}
// 15/12/2026: as chaves do evento sipa-alunos-filtrar e o campo da busca de cada uma (chave desconhecida é ignorada).
export const FILTRO_DO_EVENTO=Object.freeze({status:'status',etapa:'situacao',exames:'exames',psicologico:'psicologica',aulas:'aulas',agendamento:'agendamento',
    liberacao:'habilitacao',contrato:'contrato',cadastradoDe:'cadastradoDe',cadastradoAte:'cadastradoAte',unidadeId:'principal',rotulo:'painel'});
// Valida um valor do evento para um filtro sem campo visível (contrato, datas do cadastro e o rótulo do painel).
export function valorDoEvento(campo,v){
    const s=String(v??'').trim();if(!s)return '';
    if(campo==='contrato')return SITUACOES_DO_CONTRATO.includes(s)?s:'';
    if(campo==='cadastradoDe'||campo==='cadastradoAte')return DATA_ISO.test(s)?s:'';
    if(campo==='painel')return s.slice(0,80);
    return s;
}
export const contarMaisFiltros=(f,naLinha)=>Object.keys(f).filter(k=>!naLinha.includes(k)&&f[k]).length;
export const textoMaisFiltros=n=>'Mais filtros'+(n?' · '+n+' ativo(s)':'');
export {pendenciasDeAptidao};
