// 15/12/2026 (pedido do João: "quero que tenha como exportar os dados: um botão de baixar em cada indicador com os dados
// usados para fazer os indicadores"): o botão pequeno de baixar de cada indicador e o download em .xlsx.
// A API devolve as linhas-base de cada indicador (GET indicadores/<grupo>/exportar?chave=..., mesma autorização e mesmo
// filtro do indicador) no IndicadorExportacaoReadDto: {chave, titulo, criterio, escopo, de, ate, colunas: [{nome, tipo}],
// linhas: [[...]]}, tipo = texto | numero | percentual | data | dataHora. Aqui só se converte e se baixa: o Excel sai do
// excelRelatorios.js (o mesmo do "Exportar Excel" dos relatórios), com datas como data e números como número.
// CONTRATO:
//  botaoBaixar({rotulo, aoBaixar, notificar, classe}) → button.ind-baixar[data-ind-baixar] (ícone, aria-label "Baixar dados:
//   <rotulo>", title fixo). aoBaixar() pode devolver promessa: o botão fica desabilitado com aria-busy até ela acabar; o
//   erro vira aviso (notificar(texto) ou, sem ele, um aviso curto no bloco). O clique e o Enter/Espaço não sobem para o
//   cartão clicável (stopPropagation).
//  baixarIndicador(servico, grupo, chave, filtro, meta) → {nome, linhas}: chama o serviço (servico.exportarIndicador(grupo,
//   chave, filtro); no grupo 'instrutor', servico.exportarIndicadorInstrutor(chave)), converte e baixa
//   "<chave>-<unidade ou rede>-<período>.xlsx" (sem acento). meta: {unidade (o nome, troca o do escopo), salvar (testes)}.
//  baixador(servico, grupo, filtro, meta) → (chave) => aoBaixar (undefined quando o serviço não exporta: sem botão).
//   filtro e meta: objeto ou função que devolve o atual (o filtro do painel no momento do clique).
export const TITULO_BAIXAR='Baixar os dados deste indicador (Excel)';
export const TIPOS_EXPORTACAO=Object.freeze(['texto','numero','percentual','data','dataHora']);
const SVG='http://www.w3.org/2000/svg';

