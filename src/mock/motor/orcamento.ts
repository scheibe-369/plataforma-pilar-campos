import {
  ErroBackend,
  type AlertaLinha,
  type Composicao,
  type MapaLinha,
  type Orcamento,
  type OrcamentoLinha,
  type Uuid,
} from '@/shared/api/contract'
import { formatNumero } from '@/shared/lib/format'
import { agora, atualizarLinha, bd, eliminarLinhas, inserirLinha, porId } from '../db'
import { arred, custoComposicao, linhasDaComposicao } from './composicoes'
import { invalidarCachePrecos } from './precos'

/* ───────── Consultas de apoio ───────── */

export function orcamentosDoProjeto(projetoId: Uuid): Orcamento[] {
  return bd.orcamentos.filter((o) => o.projeto_id === projetoId).sort((a, b) => b.versao - a.versao)
}

export function rascunhoDoProjeto(projetoId: Uuid): Orcamento | undefined {
  return orcamentosDoProjeto(projetoId).find((o) => o.estado === 'rascunho')
}

export function emitidoMaisRecente(projetoId: Uuid): Orcamento | undefined {
  return orcamentosDoProjeto(projetoId).find((o) => o.estado === 'emitido')
}

/** Orçamento usado pelo cronograma e pelas compras: emitido mais recente; sem nenhum, o rascunho. */
export function orcamentoDeReferencia(projetoId: Uuid): Orcamento | undefined {
  return emitidoMaisRecente(projetoId) ?? rascunhoDoProjeto(projetoId)
}

/* ───────── Desatualização (triggers do backend) ───────── */

export function marcarRascunhoDesatualizado(projetoId: Uuid) {
  const r = rascunhoDoProjeto(projetoId)
  if (r && !r.desatualizado) atualizarLinha('orcamentos', r.id, { desatualizado: true })
}

export function marcarRascunhosComComposicao(composicaoId: Uuid) {
  const ids = new Set(bd.orcamento_linhas.filter((l) => l.composicao_id === composicaoId).map((l) => l.orcamento_id))
  for (const id of ids) {
    const o = porId('orcamentos', id)
    if (o?.estado === 'rascunho' && !o.desatualizado) atualizarLinha('orcamentos', id, { desatualizado: true })
  }
}

export function marcarRascunhosComArtigo(artigoId: Uuid) {
  invalidarCachePrecos()
  const linhas = new Set(bd.orcamento_linha_componentes.filter((c) => c.artigo_id === artigoId).map((c) => c.orcamento_linha_id))
  const orcs = new Set<Uuid>()
  for (const lid of linhas) {
    const l = porId('orcamento_linhas', lid)
    if (l) orcs.add(l.orcamento_id)
  }
  for (const id of orcs) {
    const o = porId('orcamentos', id)
    if (o?.estado === 'rascunho' && !o.desatualizado) atualizarLinha('orcamentos', id, { desatualizado: true })
  }
}

/* ───────── Correspondência mapa → composição ───────── */

function tokens(t: string): Set<string> {
  return new Set(
    t
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((p) => p.length > 2),
  )
}

function semelhanca(a: string, b: string): number {
  const ta = tokens(a)
  const tb = tokens(b)
  if (!ta.size || !tb.size) return 0
  let comum = 0
  ta.forEach((x) => tb.has(x) && comum++)
  return comum / Math.max(ta.size, tb.size)
}

export function procurarComposicao(linha: Pick<MapaLinha, 'codigo' | 'descricao' | 'unidade' | 'capitulo_id'>): Composicao | undefined {
  if (linha.codigo) {
    const porCodigo = bd.composicoes.find((c) => c.codigo === linha.codigo)
    if (porCodigo) return porCodigo
  }
  let melhor: Composicao | undefined
  let pontos = 0
  for (const c of bd.composicoes) {
    if (c.capitulo_id !== linha.capitulo_id || c.unidade !== linha.unidade) continue
    const s = semelhanca(c.descricao, linha.descricao)
    if (s > pontos) {
      pontos = s
      melhor = c
    }
  }
  return pontos >= 0.5 ? melhor : undefined
}

/* ───────── Proposta de composição pela IA (simulada) ───────── */

let seqIa = 0

