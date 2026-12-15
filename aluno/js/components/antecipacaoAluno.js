// 14/12/2026 (rodada da agIA, seção 7): a página Antecipar aulas do aluno, pela prévia aprovada pelo João
// (previa-antecipacao.html), com os dados da API: GET alunos/me/antecipacao (as oportunidades que a agIA achou nos dias e
// horários do aluno, até 5; o bloqueio do aceite; a fila, as ofertas e as antecipações feitas), o aceite (a mesma aula muda
// de horário) e a recusa (o horário não volta). Os dias e horários são os do "Quero adiantar minhas aulas" (o mesmo pedido
// e o mesmo diálogo); as preferências de instrutor e veículo são as do agendamento automático (F13).
// Decisão #24 a: nada promete aviso quando abrir um horário; o aviso só sai no aceite. Os textos falam em nome da agIA.
// As aulas, os nomes de instrutor e veículo, o tipo e o prazo de cada aula vêm do carregamento do aluno (alunoIntegrado.js).
// 14/12/2026 (revisão adversarial): o local compara pela mesma fonte nas duas pontas; o bloqueio sem pendência não mostra a
// linha do tempo e, com a liberação disponível, traz o pedido; o 409 numa frase só; as aulas da busca são as da autoescola
// das oportunidades; a disponibilidade mostra o carregamento ao salvar; as preferências usam os horários do agendamento.
import {MARCA} from '../../../shared/js/marca.js';
import {abrirDisponibilidade,DIAS_SEMANA} from './adiantarAulas.js';
import {mostrarBloqueioAgendamento} from './bloqueioAgendamento.js';
import {calcularPrazoCancelamento,POLITICA_CANCELAMENTO,HORAS_AGENDAMENTO} from '../domain/agendamentoAluno.js';
import {localCarro,localReservaCarro,nomeCambio} from '../../../shared/js/operacaoCarro.js';
import {localCategoriaD} from '../../../shared/js/categorias.js';
import {obterUnidadeInstitucional,normalizarChaveUnidade,nomeUnidadeInstitucional} from '../../../shared/js/catalogoUnidades.js';
import {tipoDaAula} from '../../../shared/js/tiposAula.js';
import {unidadeDaCategoria} from '../services/alunoIntegrado.js';

/* ---------- Formatação (datas em Brasília sem fuso: "2026-12-15T07:00") ---------- */
const SEMANA=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
export const CATEGORIA=Object.freeze({A:'A — Moto',B:'B — Carro',D:'D — Ônibus'});
const PREFERENCIAS_PARA=Object.freeze({A:'Preferências para a moto',B:'Preferências para o carro',D:'Preferências para o ônibus'});
const dd=n=>String(n).padStart(2,'0');
const partes=iso=>{const s=String(iso||''),[ano,mes,dia]=s.slice(0,10).split('-').map(Number);return {ano,mes,dia,hora:s.slice(11,16),semana:new Date(Date.UTC(ano,mes-1,dia)).getUTCDay()};};
export const quando=iso=>{if(!iso)return '';const p=partes(iso);return SEMANA[p.semana]+', '+dd(p.dia)+'/'+dd(p.mes)+' às '+p.hora;};
export const diaMes=iso=>iso?String(iso).slice(8,10)+'/'+String(iso).slice(5,7):'';
export const diasEntre=(de,ate)=>{const a=partes(de),b=partes(ate);return Math.round((Date.UTC(b.ano,b.mes-1,b.dia)-Date.UTC(a.ano,a.mes-1,a.dia))/864e5);};
export const juntar=l=>l.length>1?l.slice(0,-1).join(', ')+' e '+l[l.length-1]:(l[0]||'');
export const plural=(n,um,varios)=>n+' '+(n===1?um:varios);
export const ganho=(novo,atual)=>{const n=diasEntre(novo,atual);return n>0?plural(n,'dia antes','dias antes'):'Mais cedo no mesmo dia';};
export const resumoDias=dias=>juntar(DIAS_SEMANA.filter(([n])=>(dias||[]).includes(n)).map(([,c])=>c));
export const resumoHoras=horas=>juntar([...(horas||[])].sort());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const chaveDe=o=>o.categoria+'|'+o.inicio;

/* ---------- As aulas do aluno: as que podem ser antecipadas (no prazo de cancelamento da autoescola) e as que não ----------
   A mesma conta do "Reagendar aula" (painelAluno.js): Confirmada ou Aguardando aceite, futura, com as horas úteis até a aula
   de pelo menos o prazo da aula (prazoCancelamentoHorasUteis da API; sem ele, 48 horas úteis). */
const PRAZO_PADRAO=POLITICA_CANCELAMENTO.minutosMinimos/60;
export const prazoDaAula=a=>Number(a?.api?.prazoCancelamentoHorasUteis)||PRAZO_PADRAO;
export function separarAulas(aulas,registros=[],agora=new Date()){
 const futuras=(aulas||[]).filter(a=>[1,3].includes(a.status)&&Date.parse(a.inicio)>agora.getTime()).sort((x,y)=>Date.parse(x.inicio)-Date.parse(y.inicio));
 const noPrazo=a=>{if(a.horasUteisAteAula!=null)return a.horasUteisAteAula>=prazoDaAula(a);try{return calcularPrazoCancelamento(a,registros,agora,{...POLITICA_CANCELAMENTO,minutosMinimos:prazoDaAula(a)*60}).dentroPrazo;}catch{return false;}};
 return {antecipaveis:futuras.filter(noPrazo),foraDoPrazo:futuras.filter(a=>!noPrazo(a))};
}
// A agIA só procura nas aulas da autoescola do último pedido (AulasAntecipaveisAsync). O GET não diz qual é: a tela usa a
// autoescola das aulas das oportunidades; sem oportunidade, não dá para saber e ficam todas (pendente na API).
export function aulasDaBusca(aulas,oportunidades){
 const lista=aulas||[],porId=new Map(lista.map(a=>[a.id,a])),escolas=new Set();
 for(const o of oportunidades||[])for(const x of o.aulas||[]){const id=porId.get(x.id)?.api?.autoescolaId;if(id)escolas.add(id);}
 return escolas.size?lista.filter(a=>!a.api?.autoescolaId||escolas.has(a.api.autoescolaId)):lista;
}

