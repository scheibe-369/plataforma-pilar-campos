import { ErroBackend, type Tarefa, type TarefaPasso, type TipoTarefa, type Uuid } from '@/shared/api/contract'
import { formatNumero, hojeLuanda } from '@/shared/lib/format'
import { utilizadorAtualId } from './auth'
import { agora, atualizarLinha, bd, eliminarLinhas, inserirLinha, porId } from './db'
import { arred } from './motor/composicoes'
import { gerarCompras } from './motor/compras'
import { gerarCronograma } from './motor/cronograma'
import {
  marcarRascunhoDesatualizado,
  marcarRascunhosComArtigo,
  orcamentar,
  proporComposicaoIa,
  recomputarTotais,
  refrescarLinha,
} from './motor/orcamento'
import { invalidarCachePrecos } from './motor/precos'
import { quantificarFolha, quantificarImagem, quantificarPromob, quantificarPromobCsv, tipoDaFolha } from './motor/quantificacao'
import { descarregar } from './storage'

/**
 * Fila de tarefas de demonstração (PRD 2.7): tudo o que demora é uma tarefa, com
 * progresso e mensagem atualizados na linha de `tarefas`, que o front acompanha por Realtime.
 */

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
const tick = () => espera(380 + Math.random() * 420)

function atualizarTarefa(id: Uuid, alt: Partial<Tarefa>) {
  atualizarLinha('tarefas', id, alt)
}

function terminar(id: Uuid, estado: Tarefa['estado'], mensagem: string, resultado?: Record<string, unknown>, erro?: string) {
  atualizarTarefa(id, { estado, mensagem, resultado: resultado ?? null, erro: erro ?? null, terminado_em: agora() })
}

export function criarTarefa(tipo: TipoTarefa, projetoId: Uuid | null, parametros: Record<string, unknown> | null): Uuid {
  const emCurso = bd.tarefas.find(
    (t) => t.tipo === tipo && t.projeto_id === projetoId && (t.estado === 'pendente' || t.estado === 'em_curso'),
  )
  if (emCurso) throw new ErroBackend('tarefa_em_curso', 'Já está uma tarefa deste tipo em curso. Aguarde que termine.')
  const t = inserirLinha('tarefas', {
    projeto_id: projetoId,
    tipo,
    estado: 'pendente',
    progresso_atual: 0,
    progresso_total: 0,
    mensagem: 'Na fila',
    erro: null,
    parametros,
    resultado: null,
    criado_por: utilizadorAtualId() ?? bd.utilizadores[0]?.id,
    terminado_em: null,
  })
  void executar(t.id)
  return t.id
}

async function executar(id: Uuid) {
  await espera(500)
  const t = porId('tarefas', id)
  if (!t) return
  atualizarTarefa(id, { estado: 'em_curso', mensagem: 'A começar' })
  try {
    switch (t.tipo) {
      case 'quantificar_plantas':
        return await quantificarPlantas(t)
      case 'quantificar_promob':
      case 'quantificar_imagem':
        return await quantificarFicheiros(t)
      case 'orcamentar':
        return await tarefaOrcamentar(t)
      case 'propor_composicao':
        return await tarefaProporComposicao(t)
      case 'gerar_cronograma':
        return await tarefaSimples(t, ['A ler o orçamento', 'A agrupar atividades', 'A calcular durações e datas'], () => {
          gerarCronograma(t.projeto_id!)
          const n = bd.cronograma_atividades.filter((a) => a.projeto_id === t.projeto_id).length
          return `Cronograma gerado com ${n} atividades.`
        })
      case 'gerar_compras':
        return await tarefaSimples(t, ['A ler o orçamento', 'A somar quantidades por artigo', 'A abater stock e definir datas limite'], () => {
          gerarCompras(t.projeto_id!)
          const n = bd.compras_linhas.filter((a) => a.projeto_id === t.projeto_id).length
          return `Lista de compras gerada com ${n} artigos.`
        })
      case 'importar_bc3':
        return await tarefaImportarBc3(t)
      case 'sincronizar_odoo':
        return await tarefaSincronizarOdoo(t)
      case 'ligar_artigos':
        return await tarefaLigarArtigos(t)
    }
  } catch (e) {
    const msg = e instanceof ErroBackend ? e.message : 'Ocorreu um erro inesperado na tarefa.'
    terminar(id, 'erro', msg, undefined, msg)
  }
}

