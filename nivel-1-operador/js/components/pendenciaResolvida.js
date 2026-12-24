// 18/11/2026 (tarefa 17): "Pendência resolvida" no bloco do veículo com defeito (detalhes do veículo e alertas de
// checklist). Pede a observação do que foi feito; a API grava quem e quando, conclui a manutenção aberta, tira os alertas
// do veículo da lista e volta o status a Ativo. Só a Gerência e o Master (a API confere).
import {el,botao,campo,modal} from './uiOperador.js';
import {dataBrasilia,horaBrasilia} from '../../../shared/js/calendario.js';

export const OBSERVACAO_MIN=5,OBSERVACAO_MAX=1000;

// 06/12/2026 (junção com o Matheus): o Administrador de Frotas (nível 3) fica sem o botão, porque a rota da API não é
// da frota (403). Se o João liberar, entra o TambemFrota na rota e sai a conferência do perfil daqui.
export function podeResolverPendencia(servico){return !!servico?.resolverPendencia&&(servico.identidade?.nivel??0)>=2&&servico.identidade?.perfil!=='frota';}

export function textoResolucao(x){
 const em=x?.resolvidoEm||x?.concluidaEm,quem=x?.resolvidoPor||x?.resolvidaPor,obs=x?.resolucao;
 if(!obs&&!x?.resolvidoEm)return '';
 const data=em?dataBrasilia(em)+' às '+horaBrasilia(em):'';
 return 'Pendência resolvida'+(data?' em '+data:'')+(quem?' por '+quem:'')+(obs?': '+obs:'');
}

export function abrirPendenciaResolvida(raiz,servico,{veiculoId,nomeVeiculo},aoConcluir){
 const d=modal(raiz||document.body,'Pendência resolvida','opPendenciaResolvida'),f=el('form',undefined,'op-form-fields'),erro=el('p',undefined,'op-acompanhamento-erro');erro.setAttribute('role','alert');
 const obs=el('textarea');obs.name='observacao';obs.rows=3;obs.required=true;obs.minLength=OBSERVACAO_MIN;obs.maxLength=OBSERVACAO_MAX;obs.placeholder='Ex.: pastilhas de freio trocadas na oficina.';
 const salvar=el('button','Confirmar resolução','op-button op-button-primary');salvar.type='submit';
 const acoes=el('div',undefined,'op-dialog-actions');acoes.append(botao('Cancelar',()=>d.close()),salvar);
 f.append(el('p',(nomeVeiculo?nomeVeiculo+': ':'')+'a manutenção aberta é concluída, os alertas de checklist saem da lista e o veículo volta a Ativo.','op-help'),campo('O que foi feito',obs),erro,acoes);
 d.append(f);d.addEventListener('close',()=>d.remove(),{once:true});
 f.onsubmit=async e=>{e.preventDefault();const texto=obs.value.trim();if(texto.length<OBSERVACAO_MIN){erro.textContent='Descreva o que foi feito (mínimo de '+OBSERVACAO_MIN+' caracteres).';obs.focus();return;}
  salvar.disabled=true;erro.textContent='';try{const r=await servico.resolverPendencia(veiculoId,texto);d.close();await aoConcluir?.(r);}catch(x){erro.textContent=x?.message||'Não foi possível registrar agora.';}finally{salvar.disabled=false;}};
 d.showModal();obs.focus();return d;
}

export function botaoPendenciaResolvida(raiz,servico,veiculo,aoConcluir){
 const b=botao('Pendência resolvida',()=>abrirPendenciaResolvida(raiz,servico,veiculo,aoConcluir));b.dataset.opPendenciaResolvida=veiculo.veiculoId;return b;
}