function proximoCodigoIa(): string {
  const usados = bd.composicoes.filter((c) => c.codigo.startsWith('IA.')).map((c) => Number(c.codigo.slice(3)) || 0)
  seqIa = Math.max(seqIa, ...usados, 0) + 1
  return `IA.${String(seqIa).padStart(4, '0')}`
}

/** Devolve a composição proposta ou undefined quando a IA não encontra base (capítulo "Outros"). */
export function proporComposicaoIa(
  linha: Pick<OrcamentoLinha, 'descricao' | 'unidade' | 'capitulo_id'>,
  utilizadorId: Uuid | null,
): Composicao | undefined {
  const cap = porId('capitulos', linha.capitulo_id)
  if (!cap || cap.codigo === '99') return undefined
  const candidatas = bd.composicoes
    .filter((c) => c.capitulo_id === linha.capitulo_id && c.origem !== 'ia')
    .map((c) => ({ c, s: semelhanca(c.descricao, linha.descricao) + (c.unidade === linha.unidade ? 0.3 : 0) }))
    .sort((a, b) => b.s - a.s)
  const base = candidatas.slice(0, 3).map((x) => x.c)
  if (!base.length) return undefined
  const ref = base[0]
  const ajuste = 0.92 + ((linha.descricao.length * 7) % 17) / 100
  const comp = inserirLinha('composicoes', {
    codigo: proximoCodigoIa(),
    descricao: linha.descricao,
    descricao_longa: null,
    unidade: linha.unidade,
    capitulo_id: linha.capitulo_id,
    origem: 'ia',
    estado: 'por_confirmar',
    meios_auxiliares_pct: ref.meios_auxiliares_pct,
    justificacao:
      `Não existe no banco uma composição para "${linha.descricao}". ` +
      `Proposta montada a partir de ${base.length === 1 ? 'uma composição semelhante' : `${base.length} composições semelhantes`} do capítulo ${cap.nome} ` +
      `(${base.map((b) => b.codigo).join(', ')}), com rendimentos ${ajuste < 1 ? 'reduzidos' : 'aumentados'} ${formatNumero(Math.abs(ajuste - 1) * 100, 0)}% ` +
      `pela diferença de complexidade. Confirme os rendimentos de mão de obra antes de emitir.`,
    confirmado_por: null,
    confirmado_em: null,
    atualizado_por: utilizadorId,
  })
  linhasDaComposicao(ref.id).forEach((l, i) => {
    inserirLinha('composicao_linhas', {
      composicao_id: comp.id,
      artigo_id: l.artigo_id,
      subcomposicao_id: l.subcomposicao_id,
      rendimento: arred(l.rendimento * ajuste, 4),
      ordem: i + 1,
    })
  })
  return comp
}

/* ───────── Cálculo de uma linha aos preços atuais ───────── */

function margemDaLinha(orc: Orcamento, capituloId: Uuid): number {
  const oc = bd.orcamento_capitulos.find((c) => c.orcamento_id === orc.id && c.capitulo_id === capituloId)
  return oc?.margem_pct ?? orc.margem_pct
}

/** Recalcula custos de uma linha a partir da composição, aos preços atuais, e regrava os componentes. */
export function refrescarLinha(linha: OrcamentoLinha) {
  eliminarLinhas('orcamento_linha_componentes', (c) => c.orcamento_linha_id === linha.id)
  const comp = porId('composicoes', linha.composicao_id)
  const alertas = new Set<AlertaLinha>()
  if (!comp) {
    alertas.add('sem_composicao')
    atualizarLinha('orcamento_linhas', linha.id, {
      custo_material_unit: 0,
      custo_mo_unit: 0,
      custo_aux_unit: 0,
      custo_unit: 0,
      horas_mo: 0,
      alertas: [...alertas],
    })
    return
  }
  if (comp.estado === 'por_confirmar') alertas.add('composicao_por_confirmar')
  const custo = custoComposicao(comp.id)
  for (const c of custo.componentes) {
    c.alertas.forEach((a) => alertas.add(a))
    inserirLinha('orcamento_linha_componentes', {
      orcamento_linha_id: linha.id,
      artigo_id: c.artigo_id,
      descricao: c.descricao,
      tipo: c.tipo,
      unidade: c.unidade,
      rendimento: c.rendimento,
      preco_unit: c.preco_unit,
      fonte: c.fonte,
      data_preco: c.data_preco,
      fornecedor_id: c.fornecedor_id,
      subtotal: c.subtotal,
      alertas: c.alertas,
    })
  }
  atualizarLinha('orcamento_linhas', linha.id, {
    custo_material_unit: custo.material,
    custo_mo_unit: custo.mo,
    custo_aux_unit: custo.aux,
    custo_unit: custo.total,
    horas_mo: arred(custo.horasMo * linha.quantidade, 2),
    alertas: [...alertas],
  })
}

