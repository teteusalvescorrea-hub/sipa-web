// Somente estrutura de interface, sem dados, permissões, persistência ou API.
// Em ambiente real só integrar após autorização do operador/unidade no servidor.
// A demonstração local injeta callbacks próprios e nunca utiliza a sessão real.
import { iconeSvg } from "./uiOperador.js";
import { MARCA } from "../../../shared/js/marca.js";

// 10/11/2026: o ícone de cada seção registrada depois (Recepção, Gerência e Master). Mensagens usa o balão, igual ao do
// Instrutor e do Aluno; o grid genérico só fica para alguma seção nova sem ícone próprio.
const ICONE_DA_SECAO = Object.freeze({
    mensagens: "chat", antecipacao: "timer", sit: "sit", "agenda-global": "calendar", acessos: "key", relatorios: "chart",
    auditoria: "gauge", provas: "exam", unidades: "building", permissoes: "lock", configuracoes: "sliders", "visao-geral": "home", agenda: "calendar",
    alunos: "users", liberacoes: "unlock", cadastro: "user-plus", instrutores: "badge", perfil: "user", verificacoes: "check", recursos: "car",
    // 06/12/2026 (indicadores): os itens novos do menu.
    indicadores: "trend", "para-resolver": "inbox"
});

const SECOES = Object.freeze({
    "visao-geral": ["Visão geral", "Visão geral da unidade", "Acompanhe os alunos e organize as etapas do atendimento."],
    alunos: ["Alunos", "Cadastro e consulta de alunos", "Encontre informações e acompanhe o atendimento de cada aluno."],
    cadastro: ["Cadastrar aluno", "Cadastrar aluno", "Identificação, contatos e vínculos separados por categoria."],
    instrutores: ["Instrutores", "Instrutores da unidade", "Consulte os profissionais vinculados à sua unidade."],
    perfil: ["Meu perfil", "Meu perfil", "Identidade e permissões do atendimento atual."],
    agenda: ["Agenda da Unidade", "Agenda da Unidade", "Consulte as aulas e a disponibilidade dos recursos da unidade."],
    verificacoes: ["Verificações", "Verificações", "Acompanhe os atestados dos alunos. A " + MARCA + " envia cada um direto para a decisão da Gerência."],
    recursos: ["Recursos da unidade", "Recursos da unidade", "Veículos, instrutores e equipamentos vinculados à sua unidade."]
});

export function montarEstruturaOperador(raiz, template, { aoSair, aoSelecionarRecurso } = {}) {
    const secoes={...SECOES};
    raiz.replaceChildren(template.content.cloneNode(true));
    const $ = (seletor) => raiz.querySelector(seletor);
    const todos = (seletor) => [...raiz.querySelectorAll(seletor)];
    todos('[data-op-nav=acessos], [data-op-go=acessos], [data-op-panel=acessos]').forEach(n=>n.remove());
    const dialogo = $("[data-op-dialog]");

    function navegar(secao, focar = true) {
        if (!Object.hasOwn(secoes, secao)) return false;

        const [rotulo, titulo, descricao] = secoes[secao];
        raiz.dataset.opSecao = secao;
        $("[data-op-cadastro]").hidden = secao !== "alunos";
        todos("[data-op-panel]").forEach((painel) => {
            painel.hidden = painel.dataset.opPanel !== secao;
        });
        todos("[data-op-nav]").forEach((item) => {
            const ativo = item.dataset.opNav === secao;
            item.classList.toggle("active", ativo);
            if (ativo) { item.setAttribute("aria-current", "page"); item.scrollIntoView?.({ block: "nearest" }); }
            else item.removeAttribute("aria-current");
        });
        $("[data-op-breadcrumb]").textContent = rotulo;
        $("[data-op-heading]").textContent = titulo;
        $("[data-op-description]").textContent = descricao;
        if (focar) $("[data-op-heading]").focus();
    }

    todos("[data-op-nav], [data-op-go]").forEach((item) => {
        item.addEventListener("click", (event) => {
            event.preventDefault();
            navegar(item.dataset.opNav || item.dataset.opGo);
        });
    });

    $("[data-op-cadastro]").addEventListener("click", () => dialogo.showModal());
    todos("[data-op-fechar]").forEach((botao) => {
        botao.addEventListener("click", () => dialogo.close());
    });
    // Impede submit implícito/Enter, inclusive se um controle for alterado no DOM.
    dialogo.querySelector("form").addEventListener("submit", (event) => event.preventDefault());

    const abas = todos("[data-op-resource]");
    function selecionarRecurso(aba) {
        abas.forEach((item) => {
            const ativo = item === aba;
            item.setAttribute("aria-selected", String(ativo));
            item.tabIndex = ativo ? 0 : -1;
        });
        $("#op-resource-panel").setAttribute("aria-labelledby", aba.id);
        $("[data-op-resource-heading]").textContent = aba.dataset.opResource === "Todos"
            ? "Recursos aguardando consulta"
            : `${aba.dataset.opResource} aguardando consulta`;
        aoSelecionarRecurso?.(aba.dataset.opResource);
    }
    abas.forEach((aba, indice) => {
        aba.addEventListener("click", () => selecionarRecurso(aba));
        aba.addEventListener("keydown", (event) => {
            let destino;
            if (event.key === "ArrowRight") destino = (indice + 1) % abas.length;
            if (event.key === "ArrowLeft") destino = (indice - 1 + abas.length) % abas.length;
            if (event.key === "Home") destino = 0;
            if (event.key === "End") destino = abas.length - 1;
            if (destino === undefined) return;
            event.preventDefault();
            selecionarRecurso(abas[destino]);
            abas[destino].focus();
        });
    });

    // Sair é a única ação de sessão; não apaga dados locais do atendimento.
    $("[data-op-sair]").addEventListener("click", async () => {
        if (aoSair) {
            aoSair();
            return;
        }
        const { sair } = await import("../../../shared/js/services/authService.js");
        sair();
    });
    navegar("visao-geral", false);
    return { navegar, registrarSecao(id,titulo,descricao=''){
        secoes[id]=[titulo,titulo,descricao];let painel=$(`[data-op-panel="${id}"]`);
        if(!painel){painel=document.createElement('section');painel.dataset.opPanel=id;painel.hidden=true;$('.op-footer').before(painel);}
        let link=$(`[data-op-nav="${id}"]`);if(!link){link=document.createElement('a');link.className='sipa-sidebar-link';link.href='#'+id;link.dataset.opNav=id;link.append(iconeSvg(ICONE_DA_SECAO[id]||'grid'),document.createTextNode(titulo));const ultimo=$('.sipa-sidebar-menu [data-op-ultimo]');if(ultimo)ultimo.before(link);else $('.sipa-sidebar-menu').append(link);link.onclick=e=>{e.preventDefault();navegar(id);$('.op-sidebar').classList.remove('op-open');$('.op-menu-mobile')?.setAttribute('aria-expanded','false');};}return painel;
    },
    // Contador no item do menu (como o de mensagens do aluno): some com zero e é anunciado ao mudar.
    marcarContador(id,n,descricao){
        const link=$(`[data-op-nav="${id}"]`);if(!link)return;let badge=link.querySelector('.sipa-message-count');
        if(!badge){badge=document.createElement('span');badge.className='sipa-message-count';badge.setAttribute('aria-live','polite');link.append(badge);}
        n=Math.max(0,Number(n)||0);badge.textContent=n>99?'99+':String(n);badge.hidden=!n;badge.title=n?n+' '+descricao:'';badge.setAttribute('aria-label',badge.title);
    }};
}
