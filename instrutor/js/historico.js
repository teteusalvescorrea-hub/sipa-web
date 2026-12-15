import {agoraBrasil,dataValida} from '../../shared/js/calendario.js';

export function periodoMensal(mes=agoraBrasil().slice(0,7)){
 if(!/^\d{4}-\d{2}$/.test(mes)||!dataValida(mes+'-01'))throw new Error('Selecione um mês válido.');
 const inicio=mes+'-01',ultimo=new Date(inicio+'T12:00:00Z');ultimo.setUTCMonth(ultimo.getUTCMonth()+1,0);
 return {inicio,fim:ultimo.toISOString().slice(0,10)};
}
export function moverMes(mes,delta){
 const {inicio}=periodoMensal(mes),d=new Date(inicio+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);
 const novo=d.toISOString().slice(0,7);periodoMensal(novo);return novo;
}
export function validarPeriodo(inicio,fim,hoje){
 if(!dataValida(inicio)||!dataValida(fim))throw new Error('Informe uma data inicial e uma data final válidas.');
 if(fim<inicio)throw new Error('A data final não pode ser anterior à data inicial.');
 if(hoje&&fim>hoje)throw new Error('A data final não pode ser depois de hoje.');
 return {inicio,fim};
}
// Mesmas aulas da agenda, em uma projeção de leitura; sem segunda base ou migração.
export function consultarHistorico(aulas,instrutorId,{inicio,fim,status='todas'}){
 validarPeriodo(inicio,fim);if(!['todas','5','6','2'].includes(String(status)))throw new Error('Filtro de status inválido.');
 const registros=aulas.filter(a=>a.instrutorId===instrutorId&&Number.isFinite(Date.parse(a.inicio)))
  .map(a=>({aula:a,dia:agoraBrasil(new Date(a.inicio)).slice(0,10)}))
  .filter(r=>r.dia>=inicio&&r.dia<=fim&&(status==='todas'||String(r.aula.status)===String(status)))
  .sort((a,b)=>Date.parse(b.aula.inicio)-Date.parse(a.aula.inicio)||String(a.aula.id).localeCompare(String(b.aula.id)));
 const grupos=[];for(const r of registros){if(grupos.at(-1)?.dia!==r.dia)grupos.push({dia:r.dia,aulas:[]});grupos.at(-1).aulas.push(r.aula);}
 return {inicio,fim,total:registros.length,grupos};
}
// 15/12/2026 (pedido do João: o clique leva direto ao lugar): a situação "pendentes" do Histórico completo são as aulas
// sem presença marcada (confirmadas que já começaram, a mesma regra do registro em Minha agenda). A contagem dela vai em
// semPresenca (as contagens das outras situações ficam como estavam). "registradas" (revisão de 15/12/2026) são as
// realizadas e as faltas juntas: a conta das barras de "Aulas por semana" e da "Presença dos alunos".
const SITUACOES=['todas','5','6','2','pendentes','registradas'];
const semPresenca=(a,instante)=>a.status===1&&Date.parse(a.inicio)<=new Date(instante).getTime();
const registrada=a=>a.status===5||a.status===6;
export function consultarAbaHistorico(aulas,instrutorId,aba,{periodo,instante=new Date(),status='todas'}={}){
 if(!['dia','5','6','completo'].includes(aba))throw new Error('Aba de histórico inválida.');
 const hoje=agoraBrasil(instante).slice(0,10);
 const pedido=aba==='completo'?(periodo||periodoMensal(hoje.slice(0,7))):aba==='dia'?{inicio:hoje,fim:hoje}:{inicio:'1900-01-01',fim:hoje};
 // O instrutor só vê o dia de hoje e o passado: o fim do período nunca passa de hoje (nada dos próximos dias).
 const fim=pedido.fim>hoje?hoje:pedido.fim,futuro=pedido.inicio>fim,limites=futuro?{inicio:pedido.inicio,fim:pedido.inicio}:{inicio:pedido.inicio,fim};
 const origem=futuro?[]:aba==='dia'?aulas.filter(a=>[1,5,6].includes(a.status)):aulas;
 const resultado=consultarHistorico(origem,instrutorId,{...limites,status:['5','6'].includes(aba)?aba:'todas'});
 if(aba==='completo'){
  if(!SITUACOES.includes(String(status)))throw new Error('Filtro de situação inválido.');
  const contagens={todas:resultado.total,5:0,6:0,2:0};let pendentes=0;
  for(const grupo of resultado.grupos)for(const aula of grupo.aulas){const chave=String(aula.status);if(['5','6','2'].includes(chave))contagens[chave]++;if(semPresenca(aula,instante))pendentes++;}
  const bate=a=>status==='todas'||(status==='pendentes'?semPresenca(a,instante):status==='registradas'?registrada(a):String(a.status)===String(status));
  const grupos=resultado.grupos.map(g=>({...g,aulas:g.aulas.filter(bate)})).filter(g=>g.aulas.length);
  return {...resultado,grupos,total:grupos.reduce((n,g)=>n+g.aulas.length,0),contagens,semPresenca:pendentes};
 }
 if(aba==='dia')resultado.grupos=resultado.grupos.map(g=>({...g,aulas:[...g.aulas].sort((a,b)=>Date.parse(a.inicio)-Date.parse(b.inicio)||String(a.id).localeCompare(String(b.id)))}));
 return resultado;
}

