// 07/12/2026 (Adriano 7.7): a lista de pendências dos alunos (GET alunos/pendencias) em formato de relatório, para o Excel e
// o PDF que já existem (exportarExcelRelatorio e exportarPdfRelatorio), e a consulta da rota. Puro: sem DOM e sem API.
import {hojeBrasil} from './calendario.js';

export const TITULO_PENDENCIAS='Pendências dos alunos';
export const CRITERIO_PENDENCIAS='Novo bloqueio (desligado) só vale quando o João ligar a chave.';
export const COLUNAS_PENDENCIAS=Object.freeze(['Aluno','CPF','Unidade','Pendência','Detalhe','Data','Bloqueio','Situação']);

// Alunos distintos da lista: pelo alunoId; o convite (sem aluno ainda) conta pelo CPF.
function alunosDistintos(itens){return new Set(itens.map(i=>i?.alunoId?'id:'+i.alunoId:'cpf:'+String(i?.cpf??''))).size;}

// dto = PendenciasDosAlunosReadDto ({total, contagens, itens}); filtros = os da tela (unidadeId e tipo); hoje = aaaa-mm-dd.
export function relatorioPendenciasAlunos(dto,filtros={},hoje=hojeBrasil()){
 const itens=Array.isArray(dto?.itens)?dto.itens:[];
 return {nomes:{},
  filtros:{tipo:'pendencias-alunos',inicio:hoje,fim:hoje,unidade:filtros.unidadeId||'',pendencia:filtros.tipo||''},
  totais:{pendencias:Number(dto?.total)||itens.length,alunos:alunosDistintos(itens)},
  colunas:[...COLUNAS_PENDENCIAS],
  linhas:itens.map(i=>[i.nome||'Convite',i.cpf||'',i.unidade?.nome||'',i.tipo?.descricao||'',i.detalhe||'',i.data||'',i.bloqueio?.descricao||'',i.situacaoLiberacao?.descricao||'']),
  criterio:CRITERIO_PENDENCIAS};
}

// O cabeçalho do Excel e do PDF. A observação do rodapé é o critério (sem ela, sairia a da ocupação).
export const metaPendenciasAlunos=(unidadeNome,tipoRotulo)=>({titulo:TITULO_PENDENCIAS,unidade:unidadeNome||'Todas as unidades autorizadas',filtros:[['Pendência',tipoRotulo||'Todas']],observacao:CRITERIO_PENDENCIAS});

// 'alunos/pendencias?…' só com o que foi preenchido (unidadeId, tipo, busca, pagina e tamanho, nesta ordem).
export function consultaPendencias({unidadeId,tipo,busca,pagina,tamanho}={}){
 const p=new URLSearchParams();
 for(const [k,v] of Object.entries({unidadeId,tipo,busca:typeof busca==='string'?busca.trim():busca,pagina,tamanho}))if(v!==undefined&&v!==null&&v!=='')p.append(k,String(v));
 const q=p.toString();return q?'alunos/pendencias?'+q:'alunos/pendencias';
}
