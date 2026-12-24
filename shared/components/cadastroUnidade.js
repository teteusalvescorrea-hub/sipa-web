// 18/11/2026 (tarefa 19): o Master cadastra a unidade nova e escolhe os instrutores e os veículos que passam a atender
// nela, mantendo ou não a unidade atual do instrutor (o veículo tem uma unidade só). Também abre só a realocação, para
// uma unidade que já existe. A API faz a realocação inteira ou nada (aula futura na unidade que o instrutor deixa: recusa).
import {el,botao,campo,entrada,select,modal} from '../../nivel-1-operador/js/components/uiOperador.js';
import {criarMultiSelecao} from './multiSelecao.js';
import {nomeUnidadeInstitucional} from '../js/catalogoUnidades.js';

const ordemNome=(a,b)=>String(a.nome||'').localeCompare(String(b.nome||''),'pt-BR');
const nomeDaUnidade=k=>k?nomeUnidadeInstitucional(k).replace(/^Unidade /,''):'sem unidade fixa';

export function opcoesRealocacao(recursos=[],unidadeDestino=''){
 const instrutores=recursos.filter(r=>r.tipo==='Instrutores'&&r.ativo!==false&&!r.compartilhado).sort(ordemNome)
  .filter(r=>!unidadeDestino||r.unidade!==unidadeDestino).map(r=>[r.id,r.nome+' · hoje: '+nomeDaUnidade(r.unidade)]);
 // Só os veículos da autoescola (veiculos/da-autoescola, daAutoescola): o do instrutor que entra só pelo vínculo (dele ou
 // de outra autoescola) a API recusa, e a realocação é tudo ou nada.
 const veiculos=recursos.filter(r=>r.tipo==='Veículos'&&r.ativo!==false&&(r.origem!=='api'||r.daAutoescola)).sort(ordemNome)
  .filter(r=>{const atual=r.unidadeAdministrativa??r.unidade;return !unidadeDestino||atual!==unidadeDestino;})
  .map(r=>[r.id,r.nome+(r.placa&&!String(r.nome).includes(r.placa)?' · '+r.placa:'')+' · hoje: '+nomeDaUnidade(r.unidadeAdministrativa??r.unidade)]);
 return {instrutores,veiculos};
}

