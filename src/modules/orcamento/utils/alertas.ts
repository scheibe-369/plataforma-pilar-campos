import type { AlertaLinha, OrcamentoLinha } from '@/shared/api'

/** Filtro da tabela: um alerta ou as linhas de estimativa. */
export type FiltroAlerta = AlertaLinha | 'estimativa'

export const BLOQUEANTES: AlertaLinha[] = ['sem_composicao', 'composicao_por_confirmar', 'sem_preco', 'preco_por_confirmar']
export const SO_AVISAM: FiltroAlerta[] = ['preco_antigo', 'estimativa']

export const TEXTO_FILTRO: Record<FiltroAlerta, [singular: string, plural: string]> = {
  sem_composicao: ['linha sem composição', 'linhas sem composição'],
  composicao_por_confirmar: ['composição por confirmar', 'composições por confirmar'],
  sem_preco: ['linha com artigo sem preço', 'linhas com artigos sem preço'],
  preco_por_confirmar: ['linha com preço por confirmar', 'linhas com preço por confirmar'],
  preco_antigo: ['linha com preço antigo', 'linhas com preço antigo'],
  estimativa: ['linha de estimativa', 'linhas de estimativa'],
}

export function linhaPassaFiltro(l: OrcamentoLinha, f: FiltroAlerta | null): boolean {
  if (!f) return true
  if (f === 'estimativa') return l.e_estimativa
  return l.alertas.includes(f)
}

/** Contagem de linhas por alerta (contagem do que veio do backend, sem cálculo de valores). */
export function contarAlertas(linhas: OrcamentoLinha[]): Record<FiltroAlerta, number> {
  const c: Record<FiltroAlerta, number> = {
    sem_composicao: 0,
    composicao_por_confirmar: 0,
    sem_preco: 0,
    preco_por_confirmar: 0,
    preco_antigo: 0,
    estimativa: 0,
  }
  for (const l of linhas) {
    for (const a of l.alertas) c[a]++
    if (l.e_estimativa) c.estimativa++
  }
  return c
}

export function textoContagem(f: FiltroAlerta, n: number) {
  return `${n} ${TEXTO_FILTRO[f][n === 1 ? 0 : 1]}`
}

/** "O que falta" para poder emitir. */
export function faltasParaEmitir(contagem: Record<FiltroAlerta, number>, desatualizado: boolean): string[] {
  const faltas: string[] = []
  if (desatualizado) faltas.push('recalcular o orçamento')
  for (const a of BLOQUEANTES) if (contagem[a]) faltas.push(textoContagem(a, contagem[a]))
  return faltas
}

export function eFiltroValido(v: string | null): v is FiltroAlerta {
  return !!v && v in TEXTO_FILTRO
}
