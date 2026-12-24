// 14/12/2026 (indicadores de negócio): dados fictícios de GET indicadores/aprovacao e GET indicadores/negocio para o
// laboratório (dev/indicadores-previa.html) e os testes das telas. Mesmo contrato e mesmo escopo da API:
//  - só Gerência (as unidades dela; outra unidade: "Você não tem acesso aos indicadores desta unidade.", o 403) e Master
//    (a rede, com o placar por unidade, ou a unidade escolhida);
//  - as contas são as da API, em cima de contagens fixas por unidade: a 1ª prova feita (ajustada = (A + 5·m) ÷ (N + 5),
//    m = a média da rede; abaixo de 8 provas, null com "Amostra pequena: x de 8 provas."), o instrutor pelo peso das aulas
//    (encolhido para a bruta da unidade), o custo da reprovação (mínimo 8), a satisfação líquida (mínimo 15 alunos), a
//    conversão (mínimo 10 pedidos, a categoria não muda), a aula sem receita (mínimo 20 aulas) e os alunos esperando;
//  - a média da rede só vai para a Gerência na aprovação e com 3 ou mais unidades com amostra; no negócio, nunca;
//  - os números escalam pelo período (7, 30, 90) e pela categoria, para a troca de filtro aparecer.
// Não vai na entrega (dev/).
import {hojeBrasil,somarDias} from '../shared/js/calendario.js';

const r1=v=>Math.round(v*10)/10;
const taxa=(a,n)=>n>0?r1(100*a/n):null;
const dia=(n,hora='09:00')=>somarDias(hojeBrasil(),n)+'T'+hora+':00';
const dm=iso=>iso.slice(8,10)+'/'+iso.slice(5,7);
const br=v=>String(v).replace('.',',');
const plural=(n,um,varios)=>n+' '+(n===1?um:varios);

export const MENSAGEM_FORA_DO_NEGOCIO='Você não tem acesso aos indicadores desta unidade.';
export const UNIDADES_REDE=Object.freeze([{id:'u-cobilandia',nome:'Cobilândia'},{id:'u-itaparica',nome:'Itaparica'},{id:'u-santa-rita',nome:'Santa Rita'},{id:'u-vila-velha',nome:'Vila Velha'}]);
const K=5,AMOSTRA={provas:8,reprovacoes:8,alunos:15,pedidos:10,aulas:20},MINIMO_UNIDADES=3;
const FATOR_CATEGORIA=Object.freeze({1:.25,2:.65,3:.1});

// ---------------------------------------------------------------- as contagens de cada unidade (30 dias, todas as categorias)
// pratica e teorica: [aprovadas, provas, aprovadas antes, provas antes] · mediana: [atual, antes] · custo: [aulas depois,
// reprovações, em aberto, aulas antes, reprovações antes] · satisfacao: [promotores, detratores, alunos, avaliações,
// realizadas, promotores antes, detratores antes, alunos antes].
const RESULTADO=Object.freeze({
 'u-cobilandia':{pratica:[17,24,15,23],teorica:[30,41,27,38],mediana:[21,22],custo:[41,9,3,44,8],satisfacao:[41,4,58,212,510,38,5,55]},
 'u-itaparica':{pratica:[3,6,4,7],teorica:[9,14,8,12],mediana:[26,25],custo:[12,3,1,10,3],satisfacao:[9,2,12,30,160,10,2,14]},
 'u-santa-rita':{pratica:[22,27,18,25],teorica:[33,40,31,39],mediana:[19,20],custo:[26,8,2,30,9],satisfacao:[39,2,47,180,430,33,3,44]},
 'u-vila-velha':{pratica:[10,20,12,18],teorica:[5,7,9,13],mediana:[23,22],custo:[33,10,4,29,9],satisfacao:[20,6,31,95,300,22,4,30]}});
// Instrutores: [id, nome, unidade, provas com peso, peso, Σ peso × aprovado, mediana de aulas, reprovações (peso), custo,
// alunos avaliadores, satisfação líquida, variação da aprovação contra o período anterior].
const INSTRUTORES=Object.freeze([
 ['m-ana','Ana Beatriz Rocha','u-cobilandia',11,7.4,6.3,19,3,null,18,61.1,4.2],
 ['m-marcelo','Marcelo Duarte','u-cobilandia',9,6.1,4.1,22,4,null,16,37.5,-3.1],
 ['m-paulo','Paulo Henrique Souza','u-cobilandia',8,5.2,2.6,24,8,5.1,15,20,-6.4],
 ['m-rafael','Rafael Lima','u-cobilandia',5,3.1,2.4,18,1,null,9,null,null],
 ['m-joao','João Pedro Alves','u-cobilandia',3,2.2,1.6,20,1,null,6,null,null],
 ['m-carla','Carla Nunes','u-santa-rita',12,9.1,7.9,18,3,null,21,71.4,2.5],
 ['m-diego','Diego Martins','u-santa-rita',10,8,6,20,5,null,17,47.1,1.2],
 ['m-livia','Lívia Prado','u-santa-rita',6,4.4,3.7,19,1,null,9,null,null],
 ['m-otavio','Otávio Reis','u-itaparica',4,2.9,1.4,27,2,null,7,null,null],
 ['m-bia','Beatriz Campos','u-itaparica',3,2.1,.9,25,1,null,5,null,null],
 ['m-sergio','Sérgio Lopes','u-vila-velha',9,6.6,4.2,23,4,null,15,33.3,-1.8],
 ['m-tais','Taís Moreira','u-vila-velha',8,6,3,25,6,null,11,null,0.9],
 ['m-hugo','Hugo Freitas','u-vila-velha',4,3.4,1.9,22,2,null,5,null,null]]);