/* ---------- Local da aula e do horário oferecido (o carro segue a grade da unidade; ônibus e moto, os locais fixos) ---------- */
const doCatalogo=nome=>{const u=obterUnidadeInstitucional(nome);return u?{nome:u.nome,endereco:u.enderecoCompleto||''}:nome?{nome,endereco:''}:null;};
// O local gravado na aula (Local.Nome da API: "Terra Vermelha") sai com o nome do catálogo quando é uma unidade.
export function localDaAula(a,aluno){
 if(!a)return null;
 if(a.categoria==='B'){const l=localReservaCarro(a)||(aluno?localCarro(aluno,a.data||String(a.inicio).slice(0,10)):null);if(l){const u=obterUnidadeInstitucional(l.nome);return {nome:u?.nome||l.nome,endereco:l.endereco||u?.enderecoCompleto||''};}}
 if(a.categoria==='D'){const l=localCategoriaD(a.data||String(a.inicio).slice(0,10));if(l)return {nome:l.nome,endereco:l.endereco||''};}
 return doCatalogo(a.unidade);
}
export function localDaOportunidade(o,aluno){
 const data=String(o.inicio).slice(0,10);
 if(o.categoria==='B'&&aluno&&(!o.unidade||normalizarChaveUnidade(o.unidade)===normalizarChaveUnidade(aluno.unidadeCarro||aluno.unidade))){const l=localCarro(aluno,data);if(l)return {nome:l.nome,endereco:l.endereco||''};}
 if(o.categoria==='D'){const l=localCategoriaD(data);if(l)return {nome:l.nome,endereco:l.endereco||''};}
 return doCatalogo(o.unidade);
}
// O que muda entre a aula e o horário oferecido: o local e o instrutor (ou, com o mesmo instrutor, o veículo).
// O local das duas pontas sai da mesma fonte (a grade da unidade, como o da oportunidade) e compara pela chave da unidade:
// o local gravado na aula vem com outro nome ("Terra Vermelha" × "Unidade Terra Vermelha") e só aparece como texto.
export function diferencas(o,aula,aluno){
 if(!aula)return [];
 const l=[],de=localDaOportunidade(aula,aluno),para=localDaOportunidade(o,aluno);
 if(de?.nome&&para?.nome&&normalizarChaveUnidade(de.nome)!==normalizarChaveUnidade(para.nome))l.push('local');
 if(aula.instrutorId&&o.instrutorId&&aula.instrutorId!==o.instrutorId)l.push('instrutor');
 else if(aula.veiculoId&&o.veiculoId&&aula.veiculoId!==o.veiculoId)l.push('veiculo');
 return l;
}
const ROTULO_MUDA=Object.freeze({local:'Outro local',instrutor:'Outro instrutor',veiculo:'Outro veículo'});

