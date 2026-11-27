import type { Consulta, Filtro, Resultado } from '@/shared/api/backend'

/** Aplica uma `Consulta` (filtros, pesquisa, ordem, intervalo) a uma lista, como faria o PostgREST. */

function normalizar(v: unknown): string {
  return String(v ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

function passa(linha: Record<string, unknown>, [coluna, op, valor]: Filtro): boolean {
  const v = linha[coluna]
  switch (op) {
    case 'eq':
      return v === valor
    case 'neq':
      return v !== valor
    case 'in':
      return Array.isArray(valor) && valor.includes(v)
    case 'is':
      return valor === null ? v === null || v === undefined : v === valor
    case 'gt':
      return (v as number) > (valor as number)
    case 'gte':
      return (v as number) >= (valor as number)
    case 'lt':
      return (v as number) < (valor as number)
    case 'lte':
      return (v as number) <= (valor as number)
    case 'ilike':
      return normalizar(v).includes(normalizar(String(valor).replace(/%/g, '')))
    default:
      return true
  }
}

function comparar(a: unknown, b: unknown): number {
  if (a === b) return 0
  if (a === null || a === undefined) return 1
  if (b === null || b === undefined) return -1
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), 'pt', { numeric: true })
}

export function aplicarConsulta<T>(linhas: T[], c: Consulta = {}): Resultado<T> {
  let r = linhas as unknown as Record<string, unknown>[]
  for (const f of c.filtros ?? []) r = r.filter((l) => passa(l, f))
  if (c.pesquisa && c.pesquisa.termo.trim()) {
    const termo = normalizar(c.pesquisa.termo.trim())
    r = r.filter((l) => c.pesquisa!.colunas.some((col) => normalizar(l[col]).includes(termo)))
  }
  if (c.ordem?.length) {
    r = [...r].sort((a, b) => {
      for (const o of c.ordem!) {
        const d = comparar(a[o.coluna], b[o.coluna])
        if (d !== 0) return o.asc === false ? -d : d
      }
      return 0
    })
  }
  const total = r.length
  if (c.intervalo) r = r.slice(c.intervalo[0], c.intervalo[1] + 1)
  return { linhas: r as unknown as T[], total }
}