// conversao: [decididos, convertidos, aulas vendidas, em andamento, decididos antes, convertidos antes] e as faixas
// ([pedidos, convertidos] até 2 h, 2 a 24 h, mais de 24 h, sem atendimento) · pessoas: [usuário, nome, atendidos,
// convertidos, aulas vendidas, mediana de horas úteis, % marcados depois da venda] · abono: [cancelamentos, cortesias,
// outro motivo, atestados, realizadas, total antes, realizadas antes] · quemDecidiu: [usuário, nome, cancelamentos,
// cortesias, atestados, outro motivo] · contratos: [aluno, nome, vence em (dias), saldo, aulas por semana, sobra] ·
// atendimento: [alunos, itens, cadastros, liberações, pedidos, dias do mais antigo, % acima de 2 dias úteis, alunos antes,
// idade antes, % antes].
const NEGOCIO=Object.freeze({
 'u-cobilandia':{conversao:[26,11,132,4,22,8],faixas:[[9,6],[10,4],[5,1],[2,0]],
  pessoas:[['us-fernanda','Fernanda Lima',12,6,72,1.5,0],['us-rodrigo','Rodrigo Alves',9,3,36,6,11.1],[null,'Outros (rede)',3,1,12,20,0]],
  abono:[9,4,6,5,510,14,480],quemDecidiu:[['us-renata','Renata Souza',7,3,4,5],[null,'Outros (rede)',2,1,1,1]],
  contratos:[['a-bruno','Bruno Teixeira',9,8,1.2,6],['a-lara','Lara Mendes',21,10,0,10],['a-igor','Igor Fernandes',44,6,.5,2],['a-nina','Nina Duarte',57,12,1,4]],
  atendimento:[7,8,3,2,3,5,37.5,9,6,44.4]},
 'u-itaparica':{conversao:[7,2,20,1,6,2],faixas:[[2,1],[3,1],[1,0],[1,0]],pessoas:[['us-patricia','Patrícia Gomes',6,2,20,8,0]],
  abono:[3,1,3,1,160,3,150],quemDecidiu:[['us-marcos','Marcos Teles',3,1,1,3]],
  contratos:[['a-caio','Caio Brandão',33,7,.8,3]],atendimento:[4,4,2,1,1,9,75,3,4,33.3]},
 'u-santa-rita':{conversao:[19,10,118,2,17,7],faixas:[[8,6],[7,3],[3,1],[1,0]],
  pessoas:[['us-juliana','Juliana Castro',11,6,70,1,0],['us-mateus','Mateus Rocha',6,3,36,4.5,16.7]],
  abono:[4,2,1,3,430,7,420],quemDecidiu:[['us-eduardo','Eduardo Pires',4,2,3,1]],
  contratos:[['a-otto','Otto Silva',12,5,.7,4],['a-rita','Rita Gomes',38,9,1,4]],atendimento:[2,2,1,0,1,1,0,3,2,33.3]},
 'u-vila-velha':{conversao:[14,4,46,3,15,6],faixas:[[3,2],[6,2],[3,0],[2,0]],pessoas:[['us-leonardo','Leonardo Dias',12,4,46,30,8.3]],
  abono:[12,3,9,2,300,8,290],quemDecidiu:[['us-claudia','Cláudia Mello',12,3,2,9]],
  contratos:[['a-vera','Vera Lúcia',6,6,.6,5],['a-tom','Tomás Ferraz',15,9,1.5,3],['a-sara','Sara Pinto',29,11,1,7],['a-ivo','Ivo Cardoso',48,8,.4,5],['a-gil','Gil Soares',55,10,.9,3]],
  atendimento:[6,7,2,2,3,3,28.6,5,3,20]}});

// ---------------------------------------------------------------- contas (as da API)
const escalar=(v,f)=>Math.round(v*f);
function fatores({dias=30,categoria=null}){const p=dias/30,c=categoria?FATOR_CATEGORIA[categoria]??1:1;return {p,c,f:p*c};}
function numero(valor,anterior,{formato='percentual',sentido='maior',dica=''}={}){
 return {valor,anterior,variacao:valor==null||anterior==null?null:r1(valor-anterior),formato,sentido,meta:null,status:null,dica};
}
const antes=(anterior,formato)=>anterior==null?'':' Antes: '+(formato==='percentual'?br(anterior)+'%':formato==='pontos'?(anterior>0?'+':'')+br(anterior)+' pts':br(anterior)+(formato==='aulas'?' aulas':formato==='dias'?' dias':''))+'.';
const pequena=(n,min,um,varios)=>'Amostra pequena: '+n+' de '+plural(min,um,varios)+'.';
export function destaque(v,ref,formato,sentido){
 if(v==null||ref==null)return null;const d=v-ref;
 const foge=formato==='percentual'||formato==='pontos'?Math.abs(d)>=10:ref!==0&&Math.abs(d)/Math.abs(ref)>=.25;
 if(!foge)return null;return (sentido==='maior'?d>0:d<0)?'melhor':'pior';
}

