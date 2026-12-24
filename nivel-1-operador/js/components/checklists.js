// Fase 4 (6.1): o histórico dos checklists (por veículo ou por instrutor) e os alertas para a Gerência.
import {el,botao} from './uiOperador.js';
import {formatarData} from '../../../shared/js/calendario.js';
import {botaoPendenciaResolvida,podeResolverPendencia,textoResolucao} from './pendenciaResolvida.js';

const COMBUSTIVEL={1:'Reserva',2:'1/4',3:'1/2',4:'3/4',5:'Cheio'};
// 10/11/2026: o checklist do fim do dia (momento 2) não confere os itens (vêm nulos); só o defeito.
export const fimDoDia=c=>c?.momento===2;
export function problemas(c){return [['pneusOk','Pneus'],['oleoOk','Óleo'],['iluminacaoOk','Iluminação'],['limpezaOk','Limpeza']].filter(([k])=>c[k]===false).map(([,n])=>n+': precisa de manutenção').concat(c.semAvarias===false?[fimDoDia(c)?'Com defeito':'Com avarias']:[]);}

// 18/11/2026 (tarefa 17): resolver = a ação "Pendência resolvida" em cada alerta ainda aberto (só nos alertas da
// Gerência e do Master); o checklist já resolvido mostra quem, quando e o que foi feito.
// 06/12/2026 (8.4 do Adriano): limite = quantos mostrar (o histórico, 15); null = todos (os alertas abertos).
export function listaChecklists(servico,filtro,{titulo='Checklists',vazio='Nenhum checklist no período.',resolver=false,limite=15}={}){
 const secao=el('section',undefined,'op-resource-section op-checklists');secao.dataset.opChecklists='';const corpo=el('div');secao.append(el('h3',titulo),corpo);
 async function carregar(){try{const lista=await servico.checklists(filtro);if(!lista.length){corpo.replaceChildren(el('p',vazio,'op-help'));return;}
  const ol=el('ol',undefined,'op-summary-list'),podeResolver=resolver&&podeResolverPendencia(servico),comBotao=new Set();
  for(const c of limite==null?lista:lista.slice(0,limite)){const li=el('li');li.dataset.opChecklist=c.id;const p=problemas(c);
   li.append(el('strong',formatarData(String(c.data).slice(0,10))+(fimDoDia(c)?' · fim do dia':'')+' · '+(c.veiculo||'')+' · '+(c.instrutor||'')),el('span',' · '+Number(c.km).toLocaleString('pt-BR')+' km · combustível '+(COMBUSTIVEL[c.combustivel]||'')),el('span',p.length?' · '+p.join(', '):' · tudo OK',p.length?'op-checklist-alerta':''));
   if(c.observacoes)li.append(el('p',c.observacoes,'op-help'));
   const resolucao=textoResolucao(c);if(resolucao){const r=el('p',resolucao,'op-help');r.dataset.opChecklistResolvido='';li.append(r);}
   for(const [i,doc] of (c.fotos||[]).entries())li.append(botao('Foto '+(i+1),async()=>{try{const b=await servico.fotoChecklist(c.id,doc);window.open(URL.createObjectURL(b),'_blank','noopener');}catch(e){alert(e.message);}},'op-link'));
   // Um botão por veículo: a resolução vale para todos os alertas abertos dele.
   if(podeResolver&&p.length&&!c.resolvidoEm&&!comBotao.has(c.veiculoId)){comBotao.add(c.veiculoId);
    li.append(botaoPendenciaResolvida(secao.closest('dialog')||document.body,servico,{veiculoId:c.veiculoId,nomeVeiculo:c.veiculo},()=>typeof resolver==='function'?resolver():carregar()));}
   ol.append(li);}
  corpo.replaceChildren(ol);}catch(e){corpo.replaceChildren(el('p',e.message,'op-help'));}}
 carregar();
 return secao;
}

// Os alertas para a Gerência e o Master. 06/12/2026 (8.4 do Adriano): todos os abertos, sem o corte de 7 dias e de 15
// itens; cada um fica até a "Pendência resolvida" (o status do veículo não muda sozinho).
export function cartaoAlertasChecklist(servico){
 const card=el('section',undefined,'op-card');card.dataset.opAlertasChecklist='';
 card.append(listaChecklists(servico,{alertas:true},{titulo:'Alertas de checklist em aberto',vazio:'Nenhum item precisando de manutenção.',resolver:true,limite:null}));
 return card;
}
