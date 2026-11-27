import type { Capitulo, MapaLinha } from '@/shared/api'
import { parseNumero } from '@/shared/lib/format'
import type { Celula } from '@/shared/lib/pilar-utils'

/* ───────── Filtros (PRD T6: todas, por confirmar, estimativas, sem quantidade) ───────── */

export type FiltroMapa = 'todas' | 'por_confirmar' | 'estimativas' | 'sem_quantidade'

export const FILTROS: FiltroMapa[] = ['todas', 'por_confirmar', 'estimativas', 'sem_quantidade']

export function eFiltro(v: string | null): v is FiltroMapa {
  return !!v && (FILTROS as string[]).includes(v)
}

export function passaFiltro(l: MapaLinha, f: FiltroMapa): boolean {
  switch (f) {
    case 'por_confirmar':
      return l.estado !== 'confirmada'
    case 'estimativas':
      return l.e_estimativa || l.estado === 'estimativa'
    case 'sem_quantidade':
      return l.quantidade === null
    default:
      return true
  }
}

export function contagens(linhas: MapaLinha[]): Record<FiltroMapa, number> {
  return {
    todas: linhas.length,
    por_confirmar: linhas.filter((l) => passaFiltro(l, 'por_confirmar')).length,
    estimativas: linhas.filter((l) => passaFiltro(l, 'estimativas')).length,
    sem_quantidade: linhas.filter((l) => passaFiltro(l, 'sem_quantidade')).length,
  }
}

function normalizar(t: string) {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function correspondeTexto(l: MapaLinha, termo: string): boolean {
  const t = normalizar(termo.trim())
  if (!t) return true
  return normalizar(`${l.codigo ?? ''} ${l.descricao}`).includes(t)
}

/* ───────── Agrupamento por capítulo ───────── */

export interface GrupoMapa {
  capitulo: Capitulo
  linhas: MapaLinha[]
  total: number
  porConfirmar: number
}

/** Agrupa por capítulo, pela ordem global dos capítulos; inclui capítulos vazios só no ecrã. */
export function agrupar(linhas: MapaLinha[], todas: MapaLinha[], caps: Capitulo[], capsVazios: string[]): GrupoMapa[] {
  const porCap = new Map<string, MapaLinha[]>()
  for (const l of linhas) {
    const g = porCap.get(l.capitulo_id) ?? []
    g.push(l)
    porCap.set(l.capitulo_id, g)
  }
  const usados = new Set([...todas.map((l) => l.capitulo_id), ...capsVazios])
  return caps
    .filter((c) => usados.has(c.id))
    .map((c) => {
      const doCap = todas.filter((l) => l.capitulo_id === c.id)
      return {
        capitulo: c,
        linhas: (porCap.get(c.id) ?? []).sort((a, b) => a.ordem - b.ordem),
        total: doCap.length,
        porConfirmar: doCap.filter((l) => l.estado !== 'confirmada').length,
      }
    })
}

/* ───────── Importação de Excel ───────── */

export type CampoImportacao = 'capitulo' | 'codigo' | 'descricao' | 'unidade' | 'quantidade'

export const CAMPOS_IMPORTACAO: { campo: CampoImportacao; rotulo: string; obrigatorio?: boolean }[] = [
  { campo: 'capitulo', rotulo: 'Capítulo' },
  { campo: 'codigo', rotulo: 'Código' },
  { campo: 'descricao', rotulo: 'Descrição', obrigatorio: true },
  { campo: 'unidade', rotulo: 'Unidade' },
  { campo: 'quantidade', rotulo: 'Quantidade' },
]

const PISTAS: Record<CampoImportacao, RegExp> = {
  capitulo: /cap[ií]t|^cap\b|grupo|sec[cç][aã]o/,
  codigo: /c[oó]d|ref|artigo|^n\.?º?$|^item$/,
  descricao: /descri|designa|trabalho|^artigo$|denomina/,
  unidade: /^un\.?$|unid|^ud\.?$/,
  quantidade: /qtd|quant|med[ií]|^qt\.?$/,
}

/** Primeira linha com pelo menos dois textos é o cabeçalho. */
export function detetarCabecalho(linhas: Celula[][]): number {
  const i = linhas.findIndex((l) => l.filter((c) => typeof c === 'string' && c.trim().length > 1).length >= 2)
  return i < 0 ? 0 : i
}

export function palpiteColunas(cabecalho: Celula[]): Record<CampoImportacao, number | null> {
  const textos = cabecalho.map((c) => normalizar(String(c ?? '')).trim())
  const usado = new Set<number>()
  const r = {} as Record<CampoImportacao, number | null>
  // A descrição primeiro: "Artigo" pode ser código ou descrição; a descrição tem prioridade.
  for (const campo of ['descricao', 'quantidade', 'unidade', 'capitulo', 'codigo'] as CampoImportacao[]) {
    const i = textos.findIndex((t, k) => !usado.has(k) && PISTAS[campo].test(t))
    r[campo] = i >= 0 ? i : null
    if (i >= 0) usado.add(i)
  }
  return r
}

/** Mesma correspondência que o backend usa: código, nome exato ou nome contido. */
export function capituloDeTexto(texto: string, caps: Capitulo[]): Capitulo | undefined {
  const alvo = normalizar(texto.trim())
  if (!alvo) return undefined
  return (
    caps.find((c) => normalizar(c.codigo) === alvo) ??
    caps.find((c) => normalizar(c.nome) === alvo) ??
    caps.find((c) => normalizar(c.nome).includes(alvo) || alvo.includes(normalizar(c.nome)))
  )
}

export function celulaParaNumero(c: Celula): number | null {
  if (c === null || c === undefined || c === '') return null
  if (typeof c === 'number') return Number.isFinite(c) ? c : null
  return parseNumero(String(c))
}

export function celulaParaTexto(c: Celula): string {
  return c === null || c === undefined ? '' : String(c).trim()
}