// As contagens escaladas de uma unidade (provas pelo período e pela categoria; a teórica só pelo período).
function contagens(id,filtro){
 const {p,f}=fatores(filtro),b=RESULTADO[id];
 const pr=b.pratica.map(v=>escalar(v,f)),te=b.teorica.map(v=>escalar(v,filtro.categoria?p*.9:p));
 const cu=[escalar(b.custo[0],f),escalar(b.custo[1],f),escalar(b.custo[2],f),escalar(b.custo[3],f),escalar(b.custo[4],f)];
 const sa=b.satisfacao.map(v=>escalar(v,f));
 return {pr,te,cu,sa,mediana:b.mediana};
}
function medias(ids,filtro){
 const cs=ids.map(id=>contagens(id,filtro)),soma=(sel,i)=>cs.reduce((t,c)=>t+sel(c)[i],0);
 const com=(sel,i,min)=>cs.filter(c=>sel(c)[i]>=min).length;
 return {pratica:taxa(soma(c=>c.pr,0),soma(c=>c.pr,1)),praticaAntes:taxa(soma(c=>c.pr,2),soma(c=>c.pr,3)),
  teorica:taxa(soma(c=>c.te,0),soma(c=>c.te,1)),teoricaAntes:taxa(soma(c=>c.te,2),soma(c=>c.te,3)),
  custo:soma(c=>c.cu,1)?r1(soma(c=>c.cu,0)/soma(c=>c.cu,1)):null,
  satisfacao:soma(c=>c.sa,2)?r1(100*(soma(c=>c.sa,0)-soma(c=>c.sa,1))/soma(c=>c.sa,2)):null,
  comPratica:com(c=>c.pr,1,AMOSTRA.provas),comTeorica:com(c=>c.te,1,AMOSTRA.provas),comCusto:com(c=>c.cu,1,AMOSTRA.reprovacoes),comSatisfacao:com(c=>c.sa,2,AMOSTRA.alunos)};
}
const ajustada=(a,n,m)=>m==null?taxa(a,n):r1(100*(a+K*m/100)/(n+K));

