import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {disponiveis,conferirFotos,TAMANHO_MAXIMO_FOTO} from '../instrutor/js/checklist.js';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

// 06/12/2026 (8.1 do Adriano): o veículo fora do dia (a API marca disponivel=false) não entra na escolha do instrutor.
test('8.1: só o veículo disponível hoje entra na escolha',()=>{
 assert.deepEqual(disponiveis([{id:'a'},{id:'b',disponivel:false,indisponivel:'Em manutenção'},null,{id:'c',disponivel:true}]).map(v=>v.id),['a','c']);
 assert.deepEqual(disponiveis(null),[]);
 const ck=ler('instrutor/js/checklist.js'),painel=ler('instrutor/js/painel.js');
 assert.match(ck,/veiculos=disponiveis\(await servico\.veiculosDoDia\(\)\)/);
 assert.match(ck,/escolhido=livres\.find/);
 assert.match(painel,/temVeiculos=disponiveis\(await servico\.veiculosDoDia\(\)\)\.length>0/);
});

// 8.3: fotos JPG ou PNG, até 5 MB cada, conferidas antes do envio.
test('8.3: as fotos do checklist são JPG ou PNG de até 5 MB',()=>{
 const foto=(name,type,size=1000)=>({name,type,size});
 assert.equal(conferirFotos([foto('pneu.jpg','image/jpeg'),foto('luz.PNG','image/png'),foto('banco.jpeg','')]),'');
 assert.match(conferirFotos([foto('laudo.pdf','application/pdf')]),/JPG ou PNG/);
 assert.match(conferirFotos([foto('foto.heic','image/heic')]),/JPG ou PNG/);
 assert.match(conferirFotos([foto('vazia.png','image/png',0)]),/JPG ou PNG/);
 assert.equal(conferirFotos([foto('limite.png','image/png',TAMANHO_MAXIMO_FOTO)]),'');
 assert.match(conferirFotos([foto('grande.png','image/png',TAMANHO_MAXIMO_FOTO+1)]),/até 5 MB \(grande\.png\)/);
 assert.match(conferirFotos(Array.from({length:6},(_,i)=>foto(i+'.png','image/png'))),/até 5 fotos/);
 assert.equal(TAMANHO_MAXIMO_FOTO,5*1024*1024);
});

// 8.4: os alertas abertos não somem depois de 7 dias nem de 15 itens e ganham contador na Gerência e no Master.
test('8.4: o alerta aberto fica na lista e conta no "Precisa de você"',()=>{
 const lista=ler('nivel-1-operador/js/components/checklists.js');
 assert.match(lista,/servico,\{alertas:true\},\{titulo:'Alertas de checklist em aberto'[^)]*limite:null\}/);
 assert.doesNotMatch(lista,/7\*864e5/);
 const bi=ler('shared/components/painelGerencia.js');
 assert.match(bi,/rot:'Alertas de checklist',v:a\.alertasChecklist/);
 assert.match(bi,/abrir\('recursos','\[data-op-alertas-checklist\]'\)/);
 const adm=ler('shared/components/painelAdministrativo.js');
 assert.match(adm,/servico\.checklists\(\{alertas:true\}\)/);
 assert.match(adm,/\['Alertas de checklist',alertasChecklist\.length/);
});