/** Totais com os custos unitários já gravados (não mexe em preços). */
export function recomputarTotais(orcamentoId: Uuid) {
  const orc = porId('orcamentos', orcamentoId)
  if (!orc) return
  const linhas = bd.orcamento_linhas.filter((l) => l.orcamento_id === orcamentoId)
  const caps = new Map<Uuid, { custo: number; venda: number }>()
  let mat = 0
  let mo = 0
  let aux = 0
  for (const l of linhas) {
    const m = margemDaLinha(orc, l.capitulo_id)
    const pvu = arred(l.custo_unit * (1 + m / 100))
    const tc = arred(l.custo_unit * l.quantidade)
    const tv = arred(pvu * l.quantidade)
    Object.assign(l, { margem_pct: m, preco_venda_unit: pvu, total_custo: tc, total_venda: tv })
    mat += l.custo_material_unit * l.quantidade
    mo += l.custo_mo_unit * l.quantidade
    aux += l.custo_aux_unit * l.quantidade
    const c = caps.get(l.capitulo_id) ?? { custo: 0, venda: 0 }
    c.custo += tc
    c.venda += tv
    caps.set(l.capitulo_id, c)
  }
  let custo = 0
  let venda = 0
  let ocultos = 0
  for (const oc of bd.orcamento_capitulos.filter((c) => c.orcamento_id === orcamentoId)) {
    const s = caps.get(oc.capitulo_id) ?? { custo: 0, venda: 0 }
    oc.subtotal_custo = arred(s.custo)
    oc.subtotal_venda = arred(s.venda)
    custo += s.custo
    venda += s.venda
    if (oc.oculto_cliente) ocultos += s.venda
  }
  const iva = arred((venda * orc.iva_pct) / 100)
  atualizarLinha('orcamentos', orcamentoId, {
    total_material: arred(mat),
    total_mao_de_obra: arred(mo),
    total_auxiliares: arred(aux),
    total_custo: arred(custo),
    total_margem: arred(venda - custo),
    total_venda: arred(venda),
    total_iva: iva,
    total_com_iva: arred(venda + iva),
    total_ocultos_venda: arred(ocultos),
  })
}

/* ───────── Orçamentar (tarefa) ───────── */

export interface ResultadoOrcamentar {
  orcamento: Orcamento
  linhas: number
  ficaramDeFora: number
  propostas: number
  semProposta: number
}

export function criarRascunho(projetoId: Uuid, versao?: number): Orcamento {
  const def = bd.definicoes[0]
  const v = versao ?? (orcamentosDoProjeto(projetoId)[0]?.versao ?? 0) + 1
  return inserirLinha('orcamentos', {
    projeto_id: projetoId,
    versao: v,
    estado: 'rascunho',
    desatualizado: false,
    margem_pct: def?.margem_padrao_pct ?? 20,
    iva_pct: def?.iva_padrao_pct ?? 14,
    condicoes: def?.condicoes_proposta ?? null,
    total_material: 0,
    total_mao_de_obra: 0,
    total_auxiliares: 0,
    total_custo: 0,
    total_margem: 0,
    total_venda: 0,
    total_iva: 0,
    total_com_iva: 0,
    total_ocultos_venda: 0,
    emitido_em: null,
    emitido_por: null,
  })
}