async function tarefaSimples(t: Tarefa, passos: string[], fim: () => string) {
  atualizarTarefa(t.id, { progresso_total: passos.length })
  for (let i = 0; i < passos.length; i++) {
    atualizarTarefa(t.id, { progresso_atual: i, mensagem: passos[i] })
    await tick()
  }
  const msg = fim()
  atualizarTarefa(t.id, { progresso_atual: passos.length })
  terminar(t.id, 'concluida', msg)
}

/* ───────── Quantificação ───────── */

function limparLinhasIaNaoConfirmadas(projetoId: Uuid, ficheiroIds: Uuid[]) {
  const ids = new Set(ficheiroIds)
  eliminarLinhas(
    'mapa_linhas',
    (l) =>
      l.projeto_id === projetoId &&
      !!l.ficheiro_id &&
      ids.has(l.ficheiro_id) &&
      ['planta', 'promob', 'imagem'].includes(l.origem_tipo) &&
      (l.estado === 'por_confirmar' || l.estado === 'estimativa'),
  )
}

function passarParaQuantificacao(projetoId: Uuid) {
  const p = porId('projetos', projetoId)
  if (p?.estado === 'rascunho') atualizarLinha('projetos', projetoId, { estado: 'quantificacao' })
  marcarRascunhoDesatualizado(projetoId)
}

/** Folhas que falham na primeira tentativa (para demonstrar "Repetir"). */
function falhaNaPrimeira(numero: number, total: number) {
  return total >= 4 && numero === 4
}

async function quantificarPlantas(t: Tarefa) {
  const ficheiroIds = ((t.parametros?.ficheiro_ids as Uuid[]) ?? []).filter((f) => porId('ficheiros', f))
  const folhas = bd.ficheiro_folhas
    .filter((f) => ficheiroIds.includes(f.ficheiro_id))
    .sort((a, b) => (a.ficheiro_id === b.ficheiro_id ? a.numero - b.numero : a.ficheiro_id.localeCompare(b.ficheiro_id)))
  if (!folhas.length) throw new ErroBackend('sem_folhas', 'Os ficheiros escolhidos não têm folhas para ler.')
  limparLinhasIaNaoConfirmadas(t.projeto_id!, ficheiroIds)
  passarParaQuantificacao(t.projeto_id!)
  const passos = folhas.map((f, i) =>
    inserirLinha('tarefa_passos', {
      tarefa_id: t.id,
      ordem: i + 1,
      descricao: `Folha ${f.numero}`,
      folha_id: f.id,
      estado: 'pendente',
      erro: null,
      tentativas: 0,
    }),
  )
  atualizarTarefa(t.id, { progresso_total: folhas.length, progresso_atual: 0 })
  let novas = 0
  let erros = 0
  for (let i = 0; i < folhas.length; i++) {
    const f = folhas[i]
    const passo = passos[i]
    atualizarTarefa(t.id, { mensagem: `A ler a folha ${i + 1} de ${folhas.length}` })
    atualizarLinha('tarefa_passos', passo.id, { estado: 'em_curso' })
    await tick()
    if (falhaNaPrimeira(f.numero, folhas.length)) {
      const erro = `Não foi possível ler a escala da folha ${f.numero}.`
      atualizarLinha('tarefa_passos', passo.id, { estado: 'erro', erro, tentativas: 1 })
      atualizarLinha('ficheiro_folhas', f.id, { estado: 'erro', erro, tipo_folha: tipoDaFolha(f.numero) })
      erros++
    } else {
      novas += quantificarFolha(t.projeto_id!, f.ficheiro_id, f.id, f.numero).length
      atualizarLinha('tarefa_passos', passo.id, { estado: 'concluido', tentativas: 1 })
      atualizarLinha('ficheiro_folhas', f.id, { estado: 'processada', erro: null, tipo_folha: tipoDaFolha(f.numero) })
    }
    atualizarTarefa(t.id, { progresso_atual: i + 1 })
  }
  const base = `${formatNumero(novas, 0)} linhas novas no mapa.`
  if (erros) terminar(t.id, 'concluida_com_erros', `${base} ${erros === 1 ? '1 folha falhou' : `${erros} folhas falharam`}: pode repetir.`, { linhas: novas, erros })
  else terminar(t.id, 'concluida', `Quantificação concluída. ${base}`, { linhas: novas })
}

