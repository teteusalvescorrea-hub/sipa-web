import {podeConsultarAdministrativoAluno,vinculoAdministrativoAluno,exigirAdministrativoAluno,aulaSemAdministracaoAlheia} from '../shared/js/escopoAlunoAdministrativo.js';
import {antecipacaoLocal} from './operador/antecipacaoLocal.js';
import {mensagensLocal} from './operador/mensagensLocal.js';
import {indicadoresLocal} from './indicadoresLocal.js';
import {servicoOperador} from '../nivel-1-operador/js/servicoOperador.js';
import * as regras from '../nivel-1-operador/js/dominioOperador.js';
import {editarCadastro,provasDoAluno,SITUACOES_PROVA} from '../nivel-1-operador/js/fichaOperador.js';
import {decidirAtestado,cancelarExcepcional,excecaoAgenda,corrigirAluno,situacaoRecurso,configurarUnidade} from '../shared/js/administracao.js';
import {exigirCapacidade,escopoPermitido} from '../shared/js/permissoesAdministrativas.js';
import {gerarRelatorio} from '../shared/js/relatoriosAdministrativos.js';
import {auditar} from '../shared/js/auditoria.js';
import {diaSemana,dataValida,agoraBrasil} from '../shared/js/calendario.js';
import {consultarAcessos,gerirAcesso,configurarPermissoes} from './contasAdministrativas.js';
import {excluirCadastro} from './exclusoes.js';
import {encaminharSolicitacaoMedica,obterSolicitacaoMedica} from '../nivel-1-operador/js/solicitacoesOperador.js';
export function criarServicoAdministrativo(adaptador,op,opcoes={}){
 const base=servicoOperador(adaptador,op,opcoes),mudar=fn=>adaptador.alterar(e=>fn(e));
 const aulaPropria=(e,a)=>a&&e.alunos.some(s=>s.id===a.alunoId&&escopoPermitido(op,regras.principal(s)));
 const operavel=(e,a)=>a&&(escopoPermitido(op,regras.unidade(a.unidade))||['A','D'].includes(a.categoria)&&aulaPropria(e,a));
 const contextoAula=a=>({...op,unidade:escopoPermitido(op,regras.unidade(a.unidade))?regras.unidade(a.unidade):op.unidade});
 const permitido=e=>({...e,alunos:e.alunos.filter(a=>escopoPermitido(op,regras.principal(a))),recursos:regras.consultarRecursos(e,op),aulas:e.aulas.filter(a=>escopoPermitido(op,regras.unidade(a.unidade))||aulaPropria(e,a)).map(a=>{const vista=aulaSemAdministracaoAlheia(e,op,a),v=vinculoAdministrativoAluno(e,a);return {...vista,unidade:regras.unidade(a.unidade),...(vista.solicitacaoMedica?{unidadeBaseAdministrativa:v.unidadeBase,vinculoAdministrativoInconsistente:v.inconsistencia}:{})};}),excecoesAgenda:(e.excecoesAgenda||[]).filter(x=>podeConsultarAdministrativoAluno(e,op,x)).map(x=>({...x,unidadeBaseAdministrativa:vinculoAdministrativoAluno(e,x).unidadeBase,vinculoAdministrativoInconsistente:vinculoAdministrativoAluno(e,x).inconsistencia})),configuracoesUnidades:Object.fromEntries(Object.entries(e.configuracoesUnidades||{}).filter(([u])=>escopoPermitido(op,u))),auditoria:(e.auditoria||[]).filter(x=>escopoPermitido(op,x.unidade))});
 async function documento(id){exigirCapacidade(op,'decidir-atestado');const e=await adaptador.ler(),{aula,solicitacao}=obterSolicitacaoMedica(e,op,id);const {lerAtestado}=await import('./aluno/documentosMedicos.js'),d=await lerAtestado(solicitacao.documento.id);if(!d||d.alunoId!==aula.alunoId||d.hash!==solicitacao.documento.hash)throw new Error('Documento original indisponível neste navegador.');return d.arquivo;}
 return {...base,excluirCadastro,
  async consultarAcessos(){const contas=await consultarAcessos();return op.unidadeConsulta?contas.filter(c=>c.unidade===op.unidadeConsulta):contas;},gerirAcesso,configurarPermissoes,
  async identidadesHistorico(){const autor=await (await import('./autenticacao.js')).exigirAdministrativo(3);exigirCapacidade(autor,'gestao-acessos',3);const auth=JSON.parse(localStorage.getItem('sipa.acessos.v2')||'{}'),e=await adaptador.ler();return [...(auth.contas||[]),...(e.contasAlunos||[]).map(c=>({...c,nome:e.alunos.find(a=>a.id===c.alunoId)?.nome})),...e.alunos,...e.recursos].map(({id,nome,perfil,unidade,unidadePrincipal})=>({id,nome,perfil,unidade:unidadePrincipal||unidade}));},
  async historicoAcessos(){exigirCapacidade(op,'gestao-acessos',3);const contas=await consultarAcessos(),ids=new Set(contas.map(c=>c.id));return (JSON.parse(globalThis.localStorage?.getItem('sipa.acessos.v2')).historicoAcessos||[]).filter(h=>(op.nivel===3||ids.has(h.contaId))&&(!op.unidadeConsulta||h.unidade===op.unidadeConsulta||h.antes?.unidade===op.unidadeConsulta||h.depois?.unidade===op.unidadeConsulta));},
  async instrutoresParaVeiculo(categoria,u=op.unidade){if(!escopoPermitido(op,u))throw new Error('Unidade não autorizada.');return regras.instrutoresParaVeiculo(await adaptador.ler(),{...op,unidade:u},categoria);},
  editarVeiculo:(id,d)=>mudar(e=>{const r=regras.recursoAdministrativo(e,op,id);return regras.editarVeiculo(e,{...op,unidade:r.unidade},id,d);}),
  editarInstrutor:(id,d)=>mudar(e=>{const r=regras.recursoAdministrativo(e,op,id);return regras.editarInstrutor(e,{...op,unidade:r.unidade},id,d);}),
  async detalhesAgendamento(id){const e=await adaptador.ler(),a=e.aulas.find(a=>a.id===id);if(!a)throw new Error('Aula não autorizada.');const r=regras.detalhesAgendamento(e,contextoAula(a),id);return {...r,aula:aulaSemAdministracaoAlheia(e,op,r.aula,a)};},
  registrarFrequencia:(id,status,motivo)=>mudar(e=>{const a=e.aulas.find(a=>a.id===id);if(!operavel(e,a))throw new Error('Aula não autorizada.');return regras.registrarFrequenciaRecepcao(e,contextoAula(a),id,status,motivo);}),
  async pares(data,hora,f){const e=await adaptador.ler(),v=e.recursos.find(r=>r.id===f?.veiculoId),u=v?.unidade||f?.unidade||op.unidade,compartilhada=['A','D'].includes(f?.categoria);if(!escopoPermitido(op,u)&&!compartilhada)throw new Error('Unidade não autorizada.');return regras.paresNaUnidade(e,{...op,unidade:compartilhada?op.unidade:u},data,hora,f);},
  async alunosAgendaveis(data,inicio,par){const e=await adaptador.ler();return e.alunos.filter(a=>escopoPermitido(op,regras.principal(a))).flatMap(a=>{try{regras.agendarAula(e,{...op,unidade:a.unidadeCarro||a.unidade},{...par,alunoId:a.id,data,inicio},'consulta');return [{...a,saldo:a.creditos?.[par.categoria]?.disponiveis??0}];}catch{return [];}});},
  async estado(){const e=permitido(await adaptador.ler()),acessos=op.nivel===3?(JSON.parse(globalThis.localStorage?.getItem('sipa.acessos.v2')||'{}').historicoAcessos||[]).filter(h=>['inicializacao-administrativa','permissoes','promocao-conta-principal'].includes(h.acao)).map(h=>({...h,usuario:h.responsavel,perfil:h.perfil||'operador',unidade:h.unidade||op.unidade,tipo:'acesso-'+h.acao,referencia:h.contaId||h.contas?.join(', ')})):[];const ids=new Set(e.aulas.flatMap(a=>(a.solicitacaoMedica?.eventos||[]).map(x=>x.responsavel)));const responsaveis=(JSON.parse(globalThis.localStorage?.getItem('sipa.acessos.v2')||'{}').contas||[]).filter(c=>ids.has(c.id)).map(c=>({id:c.id,nome:c.nome,perfil:c.perfil,unidade:c.unidade}));return {responsaveis,alunos:e.alunos,recursos:e.recursos,aulas:e.aulas,excecoesAgenda:e.excecoesAgenda||[],configuracoesUnidades:e.configuracoesUnidades||{},auditoria:op.nivel===3?[...(e.auditoria||[]),...acessos.filter(x=>escopoPermitido(op,x.unidade))]:[]};},
  documentoMedico:documento,
  encaminharSolicitacaoMedica:(id,nota)=>mudar(async e=>{await documento(id);const a=e.aulas.find(a=>a.solicitacaoMedica?.id===id);return encaminharSolicitacaoMedica(e,op,id,nota);}),
  decidirAtestado:(id,d)=>mudar(async e=>{await documento(id);return decidirAtestado(e,op,id,d);}),
  cancelarExcepcional:(id,d)=>mudar(e=>cancelarExcepcional(e,op,id,d)),
  excecao:d=>mudar(e=>excecaoAgenda(e,op,d)),
  corrigirAluno:(id,d,nota)=>mudar(e=>corrigirAluno(e,op,id,d,nota)),
  situacaoRecurso:(id,ativo,nota)=>mudar(e=>situacaoRecurso(e,op,id,ativo,nota)),
  configurarUnidade:(id,d)=>mudar(e=>configurarUnidade(e,op,id,d)),
  editarCadastro:(id,d,nota)=>mudar(e=>{exigirCapacidade(op,'editar-cadastro');if(String(nota||'').trim().length<5)throw new Error('Justifique a correção cadastral.');const n=editarCadastro(e,op,id,d,crypto.randomUUID(),new Date(),opcoes.politicaCpfLocal?.validar);return auditar(n,op,'correcao-cadastro',id,e.alunos.find(a=>a.id===id),n.alunos.find(a=>a.id===id),nota);}),
  corrigirProva:(id,tentativaId,d)=>mudar(e=>{exigirCapacidade(op,'editar-prova');if(!dataValida(d.data)||!SITUACOES_PROVA.includes(d.status)||String(d.justificativa||'').trim().length<5||d.confirmado!==true)throw new Error('Confirme uma correção com data, situação e justificativa válidas.');const a=regras.alunoAutorizado(e,op,id),tentativas=provasDoAluno(a),p=tentativas.find(p=>p.id===tentativaId);if(!p||p.origem==='oficial')throw new Error('Tentativa ausente ou registro oficial protegido.');const em=new Date().toISOString(),h={id:crypto.randomUUID(),tipo:'provas',titulo:'Correção administrativa de prova',em,responsavel:op.id,antes:structuredClone(p),depois:{data:d.data,status:d.status},motivo:d.justificativa};const nova={...p,data:d.data,status:d.status,resultado:['Aprovado','Reprovado','Cancelado'].includes(d.status)?d.status:null,historico:[...(p.historico||[]),h]};const n={...e,alunos:e.alunos.map(x=>x.id===id?{...x,tentativasProvas:tentativas.map(t=>t.id===p.id?nova:t),historico:[...(x.historico||[]),h]}:x)};return auditar(n,op,'correcao-prova',p.id,p,nova,d.justificativa);}),
  agendar:d=>mudar(e=>{const a=regras.alunoAutorizado(e,op,d.alunoId);return regras.agendarAula(e,{...op,unidade:a.unidadeCarro||a.unidade},d,crypto.randomUUID());}),
  cancelarAula:(id,d)=>mudar(e=>{const a=e.aulas.find(a=>a.id===id);if(!operavel(e,a))throw new Error('Aula fora do escopo.');return regras.cancelarAulaRecepcao(e,contextoAula(a),id,d);}),
  async relatorio(f){return gerarRelatorio(permitido(await adaptador.ler()),op,f);},
  ...antecipacaoLocal(op),
  ...mensagensLocal(op),
  // 06/12/2026 (indicadores): os indicadores com dados fictícios (dev/indicadoresLocal.js).
  ...indicadoresLocal(op),
 };
}
