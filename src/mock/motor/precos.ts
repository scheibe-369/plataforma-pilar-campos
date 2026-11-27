import type { Artigo, ArtigoPrecoAtual, Preco, Uuid } from '@/shared/api/contract'
import { hojeLuanda } from '@/shared/lib/format'
import { bd, porId } from '../db'

/**
 * Regras do preço atual (vista `artigos_preco_atual`, PRD 7.2):
 * usa o confirmado mais recente; se só houver por confirmar, usa o mais recente deles
 * (`preco_confirmado` falso); `sem_preco` se não houver nenhum.
 */

export function diasPrecoAntigo(): number {
  return bd.definicoes[0]?.dias_preco_antigo ?? 90
}

function diasDesde(data: string): number {
  return Math.round((Date.parse(`${hojeLuanda()}T00:00:00Z`) - Date.parse(`${data}T00:00:00Z`)) / 86400000)
}

let cachePrecos: Map<Uuid, Preco[]> | null = null
let cacheTamanho = -1

function precosPorArtigo(): Map<Uuid, Preco[]> {
  if (cachePrecos && cacheTamanho === bd.precos.length) return cachePrecos
  const m = new Map<Uuid, Preco[]>()
  for (const p of bd.precos) {
    const l = m.get(p.artigo_id)
    if (l) l.push(p)
    else m.set(p.artigo_id, [p])
  }
  for (const l of m.values()) l.sort((a, b) => (a.data_preco < b.data_preco ? 1 : a.data_preco > b.data_preco ? -1 : b.criado_em.localeCompare(a.criado_em)))
  cachePrecos = m
  cacheTamanho = bd.precos.length
  return m
}

/** Invalida o cache (chamar depois de confirmar um preço). */
export function invalidarCachePrecos() {
  cachePrecos = null
}

export function historicoPrecos(artigoId: Uuid): Preco[] {
  return precosPorArtigo().get(artigoId) ?? []
}

export interface PrecoAtual {
  preco: Preco | null
  valor: number | null
  confirmado: boolean
  antigo: boolean
  semPreco: boolean
}

export function precoAtual(artigoId: Uuid): PrecoAtual {
  const lista = historicoPrecos(artigoId)
  if (!lista.length) return { preco: null, valor: null, confirmado: false, antigo: false, semPreco: true }
  const confirmado = lista.find((p) => p.confirmado)
  const escolhido = confirmado ?? lista[0]
  return {
    preco: escolhido,
    valor: escolhido.valor,
    confirmado: !!confirmado,
    antigo: diasDesde(escolhido.data_preco) > diasPrecoAntigo(),
    semPreco: false,
  }
}

export function artigoComPreco(a: Artigo): ArtigoPrecoAtual {
  const pa = precoAtual(a.id)
  const forn = porId('fornecedores', pa.preco?.fornecedor_id)
  return {
    ...a,
    valor: pa.valor,
    fonte: pa.preco?.fonte ?? null,
    fornecedor_id: pa.preco?.fornecedor_id ?? null,
    fornecedor_nome: forn?.nome ?? null,
    data_preco: pa.preco?.data_preco ?? null,
    preco_confirmado: pa.confirmado,
    preco_antigo: pa.antigo,
    sem_preco: pa.semPreco,
    capitulo_nome: porId('capitulos', a.capitulo_id)?.nome ?? null,
  }
}
