// 14/12/2026 (rodada da agIA, seções 3 e 3.1, prévia "Jornada do aluno" aprovada): a jornada vem pronta da API
// (JornadaHelper: GET alunos/me/acompanhamento → Jornadas, uma por matrícula ativa; GET alunos/{id} → Jornada). Aqui só se
// converte o formato e se agrupa para a tela; nenhuma regra de etapa é calculada no front.
const numero=v=>v?.valor??v??null;
const descricao=v=>v?.descricao??(typeof v==='string'?v:null);

// EstadoEtapaJornadaEnum. Estado desconhecido vira 'pendente'.
export const ESTADO_DA_ETAPA=Object.freeze({1:'concluida',2:'atual',3:'pendente',4:'alerta',5:'nao-se-aplica'});
export const adaptarEtapaDaJornada=e=>({chave:String(e?.chave||''),titulo:e?.titulo||'',estado:ESTADO_DA_ETAPA[numero(e?.estado)]||'pendente',
 estadoTexto:descricao(e?.estado)||'',situacao:e?.situacao||'',data:e?.data?String(e.data).slice(0,10):'',detalhe:e?.detalhe||''});

// As jornadas do aluno (JornadaDaMatriculaReadDto), na ordem da API, cada uma com a liberação da matrícula da mesma
// autoescola (o pedido do aluno e se ele já pode pedir, do GET alunos/me). Sem lista, null.
export function adaptarJornadas(jornadas,liberacaoDaAutoescola=()=>null){
 if(!Array.isArray(jornadas))return null;
 return jornadas.map(j=>({autoescolaId:j?.autoescolaId??null,autoescola:j?.autoescola||'',etapas:(j?.etapas||[]).map(adaptarEtapaDaJornada),liberacao:liberacaoDaAutoescola(j?.autoescolaId)||null}));
}

// As 5 fases da prévia (só agrupam as chaves da API). Chave nova fica na fase da etapa anterior.
export const FASES_DA_JORNADA=Object.freeze([
 {id:'matricula',titulo:'Matrícula',chaves:['cadastro','documentacao','contrato']},
 {id:'exames',titulo:'Exames médicos e avaliação psicológica',chaves:['exames','psicologica']},
 {id:'formacao',titulo:'Processo de formação',chaves:['curso_teorico','prova_teorica']},
 {id:'praticas',titulo:'Aulas práticas',chaves:['ladv','liberacao','aulas']},
 {id:'habilitacao',titulo:'Habilitação',chaves:['conclusao']}]);
const faseDaChave=c=>/^prova_pratica_/.test(c)?'habilitacao':FASES_DA_JORNADA.find(f=>f.chaves.includes(c))?.id;
// Informativa: registro manual que não trava a liberação (#10 a). A API ainda não manda essa marca (api_pendente).
export const ETAPAS_INFORMATIVAS=Object.freeze(['curso_teorico']);
// As que não levam a jornada adiante (a API nunca as marca como Atual).
const FORA_DO_CAMINHO=['cadastro','documentacao','contrato','curso_teorico','conclusao'];

// O estado na tela: os 5 da API mais 'aguardando' e 'dispensada' (o "Não se aplica" da API, com a situação dela:
// Dispensados, Dispensada ou Não se aplica). A API ainda não manda o "Aguardando" (D-7, api_pendente). Até ela mandar, só
// as etapas que a prévia mostra como "Aguardando" (as que dependem de uma anterior: LADV antes da aprovação na teórica,
// liberação, aulas, provas práticas e conclusão) ficam assim, quando pendentes depois da etapa atual. Prova teórica,
// avaliação psicológica e curso ficam "Pendente", como na prévia.
const ESPERA=c=>['ladv','liberacao','aulas','conclusao'].includes(c)||/^prova_pratica_/.test(c);
// 15/12/2026 (pedido do usuário): o Curso teórico (etapa informativa) não aparece mais na jornada (ficha e aluno).
export const ETAPAS_OCULTAS=Object.freeze(['curso_teorico']);
export function etapasNaTela(etapas){
 const lista=(Array.isArray(etapas)?etapas:[]).filter(e=>!ETAPAS_OCULTAS.includes(e?.chave));
 let marco=lista.findIndex(e=>e.estado==='atual');
 if(marco<0)marco=lista.findIndex(e=>e.estado==='alerta'&&!FORA_DO_CAMINHO.includes(e.chave));
 const teoricaFeita=['concluida','nao-se-aplica'].includes(lista.find(e=>e.chave==='prova_teorica')?.estado);
 const aguarda=(e,i)=>e.estado==='pendente'&&marco>=0&&i>marco&&ESPERA(e.chave)&&!(e.chave==='ladv'&&teoricaFeita);
 return lista.map((e,i)=>({...e,tela:e.telaForcada||(e.estado==='nao-se-aplica'?'dispensada':aguarda(e,i)?'aguardando':e.estado),
  informativa:ETAPAS_INFORMATIVAS.includes(e.chave)}));
}

export function fasesDaJornada(etapas){
 const fases=FASES_DA_JORNADA.map(f=>({id:f.id,titulo:f.titulo,etapas:[]}));let anterior=fases[0];
 for(const e of etapasNaTela(etapas)){const f=fases.find(x=>x.id===faseDaChave(e.chave))||anterior;f.etapas.push(e);anterior=f;}
 return fases.filter(f=>f.etapas.length);
}

// "X de Y etapas concluídas": as dispensadas (Não se aplica) ficam fora do total.
export function contagemDaJornada(etapas){
 // 15/12/2026 (pedido do usuário): a informativa (curso teórico) também fica fora do total.
 const lista=(Array.isArray(etapas)?etapas:[]).filter(e=>!ETAPAS_INFORMATIVAS.includes(e.chave)),fora=lista.filter(e=>e.estado==='nao-se-aplica').length,concluidas=lista.filter(e=>e.estado==='concluida').length;
 return {concluidas,total:lista.length-fora,fora,percentual:lista.length-fora>0?Math.round(100*concluidas/(lista.length-fora)):0};
}

// Situação da fase no stepper da ficha: feito, atual (tem a etapa atual da API), falhou (tem alerta), pendente ou na.
export function situacaoDaFase(f){
 // 15/12/2026 (pedido do usuário): a etapa informativa (curso teórico) não conta: ela não trava nada.
 const conta=f.etapas.filter(e=>e.estado!=='nao-se-aplica'&&!e.informativa);
 if(!conta.length)return 'na';
 if(conta.every(e=>e.estado==='concluida'))return 'feito';
 if(conta.some(e=>e.estado==='alerta'))return 'falhou';
 return conta.some(e=>e.estado==='atual')?'atual':'pendente';
}

// A jornada da matrícula do agendamento (a da mesma autoescola); sem ela, a primeira.
export const jornadaDaMatricula=(jornadas,autoescolaId)=>Array.isArray(jornadas)?jornadas.find(j=>autoescolaId&&j?.autoescolaId===autoescolaId)||jornadas[0]||null:null;
export const etapaDaJornada=(etapas,chave)=>(Array.isArray(etapas)?etapas:[]).find(e=>e.chave===chave)||null;
export const dataDaEtapa=d=>/^\d{4}-\d{2}-\d{2}$/.test(String(d||''))?String(d).split('-').reverse().join('/'):'';
// Um instante da API (pedido ou liberação) no dia de Brasília; a data pura (DateOnly) fica como está.
export const diaDoInstante=v=>{const s=String(v||'');if(!s)return '';if(/^\d{4}-\d{2}-\d{2}$/.test(s))return dataDaEtapa(s);const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});};
