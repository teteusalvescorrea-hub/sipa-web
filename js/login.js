// Entrada pública única. Serviços da API são carregados somente ao autenticar
// no modo integrado; cadastro interno permanece em template inerte no HTML.
import {normalizarCpfEntrada,formatarCpfEntrada,ativarMascaraCpf} from '../shared/js/formatacao.js';
import '../shared/js/selectsComBusca.js';
import '../shared/js/errosDeCampo.js';
import {MARCA} from '../shared/js/marca.js';
export const normalizarCPF=normalizarCpfEntrada;
export const formatarCPF=formatarCpfEntrada;
// 25/11/2026 (pedido do usuário): qualquer CPF de 11 dígitos entra (sem o dígito verificador), como no cadastro e na API.
export function validarCPF(valor) {
    return /^\d{11}$/.test(normalizarCPF(valor));
}

const form = document.getElementById("login-form"), cpf = document.getElementById("login-cpf"), senha = document.getElementById("login-password");
const mensagem = document.getElementById("login-message"), entrar = document.getElementById("login-submit"), olho = document.getElementById("password-toggle");
let enviando = false;
const {desenvolvimentoAtivo} = await import('../shared/js/ambiente.js');
const servicoDemo = desenvolvimentoAtivo() ? (await import('../dev/login.js')).montarLoginDemo(form) : null;
if(servicoDemo&&!document.getElementById('tipo-acesso')){
// A escolha informa o destino pretendido; a API continua sendo a autoridade.
// Nenhum perfil administrativo é inferido de Autoescola ou de parâmetros da URL.
const ferramentasPerfil=document.createElement('div');ferramentasPerfil.className='local-login-tools';
ferramentasPerfil.innerHTML='<label for="tipo-acesso">Tipo de acesso</label><select id="tipo-acesso"><option value="aluno">Aluno</option><option value="instrutor">Instrutor</option><option value="operador">Recepção — ADM 1</option><option value="gerencia">Gerência — ADM 2</option><option value="master">Acesso Master — ADM 3</option></select>';
entrar.before(ferramentasPerfil);
}

function informar(texto, tipo = "error", campo) {
    mensagem.textContent = texto; mensagem.className = `form-message ${texto ? `visible ${tipo}` : ""}`;
    if (campo) { campo.setAttribute("aria-invalid", "true"); campo.focus(); }
}
// Todos os perfis (aluno, instrutor e equipe) entram com o CPF ou o e-mail no mesmo campo; a conta sem e-mail, pelo CPF.
// A máscara só formata quando o texto é numérico, então o e-mail passa intacto.
ativarMascaraCpf(cpf,{permitirNome:true});
const tipoAcesso=document.getElementById('tipo-acesso'),rotuloLogin=document.querySelector('label[for="login-cpf"]');
// Integrado: sem "Tipo de acesso" (decisão do João em 03/11); o campo aceita CPF ou e-mail e o painel vem da conta.
const equipeSelecionada=()=>!servicoDemo||['operador','gerencia','master'].includes(tipoAcesso?.value);
function ajustarCampoLogin(){
    const equipe=!servicoDemo&&equipeSelecionada();
    if(rotuloLogin)rotuloLogin.textContent=equipe?'CPF ou e-mail':'CPF';
    cpf.placeholder=equipe?'CPF ou e-mail':'000.000.000-00';cpf.maxLength=equipe?254:14;cpf.inputMode=equipe?'email':'numeric';
    if(!equipe&&/[^\d.\-\s]/.test(cpf.value))cpf.value='';
}
tipoAcesso?.addEventListener('change',ajustarCampoLogin);ajustarCampoLogin();
if(servicoDemo)senha.maxLength=128;
ativarMascaraCpf(document.getElementById("recuperacao-cpf"));
senha.addEventListener("input", () => senha.removeAttribute("aria-invalid"));
olho.addEventListener("click", () => {
    const mostrar = senha.type === "password"; senha.type = mostrar ? "text" : "password";
    olho.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha"); olho.setAttribute("aria-pressed", String(mostrar));
    olho.querySelector("i").className = mostrar ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
});
// Destinos relativos a este arquivo (js/ → raiz): funcionam no Pages de projeto (M1).
const destino = caminho => new URL('../' + caminho, import.meta.url).href;
const destinos = Object.freeze({ Aluno: destino("aluno/html/dashboard.html"), Motorista: destino("instrutor/html/instrutor.html") });
const paineisEquipe = Object.freeze({ operador: [1, destino("nivel-1-operador/html/operador-cfc.html")], gerencia: [2, destino("nivel-2-gerencia/html/gerencia.html")], master: [3, destino("nivel-3-master/html/master.html")], frota: [4, destino("nivel-4-frota/html/frota.html")] });
const emailValido = valor => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);

