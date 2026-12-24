// 04/12/2026 (ponta solta da tarefa 19): os pontos de encontro da unidade, pelo menu de Ações da unidade (Master). A unidade
// nova nasce sem ponto (ou só com o de carro no endereço dela, se o cadastro marcou): sem o de carro, o aluno de carro
// da unidade não agenda, porque a API procura o ponto da unidade da aula. Moto e ônibus têm ponto único na autoescola (a
// API usa o do Centro de Vila Velha e o de Cobilândia e ignora o de outra unidade): só essas unidades oferecem a categoria.
// O endereço de um ponto não muda: "Trocar endereço" cria o ponto novo no mesmo dia e passa as aulas futuras para ele.
import {el,botao,campo,entrada,select,modal} from '../../nivel-1-operador/js/components/uiOperador.js';
import {menuAcoes} from './menuAcoes.js';
import {confirmarAcao} from './confirmarAcao.js';

export const NOMES_CATEGORIA_PONTO=Object.freeze({A:'Moto',B:'Carro',D:'Ônibus'});
export const DIAS_PONTO=Object.freeze([['','Todos os dias'],['2','Segunda-feira'],['3','Terça-feira'],['4','Quarta-feira'],['5','Quinta-feira'],['6','Sexta-feira'],['7','Sábado']]);
const UNIDADE_CENTRAL=Object.freeze({A:'Vila Velha',D:'Cobilândia'});
export const AVISO_PONTO_UNICO='Moto e ônibus têm ponto único: moto no Centro de Vila Velha e ônibus em Cobilândia.';
export const AVISO_SEM_CARRO='Sem ponto de encontro de carro: os alunos de carro desta unidade não conseguem agendar.';

// As categorias que a unidade pode ter: carro em todas; moto e ônibus só na unidade do ponto único.
export function categoriasDoPonto(chave){return ['A','B','D'].filter(c=>c==='B'||UNIDADE_CENTRAL[c]===chave);}
const ordem=(a,b)=>String(a.categoria).localeCompare(String(b.categoria))||(a.dia??0)-(b.dia??0);
export const semPontoDeCarro=pontos=>!(pontos||[]).some(p=>p.categoria==='B');
// Só com ponto de carro de um dia (sem o de "Todos os dias"), a API não acha local nos outros dias e a reserva é recusada.
export const AVISO_CARRO_SO_EM_DIAS='O ponto de carro vale só em alguns dias: nos outros, os alunos de carro desta unidade não conseguem agendar. Cadastre um de "Todos os dias".';
export function avisoPontoDeCarro(pontos){const carro=(pontos||[]).filter(p=>p.categoria==='B');return !carro.length?AVISO_SEM_CARRO:carro.some(p=>p.dia==null)?'':AVISO_CARRO_SO_EM_DIAS;}
// Coluna da lista de unidades: as categorias com ponto ("Moto, Carro") ou "Nenhum".
export function resumoPontos(pontos){
 const c=[...new Set((pontos||[]).slice().sort(ordem).map(p=>NOMES_CATEGORIA_PONTO[p.categoria]||p.categoria))];
 return c.length?c.join(', '):'Nenhum';
}