function taxaAprovacao(prova,[a,n,aA,nA],m,mA,{ajustar=true,rede=null}={}){
 // 14/12/2026 (revisão, como a API): m e mA já passam pela visibilidade; sem elas, a taxa fica bruta (o ajuste revelaria a rede).
 const valor=n<AMOSTRA.provas?null:ajustar?ajustada(a,n,m):taxa(a,n),anterior=nA<AMOSTRA.provas?null:ajustar?ajustada(aA,nA,mA):taxa(aA,nA);
 const bruta=n<AMOSTRA.provas?null:taxa(a,n);
 const dica=n<AMOSTRA.provas?pequena(n,AMOSTRA.provas,'prova','provas')
  :a+' de '+plural(n,'aluno aprovado','alunos aprovados')+' na 1ª prova '+prova+' feita (bruta '+br(bruta)+'%).'+(!ajustar?'':m!=null?' Ajustada pela média da rede ('+br(m)+'%).':' Sem ajuste: a rede tem menos de 3 unidades com amostra.')+antes(anterior,'percentual');
 return {...numero(valor,anterior,{dica}),bruta,n,amostraMinima:AMOSTRA.provas,rede};
}
function custoDe([aulas,n,abertas,aulasA,nA],{rede=null}={}){
 const valor=n<AMOSTRA.reprovacoes?null:r1(aulas/n),anterior=nA<AMOSTRA.reprovacoes?null:r1(aulasA/nA);
 const dica=n<AMOSTRA.reprovacoes?pequena(n,AMOSTRA.reprovacoes,'reprovação','reprovações')
  :plural(aulas,'aula','aulas')+' entre a reprovação e a próxima prova, em '+plural(n,'reprovação','reprovações')+' ('+abertas+' ainda sem a próxima prova).'+antes(anterior,'aulas');
 return {...numero(valor,anterior,{formato:'aulas',sentido:'menor',dica}),bruta:valor,n,amostraMinima:AMOSTRA.reprovacoes,rede,aulasDepois:aulas,emAberto:abertas};
}
function satisfacaoDe([pro,det,alunos,aval,real,proA,detA,alunosA],{rede=null}={}){
 const valor=alunos<AMOSTRA.alunos?null:r1(100*(pro-det)/alunos),anterior=alunosA<AMOSTRA.alunos?null:r1(100*(proA-detA)/alunosA);
 const dica=alunos<AMOSTRA.alunos?pequena(alunos,AMOSTRA.alunos,'aluno avaliador','alunos avaliadores')
  :br(taxa(pro,alunos))+'% dos alunos com nota ≥ 4,5 e '+br(taxa(det,alunos))+'% com ≤ 2 ('+plural(alunos,'aluno','alunos')+').'+antes(anterior,'pontos');
 return {...numero(valor,anterior,{formato:'pontos',dica}),bruta:valor,n:alunos,amostraMinima:AMOSTRA.alunos,rede,
  promotores:valor==null?null:taxa(pro,alunos),detratores:valor==null?null:taxa(det,alunos),taxaResposta:real?taxa(Math.min(aval,real),real):null};
}
function resultadoDe(ids,filtro,m,{ajustar=true,verRede=false}={}){
 const cs=ids.map(id=>contagens(id,filtro)),soma=sel=>sel(cs[0]).map((_,i)=>cs.reduce((t,c)=>t+sel(c)[i],0));
 const visivel=(v,com)=>verRede||com>=MINIMO_UNIDADES?v:null,mostrar=(v,com)=>!ajustar?null:visivel(v,com);
 const pr=soma(c=>c.pr),te=soma(c=>c.te),cu=soma(c=>c.cu),sa=soma(c=>c.sa);
 const med=cs.length===1?cs[0].mediana:[r1(cs.reduce((t,c)=>t+c.mediana[0],0)/cs.length),r1(cs.reduce((t,c)=>t+c.mediana[1],0)/cs.length)];
 return {pratica:taxaAprovacao('prática',pr,visivel(m.pratica,m.comPratica),visivel(m.praticaAntes,m.comPratica),{ajustar,rede:mostrar(m.pratica,m.comPratica)}),
  teorica:taxaAprovacao('teórica',te,visivel(m.teorica,m.comTeorica),visivel(m.teoricaAntes,m.comTeorica),{ajustar,rede:mostrar(m.teorica,m.comTeorica)}),
  medianaAulasAtePratica:numero(med[0],med[1],{formato:'aulas',sentido:'menor',dica:'Metade dos alunos fez a 1ª prova prática com até '+br(med[0])+' aulas ('+plural(pr[1],'prova','provas')+').'+antes(med[1],'aulas')}),
  custoReprovacao:custoDe(cu,{rede:mostrar(m.custo,m.comCusto)}),satisfacao:satisfacaoDe(sa,{rede:mostrar(m.satisfacao,m.comSatisfacao)})};
}
function instrutorDe(row,filtro,unidades){
 const [id,nome,unidade,n0,s0,a0,mediana,rep0,custo,alunos0,liq,delta]=row,{f}=fatores(filtro),c=contagens(unidade,filtro);
 const n=escalar(n0,f),peso=r1(s0*f),aprov=a0*f,prior=c.pr[1]?c.pr[0]/c.pr[1]:0,rep=escalar(rep0,f),alunos=escalar(alunos0,f);
 const valor=n<AMOSTRA.provas||peso<=0?null:r1(100*(aprov+K*prior)/(peso+K)),bruta=valor==null?null:r1(100*aprov/peso);
 const anterior=valor==null||delta==null?null:r1(valor-delta);
 const aprovacao={...numero(valor,anterior,{dica:valor==null?pequena(n,AMOSTRA.provas,'prova','provas')
  :plural(n,'aluno','alunos')+' com aulas dele antes da 1ª prova prática (peso '+br(peso)+'). Bruta '+br(bruta)+'%; ajustada pela média da unidade ('+br(r1(100*prior))+'%).'+antes(anterior,'percentual')}),
  bruta,n,amostraMinima:AMOSTRA.provas,rede:null};
 const custoV=rep<AMOSTRA.reprovacoes||custo==null?null:custo;
 const custoReprovacao={...numero(custoV,null,{formato:'aulas',sentido:'menor',dica:custoV==null?pequena(rep,AMOSTRA.reprovacoes,'reprovação','reprovações'):'Aulas entre a reprovação e a próxima prova, pelo peso dele em '+plural(rep,'reprovação','reprovações')+'.'}),
  bruta:custoV,n:rep,amostraMinima:AMOSTRA.reprovacoes,rede:null};
 const satV=alunos<AMOSTRA.alunos?null:liq;
 const satisfacao={...numero(satV,null,{formato:'pontos',dica:satV==null?pequena(alunos,AMOSTRA.alunos,'aluno avaliador','alunos avaliadores'):'Satisfação líquida dos alunos dele ('+plural(alunos,'aluno','alunos')+').'}),
  bruta:satV,n:alunos,amostraMinima:AMOSTRA.alunos,rede:null,promotores:null,detratores:null,taxaResposta:null};
 return {id,nome,unidadeId:unidade,unidade:unidades.find(u=>u.id===unidade)?.nome||'',posicao:null,aprovacao,peso,medianaAulas:mediana,medianaAulasUnidade:c.mediana[0],custoReprovacao,satisfacao};
}
// A ordem da API: a maior aprovação primeiro; empate pelo maior n e pelo nome; sem amostra no fim, sem posição.
function ordenar(itens,valor,n,nome){
 const com=itens.filter(i=>valor(i)!=null).sort((a,b)=>valor(b)-valor(a)||n(b)-n(a)||nome(a).localeCompare(nome(b),'pt-BR'));
 const sem=itens.filter(i=>valor(i)==null).sort((a,b)=>n(b)-n(a)||nome(a).localeCompare(nome(b),'pt-BR'));
 return [...com.map((i,k)=>({item:i,posicao:k+1})),...sem.map(i=>({item:i,posicao:null}))];
}
// 14/12/2026 (revisão, como a API): na rede inteira (Master sem unidade), sem posição: nunca entre unidades.
function ranking(ids,filtro,unidades,{comPosicao=true}={}){
 const itens=ordenar(INSTRUTORES.filter(r=>ids.includes(r[2])).map(r=>instrutorDe(r,filtro,unidades)),i=>i.aprovacao.valor,i=>i.aprovacao.n,i=>i.nome).map(x=>({...x.item,posicao:comPosicao?x.posicao:null}));
 return {total:itens.length,semAmostra:itens.filter(i=>i.aprovacao.valor==null).length,itens};
}

