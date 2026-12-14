// 06/12/2026 (indicadores): apoio dos testes das telas de indicadores (não é teste: o executar.mjs só roda *.test.mjs).
// DOM mínimo (criar, anexar, trocar filhos, atributos, classes, dataset, clique e um querySelector simples) e fetch
// simulado: nada sai da máquina. Uso:
//   import {instalarDom,instalarFetch,rota,buscar,todos,esperar} from './indicadores-dom.mjs';
//   instalarDom(); const api=instalarFetch(); api.respostas=[rota('/api/indicadores/unidade',corpo)];
//   seletor: 'tag', '.classe', '[data-x]' ou '[data-x="v"]' (um só, sem combinação).
const kebab=s=>s.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());
export class No{
 constructor(tag){this.tagName=String(tag).toUpperCase();this.children=[];this.dataset={};this.atributos={};this.ouvintes={};this._texto='';this.className='';this.value='';this.hidden=false;this.title='';this.style={setProperty(){},removeProperty(){}};}
 get classList(){const n=this,lista=()=>String(n.className).split(/\s+/).filter(Boolean);return {add:(...c)=>{n.className=[...new Set([...lista(),...c])].join(' ');},remove:(...c)=>{n.className=lista().filter(x=>!c.includes(x)).join(' ');},contains:c=>lista().includes(c),toggle:(c,f)=>{const tem=lista().includes(c),quer=f===undefined?!tem:!!f;if(quer&&!tem)n.classList.add(c);if(!quer&&tem)n.classList.remove(c);return quer;}};}
 set textContent(v){this._texto=String(v??'');this.children=[];}
 get textContent(){return this._texto+this.children.map(c=>c.textContent).join('');}
 append(...n){for(const x of n){if(x==null)continue;const no=typeof x==='object'?x:texto(String(x));no.parentNode=this;this.children.push(no);}}
 prepend(...n){const antes=this.children;this.children=[];this.append(...n);this.children.push(...antes);}
 replaceChildren(...n){this.children=[];this._texto='';this.append(...n);}
 replaceWith(novo){const p=this.parentNode;if(!p)return;const i=p.children.indexOf(this);if(i>=0){p.children[i]=novo;novo.parentNode=p;}}
 remove(){const p=this.parentNode;if(p)p.children=p.children.filter(c=>c!==this);}
 get firstElementChild(){return this.children.find(c=>c.tagName!=='#TEXT')??null;}
 get lastChild(){return this.children.at(-1);}
 setAttribute(k,v){this.atributos[k]=String(v);if(k==='class')this.className=String(v);}
 getAttribute(k){return k==='class'?this.className:this.atributos[k]??null;}
 hasAttribute(k){return k in this.atributos;}
 removeAttribute(k){delete this.atributos[k];}
 addEventListener(t,f){(this.ouvintes[t]??=[]).push(f);}
 dispatchEvent(e){for(const f of this.ouvintes[e.type]||[])f(e);return true;}
 click(){const e={type:'click',target:this,preventDefault(){}};this.onclick?.(e);this.dispatchEvent(e);}
 // Troca o valor de um <select> e dispara o change.
 escolher(valor){this.value=String(valor);const e={type:'change',target:this};this.onchange?.(e);this.dispatchEvent(e);}
 todos(pred){const r=[],visitar=n=>{for(const c of n.children){if(pred(c))r.push(c);visitar(c);}};visitar(this);return r;}
 querySelectorAll(sel){return this.todos(casa(sel));}
 querySelector(sel){return this.querySelectorAll(sel)[0]??null;}
}
const texto=t=>{const n=new No('#text');n._texto=t;return n;};
export function casa(sel){
 const s=String(sel).trim();let m;
 if((m=s.match(/^\[data-([\w-]+)(?:="([^"]*)")?\]$/))){const chave=m[1].replace(/-([a-z])/g,(_,c)=>c.toUpperCase());return n=>n.dataset&&chave in n.dataset&&(m[2]===undefined||String(n.dataset[chave])===m[2]);}
 if((m=s.match(/^\.([\w-]+)$/)))return n=>n.classList?.contains(m[1]);
 if((m=s.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/)))return n=>n.atributos&&m[1] in n.atributos&&(m[2]===undefined||n.atributos[m[1]]===m[2]);
 return n=>n.tagName===s.toUpperCase();
}
export const todos=(raiz,sel)=>raiz.querySelectorAll(sel);
export const buscar=(raiz,sel)=>raiz.querySelector(sel);
export const dataAttr=(no,chave)=>no.dataset[chave]??no.atributos['data-'+kebab(chave)];
export const esperar=(ms=0)=>new Promise(r=>setTimeout(r,ms));

export function instalarDom(){
 const head=new No('head'),body=new No('body');
 globalThis.window??={location:{hostname:'localhost',href:'http://localhost/nivel-2-gerencia/html/gerencia.html'}};
 globalThis.window.addEventListener??=()=>{};
 const guardado=new Map();
 globalThis.sessionStorage??={getItem:k=>guardado.get(k)??null,setItem:(k,v)=>guardado.set(k,String(v)),removeItem:k=>guardado.delete(k)};
 globalThis.document={createElement:t=>new No(t),createTextNode:t=>texto(String(t)),querySelector:s=>head.querySelector(s)??body.querySelector(s),querySelectorAll:s=>[...head.querySelectorAll(s),...body.querySelectorAll(s)],head,body,addEventListener:()=>{}};
 globalThis.CustomEvent??=class{constructor(type,init={}){this.type=type;this.detail=init.detail;}};
 return globalThis.document;
}
// fetch simulado: api.respostas = [rota(trecho, corpo, status)]; api.chamadas guarda {url, metodo}. Sem resposta: 404.
export function instalarFetch(){
 const api={chamadas:[],respostas:[]};
 globalThis.fetch=async(url,init={})=>{
  const u=decodeURIComponent(String(url)),m=init.method||'GET';api.chamadas.push({url:u,metodo:m});
  const r=api.respostas.find(x=>x.quando(u,m));
  if(!r)return new Response('',{status:404});
  return new Response(JSON.stringify(r.corpo),{status:r.status??200,headers:{'Content-Type':'application/json'}});
 };
 return api;
}
export const rota=(trecho,corpo,status)=>({quando:(u,m)=>m==='GET'&&u.includes(trecho),corpo,status});