// 15/12/2026 (pedido do João: o clique leva direto ao lugar): de quando é a aula sem presença mais antiga do instrutor
// até hoje (o período do Histórico completo em "Sem presença"). Sem nenhuma, null (fica o mês atual).
export function periodoSemPresenca(aulas,instrutorId,instante=new Date()){
 const dias=(aulas||[]).filter(a=>a.instrutorId===instrutorId&&semPresenca(a,instante)).map(a=>agoraBrasil(new Date(a.inicio)).slice(0,10)).sort();
 return dias.length?{inicio:dias[0],fim:agoraBrasil(instante).slice(0,10)}:null;
}
// O pedido de uma ida ao Histórico (os números do Início e dos indicadores) no estado da tela: aba (filtro), mês,
// período e situação ({filtro:'completo'|'dia'|'5'|'6'|'provas', situacao, mes:'AAAA-MM', periodo:{inicio,fim}, provas:
// 'dia'|'mes'|'todos'}). O fim do período depois de hoje vira hoje; período ou mês inválido fica no mês atual. Sem
// período, "pendentes" vai da mais antiga sem presença até hoje (aulas e instrutorId do painel).
export function pedidoHistorico({filtro='completo',situacao='todas',mes=null,periodo=null,provas}={},{hoje,aulas=[],instrutorId,instante=new Date()}={}){
 hoje??=agoraBrasil(instante).slice(0,10);
 const aba=['dia','5','6','completo','provas'].includes(filtro)?filtro:'completo';
 const consulta={mes:null,periodo:null,aberto:false,inicio:'',fim:'',pagina:1,situacao:SITUACOES.includes(String(situacao))?String(situacao):'todas'};
 if(aba==='provas'&&['dia','mes','todos'].includes(provas))consulta.provas=provas;
 if(aba!=='completo')return {filtro:aba,consulta};
 const pedido=periodo?.inicio?periodo:consulta.situacao==='pendentes'&&!mes?periodoSemPresenca(aulas,instrutorId,instante):null;
 if(pedido){try{const fim=!pedido.fim||pedido.fim>hoje?hoje:pedido.fim,p=validarPeriodo(pedido.inicio,fim,hoje);Object.assign(consulta,{periodo:p,inicio:p.inicio,fim:p.fim});}catch{}}
 else if(mes&&/^\d{4}-\d{2}$/.test(mes)&&dataValida(mes+'-01')&&mes<=hoje.slice(0,7))consulta.mes=mes;
 return {filtro:aba,consulta};
}

// Paginação local de leitura. Na integração, o servidor deverá fornecer total,
// página e registros já autorizados/ordenados, sem paginar novamente a resposta.
export function paginarHistorico(resultado,pagina=1){
 const tamanhoPagina=10,registros=resultado.grupos.flatMap(g=>g.aulas.map(aula=>({dia:g.dia,aula}))),total=registros.length,totalPaginas=Math.ceil(total/tamanhoPagina);
 const atual=Math.min(Math.max(Number.isSafeInteger(pagina)?pagina:1,1),Math.max(1,totalPaginas)),offset=(atual-1)*tamanhoPagina,grupos=[];
 for(const r of registros.slice(offset,offset+tamanhoPagina)){if(grupos.at(-1)?.dia!==r.dia)grupos.push({dia:r.dia,aulas:[]});grupos.at(-1).aulas.push(r.aula);}
 return {total,totalPaginas,pagina:atual,tamanhoPagina,inicioRegistro:total?offset+1:0,fimRegistro:Math.min(offset+tamanhoPagina,total),grupos};
}
export function numerosPaginas(pagina,total,compacta=false){
 if(!Number.isSafeInteger(total)||total<1)return [];
 const atual=Math.min(Math.max(Number.isSafeInteger(pagina)?pagina:1,1),total),janela=compacta?3:5;
 const inicio=Math.max(1,Math.min(atual-Math.floor(janela/2),total-janela+1)),fim=Math.min(total,inicio+janela-1);
 const numeros=[...new Set([1,...Array.from({length:fim-inicio+1},(_,i)=>inicio+i),total])].sort((a,b)=>a-b),itens=[];
 for(const n of numeros){const anterior=itens.at(-1);if(typeof anterior==='number'&&n-anterior===2)itens.push(n-1);else if(typeof anterior==='number'&&n-anterior>2)itens.push('…');itens.push(n);}
 return itens;
}