const COLUNAS_RESULTADO=Object.freeze([
 {chave:'aprovacaoPratica',rotulo:'1ª prática',formato:'percentual',sentido:'maior',meta:null,dica:'Aprovados na 1ª prova prática feita, ajustada pela média da rede. Ao lado, a bruta e o n.',amostraMinima:8},
 {chave:'aprovacaoTeorica',rotulo:'1ª teórica',formato:'percentual',sentido:'maior',meta:null,dica:'Aprovados na 1ª prova teórica feita, ajustada pela média da rede.',amostraMinima:8},
 {chave:'aulasAtePratica',rotulo:'Aulas até a prova',formato:'aulas',sentido:'menor',meta:null,dica:'Mediana de aulas realizadas até a 1ª prova prática.',amostraMinima:null},
 {chave:'custoReprovacao',rotulo:'Custo da reprovação',formato:'aulas',sentido:'menor',meta:null,dica:'Aulas entre a reprovação e a próxima prova, por reprovação.',amostraMinima:8},
 {chave:'satisfacaoLiquida',rotulo:'Satisfação líquida',formato:'pontos',sentido:'maior',meta:null,dica:'% de alunos com nota ≥ 4,5 menos % com nota ≤ 2.',amostraMinima:15}]);
const celula=(t,ref,coluna,comDestaque)=>({valor:t.valor,destaque:comDestaque?destaque(t.valor,ref,coluna.formato,coluna.sentido):null,anterior:t.anterior,variacao:t.variacao,n:t.n??null,bruta:t.bruta??null,dica:t.dica});

function placarResultado(unidades,filtro,m,rede){
 const ref={aprovacaoPratica:m.pratica,aprovacaoTeorica:m.teorica,aulasAtePratica:rede.medianaAulasAtePratica.valor,custoReprovacao:m.custo,satisfacaoLiquida:m.satisfacao};
 const celulas=(r,d)=>Object.fromEntries(COLUNAS_RESULTADO.map(c=>[c.chave,celula({aprovacaoPratica:r.pratica,aprovacaoTeorica:r.teorica,aulasAtePratica:r.medianaAulasAtePratica,custoReprovacao:r.custoReprovacao,satisfacaoLiquida:r.satisfacao}[c.chave],ref[c.chave],c,d)]));
 const linhas=ordenar(unidades.map(u=>({u,r:resultadoDe([u.id],filtro,m,{verRede:true})})),x=>x.r.pratica.valor,x=>x.r.pratica.n,x=>x.u.nome)
  .map(({item,posicao})=>({unidadeId:item.u.id,unidade:item.u.nome,celulas:celulas(item.r,true),posicao}));
 return {colunas:COLUNAS_RESULTADO.map(c=>({...c})),linhas,rede:{unidadeId:null,unidade:'Rede',celulas:celulas(rede,false),posicao:null}};
}

// Escopo da API: a Gerência só as dela (outra = 403, sem placar); o Master, a rede (sem unidadeId) ou a escolhida.
function escopo({unidadeId}={},{nivel=2,unidades}){
 const opcoes=(unidades||UNIDADES_REDE).map(u=>({...u}));
 if(nivel<2)throw new Error('Somente a gerência acessa estes indicadores.');
 if(unidadeId){const u=opcoes.find(x=>x.id===unidadeId);if(!u)throw new Error(MENSAGEM_FORA_DO_NEGOCIO);return {opcoes,unidade:u};}
 return {opcoes,unidade:nivel===3?null:opcoes[0]};
}
const periodo=dias=>{const ate=somarDias(hojeBrasil(),-1);return {de:somarDias(ate,-(dias-1)),ate};};