async function quantificarFicheiros(t: Tarefa) {
  const ficheiroIds = ((t.parametros?.ficheiro_ids as Uuid[]) ?? []).filter((f) => porId('ficheiros', f))
  if (!ficheiroIds.length) throw new ErroBackend('sem_ficheiros', 'Escolha pelo menos um ficheiro.')
  limparLinhasIaNaoConfirmadas(t.projeto_id!, ficheiroIds)
  passarParaQuantificacao(t.projeto_id!)
  const etapas = ['A abrir o ficheiro', 'A identificar módulos e medidas', 'A associar composições']
  atualizarTarefa(t.id, { progresso_total: ficheiroIds.length * etapas.length })
  let novas = 0
  let k = 0
  for (const fid of ficheiroIds) {
    const f = porId('ficheiros', fid)!
    for (const etapa of etapas) {
      atualizarTarefa(t.id, { progresso_atual: k++, mensagem: `${etapa}: ${f.nome}` })
      await tick()
    }
    if (t.tipo === 'quantificar_imagem') {
      novas += quantificarImagem(t.projeto_id!, fid, fid).length
    } else {
      let criadas = 0
      if (f.caminho_csv) {
        try {
          const blob = await descarregar('projetos', f.caminho_csv)
          criadas = quantificarPromobCsv(t.projeto_id!, fid, await blob.text()).length
        } catch {
          criadas = 0
        }
      }
      if (!criadas) criadas = quantificarPromob(t.projeto_id!, fid, fid).length
      novas += criadas
    }
    atualizarTarefa(t.id, { progresso_atual: k })
  }
  const msg =
    t.tipo === 'quantificar_imagem'
      ? `${formatNumero(novas, 0)} linhas de estimativa no mapa. Use a listagem do Promob para o orçamento final.`
      : `Quantificação concluída. ${formatNumero(novas, 0)} linhas novas no mapa.`
  terminar(t.id, 'concluida', msg, { linhas: novas })
}

export async function repetirPasso(passoId: Uuid) {
  const passo = porId('tarefa_passos', passoId)
  if (!passo) throw new ErroBackend('nao_encontrado', 'Passo não encontrado.')
  if (passo.estado !== 'erro') throw new ErroBackend('passo_sem_erro', 'Só se repetem passos que falharam.')
  const t = porId('tarefas', passo.tarefa_id)!
  atualizarLinha('tarefa_passos', passoId, { estado: 'em_curso', erro: null })
  atualizarTarefa(t.id, { estado: 'em_curso', mensagem: `A repetir: ${passo.descricao.toLowerCase()}`, terminado_em: null })
  void (async () => {
    await espera(1100)
    const folha = porId('ficheiro_folhas', passo.folha_id)
    let novas = 0
    if (folha) {
      novas = quantificarFolha(t.projeto_id!, folha.ficheiro_id, folha.id, folha.numero).length
      atualizarLinha('ficheiro_folhas', folha.id, { estado: 'processada', erro: null })
    }
    atualizarLinha('tarefa_passos', passoId, { estado: 'concluido', tentativas: passo.tentativas + 1 })
    const restantes = bd.tarefa_passos.filter((p) => p.tarefa_id === t.id && p.estado === 'erro').length
    const anteriores = Number(t.resultado?.linhas ?? 0)
    const total = anteriores + novas
    if (restantes) terminar(t.id, 'concluida_com_erros', `${total} linhas no mapa. Ainda ${restantes === 1 ? 'falta 1 folha' : `faltam ${restantes} folhas`}.`, { linhas: total, erros: restantes })
    else terminar(t.id, 'concluida', `Quantificação concluída. ${formatNumero(total, 0)} linhas novas no mapa.`, { linhas: total })
  })()
}

/* ───────── Orçamento ───────── */

async function tarefaOrcamentar(t: Tarefa) {
  const etapas = ['A ler o mapa confirmado', 'A procurar composições no banco', 'A pedir propostas à IA para linhas sem composição', 'A aplicar os preços atuais', 'A calcular totais']
  atualizarTarefa(t.id, { progresso_total: etapas.length })
  for (let i = 0; i < etapas.length - 1; i++) {
    atualizarTarefa(t.id, { progresso_atual: i, mensagem: etapas[i] })
    await tick()
  }
  atualizarTarefa(t.id, { progresso_atual: etapas.length - 1, mensagem: etapas[etapas.length - 1] })
  const r = orcamentar(t.projeto_id!, t.criado_por)
  await tick()
  atualizarTarefa(t.id, { progresso_atual: etapas.length })
  const partes = [`Orçamento calculado com ${r.linhas} linhas.`]
  if (r.ficaramDeFora) partes.push(`${r.ficaramDeFora === 1 ? '1 linha por confirmar ficou' : `${r.ficaramDeFora} linhas por confirmar ficaram`} de fora.`)
  if (r.propostas) partes.push(`${r.propostas === 1 ? '1 composição foi proposta' : `${r.propostas} composições foram propostas`} pela IA.`)
  if (r.semProposta) partes.push(`${r.semProposta === 1 ? '1 linha ficou' : `${r.semProposta} linhas ficaram`} sem composição.`)
  terminar(t.id, 'concluida', partes.join(' '), {
    orcamento_id: r.orcamento.id,
    linhas: r.linhas,
    fora: r.ficaramDeFora,
    propostas: r.propostas,
    sem_proposta: r.semProposta,
  })
}

