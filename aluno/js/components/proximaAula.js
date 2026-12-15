// 14/12/2026 (rodada da agIA, seção 8, prévia previa-minhas-aulas aprovada pelo João): a entrada de Minhas aulas.
// No topo, a próxima aula em destaque (com as ações de sempre), os próximos compromissos e a faixa da agIA com a busca da
// antecipação. As peças da aula (selo, campos, local, detalhes e botões) vêm do painelAluno.js, as mesmas do cartão da
// lista: aqui só a montagem. Os textos ao aluno falam em nome da agIA (MARCA), sem setor.
import {agoraBrasil,diaSemana} from '../../../shared/js/calendario.js';
import {MARCA} from '../../../shared/js/marca.js';

export const ROTA_ANTECIPACAO='antecipacao.html';
export const DIAS_LONGOS=Object.freeze(['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado']);
export const DIAS_CURTOS=Object.freeze(['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']);
const NOMES_CATEGORIA=Object.freeze({A:'Moto',B:'Carro',D:'Ônibus'});
const plural=(n,um,varios)=>n+' '+(n===1?um:varios);

// O horário em Brasília: data (aaaa-mm-dd), hora, dd/mm, dd/mm/aaaa e o dia da semana (0 = domingo).
export function partesBrasilia(instante){
 const ms=Date.parse(instante||'');if(!Number.isFinite(ms))return null;
 const s=agoraBrasil(new Date(ms)),data=s.slice(0,10);
 return {data,hora:s.slice(11,16),ddmm:s.slice(8,10)+'/'+s.slice(5,7),ddmmaaaa:s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4),dia:diaSemana(data)};
}
// "Hoje", "Amanhã" ou "Em N dias", pelo dia civil de Brasília.
export function quandoRelativo(inicio,agora=Date.now()){
 const a=partesBrasilia(inicio),h=partesBrasilia(new Date(agora).toISOString());if(!a||!h)return '';
 const dias=Math.round((Date.parse(a.data+'T12:00:00Z')-Date.parse(h.data+'T12:00:00Z'))/864e5);
 return dias<=0?'Hoje':dias===1?'Amanhã':'Em '+dias+' dias';
}
// O total das próximas como o "AULAS AGENDADAS" de antes: as confirmadas; as que aguardam aceite à parte.
export function resumoDasProximas(proximas){
 const confirmadas=(proximas||[]).filter(a=>a.status===1).length,aguardam=(proximas||[]).length-confirmadas;
 return plural(confirmadas,'confirmada','confirmadas')+(aguardam?' · '+aguardam+' aguardando aceite':'');
}

// A busca da antecipação (GET alunos/me/antecipacao) na faixa da agIA: com oportunidades, procurando (com a
// disponibilidade informada) ou sem disponibilidade. Com bloqueio (pendências ou liberação), a faixa não aparece.
export function situacaoDaAntecipacao(r){
 if(!r||typeof r!=='object'||r.bloqueio)return null;
 const n=Array.isArray(r.oportunidades)?r.oportunidades.length:0;
 if(n)return {estado:'com',destaque:'A '+MARCA+' encontrou '+plural(n,'oportunidade','oportunidades')+' para antecipar suas aulas.',texto:'Nada muda sem a sua confirmação.',acao:'Ver oportunidades'};
 const d=r.disponibilidade;
 if(d?.ativa){const desde=/^\d{4}-\d{2}-\d{2}/.test(String(d.desde||''))?' em '+String(d.desde).slice(8,10)+'/'+String(d.desde).slice(5,7):'';
  return {estado:'procurando',destaque:'A '+MARCA+' ainda não encontrou horário mais cedo.',texto:'Ela continua procurando nos dias e horários que você informou'+desde+'.',acao:'Acompanhar busca'};}
 return {estado:'semdisp',destaque:'Quer fazer suas aulas antes?',texto:'Informe sua disponibilidade e a '+MARCA+' procura horários para antecipar suas aulas.',acao:'Informar disponibilidade'};
}