function el(tag,texto,classe){const n=document.createElement(tag);if(texto!=null)n.textContent=texto;if(classe)n.className=classe;return n;}
// Ícone de download (seta para baixo sobre uma linha, como o modelo do João de 15/12/2026), no traço do texto (currentColor). Sem SVG no DOM (testes): um span.
function icone(){
 if(typeof document.createElementNS!=='function'){const s=el('span',undefined,'ind-baixar-ico');s.setAttribute('aria-hidden','true');return s;}
 const s=document.createElementNS(SVG,'svg');
 for(const [k,v] of Object.entries({viewBox:'0 0 16 16',width:'16',height:'16',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false',class:'ind-baixar-ico'}))s.setAttribute(k,v);
 const p=document.createElementNS(SVG,'path');p.setAttribute('d','M8 2.5v8M4.6 7.4 8 10.8l3.4-3.4M3.5 13.5h9');s.append(p);
 return s;
}
// Sem notificar: um aviso curto (role=alert) no começo do bloco de indicadores, que some sozinho.
function avisoPadrao(botao,texto){
 let raiz=botao.parentNode;while(raiz&&!raiz.classList?.contains('ind'))raiz=raiz.parentNode;
 if(!raiz){console.warn('[indicadores] '+texto);return;}
 let p=raiz.querySelector?.('[data-ind-aviso-baixar]');
 if(!p){p=el('p',undefined,'ind-erro ind-aviso-baixar');p.dataset.indAvisoBaixar='';p.setAttribute('role','alert');raiz.prepend(p);}
 p.textContent=texto;clearTimeout(p.temporizador);p.temporizador=setTimeout(()=>p.remove(),8000);
}
const parar=e=>{e?.stopPropagation?.();e?.preventDefault?.();};

export function botaoBaixar({rotulo,aoBaixar,notificar,classe=''}={}){
 if(typeof aoBaixar!=='function')return null;
 const b=el('button',undefined,'ind-baixar'+(classe?' '+classe:''));b.type='button';b.dataset.indBaixar='';
 b.setAttribute('aria-label','Baixar dados: '+(rotulo||'indicador'));b.title=TITULO_BAIXAR;b.append(icone());
 let ocupado=false;
 async function executar(){
  if(ocupado)return;ocupado=true;b.disabled=true;b.setAttribute('aria-busy','true');b.dataset.indBaixando='';
  try{await aoBaixar();}
  catch(e){const texto=e?.message||'Não foi possível baixar os dados.';try{(typeof notificar==='function'?notificar:t=>avisoPadrao(b,t))(texto,e);}catch{}}
  finally{ocupado=false;b.disabled=false;b.removeAttribute('aria-busy');delete b.dataset.indBaixando;}
 }
 b.onclick=e=>{parar(e);return executar();};
 // Enter e Espaço: o cartão clicável também ouve o teclado; aqui eles param no botão (o clique nativo é cancelado).
 b.onkeydown=e=>{if(e?.key==='Enter'||e?.key===' '){parar(e);executar();}};
 b.onkeyup=e=>{if(e?.key===' ')parar(e);};
 b.baixar=executar;
 return b;
}

// ---------------------------------------------------------------- conversão
const semAcento=t=>String(t??'').normalize('NFD').replace(/[̀-ͯ]/g,'');
export const pedacoDoNome=t=>semAcento(t).replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase();
const campo=(o,k)=>o?.[k]??o?.[k.charAt(0).toUpperCase()+k.slice(1)];
const dia=v=>String(v??'').slice(0,10);
// "Unidade Cobilândia" → cobilandia · "Rede (4 unidades)" → rede · "Minhas unidades" → minhas-unidades.
function nomeDoEscopo(escopo){const s=String(escopo??'').trim();if(/^rede\b/i.test(s))return 'rede';return pedacoDoNome(s.replace(/^unidade\s+/i,''));}
export function nomeArquivoExportacao(dto,meta={}){
 const chave=String(campo(dto,'chave')||meta.chave||'indicador').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'indicador';
 const onde=meta.unidade?pedacoDoNome(meta.unidade):nomeDoEscopo(campo(dto,'escopo'))||'rede';
 const de=dia(campo(dto,'de')),ate=dia(campo(dto,'ate')),periodo=de&&ate&&de!==ate?de+'-a-'+ate:de||ate||'';
 return [chave,onde,periodo].filter(Boolean).join('-')+'.xlsx';
}
// IndicadorExportacaoReadDto → o "relatório" que o excelRelatorios.js monta, com os tipos de cada coluna (tipos: o
// caminho tipado do Excel, que não passa pelos nomes de coluna dos relatórios).
export function relatorioDaExportacao(dto,meta={}){
 const colunas=(campo(dto,'colunas')||[]).map(c=>({nome:String(campo(c,'nome')??''),tipo:TIPOS_EXPORTACAO.includes(campo(c,'tipo'))?campo(c,'tipo'):'texto'}));
 const linhas=(campo(dto,'linhas')||[]).map(l=>colunas.map((_,i)=>l?.[i]??null));
 const titulo=campo(dto,'titulo')||meta.titulo||'Indicador',escopo=campo(dto,'escopo')||'';
 const relatorio={colunas:colunas.map(c=>c.nome),tipos:colunas.map(c=>c.tipo),linhas,totais:null,filtros:{inicio:dia(campo(dto,'de')),fim:dia(campo(dto,'ate'))}};
 const excel={titulo,cabecalho:'Dados do indicador: '+titulo,unidade:meta.unidade||String(escopo).replace(/^unidade\s+/i,'')||'Todas as unidades autorizadas',semResumo:true,
  filtros:[['Indicador',titulo],...(escopo?[['Escopo',escopo]]:[]),['Linhas',String(linhas.length)]],
  observacao:campo(dto,'criterio')||'Linhas-base usadas na conta do indicador.',nomeArquivo:nomeArquivoExportacao(dto,meta)};
 return {relatorio,meta:excel};
}

// ---------------------------------------------------------------- download
// 15/12/2026: o Excel próprio dos indicadores (tabela com filtro, cabeçalho congelado e a aba do critério).
async function salvarExcel(relatorio,meta){return (await import('../../js/excelIndicadores.js')).exportarExcelIndicador(relatorio,meta);}
export async function baixarIndicador(servico,grupo,chave,filtro={},meta={}){
 if(!chave)throw new Error('Indicador sem chave para baixar.');
 const ler=grupo==='instrutor'&&typeof servico?.exportarIndicadorInstrutor==='function'?()=>servico.exportarIndicadorInstrutor(chave)
  :typeof servico?.exportarIndicador==='function'?()=>servico.exportarIndicador(grupo,chave,filtro||{}):null;
 if(!ler)throw new Error('A exportação deste indicador não está disponível.');
 const dto=await ler();
 if(dto==null)throw new Error('A exportação ainda não está disponível neste servidor.');
 const {relatorio,meta:excel}=relatorioDaExportacao(dto,{...meta,chave});
 const r=await (meta.salvar||salvarExcel)(relatorio,excel);
 return {nome:r?.nome||excel.nomeArquivo,linhas:relatorio.linhas.length};
}
export function baixador(servico,grupo,filtro,meta={}){
 const pode=grupo==='instrutor'?typeof servico?.exportarIndicadorInstrutor==='function'||typeof servico?.exportarIndicador==='function':typeof servico?.exportarIndicador==='function';
 if(!pode)return ()=>undefined;
 return chave=>()=>baixarIndicador(servico,grupo,chave,typeof filtro==='function'?filtro():filtro,typeof meta==='function'?meta():meta);
}
