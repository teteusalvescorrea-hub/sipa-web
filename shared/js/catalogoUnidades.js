// Dados institucionais fornecidos pelo responsável pelo projeto, sem verificação externa.
// A ordem e os IDs legados são preservados; não são IDs de banco/API nem dados de demonstração.
import {semAcento} from './formatacao.js';
// 18/11/2026 (tarefa 19): a lista não é congelada (cada unidade é): a unidade nova que o Master cadastra entra pela
// registrarUnidadesDaApi, com o nome dela como chave, e passa a valer em todas as telas que usam o catálogo.
export const UNIDADES_INSTITUCIONAIS=[
  {
    "id": "Cobilândia",
    "nome": "Unidade Cobilândia",
    "logradouro": "Av. Jacinto Admiral",
    "numero": "125",
    "bairro": "Cobilândia",
    "cidade": "Vila Velha",
    "uf": "ES",
    "cep": "29111-470",
    "enderecoCompleto": "Av. Jacinto Admiral, 125 – Cobilândia, Vila Velha – ES, 29111-470"
  },
  {
    "id": "Santa Rita",
    "nome": "Unidade Santa Rita",
    "logradouro": "Av. Fern. Antônio da Silveira",
    "numero": "66",
    "bairro": "Santa Rita",
    "cidade": "Vila Velha",
    "uf": "ES",
    "cep": "29118-450",
    "enderecoCompleto": "Av. Fern. Antônio da Silveira, 66 – Santa Rita, Vila Velha – ES, 29118-450"
  },
  {
    "id": "Vila Velha",
    "nome": "Unidade Centro de Vila Velha",
    "aliases": [
      "Centro",
      "KM Centro",
      "Centro de Vila Velha"
    ],
    "logradouro": "Av. Luciano das Neves",
    "numero": "1335",
    "bairro": "Divino",
    "cidade": "Vila Velha",
    "uf": "ES",
    "cep": null,
    "enderecoCompleto": "Av. Luciano das Neves, 1335 – Divino, Vila Velha – ES"
  },
  {
    "id": "Itaparica",
    "nome": "Unidade Itaparica",
    "logradouro": "Av. João Mendes",
    "numero": "240",
    "complemento": "Loja 2",
    "bairro": "Santa Mônica Popular",
    "cidade": "Vila Velha",
    "uf": "ES",
    "cep": "29105-200",
    "enderecoCompleto": "Av. João Mendes, 240 – Loja 2, Santa Mônica Popular, Vila Velha – ES, 29105-200"
  },
  {
    "id": "Terra Vermelha",
    "nome": "Unidade Terra Vermelha",
    "logradouro": "Av. Boa Esperança",
    "numero": "19",
    "bairro": "Terra Vermelha",
    "cidade": "Vila Velha",
    "uf": "ES",
    "cep": "29127-335",
    "enderecoCompleto": "Av. Boa Esperança, 19 – Terra Vermelha, Vila Velha – ES, 29127-335"
  },
  {
    "id": "Novo Milênio",
    "nome": "Unidade Novo Milênio",
    "logradouro": "Av. Santa Leopoldina",
    "numero": "840",
    "complemento": "03",
    "bairro": "Coqueiral de Itaparica",
    "cidade": "Vila Velha",
    "uf": "ES",
    "cep": "29102-041",
    "enderecoCompleto": "Av. Santa Leopoldina, 840 - 03 - Coqueiral de Itaparica, Vila Velha - ES, 29102-041"
  }
].map(u=>Object.freeze({...u,aliases:Object.freeze(u.aliases||[])}));
const chave=valor=>semAcento(String(valor||'').trim().replace(/^Unidade\s+/i,''));
// 19/11/2026 (desempenho, tarefa 18): é chamada por aula e por recurso. As chaves normalizadas de cada unidade (id, nome e
// apelidos) ficam num índice e o resultado de cada texto pedido fica guardado; os dois são refeitos quando o catálogo muda
// (unidade nova da registrarUnidadesDaApi). Vale a primeira unidade da lista, como no find() de antes.
let indiceUnidades=null,tamanhoIndice=-1;const memoUnidade=new Map();
function indice(){
 if(indiceUnidades&&tamanhoIndice===UNIDADES_INSTITUCIONAIS.length)return indiceUnidades;
 indiceUnidades=new Map();tamanhoIndice=UNIDADES_INSTITUCIONAIS.length;memoUnidade.clear();
 for(const u of UNIDADES_INSTITUCIONAIS)for(const v of [u.id,u.nome,...u.aliases]){const k=chave(v);if(!indiceUnidades.has(k))indiceUnidades.set(k,u);}
 return indiceUnidades;
}
export function obterUnidadeInstitucional(idOuAlias){
 const mapa=indice(),texto=typeof idOuAlias==='string'?idOuAlias:null;
 if(texto!==null&&memoUnidade.has(texto))return memoUnidade.get(texto);
 const u=mapa.get(chave(idOuAlias))||null;if(texto!==null&&memoUnidade.size<5000)memoUnidade.set(texto,u);return u;
}
export function normalizarChaveUnidade(valor){return obterUnidadeInstitucional(valor)?.id||String(valor||'').trim().replace(/^Unidade\s+/i,'');}
export function nomeUnidadeInstitucional(valor){return obterUnidadeInstitucional(valor)?.nome||normalizarChaveUnidade(valor)||'Unidade não informada';}
// 04/12/2026: a unidade nova que chega só com o nome (alunos/me e motoristas/me não mandam o endereço) fica sem link.
// 04/12/2026 (pontos de encontro): a unidade nova completada pelo ponto de encontro da API usa o link dele (ou o endereço).
export function pesquisaMapsUnidade(valor){const u=obterUnidadeInstitucional(valor);if(u?.mapsUrl)return u.mapsUrl;if(!u?.logradouro)return u?.enderecoCompleto?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(u.enderecoCompleto):null;const consulta=u.logradouro+', '+u.numero+(u.complemento?' – '+u.complemento:'')+', '+u.bairro+', '+u.cidade+' – '+u.uf+(u.cep?', '+u.cep:'');return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(consulta);}
// 18/11/2026 (tarefa 19): as unidades da API que o catálogo não conhece (a nova, cadastrada pelo Master) entram aqui,
// com a chave = nome sem "Unidade " e o endereço da API. Devolve as que entraram.
export function registrarUnidadesDaApi(lista){
 const novas=[];
 for(const u of lista||[]){
  const nome=String(u?.nome||'').trim();if(!nome||obterUnidadeInstitucional(nome))continue;
  // EnderecoReadDto: cidade é o nome (string) e uf vem à parte; o objeto { nome, uf } fica para outros formatos.
  const e=u.endereco||{},cidade=typeof e.cidade==='string'?e.cidade:(e.cidade?.nome||e.cidadeNome||''),uf=e.uf||e.cidade?.uf||'',id=nome.replace(/^Unidade\s+/i,'');
  const item=Object.freeze({id,nome:/^Unidade\s/i.test(nome)?nome:'Unidade '+nome,aliases:Object.freeze([]),logradouro:e.logradouro||'',numero:e.numero||'',complemento:e.complemento||undefined,bairro:e.bairro||'',cidade,uf,cep:e.cep||null,
   enderecoCompleto:[e.logradouro,e.numero].filter(Boolean).join(', ')+(e.bairro?' – '+e.bairro:'')+(cidade?', '+cidade+(uf?' – '+uf:''):''),novaDaApi:true});
  UNIDADES_INSTITUCIONAIS.push(item);novas.push(item);indiceUnidades=null;memoUnidade.clear();}
 return novas;
}
// 04/12/2026 (ponta solta da tarefa 19): o ponto de encontro que a API devolve na consulta de horários (nome, endereço e
// link) completa a unidade nova que chegou só com o nome: o agendamento mostra onde é a aula antes de reservar. As unidades
// do catálogo fixo e as que já vieram com endereço não mudam. Devolve a unidade completada (ou null).
export function completarUnidadeNovaComLocal(valor,local){
 const u=obterUnidadeInstitucional(valor),texto=String(local?.endereco||'').trim(),mapsUrl=String(local?.mapsUrl||'').trim()||null;
 if(!u?.novaDaApi||u.logradouro||!texto)return null;
 if(u.enderecoCompleto===texto&&(u.mapsUrl||null)===mapsUrl)return u;
 const novo=Object.freeze({...u,enderecoCompleto:texto,mapsUrl});UNIDADES_INSTITUCIONAIS[UNIDADES_INSTITUCIONAIS.indexOf(u)]=novo;indiceUnidades=null;memoUnidade.clear();
 return novo;
}