async function tarefaProporComposicao(t: Tarefa) {
  const linhaId = t.parametros?.orcamento_linha_id as Uuid
  const linha = porId('orcamento_linhas', linhaId)
  if (!linha) throw new ErroBackend('nao_encontrado', 'Linha do orçamento não encontrada.')
  const orc = porId('orcamentos', linha.orcamento_id)
  if (orc?.estado !== 'rascunho') throw new ErroBackend('orcamento_emitido', 'Só se alteram linhas de um rascunho.')
  atualizarTarefa(t.id, { progresso_total: 2, progresso_atual: 0, mensagem: 'A procurar composições semelhantes' })
  await tick()
  atualizarTarefa(t.id, { progresso_atual: 1, mensagem: 'A montar a proposta' })
  await tick()
  const capOriginal = linha.capitulo_id
  const cap99 = porId('capitulos', capOriginal)?.codigo === '99'
  // A IA tenta de novo; no capítulo "Outros" procura no capítulo mais próximo pela descrição.
  const alvoCap = cap99 ? (bd.capitulos.find((c) => c.codigo === '01')?.id ?? capOriginal) : capOriginal
  const prop = proporComposicaoIa({ descricao: linha.descricao, unidade: linha.unidade, capitulo_id: alvoCap }, t.criado_por)
  if (!prop) throw new ErroBackend('sem_proposta', 'A IA não encontrou base suficiente para propor uma composição. Escolha uma existente.')
  atualizarLinha('orcamento_linhas', linha.id, { composicao_id: prop.id })
  if (linha.mapa_linha_id) atualizarLinha('mapa_linhas', linha.mapa_linha_id, { composicao_id: prop.id })
  refrescarLinha(porId('orcamento_linhas', linha.id)!)
  recomputarTotais(linha.orcamento_id)
  atualizarTarefa(t.id, { progresso_atual: 2 })
  terminar(t.id, 'concluida', `Composição ${prop.codigo} proposta. Fica por confirmar.`, { composicao_id: prop.id })
}

/* ───────── Globais: BC3, Odoo, ligações ───────── */

async function tarefaImportarBc3(t: Tarefa) {
  const caminho = String(t.parametros?.caminho ?? '')
  const etapas = ['A ler o ficheiro BC3', 'A importar materiais', 'A importar mão de obra', 'A importar composições', 'A registar preços']
  atualizarTarefa(t.id, { progresso_total: etapas.length })
  for (let i = 0; i < etapas.length; i++) {
    atualizarTarefa(t.id, { progresso_atual: i, mensagem: etapas[i] })
    await tick()
    if (i === 1 && /erro|invalido/i.test(caminho)) {
      const msg = 'Linha 3412: código de composição repetido (ALV.001). Nada foi importado.'
      terminar(t.id, 'erro', msg, { erros: [msg] }, msg)
      return
    }
  }
  // Novos preços BC3 de hoje para alguns materiais.
  const materiais = bd.artigos.filter((a) => a.origem === 'bc3' && a.tipo === 'material' && a.ativo)
  const escolhidos = materiais.filter((_, i) => i % 9 === 0).slice(0, 18)
  for (const a of escolhidos) {
    const atual = bd.precos.filter((p) => p.artigo_id === a.id).sort((x, y) => (x.data_preco < y.data_preco ? 1 : -1))[0]
    inserirLinha('precos', {
      artigo_id: a.id,
      valor: arred((atual?.valor ?? 1000) * 1.035),
      fonte: 'bc3',
      fornecedor_id: atual?.fornecedor_id ?? null,
      data_preco: hojeLuanda(),
      referencia: caminho.split('/').pop() ?? 'BC3',
      confirmado: true,
      criado_por: t.criado_por,
    })
    marcarRascunhosComArtigo(a.id)
  }
  invalidarCachePrecos()
  atualizarTarefa(t.id, { progresso_atual: etapas.length })
  terminar(t.id, 'concluida', `Banco de preços importado. ${escolhidos.length} preços novos.`, {
    materiais: 1243,
    mao_de_obra: 87,
    composicoes: 512,
    precos_novos: escolhidos.length,
    erros: [],
  })
}

