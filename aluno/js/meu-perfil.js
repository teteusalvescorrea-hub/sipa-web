/* =========================================
   AgIA — MEU PERFIL
   PARTE 1 — CARREGAR DADOS DO ALUNO
   ========================================= */

import { formatarCpf, formatarTelefone } from '../../shared/js/formatacao.js';
import { exigirLogin } from "../../shared/js/sessao.js";
import { sair } from "../../shared/js/services/authService.js";
import { obterAlunoLogado } from "../../shared/js/services/alunos.service.js";
import { listarContratacoes }
    from "../../shared/js/services/contratacoes.service.js";
import { rotuloCategoria } from "../../shared/js/categorias.js";


/* =========================================
   ELEMENTOS
   ========================================= */

const profileAvatar =
    document.getElementById(
        "profile-avatar"
    );

const profileName =
    document.getElementById(
        "profile-name"
    );

const profileCategory =
    document.getElementById(
        "profile-category"
    );

const profileFullName =
    document.getElementById(
        "profile-full-name"
    );

const profileCpf =
    document.getElementById(
        "profile-cpf"
    );

const profileEmail =
    document.getElementById(
        "profile-email"
    );

const profilePhone =
    document.getElementById(
        "profile-phone"
    );

const profileCourseCategory =
    document.getElementById(
        "profile-course-category"
    );

const profilePackage =
    document.getElementById(
        "profile-package"
    );

const profileRemaining =
    document.getElementById(
        "profile-remaining"
    );

const profileSchool =
    document.getElementById(
        "profile-school"
    );


/* =========================================
   CATEGORIA
   ========================================= */

// 07/12/2026 (rodada da agIA, G8, #13): D e A+D. O código continua "AD"; na tela, "A+D" (rotuloCategoria). Antes, o A+D
// aparecia como A e o D como "Categoria não informada".
export function obterNomeCategoria(categoria) {

    const categorias = {

        A:
            "Categoria A — Moto",

        B:
            "Categoria B — Carro",

        AB:
            "Categoria AB — Carro + Moto",

        D:
            "Categoria D — Ônibus",

        AD:
            "Categoria " + rotuloCategoria("AD") + " — Moto e Ônibus"

    };


    return (
        categorias[categoria] ||
        "Categoria não informada"
    );

}


// 07/12/2026 (rodada da agIA, G8): o código da combinação a partir das categorias pretendidas (1 A, 2 B, 3 D), sempre
// na ordem A, B, D ("AD" para A+D, como a API).
export function categoriaDoAluno(categoriasPretendidas) {

    const siglas = { 1: "A", 2: "B", 3: "D" };

    const letras =
        (categoriasPretendidas || [])
            .map((item) => siglas[item?.valor]);

    return ["A", "B", "D"]
        .filter((letra) => letras.includes(letra))
        .join("");

}


/* =========================================
   CARREGAR PERFIL
   ========================================= */

async function carregarPerfil() {

    let aluno;

    try {

        aluno = await obterAlunoLogado();

    } catch (erro) {

        profileName.textContent = erro.message;

        return;

    }


    /* =====================================
       NOME
       ===================================== */

    const nomeCompleto =
        aluno.nome || "Aluno";


    const primeiroNome =
        nomeCompleto
            .trim()
            .split(" ")[0];


    if (profileName) {

        profileName.textContent =
            nomeCompleto;

    }


    if (profileFullName) {

        profileFullName.textContent =
            nomeCompleto;

    }


    /* =====================================
       INICIAL
       ===================================== */

    if (profileAvatar) {

        profileAvatar.textContent =
            primeiroNome
                .charAt(0)
                .toUpperCase();

    }


    /* =====================================
       CATEGORIA
       ===================================== */

    const categoria =
        categoriaDoAluno(aluno.categoriasPretendidas);


    const nomeCategoria =
        obterNomeCategoria(
            categoria
        );


    if (profileCategory) {

        profileCategory.textContent =
            nomeCategoria;

    }


    if (profileCourseCategory) {

        profileCourseCategory.textContent =
            rotuloCategoria(categoria) || "-";

    }


    /* =====================================
       CPF
       ===================================== */

    if (profileCpf) {

        profileCpf.textContent =
            formatarCpf(
                aluno.cpf
            );

    }


    /* =====================================
       E-MAIL
       ===================================== */

    if (profileEmail) {

        profileEmail.textContent =
            aluno.email || "-";

    }


    /* =====================================
       TELEFONE
       ===================================== */

    if (profilePhone) {

        profilePhone.textContent =
            formatarTelefone(
                aluno.telefone,
                "-"
            );

    }


    /* =====================================
       PACOTE
       ===================================== */

    if (profilePackage) {

        profilePackage.querySelectorAll('strong').forEach(n=>n.textContent='Não informado');
        profilePackage.nextElementSibling.textContent='Totais por categoria ainda não disponíveis.';

    }


    /* =====================================
       AULAS RESTANTES
       ===================================== */

    if (profileRemaining) {

        profileRemaining.querySelectorAll('strong').forEach(n=>n.textContent='Não informado');
        profileRemaining.nextElementSibling.textContent='Saldos por categoria ainda não disponíveis.';

    }


    /* =====================================
       CONSOLE
       ===================================== */



}


/* =========================================
   LOGOUT
   ========================================= */

const logoutButton =
    document.getElementById(
        "profile-logout"
    );


if (logoutButton) {

    logoutButton.addEventListener(
        "click",
        sair
    );

}


/* =========================================
   AUTOESCOLA (CONTRATAÇÕES APROVADAS E ENCERRADAS)
   ========================================= */

async function carregarAutoescola() {

    try {

        const contratacoes = await listarContratacoes([2, 4]);

        const nomes =
            [...new Set(contratacoes.map((contratacao) => contratacao.autoescolaNome))];

        profileSchool.textContent = nomes.join(", ") || "—";

    } catch {

        profileSchool.textContent = "—";

    }

}


/* =========================================
   INICIAR
   ========================================= */

if (exigirLogin(["Aluno"])) {
    carregarPerfil();
    carregarAutoescola();
}


// O serviço integrado atual não oferece alteração de senha; a política local não é reutilizada aqui.
const alterarSenha=document.getElementById('change-password-button');if(alterarSenha){alterarSenha.disabled=true;alterarSenha.title='Alteração de senha indisponível neste ambiente.';const aviso=document.createElement('small');aviso.id='profile-password-availability';aviso.textContent='Alteração de senha ainda indisponível neste ambiente.';alterarSenha.setAttribute('aria-describedby',aviso.id);aviso.style.display='block';alterarSenha.closest('.profile-security-card').querySelector('div').append(aviso);}