// GET indicadores/aprovacao. op: {nivel (2 Gerência, 3 Master), unidades (as que ela grava; o Master, todas)}.
export function indicadoresAprovacaoLocal({dias=30,categoria=null,unidadeId}={},op={}){
 const filtro={dias:Number(dias)||30,categoria:categoria?Number(categoria):null},{opcoes,unidade}=escopo({unidadeId},op),todas=UNIDADES_REDE.map(u=>u.id);
 const m=medias(todas,filtro),master=op.nivel===3,{de,ate}=periodo(filtro.dias);
 if(unidade)return {unidadeId:unidade.id,unidade:unidade.nome,unidades:opcoes,dias:filtro.dias,de,ate,categoria:filtro.categoria,
  resumo:resultadoDe([unidade.id],filtro,m,{verRede:master}),porUnidade:null,instrutores:ranking([unidade.id],filtro,UNIDADES_REDE)};
 const ids=opcoes.map(u=>u.id),rede=resultadoDe(ids,filtro,m,{ajustar:false});
 return {unidadeId:null,unidade:null,unidades:opcoes,dias:filtro.dias,de,ate,categoria:filtro.categoria,resumo:rede,
  porUnidade:placarResultado(opcoes,filtro,m,rede),instrutores:ranking(ids,filtro,UNIDADES_REDE,{comPosicao:false})};
}