// Senha provisória (deveTrocarSenha): o login não devolve token. No aluno, a troca é no primeiro acesso com o código
// do e-mail (js/primeiroAcesso.js, 18/11/2026): POST /api/usuarios/trocar-senha-provisoria/codigo e depois a troca.
// Sem e-mail na conta (#22, rodada da agIA), a troca é sem o código: a senha provisória foi entregue em mãos.
// Uma conta, vários perfis (decisão do João em 03/11): a mesma conta pode ser aluno e instrutor, pelo CPF ou pelo e-mail.
// O login pergunta com qual entrar.
function escolherPerfil(perfis) {
    return new Promise(resolve => {
        const nomes = { 1: "Aluno", 2: "Instrutor" };
        const d = document.createElement("dialog"); d.className = "login-provisoria"; d.setAttribute("aria-labelledby", "perfil-titulo");
        d.innerHTML = '<form method="dialog"><h2 id="perfil-titulo">Como deseja entrar?</h2><p>Esta conta tem mais de um acesso na ' + MARCA + '.</p><div data-perfis style="display:grid;gap:8px"></div><footer><button type="button" data-perfil-cancelar>Cancelar</button></footer></form>';
        let escolhido = null;
        for (const p of perfis) {
            const valor = p?.valor ?? p, b = document.createElement("button");
            b.type = "button"; b.textContent = nomes[valor] || p?.descricao || String(valor);
            b.onclick = () => { escolhido = valor; d.close(); };
            d.querySelector("[data-perfis]").append(b);
        }
        d.querySelector("[data-perfil-cancelar]").onclick = () => d.close();
        d.addEventListener("close", () => { d.remove(); resolve(escolhido); }, { once: true });
        document.body.append(d); d.showModal(); d.querySelector("[data-perfis] button")?.focus();
    });
}
form.addEventListener("submit", async event => {
    event.preventDefault(); if (enviando) return;
    enviando = true; entrar.disabled = true; form.setAttribute("aria-busy", "true");
    entrar.querySelector("span").textContent = "Entrando…";
    entrar.querySelector("i").className = "fa-solid fa-spinner fa-spin";
    let redirecionando = false;
    try {
        informar('');
        const escolhido=document.getElementById('tipo-acesso')?.value,equipe=!servicoDemo||Object.hasOwn(paineisEquipe,escolhido);
        const porEmail=!servicoDemo&&cpf.value.includes('@');
        if(porEmail){if(!emailValido(cpf.value.trim())){informar('Informe um e-mail válido.','error',cpf);return;}}
        else if(cpf.value.replace(/\D/g,'').length!==11||/[^\d.\-\s]/.test(cpf.value)){informar(equipe&&!servicoDemo?'Informe o CPF (11 dígitos) ou o e-mail.':'Informe os 11 dígitos do CPF.','error',cpf);return;}
        if (servicoDemo) { await servicoDemo.entrar(normalizarCPF(cpf.value), senha.value); senha.value = ''; redirecionando = true; return; }
        if (!porEmail && !validarCPF(cpf.value)) { informar('Informe os 11 números do CPF.', 'error', cpf); return; }
        if (!senha.value) { informar('Digite sua senha.', 'error', senha); return; }
        const identificacao = porEmail ? cpf.value.trim() : normalizarCPF(cpf.value);
        const { login, trocarSenhaProvisoria, pedirCodigoPrimeiroAcesso } = await import("../shared/js/services/authService.js");
        const { limparSessao } = await import('../shared/js/sessao.js');
        let resposta = await login(identificacao, senha.value), perfilEscolhido = null, novaSenhaCriada = null;
        if (!resposta?.token && resposta?.perfis?.length > 1) {
            perfilEscolhido = await escolherPerfil(resposta.perfis);
            if (!perfilEscolhido) { limparSessao(); informar('Escolha com qual acesso deseja entrar.', 'info'); return; }
            resposta = await login(identificacao, senha.value, perfilEscolhido);
        }
        if (resposta?.deveTrocarSenha && !resposta.token) {
            // 18/11/2026: primeiro o código no e-mail. Sem e-mail na conta (#22), a troca é sem o código.
            const primeiroAcesso = await import('./primeiroAcesso.js'), provisoria = senha.value;
            const pedirCodigo = () => pedirCodigoPrimeiroAcesso(identificacao, provisoria, perfilEscolhido);
            let envio = null;
            try { envio = await pedirCodigo(); }
            catch (falha) {
                if (!primeiroAcesso.semEmail(falha)) { limparSessao(); throw falha; }
            }
            const semCodigo = !envio;
            informar(semCodigo ? 'Primeiro acesso: crie sua senha.' : 'Primeiro acesso: confirme o código enviado ao seu e-mail e crie sua senha.', 'info');
            resposta = await primeiroAcesso.abrirPrimeiroAcesso({
                envio, semCodigo, reenviar: pedirCodigo, minimo: 4, // 13/11/2026: mínimo de 4 caracteres para todos
                trocar: (codigo, nova) => (novaSenhaCriada = nova, trocarSenhaProvisoria(identificacao, provisoria, nova, perfilEscolhido, codigo)),
            });
            // Conta com dois perfis: a senha já foi trocada; falta escolher com qual perfil entrar.
            if (!resposta?.token && resposta?.perfis?.length > 1 && novaSenhaCriada) {
                perfilEscolhido = await escolherPerfil(resposta.perfis);
                if (perfilEscolhido) resposta = await login(identificacao, novaSenhaCriada, perfilEscolhido);
            }
            if (!resposta?.token) { limparSessao(); informar('A nova senha não foi salva. Entre novamente para tentar de novo.', 'info'); return; }
        }
        senha.value = '';
        const perfil = resposta?.perfil?.descricao;
        // O perfil da conta decide a tela: equipe pelo painel do papel (equipe/me), aluno e instrutor pelo perfil do token.
        if (perfil === 'Autoescola') {
            const { Get } = await import('../shared/js/api.js');
            // 19/11/2026 (desempenho): o equipe/me fica na sessão por 60 s e o painel o reaproveita, sem pedir de novo.
            const [membro, preCarga] = await Promise.all([Get('equipe/me'), import('../shared/js/preCargaEquipe.js').catch(() => null)]), painel = membro?.painel?.valor ?? membro?.painel ?? null;
            preCarga?.guardarEquipeMe(membro);
            const url = Object.values(paineisEquipe).find(([nivel]) => nivel === painel)?.[1];
            if (!url) { limparSessao(); informar('Sua conta não tem um painel administrativo liberado. Fale com o Master.', 'info'); return; }
            redirecionando = true; informar("Login realizado. Abrindo seu painel…", "success");
            window.location.assign(url); return;
        }
        if(!Object.hasOwn(destinos, perfil)){
            limparSessao();
            informar('Esta conta não tem um painel disponível na ' + MARCA + '.','info');return;
        }
        redirecionando = true; informar("Login realizado. Abrindo seu painel…", "success");
        window.location.assign(destinos[perfil]);
    } catch (erro) {
        try { (await import('../shared/js/sessao.js')).limparSessao(); } catch {}
        // 401: o texto da API (o mesmo com ou sem conta; no e-mail, sugere o CPF). Sem ele, o genérico daqui.
        const daApi = erro.status === 401 && erro.titulo && erro.message !== erro.titulo ? erro.message : '';
        informar(erro.status === 401 ? (daApi || (equipeSelecionada() ? "CPF, e-mail ou senha inválidos, ou conta indisponível." : "CPF ou senha inválidos, ou conta indisponível.")) : erro.message || "Não foi possível concluir o acesso. Tente novamente.");
    } finally {
        if (!redirecionando) { enviando = false; entrar.disabled = false; form.removeAttribute("aria-busy"); entrar.querySelector("span").textContent = "Entrar"; entrar.querySelector("i").className = "fa-solid fa-arrow-right"; }
    }
});

