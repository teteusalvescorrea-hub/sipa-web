// 15/12/2026 (exportar os dados dos indicadores): o .xlsx do botão de baixar de cada indicador, separado do Excel dos
// relatórios (excelRelatorios.js continua igual). O João achou feio o primeiro: 11 linhas de cabeçalho em cima da tabela,
// sem filtro e com as colunas apertadas. Agora:
// - aba "Dados": título, uma linha de contexto (onde · período · linhas) e a tabela logo abaixo, como Tabela do Excel
//   (filtro em cada coluna e linhas zebradas), com o cabeçalho congelado, sem linhas de grade e as colunas na largura
//   do conteúdo;
// - aba "Como foi calculado": indicador, escopo, período, linhas, emissão e o critério da conta.
// Datas como data, números como número e percentuais como "87,4%" (valor 87.4), pelo celulaTipada dos relatórios.
import {celulaTipada,criarZip,letraColuna,ESTILO as ESTILO_RELATORIO,TIPO_XLSX} from './excelRelatorios.js';

// Índices de cellXfs em ESTILOS.
const E={padrao:0,titulo:1,contexto:2,emissao:3,cabecalho:4,texto:5,inteiro:6,decimal:7,percentual:8,data:9,dataHora:10,rotulo:11,quebra:12};
const LINHA_CABECALHO=5;
const xml=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const brasilia=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const dataBr=s=>{const p=String(s??'').match(/^(\d{4})-(\d{2})-(\d{2})/);return p?p[3]+'/'+p[2]+'/'+p[1]:'';};
const periodo=(de,ate)=>de&&ate&&de!==ate?dataBr(de)+' a '+dataBr(ate):dataBr(de||ate);
const contagem=n=>n===1?'1 linha':n.toLocaleString('pt-BR')+' linhas';

// A célula tipada dos relatórios, com o estilo desta planilha.
function celula(tipo,bruto){
 const c=celulaTipada(tipo,bruto);
 if(c.n==null)return {t:c.t,s:E.texto};
 if(c.estilo===ESTILO_RELATORIO.data)return {n:c.n,s:E.data};
 if(c.estilo===ESTILO_RELATORIO.dataHora)return {n:c.n,s:E.dataHora};
 if(c.estilo===ESTILO_RELATORIO.percentual)return {n:c.n,s:E.percentual};
 return {n:c.n,s:Number.isInteger(c.n)?E.inteiro:E.decimal};
}
const largura=c=>c.n==null?[...String(c.t)].length:c.s===E.dataHora?16:c.s===E.data?11:c.s===E.percentual?7:String(Math.round(c.n)).length+3;
// O nome da coluna de uma Tabela do Excel tem de ser único e igual ao texto do cabeçalho.
function nomesUnicos(nomes){const vistos=new Map();return nomes.map((n,i)=>{const base=String(n||'Coluna '+(i+1)).trim()||'Coluna '+(i+1);const k=base.toLowerCase(),q=(vistos.get(k)||0)+1;vistos.set(k,q);return q>1?base+' ('+q+')':base;});}

function linhaXml(r,celulas,altura){
 const ht=altura?' ht="'+altura+'" customHeight="1"':'';
 return '<row r="'+r+'"'+ht+'>'+celulas.map((c,j)=>{if(!c)return '';const ref=letraColuna(j)+r,s=c.s?' s="'+c.s+'"':'';return c.n!=null?'<c r="'+ref+'"'+s+'><v>'+c.n+'</v></c>':'<c r="'+ref+'"'+s+' t="inlineStr"><is><t xml:space="preserve">'+xml(c.t)+'</t></is></c>';}).join('')+'</row>';
}

export function planilhaDados({titulo,contexto,emissao,colunas,tipos,linhas}){
 const nomes=nomesUnicos(colunas),corpo=linhas.map(l=>nomes.map((_,j)=>celula(tipos[j],l[j])));
 const ultimaCol=letraColuna(Math.max(1,nomes.length)-1),fim=LINHA_CABECALHO+Math.max(1,corpo.length);
 // Largura: o maior entre o cabeçalho (+ o botão do filtro) e o conteúdo, entre 8 e 50.
 const larguras=nomes.map((n,j)=>Math.min(50,Math.max(8,[...n].length+5,...corpo.map(l=>largura(l[j])+2))));
 const cols='<cols>'+larguras.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols>';
 const rows=[linhaXml(1,[{t:titulo,s:E.titulo}],24),linhaXml(2,[{t:contexto,s:E.contexto}]),linhaXml(3,[{t:emissao,s:E.emissao}]),
  linhaXml(LINHA_CABECALHO,nomes.map(n=>({t:n,s:E.cabecalho})),22),
  ...(corpo.length?corpo.map((l,i)=>linhaXml(LINHA_CABECALHO+1+i,l)):[linhaXml(LINHA_CABECALHO+1,[{t:'Nenhuma linha neste período.',s:E.texto}])])];
 const vista='<sheetViews><sheetView workbookViewId="0" showGridLines="0" tabSelected="1"><pane ySplit="'+LINHA_CABECALHO+'" topLeftCell="A'+(LINHA_CABECALHO+1)+'" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A'+(LINHA_CABECALHO+1)+'" sqref="A'+(LINHA_CABECALHO+1)+'"/></sheetView></sheetViews>';
 return {
  xml:XML+'<worksheet '+NS+'><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:'+ultimaCol+fim+'"/>'+vista+'<sheetFormatPr defaultRowHeight="18" customHeight="1"/>'+cols+'<sheetData>'+rows.join('')+'</sheetData>'
   +'<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><tableParts count="1"><tablePart r:id="rId1"/></tableParts></worksheet>',
  tabela:XML+'<table '+NS.split(' ')[0]+' id="1" name="Dados" displayName="Dados" ref="A'+LINHA_CABECALHO+':'+ultimaCol+fim+'" totalsRowShown="0"><autoFilter ref="A'+LINHA_CABECALHO+':'+ultimaCol+fim+'"/>'
   +'<tableColumns count="'+nomes.length+'">'+nomes.map((n,i)=>'<tableColumn id="'+(i+1)+'" name="'+xml(n)+'"/>').join('')+'</tableColumns>'
   +'<tableStyleInfo name="TableStyleMedium2" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>'
 };
}

