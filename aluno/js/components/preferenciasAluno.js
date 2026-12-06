import {localCarro,nomeCambio,recursoCarroConsultavel} from '../../../shared/js/operacaoCarro.js';
import { UNIDADES_INSTITUCIONAIS, obterUnidadeInstitucional, normalizarChaveUnidade } from '../../../shared/js/catalogoUnidades.js';
import { HORAS_AGENDAMENTO } from '../domain/agendamentoAluno.js';
import {localCategoriaD,AVISO_ONIBUS,recursosOperacionaisD} from '../../../shared/js/categorias.js';
import {MENSAGEM_PRIMEIRA_AULA_24H} from '../domain/primeiraAula.js';

const criar = (tag, texto, classe) => { const n=document.createElement(tag); if(texto)n.textContent=texto; if(classe)n.className=classe; return n; };
const marcados = (form,nome) => [...form.querySelectorAll('input[name="'+nome+'"]:checked')].map(n=>n.value);
function grupo(form,nome,titulo,opcoes,selecionados=[]) {
    const f=criar('fieldset'),l=criar('legend',titulo),lista=criar('div',null,'preference-options');f.dataset.grupo=nome;f.append(l,lista);
    for(const [valor,texto] of opcoes){const label=criar('label'),i=criar('input');i.type='checkbox';i.name=nome;i.value=String(valor);i.checked=selecionados.map(String).includes(String(valor));label.append(i,document.createTextNode(texto));lista.append(label);}
    form.append(f);return f;
}
const dias = [[1,'Segunda'],[2,'Terça'],[3,'Quarta'],[4,'Quinta'],[5,'Sexta'],[6,'Sábado']];
// 04/12/2026 (tarefa 19): lidas ao montar a tela, e não no import, para trazer a unidade nova registrada no carregamento.
export const opcoesUnidades = () => UNIDADES_INSTITUCIONAIS.map(u=>[u.id,u.nome]);
function periodos(form) {
    const box=criar('div',null,'preference-periods');
    for(const [nome,horas] of [['Marcar manhã',HORAS_AGENDAMENTO.filter(h=>h<'11:00')],['Marcar tarde',HORAS_AGENDAMENTO.filter(h=>h>='13:00')]]){
        const b=criar('button',nome);b.type='button';b.onclick=()=>{form.querySelectorAll('input[name=horarios]').forEach(i=>{if(horas.includes(i.value))i.checked=true;});form.dispatchEvent(new Event('input',{bubbles:true}));};box.append(b);
    }
    form.querySelector('[data-grupo=horarios] legend').after(box);
}
function botao(texto,id){const b=criar('button',texto);b.type='button';if(id)b.id=id;return b;}
function feedback(erro,elemento){elemento.textContent=erro.message || String(erro);elemento.setAttribute('role','alert');}