// ---------------------------------------------------------------- negócio
const FAIXAS=['ate2h','de2a24h','mais24h','semAtendimento'];
function conversaoDe(ids,filtro){
 const {p}=fatores(filtro),s=i=>ids.reduce((t,id)=>t+escalar(NEGOCIO[id].conversao[i],p),0);
 const [n,c,vendidas,andamento,nA,cA]=[0,1,2,3,4,5].map(s),valor=n<AMOSTRA.pedidos?null:taxa(c,n),anterior=nA<AMOSTRA.pedidos?null:taxa(cA,nA);
 const faixas=FAIXAS.map((f,i)=>{const pe=ids.reduce((t,id)=>t+escalar(NEGOCIO[id].faixas[i][0],p),0),cv=ids.reduce((t,id)=>t+escalar(NEGOCIO[id].faixas[i][1],p),0);return {faixa:f,pedidos:pe,convertidos:cv,taxa:pe<AMOSTRA.pedidos?null:taxa(cv,pe)};});
 const dica=(valor==null?pequena(n,AMOSTRA.pedidos,'pedido','pedidos'):c+' de '+plural(n,'pedido decidido virou','pedidos decididos viraram')+' compra em até 14 dias do atendimento ('+plural(vendidas,'aula vendida','aulas vendidas')+').')
  +' '+plural(andamento,'pedido em andamento','pedidos em andamento')+'. O pedido não tem categoria.'+antes(anterior,'percentual');
 return {...numero(valor,anterior,{dica}),bruta:valor,n,amostraMinima:AMOSTRA.pedidos,rede:null,convertidos:c,aulasVendidas:vendidas,emAndamento:andamento,porTempoDeRetorno:faixas};
}
function pessoaDe([usuarioId,nome,atendidos,convertidos,vendidas,mediana,marcados],p,{verMarcados=true}={}){
 const n=escalar(atendidos,p),c=escalar(convertidos,p),v=escalar(vendidas,p),valor=n<AMOSTRA.pedidos?null:taxa(c,n);
 return {usuarioId,nome,conversao:{...numero(valor,null,{dica:valor==null?pequena(n,AMOSTRA.pedidos,'pedido','pedidos'):c+' de '+plural(n,'pedido atendido virou','pedidos atendidos viraram')+' compra depois do atendimento ('+plural(v,'aula vendida','aulas vendidas')+').'}),
  bruta:valor,n,amostraMinima:AMOSTRA.pedidos,rede:null},atendidos:n,convertidos:c,aulasVendidas:v,medianaHorasUteisRetorno:mediana,marcadosDepoisDaVenda:verMarcados&&n>=AMOSTRA.pedidos?marcados:null};
}
function abonoDe(ids,filtro){
 const {f}=fatores(filtro),s=i=>ids.reduce((t,id)=>t+escalar(NEGOCIO[id].abono[i],f),0);
 const [canc,cort,outro,atest,real,totalA,realA]=[0,1,2,3,4,5,6].map(s),valor=real<AMOSTRA.aulas?null:taxa(canc+cort,real),anterior=realA<AMOSTRA.aulas?null:taxa(totalA,realA);
 const dica=valor==null?pequena(real,AMOSTRA.aulas,'aula realizada','aulas realizadas')
  :plural(canc,'cancelamento abonado','cancelamentos abonados')+' sem lastro ('+outro+' com "outro motivo") e '+plural(cort,'cortesia','cortesias')+' em '+plural(real,'aula realizada','aulas realizadas')+'. À parte: '+plural(atest,'atestado','atestados')+' com o crédito devolvido.'+antes(anterior,'percentual');
 return {...numero(valor,anterior,{sentido:'menor',dica}),bruta:valor,n:real,amostraMinima:AMOSTRA.aulas,rede:null,cancelamentos:canc,cortesias:cort,outroAdministrativo:outro,atestados:atest,realizadas:real};
}
function contratosDe(ids){
 const itens=ids.flatMap(id=>NEGOCIO[id].contratos).map(([alunoId,nome,vence,saldo,semanal,sobra])=>{
  const em=dia(vence,'00:00'),usa=Math.max(0,saldo-sobra);
  return {alunoId,titulo:nome,detalhe:'Vence '+dm(em)+' · sobra '+plural(sobra,'aula','aulas'),em,vencido:vence<=15,saldo,ritmoSemanal:semanal,sobra,
   dica:'Saldo de '+plural(saldo,'aula','aulas')+'; no ritmo dos últimos 30 dias ('+br(semanal)+' '+(semanal===1?'aula':'aulas')+' por semana) usa '+plural(usa,'aula','aulas')+' até '+dm(em)+'.'};
 }).sort((a,b)=>a.em.localeCompare(b.em)||b.sobra-a.sobra);
 return {total:itens.length,maisAntigoEm:itens[0]?.em??null,itens:itens.slice(0,3)};
}
function atendimentoDe(ids){
 const s=i=>ids.reduce((t,id)=>t+NEGOCIO[id].atendimento[i],0),max=i=>Math.max(0,...ids.map(id=>NEGOCIO[id].atendimento[i]));
 const atrasados=ids.reduce((t,id)=>t+Math.round(NEGOCIO[id].atendimento[6]*NEGOCIO[id].atendimento[1]/100),0),itens=s(1);
 const atrasadosA=ids.reduce((t,id)=>t+Math.round(NEGOCIO[id].atendimento[9]*NEGOCIO[id].atendimento[1]/100),0);
 const [alunos,cad,lib,ped,alunosA]=[s(0),s(2),s(3),s(4),s(7)],idade=itens?max(5):null,idadeA=max(8),acima=taxa(atrasados,itens),acimaA=taxa(atrasadosA,itens);
 return {alunos:numero(alunos,alunosA,{formato:'numero',sentido:'menor',dica:plural(cad,'cadastro a validar','cadastros a validar')+', '+plural(lib,'liberação pedida','liberações pedidas')+' e '+plural(ped,'pedido de mais aulas aberto','pedidos de mais aulas abertos')+'.'+antes(alunosA,'numero')}),
  itens,cadastros:cad,liberacoes:lib,pedidosMaisAulas:ped,maisAntigoEm:idade==null?null:dia(-idade,'08:00'),
  idadeMaisAntigo:numero(idade,idadeA,{formato:'dias',sentido:'menor',dica:(idade==null?'Nada em aberto.':'O item mais antigo está aberto desde '+dm(dia(-idade))+' 08:00.')+antes(idadeA,'dias')}),
  acimaDe2DiasUteis:numero(acima,acimaA,{sentido:'menor',dica:'Itens abertos há 2 dias úteis (48 h úteis) ou mais. A situação inativa é a de hoje.'+antes(acimaA,'percentual')})};
}
const COLUNAS_NEGOCIO=Object.freeze([
 {chave:'conversaoMaisAulas',rotulo:'Conversão de mais aulas',formato:'percentual',sentido:'maior',meta:null,dica:'Pedidos de mais aulas que viraram compra em até 14 dias do atendimento.',amostraMinima:10},
 {chave:'taxaAbono',rotulo:'Aula sem receita',formato:'percentual',sentido:'menor',meta:null,dica:'Cancelamentos abonados sem lastro e cortesias ÷ aulas realizadas.',amostraMinima:20},
 {chave:'contratosVencendo',rotulo:'Contratos vencendo',formato:'numero',sentido:'menor',meta:null,dica:'Alunos com contrato vencendo em até 60 dias e saldo que o ritmo atual não usa.',amostraMinima:null},
 {chave:'alunosEsperando',rotulo:'Alunos esperando',formato:'numero',sentido:'menor',meta:null,dica:'Alunos prontos esperando a equipe (cadastro, liberação ou pedido de mais aulas).',amostraMinima:null},
 {chave:'idadeMaisAntigo',rotulo:'Mais antigo',formato:'dias',sentido:'menor',meta:null,dica:'Dias desde o item mais antigo em aberto.',amostraMinima:null},
 {chave:'acimaDe2DiasUteis',rotulo:'Acima de 2 dias úteis',formato:'percentual',sentido:'menor',meta:null,dica:'Itens em aberto há 48 horas úteis ou mais.',amostraMinima:null}]);
