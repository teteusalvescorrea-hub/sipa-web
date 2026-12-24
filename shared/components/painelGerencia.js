// 18/11/2026 (tarefa 15): painel de BI do Início da Gerência, só da unidade da Gerência (prévia aprovada em
// previa-bi-gerencia.html). Os dados vêm prontos da API (GET painel/gerencia) numa chamada por filtro; aqui só se
// agrupa por semana ou mês e se desenha (SVG puro). Cores: realizadas #1769aa e faltas #c9701e (claro); #3f8fd2 e
// #cf7526 (escuro), no painel-gerencia.css.
const CSS=new URL('../css/painel-gerencia.css',import.meta.url).href;
const memoria={dias:30,categoria:'',livre:null,ordIns:{k:'realizadas',d:-1},tabelas:new Set()};
const CAT={1:'A',2:'B',3:'D'},NOME_CAT={1:'A (moto)',2:'B (carro)',3:'D (ônibus)'};
const nf=new Intl.NumberFormat('pt-BR'),nf1=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const N=v=>nf.format(Math.round(v||0)),P1=v=>nf1.format(v||0),MENOS='−';
const sinal=(v,dec)=>(v>0?'+':v<0?MENOS:'')+(dec?P1(Math.abs(v)):N(Math.abs(v)));
const pl=(n,s,p)=>N(n)+' '+(Math.round(n)===1?s:p);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SEM=['dom','seg','ter','qua','qui','sex','sáb'],SEM_LONGO=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const data=s=>{const [a,m,d]=String(s).slice(0,10).split('-').map(Number);return new Date(a,m-1,d);};
const dd=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0');
const hh=h=>String(h).padStart(2,'0')+'h';
const tip=(...p)=>esc(p.filter(x=>x!=null&&x!=='').join('||'));
const pct=(a,b)=>b?(a-b)/b*100:null;
const ICO={
 alerta:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8 15 14H1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6.2v3.6M8 11.6v.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 critico:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 relogio:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.6V8l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
 bloq:'<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.3 7V5a2.7 2.7 0 0 1 5.4 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
 cima:'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2 11 9H1z" fill="currentColor"/></svg>',
 baixo:'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10 1 3h10z" fill="currentColor"/></svg>'
};
const selo=(tipo,txt,ic)=>`<span class="bi-st bi-${tipo}">${ic||(tipo==='danger'?ICO.critico:ICO.relogio)}${esc(txt)}</span>`;
function delta(v,unid,bomSubir,vs,dec){
 if(v==null||!isFinite(v))return '<span class="bi-delta bi-neutro">sem comparação</span>';
 if(Math.abs(v)<(dec?0.05:0.5))return `<span class="bi-delta bi-neutro">estável<small>${esc(vs)}</small></span>`;
 const pior=bomSubir?v<0:v>0;
 return `<span class="bi-delta ${pior?'bi-pior':'bi-melhor'}">${v>0?ICO.cima:ICO.baixo}${esc(sinal(v,dec)+unid)}<small>${esc(vs)}</small></span>`;
}
function niceMax(v){if(v<=0)return 10;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p;}
function carregarCss(){if(!document.querySelector('link[data-bi-gerencia]')){const l=document.createElement('link');l.rel='stylesheet';l.href=CSS;l.dataset.biGerencia='';document.head.append(l);}}

// Indicadores derivados de um bloco de KPIs da API.
function kpis(k){
 const fechadas=k.realizadas+k.faltas;
 return {real:k.realizadas,tx:fechadas?k.faltas/fechadas*100:0,canc:k.canceladasNoPrazo+k.canceladasForaPrazo,fora:k.canceladasForaPrazo,ocup:k.grade?Math.min(100,k.ativas/k.grade*100):null,
  novos:k.novosAlunos,hab:k.habilitados,aprov:k.primeirasProvas?k.aprovadasPrimeira/k.primeirasProvas*100:null,tmed:k.diasAteHabilitar};
}