async function tarefaSincronizarOdoo(t: Tarefa) {
  const s = inserirLinha('sincronizacoes', {
    tarefa_id: t.id,
    inicio: agora(),
    fim: null,
    estado: 'em_curso',
    n_artigos: 0,
    n_precos: 0,
    n_fornecedores: 0,
    n_stock: 0,
    erro: null,
  })
  const etapas = ['A ligar ao Odoo', 'A ler artigos', 'A ler compras e preços de fornecedor', 'A ler fornecedores', 'A ler stock']
  atualizarTarefa(t.id, { progresso_total: etapas.length })
  for (let i = 0; i < etapas.length; i++) {
    atualizarTarefa(t.id, { progresso_atual: i, mensagem: etapas[i] })
    await tick()
  }
  const comOdoo = bd.artigos.filter((a) => a.odoo_product_id && a.ativo)
  const novos = comOdoo.slice(0, 6)
  for (const a of novos) {
    const atual = bd.precos.filter((p) => p.artigo_id === a.id).sort((x, y) => (x.data_preco < y.data_preco ? 1 : -1))[0]
    inserirLinha('precos', {
      artigo_id: a.id,
      valor: arred((atual?.valor ?? 1000) * (1 + (Math.random() * 0.04 - 0.01))),
      fonte: 'odoo_compra',
      fornecedor_id: atual?.fornecedor_id ?? null,
      data_preco: hojeLuanda(),
      referencia: `PO/2026/${String(4100 + Math.floor(Math.random() * 800)).padStart(5, '0')}`,
      confirmado: true,
      criado_por: null,
    })
    marcarRascunhosComArtigo(a.id)
  }
  invalidarCachePrecos()
  atualizarLinha('sincronizacoes', s.id, {
    fim: agora(),
    estado: 'concluida',
    n_artigos: 1482,
    n_precos: novos.length,
    n_fornecedores: bd.fornecedores.length,
    n_stock: 731,
  })
  atualizarTarefa(t.id, { progresso_atual: etapas.length })
  terminar(t.id, 'concluida', `Sincronização concluída. ${novos.length} preços novos.`, { n_precos: novos.length })
}

async function tarefaLigarArtigos(t: Tarefa) {
  const etapas = ['A ler artigos do BC3 sem ligação', 'A comparar descrições e unidades', 'A comparar preços']
  atualizarTarefa(t.id, { progresso_total: etapas.length })
  for (let i = 0; i < etapas.length; i++) {
    atualizarTarefa(t.id, { progresso_atual: i, mensagem: etapas[i] })
    await tick()
  }
  const jaPropostos = new Set(bd.ligacoes_propostas.map((l) => l.artigo_odoo_id))
  const odooLivres = bd.artigos.filter((a) => a.origem === 'odoo' && a.ativo && !jaPropostos.has(a.id))
  const bc3Livres = bd.artigos.filter((a) => a.origem === 'bc3' && a.ativo && !a.odoo_product_id)
  let n = 0
  for (const o of odooLivres.slice(0, 4)) {
    const par = bc3Livres.find((b) => b.unidade === o.unidade && !bd.ligacoes_propostas.some((l) => l.artigo_id === b.id))
    if (!par) continue
    inserirLinha('ligacoes_propostas', { artigo_id: par.id, artigo_odoo_id: o.id, confianca: arred(0.41 + Math.random() * 0.2, 2), estado: 'proposta' })
    n++
  }
  atualizarTarefa(t.id, { progresso_atual: etapas.length })
  terminar(t.id, 'concluida', n ? `${n === 1 ? '1 ligação nova proposta' : `${n} ligações novas propostas`}.` : 'Não foram encontradas ligações novas.', { novas: n })
}

/** Passos de uma tarefa (para o front mostrar o que falhou). */
export function passosDaTarefa(tarefaId: Uuid): TarefaPasso[] {
  return bd.tarefa_passos.filter((p) => p.tarefa_id === tarefaId).sort((a, b) => a.ordem - b.ordem)
}
