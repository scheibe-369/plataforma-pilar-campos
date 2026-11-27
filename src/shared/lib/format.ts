/**
 * Formatação pt-AO (PRD 2.3 e 2.4).
 * Moeda: `1 234 567,89 Kz` (espaço nos milhares, vírgula decimal).
 * Datas: `dd/mm/aaaa`, fuso de Luanda (UTC+1).
 * Usa espaço não separável para o valor nunca partir em duas linhas.
 */

const NBSP = String.fromCharCode(0xa0)
const TZ = 'Africa/Luanda'

function agrupar(inteiro: string): string {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)
}

/** Número com separador de milhares em espaço e vírgula decimal. */
export function formatNumero(valor: number | null | undefined, casas = 2, minCasas = casas): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return ''
  const negativo = valor < 0
  const fixo = Math.abs(valor).toFixed(casas)
  let [inteiro, decimal = ''] = fixo.split('.')
  if (decimal.length > minCasas) {
    decimal = decimal.replace(/0+$/, '')
    if (decimal.length < minCasas) decimal = decimal.padEnd(minCasas, '0')
  }
  inteiro = agrupar(inteiro)
  return `${negativo ? '-' : ''}${inteiro}${decimal ? `,${decimal}` : ''}`
}

/** Kwanza: `1 234 567,89 Kz`. */
export function formatKz(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return ''
  return `${formatNumero(valor, 2)}${NBSP}Kz`
}

/** Kwanza compacto para cartões: `12,4 M Kz`. */
export function formatKzCompacto(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return ''
  const abs = Math.abs(valor)
  if (abs >= 1e9) return `${formatNumero(valor / 1e9, 2, 0)}${NBSP}mM${NBSP}Kz`
  if (abs >= 1e6) return `${formatNumero(valor / 1e6, 1, 0)}${NBSP}M${NBSP}Kz`
  return formatKz(valor)
}

/** Quantidades: até 3 casas, sem zeros à direita. */
export function formatQtd(valor: number | null | undefined): string {
  return formatNumero(valor, 3, 0)
}

/** Percentagem: `25%`, `12,5%`. */
export function formatPct(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return ''
  return `${formatNumero(valor, 2, 0)}%`
}

/** Converte texto pt-AO ("1 234,5") em número. Devolve null se vazio ou inválido. */
export function parseNumero(texto: string): number | null {
  const limpo = texto.replace(/\s/g, '').replace(/Kz$/i, '').replace(/\./g, '').replace(',', '.')
  if (limpo === '' || limpo === '-') return null
  const n = Number(limpo)
  return Number.isFinite(n) ? n : null
}

const dataFmt = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' })
const dataHoraFmt = new Intl.DateTimeFormat('pt-PT', {
  timeZone: TZ,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function eDataSimples(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v)
}

/** `dd/mm/aaaa`. Aceita data simples (`2026-11-26`) ou carimbo ISO. */
export function formatData(valor: string | null | undefined): string {
  if (!valor) return ''
  if (eDataSimples(valor)) {
    const [a, m, d] = valor.split('-')
    return `${d}/${m}/${a}`
  }
  return dataFmt.format(new Date(valor))
}

/** `dd/mm/aaaa, hh:mm` no fuso de Luanda. */
export function formatDataHora(valor: string | null | undefined): string {
  if (!valor) return ''
  return dataHoraFmt.format(new Date(valor)).replace(',', ' às')
}

/** Hoje em Luanda como `aaaa-mm-dd`. */
export function hojeLuanda(): string {
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(),
  )
  return partes
}

/** Diferença em dias entre uma data simples e hoje (negativo = já passou). */
export function diasAte(dataSimples: string | null | undefined): number | null {
  if (!dataSimples) return null
  const alvo = Date.parse(`${dataSimples}T00:00:00Z`)
  const hoje = Date.parse(`${hojeLuanda()}T00:00:00Z`)
  return Math.round((alvo - hoje) / 86400000)
}

/** Tamanho de ficheiro: `2,4 MB`. */
export function formatTamanho(bytes: number | null | undefined): string {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${formatNumero(bytes / 1024, 0)} KB`
  return `${formatNumero(bytes / (1024 * 1024), 1, 0)} MB`
}

/** "1 projeto" / "3 projetos". */
export function plural(n: number, singular: string, pluralForma: string): string {
  return `${formatNumero(n, 0)} ${n === 1 ? singular : pluralForma}`
}