export async function montarAgendamentoAutomatico(servico,aoConfirmar) {
    const manual=document.querySelector('.booking-content');
    if(!manual||document.getElementById('automatic-booking'))return;
    let dados=await servico.dadosAlunoLocal(),salvo=dados.aluno?.preferenciasAutomaticas;
    const modos=criar('div',null,'booking-mode-choice');modos.setAttribute('role','group');modos.setAttribute('aria-label','Forma de agendamento');
    const bManual=botao('Agendamento manual','booking-mode-manual'),bAuto=botao('Agendamento automático','booking-mode-auto');modos.append(bManual,bAuto);manual.before(modos);
    const secao=criar('section',null,'student-preferences');secao.id='automatic-booking';secao.hidden=true;manual.after(secao);
    secao.append(criar('h2','Agendamento automático'),criar('p','Escolha suas preferências. A busca considera os próximos 90 dias. A proposta só vira reserva após sua confirmação.'));
    // 06/12/2026 (Adriano 7.1): antes da primeira aula, o mesmo aviso das 24 horas do agendamento manual (a busca do back já
    // pula esses horários).
    if(dados.aluno?.primeiroAgendamento===true){const aviso=criar('p',MENSAGEM_PRIMEIRA_AULA_24H,'preference-primeira-aula');aviso.dataset.autoPrimeiraAula='';aviso.setAttribute('role','note');secao.append(aviso);}
    const form=criar('form');form.noValidate=true;const campos=criar('fieldset');campos.className='preference-fields';form.append(campos);secao.append(form);
    const label=criar('label','Categoria'),categoria=criar('select');categoria.name='categoria';categoria.id='auto-categoria';label.htmlFor=categoria.id;categoria.append(new Option('Categoria A — Moto','A'),new Option('Categoria B — Carro','B'),...((dados.categorias?.includes('D')||dados.resumo.categorias.D?.total>0)?[new Option('Categoria D — Ônibus','D')]:[]));if(dados.categorias?.length)for(const o of [...categoria.options])if(!dados.categorias.includes(o.value))o.remove();categoria.value=salvo?.categoria||dados.categorias?.[0]||'B';label.append(categoria);campos.append(label);
    grupo(campos,'unidades','Unidades aceitas',opcoesUnidades(),salvo?.unidades||[dados.aluno?.unidade].filter(Boolean).map(normalizarChaveUnidade));
    grupo(campos,'dias','Dias da semana',dias,[]);
    grupo(campos,'horarios','Horários de início',HORAS_AGENDAMENTO.map(h=>[h,h]),[]);periodos(form);
    const instrutores=grupo(campos,'instrutores','Instrutores preferidos',[]),veiculos=grupo(campos,'veiculos','Veículos preferidos',[]);
    const instrucoes=criar('p','Nenhum recurso marcado significa sem preferência. A busca sempre exige um instrutor e um veículo compatíveis e disponíveis.');campos.append(instrucoes);
    // 09/11/2026: uma chave "Qualquer …" em cada bloco (dia, horário, instrutor e veículo). Ligada, recolhe as opções do
    // bloco e vale tudo; desligada, o aluno escolhe só o que quiser (nada vem marcado ao entrar).
    const chaves={};
    function chaveQualquer(fieldset,nome,rotulo,ajuda){
        if(!fieldset)return;
        const linha=criar('label',null,'preference-qualquer'),i=criar('input'),textos=criar('span',null,'preference-qualquer-texto');i.type='checkbox';i.dataset.qualquer=nome;
        textos.append(criar('strong',rotulo),criar('small',ajuda));linha.append(i,textos,criar('span',null,'preference-qualquer-chave'));
        fieldset.querySelector('legend').after(linha);chaves[nome]=i;
        i.addEventListener('change',()=>{fieldset.classList.toggle('preference-com-qualquer',i.checked);if(i.checked)fieldset.querySelectorAll('.preference-options input').forEach(x=>{x.checked=false;});form.dispatchEvent(new Event('input',{bubbles:true}));});
    }
    chaveQualquer(form.querySelector('[data-grupo=dias]'),'dias','Qualquer dia','Segunda a sábado, o dia livre mais próximo.');
    chaveQualquer(form.querySelector('[data-grupo=horarios]'),'horarios','Qualquer horário','Manhã ou tarde, o horário livre mais próximo.');
    chaveQualquer(instrutores,'instrutores','Qualquer instrutor','O primeiro instrutor disponível e compatível.');
    chaveQualquer(veiculos,'veiculos','Qualquer veículo','O primeiro veículo disponível do seu tipo de carro.');
    instrucoes.textContent='Marque só o que preferir. Sem instrutor ou veículo marcado, vale qualquer um compatível e disponível.';
    const qtdLabel=criar('label','Quantidade de aulas'),qtd=criar('input');qtd.type='number';qtd.name='quantidade';qtd.id='auto-quantidade';qtd.min='1';qtd.value=String(salvo?.quantidade||1);qtdLabel.htmlFor=qtd.id;qtdLabel.append(qtd);campos.append(qtdLabel);
    const saldo=criar('p');saldo.id='auto-saldo';campos.append(saldo);
    const acoes=criar('div',null,'preference-actions'),salvar=botao('Salvar preferências','auto-salvar'),buscar=botao('Buscar horários automaticamente','auto-buscar');acoes.append(salvar,buscar);campos.append(acoes);
    const msg=criar('p');msg.id='auto-feedback';msg.setAttribute('role','status');const resultado=criar('div');resultado.id='auto-proposta';form.append(msg,resultado);
    let proposta=null,operacaoId=null,ocupado=false;
    const valores=()=>{
        const diasEscolhidos=chaves.dias?.checked?dias.map(([d])=>d):marcados(form,'dias').map(Number);
        const horasEscolhidas=chaves.horarios?.checked?[...HORAS_AGENDAMENTO]:marcados(form,'horarios');
        if(!diasEscolhidos.length)throw new Error('Escolha pelo menos um dia ou ligue "Qualquer dia".');
        if(!horasEscolhidas.length)throw new Error('Escolha pelo menos um horário ou ligue "Qualquer horário".');
        return {categoria:categoria.value,unidades:marcados(form,'unidades'),dias:diasEscolhidos,horarios:horasEscolhidas,
            instrutores:chaves.instrutores?.checked?[]:marcados(form,'instrutores'),veiculos:chaves.veiculos?.checked?[]:marcados(form,'veiculos'),quantidade:Number(qtd.value)};
    };
    // Marcas por categoria: trocar de categoria e voltar não perde o que o aluno marcou.
    const marcasPorCategoria={};let categoriaAtual=null;
    function recursos(inicial=false){
        if(categoriaAtual&&!inicial)marcasPorCategoria[categoriaAtual]={instrutores:marcados(form,'instrutores'),veiculos:marcados(form,'veiculos')};categoriaAtual=categoria.value;
        const fixa=categoria.value==='D'?'Cobilândia':categoria.value==='A'?'Vila Velha':dados.aluno?.unidadeCarro||dados.aluno?.unidade;
        const grupoUnidades=form.querySelector('[data-grupo=unidades]');
        grupoUnidades.hidden=Boolean(fixa);
        if(fixa)grupoUnidades.querySelectorAll('input').forEach(i=>{i.checked=i.value===normalizarChaveUnidade(fixa);});
        let aviso=form.querySelector('[data-local-fixo]');if(!aviso){aviso=criar('p');aviso.dataset.localFixo='';grupoUnidades.after(aviso);}aviso.hidden=!fixa;aviso.textContent=categoria.value==='D'?AVISO_ONIBUS:categoria.value==='B'?'Carro '+nomeCambio(dados.aluno.tipoCambio)+' · unidade cadastrada: '+(obterUnidadeInstitucional(fixa)?.nome||fixa)+'. O local pode variar conforme a data.':'Categoria A: aulas na pista Centro de Vila Velha.';
        const us=marcados(form,'unidades');
        for(const [tipo,box] of [['instrutor',instrutores],['veiculo',veiculos]]){
            const nome=tipo==='instrutor'?'instrutores':'veiculos',antes=marcasPorCategoria[categoria.value]?.[nome]??[],lista=box.querySelector('.preference-options');lista.replaceChildren();
            const rs=servico.recursosAutomaticos?servico.recursosAutomaticos(categoria.value).filter(r=>r.tipo===tipo):dados.registros.filter(r=>r.tipo===tipo&&r.ativo===true&&r.disponivel!==false&&(categoria.value==='D'?recursosOperacionaisD(dados.registros).some(x=>x.id===r.id):categoria.value==='B'?recursoCarroConsultavel(r,fixa)&&(tipo==='instrutor'||r.tipoCambio===dados.aluno.tipoCambio):us.includes(normalizarChaveUnidade(r.unidade)))&&(tipo==='instrutor'?r.categorias?.includes(categoria.value):r.categoria===categoria.value));
            for(const r of rs){const l=criar('label'),i=criar('input');i.type='checkbox';i.name=nome;i.value=r.id;i.checked=antes.includes(r.id);l.append(i,document.createTextNode(r.nome));lista.append(l);}
            // Integrado: a API não lista a frota para o aluno, então o id salvo que não apareceu nas aulas ou consultas continua marcado (não está indisponível).
            if(inicial||servico.recursosAutomaticos)for(const id of antes.filter(id=>!rs.some(r=>r.id===id))){const l=criar('label'),i=criar('input');i.type='checkbox';i.name=nome;i.value=id;i.checked=true;l.append(i,document.createTextNode(servico.recursosAutomaticos?dados.registros?.find(r=>r.id===id)?.nome||(tipo==='instrutor'?'Instrutor':'Veículo')+' salvo nas suas preferências':'Recurso salvo indisponível — desmarque ou revise suas preferências.'));lista.append(l);}
            if(!lista.children.length)lista.append(criar('p',servico.recursosAutomaticos?'Nenhum '+(tipo==='instrutor'?'instrutor':'veículo')+' conhecido nesta categoria. A busca escolhe o primeiro livre.':'Nenhum recurso compatível cadastrado para esta seleção.'));
        }
        const disponiveis=dados.resumo.categorias[categoria.value].disponiveis;qtd.max=String(disponiveis??0);saldo.textContent=disponiveis==null?'Saldo precisa de conferência.':'Saldo disponível: '+disponiveis+' aula(s).';buscar.disabled=!(disponiveis>0);
    }
    function invalidar(){proposta=null;operacaoId=null;resultado.replaceChildren();msg.textContent='';}
    window.addEventListener('sipa-recursos-atualizados',async()=>{if(ocupado)return;dados=await servico.dadosAlunoLocal();invalidar();recursos();});
    form.oninput=e=>{if(ocupado)return;invalidar();if(e.target===categoria||e.target.name==='unidades')recursos();};
    form.onsubmit=e=>e.preventDefault();
    async function executar(tarefa){if(ocupado)return;ocupado=true;campos.disabled=true;try{await tarefa();}catch(e){feedback(e,msg);}finally{ocupado=false;campos.disabled=false;}}
    salvar.onclick=()=>executar(async()=>{await servico.salvarPreferenciasAutomaticas(valores());try{dados=await servico.dadosAlunoLocal();salvo=dados.aluno?.preferenciasAutomaticas??salvo;}catch{}recursos();msg.textContent='Preferências salvas. Nenhuma aula foi reservada.';msg.setAttribute('role','status');});
    buscar.onclick=()=>executar(async()=>{
        invalidar();proposta=await servico.buscarAgendamentoAutomatico(valores());operacaoId=crypto.randomUUID();dados=await servico.dadosAlunoLocal();
        msg.textContent='Encontramos '+proposta.aulas.length+' horários compatíveis com suas preferências, de '+proposta.solicitadas+' solicitado(s). Ainda não estão reservados.';
        msg.setAttribute('role','status');const lista=criar('ol');
        for(const a of proposta.aulas){const li=criar('li'),u=obterUnidadeInstitucional(a.unidade),local=proposta.categoria==='D'?localCategoriaD(a.data):proposta.categoria==='B'?localCarro(dados.aluno,a.data):null;li.append(criar('strong',a.data.split('-').reverse().join('/')+' · '+a.hora+' · Categoria '+proposta.categoria),criar('p',local?.nome||u?.nome||a.unidade),criar('p',local?.endereco||u?.enderecoCompleto||'Endereço não informado'),criar('p',(dados.registros.find(r=>r.id===a.instrutorId)?.nome||a.instrutor||'Instrutor')+' · '+(dados.registros.find(r=>r.id===a.veiculoId)?.nome||a.veiculo||'Veículo')));lista.append(li);}
        resultado.append(lista);
        if(!proposta.aulas.length)return;
        resultado.append(criar('p','Créditos a utilizar: '+proposta.aulas.length+' · Saldo previsto: '+(dados.resumo.categorias[proposta.categoria].disponiveis-proposta.aulas.length)+'. A disponibilidade será verificada novamente ao confirmar.'));
        const confirmar=botao('Confirmar as '+proposta.aulas.length+' aulas','auto-confirmar');resultado.append(confirmar);
        confirmar.onclick=()=>executar(async()=>{
            confirmar.disabled=true;
            try{
                const aulas=await servico.reservarAulasLocais({categoria:proposta.categoria,operacaoId,aulas:proposta.aulas});
                proposta=null;resultado.replaceChildren();msg.textContent='Aulas confirmadas.';
                await aoConfirmar(aulas,buscar);dados=await servico.dadosAlunoLocal();recursos();
            }catch(e){confirmar.disabled=false;throw e;}
        });
    });
    function modo(automatico){if(ocupado)return;manual.hidden=automatico;secao.hidden=!automatico;bManual.setAttribute('aria-pressed',String(!automatico));bAuto.setAttribute('aria-pressed',String(automatico));}
    bManual.onclick=()=>modo(false);bAuto.onclick=()=>modo(true);recursos(true);modo(false);
}