// host: o elemento do Início. opcoes: servico (painelGerencia), acoes (itens da faixa que o front já conta: [rot, n, sub,
// aoAbrir, alerta]), abrir(secao) e extras (os cartões que continuam embaixo, ex.: solicitações da Recepção).
// semRota: chamado quando a API ainda não tem a rota (servidor antigo), para o Início voltar ao formato anterior.
// 15/12/2026 (pedido do João: "quando você apertar tem que ir direto pro lugar que tem as informações"): idas (as do
// painelAdministrativo, idasAdministracao.js) fazem cada número, barra, célula e nome abrir a tela já filtrada no período,
// na categoria, na situação, no horário ou no registro do que foi clicado (data-bi-f: a chave da ida no mapa destinos,
// refeito a cada desenho). Sem a ida, o clique fica como antes (a seção pelo data-bi-go).
export async function montarPainelGerencia(host,{servico,acoes=[],abrir=()=>{},idas={},extras=[],semRota=null}){
 carregarCss();
 const raiz=document.createElement('div');raiz.className='bi-g';raiz.dataset.biGerencia='';
 raiz.innerHTML=`<div class="bi-filtros" role="group" aria-label="Filtros do painel">
  <div class="bi-seg" role="group" aria-label="Período">${[[0,'Hoje'],[7,'7 dias'],[30,'30 dias'],[90,'90 dias']].map(([v,t])=>`<button type="button" data-bi-per="${v}" aria-pressed="${memoria.dias===v}">${t}</button>`).join('')}</div>
  <label class="bi-fsel"><select data-bi-cat data-sem-busca aria-label="Categoria" title="Categoria"><option value="">Categoria</option><option value="1">A (moto)</option><option value="2">B (carro)</option><option value="3">D (ônibus)</option></select></label>
  <button type="button" class="bi-meta" data-bi-meta aria-haspopup="dialog" title="Escolher as datas do período e da comparação"></button></div>
  <div class="bi-erro" data-bi-erro role="alert" hidden></div>
  <section class="bi-acao" data-bi-acao aria-label="Precisa de você"></section>
  <div class="bi-dash">${[1,2,3,4,5,6,7,8].map(i=>`<section class="bi-card bi-b${i}" data-bi-b${i} aria-labelledby="bi-t${i}"></section>`).join('')}</div>`;
 const tipEl=document.createElement('div');tipEl.className='bi-tip';tipEl.setAttribute('role','tooltip');tipEl.hidden=true;raiz.append(tipEl);
 host.replaceChildren(raiz,...extras);
 const $=s=>raiz.querySelector(s),sel=$('[data-bi-cat]');sel.value=memoria.categoria;
 let D=null,versao=0;
 const destinos=new Map();let seqDestino=0;
 // O atributo data-bi-f da ida (vazio sem a função): o clique chama a ida no lugar do abrir(seção).
 const vai=fn=>{if(typeof fn!=='function')return '';const k=String(++seqDestino);destinos.set(k,fn);return ` data-bi-f="${k}"`;};
 const ir=(nome,...a)=>typeof idas[nome]==='function'?()=>idas[nome](...a):null;
 const irPara=g=>{const fn=destinos.get(g.dataset.biF);if(fn)fn();else abrir(g.dataset.biGo);};
 // O recorte do painel: hoje, o período (de, até), a categoria (o código da API: a ida converte) e a hora atual.
 const dia=v=>String(v||'').slice(0,10),hojeIso=()=>dia(D.agora),ate=()=>dia(D.ate)||hojeIso(),de=()=>dia(D.de)||hojeIso();
 const cat=()=>memoria.categoria||undefined,periodo=(extra={})=>({inicio:de(),fim:ate(),categoria:cat(),...extra});
 const somar=(iso,n)=>{const d=data(iso);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};

 // 15/12/2026 (pedido do usuário): escolher as datas do período e as da comparação. Começa com as que estão na tela.
 function escolherDatas(){
  if(!D)return;
  const hojeIso=dia(D.agora),dlg=document.createElement('dialog');dlg.className='bi-datas';dlg.setAttribute('aria-label','Escolher as datas');
  const campo=(rotulo,nome,valor)=>`<label><span>${rotulo}</span><input type="date" name="${nome}" value="${esc(dia(valor))}" max="${esc(hojeIso)}" required></label>`;
  dlg.innerHTML=`<form method="dialog"><h3>Escolher as datas</h3>
   <fieldset><legend>Período</legend>${campo('De','de',D.de)}${campo('Até','ate',D.ate)}</fieldset>
   <fieldset><legend>Comparar com</legend>${campo('De','deComparacao',D.deAnterior)}${campo('Até','ateComparacao',D.ateAnterior)}</fieldset>
   <p class="bi-datas-erro" role="alert" hidden></p>
   <div class="bi-datas-acoes"><button type="button" data-bi-datas-padrao>Voltar ao padrão</button><button type="button" data-bi-datas-cancelar>Cancelar</button><button type="submit" class="bi-datas-aplicar">Aplicar</button></div></form>`;
  raiz.append(dlg);const f=dlg.querySelector('form'),erro=dlg.querySelector('.bi-datas-erro');
  const fechar=()=>{dlg.close();dlg.remove();};
  dlg.addEventListener('cancel',()=>dlg.remove());
  dlg.querySelector('[data-bi-datas-cancelar]').onclick=fechar;
  dlg.querySelector('[data-bi-datas-padrao]').onclick=()=>{memoria.livre=null;raiz.querySelectorAll('[data-bi-per]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.biPer)===memoria.dias)));fechar();carregar();};
  f.onsubmit=ev=>{ev.preventDefault();const v=Object.fromEntries(new FormData(f));
   const ruim=[['de','ate'],['deComparacao','ateComparacao']].find(([a,b])=>!v[a]||!v[b]||v[a]>v[b]||v[b]>hojeIso);
   if(ruim){erro.textContent='Confira as datas: a inicial antes da final, e a final até hoje.';erro.hidden=false;return;}
   memoria.livre={de:v.de,ate:v.ate,deComparacao:v.deComparacao,ateComparacao:v.ateComparacao};
   raiz.querySelectorAll('[data-bi-per]').forEach(b=>b.setAttribute('aria-pressed','false'));fechar();carregar();};
  dlg.showModal();dlg.querySelector('input')?.focus();
 }

 async function carregar(){
  const v=++versao;raiz.classList.add('bi-carregando');esconder();
  try{
   const r=await servico.painelGerencia({dias:memoria.dias,categoria:memoria.categoria?Number(memoria.categoria):undefined,...(memoria.livre||{})});
   if(v!==versao)return;
   if(!r){if(semRota){semRota();return;}throw new Error('Os indicadores ainda não estão disponíveis no servidor.');}
   D=r;$('[data-bi-erro]').hidden=true;desenharTudo();
  }catch(e){if(v!==versao)return;const er=$('[data-bi-erro]');er.textContent=e?.message||'Não foi possível carregar os indicadores.';er.hidden=false;}
  finally{if(v===versao)raiz.classList.remove('bi-carregando');}
 }

 // ---------------------------------------------------------------- textos do período
 const hora=()=>String(D.agora).slice(11,16);
 const hojeD=()=>data(D.agora);
 const rng=(a,b)=>a===b?dd(data(a)):dd(data(a))+'–'+dd(data(b));
 const vsTxt=()=>D.dias===0?'vs '+SEM[data(D.deAnterior).getDay()]+' '+dd(data(D.deAnterior))+' no mesmo horário':'vs '+rng(D.deAnterior,D.ateAnterior);
 const rotPer=()=>D.dias===0?'hoje até '+hora():rng(D.de,D.ate);
 const aberta=id=>memoria.tabelas.has(id);
 const tabBtn=id=>`<button type="button" class="bi-lnk" data-bi-tabela="${id}" aria-expanded="${aberta(id)}" aria-controls="${id}">${aberta(id)?'ocultar tabela':'ver tabela'}</button>`;
 const tabWrap=(id,html)=>`<div class="bi-tbl-wrap" id="${id}"${aberta(id)?'':' hidden'}>${html}</div>`;

 function desenharTudo(){
  // 15/12/2026 (pedido do usuário: o texto ao lado dos filtros estava estranho): uma linha só, "Período: ... · comparado com ...";
  // a explicação dos blocos que mostram a situação atual fica na dica (title).
  const meta=$('[data-bi-meta]');meta.innerHTML='Período: '+(D.dias===0?`<b>hoje até ${esc(hora())}</b>`:`<b>${esc(rng(D.de,D.ate))}</b>`)+(vsTxt()?` · ${esc(String(vsTxt()).replace(/^vs\s*/,'comparado com '))}`:'');
  meta.title='Dias completos. "Precisa de você", "Hoje na agenda", Capacidade e Jornada mostram a situação atual.';
  destinos.clear();rAcao();rDia();rKpis();rPerdas();rCap();rJornada();rMotivos();rPicos();rIns();
 }

 // ---------------------------------------------------------------- faixa de ação
 function rAcao(){
  const a=D.acoes;
  const itens=[...acoes.map(([rot,v,sub,aoAbrir,alerta],i)=>({rot,v,sub,alerta,go:'f'+i,fn:aoAbrir})),
   {rot:'Sem aceite há mais de 24 h',v:a.semAceite24h,sub:'instrutor não respondeu',fn:ir('abrirAgendas',{status:'3',inicio:hojeIso(),fim:somar(hojeIso(),30),categoria:cat()})||(()=>abrir('agenda-global'))},
   {rot:'Aulas de hoje sem presença',v:a.hojeSemPresenca,sub:'presença não registrada',alerta:a.hojeSemPresenca>0,fn:ir('abrirAgendas',{status:'1',inicio:hojeIso(),fim:hojeIso(),horaFim:hora(),categoria:cat()})||(()=>abrir('agenda-global'))},
   // 15/12/2026 (revisão): a fila são os horários liberados com interessados: a Antecipação já nessa aba (sem a ida, a seção).
   {rot:'Fila de antecipação',v:a.horariosComInteressados,sub:a.interessados?pl(a.interessados,'aluno aguardando','alunos aguardando'):'ninguém aguardando',
    fn:ir('abrirAntecipacao',{aba:'liberados'})||(typeof idas.temSecao!=='function'||idas.temSecao('antecipacao')?()=>abrir('antecipacao'):null)},
   // 16/12/2026 (pedido do usuário): sem o item "Documentos de instrutor" (a validade da CNH e do credenciamento saiu do sistema).
   // 06/12/2026 (8.4 do Adriano): os alertas de checklist abertos nos veículos da unidade (ficam até serem resolvidos).
   ...(a.alertasChecklist==null?[]:[{rot:'Alertas de checklist',v:a.alertasChecklist,sub:a.alertasChecklist?pl(a.veiculosComAlerta,'veículo precisa de manutenção','veículos precisam de manutenção'):'nenhum em aberto',alerta:a.alertasChecklist>0,fn:()=>abrir('recursos','[data-op-alertas-checklist]')}])];
  const box=$('[data-bi-acao]');
  box.innerHTML=`<div class="bi-acao-tit"><strong>Precisa de você</strong><span>situação às ${esc(hora())}</span></div><div class="bi-acao-lista">${itens.map((i,k)=>`<button type="button" class="bi-ai${i.alerta?' bi-alerta':''}${i.v?'':' bi-zero'}" data-bi-acao-item="${k}" aria-label="${esc(i.rot+': '+N(i.v)+'. '+i.sub)}"><span class="bi-rot">${esc(i.rot)}</span><span class="bi-num">${i.alerta?ICO.alerta:''}${N(i.v)}</span><span class="bi-sub">${esc(i.sub)}</span><span class="bi-seta" aria-hidden="true">→</span></button>`).join('')}</div>`;
  box.querySelectorAll('[data-bi-acao-item]').forEach(b=>{const fn=itens[Number(b.dataset.biAcaoItem)].fn;if(fn){b.onclick=()=>fn();return;}b.disabled=true;b.setAttribute('aria-disabled','true');b.classList.add('bi-sem-ida');});
 }

 // ---------------------------------------------------------------- 1: hoje na agenda
 function rDia(){
  const h=D.hoje,hj=hojeD(),hj0=hojeIso();
  const p=[
   {nome:'Realizadas',st:'5',v:h.realizadas,cor:'var(--bi-real)',ink:'var(--bi-ink-real)'},
   {nome:'Faltas',st:'6',v:h.faltas,cor:'var(--bi-falta)',ink:'var(--bi-ink-falta)'},
   {nome:'Presença não registrada',st:'1',ate:true,v:h.semPresenca,cor:'var(--bi-falta)',hatch:true},
   {nome:'Confirmadas',st:'1',v:h.confirmadas,cor:'var(--bi-d-conf)',ink:'var(--bi-ink-conf)',det:'inclui as aulas em andamento'},
   {nome:'Aguardando aceite',st:'3',v:h.aguardando,cor:'var(--bi-d-aguard)',ink:'var(--bi-ink-aguard)'},
   {nome:'Canceladas',st:'2',v:h.canceladas,cor:'var(--bi-neutral)',ink:'var(--bi-ink-neu)'}];
  const total=p.reduce((s,x)=>s+x.v,0),partes=p.filter(x=>x.v>0),pc=v=>total?Math.round(v/total*100):0;
  const ocup=h.ocupacao==null?null:Math.round(h.ocupacao),ant=h.ocupacaoSemanaPassada==null?null:Math.round(h.ocupacaoSemanaPassada);
  const ang=Math.PI*.8,tk=r=>[(95-r*Math.cos(ang)).toFixed(1),(95-r*Math.sin(ang)).toFixed(1)],[x1,y1]=tk(70),[x2,y2]=tk(90);
  const passada=new Date(hj.getFullYear(),hj.getMonth(),hj.getDate()-7),vsSem=SEM[passada.getDay()]+' '+dd(passada);
  $('[data-bi-b1]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t1">Hoje na agenda</h2><p>${SEM_LONGO[hj.getDay()]}, ${dd(hj)} · situação das ${N(total)} aulas marcadas, às ${esc(hora())}</p></div>${tabBtn('bi-tb1')}</div>
  <div class="bi-dia"><div>
   <div class="bi-dia-tot"><b>${N(total)}</b> aulas · ${esc(pl(h.realizadas,'realizada','realizadas'))} até agora · ${N(h.confirmadas+h.aguardando)} ainda por fazer</div>
   <div class="bi-segbar" role="group" aria-label="Situação das aulas de hoje">${partes.length?partes.map(x=>`<button type="button" class="bi-sg${x.hatch?' bi-hatch':''}" style="flex:${x.v} 1 0;background:${x.cor};color:${x.ink||'var(--bi-text)'}" data-tip="${tip(pl(x.v,'aula','aulas')+' · '+pc(x.v)+'%',x.nome,x.det,'abre a consulta de agendas')}" data-bi-go="agenda-global"${vai(ir('abrirAgendas',{status:x.st,inicio:hj0,fim:hj0,categoria:cat(),...(x.ate?{horaFim:hora()}:{})}))} aria-label="${esc(x.nome+': '+pl(x.v,'aula','aulas')+', '+pc(x.v)+'%')}">${x.hatch?'':`<span class="bi-sg-l" aria-hidden="true">${pc(x.v)}%</span>`}</button>`).join(''):'<span class="bi-vazio-bar"></span>'}</div>
   <ul class="bi-legenda">${(partes.length?partes:p).map(x=>`<li><span class="bi-sw${x.hatch?' bi-hatch':''}" style="${x.hatch?'':'background:'+x.cor}"></span>${esc(x.nome)}</li>`).join('')}</ul>
   ${tabWrap('bi-tb1',`<table class="bi-tbl"><thead><tr><th>Situação</th><th>Aulas</th><th>%</th></tr></thead><tbody>${p.map(x=>`<tr><td>${esc(x.nome)}</td><td>${N(x.v)}</td><td>${pc(x.v)}%</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${N(total)}</b></td><td>${total?'100%':'—'}</td></tr></tbody></table>`)}
  </div>
  <div class="bi-ocup" tabindex="0"${idas.abrirOcupacaoPorHora?` role="link" data-bi-go="relatorios"${vai(ir('abrirOcupacaoPorHora',{inicio:hj0,fim:hj0,categoria:CAT[memoria.categoria]}))}`:''} data-tip="${tip(ocup==null?'Sem horários na grade hoje':ocup+'% da grade ocupada',N(total-h.canceladas)+' aulas ativas ÷ '+N(h.grade)+' horários da grade','meta: 80%',ant==null?'':vsSem+': '+ant+'%')}" aria-label="${esc('Ocupação hoje: '+(ocup==null?'sem horários':ocup+'%')+', meta 80%')}">
   <div class="bi-gauge" aria-hidden="true"><svg viewBox="0 0 190 104"><path d="M15 95 A80 80 0 0 1 175 95" fill="none" stroke="var(--bi-track)" stroke-width="8" stroke-linecap="round" pathLength="100"/>${ocup?`<path d="M15 95 A80 80 0 0 1 175 95" fill="none" stroke="var(--bi-accent)" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.min(100,ocup)} 100"/>`:''}<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bi-text)" stroke-width="2" stroke-linecap="round"/></svg><div class="bi-v">${ocup==null?'—':ocup+'%'}</div></div>
   <div class="bi-lbl">Ocupação hoje · meta 80%</div><div class="bi-def">aulas ativas ÷ horários da grade</div>
   ${delta(ocup!=null&&ant!=null?ocup-ant:null,' p.p.',true,'vs '+vsSem)}
  </div></div>`;
  requestAnimationFrame(ajustarRotulos);
 }
 function ajustarRotulos(){raiz.querySelectorAll('.bi-segbar .bi-sg').forEach(s=>{const l=s.querySelector('.bi-sg-l');if(!l)return;l.hidden=false;if(l.offsetWidth+14>s.clientWidth)l.hidden=true;});}

 // ---------------------------------------------------------------- 2: indicadores
 function spark(vals,meta){
  const w=150,h=32,p=3,v=vals.slice();for(let i=0;i<v.length;i++)if(v[i]==null)v[i]=i?v[i-1]:v.find(x=>x!=null)??0;
  let mn=Math.min(...v),mx=Math.max(...v);if(meta!=null){mn=Math.min(mn,meta);mx=Math.max(mx,meta);}
  if(mx-mn<1e-9){mx+=1;mn-=1;}const pad=(mx-mn)*.12;mn-=pad;mx+=pad;
  const X=i=>p+i*(w-2*p)/Math.max(1,v.length-1),Y=x=>p+(h-2*p)*(1-(x-mn)/(mx-mn)),L=v.length-1;
  const d=v.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x).toFixed(1)).join('');
  return `<svg class="bi-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true">${meta!=null?`<line x1="${p}" x2="${w-p}" y1="${Y(meta).toFixed(1)}" y2="${Y(meta).toFixed(1)}" stroke="var(--bi-muted)" stroke-width="1" stroke-dasharray="2 3"/>`:''}<path d="${d}" fill="none" stroke="var(--bi-neutral)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(L).toFixed(1)}" cy="${Y(v[L]).toFixed(1)}" r="3" fill="var(--bi-accent)"/></svg>`;
 }
 function rKpis(){
  const k=kpis(D.atual),p=kpis(D.anterior),vs=vsTxt(),W=D.semanas.map(s=>({...s,...kpis(s.kpis)})),sp=key=>W.map(x=>x[key]);
  const faixa=key=>{const v=sp(key).filter(x=>x!=null);return v.length?'últimas 12 semanas: '+N(Math.min(...v))+' a '+N(Math.max(...v)):'';};
  const pz=k.canc-k.fora;
  const kpi=o=>`<div class="bi-kpi" role="link" tabindex="0" data-bi-go="${o.go||'relatorios'}"${vai(o.ida)} aria-label="${esc(o.aria)}" data-tip="${tip(...o.tip)}"><div class="bi-k-rot">${esc(o.rot)}</div><div class="bi-k-v">${o.v}</div>${o.d}${o.nt||''}${o.sp}</div>`;
  const c1=[
   {rot:'Aulas realizadas',ida:ir('abrirRelatorio',periodo({tipo:'aulas',status:'5'})),v:N(k.real),d:delta(pct(k.real,p.real),'%',true,vs,true),sp:spark(sp('real')),aria:'Aulas realizadas: '+N(k.real),tip:[N(k.real)+' aulas realizadas',rotPer(),faixa('real')]},
   {rot:'Taxa de faltas',ida:ir('abrirRelatorio',periodo({tipo:'frequencia'})),v:P1(k.tx)+'<small>%</small>',d:delta(k.tx-p.tx,' p.p.',false,vs,true),sp:spark(sp('tx')),aria:'Taxa de faltas: '+P1(k.tx)+'%',tip:[P1(k.tx)+'% de faltas','faltas ÷ (realizadas + faltas)',rotPer()]},
   {rot:'Cancelamentos',ida:ir('abrirRelatorio',periodo({tipo:'cancelamentos'})),v:N(k.canc),d:delta(pct(k.canc,p.canc),'%',false,vs,true),nt:`<div class="bi-k-nt">${N(pz)} no prazo · <b>${N(k.fora)} fora do prazo</b></div>`,sp:spark(sp('canc')),aria:'Cancelamentos: '+N(k.canc)+', '+N(k.fora)+' fora do prazo',tip:[pl(k.canc,'cancelamento','cancelamentos'),N(pz)+' dentro do prazo',N(k.fora)+' fora do prazo (48 h úteis)']},
   {rot:'Ocupação da grade',ida:ir('abrirOcupacaoPorHora',{inicio:de(),fim:ate(),categoria:CAT[memoria.categoria]}),v:k.ocup==null?'—':Math.round(k.ocup)+'<small>%</small>',d:delta(k.ocup!=null&&p.ocup!=null?k.ocup-p.ocup:null,' p.p.',true,vs,true),nt:'<div class="bi-k-nt">meta 80% · aulas ativas ÷ horários</div>',sp:spark(sp('ocup'),80),aria:'Ocupação da grade: '+(k.ocup==null?'sem horários':Math.round(k.ocup)+'%')+', meta 80%',tip:[k.ocup==null?'Sem horários na grade':Math.round(k.ocup)+'% da grade ocupada','aulas ativas ÷ horários da grade','meta: 80% · linha tracejada']}];
  const c2=[
   {rot:'Novos alunos',go:'alunos',ida:ir('abrirAlunos',{cadastradoDe:de(),cadastradoAte:ate(),categoria:CAT[memoria.categoria],rotulo:'Novos alunos'}),v:N(k.novos),d:delta(pct(k.novos,p.novos),'%',true,vs,true),sp:spark(sp('novos')),aria:'Novos alunos: '+N(k.novos),tip:[pl(k.novos,'novo aluno','novos alunos'),'matrículas na unidade',faixa('novos')]},
   {rot:'Habilitados',go:'alunos',ida:ir('abrirAlunos',{etapa:'Habilitado',categoria:CAT[memoria.categoria],rotulo:'Habilitados'}),v:N(k.hab),d:delta(k.hab-p.hab,'',true,vs),sp:spark(sp('hab')),aria:'Habilitados: '+N(k.hab),tip:[pl(k.hab,'aluno habilitado','alunos habilitados'),'aprovados na prova prática',faixa('hab')]},
   {rot:'Aprovação na prova prática',go:'provas',ida:ir('abrirProvas',{visao:'historico',periodo:String([30,90,180,365].find(x=>x>=Math.max(1,D.dias))||365)}),v:k.aprov==null?'—':P1(k.aprov)+'<small>%</small>',d:delta(k.aprov!=null&&p.aprov!=null?k.aprov-p.aprov:null,' p.p.',true,vs,true),nt:'<div class="bi-k-nt">na 1ª tentativa</div>',sp:spark(sp('aprov')),aria:'Aprovação na prova prática, 1ª tentativa: '+(k.aprov==null?'sem provas':P1(k.aprov)+'%'),tip:[k.aprov==null?'Sem provas no período':P1(k.aprov)+'% aprovados','aprovados na 1ª tentativa ÷ alunos que fizeram a 1ª prova']},
   {rot:'Tempo até habilitar',go:'alunos',ida:ir('abrirAlunos',{etapa:'Habilitado',categoria:CAT[memoria.categoria],rotulo:'Habilitados'}),v:k.tmed==null?'—':N(k.tmed)+'<small> dias</small>',d:delta(k.tmed!=null&&p.tmed!=null?k.tmed-p.tmed:null,' dias',false,vs),nt:'<div class="bi-k-nt">média, do contrato à aprovação</div>',sp:spark(sp('tmed')),aria:'Tempo médio até habilitar: '+(k.tmed==null?'sem habilitados':N(k.tmed)+' dias'),tip:[k.tmed==null?'Sem habilitados no período':N(k.tmed)+' dias em média','do contrato até a aprovação na prova prática']}];
  const nd=(v,f)=>v==null?'—':f(v);
  $('[data-bi-b2]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t2">Indicadores do período</h2><p>${esc(rotPer())} ${esc(vs)}. Minigráficos: últimas 12 semanas completas.</p></div>${tabBtn('bi-tb2')}</div>
  <div class="bi-kgrp">Aulas</div><div class="bi-kpis">${c1.map(kpi).join('')}</div>
  <div class="bi-kgrp bi-seg2">Alunos</div><div class="bi-kpis">${c2.map(kpi).join('')}</div>
  ${tabWrap('bi-tb2',`<table class="bi-tbl"><thead><tr><th>Semana</th><th>Realizadas</th><th>Faltas (%)</th><th>Cancel.</th><th>Ocupação (%)</th><th>Novos</th><th>Habilitados</th><th>Aprov. 1ª (%)</th><th>Tempo (dias)</th></tr></thead><tbody>${W.map(x=>`<tr><td>${dd(data(x.de))}–${dd(data(x.ate))}</td><td>${N(x.real)}</td><td>${P1(x.tx)}</td><td>${N(x.canc)}</td><td>${nd(x.ocup,N)}</td><td>${N(x.novos)}</td><td>${N(x.hab)}</td><td>${nd(x.aprov,P1)}</td><td>${nd(x.tmed,N)}</td></tr>`).join('')}</tbody></table>`)}`;
 }

 // ---------------------------------------------------------------- 3: aulas perdidas
 const SER=[{k:'faltas',nome:'Falta',cor:'var(--bi-falta)'},{k:'canceladasForaPrazo',nome:'Cancelada fora do prazo',cor:'var(--bi-danger)'},{k:'canceladasNoPrazo',nome:'Cancelada no prazo',cor:'var(--bi-neutral)'}];
 function colunas(largura){
  const somar=(l,extra)=>({...extra,marcadas:0,realizadas:0,faltas:0,canceladasForaPrazo:0,canceladasNoPrazo:0,...l.reduce((a,x)=>{for(const c of ['marcadas','realizadas','faltas','canceladasForaPrazo','canceladasNoPrazo'])a[c]=(a[c]||0)+x[c];return a;},{})});
  if(D.dias===0){const agora=Number(hora().slice(0,2));return {un:'por horário',cab:'Horário',cols:D.perdas.map(x=>somar([x],{rot:hh(x.hora),lab:'hoje '+hh(x.hora),parc:x.hora>=agora,de:hojeIso(),ate:hojeIso(),hora:x.hora}))};}
  if(D.dias===7)return {un:'por dia',cab:'Dia',cols:D.perdas.filter(x=>data(x.data).getDay()!==0).map(x=>{const d=data(x.data);return somar([x],{rot:SEM[d.getDay()]+' '+String(d.getDate()).padStart(2,'0'),lab:SEM[d.getDay()]+' '+dd(d),parc:false,de:dia(x.data),ate:dia(x.data)});})};
  const porMes=D.dias===90&&largura<480,grupos=[];
  for(const x of D.perdas){const d=data(x.data),chave=porMes?d.getFullYear()*12+d.getMonth():Math.floor(Math.round((d-new Date(2020,0,6))/864e5)/7);let g=grupos[grupos.length-1];if(!g||g.chave!==chave){g={chave,itens:[]};grupos.push(g);}g.itens.push(x);}
  return {un:porMes?'por mês':'por semana',cab:porMes?'Mês':'Semana',cols:grupos.map(g=>{const i=data(g.itens[0].data),f=data(g.itens[g.itens.length-1].data);
   const parc=porMes?(i.getDate()!==1||f.getDate()!==new Date(f.getFullYear(),f.getMonth()+1,0).getDate()):g.itens.length<7;
   return somar(g.itens,{rot:porMes?MES[i.getMonth()]:dd(i),lab:dd(i)+'–'+dd(f),parc,de:dia(g.itens[0].data),ate:dia(g.itens[g.itens.length-1].data)});})};
 }
 function rPerdas(){
  $('[data-bi-b3]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t3">Aulas perdidas <span data-bi-t3u></span></h2><p>Faltas e cancelamentos, por tipo. Percentual = perdidas ÷ aulas marcadas.</p></div>${tabBtn('bi-tb3')}</div>
  <ul class="bi-legenda">${SER.map(s=>`<li><span class="bi-sw" style="background:${s.cor}"></span>${s.nome}</li>`).join('')}<li><span class="bi-sw" style="background:var(--bi-neutral);opacity:.45"></span>${D.dias===0?'Horário ainda por acontecer':'Semana ou mês incompleto'}</li></ul>
  <div class="bi-cc" data-bi-cc3></div><div data-bi-tb3h></div>`;
  desenharColunas();
 }
 function desenharColunas(){
  const el=$('[data-bi-cc3]');if(!el||!D)return;
  const W=Math.max(260,el.clientWidth||600),{un,cab,cols}=colunas(W);$('[data-bi-t3u]').textContent=un;
  const H=W>=560?250:200,pl_=38,pr=6,pt=24,pb=38,ph=H-pt-pb,per=w=>w.faltas+w.canceladasForaPrazo+w.canceladasNoPrazo,taxa=w=>w.marcadas?per(w)/w.marcadas*100:0;
  if(!cols.length){el.innerHTML='<p class="bi-vazio">Sem aulas no período.</p>';$('[data-bi-tb3h]').innerHTML='';return;}
  const mx=niceMax(Math.max(1,...cols.map(per))),band=(W-pl_-pr)/cols.length,bw=Math.min(26,band*.55),y=v=>pt+ph-v/mx*ph;
  let ia=-1;cols.forEach((c,i)=>{if(!c.parc&&per(c)>0)ia=i;});
  let s=`<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Aulas perdidas ${esc(un)}">`;
  [0,.5,1].forEach(t=>{const v=mx*t,yy=Math.round(y(v))+.5;s+=`<line class="${t?'bi-gl':'bi-bl'}" x1="${pl_}" x2="${W-pr}" y1="${yy}" y2="${yy}"/><text class="bi-ax" x="${pl_-6}" y="${yy+4}" text-anchor="end">${N(v)}</text>`;});
  const passo=Math.ceil(cols.length/Math.max(1,Math.floor((W-pl_)/46)));
  cols.forEach((w,i)=>{
   const cx=pl_+band*i+band/2,x=cx-bw/2;let base=pt+ph;const segs=SER.map(sr=>({sr,v:w[sr.k]})).filter(o=>o.v>0);
   s+=`<g${w.parc?' class="bi-parc"':''}>`;
   segs.forEach((o,j)=>{const h=o.v/mx*ph,topo=j===segs.length-1,gap=j>0?2:0,y1=base-h,hg=Math.max(0,h-gap);if(hg<=0){base-=h;return;}
    if(topo){const r=Math.min(4,hg,bw/2);s+=`<path d="M${x} ${base-gap}V${y1+r}Q${x} ${y1} ${x+r} ${y1}H${x+bw-r}Q${x+bw} ${y1} ${x+bw} ${y1+r}V${base-gap}z" fill="${o.sr.cor}"/>`;}
    else s+=`<rect x="${x}" y="${y1}" width="${bw}" height="${hg}" fill="${o.sr.cor}"/>`;base-=h;});
   s+='</g>';
   const labP=w.lab+(w.parc?(D.dias===0?' (ainda por acontecer)':' (incompleto)'):'');
   if(i%passo===0)s+=`<text class="bi-ax" x="${cx}" y="${H-pb+16}" text-anchor="middle">${esc(w.rot)}</text>`;
   if(w.parc&&D.dias!==0&&i%passo===0)s+=`<text class="bi-ax" x="${cx}" y="${H-pb+29}" text-anchor="middle">parcial</text>`;
   if(i===ia){const ax=Math.max(pl_+50,Math.min(cx,W-pr-50));s+=`<text class="bi-ann" x="${ax}" y="${y(per(w))-8}" text-anchor="middle">${P1(taxa(w))}% das marcadas</text>`;}
   s+=`<rect class="bi-hit" role="link" x="${pl_+band*i}" y="${pt}" width="${band}" height="${ph}" tabindex="0" data-bi-go="agenda-global"${vai(ir('abrirRelatorio',{tipo:'cancelamentos',inicio:w.de,fim:w.ate,categoria:cat(),...(w.hora!=null?{horaInicio:String(w.hora).padStart(2,'0')+':00',horaFim:String(w.hora).padStart(2,'0')+':59'}:{})}))} data-tip="${tip(pl(per(w),'aula perdida','aulas perdidas')+' · '+P1(taxa(w))+'%',labP,'de '+pl(w.marcadas,'aula marcada','aulas marcadas'),pl(w.faltas,'falta','faltas'),N(w.canceladasForaPrazo)+' canceladas fora do prazo',N(w.canceladasNoPrazo)+' canceladas no prazo')}" aria-label="${esc(labP+': '+pl(per(w),'aula perdida','aulas perdidas')+' de '+N(w.marcadas))}"/>`;
  });
  el.innerHTML=s+'</svg>';
  $('[data-bi-tb3h]').innerHTML=tabWrap('bi-tb3',`<table class="bi-tbl"><thead><tr><th>${cab}</th><th>Marcadas</th><th>Realizadas</th><th>Faltas</th><th>Fora do prazo</th><th>No prazo</th><th>Perdidas (%)</th></tr></thead><tbody>${cols.map(w=>`<tr><td>${esc(w.lab)}${w.parc?' (parcial)':''}</td><td>${N(w.marcadas)}</td><td>${N(w.realizadas)}</td><td>${N(w.faltas)}</td><td>${N(w.canceladasForaPrazo)}</td><td>${N(w.canceladasNoPrazo)}</td><td>${P1(taxa(w))}</td></tr>`).join('')}</tbody></table>`);
 }

 // ---------------------------------------------------------------- 4: capacidade × demanda
 function rCap(){
  const l=D.capacidade.map(r=>{const ocup=r.horarios?Math.round(Math.min(r.agendadas,r.horarios)/r.horarios*100):0,livre=(r.horarios-r.agendadas)/14,fila=livre>0?r.naoAgendadas/livre:(r.naoAgendadas?Infinity:0);return {...r,nome:NOME_CAT[r.categoria]||CAT[r.categoria],ocup,livre,fila};});
  const gg=r=>r.ocup>=85,filaTxt=r=>r.fila===Infinity?'sem horário livre':r.fila>60?'mais de 60 dias':r.naoAgendadas?pl(Math.max(1,Math.round(r.fila)),'dia','dias'):'sem fila';
  const filaCel=r=>`<span class="${r.fila>21?'bi-fila-alta':''}">${esc(filaTxt(r))}</span>`;
  const meter=r=>`<div class="bi-meter"><div class="bi-trk"><div class="bi-fil${gg(r)?' bi-gg':''}" style="width:${Math.min(100,r.ocup)}%"></div><i class="bi-mt" style="left:80%"></i></div><span class="bi-pc">${r.ocup}%</span></div>`;
  const tipR=r=>tip(r.ocup+'% ocupado nos próx. 14 dias',r.nome+' · '+pl(r.veiculos,'veículo ativo','veículos ativos'),N(r.agendadas)+' de '+N(r.horarios)+' horários agendados',pl(r.naoAgendadas,'aula comprada e não agendada','aulas compradas e não agendadas'),'fila: '+filaTxt(r)+' ('+P1(Math.max(0,r.livre))+' horários livres por dia)');
  const par=(r,t)=>`<button type="button" class="bi-lnk" data-bi-go="alunos"${vai(ir('abrirAlunos',{agendamento:'Parado',aulas:'Com saldo para agendar',categoria:CAT[r.categoria],rotulo:'Parados'}))}>${esc(t)}</button>`;
  $('[data-bi-b4]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t4">Capacidade × demanda</h2><p>Próximos 14 dias, por categoria. Fila = aulas compradas não agendadas ÷ horários livres por dia.</p></div></div>
  ${l.length?`<div class="bi-so-largo"><table class="bi-cap-t"><thead><tr><th>Categoria</th><th class="bi-n">Veículos</th><th>Ocupação</th><th class="bi-n">Não agendadas</th><th class="bi-n">Fila</th><th class="bi-n">Parados</th></tr></thead><tbody>
  ${l.map(r=>`<tr tabindex="0" data-tip="${tipR(r)}"><td><b>${esc(r.nome)}</b>${gg(r)?' '+selo('warn','gargalo',ICO.alerta):''}</td><td class="bi-n">${N(r.veiculos)}</td><td style="min-width:120px">${meter(r)}</td><td class="bi-n">${N(r.naoAgendadas)}</td><td class="bi-n">${filaCel(r)}</td><td class="bi-n">${par(r,N(r.parados))}</td></tr>`).join('')}</tbody></table></div>
  <ul class="bi-cap-l bi-so-estreito">${l.map(r=>`<li tabindex="0" data-tip="${tipR(r)}"><div class="bi-l1"><span><b>${esc(r.nome)}</b> · ${esc(pl(r.veiculos,'veículo','veículos'))}</span>${gg(r)?selo('warn','gargalo',ICO.alerta):''}</div>${meter(r)}<div class="bi-l2"><span><b>${N(r.naoAgendadas)}</b> não agendadas</span><span>fila <b>${filaCel(r)}</b></span><span>${par(r,pl(r.parados,'parado','parados'))}</span></div></li>`).join('')}</ul>
  <p class="bi-nota">Traço no medidor: meta de 80%. Acima de 85% com fila longa, falta veículo ou instrutor.</p>`:'<p class="bi-vazio">Sem veículos nem aulas compradas nesta seleção.</p>'}`;
 }

 // ---------------------------------------------------------------- 5: jornada
 function rJornada(){
  const j=D.jornada,et=[{nome:'Cadastro',filtro:{status:'Incompleto'},v:j.cadastro,det:'cadastro a validar ou matrícula pendente'},{nome:'Exames',filtro:{etapa:'Exames médicos'},v:j.exames,det:'médico e psicológico'},{nome:'Teórica',filtro:{etapa:'Prova teórica'},v:j.teorica,det:'prova teórica'},{nome:'Aulas práticas',filtro:{etapa:'Aulas práticas'},v:j.praticas,par:Math.min(j.parados,j.praticas)},{nome:'Prova prática',filtro:{etapa:'Prova prática'},v:j.provaPratica,det:'solicitada ou agendada'}];
  const total=et.reduce((a,b)=>a+b.v,0),mx=Math.max(1,...et.map(e=>e.v)),pc=v=>total?Math.round(v/total*100):0;
  $('[data-bi-b5]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t5">Jornada dos alunos</h2><p>${esc(pl(total,'aluno em formação','alunos em formação'))}, por etapa atual. Habilitados saem da jornada e contam nos indicadores.</p></div>${tabBtn('bi-tb5')}</div>
  <ul class="bi-legenda"><li><span class="bi-sw" style="background:var(--bi-accent)"></span>Na etapa</li><li><span class="bi-sw" style="background:var(--bi-falta)"></span>Parados: aulas disponíveis e nenhuma agendada</li></ul>
  <div class="bi-hb">${et.map(e=>{const w=e.v/mx*100,inner=e.par!==undefined&&e.v?`<i style="width:${(e.v-e.par)/e.v*w}%;background:var(--bi-accent)"></i><i style="width:${e.par/e.v*w}%;background:var(--bi-falta)"></i>`:`<i style="width:${w}%;background:var(--bi-accent)"></i>`;
   const t=e.par!==undefined?tip(pl(e.v,'aluno','alunos')+' · '+pc(e.v)+'%',e.nome,pl(e.par,'parado','parados')):tip(pl(e.v,'aluno','alunos')+' · '+pc(e.v)+'%',e.nome,e.det);
   return `<span class="bi-nm">${esc(e.nome)}${e.par!==undefined?`<small>${esc(pl(e.par,'parado','parados'))}</small>`:''}</span><button type="button" class="bi-trkb" data-bi-go="alunos"${vai(ir('abrirAlunos',{...e.filtro,categoria:CAT[memoria.categoria],rotulo:e.nome}))} data-tip="${t}" aria-label="${esc(e.nome+': '+pl(e.v,'aluno','alunos')+', '+pc(e.v)+'%')}"><span class="bi-bar">${inner}</span></button><span class="bi-vl"><b>${N(e.v)}</b> · ${pc(e.v)}%</span>`;}).join('')}</div>
  ${tabWrap('bi-tb5',`<table class="bi-tbl"><thead><tr><th>Etapa</th><th>Alunos</th><th>%</th></tr></thead><tbody>${et.map(e=>`<tr><td>${esc(e.nome)}</td><td>${N(e.v)}</td><td>${pc(e.v)}%</td></tr>`).join('')}</tbody></table>`)}
  <div class="bi-sep"></div>
  <div class="bi-sub-t">Parados com mais aulas disponíveis <span>${esc(pl(j.parados,'parado','parados'))} no total</span></div>
  ${j.maisParados.length?`<table class="bi-par-l"><thead><tr><th>Aluno</th><th>Cat.</th><th class="bi-n">Disponíveis</th><th class="bi-n">Sem aula há</th></tr></thead><tbody>${j.maisParados.map((p,i)=>`<tr class="${i>2?'bi-mob-off':''}"><td><button type="button" class="bi-cel" data-bi-go="alunos"${vai(p.alunoId!=null?ir('abrirFicha',p.alunoId,'creditos'):ir('abrirAlunos',{busca:p.nome,rotulo:p.nome}))}>${esc(p.nome)}</button></td><td>${esc(CAT[p.categoria]||'')}</td><td class="bi-n">${N(p.disponiveis)}</td><td class="bi-n">${p.diasSemAula==null?'sem aula':esc(pl(p.diasSemAula,'dia','dias'))}</td></tr>`).join('')}</tbody></table>`:'<p class="bi-nota">Nenhum aluno parado nesta seleção.</p>'}`;
 }

 // ---------------------------------------------------------------- 6: motivos
 function rMotivos(){
  const l0=D.motivos.filter(m=>m.total>0),outros=l0.filter(m=>m.motivo==null||m.motivo===7||m.motivo===12),l=[...l0.filter(m=>!outros.includes(m)),...outros];
  const total=l.reduce((s,x)=>s+x.total,0),mx=Math.max(1,...l.map(x=>x.total)),pc=v=>total?Math.round(v/total*100):0;
  const da=l.filter(x=>x.autoescola),nEsc=da.reduce((s,x)=>s+x.total,0),foEsc=da.reduce((s,x)=>s+x.foraPrazo,0),pEsc=pc(nEsc);
  const cor=m=>m.autoescola?'var(--bi-accent)':outros.includes(m)?'var(--bi-neutral-2)':'var(--bi-neutral)';
  const quem=m=>m.autoescola?'motivo da autoescola':m.motivo===13?'antecipação pedida pelo aluno':outros.includes(m)?'outros motivos':'motivo do aluno';
  $('[data-bi-b6]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t6">Motivos de cancelamento</h2><p>${esc(pl(total,'cancelamento','cancelamentos'))} ${D.dias===0?'de aulas de hoje':'no período'}, por motivo informado.</p></div>${tabBtn('bi-tb6')}</div>
  ${total?`<div class="bi-dest" tabindex="0"${idas.abrirRelatorio?` role="link" data-bi-go="relatorios"${vai(ir('abrirRelatorio',periodo({tipo:'motivos'})))}`:''} data-tip="${tip(pEsc+'% dependem da autoescola',N(nEsc)+' de '+pl(total,'cancelamento','cancelamentos'),da.map(x=>x.descricao+': '+N(x.total)).join(' · '),N(foEsc)+' deles fora do prazo')}"><span class="bi-dr">Depende da autoescola</span><span class="bi-dv">${pEsc}%</span><span class="bi-dd">${N(nEsc)} de ${N(total)} · ausência do instrutor, manutenção do veículo e agendamento de prova</span></div>
  <ul class="bi-legenda"><li><span class="bi-sw" style="background:var(--bi-accent)"></span>Motivo da autoescola</li><li><span class="bi-sw" style="background:var(--bi-neutral)"></span>Motivo do aluno ou antecipação</li><li><span class="bi-sw" style="background:var(--bi-neutral-2)"></span>Outros</li></ul>
  <div class="bi-hb">${l.map(x=>`<span class="bi-nm">${esc(x.descricao)}</span><button type="button" class="bi-trkb" data-bi-go="relatorios"${vai(ir('abrirRelatorio',periodo({tipo:'motivos'})))} data-tip="${tip(N(x.total)+' · '+pc(x.total)+'%',x.descricao,quem(x),N(x.foraPrazo)+' fora do prazo')}" aria-label="${esc(x.descricao+': '+N(x.total)+', '+pc(x.total)+'%')}"><span class="bi-bar"><i style="width:${x.total/mx*100}%;background:${cor(x)}"></i></span></button><span class="bi-vl"><b>${N(x.total)}</b> · ${pc(x.total)}%</span>`).join('')}</div>
  <div class="bi-sep"></div><div class="bi-sub-t">Quem registrou o cancelamento</div>
  <ul class="bi-quem">${D.origens.map(o=>`<li>${esc(o.descricao)} <b>${N(o.total)}</b></li>`).join('')}</ul>`:'<p class="bi-vazio">Nenhum cancelamento nesta seleção.</p>'}
  ${tabWrap('bi-tb6',`<table class="bi-tbl"><thead><tr><th>Motivo</th><th>Origem</th><th>Qtd.</th><th>%</th><th>Fora do prazo</th></tr></thead><tbody>${l.map(x=>`<tr><td>${esc(x.descricao)}</td><td>${esc(quem(x))}</td><td>${N(x.total)}</td><td>${pc(x.total)}%</td><td>${N(x.foraPrazo)}</td></tr>`).join('')}</tbody></table>`)}`;
 }

 // ---------------------------------------------------------------- 7: horários de pico
 function grade7(){
  const dias=[1,2,3,4,5,6,0].filter(w=>w!==0||D.picos.some(p=>p.diaSemana===0)),horas=[...new Set(D.picos.map(p=>p.hora))].sort((a,b)=>a-b);
  const v=(w,h)=>D.picos.find(p=>p.diaSemana===w&&p.hora===h)?.aulas||0;
  return {dias,horas,rows:dias.map(w=>({w,cells:horas.map(h=>({h,v:v(w,h)}))}))};
 }
 function rPicos(){
  const g=grade7();
  $('[data-bi-b7]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t7">Horários de pico</h2><p>Aulas não canceladas por dia da semana e horário de início${D.dias===0?' · últimos 7 dias':''}.</p></div>${tabBtn('bi-tb7')}</div>
  <div data-bi-hm7></div>${g.horas.length?`<div class="bi-escala" aria-hidden="true"><span data-bi-emin></span><span class="bi-eb">${[1,2,3,4,5,6].map(i=>`<i style="background:var(--bi-h${i})"></i>`).join('')}</span><span data-bi-emax></span><span>aulas no período</span></div><p class="bi-pico" data-bi-pico></p>`:''}
  ${tabWrap('bi-tb7',`<table class="bi-tbl"><thead><tr><th>Dia</th>${g.horas.map(h=>`<th>${hh(h)}</th>`).join('')}</tr></thead><tbody>${g.rows.map(r=>`<tr><td>${SEM[r.w]}</td>${r.cells.map(x=>`<td>${N(x.v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`)}`;
  desenharPicos();
 }
 function desenharPicos(){
  const el=$('[data-bi-hm7]');if(!el||!D)return;const g=grade7();
  if(!g.horas.length){el.innerHTML='<p class="bi-vazio">Sem aulas no período.</p>';return;}
  const all=g.rows.flatMap(r=>r.cells.map(x=>({...x,w:r.w}))),vs=all.map(x=>x.v),mn=Math.min(...vs),mx=Math.max(...vs),ord=[...all].sort((a,b)=>b.v-a.v);
  const top=new Set(ord.slice(0,3).filter(x=>x.v>0).map(x=>x.w+'-'+x.h)),bin=v=>mx===mn?3:v<=mn?1:Math.max(2,Math.min(6,Math.floor((v-mn)/(mx-mn)*6)+1));/* 15/12/2026: acima do mínimo, nunca a cor do mínimo (poucas aulas sumiam no 0) */
  const cel=(x,w)=>{const b=bin(x.v),k=w+'-'+x.h;return `<div class="bi-c" role="link" style="background:var(--bi-h${b});color:var(--bi-hi${b})" tabindex="0" data-bi-go="agenda-global"${vai(ir('abrirAgendas',periodo({horaInicio:String(x.h).padStart(2,'0')+':00',horaFim:String(x.h).padStart(2,'0')+':59'})))} data-tip="${tip(SEM[w]+' '+hh(x.h)+' · '+pl(x.v,'aula','aulas'),top.has(k)?'entre os 3 mais cheios':'')}" aria-label="${esc(SEM[w]+' '+hh(x.h)+': '+pl(x.v,'aula','aulas'))}">${top.has(k)?N(x.v):''}</div>`;};
  let h='';
  if(el.clientWidth>=40+g.horas.length*34){h=`<div class="bi-hm" style="grid-template-columns:34px repeat(${g.horas.length},minmax(0,1fr))"><div></div>${g.horas.map(x=>`<div class="bi-hd">${hh(x)}</div>`).join('')}`;g.rows.forEach(r=>{h+=`<div class="bi-dl">${SEM[r.w]}</div>`+r.cells.map(x=>cel(x,r.w)).join('');});}
  else{h=`<div class="bi-hm" style="grid-template-columns:36px repeat(${g.dias.length},minmax(0,1fr))"><div></div>${g.dias.map(w=>`<div class="bi-hd">${SEM[w]}</div>`).join('')}`;g.horas.forEach((x,i)=>{h+=`<div class="bi-dl">${hh(x)}</div>`+g.rows.map(r=>cel(r.cells[i],r.w)).join('');});}
  el.innerHTML=h+'</div>';
  $('[data-bi-emin]').textContent=N(mn);$('[data-bi-emax]').textContent=N(mx);
  const t3=ord.slice(0,3).filter(x=>x.v>0).map(x=>SEM[x.w]+' '+hh(x.h)),b1=ord[ord.length-1];
  $('[data-bi-pico]').innerHTML=t3.length?`<b>Pico:</b> ${esc(t3.join(', '))}. <b>Vale:</b> ${esc(SEM[b1.w]+' '+hh(b1.h))}.`:'';
 }

 // ---------------------------------------------------------------- 8: instrutores e frota
 function rIns(){
  const all=D.instrutores.map(i=>({...i,tx:i.realizadas+i.faltas?i.faltas/(i.realizadas+i.faltas)*100:0})),{k,d}=memoria.ordIns;
  all.sort((a,b)=>k==='nome'?a.nome.localeCompare(b.nome,'pt-BR')*d:((a[k]-b[k])*d||a.nome.localeCompare(b.nome,'pt-BR')));
  const lista=all.slice(0,10),mx=Math.max(1,...lista.map(x=>x.realizadas));
  const sit=r=>r.situacao?selo(r.situacaoCritica?'danger':'warn',r.situacao,/^Bloq|^Desat/.test(r.situacao)?ICO.bloq:null):'<span aria-label="sem pendência" style="color:var(--bi-muted)">—</span>';
  const th=(key,t,cls)=>{const a=k===key;return `<th class="${cls||''}"${a?` aria-sort="${d<0?'descending':'ascending'}"`:''}><button type="button" data-bi-ord="${key}">${t}${a?(d<0?' ↓':' ↑'):''}</button></th>`;};
  const rb=r=>`<div class="bi-rb"><i style="width:${r.realizadas/mx*70}%"></i><span>${N(r.realizadas)}</span></div>`;
  const ficha=r=>r.id!=null?ir('abrirFichaInstrutor',r.id,{bloco:'desempenho',inicio:de(),fim:ate()}):null;
  const nome=r=>`<button type="button" class="bi-cel" data-bi-go="instrutores"${vai(ficha(r))}>${esc(r.nome)}</button>`;
  const fx=D.dias===0?'Faltas de alunos hoje (%)':'Faltas de alunos (%)',f=D.frota;
  const frota=`Frota${memoria.categoria?' '+CAT[memoria.categoria]:''}: <b>${esc(pl(f.total,'veículo','veículos'))}</b> · ${esc(pl(f.disponiveis,'disponível hoje','disponíveis hoje'))}`+(f.fora.length?' · '+esc(f.fora.length>3?pl(f.fora.length,'fora de operação','fora de operação'):f.fora.map(v=>v.placa+' ('+v.situacao.toLowerCase()+')').join(', ')):'');
  $('[data-bi-b8]').innerHTML=`<div class="bi-ch"><div><h2 id="bi-t8">Instrutores e frota</h2><p>Aulas realizadas ${D.dias===0?'hoje até '+esc(hora()):'no período'}, faltas dos alunos e recusas de aula · ${all.length>10?'10 de '+N(all.length):esc(pl(all.length,'instrutor','instrutores'))}</p></div></div>
  ${lista.length?`<div class="bi-v-wide"><div class="bi-tbl-wrap"><table class="bi-ins-t"><thead><tr>${th('nome','Instrutor')}${th('realizadas','Realizadas')}${th('tx',fx,'bi-n')}${th('recusas','Recusas','bi-n')}<th>Situação</th></tr></thead><tbody>
  ${lista.map(r=>`<tr><td>${nome(r)}</td><td style="min-width:110px">${rb(r)}</td><td class="bi-n">${P1(r.tx)}</td><td class="bi-n">${N(r.recusas)}</td><td>${sit(r)}</td></tr>`).join('')}</tbody></table></div></div>
  <div class="bi-v-mid"><div class="bi-tbl-wrap"><table class="bi-ins-t"><thead><tr>${th('nome','Instrutor')}${th('realizadas','Realizadas')}${th('tx',fx,'bi-n')}${th('recusas','Recusas','bi-n')}</tr></thead><tbody>
  ${lista.map(r=>`<tr><td class="bi-nm-i">${nome(r)}${r.situacao?'<br>'+sit(r):''}</td><td style="min-width:80px">${rb(r)}</td><td class="bi-n">${P1(r.tx)}</td><td class="bi-n">${N(r.recusas)}</td></tr>`).join('')}</tbody></table></div></div>
  <ul class="bi-ins-c bi-v-narrow">${lista.map(r=>`<li><details><summary><span><b>${esc(r.nome)}</b>${r.situacao?'<br>'+sit(r):''}</span><span class="bi-rv">${N(r.realizadas)}<small>realizadas</small></span></summary><div class="bi-det"><span>Faltas de alunos <b>${P1(r.tx)}%</b></span><span>Recusas <b>${N(r.recusas)}</b></span><button type="button" class="bi-lnk" data-bi-go="instrutores"${vai(ficha(r))}>${ficha(r)?'abrir ficha':'abrir instrutores'}</button></div></details></li>`).join('')}</ul>`:'<p class="bi-vazio">Nenhum instrutor nesta seleção.</p>'}
  <div class="bi-rodape"><button type="button" class="bi-frota" data-bi-go="recursos"${vai(f.fora.length===1&&f.fora[0].id!=null?ir('abrirVeiculo',f.fora[0].id,{bloco:'frota',placa:f.fora[0].placa}):ir('abrirVeiculos',{categoria:CAT[memoria.categoria]}))}>${frota}</button><button type="button" class="bi-lnk" data-bi-go="relatorios"${vai(ir('abrirRelatorio',periodo({tipo:'instrutores'})))} style="margin-top:12px">Relatórios</button></div>`;
 }

 // ---------------------------------------------------------------- interação
 let armado=null,ultimo='mouse';
 function mostrar(el,x,y,toque){
  const p=(el.getAttribute('data-tip')||'').split('||').filter(Boolean);if(!p.length)return;
  tipEl.replaceChildren();const s=document.createElement('strong');s.textContent=p[0];tipEl.append(s);
  p.slice(1).forEach(t=>{const d=document.createElement('span');d.textContent=t;tipEl.append(d);});
  if(toque&&el.closest('[data-bi-go]')){const e=document.createElement('em');e.textContent='Toque de novo para abrir';tipEl.append(e);}
  tipEl.hidden=false;const r=tipEl.getBoundingClientRect();let L=x+14,T=y+14;if(toque){L=x-r.width/2;T=y-r.height-12;}
  if(L+r.width>innerWidth-8)L=innerWidth-8-r.width;if(L<8)L=8;if(T+r.height>innerHeight-8)T=y-r.height-14;if(T<8)T=y+24;
  tipEl.style.left=L+'px';tipEl.style.top=T+'px';
 }
 function esconder(){tipEl.hidden=true;armado=null;}
 raiz.addEventListener('pointerdown',e=>{ultimo=e.pointerType||'mouse';const el=e.target.closest('[data-tip]');if(!el||el!==armado){tipEl.hidden=true;if(!el)armado=null;}},{capture:true});
 raiz.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const el=e.target.closest('[data-tip]');if(el)mostrar(el,e.clientX,e.clientY);else tipEl.hidden=true;});
 raiz.addEventListener('pointerleave',()=>{if(ultimo!=='touch')tipEl.hidden=true;});
 raiz.addEventListener('focusin',e=>{if(ultimo==='touch')return;const el=e.target.closest('[data-tip]');if(el){const r=el.getBoundingClientRect();mostrar(el,r.left+Math.min(r.width/2,60),r.bottom-6);}else tipEl.hidden=true;});
 raiz.addEventListener('focusout',()=>{if(ultimo!=='touch')tipEl.hidden=true;});
 const aoRolar=()=>esconder();addEventListener('scroll',aoRolar,{passive:true,capture:true});
 raiz.addEventListener('click',e=>{
  const per=e.target.closest('[data-bi-per]');
  // 15/12/2026: o quadrinho do período abre a escolha das datas; os botões de dias voltam ao padrão (sem datas livres).
  if(e.target.closest('[data-bi-meta]')){escolherDatas();return;}
  if(per){memoria.livre=null;memoria.dias=Number(per.dataset.biPer);raiz.querySelectorAll('[data-bi-per]').forEach(b=>b.setAttribute('aria-pressed',String(b===per)));carregar();return;}
  const tb=e.target.closest('[data-bi-tabela]');
  if(tb){const id=tb.dataset.biTabela,alvo=raiz.querySelector('#'+id);if(!alvo)return;const abrirT=alvo.hidden;alvo.hidden=!abrirT;abrirT?memoria.tabelas.add(id):memoria.tabelas.delete(id);tb.setAttribute('aria-expanded',String(abrirT));tb.textContent=abrirT?'ocultar tabela':'ver tabela';return;}
  const o=e.target.closest('[data-bi-ord]');
  if(o){const k=o.dataset.biOrd;memoria.ordIns=memoria.ordIns.k===k?{k,d:-memoria.ordIns.d}:{k,d:k==='nome'?1:-1};rIns();return;}
  if(e.target.closest('summary'))return;
  const t=e.target.closest('[data-tip]');
  if(ultimo==='touch'&&t&&armado!==t&&t.closest('[data-bi-go]')){const r=t.getBoundingClientRect();armado=t;mostrar(t,r.left+r.width/2,r.top,true);e.preventDefault();return;}
  const g=e.target.closest('[data-bi-go]');if(g){e.preventDefault();esconder();irPara(g);}
 });
 raiz.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-bi-go][tabindex]')&&!e.target.matches('button,a')){e.preventDefault();irPara(e.target);}
  if(e.key==='Escape')esconder();
 });
 sel.addEventListener('change',()=>{memoria.categoria=sel.value;carregar();});
 let rz;const aoRedimensionar=()=>{clearTimeout(rz);rz=setTimeout(()=>{if(!raiz.isConnected){removeEventListener('resize',aoRedimensionar);removeEventListener('scroll',aoRolar,{capture:true});return;}if(D){desenharColunas();desenharPicos();ajustarRotulos();}},120);};
 addEventListener('resize',aoRedimensionar);
 // O painel some quando a seção muda ou o tema troca: redesenha só o que depende da largura.
 if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>{if(!raiz.isConnected){ro.disconnect();return;}aoRedimensionar();});ro.observe(raiz);}
 // A sincronização do painel remonta o Início: reaproveita o painel (sem piscar) e só recarrega os números.
 raiz.atualizar=async(novo={})=>{if(novo.acoes)acoes=novo.acoes;if(novo.extras)host.replaceChildren(raiz,...novo.extras);await carregar();};
 await carregar();
 return raiz;
}
