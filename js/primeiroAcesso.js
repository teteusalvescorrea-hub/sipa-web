// Primeiro acesso do aluno (18/11/2026): a senha provisória só vira senha nova com o código de 6 números que a API
// manda ao e-mail da conta (POST /api/usuarios/trocar-senha-provisoria/codigo). Dois passos no mesmo diálogo:
// 1) o código, com o e-mail mascarado e o "Reenviar código"; 2) a nova senha. O código é conferido pela API na troca:
// errado, vencido ou esgotado, o diálogo volta ao passo 1 com a mensagem.
// Sem e-mail na conta (#22, rodada da agIA), não há código: o diálogo abre direto na nova senha (semCodigo), e a troca
// vai sem ele. A senha provisória foi entregue em mãos e vale até o prazo dela.

// Os códigos de recusa da API (o "codigo" do ProblemDetails).
export const RECUSAS_DO_CODIGO = Object.freeze(['codigo-invalido', 'codigo-incorreto', 'codigo-vencido']);
export const MENSAGEM_SEM_EMAIL = 'Seu cadastro não tem e-mail para receber o código. Crie a sua senha sem o código.';

export const codigoValido = valor => /^\d{6}$/.test(String(valor ?? '').trim());
export const limparCodigo = valor => String(valor ?? '').replace(/\D/g, '').slice(0, 6);
export const erroDoCodigo = erro => RECUSAS_DO_CODIGO.includes(erro?.codigo);
export const semEmail = erro => erro?.codigo === 'sem-email';
export const textoDoErro = (erro, padrao) => erro?.erros?.map(x => x?.mensagem || x).filter(Boolean).join(' ') || erro?.message || padrao;
export const textoDoReenvio = segundos => segundos > 0 ? `Reenviar em ${segundos} s` : 'Reenviar código';