// unidade: [chave, nome]. aoAlterar(texto): depois de cadastrar, trocar ou excluir (a tela relê a lista de unidades).
export function abrirPontosEncontro(raiz,servico,[chave,nomeUnidade],{aoAlterar}={}){
 const d=modal(raiz,'Pontos de encontro · '+String(nomeUnidade||chave).replace(/^Unidade /,''),'opPontosEncontro');d.classList.add('op-pontos-dialog');
 const topo=el('div',undefined,'op-pontos-topo'),contagem=el('p','Carregando…','adm-nota');
 const novo=botao('Novo ponto de encontro',()=>formularioPonto(raiz,servico,chave,null,concluir),'op-button op-button-primary');novo.dataset.opPontoNovo='';
 topo.append(contagem,novo);
 const aviso=el('p',AVISO_SEM_CARRO,'op-pontos-aviso');aviso.setAttribute('role','status');aviso.hidden=true;
 const lista=el('div',undefined,'op-table-scroll op-pontos-lista');
 const erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');
 const acoes=el('div',undefined,'op-dialog-actions');acoes.append(botao('Fechar',()=>d.close()));
 d.append(topo,aviso,lista,el('p',AVISO_PONTO_UNICO,'op-help'),erro,acoes);d.addEventListener('close',()=>d.remove(),{once:true});
 let pontos=[];
 async function concluir(texto){await carregar();await aoAlterar?.(texto);}
 async function carregar(){
  erro.textContent='';let falhou=false;
  try{pontos=[...((await servico.pontosDeEncontro()).get(chave)||[])].sort(ordem);}
  catch(e){pontos=[];falhou=true;erro.textContent=e?.message||'Não foi possível carregar os pontos de encontro.';}
  contagem.textContent=pontos.length+(pontos.length===1?' ponto de encontro':' pontos de encontro');
  // Sem a leitura, nada de aviso de ponto faltando (o erro já aparece).
  const texto=falhou?'':avisoPontoDeCarro(pontos);aviso.textContent=texto;aviso.hidden=!texto;desenhar();
 }
 function desenhar(){
  const t=el('table',undefined,'op-table'),h=el('thead'),hr=el('tr'),b=el('tbody');
  for(const titulo of ['Categoria','Dia','Local','Ações']){const th=el('th',titulo);th.scope='col';hr.append(th);}h.append(hr);
  for(const p of pontos){
   const tr=el('tr'),local=el('div',undefined,'op-pontos-local'),categoria=NOMES_CATEGORIA_PONTO[p.categoria]||p.categoria;tr.dataset.opPonto=p.id;
   local.append(el('strong',p.nome||(p.mesmoEnderecoDaUnidade?'Endereço da unidade':'Ponto de encontro')),el('span',p.endereco||'Endereço não informado'));
   if(p.mapsUrl){const a=el('a','Ver no mapa');a.href=p.mapsUrl;a.target='_blank';a.rel='noopener noreferrer';local.append(a);}
   const {caixa}=menuAcoes(categoria+' · '+p.diaNome,[['Trocar endereço',()=>formularioPonto(raiz,servico,chave,p,concluir)],['Excluir',()=>excluir(p)]]);
   for(const v of [categoria,p.diaNome,local,caixa]){const td=el('td');td.append(v);tr.append(td);}
   b.append(tr);
  }
  if(!pontos.length){const tr=el('tr'),td=el('td','Nenhum ponto de encontro cadastrado.');td.colSpan=4;tr.append(td);b.append(tr);}
  t.append(h,b);lista.replaceChildren(t);
 }
 async function excluir(p){
  const ok=await confirmarAcao('O ponto sai da unidade. Com aula futura nele, a exclusão é recusada: use "Trocar endereço".',
   {titulo:'Excluir ponto de encontro',confirmar:'Excluir',perigo:true,itens:[['Categoria',NOMES_CATEGORIA_PONTO[p.categoria]||p.categoria],['Dia',p.diaNome],['Local',p.endereco||p.nome||'Não informado']]});
  if(!ok)return;
  try{await servico.excluirPontoDeEncontro(chave,p.id);await concluir('Ponto de encontro excluído.');}
  catch(e){erro.textContent=e?.message||'Não foi possível excluir agora.';}
 }
 d.showModal();novo.focus();carregar();return d;
}

