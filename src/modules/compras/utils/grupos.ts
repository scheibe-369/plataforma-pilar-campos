import type { Artigo, ComprasLinha, Fornecedor, Uuid } from '@/shared/api'
import { diasAte } from '@/shared/lib/format'

export interface LinhaVista {
  linha: ComprasLinha
  artigo: Artigo | undefined
  fornecedor: Fornecedor | undefined
}

export interface GrupoFornecedor {
  chave: string
  fornecedor: Fornecedor | null
  linhas: LinhaVista[]
  subtotal: number
}

export const SEM_FORNECEDOR = '__por_definir__'

/** Agrupa por fornecedor (por nome), com "Por definir" no fim. Subtotal = soma dos totais do ecrã. */
export function agruparPorFornecedor(linhas: LinhaVista[]): GrupoFornecedor[] {
  const mapa = new Map<string, GrupoFornecedor>()
  for (const l of linhas) {
    const chave = l.linha.fornecedor_id ?? SEM_FORNECEDOR
    const g = mapa.get(chave) ?? { chave, fornecedor: l.fornecedor ?? null, linhas: [], subtotal: 0 }
    g.linhas.push(l)
    g.subtotal += l.linha.total
    mapa.set(chave, g)
  }
  const grupos = [...mapa.values()]
  for (const g of grupos) g.linhas.sort(porDataLimite)
  return grupos.sort((a, b) => {
    if (a.chave === SEM_FORNECEDOR) return 1
    if (b.chave === SEM_FORNECEDOR) return -1
    return (a.fornecedor?.nome ?? '').localeCompare(b.fornecedor?.nome ?? '', 'pt')
  })
}

export function porDataLimite(a: LinhaVista, b: LinhaVista): number {
  const da = a.linha.data_limite
  const db = b.linha.data_limite
  if (da === db) return (a.artigo?.descricao ?? '').localeCompare(b.artigo?.descricao ?? '', 'pt')
  if (!da) return 1
  if (!db) return -1
  return da < db ? -1 : 1
}

export type Urgencia = 'passou' | 'proxima' | 'mais_tarde' | 'sem_data'

/** Vermelho se já passou ou faltam menos de 7 dias (PRD T10). */
export function urgencia(dataLimite: string | null): Urgencia {
  const d = diasAte(dataLimite)
  if (d === null) return 'sem_data'
  if (d < 0) return 'passou'
  if (d < 7) return 'proxima'
  return 'mais_tarde'
}

export const URGENCIAS: { chave: Urgencia; titulo: string }[] = [
  { chave: 'passou', titulo: 'Data limite já passou' },
  { chave: 'proxima', titulo: 'Nos próximos 7 dias' },
  { chave: 'mais_tarde', titulo: 'Mais tarde' },
  { chave: 'sem_data', titulo: 'Sem data limite' },
]

export function idsDosArtigos(linhas: ComprasLinha[]): Uuid[] {
  return [...new Set(linhas.map((l) => l.artigo_id))]
}