export function orcamentar(
  projetoId: Uuid,
  utilizadorId: Uuid | null,
  aoProgredir?: (atual: number, total: number, msg: string) => void,
): ResultadoOrcamentar {
  const orc = rascunhoDoProjeto(projetoId) ?? criarRascunho(projetoId)
  const mapa = bd.mapa_linhas.filter((l) => l.projeto_id === projetoId).sort((a, b) => a.ordem - b.ordem)
  const confirmadas = mapa.filter((l) => l.estado === 'confirmada')
  const ficaramDeFora = mapa.length - confirmadas.length
  const idsConfirmadas = new Set(confirmadas.map((l) => l.id))

  // Linhas cujo mapa deixou de estar confirmado saem do rascunho.
  const saem = new Set(
    bd.orcamento_linhas.filter((l) => l.orcamento_id === orc.id && (!l.mapa_linha_id || !idsConfirmadas.has(l.mapa_linha_id))).map((l) => l.id),
  )
  eliminarLinhas('orcamento_linha_componentes', (c) => saem.has(c.orcamento_linha_id))
  eliminarLinhas('orcamento_linhas', (l) => saem.has(l.id))

  let propostas = 0
  let semProposta = 0
  confirmadas.forEach((m, i) => {
    aoProgredir?.(i + 1, confirmadas.length, `A calcular a linha ${i + 1} de ${confirmadas.length}`)
    let linha = bd.orcamento_linhas.find((l) => l.orcamento_id === orc.id && l.mapa_linha_id === m.id)
    // Composição: a trocada à mão mantém-se; senão a do mapa; senão procura no banco; senão IA.
    let compId = linha?.composicao_id ?? m.composicao_id ?? procurarComposicao(m)?.id ?? null
    if (compId && !porId('composicoes', compId)) compId = null
    if (!compId) {
      const prop = proporComposicaoIa({ descricao: m.descricao, unidade: m.unidade, capitulo_id: m.capitulo_id }, utilizadorId)
      if (prop) {
        compId = prop.id
        propostas++
      } else semProposta++
    }
    if (compId && m.composicao_id !== compId) atualizarLinha('mapa_linhas', m.id, { composicao_id: compId })
    if (!linha) {
      linha = inserirLinha('orcamento_linhas', {
        orcamento_id: orc.id,
        mapa_linha_id: m.id,
        capitulo_id: m.capitulo_id,
        ordem: m.ordem,
        descricao: m.descricao,
        unidade: m.unidade,
        quantidade: m.quantidade ?? 0,
        composicao_id: compId,
        custo_material_unit: 0,
        custo_mo_unit: 0,
        custo_aux_unit: 0,
        custo_unit: 0,
        margem_pct: orc.margem_pct,
        preco_venda_unit: 0,
        total_custo: 0,
        total_venda: 0,
        horas_mo: 0,
        e_estimativa: m.e_estimativa,
        alertas: [],
      })
    } else {
      atualizarLinha('orcamento_linhas', linha.id, {
        capitulo_id: m.capitulo_id,
        ordem: m.ordem,
        descricao: m.descricao,
        unidade: m.unidade,
        quantidade: m.quantidade ?? 0,
        composicao_id: compId,
        e_estimativa: m.e_estimativa,
      })
    }
    refrescarLinha(linha)
  })

  // Capítulos do orçamento: mantém margens e ocultos; acrescenta novos; tira os vazios.
  const capsUsados = new Set(bd.orcamento_linhas.filter((l) => l.orcamento_id === orc.id).map((l) => l.capitulo_id))
  for (const capId of capsUsados) {
    if (!bd.orcamento_capitulos.some((c) => c.orcamento_id === orc.id && c.capitulo_id === capId)) {
      inserirLinha('orcamento_capitulos', {
        orcamento_id: orc.id,
        capitulo_id: capId,
        margem_pct: null,
        oculto_cliente: false,
        subtotal_custo: 0,
        subtotal_venda: 0,
      })
    }
  }
  eliminarLinhas('orcamento_capitulos', (c) => c.orcamento_id === orc.id && !capsUsados.has(c.capitulo_id))

  recomputarTotais(orc.id)
  atualizarLinha('orcamentos', orc.id, { desatualizado: false })

  const proj = porId('projetos', projetoId)
  if (proj && (proj.estado === 'rascunho' || proj.estado === 'quantificacao')) atualizarLinha('projetos', projetoId, { estado: 'orcamento' })

  return { orcamento: porId('orcamentos', orc.id)!, linhas: confirmadas.length, ficaramDeFora, propostas, semProposta }
}

/* ───────── Emitir e nova versão ───────── */

const BLOQUEANTES: AlertaLinha[] = ['sem_composicao', 'composicao_por_confirmar', 'sem_preco', 'preco_por_confirmar']