// ponto: o ponto a trocar de endereço (null = ponto novo). aoSalvar(texto) depois de gravar.
export function formularioPonto(raiz,servico,chave,ponto,aoSalvar){
 const troca=!!ponto,d=modal(raiz,troca?'Trocar endereço do ponto de encontro':'Novo ponto de encontro','opPontoEncontroForm');d.classList.add('op-instrutor-form-dialog','op-pontos-form');
 const f=el('form',undefined,'op-instrutor-form'),grade=el('div',undefined,'op-instrutor-fields');
 const linha=(rotulo,controle)=>{const c=campo(rotulo,controle);c.classList.add('op-campo-linha-inteira');return c;};
 const categoria=select(categoriasDoPonto(chave).map(c=>[c,NOMES_CATEGORIA_PONTO[c]]),'B'),dia=select(DIAS_PONTO,'');categoria.name='categoria';dia.name='dia';
 if(!troca)grade.append(campo('Categoria',categoria),campo('Dia',dia));
 const usar=entrada('checkbox');usar.name='usarEnderecoDaUnidade';usar.checked=!troca;usar.dataset.opPontoUsarUnidade='';
 const usarCampo=el('label',undefined,'op-checkbox-line op-campo-linha-inteira');usarCampo.append(usar,document.createTextNode(' No endereço da unidade'));
 const cep=entrada('text'),logradouro=entrada('text'),numero=entrada('text'),complemento=entrada('text'),bairro=entrada('text'),cidade=select([['','Carregando cidades…']]);
 for(const [k,c] of Object.entries({cep,logradouro,numero,complemento,bairro,cidade}))c.name=k;
 cep.maxLength=9;cep.inputMode='numeric';cep.placeholder='29100-000';logradouro.maxLength=200;numero.maxLength=20;complemento.maxLength=100;bairro.maxLength=100;
 cep.addEventListener('input',()=>{const n=cep.value.replace(/\D/g,'').slice(0,8);cep.value=n.length>5?n.slice(0,5)+'-'+n.slice(5):n;});
 const camposEndereco=[campo('CEP',cep),campo('Logradouro',logradouro),campo('Número',numero),campo('Complemento (opcional)',complemento),campo('Bairro',bairro),campo('Cidade',cidade)];
 for(const c of camposEndereco)c.dataset.opPontoEndereco='';
 // Na troca, o nome continua (o link, que aponta para o endereço antigo, não).
 const nome=entrada('text',troca?ponto.nome||'':''),link=entrada('url');nome.name='nome';link.name='mapsUrl';nome.maxLength=100;link.maxLength=500;
 nome.placeholder='Ex.: Pátio da Praia';link.placeholder='https://maps.google.com/…';link.pattern='https://.+';link.title='O link do mapa precisa começar com https://.';
 grade.append(usarCampo,...camposEndereco,campo('Nome do local (opcional)',nome),campo('Link do mapa (opcional)',link));
 const motivo=el('textarea');motivo.name='motivo';motivo.rows=2;motivo.maxLength=500;
 if(troca)grade.append(linha('Motivo (opcional)',motivo));
 const mostrarEndereco=()=>{for(const c of camposEndereco){c.hidden=usar.checked;const x=c.querySelector('input,select');x.required=!usar.checked&&x!==complemento;}};
 usar.addEventListener('change',mostrarEndereco);mostrarEndereco();
 servico.cidadesUnidade?.().then(l=>{cidade.replaceChildren(...[['','Selecione a cidade'],...l.map(c=>[String(c.id),c.nome+(c.uf?' – '+c.uf:'')])].map(([v,t])=>new Option(t,v)));
  const vv=l.find(c=>/vila velha/i.test(c.nome));if(vv)cidade.value=String(vv.id);}).catch(()=>{cidade.replaceChildren(new Option('Não foi possível carregar as cidades',''));});
 const ajuda=el('p',troca?(NOMES_CATEGORIA_PONTO[ponto.categoria]||ponto.categoria)+' · '+ponto.diaNome+'. As aulas futuras deste ponto passam para o endereço novo.':'Um ponto por categoria e dia. "Todos os dias" vale quando não há ponto do dia.','op-help');
 const erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');
 const salvar=el('button',troca?'Trocar endereço':'Cadastrar ponto','op-button op-button-primary');salvar.type='submit';
 const acoes=el('div',undefined,'op-dialog-actions');acoes.append(botao('Cancelar',()=>d.close()),salvar);
 f.append(ajuda,grade,erro,acoes);d.append(f);d.addEventListener('close',()=>d.remove(),{once:true});
 let ocupado=false;
 f.onsubmit=async e=>{e.preventDefault();if(ocupado||!f.reportValidity())return;
  if(!usar.checked&&cep.value.replace(/\D/g,'').length!==8){erro.textContent='Informe o CEP com 8 números.';cep.focus();return;}
  const dados={categoria:categoria.value,dia:dia.value,usarEnderecoDaUnidade:usar.checked,cep:cep.value,logradouro:logradouro.value,numero:numero.value,complemento:complemento.value,bairro:bairro.value,cidadeId:cidade.value,nome:nome.value,mapsUrl:link.value,motivo:motivo.value};
  ocupado=true;salvar.disabled=true;erro.textContent='';
  try{
   if(troca)await servico.substituirPontoDeEncontro(chave,ponto.id,dados);else await servico.cadastrarPontoDeEncontro(chave,dados);
   d.close();await aoSalvar?.(troca?'Endereço do ponto de encontro trocado.':'Ponto de encontro cadastrado.');
  }catch(x){erro.textContent=x?.message||'Não foi possível salvar agora.';}
  finally{ocupado=false;salvar.disabled=false;}};
 d.showModal();(troca?usar:categoria).focus();return d;
}