/* ---------- Ícones (traço, como os do sistema) ---------- */
const ICONES={
 calendarioOk:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17M9 15l2 2 4-4"/>',
 recusar:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',
 relogio:'<circle cx="12" cy="14" r="7.5"/><path d="M9.5 2.5h5M12 2.5v4M12 14l3.2-3.2M18.6 6.6 20 5.2"/>',
 busca:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
 bloqueio:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-11.5 3.5 5 5m0-5-5 5"/>',
 erro:'<path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5m0 3v.2"/>',
 preenchido:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17M12 13v3.2m0 2.6v.2"/>',
 ajustes:'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
const svg=nome=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+ICONES[nome]+'</svg>';

/* ---------- Textos (na voz da agIA; nenhum promete aviso quando abrir um horário) ---------- */
export const TEXTOS=Object.freeze({
 conceito:'A '+MARCA+' utiliza sua disponibilidade para identificar oportunidades de antecipar suas aulas.',
 procura:'A '+MARCA+' procura',
 semDisponibilidade:'Informe sua disponibilidade para a '+MARCA+' começar a procurar.',
 semOportunidade:'A '+MARCA+' não encontrou horário livre antes das suas aulas nos dias e horários informados. Mais dias e horários aumentam as chances.',
 intro:'A '+MARCA+' encontrou estes horários nos dias e horários que você informou. Eles não ficam reservados: se um for ocupado antes, a '+MARCA+' tira da lista.',
 carregando:'A '+MARCA+' está cruzando sua disponibilidade com os horários livres…',
 erro:'A '+MARCA+' não conseguiu buscar suas oportunidades agora. Tente de novo em instantes.',
 emEspera:'A '+MARCA+' está aguardando a confirmação do instrutor. Até lá, a aula fica como Reservada · aguardando aceite.',
 aguardaInstrutor:'Depois de confirmar, a '+MARCA+' aguarda a confirmação do instrutor. Até lá, a aula fica como Reservada · aguardando aceite.',
 usaPreferencias:'A '+MARCA+' usa quando o instrutor ou o veículo da aula não estão livres.',
 avisoAntecipada:'Quando a '+MARCA+' antecipa uma aula, o aviso fica em Minhas aulas, na aba Avisos e ofertas.',
 introDisponibilidade:'Marque os dias e os horários em que você pode vir. A '+MARCA+' usa isso, com suas preferências, para procurar horários mais cedo.'
});

/* ---------- Estado da tela, bloqueio, 409 e aceite (funções puras, testadas sem navegador) ---------- */
// O estado da área das oportunidades: erro, carregando, bloqueado, semDisponibilidade, semAntecipacao (nenhuma aula no
// prazo), semOportunidade (aulas no prazo, nenhum horário) e com (a lista).
export function estadoDaPagina({carregando=false,erro=null,r=null,dados=null}={},agora=new Date()){
 if(erro&&!carregando)return 'erro';
 if(carregando||!r)return 'carregando';
 if(r.bloqueio)return 'bloqueado';
 if(!r.disponibilidade?.ativa)return 'semDisponibilidade';
 if(r.oportunidades.length)return 'com';
 return separarAulas(aulasDaBusca(dados?.aulas,r.oportunidades),dados?.registros,agora).antecipaveis.length?'semOportunidade':'semAntecipacao';
}

// O motivo do bloqueio (o que o aceite daria) e as etapas. As pendências vêm do carregamento do aluno; sem elas, as do
// "Agendamento bloqueado. Falta: …" da API. Com etapas, o "Falta: …" não se repete. Sem pendência (a matrícula bloqueada),
// só o motivo, sem a linha do tempo. O motivo antigo da matrícula ("Fale com a equipe em Mensagens") sai no padrão da
// seção 1.1 até a API trocar.
const FALTA=/^Agendamento bloqueado\.\s*Falta:\s*(.+?)\.?$/;
export const vozDaAgia=t=>String(t||'').replace(/Fale com a equipe em Mensagens/g,'Fale com a sua unidade pelo chat').trim()||null;
export function bloqueioDaTela(motivo,aluno){
 const texto=String(motivo||'').trim(),falta=FALTA.exec(texto),doAluno=(aluno?.pendenciasAgendamento||[]).filter(Boolean);
 const pendencias=doAluno.length?[...doAluno]:falta?falta[1].split(',').map(x=>x.trim()).filter(Boolean):[];
 return {pendencias,etapas:pendencias.length>0,motivo:falta&&pendencias.length?null:vozDaAgia(texto)};
}

// 409 no aceite: uma frase (o horário e onde a aula continua) e, se ela ainda não diz, que a lista foi atualizada.
const DA_LISTA=/não está mais entre as suas oportunidades/i;
export function textosConflito(op,de,e){
 const api=String(e?.message||'').trim(),inicio=quando(op?.inicio);
 const frase=(!api||DA_LISTA.test(api)?inicio+' não está mais disponível.':api)+' '+(de?'Sua aula continua em '+quando(de)+'.':'Sua aula não mudou.');
 return {titulo:'Horário indisponível',frase,nota:/atualizou/i.test(frase)?'':'A '+MARCA+' atualizou as oportunidades.',
  retorno:inicio+' não está mais disponível. A '+MARCA+' atualizou as oportunidades.'};
}

// O envio do aceite: ok (com a resposta), conflito (409: a aula não mudou) ou erro (a mensagem para o diálogo).
export async function enviarAceite(servico,op,aulaId,operacao){
 try{return {tipo:'ok',resposta:await servico.aceitarAntecipacao(op,aulaId,operacao)};}
 catch(e){return e?.status===409?{tipo:'conflito',erro:e}:{tipo:'erro',mensagem:e?.message||'Não foi possível antecipar a aula. Tente de novo.'};}
}
export const retornoAntecipada=(op,resposta)=>'Pronto. A '+MARCA+' antecipou sua aula para '+quando(op.inicio)+'.'+(resposta?.aguardandoAceite===true?' '+TEXTOS.emEspera.split('.')[0]+'.':'');

// O PUT das preferências do agendamento automático: dias e horários salvos; sem eles, os de "Qualquer dia" e "Qualquer
// horário" de lá (Segunda a Sábado e HORAS_AGENDAMENTO, sem o 12:00).
export function corpoPreferencias(cat,salvo,instrutores,veiculos){
 return {categoria:cat,unidades:salvo?.unidades||[],dias:salvo?.dias?.length?salvo.dias:DIAS_SEMANA.map(([n])=>n),
  horarios:salvo?.horarios?.length?salvo.horarios:[...HORAS_AGENDAMENTO],instrutores,veiculos,quantidade:salvo?.quantidade||1};
}

/* ---------- HTML da área das oportunidades ---------- */
const cabecalho=(contagem='')=>`<div class="lessons-card-header"><div><span>Antecipação</span><h2 id="ap-op-titulo" tabindex="-1">Horários mais cedo</h2></div>${contagem?`<span class="lessons-count">${esc(contagem)}</span>`:''}</div>`;
const vazio=({icone,titulo,texto,acao='',tom=''})=>`<div class="antecipar-vazio"${tom?` data-tom="${tom}"`:''}><span class="antecipar-vazio-icone">${svg(icone)}</span><h3>${esc(titulo)}</h3><p>${esc(texto)}</p>${acao}</div>`;
const botao=(texto,acao,primario=true)=>`<button type="button" class="antecipar-botao${primario?' antecipar-botao-primario':''}" data-acao="${acao}">${esc(texto)}</button>`;
const esqueleto='<div class="antecipar-esqueleto" aria-hidden="true"><i class="curta"></i><i class="media"></i><i class="curta"></i></div>';
const aulaNosDados=(dados,id)=>dados?.aulas?.find(a=>a.id===id)||null;
// A aula da oportunidade: a do carregamento do aluno (instrutor, veículo, tipo); sem ela, só o horário da API.
const aulaDaOportunidade=(dados,o,id)=>{const daApi=o.aulas.find(a=>a.id===id)||{id,inicio:null};const a=aulaNosDados(dados,id);return a?{...a,inicio:a.inicio||daApi.inicio}:{id,inicio:daApi.inicio,categoria:o.categoria};};

function foraDoPrazoHtml(fora){
 if(!fora.length)return '';
 return `<div class="antecipar-sem-prazo"><h3>Sem antecipação agora</h3><ul>${fora.map(a=>`<li><b>${esc(quando(a.inicio))}</b> · ${esc(CATEGORIA[a.categoria]||a.categoria)} · Fora do prazo: só dá para antecipar com ${prazoDaAula(a)} horas úteis de antecedência.</li>`).join('')}</ul></div>`;
}

function opcaoHtml(o,comCategoria,dados){
  const a=aulaDaOportunidade(dados,o,o.aulaSugeridaId),local=localDaOportunidade(o,dados?.aluno),muda=diferencas(o,aulaNosDados(dados,o.aulaSugeridaId),dados?.aluno),k=esc(chaveDe(o));
  return `<li class="antecipar-opcao">
   <div class="antecipar-opcao-info">
    <p class="antecipar-opcao-quando"><b>${esc(quando(o.inicio))}</b>${a.inicio?`<span class="antecipar-ganho">${esc(ganho(o.inicio,a.inicio))}</span>`:''}</p>
    <p class="antecipar-opcao-quem"><span>${esc([o.instrutor,o.veiculo,local?.nome].filter(Boolean).join(' · '))}</span>${muda.map(m=>`<span class="antecipar-muda">${ROTULO_MUDA[m]}</span>`).join('')}</p>
    ${a.inicio?`<p class="antecipar-opcao-aula">Antecipa a aula de ${esc(quando(a.inicio))}${comCategoria?` (${esc(CATEGORIA[o.categoria]||o.categoria)})`:''}</p>`:''}
   </div>
   <div class="antecipar-opcao-acoes">
    <button type="button" class="antecipar-botao antecipar-botao-discreto" data-acao="recusar" data-chave="${k}" aria-label="Recusar ${esc(quando(o.inicio))}">Recusar</button>
    <button type="button" class="antecipar-botao antecipar-botao-primario" data-acao="aceitar" data-chave="${k}" aria-label="Aceitar ${esc(quando(o.inicio))}">Aceitar</button>
   </div>
  </li>`;
}

// O cabeçalho e o corpo da área das oportunidades nos estados com dados (sem disponibilidade, sem aula no prazo, sem
// horário e com a lista). As aulas são as da autoescola das oportunidades (aulasDaBusca).
export function htmlOportunidades(r,dados,agora=new Date()){
 const lista=r.oportunidades,{antecipaveis,foraDoPrazo}=separarAulas(aulasDaBusca(dados?.aulas,lista),dados?.registros,agora);
 const estado=estadoDaPagina({r,dados},agora);
 if(estado==='semDisponibilidade')
  return {estado,cabecalho:cabecalho(),corpo:vazio({icone:'relogio',titulo:'Informe quando você pode fazer aula',texto:TEXTOS.semDisponibilidade,acao:botao('Informar disponibilidade','disponibilidade')})};
 if(estado==='semAntecipacao')
  return {estado,cabecalho:cabecalho(),corpo:vazio({icone:'bloqueio',titulo:'Nenhuma aula pode ser antecipada agora',
   texto:foraDoPrazo.length?'Quando você agendar outra aula, a '+MARCA+' procura horários mais cedo para ela.':'Você não tem aulas agendadas. Quando agendar, a '+MARCA+' procura horários mais cedo para elas.',
   acao:'<a class="antecipar-botao antecipar-botao-primario" href="agendamento.html">Agendar aula</a>'})+foraDoPrazoHtml(foraDoPrazo)};
 if(estado==='semOportunidade')
  return {estado,cabecalho:cabecalho(),corpo:vazio({icone:'busca',titulo:'Nenhum horário mais cedo agora',texto:TEXTOS.semOportunidade,acao:botao('Ajustar disponibilidade','disponibilidade')})
   +`<p class="antecipar-alvos">Aulas que podem ser antecipadas: ${antecipaveis.map(a=>'<b>'+esc(quando(a.inicio))+'</b>').join('; ')}.</p>`+foraDoPrazoHtml(foraDoPrazo)};
 const comCategoria=new Set(lista.map(o=>o.categoria)).size>1||new Set(antecipaveis.map(a=>a.categoria)).size>1;
 return {estado,cabecalho:cabecalho(plural(lista.length,'oportunidade','oportunidades')),corpo:`<p class="antecipar-intro">${esc(TEXTOS.intro)}</p>`
  +`<ul class="antecipar-opcoes" aria-labelledby="ap-op-titulo">${lista.map(o=>opcaoHtml(o,comCategoria,dados)).join('')}</ul>`
  +foraDoPrazoHtml(foraDoPrazo)};
}

/* ---------- Página ---------- */
export function montarAntecipacao(servico,{main=document.querySelector('main.antecipar-main')}={}){
 if(!main)return null;
 const $=sel=>main.querySelector(sel);
 const s={dados:null,r:null,carregando:true,erro:null,retorno:null,novaAntecipada:null};
 const conceito=main.querySelector('#antecipar-conceito');if(conceito)conceito.textContent=TEXTOS.conceito;
 const procura=main.querySelector('#ap-passo-procura');if(procura)procura.textContent=TEXTOS.procura;

 const aulaPorId=id=>aulaNosDados(s.dados,id);
 const nomeRegistro=(id,padrao)=>s.dados?.registros?.find(r=>r.id===id)?.nome||padrao;
 const aulaDa=(o,id)=>aulaDaOportunidade(s.dados,o,id);
 const acharOpcao=chave=>s.r?.oportunidades.find(o=>chaveDe(o)===chave)||null;

 function renderOportunidades(){
  const h=htmlOportunidades(s.r,s.dados);
  $('#ap-op-cabecalho').innerHTML=h.cabecalho;$('#ap-op-corpo').innerHTML=h.corpo;
 }

 // As preferências do agendamento automático: valem para uma categoria (a salva; sem ela, o carro, se o aluno tiver).
 const categoriaPreferencias=()=>{const d=s.dados,p=d?.aluno?.preferenciasAutomaticas;return p?.categoria||(d?.categorias?.includes('B')?'B':d?.categorias?.[0])||'B';};
 function preferenciasSalvas(cat){const p=s.dados?.aluno?.preferenciasAutomaticas;return p&&p.categoria===cat?p:null;}
 function resumoPreferencias(cat){
  const p=preferenciasSalvas(cat),nomes=(ids,padrao)=>ids?.length?juntar(ids.map(id=>nomeRegistro(id,padrao))):'qualquer';
  const unidade=unidadeDaCategoria(cat,s.dados?.aluno);
  return [unidade?nomeUnidadeInstitucional(unidade):'','Instrutores: '+nomes(p?.instrutores,'Instrutor salvo'),'Veículos: '+nomes(p?.veiculos,'Veículo salvo')].filter(Boolean).join(' · ');
 }

 function renderDisponibilidade(){
  const d=s.r.disponibilidade,cat=categoriaPreferencias();
  $('#antecipar-disponibilidade').innerHTML=`<div class="lessons-card-header"><div><span>Busca de horários</span><h2 id="ap-disp-titulo">Sua disponibilidade</h2></div>${d.ativa?'<span class="antecipar-busca">Busca ativa</span>':''}</div>`
   +(d.ativa?`<dl class="antecipar-disp-lista">
     <div><dt>Dias</dt><dd>${esc(resumoDias(d.dias))}</dd></div>
     <div><dt>Horários</dt><dd>${esc(resumoHoras(d.horarios))}</dd></div>
    </dl>
    ${d.desde?`<p class="antecipar-dica">Informada em ${esc(diaMes(d.desde))}.</p>`:''}
    <div class="antecipar-disp-acoes">${botao('Alterar dias e horários','disponibilidade',false)}</div>`
    :'<p class="antecipar-dica">Não informada.</p>')
   +`<div class="antecipar-pref">
     <h3 class="antecipar-mini-titulo">${esc(PREFERENCIAS_PARA[cat]||'Preferências')}</h3>
     <p class="antecipar-pref-resumo">${esc(resumoPreferencias(cat))}</p>
     <p class="antecipar-dica">${esc(TEXTOS.usaPreferencias)}</p>
     <button type="button" class="antecipar-link" data-acao="preferencias">Alterar preferências</button>
    </div>`;
 }

 function renderAcompanhar(){
  const ac=s.r.acompanhar;
  const linha=(rotulo,n,um,varios,nenhum)=>`<li><a class="antecipar-contagem" href="minhas-aulas.html"><span>${rotulo}</span><b>${n?plural(n,um,varios):nenhum}</b></a></li>`;
  $('#antecipar-acompanhar').innerHTML=`<div class="lessons-card-header"><div><span>Acompanhe</span><h2 id="ap-hist-titulo">Suas antecipações</h2></div></div>
   <ul class="antecipar-contagens">${linha('Fila de espera',ac.naFila,'horário','horários','nenhum horário')}${linha('Ofertas abertas',ac.ofertasAbertas,'oferta','ofertas','nenhuma')}</ul>
   <h3 class="antecipar-mini-titulo antecipar-feitas-titulo">Aulas antecipadas</h3>`
   +(ac.antecipadas.length?`<ol class="antecipar-historico">${ac.antecipadas.map((h,i)=>`<li${i===0&&s.novaAntecipada===h.agendamentoId?' data-novo':''}><time>${esc(diaMes(h.em))}</time><p>${h.de?'De '+esc(quando(h.de))+' para ':'Para '}${esc(quando(h.para))}</p></li>`).join('')}</ol>`:'<p class="antecipar-dica">Nenhuma aula antecipada ainda.</p>')
   +`<p class="antecipar-dica">${esc(TEXTOS.avisoAntecipada).replace('Minhas aulas','<a class="antecipar-link-texto" href="minhas-aulas.html">Minhas aulas</a>')}</p>`;
 }

 /* ---------- Agendamento bloqueado: o mesmo aviso do Agendar aula, com as etapas das pendências do aluno e o motivo da API ---------- */
 function tirarBloqueio(){
  main.classList.remove('booking-bloqueado');
  main.querySelector(':scope>.booking-bloqueio-camada')?.remove();
  for(const filho of main.children)filho.inert=false;
 }
 // O pedido de liberação, como no Agendar aula (painelAluno.js): depois do envio, a página lê de novo e a etapa mostra
 // "Pedido enviado".
 const botaoPedir=()=>{
  const b=document.createElement('button');b.type='button';b.className='booking-liberacao-botao';b.textContent='Pedir liberação para agendar';b.dataset.pedirLiberacao='';
  b.onclick=async()=>{
   if(b.disabled)return;b.disabled=true;
   try{await servico.solicitarLiberacao();}
   catch(e){b.disabled=false;let erro=b.parentNode?.querySelector('.booking-liberacao-erro');if(!erro){erro=document.createElement('p');erro.className='booking-liberacao-erro';erro.setAttribute('role','alert');b.after(erro);}erro.textContent=e?.message||'Não foi possível enviar o pedido. Tente de novo.';return;}
   await carregar({recarregarAluno:true});
   const titulo=document.getElementById('booking-bloqueio-titulo');if(titulo){titulo.tabIndex=-1;titulo.focus({preventScroll:true});}
  };
  return b;
 };
 function mostrarBloqueio(){
  const aluno=s.dados?.aluno||{},b=bloqueioDaTela(s.r.bloqueio,aluno),lib=aluno.liberacaoAgendamento||null;
  const camada=mostrarBloqueioAgendamento({pendencias:b.pendencias,liberacao:lib,pedirLiberacao:lib?.podeSolicitar&&servico.solicitarLiberacao?botaoPedir:null});
  if(!camada)return;
  const cartao=camada.querySelector('.booking-bloqueio-cartao');
  // Sem pendência (a matrícula bloqueada): só o selo, o título e o motivo, sem as etapas.
  if(!b.etapas){cartao.querySelector('.booking-linha')?.remove();cartao.querySelector(':scope>p')?.remove();}
  if(b.motivo){const motivo=document.createElement('p');motivo.className='booking-bloqueio-motivo';motivo.textContent=b.motivo;(cartao.querySelector(':scope>p')||cartao.querySelector('h2')).after(motivo);}
  for(const filho of main.children)filho.inert=!(filho===camada||filho.classList.contains('sipa-aluno-topbar'));
 }

 function render(){
  const grade=$('#antecipar-conteudo'),lateral=$('#antecipar-lateral'),cartao=$('#antecipar-oportunidades'),ret=$('#ap-retorno');
  tirarBloqueio();
  ret.textContent=s.retorno?s.retorno.texto:'';ret.dataset.tom=s.retorno?s.retorno.tom:'';
  grade.removeAttribute('data-largura');lateral.hidden=false;cartao.removeAttribute('aria-busy');
  if(s.erro&&!s.carregando){
   grade.dataset.largura='cheia';lateral.hidden=true;
   $('#ap-op-cabecalho').innerHTML=cabecalho();
   $('#ap-op-corpo').innerHTML=vazio({tom:'erro',icone:'erro',titulo:'Não foi possível carregar',texto:s.erro.status===0?'Não foi possível falar com o servidor. Tente de novo em instantes.':TEXTOS.erro,acao:botao('Tentar de novo','tentar')});
   return;
  }
  if(s.carregando||s.r?.bloqueio){
   $('#ap-op-cabecalho').innerHTML=cabecalho();
   $('#ap-op-corpo').innerHTML=(s.carregando?`<p class="antecipar-intro">${esc(TEXTOS.carregando)}</p>`:'')+'<div class="antecipar-esqueleto" aria-hidden="true"><i></i><i></i><i></i></div>';
   $('#antecipar-disponibilidade').innerHTML='<div class="lessons-card-header"><div><span>Busca de horários</span><h2 id="ap-disp-titulo">Sua disponibilidade</h2></div></div>'+esqueleto;
   $('#antecipar-acompanhar').innerHTML='<div class="lessons-card-header"><div><span>Acompanhe</span><h2 id="ap-hist-titulo">Suas antecipações</h2></div></div>'+esqueleto;
   if(s.carregando)cartao.setAttribute('aria-busy','true');else mostrarBloqueio();
   return;
  }
  renderOportunidades();renderDisponibilidade();renderAcompanhar();
 }

 // Lê de novo (o aluno, quando a agenda dele mudou, e as oportunidades) e mostra o resultado; o retorno pode depender dele.
 async function carregar({retorno=null,recarregarAluno=false,focar=false}={}){
  s.carregando=true;s.erro=null;render();
  try{
   const [dados,r]=await Promise.all([recarregarAluno||!s.dados?servico.carregar():s.dados,servico.consultarAntecipacao()]);
   s.dados=dados;s.r=r;s.retorno=typeof retorno==='function'?retorno(r):retorno;
  }catch(e){s.erro=e;s.retorno=null;}
  s.carregando=false;render();
  if(focar)$('#ap-retorno').focus({preventScroll:true});
 }

 /* ---------- Diálogos (classes do cancelamento e do reagendamento de Minhas aulas) ---------- */
 function criarDialogo({classes,icone,titulo,origem}){
  document.querySelector('dialog.antecipar-dialog')?.remove();
  const d=document.createElement('dialog');
  d.className='lesson-cancel-dialog antecipar-dialog '+classes;
  d.setAttribute('aria-labelledby','ap-dlg-titulo');
  d.innerHTML=`<header>${svg(icone)}<h2 id="ap-dlg-titulo" tabindex="-1"></h2></header><div class="antecipar-dlg-corpo"></div><footer></footer>`;
  d.querySelector('h2').textContent=titulo;
  // Enquanto o pedido está em andamento, Esc não fecha.
  d.addEventListener('cancel',e=>{if(d.hasAttribute('aria-busy'))e.preventDefault();});
  d.addEventListener('close',()=>{
   d.remove();
   const alvo=d._foco&&d._foco.isConnected?d._foco:origem&&origem.isConnected?origem:$('#ap-op-titulo');
   alvo?.focus({preventScroll:true});
  });
  document.body.append(d);
  return d;
 }
 const abrir=d=>{d.showModal();d.querySelector('h2').focus({preventScroll:true});};
 function trocarCabecalho(d,icone,titulo){const h=d.querySelector('header');h.querySelector('svg').outerHTML=svg(icone);h.querySelector('h2').textContent=titulo;}
 const ocupar=(d,botao,texto)=>{d.setAttribute('aria-busy','true');d.querySelectorAll('input,footer button').forEach(c=>{c.disabled=true;});botao.textContent=texto;};
 const liberar=(d,botao,texto)=>{d.removeAttribute('aria-busy');d.querySelectorAll('input,footer button').forEach(c=>{c.disabled=false;});botao.textContent=texto;};

 function abrirAceite(chave,origem){
  const op=acharOpcao(chave);if(!op)return;
  const ids=op.aulas.map(a=>a.id),sugerida=ids.includes(op.aulaSugeridaId)?op.aulaSugeridaId:ids[0]||op.aulaSugeridaId;
  let escolhida=sugerida;const operacao=crypto.randomUUID(),local=localDaOportunidade(op,s.dados?.aluno);
  const d=criarDialogo({classes:'lesson-reschedule-dialog',icone:'calendarioOk',titulo:'Antecipar aula?',origem});
  const corpo=d.querySelector('.antecipar-dlg-corpo');
  corpo.innerHTML='<div class="antecipar-troca"></div>'
   +(op.aulas.length>1?`<fieldset class="antecipar-escolha"><legend>Qual aula você quer antecipar?</legend>${op.aulas.map(a=>`<label class="antecipar-escolha-aula"><input type="radio" name="ap-aula" value="${esc(a.id)}"${a.id===sugerida?' checked':''}><span><b>${esc(quando(a.inicio))}</b> · ${esc(ganho(op.inicio,a.inicio))}</span>${a.id===sugerida?'<em class="antecipar-sugerida">Sugerida</em>':''}</label>`).join('')}</fieldset>`:'')
   +'<h3>O que muda</h3><ul class="antecipar-muda-lista" aria-live="polite"></ul><p class="lesson-reschedule-erro" role="alert"></p>';
  const pintar=()=>{
   const a=aulaDa(op,escolhida),completa=aulaPorId(escolhida),muda=diferencas(op,completa,s.dados?.aluno),de=localDaAula(completa,s.dados?.aluno),tipo=tipoDaAula(completa);
   const recursos=completa?[nomeRegistro(completa.instrutorId,''),nomeRegistro(completa.veiculoId,'')].filter(Boolean).join(' · '):'';
   corpo.querySelector('.antecipar-troca').innerHTML=`
    <div class="antecipar-troca-item"><span>Aula atual</span><strong>${esc(quando(a.inicio))}</strong>${recursos?`<small>${esc(recursos)}</small>`:''}${de?.nome?`<small>${esc(de.nome)}</small>`:''}</div>
    <span class="antecipar-troca-seta" aria-hidden="true">→</span>
    <div class="antecipar-troca-item antecipar-troca-nova"><span>Novo horário</span><strong>${esc(quando(op.inicio))}</strong><small>${esc(op.instrutor+' · '+op.veiculo)}</small>${local?.nome?`<small>${esc(local.nome)}</small>`:''}</div>`;
   corpo.querySelector('.antecipar-muda-lista').innerHTML=[
    muda.includes('local')?`<li data-tom="alerta">O local muda para a ${esc(local.nome)}${local.endereco?` (${esc(local.endereco)})`:''}.</li>`:'',
    muda.includes('instrutor')?`<li data-tom="alerta">O instrutor muda para ${esc(op.instrutor)} (${esc(op.veiculo)}).</li>`:muda.includes('veiculo')?`<li data-tom="alerta">O veículo muda para ${esc(op.veiculo)}.</li>`:'',
    a.inicio?`<li>É a mesma aula, ${esc(ganho(op.inicio,a.inicio).toLowerCase())}. Nada é cancelado.</li>`:'<li>É a mesma aula. Nada é cancelado.</li>',
    `<li>${tipo?`O tipo da aula (${esc(tipo.nome)}) e o crédito continuam os mesmos.`:'O tipo da aula e o crédito continuam os mesmos.'}</li>`,
    op.exigeAceite?`<li data-tom="alerta">${esc(TEXTOS.aguardaInstrutor)}</li>`:''
   ].join('');
  };
  corpo.querySelector('.antecipar-escolha')?.addEventListener('change',e=>{if(e.target.name==='ap-aula'){escolhida=e.target.value;pintar();}});
  pintar();
  const rodape=d.querySelector('footer');
  rodape.innerHTML='<button type="button" data-dlg="voltar">Voltar</button><button type="button" data-cancel-confirm data-dlg="confirmar">Confirmar antecipação</button>';
  const confirmar=rodape.querySelector('[data-dlg=confirmar]'),erro=corpo.querySelector('.lesson-reschedule-erro');
  rodape.querySelector('[data-dlg=voltar]').onclick=()=>d.close();
  confirmar.onclick=async()=>{
   if(d.hasAttribute('aria-busy'))return;
   erro.textContent='';ocupar(d,confirmar,'Antecipando…');
   const anterior=aulaDa(op,escolhida).inicio;
   const r=await enviarAceite(servico,op,escolhida,operacao);
   if(r.tipo==='ok'){d.removeAttribute('aria-busy');aulaAntecipada(d,op,anterior,r.resposta,local);}
   else if(r.tipo==='conflito'){d.removeAttribute('aria-busy');horarioIndisponivel(d,op,anterior,r.erro);}
   else{liberar(d,confirmar,'Confirmar antecipação');erro.textContent=r.mensagem;}
  };
  abrir(d);
 }

 function aulaAntecipada(d,op,de,resposta,local){
  const aguardando=resposta?.aguardandoAceite===true;
  s.novaAntecipada=resposta?.agendamentoId||null;
  void carregar({recarregarAluno:true,retorno:{tom:'ok',texto:retornoAntecipada(op,resposta)}});
  // Se a janela foi fechada durante o envio, o resultado fica no retorno da página.
  if(!d.open){$('#ap-retorno').focus({preventScroll:true});return;}
  d._foco=$('#ap-retorno');
  d.classList.add('lesson-adiantar-dialog');trocarCabecalho(d,'calendarioOk','Aula antecipada');
  const corpo=d.querySelector('.antecipar-dlg-corpo');
  corpo.innerHTML=`<div class="lesson-adiantar-corpo"><span class="lesson-adiantar-selo" aria-hidden="true">✓</span>
   <p>Pronto. A ${esc(MARCA)} antecipou sua aula${de?' de '+esc(quando(de)):''} para <strong>${esc(quando(op.inicio))}</strong>.</p>
   <p class="lesson-adiantar-dica">${esc([op.instrutor,op.veiculo,local?.nome].filter(Boolean).join(' · '))}.</p>
   ${aguardando?`<p class="lesson-adiantar-dica">${esc(TEXTOS.emEspera)}</p>`:''}
   <p class="lesson-adiantar-dica">O tipo da aula e o crédito não mudaram. A ${esc(MARCA)} deixou o aviso em Minhas aulas, na aba Avisos e ofertas.</p></div>`;
  d.querySelector('footer').innerHTML='<a href="minhas-aulas.html">Ver Minhas aulas</a><button type="button" data-cancel-confirm data-dlg="fechar">Fechar</button>';
  d.querySelector('[data-dlg=fechar]').onclick=()=>d.close();
  d.querySelector('h2').focus({preventScroll:true});
 }

 // 409: o horário foi tomado, saiu da disponibilidade, foi recusado ou a aula saiu do prazo. A aula não mudou.
 function horarioIndisponivel(d,op,de,e){
  const t=textosConflito(op,de,e);
  void carregar({retorno:{tom:'info',texto:t.retorno}});
  if(!d.open){$('#ap-retorno').focus({preventScroll:true});return;}
  d._foco=$('#ap-retorno');
  trocarCabecalho(d,'preenchido',t.titulo);
  const corpo=d.querySelector('.antecipar-dlg-corpo');
  corpo.innerHTML='<p class="lesson-reschedule-fora"></p>'+(t.nota?'<p class="antecipar-dlg-nota"></p>':'');
  corpo.querySelector('.lesson-reschedule-fora').textContent=t.frase;
  if(t.nota)corpo.querySelector('.antecipar-dlg-nota').textContent=t.nota;
  d.querySelector('footer').innerHTML='<button type="button" data-cancel-confirm data-dlg="fechar">Ver oportunidades</button>';
  d.querySelector('[data-dlg=fechar]').onclick=()=>d.close();
  d.querySelector('h2').focus({preventScroll:true});
 }

 function abrirRecusa(chave,origem){
  const op=acharOpcao(chave);if(!op)return;
  const local=localDaOportunidade(op,s.dados?.aluno);
  const d=criarDialogo({classes:'lesson-reschedule-dialog',icone:'recusar',titulo:'Recusar este horário?',origem});
  d.querySelector('.antecipar-dlg-corpo').innerHTML=`<p class="lesson-reschedule-atual"><span>Horário oferecido</span><strong>${esc([quando(op.inicio),op.instrutor,local?.nome].filter(Boolean).join(' · '))}</strong></p>
   <p class="antecipar-dlg-nota">Suas aulas continuam como estão, e este horário não volta para a lista.</p><p class="lesson-reschedule-erro" role="alert"></p>`;
  const rodape=d.querySelector('footer');
  rodape.innerHTML='<button type="button" data-dlg="voltar">Voltar</button><button type="button" data-cancel-confirm data-dlg="confirmar">Recusar horário</button>';
  const confirmar=rodape.querySelector('[data-dlg=confirmar]'),erro=d.querySelector('.lesson-reschedule-erro');
  rodape.querySelector('[data-dlg=voltar]').onclick=()=>d.close();
  confirmar.onclick=async()=>{
   if(d.hasAttribute('aria-busy'))return;
   erro.textContent='';ocupar(d,confirmar,'Recusando…');
   try{await servico.recusarAntecipacao(op);}
   catch(e){liberar(d,confirmar,'Recusar horário');erro.textContent=e?.message||'Não foi possível recusar o horário. Tente de novo.';return;}
   d.removeAttribute('aria-busy');d._foco=$('#ap-retorno');d.close();
   await carregar({retorno:{tom:'info',texto:'Horário recusado: '+quando(op.inicio)+'. A '+MARCA+' não vai oferecer este horário de novo.'},focar:true});
  };
  abrir(d);
 }

 // Dias e horários: o mesmo diálogo do "Quero adiantar minhas aulas" (o mesmo pedido, POST alunos/me/pedido-adiantamento).
 function abrirDias(origem){
  const disp=s.r?.disponibilidade,alterar=!!disp?.ativa;
  abrirDisponibilidade({dias:disp?.dias||[],horarios:disp?.horarios||[],titulo:alterar?'Alterar dias e horários':'Quando você pode fazer aula?',
   intro:TEXTOS.introDisponibilidade,rotuloEnviar:alterar?'Salvar':'Salvar e procurar',origem,
   aoEnviar:async escolha=>{
    // O diálogo já fechou: a área mostra o carregamento enquanto salva, e o foco vai para o título dela.
    s.carregando=true;s.erro=null;s.retorno=null;render();$('#ap-op-titulo')?.focus({preventScroll:true});
    try{await servico.salvarDisponibilidade(escolha);}
    catch(e){s.carregando=false;s.retorno={tom:'info',texto:e?.message||'Não foi possível salvar a disponibilidade. Tente de novo.'};render();$('#ap-retorno').focus({preventScroll:true});return;}
    await carregar({focar:true,retorno:r=>{const n=r.oportunidades.length;return n?{tom:'ok',texto:'Disponibilidade salva. A '+MARCA+' encontrou '+plural(n,'horário mais cedo','horários mais cedo')+'.'}:{tom:'info',texto:'Disponibilidade salva. A '+MARCA+' não encontrou horário mais cedo nesses dias e horários.'};}});
   }});
 }

 // Preferências: os mesmos campos do agendamento automático (instrutores e veículos, com a chave "Qualquer …"). O PUT pede
 // também dias e horários: ficam os salvos; sem eles, os de "Qualquer dia" e "Qualquer horário" de lá (corpoPreferencias).
 function abrirPreferencias(origem){
  const cat=categoriaPreferencias(),salvo=preferenciasSalvas(cat),aluno=s.dados?.aluno||{};
  const recursos=servico.recursosAutomaticos?servico.recursosAutomaticos(cat):[];
  const opcoes=(tipo,marcados=[])=>{const l=recursos.filter(r=>r.tipo===tipo).map(r=>[r.id,r.nome]);for(const id of marcados)if(!l.some(([x])=>x===id))l.push([id,nomeRegistro(id,tipo==='instrutor'?'Instrutor salvo':'Veículo salvo')]);return l;};
  const d=criarDialogo({classes:'lesson-hire-dialog antecipar-pref-dialog',icone:'ajustes',titulo:'Suas preferências',origem});
  const grupo=(nome,legenda,qualquer,ajuda,lista,marcados)=>`<fieldset data-grupo="${nome}"${marcados.length?'':' class="preference-com-qualquer"'}><legend>${legenda}</legend>
   <label class="preference-qualquer"><input type="checkbox" data-qualquer="${nome}"${marcados.length?'':' checked'}><span class="preference-qualquer-texto"><strong>${qualquer}</strong><small>${ajuda}</small></span><span class="preference-qualquer-chave" aria-hidden="true"></span></label>
   <div class="preference-options">${lista.length?lista.map(([id,n])=>`<label><input type="checkbox" name="${nome}" value="${esc(id)}"${marcados.includes(id)?' checked':''}>${esc(n)}</label>`).join(''):`<p>Nenhum ${nome==='instrutores'?'instrutor':'veículo'} conhecido nesta categoria. A ${esc(MARCA)} escolhe o primeiro livre.</p>`}</div></fieldset>`;
  const instrutores=salvo?.instrutores||[],veiculos=salvo?.veiculos||[];
  const local=cat==='B'?'Carro '+nomeCambio(aluno.tipoCambio)+' · unidade cadastrada: '+nomeUnidadeInstitucional(unidadeDaCategoria('B',aluno))+'. O local pode variar conforme a data.':'';
  d.querySelector('.antecipar-dlg-corpo').innerHTML=`<div class="student-preferences">
   <p>A ${esc(MARCA)} usa estas preferências quando o instrutor ou o veículo da sua aula não estão livres. São as mesmas do agendamento automático.</p>
   ${local?`<p>${esc(local)}</p>`:''}
   ${grupo('instrutores','Instrutores preferidos','Qualquer instrutor','O primeiro instrutor disponível e compatível.',opcoes('instrutor',instrutores),instrutores)}
   ${grupo('veiculos','Veículos preferidos','Qualquer veículo','O primeiro veículo disponível do seu tipo de carro.',opcoes('veiculo',veiculos),veiculos)}
   <p class="lesson-reschedule-erro" role="alert"></p>
  </div>`;
  d.querySelectorAll('[data-qualquer]').forEach(i=>i.addEventListener('change',()=>{
   const f=i.closest('fieldset');f.classList.toggle('preference-com-qualquer',i.checked);
   if(i.checked)f.querySelectorAll('.preference-options input').forEach(x=>{x.checked=false;});
  }));
  d.querySelectorAll('.preference-options input').forEach(i=>i.addEventListener('change',()=>{
   const f=i.closest('fieldset'),q=f.querySelector('[data-qualquer]');if(i.checked&&q.checked){q.checked=false;f.classList.remove('preference-com-qualquer');}
  }));
  const rodape=d.querySelector('footer');
  rodape.innerHTML='<button type="button" data-dlg="voltar">Cancelar</button><button type="button" data-cancel-confirm data-dlg="salvar">Salvar preferências</button>';
  const salvar=rodape.querySelector('[data-dlg=salvar]'),erro=d.querySelector('.lesson-reschedule-erro');
  rodape.querySelector('[data-dlg=voltar]').onclick=()=>d.close();
  salvar.onclick=async()=>{
   if(d.hasAttribute('aria-busy'))return;
   const marcados=nome=>d.querySelector(`[data-qualquer=${nome}]`).checked?[]:[...d.querySelectorAll(`input[name=${nome}]:checked`)].map(i=>i.value);
   erro.textContent='';ocupar(d,salvar,'Salvando…');
   try{
    await servico.salvarPreferenciasAutomaticas(corpoPreferencias(cat,salvo,marcados('instrutores'),marcados('veiculos')));
   }catch(e){liberar(d,salvar,'Salvar preferências');erro.textContent=e?.message||'Não foi possível salvar as preferências. Tente de novo.';return;}
   d.removeAttribute('aria-busy');d._foco=$('#ap-retorno');d.close();
   await carregar({recarregarAluno:true,focar:true,retorno:{tom:'ok',texto:'Preferências salvas. A '+MARCA+' atualizou as oportunidades.'}});
  };
  abrir(d);
 }

 main.addEventListener('click',e=>{
  const alvo=e.target.closest('button[data-acao]');if(!alvo||!main.contains(alvo))return;
  const acao=alvo.dataset.acao;
  if(acao==='aceitar')return abrirAceite(alvo.dataset.chave,alvo);
  if(acao==='recusar')return abrirRecusa(alvo.dataset.chave,alvo);
  if(acao==='disponibilidade')return abrirDias(alvo);
  if(acao==='preferencias')return abrirPreferencias(alvo);
  if(acao==='tentar')return carregar({recarregarAluno:true,focar:true});
 });

 carregar();
 return {carregar,estado:s};
}
