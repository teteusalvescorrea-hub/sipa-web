// Rodada da agIA (decisão #29): o detalhe do histórico de acessos mostra o perfil e a unidade de quem respondeu pela
// operação, do carimbo da API (AUDITORIA_RESPONSAVEIS). Sem carimbo, o perfil calculado da conta e "Não informado". A
// tabela continua com as mesmas colunas. DOM mínimo: só o que o componente usa.
import test from 'node:test';
import assert from 'node:assert/strict';
import {nomeUnidadeInstitucional} from '../shared/js/catalogoUnidades.js';

class No{
 constructor(tag,texto=''){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto=String(texto);this.className='';}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 get tBodies(){return [];}
 append(...n){this.children.push(...n);}
 remove(){this.removido=true;}
 setAttribute(k,v){this.atributos[k]=String(v);}
 addEventListener(t,f){(this.ouvintes[t]??=[]).push(f);}
 showModal(){this.aberto=true;}
 clicar(){for(const f of this.ouvintes.click||[])f();}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
}
globalThis.Node=No;
globalThis.document={createElement:t=>new No(t),createTextNode:t=>new No('#text',t)};
const {montarHistoricoAcessos,responsavelDoAcesso}=await import('../shared/components/historicoAcessos.js');

test('perfil e unidade do responsável: o carimbo da API vence; sem ele, o perfil da conta e "Não informado"',()=>{
 assert.deepEqual(responsavelDoAcesso({perfilResponsavel:'Gerência',original:{responsavelPerfil:' Recepção ',responsavelUnidade:'Norte'}}),{perfil:'Recepção',unidade:nomeUnidadeInstitucional('Norte')});
 assert.deepEqual(responsavelDoAcesso({perfilResponsavel:'Acesso Master',original:{responsavelPerfil:'agIA',unidade:'Centro'}}),{perfil:'agIA',unidade:nomeUnidadeInstitucional('Centro')});
 assert.deepEqual(responsavelDoAcesso({perfilResponsavel:'Acesso Master',original:{responsavelPerfil:'',responsavelUnidade:' ',unidade:''}}),{perfil:'Acesso Master',unidade:'Não informado'});
 assert.deepEqual(responsavelDoAcesso({original:{}}),{perfil:'Não informado',unidade:'Não informado'});
 assert.deepEqual(responsavelDoAcesso(undefined),{perfil:'Não informado',unidade:'Não informado'});
});

test('o detalhe mostra o perfil e a unidade do responsável, e a tabela fica com as mesmas colunas',()=>{
 const root=new No('main'),eventos=[
  {em:'2026-12-07T13:00:00Z',responsavel:'g',responsavelNome:'Gerente Um',acao:'salvar',contaId:'c',responsavelPerfil:'Gerência',responsavelUnidade:'Norte',justificativa:'Troca de unidade'},
  {em:'2026-12-07T12:00:00Z',responsavel:'m',acao:'redefinir',contaId:'c',perfil:'master'},
 ],antes=structuredClone(eventos);
 const host=montarHistoricoAcessos(root,eventos,[{id:'c',nome:'Conta Teste',perfil:'operador'},{id:'m',nome:'Master Teste',perfil:'master'}]);
 assert.deepEqual(host.todos(n=>n.tagName==='TH').map(n=>n.textContent),['Data e hora','Responsável','Operação','Conta afetada','Justificativa','Detalhes']);
 const botoes=host.todos(n=>n.tagName==='BUTTON'&&n.textContent==='Ver detalhes');
 assert.equal(botoes.length,2);
 const campos=i=>{botoes[i].clicar();const d=root.children.at(-1);assert.equal(d.aberto,true);return Object.fromEntries(d.todos(n=>n.tagName==='DIV'&&n.children[0]?.tagName==='DT').map(n=>[n.children[0].textContent,n.children[1].textContent]));};
 const comCarimbo=campos(0),semCarimbo=campos(1);
 assert.deepEqual(Object.keys(comCarimbo),['Data e horário','Responsável','Perfil do responsável','Unidade do responsável','Operação realizada','Conta afetada','Perfil da conta afetada','Unidade vinculada','Justificativa','Resultado']);
 assert.deepEqual([comCarimbo['Responsável'],comCarimbo['Perfil do responsável'],comCarimbo['Unidade do responsável']],['Gerente Um','Gerência',nomeUnidadeInstitucional('Norte')]);
 assert.deepEqual([semCarimbo['Responsável'],semCarimbo['Perfil do responsável'],semCarimbo['Unidade do responsável']],['Master Teste','Acesso Master','Não informado']);
 assert.deepEqual(eventos,antes);
});
