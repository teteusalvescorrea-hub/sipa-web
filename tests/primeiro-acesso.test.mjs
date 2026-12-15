// Primeiro acesso do aluno com o código do e-mail (18/11/2026). fetch simulado: nada sai da máquina.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

globalThis.window = { location: { hostname: 'localhost', href: 'http://localhost/login.html' } };
const guardado = new Map();
globalThis.sessionStorage = { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: k => guardado.delete(k) };
const chamadas = []; let respostas = [];
globalThis.fetch = async (url, init = {}) => {
    chamadas.push({ url: String(url), metodo: init.method, corpo: init.body ? JSON.parse(init.body) : null, cabecalhos: init.headers || {} });
    const r = respostas.find(x => x.quando(String(url), init.method));
    if (!r) return new Response('', { status: 404 });
    return new Response(r.corpo === undefined ? null : JSON.stringify(r.corpo), { status: r.status ?? 200, headers: { 'Content-Type': 'application/json' } });
};
const rota = (metodo, trecho, corpo, status) => ({ quando: (u, m) => m === metodo && u.endsWith(trecho), corpo, status });

const { pedirCodigoPrimeiroAcesso, trocarSenhaProvisoria } = await import('../shared/js/services/authService.js');
const primeiro = await import('../js/primeiroAcesso.js');

test('pedir o código manda o login e a provisória, sem token, e devolve o e-mail mascarado', async () => {
    chamadas.length = 0;
    respostas = [rota('POST', 'usuarios/trocar-senha-provisoria/codigo', { emailMascarado: 'i***@exemplo.com', enviado: true, validadeMinutos: 10, reenviarEmSegundos: 60 })];
    const r = await pedirCodigoPrimeiroAcesso('66000189095', 'Prov-123', 1);
    assert.equal(r.emailMascarado, 'i***@exemplo.com');
    assert.equal(chamadas.length, 1);
    assert.match(chamadas[0].url, /\/api\/usuarios\/trocar-senha-provisoria\/codigo$/);
    assert.deepEqual(chamadas[0].corpo, { login: '66000189095', senhaProvisoria: 'Prov-123', perfil: 1 });
    assert.equal(chamadas[0].cabecalhos.Authorization, undefined);
});

test('a troca leva o código e guarda o token', async () => {
    chamadas.length = 0;
    respostas = [rota('POST', 'usuarios/trocar-senha-provisoria', { token: 'jwt-de-teste', perfil: { valor: 1, descricao: 'Aluno' } })];
    const r = await trocarSenhaProvisoria('66000189095', 'Prov-123', 'NovaSenha1', null, '048213');
    assert.equal(r.token, 'jwt-de-teste');
    assert.deepEqual(chamadas[0].corpo, { login: '66000189095', senhaProvisoria: 'Prov-123', novaSenha: 'NovaSenha1', codigo: '048213' });
    assert.ok([...guardado.values()].includes('jwt-de-teste'));
});

test('sem e-mail na conta: o erro traz o código "sem-email" e a tela segue sem o código (#22), sem citar setor', async () => {
    respostas = [rota('POST', 'usuarios/trocar-senha-provisoria/codigo', { title: 'Erro de validação.', detail: 'Seu cadastro não tem e-mail.', codigo: 'sem-email', listErrors: ['Seu cadastro não tem e-mail.'] }, 400)];
    const erro = await pedirCodigoPrimeiroAcesso('66000189095', 'Prov-123').then(() => null, e => e);
    assert.equal(erro?.status, 400);
    assert.equal(primeiro.semEmail(erro), true);
    assert.doesNotMatch(primeiro.MENSAGEM_SEM_EMAIL, /Recepção/);
});

test('código: 6 números; recusas da API voltam ao passo do código', () => {
    assert.equal(primeiro.codigoValido('048213'), true);
    for (const v of ['', '12345', '1234567', 'abcdef', null]) assert.equal(primeiro.codigoValido(v), false);
    assert.equal(primeiro.limparCodigo('04 82-13x9'), '048213');
    for (const codigo of ['codigo-invalido', 'codigo-incorreto', 'codigo-vencido']) assert.equal(primeiro.erroDoCodigo({ codigo }), true);
    assert.equal(primeiro.erroDoCodigo({ codigo: 'sem-email' }), false);
    assert.equal(primeiro.erroDoCodigo(new Error('x')), false);
    assert.equal(primeiro.textoDoReenvio(42), 'Reenviar em 42 s');
    assert.equal(primeiro.textoDoReenvio(0), 'Reenviar código');
    assert.equal(primeiro.textoDoErro({ erros: ['Código incorreto. Você ainda tem 4 tentativa(s).'] }, 'x'), 'Código incorreto. Você ainda tem 4 tentativa(s).');
});

test('o login pede o código antes da troca; sem e-mail na conta, abre a troca sem o código (#22)', async () => {
    const fonte = await readFile(new URL('../js/login.js', import.meta.url), 'utf8');
    assert.match(fonte, /pedirCodigoPrimeiroAcesso\(identificacao, provisoria, perfilEscolhido\)/);
    assert.match(fonte, /trocarSenhaProvisoria\(identificacao, provisoria, nova, perfilEscolhido, codigo\)/);
    assert.match(fonte, /semEmail\(falha\)/);
    assert.match(fonte, /abrirPrimeiroAcesso\(\{\s*envio, semCodigo,/);
    assert.doesNotMatch(fonte, /MENSAGEM_SEM_EMAIL/);
    assert.doesNotMatch(fonte, /pedirNovaSenha/);
    const dialogo = await readFile(new URL('../js/primeiroAcesso.js', import.meta.url), 'utf8');
    assert.match(dialogo, /autocomplete="one-time-code"/);
    assert.match(dialogo, /inputmode="numeric"/);
    assert.match(dialogo, /data-provisoria-reenviar/);
    assert.match(dialogo, /semCodigo = false/);
    assert.match(dialogo, /if \(semCodigo\) \{ d\.showModal\(\); irPara\('senha'\); return; \}/);
    // O "Reenviar código" que volta "sem-email" (o e-mail saiu da conta no meio) segue sem o código.
    assert.match(dialogo, /if \(semEmail\(falha\)\) \{ semCodigo = true; codigo\.value = ''; irPara\('senha'\); aviso\.textContent = MENSAGEM_SEM_EMAIL; \}/);
});

test('a troca sem código (#22) não manda o campo codigo', async () => {
    chamadas.length = 0;
    respostas = [rota('POST', 'usuarios/trocar-senha-provisoria', { token: 'jwt-sem-codigo', perfil: { valor: 1, descricao: 'Aluno' } })];
    const r = await trocarSenhaProvisoria('66000189095', 'Prov-123', 'NovaSenha1', null, '');
    assert.equal(r.token, 'jwt-sem-codigo');
    assert.deepEqual(chamadas[0].corpo, { login: '66000189095', senhaProvisoria: 'Prov-123', novaSenha: 'NovaSenha1' });
});