const el=(tag,texto,classe)=>{const n=document.createElement(tag);if(texto!==undefined&&texto!==null)n.textContent=texto;if(classe)n.className=classe;return n;};
const MARCA_SVG='<svg viewBox="0 0 100 100"><path d="M44 5h11L31 64H13Z" fill="currentColor"/><path d="M55 5l37 90H75L49 30Z" fill="#1fb6e8"/><path d="M6 95C14 72 34 56 70 50l1 8C42 63 26 76 22 95Z" fill="currentColor"/><path d="M40 71l10 11L86 38" fill="none" stroke="#1fb6e8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function faixaDaAgia(situacao){
 if(!situacao)return null;
 const faixa=el('div',undefined,'proxima-aula-agia');faixa.dataset.busca=situacao.estado;
 const marca=el('span',undefined,'agia-marca');marca.setAttribute('aria-hidden','true');marca.innerHTML=MARCA_SVG;
 const p=el('p');p.append(el('span',situacao.destaque,'agia-destaque'),' '+situacao.texto);
 const a=el('a',situacao.acao);a.href=ROTA_ANTECIPACAO;a.dataset.linkAntecipacao='';
 faixa.append(marca,p,a);return faixa;
}

// O esqueleto do carregamento, no lugar do cartão.
export function mostrarCarregandoProximaAula(secao=document.getElementById('proxima-aula')){
 if(!secao)return;
 secao.hidden=false;secao.classList.add('proxima-aula-unica');
 const principal=el('div',undefined,'proxima-aula-principal');principal.setAttribute('aria-hidden','true');
 for(const [largura,alto] of [['22%'],['55%',true],['85%'],['70%'],['40%']]){const s=el('span',undefined,'aulas-esqueleto'+(alto?' aulas-esqueleto-alto':''));s.style.width=largura;principal.append(s);}
 secao.replaceChildren(principal);
}

