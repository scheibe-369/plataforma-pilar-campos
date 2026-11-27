import type { AlertaLinha, ComposicaoResumo, FontePreco, TipoArtigo, Uuid } from '@/shared/api/contract'
import { bd, porId } from '../db'
import { precoAtual } from './precos'

/** Custo de uma composição aos preços atuais, com subcomposições expandidas. */

export interface ComponenteExpandido {
  artigo_id: Uuid
  descricao: string
  tipo: TipoArtigo
  unidade: string
  rendimento: number
  preco_unit: number
  fonte: FontePreco | null
  data_preco: string | null
  fornecedor_id: Uuid | null
  subtotal: number
  alertas: AlertaLinha[]
}

export interface CustoComposicao {
  material: number
  mo: number
  aux: number
  total: number
  horasMo: number
  componentes: ComponenteExpandido[]
}

export function linhasDaComposicao(composicaoId: Uuid) {
  return bd.composicao_linhas.filter((l) => l.composicao_id === composicaoId).sort((a, b) => a.ordem - b.ordem)
}

export function expandirComposicao(composicaoId: Uuid, fator = 1, profundidade = 0): ComponenteExpandido[] {
  if (profundidade > 4) return []
  const saida: ComponenteExpandido[] = []
  for (const l of linhasDaComposicao(composicaoId)) {
    if (l.subcomposicao_id) {
      saida.push(...expandirComposicao(l.subcomposicao_id, fator * l.rendimento, profundidade + 1))
      continue
    }
    const art = porId('artigos', l.artigo_id)
    if (!art) continue
    const pa = precoAtual(art.id)
    const alertas: AlertaLinha[] = []
    if (pa.semPreco) alertas.push('sem_preco')
    else {
      if (!pa.confirmado) alertas.push('preco_por_confirmar')
      if (pa.antigo) alertas.push('preco_antigo')
    }
    const rend = l.rendimento * fator
    const preco = pa.valor ?? 0
    saida.push({
      artigo_id: art.id,
      descricao: art.descricao,
      tipo: art.tipo,
      unidade: art.unidade,
      rendimento: rend,
      preco_unit: preco,
      fonte: pa.preco?.fonte ?? null,
      data_preco: pa.preco?.data_preco ?? null,
      fornecedor_id: pa.preco?.fornecedor_id ?? null,
      subtotal: arred(rend * preco),
      alertas,
    })
  }
  return saida
}

export function arred(v: number, casas = 2): number {
  const f = 10 ** casas
  return Math.round(v * f) / f
}

export function custoComposicao(composicaoId: Uuid): CustoComposicao {
  const comp = porId('composicoes', composicaoId)
  const componentes = expandirComposicao(composicaoId)
  let material = 0
  let mo = 0
  let horasMo = 0
  for (const c of componentes) {
    if (c.tipo === 'mao_de_obra') {
      mo += c.subtotal
      if (c.unidade === 'h') horasMo += c.rendimento
    } else material += c.subtotal
  }
  const aux = arred(((material + mo) * (comp?.meios_auxiliares_pct ?? 0)) / 100)
  return {
    material: arred(material),
    mo: arred(mo),
    aux,
    total: arred(material + mo + aux),
    horasMo: arred(horasMo, 3),
    componentes,
  }
}

export function composicaoResumo(id: Uuid): ComposicaoResumo | undefined {
  const c = porId('composicoes', id)
  if (!c) return undefined
  const custo = custoComposicao(id)
  const rascunhos = new Set(
    bd.orcamento_linhas
      .filter((l) => l.composicao_id === id)
      .map((l) => l.orcamento_id)
      .filter((oid) => porId('orcamentos', oid)?.estado === 'rascunho'),
  )
  return {
    ...c,
    n_componentes: linhasDaComposicao(id).length,
    custo_material: custo.material,
    custo_mo: custo.mo,
    custo_aux: custo.aux,
    custo_unit: custo.total,
    n_orcamentos_rascunho: rascunhos.size,
    capitulo_nome: porId('capitulos', c.capitulo_id)?.nome ?? null,
  }
}