function placarNegocio(unidades,filtro){
 const dados=id=>{const c=conversaoDe([id],filtro),a=abonoDe([id],filtro),k=contratosDe([id]),at=atendimentoDe([id]);
  return {conversaoMaisAulas:c,taxaAbono:a,contratosVencendo:{...numero(k.total,null,{formato:'numero',sentido:'menor',dica:plural(k.total,'aluno','alunos')+' com saldo que o ritmo atual não usa até o vencimento.'}),n:null,bruta:null},
   alunosEsperando:at.alunos,idadeMaisAntigo:at.idadeMaisAntigo,acimaDe2DiasUteis:at.acimaDe2DiasUteis};};
 const ids=unidades.map(u=>u.id),rede=(()=>{const c=conversaoDe(ids,filtro),a=abonoDe(ids,filtro),k=contratosDe(ids),at=atendimentoDe(ids);
  return {conversaoMaisAulas:c,taxaAbono:a,contratosVencendo:numero(k.total,null,{formato:'numero',sentido:'menor'}),alunosEsperando:at.alunos,idadeMaisAntigo:at.idadeMaisAntigo,acimaDe2DiasUteis:at.acimaDe2DiasUteis};})();
 const porUnidade=Object.fromEntries(ids.map(id=>[id,dados(id)])),media=chave=>ids.length?r1(ids.reduce((t,id)=>t+(porUnidade[id][chave].valor??0),0)/ids.length):null;
 const ref={conversaoMaisAulas:rede.conversaoMaisAulas.valor,taxaAbono:rede.taxaAbono.valor,contratosVencendo:media('contratosVencendo'),alunosEsperando:media('alunosEsperando'),
  idadeMaisAntigo:media('idadeMaisAntigo'),acimaDe2DiasUteis:rede.acimaDe2DiasUteis.valor};
 const celulas=(d,comDestaque)=>Object.fromEntries(COLUNAS_NEGOCIO.map(c=>[c.chave,celula(d[c.chave],ref[c.chave],c,comDestaque)]));
 return {colunas:COLUNAS_NEGOCIO.map(c=>({...c})),linhas:unidades.map(u=>({unidadeId:u.id,unidade:u.nome,celulas:celulas(porUnidade[u.id],true),posicao:null})),
  rede:{unidadeId:null,unidade:'Rede',celulas:celulas(rede,false),posicao:null}};
}

// GET indicadores/negocio. Mesmo escopo da aprovação; a Gerência nunca recebe a média da rede.
export function indicadoresNegocioLocal({dias=30,categoria=null,unidadeId}={},op={}){
 const filtro={dias:Number(dias)||30,categoria:categoria?Number(categoria):null},{opcoes,unidade}=escopo({unidadeId},op),{de,ate}=periodo(filtro.dias);
 const ids=unidade?[unidade.id]:opcoes.map(u=>u.id),{p}=fatores(filtro),master=op.nivel===3;
 const pessoas=ids.flatMap(id=>NEGOCIO[id].pessoas).filter(x=>!master||x[0]!=null).map(x=>pessoaDe(x,p))
  .sort((a,b)=>Number(a.usuarioId==null)-Number(b.usuarioId==null)||a.nome.localeCompare(b.nome,'pt-BR'));
 const {f}=fatores(filtro);
 const quem=ids.flatMap(id=>NEGOCIO[id].quemDecidiu).filter(x=>!master||x[0]!=null).map(([usuarioId,nome,c,co,at,o])=>({usuarioId,nome,cancelamentos:escalar(c,f),cortesias:escalar(co,f),atestados:escalar(at,f),outroAdministrativo:escalar(o,f)}))
  .sort((a,b)=>Number(a.usuarioId==null)-Number(b.usuarioId==null)||a.nome.localeCompare(b.nome,'pt-BR'));
 const abono=abonoDe(ids,filtro);
 return {unidadeId:unidade?.id??null,unidade:unidade?.nome??null,unidades:opcoes,dias:filtro.dias,de,ate,categoria:filtro.categoria,
  conversao:conversaoDe(ids,filtro),conversaoPorPessoa:pessoas,abono,abonoPorPessoa:quem,contratosVencendo:contratosDe(ids),atendimento:atendimentoDe(ids),
  porUnidade:unidade?null:placarNegocio(opcoes,filtro)};
}

// Recepção (GET indicadores/recepcao, campos novos): os contratos vencendo das unidades dela e a própria conversão (sem
// colegas, sem a taxa da unidade e sem a % marcada depois da venda).
export function contratosVencendoLocal(ids=['u-cobilandia','u-santa-rita']){return contratosDe(ids);}
export function minhaConversaoLocal(){return pessoaDe(['lab-operador','Laboratório',12,6,72,1.5,null],1,{verMarcados:false});}

// Instrutor (GET indicadores/instrutor/me): a aprovação dele em 90 dias (AprovacaoInstrutorReadDto). semProvas: o
// instrutor sem nenhuma prova com peso (o "—" com a dica).
export function aprovacaoInstrutorLocal({semProvas=false}={}){
 if(semProvas)return {...numero(null,null,{dica:pequena(0,AMOSTRA.provas,'prova','provas')+' Nos últimos 90 dias.'}),bruta:null,n:0,amostraMinima:AMOSTRA.provas,rede:null,peso:0,medianaAulas:null,medianaAulasUnidade:null,dias:90};
 return {...numero(77.4,72.1,{dica:'Alunos seus aprovados na 1ª prova prática feita nos últimos 90 dias, pelo peso das suas aulas (11 alunos). Mediana de 19 aulas até a prova; a da unidade, 21 aulas. Antes: 72,1%.'}),
  bruta:85.1,n:11,amostraMinima:AMOSTRA.provas,rede:null,peso:7.4,medianaAulas:19,medianaAulasUnidade:21,dias:90};
}
