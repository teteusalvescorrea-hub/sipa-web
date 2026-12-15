// Rodada da agIA (área F, 06/12/2026): login por CPF ou e-mail em todos os perfis, e-mail opcional com o CPF e a marca
// pela constante. Só lê os arquivos: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MARCA} from '../shared/js/marca.js';

const ler=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('login: "CPF ou e-mail" para todos, sem "Este CPF" e com a marca pela constante',()=>{
 const js=ler('js/login.js'),html=ler('login.html');
 assert.equal(MARCA,'agIA');
 assert.match(js,/import \{MARCA\} from '\.\.\/shared\/js\/marca\.js';/);
 assert.doesNotMatch(js,/Este CPF/);
 assert.match(js,/Esta conta tem mais de um acesso na ' \+ MARCA \+ '\./);
 assert.doesNotMatch(js,/AgIA/);
 assert.match(html,/<label for="login-cpf">\s*CPF ou e-mail\s*<\/label>/);
 assert.match(html,/id="login-cpf"[^>]*autocomplete="username"/);
 assert.match(html,/Informe seu CPF ou e-mail e sua senha/);
 assert.doesNotMatch(html,/AgIA/);
});

test('login: o 401 mostra o texto da API (no e-mail, sugere o CPF), com o genérico de reserva',()=>{
 const js=ler('js/login.js');
 assert.match(js,/erro\.status === 401 && erro\.titulo && erro\.message !== erro\.titulo \? erro\.message : ''/);
 assert.match(js,/CPF ou senha inválidos, ou conta indisponível\./);
});

test('textos sem setor: o login e o primeiro acesso não mandam procurar a Recepção',()=>{
 const html=ler('login.html'),dialogo=ler('js/primeiroAcesso.js');
 // O id do link do WhatsApp continua (o login.js o usa); o texto fica neutro.
 assert.match(html,/id="contato-recepcao"/);
 assert.doesNotMatch(html.replace(/contato-recepcao/g,''),/recepção/i);
 assert.doesNotMatch(dialogo,/Recepção/);
});

test('perfil da equipe: e-mail opcional com o CPF (um dos dois)',()=>{
 const perfil=ler('shared/components/perfilEditavel.js');
 assert.match(perfil,/for\(const n of \['email','telefone','cpf','senhaAtual'\]\)/);
 assert.match(perfil,/if\(!novoEmail&&!novoCpf\)throw new Error\('Informe o CPF ou o e-mail\.'\);/);
 // Os dois logins sem "(opcional)": a conta precisa de um deles, como na Gestão de acessos.
 assert.match(perfil,/\['cpf','CPF de acesso','text'/);
});

test('Gestão de acessos: e-mail e CPF de acesso, um dos dois, e a dica de quem redefine sem e-mail',()=>{
 const adm=ler('shared/components/painelAdministrativo.js');
 assert.match(adm,/\['cpf','CPF de acesso','text'/);
 assert.match(adm,/Informe o CPF ou o e-mail\. Sem e-mail, só o Master redefine o acesso\./);
 assert.match(adm,/const email=q\('\[data-admin-formulario\]\[open\] \[name=email\]'\);if\(email\)email\.required=false;/);
 // A senha provisória da conta sem e-mail diz que o login é o CPF.
 assert.match(adm,/\|\|!\(d\.email\?\?c\?\.email\)\?'o CPF':'o e-mail'/);
});