// unidade: [chave, nome] da unidade existente (só a realocação) ou null (cadastro novo).
export function abrirCadastroUnidade(raiz,servico,recursos,{unidade=null,aoConcluir}={}){
 const nova=!unidade,d=modal(raiz,nova?'Cadastrar unidade':'Realocar para '+unidade[1],'opCadastroUnidade');d.classList.add('op-instrutor-form-dialog');
 const f=el('form',undefined,'op-instrutor-form');f.dataset.opCadastroUnidadeForm='';
 const grade=el('div',undefined,'op-instrutor-fields');
 const nome=entrada('text'),cep=entrada('text'),logradouro=entrada('text'),numero=entrada('text'),complemento=entrada('text'),bairro=entrada('text'),cidade=select([['','Carregando cidades…']]),pontoCarro=entrada('checkbox');
 if(nova){
  for(const [k,c] of Object.entries({nome,cep,logradouro,numero,complemento,bairro,cidade})){c.name=k;c.required=k!=='complemento';}
  nome.maxLength=100;nome.placeholder='Ex.: Praia da Costa';cep.maxLength=9;cep.inputMode='numeric';cep.placeholder='29100-000';logradouro.maxLength=200;numero.maxLength=20;complemento.maxLength=100;bairro.maxLength=100;
  cep.addEventListener('input',()=>{const n=cep.value.replace(/\D/g,'').slice(0,8);cep.value=n.length>5?n.slice(0,5)+'-'+n.slice(5):n;});
  grade.append(campo('Nome da unidade',nome),campo('CEP',cep),campo('Logradouro',logradouro),campo('Número',numero),campo('Complemento (opcional)',complemento),campo('Bairro',bairro),campo('Cidade',cidade));
  // 04/12/2026 (ponta solta): sem ponto de encontro de carro, o aluno de carro da unidade não agenda. Marcado, a unidade
  // já nasce com ele no endereço dela; os outros pontos (e a troca de endereço) ficam em Ações > Pontos de encontro.
  pontoCarro.checked=true;pontoCarro.name='pontoCarroNaUnidade';pontoCarro.dataset.opPontoCarroUnidade='';
  const pontoCampo=el('label',undefined,'op-checkbox-line op-campo-linha-inteira');pontoCampo.append(pontoCarro,document.createTextNode(' Ponto de encontro de carro no endereço da unidade'));grade.append(pontoCampo);
  servico.cidadesUnidade?.().then(l=>{cidade.replaceChildren(...[['','Selecione a cidade'],...l.map(c=>[String(c.id),c.nome+(c.uf?' – '+c.uf:'')])].map(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;return o;}));
   const vv=l.find(c=>/vila velha/i.test(c.nome));if(vv)cidade.value=String(vv.id);}).catch(()=>{cidade.replaceChildren(new Option('Não foi possível carregar as cidades',''));});
 }
 const {instrutores,veiculos}=opcoesRealocacao(recursos,unidade?.[0]||'');
 const selInstrutores=criarMultiSelecao({opcoes:instrutores,placeholder:instrutores.length?'Nenhum instrutor':'Nenhum instrutor disponível'}),selVeiculos=criarMultiSelecao({opcoes:veiculos,placeholder:veiculos.length?'Nenhum veículo':'Nenhum veículo disponível'});
 selInstrutores.elemento.dataset.opUnidadeInstrutores='';selVeiculos.elemento.dataset.opUnidadeVeiculos='';selInstrutores.desabilitar(!instrutores.length);selVeiculos.desabilitar(!veiculos.length);
 const manter=entrada('checkbox');manter.checked=true;manter.name='manterUnidadeAtual';manter.dataset.opManterUnidade='';
 const manterCampo=el('label',undefined,'op-checkbox-line');manterCampo.append(manter,document.createTextNode(' Manter a unidade atual dos instrutores (atendem nas duas)'));
 const justificativa=el('textarea');justificativa.name='justificativa';justificativa.rows=2;justificativa.maxLength=500;
 const linha=(rotulo,controle)=>{const c=campo(rotulo,controle);c.classList.add('op-campo-linha-inteira');return c;};
 grade.append(linha('Instrutores que passam a atender nesta unidade',selInstrutores.elemento),manterCampo,linha('Veículos que passam para esta unidade',selVeiculos.elemento),linha('Observação (opcional)',justificativa));
 manterCampo.classList.add('op-campo-linha-inteira');
 const ajuda=el('p',nova?'Outros pontos de encontro ficam em Ações > Pontos de encontro. Sem marcar "manter", o instrutor passa a atender só aqui (com aula futura na unidade atual, a troca é recusada).':'Sem marcar "manter", o instrutor passa a atender só aqui (com aula futura na unidade atual, a troca é recusada). O veículo passa para esta unidade.','op-help');
 const erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');
 const salvar=el('button',nova?'Cadastrar unidade':'Realocar','op-button op-button-primary');salvar.type='submit';
 const acoes=el('div',undefined,'op-dialog-actions');acoes.append(botao('Cancelar',()=>d.close()),salvar);
 f.append(grade,ajuda,erro,acoes);d.append(f);d.addEventListener('close',()=>d.remove(),{once:true});
 let ocupado=false,criada=null;
 f.onsubmit=async e=>{e.preventDefault();if(ocupado||!f.reportValidity())return;
  const escolhidos={instrutores:selInstrutores.valores(),veiculos:selVeiculos.valores(),manter:manter.checked,justificativa:justificativa.value};
  if(!nova&&!escolhidos.instrutores.length&&!escolhidos.veiculos.length){erro.textContent='Escolha ao menos um instrutor ou um veículo.';return;}
  if(nova&&cep.value.replace(/\D/g,'').length!==8){erro.textContent='Informe o CEP com 8 números.';cep.focus();return;}
  ocupado=true;salvar.disabled=true;erro.textContent='';
  try{
   if(nova&&!criada)criada=await servico.cadastrarUnidade({nome:nome.value,cep:cep.value,logradouro:logradouro.value,numero:numero.value,complemento:complemento.value,bairro:bairro.value,cidadeId:cidade.value,pontoCarroNaUnidade:pontoCarro.checked});
   const destino=nova?criada:unidade[0];
   if(escolhidos.instrutores.length||escolhidos.veiculos.length){
    try{await servico.realocarNaUnidade(destino,escolhidos);}
    catch(x){if(nova){erro.textContent='A unidade foi cadastrada, mas a realocação não foi feita: '+(x?.message||'tente de novo.')+' Ajuste e clique em Realocar.';salvar.textContent='Realocar';
      for(const c of [nome,cep,logradouro,numero,complemento,bairro,cidade,pontoCarro])c.disabled=true;return;}throw x;}}
   d.close();await aoConcluir?.({nova,escolhidos});
  }catch(x){erro.textContent=x?.message||'Não foi possível concluir agora.';}
  finally{ocupado=false;salvar.disabled=false;}};
 d.showModal();(nova?nome:selInstrutores.botao).focus();return d;
}