// envio: a resposta do primeiro pedido ({ emailMascarado, enviado, reenviarEmSegundos }).
// reenviar(): pede outro código (mesma rota). trocar(codigo, nova): troca a provisória e devolve a resposta do login.
// semCodigo (#22): só o passo da nova senha, e trocar('', nova). Resolve com a resposta da troca, ou null se a pessoa
// cancelar.
export function abrirPrimeiroAcesso({ envio, reenviar, trocar, minimo = 4, semCodigo = false }) {
    return new Promise(resolve => {
        const d = document.createElement('dialog');
        d.className = 'login-provisoria';
        d.setAttribute('aria-labelledby', 'provisoria-titulo');
        d.innerHTML = '<form novalidate>'
            + '<h2 id="provisoria-titulo">Confirme seu e-mail</h2>'
            + '<section data-passo="codigo"><p data-provisoria-envio></p>'
            + '<label for="provisoria-codigo">Código</label>'
            + '<input type="text" id="provisoria-codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="000000">'
            + '<button type="button" class="login-provisoria-reenviar" data-provisoria-reenviar></button></section>'
            + '<section data-passo="senha" hidden><p>' + (semCodigo ? 'Use' : 'Agora crie sua senha, com') + ' pelo menos ' + minimo + ' caracteres.</p>'
            + '<label for="provisoria-nova">Nova senha</label><input type="password" id="provisoria-nova" autocomplete="new-password" maxlength="100">'
            + '<label for="provisoria-confirmacao">Confirme a nova senha</label><input type="password" id="provisoria-confirmacao" autocomplete="new-password" maxlength="100"></section>'
            + '<p data-provisoria-aviso role="status"></p><p data-provisoria-erro role="alert"></p>'
            + '<footer><button type="button" data-provisoria-voltar>Cancelar</button><button type="submit" data-provisoria-salvar>Continuar</button></footer></form>';
        const $ = s => d.querySelector(s);
        const titulo = $('#provisoria-titulo'), envioTexto = $('[data-provisoria-envio]'), codigo = $('#provisoria-codigo'), botaoReenviar = $('[data-provisoria-reenviar]');
        const passoCodigo = $('[data-passo="codigo"]'), passoSenha = $('[data-passo="senha"]'), nova = $('#provisoria-nova'), confirmacao = $('#provisoria-confirmacao');
        const aviso = $('[data-provisoria-aviso]'), erro = $('[data-provisoria-erro]'), salvar = $('[data-provisoria-salvar]'), voltar = $('[data-provisoria-voltar]');
        let resultado = null, ocupado = false, passo = 'codigo', faltam = 0, relogio = null;

        const mostrarEnvio = resposta => {
            envioTexto.textContent = 'Enviamos um código de 6 números para ' + (resposta?.emailMascarado || 'o seu e-mail') + '. Ele vale por ' + (resposta?.validadeMinutos || 10) + ' minutos.';
            contar(resposta?.reenviarEmSegundos ?? 60);
        };
        const contar = segundos => {
            clearInterval(relogio); faltam = Math.max(0, Math.ceil(Number(segundos) || 0));
            const pintar = () => { botaoReenviar.textContent = textoDoReenvio(faltam); botaoReenviar.disabled = faltam > 0 || ocupado; };
            pintar();
            if (faltam > 0) relogio = setInterval(() => { faltam -= 1; pintar(); if (faltam <= 0) clearInterval(relogio); }, 1000);
        };
        const irPara = alvo => {
            passo = alvo; passoCodigo.hidden = alvo !== 'codigo'; passoSenha.hidden = alvo !== 'senha';
            titulo.textContent = alvo === 'codigo' ? 'Confirme seu e-mail' : 'Crie sua senha';
            salvar.textContent = alvo === 'codigo' ? 'Continuar' : 'Salvar e entrar';
            voltar.textContent = alvo === 'codigo' || semCodigo ? 'Cancelar' : 'Voltar';
            (alvo === 'codigo' ? codigo : nova).focus();
        };
        const falhar = (texto, campo) => { erro.textContent = texto; aviso.textContent = ''; campo?.focus(); };

        codigo.addEventListener('input', () => { const limpo = limparCodigo(codigo.value); if (limpo !== codigo.value) codigo.value = limpo; erro.textContent = ''; });
        voltar.onclick = () => { if (ocupado) return; if (passo === 'senha' && !semCodigo) { erro.textContent = ''; irPara('codigo'); } else d.close(); };
        d.addEventListener('cancel', e => { if (ocupado) e.preventDefault(); });
        botaoReenviar.onclick = async () => {
            if (ocupado || faltam > 0) return;
            ocupado = true; botaoReenviar.disabled = true; erro.textContent = '';
            try {
                const resposta = await reenviar();
                mostrarEnvio(resposta);
                aviso.textContent = resposta?.enviado === false ? 'O código anterior ainda vale. Confira o seu e-mail.' : 'Enviamos um novo código.';
                codigo.value = ''; codigo.focus();
            } catch (falha) {
                // O e-mail saiu da conta depois do primeiro pedido (#22): segue sem o código, direto na nova senha.
                if (semEmail(falha)) { semCodigo = true; codigo.value = ''; irPara('senha'); aviso.textContent = MENSAGEM_SEM_EMAIL; }
                else falhar(textoDoErro(falha, 'Não foi possível reenviar o código.'));
            }
            finally { ocupado = false; contar(faltam); }
        };
        $('form').onsubmit = async e => {
            e.preventDefault(); if (ocupado) return;
            if (passo === 'codigo') {
                if (!codigoValido(codigo.value)) { falhar('Digite o código de 6 números que enviamos ao seu e-mail.', codigo); return; }
                erro.textContent = ''; aviso.textContent = ''; irPara('senha'); return;
            }
            if (nova.value.length < minimo) { falhar('A nova senha precisa ter pelo menos ' + minimo + ' caracteres.', nova); return; }
            if (nova.value !== confirmacao.value) { falhar('A confirmação não corresponde à nova senha.', confirmacao); return; }
            ocupado = true; salvar.disabled = true; erro.textContent = '';
            try { resultado = await trocar(limparCodigo(codigo.value), nova.value); d.close(); }
            catch (falha) {
                const texto = textoDoErro(falha, 'Não foi possível salvar a nova senha.');
                if (erroDoCodigo(falha) && !semCodigo) { irPara('codigo'); codigo.select(); }
                falhar(texto);
            }
            finally { ocupado = false; salvar.disabled = false; }
        };
        d.addEventListener('close', () => { clearInterval(relogio); codigo.value = nova.value = confirmacao.value = ''; d.remove(); resolve(resultado); }, { once: true });
        document.body.append(d);
        if (semCodigo) { d.showModal(); irPara('senha'); return; }
        mostrarEnvio(envio);
        d.showModal(); codigo.focus();
    });
}