const TEXTO_ALERTA: Record<AlertaLinha, [string, string]> = {
  sem_composicao: ['linha sem composição', 'linhas sem composição'],
  composicao_por_confirmar: ['linha com composição por confirmar', 'linhas com composição por confirmar'],
  sem_preco: ['linha com artigo sem preço', 'linhas com artigos sem preço'],
  preco_por_confirmar: ['linha com preço por confirmar', 'linhas com preço por confirmar'],
  preco_antigo: ['linha com preço antigo', 'linhas com preço antigo'],
}

export function emitir(orcamentoId: Uuid, utilizadorId: Uuid | null): Orcamento {
  const orc = porId('orcamentos', orcamentoId)
  if (!orc) throw new ErroBackend('nao_encontrado', 'Orçamento não encontrado.')
  if (orc.estado === 'emitido') throw new ErroBackend('ja_emitido', 'Este orçamento já foi emitido.')
  if (orc.desatualizado) throw new ErroBackend('desatualizado', 'O orçamento está desatualizado. Recalcule antes de emitir.')
  const linhas = bd.orcamento_linhas.filter((l) => l.orcamento_id === orcamentoId)
  if (!linhas.length) throw new ErroBackend('vazio', 'O orçamento não tem linhas.')
  const faltas: string[] = []
  for (const a of BLOQUEANTES) {
    const n = linhas.filter((l) => l.alertas.includes(a)).length
    if (n) faltas.push(`${n} ${TEXTO_ALERTA[a][n === 1 ? 0 : 1]}`)
  }
  if (faltas.length) throw new ErroBackend('alertas_bloqueantes', `Não é possível emitir. Falta resolver: ${faltas.join(', ')}.`, faltas)
  const emitido = atualizarLinha('orcamentos', orcamentoId, {
    estado: 'emitido',
    emitido_em: agora(),
    emitido_por: utilizadorId,
    desatualizado: false,
  })!
  atualizarLinha('projetos', orc.projeto_id, { estado: 'proposta_emitida' })
  // Cronograma e compras deixam de corresponder ao último emitido.
  for (const a of bd.cronograma_atividades.filter((x) => x.projeto_id === orc.projeto_id)) {
    if (a.orcamento_id !== orcamentoId && !a.provisorio) atualizarLinha('cronograma_atividades', a.id, { provisorio: true })
  }
  for (const c of bd.compras_linhas.filter((x) => x.projeto_id === orc.projeto_id)) {
    if (c.orcamento_id !== orcamentoId && !c.provisorio) atualizarLinha('compras_linhas', c.id, { provisorio: true })
  }
  return emitido
}

export function novaVersao(orcamentoId: Uuid): Orcamento {
  const orig = porId('orcamentos', orcamentoId)
  if (!orig) throw new ErroBackend('nao_encontrado', 'Orçamento não encontrado.')
  if (rascunhoDoProjeto(orig.projeto_id))
    throw new ErroBackend('rascunho_existe', 'Já existe um rascunho neste projeto. Só pode haver um rascunho de cada vez.')
  const novo = criarRascunho(orig.projeto_id)
  atualizarLinha('orcamentos', novo.id, {
    margem_pct: orig.margem_pct,
    iva_pct: orig.iva_pct,
    condicoes: orig.condicoes,
  })
  for (const oc of bd.orcamento_capitulos.filter((c) => c.orcamento_id === orig.id)) {
    inserirLinha('orcamento_capitulos', { ...semBase(oc), orcamento_id: novo.id })
  }
  for (const l of bd.orcamento_linhas.filter((x) => x.orcamento_id === orig.id)) {
    const nl = inserirLinha('orcamento_linhas', { ...semBase(l), orcamento_id: novo.id, alertas: [...l.alertas] })
    for (const c of bd.orcamento_linha_componentes.filter((x) => x.orcamento_linha_id === l.id)) {
      inserirLinha('orcamento_linha_componentes', { ...semBase(c), orcamento_linha_id: nl.id, alertas: [...c.alertas] })
    }
  }
  recomputarTotais(novo.id)
  return porId('orcamentos', novo.id)!
}

function semBase<T extends { id: string; criado_em: string; atualizado_em: string }>(r: T): Omit<T, 'id' | 'criado_em' | 'atualizado_em'> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, criado_em, atualizado_em, ...resto } = r
  return resto
}