// Única configuração do contato: o destino já informado no link principal.
const contato = document.getElementById("contato-recepcao");
const urlContato = new URL(contato.href);
urlContato.searchParams.set("text", `Olá! Estou tentando acessar minha conta na ${MARCA} e preciso de ajuda.`);
contato.href = urlContato.href;
document.querySelectorAll("[data-contato-copia]").forEach(link => { link.href = contato.href; });
const recuperacao = document.getElementById("recuperar-acesso");
document.getElementById("forgot-password").addEventListener("click", () => recuperacao.showModal());
document.querySelector("[data-fechar-recuperacao]").addEventListener("click", () => recuperacao.close());
document.querySelectorAll("[data-recuperacao]").forEach(botao => botao.addEventListener("click", () => {
    const metodo = botao.dataset.recuperacao;
    document.querySelectorAll("[data-recuperacao]").forEach(item => item.setAttribute("aria-pressed", String(item === botao)));
    document.getElementById("recuperacao-presencial").hidden = metodo !== "presencial";
    document.getElementById("recuperacao-digital").hidden = metodo === "presencial";
    if (metodo !== "presencial") {
        document.getElementById("recuperacao-metodo").textContent = metodo === "email" ? "Recuperação por e-mail" : "Recuperação pelo celular";
        document.getElementById("recuperacao-pendente").textContent = `A recuperação ${metodo === "email" ? "por e-mail" : "pelo celular"} ainda não está disponível. Fale com a equipe da autoescola.`;
        document.getElementById("recuperacao-cpf").focus();
    }
}));
if (new URLSearchParams(window.location.search).get("sessao") === "expirada") informar("Sua sessão expirou. Entre novamente.", "info");