// O cartão "Próxima aula". pecas: as funções do painel para a aula (selo, situacao, campos, local, detalhes, acoes,
// notaReposicao), irPara(id) para abrir a aula na lista e abrirLista() para a lista completa.
export function montarProximaAula(secao,{proximas=[],agora=Date.now(),pecas,antecipacao=null}){
 if(!secao)return null;
 secao.hidden=false;secao.classList.remove('proxima-aula-unica');secao.dataset.aulaDestaque='';
 const aula=proximas[0];
 if(!aula){
  secao.classList.add('proxima-aula-unica');delete secao.dataset.aulaDestaque;
  const vazio=el('div',undefined,'proxima-aula-principal proxima-aula-vazia');
  const agendar=el('a',undefined,'new-lesson-button');agendar.href='agendamento.html';agendar.append(el('span','+'),'Agendar nova aula');
  vazio.append(el('span','Próxima aula','proxima-aula-rotulo'),el('h2','Nenhuma aula agendada','proxima-aula-quando'),el('p','Quando você agendar, sua próxima aula aparece aqui, com as ações e o local.'),agendar);
  secao.replaceChildren(vazio);return vazio;
 }
 secao.dataset.aulaDestaque=aula.id;
 const p=partesBrasilia(aula.inicio),fim=partesBrasilia(aula.fim),aguardando=aula.status===3;
 const principal=el('div',undefined,'proxima-aula-principal');principal.dataset.aulaDestaque=aula.id;
 const topo=el('div',undefined,'proxima-aula-topo');topo.append(el('span','Próxima aula','proxima-aula-rotulo'),el('span',quandoRelativo(aula.inicio,agora),'proxima-aula-relativo'));
 const quando=el('h2',p?DIAS_LONGOS[p.dia]+', '+p.ddmmaaaa:'Data não informada','proxima-aula-quando');
 if(p)quando.append(el('span',p.hora+(fim?' às '+fim.hora:''),'proxima-aula-hora'));
 const selos=el('div',undefined,'proxima-aula-selos');selos.dataset.status=String(aula.status);
 const selo=pecas.selo(aula);if(selo)selos.append(selo);selos.append(el('strong',pecas.situacao(aula),'local-lesson-status'));
 principal.append(topo,quando,selos);
 if(aguardando)principal.append(el('p','A '+MARCA+' está aguardando o aceite do instrutor. Quando ele aceitar, a aula aparece aqui como Confirmada.'));
 const nota=pecas.notaReposicao(aula);if(nota)principal.append(nota);
 const campos=el('dl',undefined,'local-lesson-fields proxima-aula-campos');
 for(const [rotulo,valor] of pecas.campos(aula)){const c=el('div');c.append(el('dt',rotulo),el('dd',valor));campos.append(c);}
 principal.append(campos);
 const local=pecas.local(aula);if(local)principal.append(local);
 const antes=pecas.antesDaAula?.();if(antes)principal.append(antes);
 const acoes=el('div',undefined,'confirmed-lesson-actions');acoes.append(pecas.detalhes(aula),...pecas.acoes(aula));principal.append(acoes);
 // Próximos compromissos: as 3 aulas seguintes; cada uma abre o cartão na lista.
 const lado=el('aside',undefined,'proxima-aula-seguintes');lado.setAttribute('aria-labelledby','seguintes-titulo');
 const cab=el('div',undefined,'seguintes-topo'),h=el('h3','Próximos compromissos');h.id='seguintes-titulo';
 const todas=el('button','Ver todas ('+proximas.length+')','seguintes-todas');todas.type='button';todas.dataset.abrirLista='';todas.onclick=()=>pecas.abrirLista();
 cab.append(h,todas);lado.append(cab,el('p',resumoDasProximas(proximas),'seguintes-total'));
 const seguintes=proximas.slice(1,4);
 if(seguintes.length){
  const ol=el('ol',undefined,'seguintes-lista');
  for(const b of seguintes){
   const q=partesBrasilia(b.inicio),qf=partesBrasilia(b.fim),aguarda=b.status===3,li=el('li'),bt=el('button',undefined,'seguinte-item');bt.type='button';bt.dataset.irAula=b.id;
   const cat=NOMES_CATEGORIA[b.categoria]||b.categoria||'';
   bt.setAttribute('aria-label',[q?DIAS_LONGOS[q.dia]+', '+q.ddmm+' às '+q.hora:'',cat,pecas.nomeTipo?.(b)||'',aguarda?'aguardando aceite':'confirmada'].filter(Boolean).join(' · ')+'. Abrir na lista');
   const data=el('span',undefined,'seguinte-data');data.setAttribute('aria-hidden','true');data.append(el('b',q?DIAS_CURTOS[q.dia]:''),el('span',q?q.ddmm:''));
   const info=el('span',undefined,'seguinte-info');info.setAttribute('aria-hidden','true');
   const linha=el('span',undefined,'seguinte-linha'),seloB=pecas.selo(b),sit=el('span',aguarda?'Aguardando aceite':'Confirmada','seguinte-situacao');if(aguarda)sit.dataset.aguardando='';
   if(seloB)linha.append(seloB);linha.append(sit);
   info.append(el('span',(q?q.hora:'')+(qf?' às '+qf.hora:'')+(cat?' · '+cat:''),'seguinte-hora'),linha);
   bt.append(data,info);bt.onclick=()=>pecas.irPara(b.id);li.append(bt);ol.append(li);
  }
  lado.append(ol);
 }else lado.append(el('p','Nenhuma outra aula agendada.','seguintes-vazio'));
 const partes=[principal,lado],faixa=faixaDaAgia(situacaoDaAntecipacao(antecipacao));if(faixa)partes.push(faixa);
 secao.replaceChildren(...partes);
 return principal;
}

// A faixa da agIA chega depois (a consulta da antecipação não segura a tela).
export function trocarFaixaDaAgia(secao,antecipacao){
 if(!secao||!secao.dataset.aulaDestaque)return;
 secao.querySelector('.proxima-aula-agia')?.remove();
 const faixa=faixaDaAgia(situacaoDaAntecipacao(antecipacao));if(faixa)secao.append(faixa);
}