export function planilhaCalculo(itens,criterio){
 const linhas=[linhaXml(1,[{t:'Como foi calculado',s:E.titulo}],24),...itens.map(([k,v],i)=>linhaXml(3+i,[{t:k,s:E.rotulo},{t:v,s:E.texto}]))];
 const r=3+itens.length+1;
 linhas.push(linhaXml(r,[{t:'Critério',s:E.rotulo},{t:criterio,s:E.quebra}]));
 return XML+'<worksheet '+NS+'><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:B'+r+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><cols><col min="1" max="1" width="16" customWidth="1"/><col min="2" max="2" width="90" customWidth="1"/></cols><sheetData>'+linhas.join('')+'</sheetData><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" fitToWidth="1" fitToHeight="0"/></worksheet>';
}

const AZUL='FF0F2A3D',CINZA='FF5B6878';
const ESTILOS=XML+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
 +'<numFmts count="4"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/><numFmt numFmtId="166" formatCode="0.0&quot;%&quot;"/><numFmt numFmtId="167" formatCode="#,##0.0#"/></numFmts>'
 +'<fonts count="5"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="16"/><color rgb="'+AZUL+'"/><name val="Calibri"/><family val="2"/></font><font><sz val="11"/><color rgb="'+CINZA+'"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="9"/><color rgb="'+CINZA+'"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="'+AZUL+'"/><name val="Calibri"/><family val="2"/></font></fonts>'
 +'<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
 +'<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
 +'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
 +'<cellXfs count="13">'
 +'<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
 +'<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment vertical="center"/></xf>'
 +'<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
 +'<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
 +'<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>'
 +'<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>'
 +'<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>'
 +'<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>'
 +'<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center"/></xf>'
 +'<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
 +'<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
 +'<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf>'
 +'<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
 +'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

// relatorio: {colunas, tipos, linhas, filtros:{inicio,fim}} · meta: {titulo, unidade, escopo, observacao, nomeArquivo}
// (o que relatorioDaExportacao, em shared/components/indicadores/exportar.js, já monta).
export function criarExcelIndicador(relatorio,meta={},agora=new Date()){
 const titulo=meta.titulo||'Indicador',onde=meta.unidade||meta.escopo||'',per=periodo(relatorio.filtros?.inicio,relatorio.filtros?.fim),n=relatorio.linhas.length;
 const emitido=brasilia.format(agora).replace(',','');
 const dados=planilhaDados({titulo,contexto:[onde,per,contagem(n)].filter(Boolean).join('  ·  '),emissao:'Gerado pela agIA em '+emitido,colunas:relatorio.colunas,tipos:relatorio.tipos||relatorio.colunas.map(()=>'texto'),linhas:relatorio.linhas});
 const calculo=planilhaCalculo([['Indicador',titulo],...(onde?[['Escopo',onde]]:[]),...(per?[['Período',per]]:[]),['Linhas',contagem(n)],['Gerado em',emitido]],meta.observacao||'Linhas usadas na conta do indicador.');
 const ct='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const arquivos=[
  ['[Content_Types].xml',XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+ct+'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="'+ct+'worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="'+ct+'worksheet+xml"/><Override PartName="/xl/tables/table1.xml" ContentType="'+ct+'table+xml"/><Override PartName="/xl/styles.xml" ContentType="'+ct+'styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
  ['_rels/.rels',XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
  ['docProps/core.xml',XML+'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>'+xml(titulo)+'</dc:title><dc:creator>agIA</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">'+agora.toISOString().slice(0,19)+'Z</dcterms:created></cp:coreProperties>'],
  ['xl/workbook.xml',XML+'<workbook '+NS+'><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Dados" sheetId="1" r:id="rId1"/><sheet name="Como foi calculado" sheetId="2" r:id="rId2"/></sheets></workbook>'],
  ['xl/_rels/workbook.xml.rels',XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
  ['xl/worksheets/sheet1.xml',dados.xml],
  ['xl/worksheets/_rels/sheet1.xml.rels',XML+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/table" Target="../tables/table1.xml"/></Relationships>'],
  ['xl/worksheets/sheet2.xml',calculo],
  ['xl/tables/table1.xml',dados.tabela],
  ['xl/styles.xml',ESTILOS],
 ];
 return {bytes:criarZip(arquivos,agora),nome:meta.nomeArquivo||'indicador.xlsx',tipo:TIPO_XLSX};
}

export async function exportarExcelIndicador(relatorio,meta={}){
 const {bytes,nome,tipo}=criarExcelIndicador(relatorio,meta),url=URL.createObjectURL(new Blob([bytes],{type:tipo})),a=document.createElement('a');
 a.href=url;a.download=nome;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 return {nome,bytes:bytes.length};
}
