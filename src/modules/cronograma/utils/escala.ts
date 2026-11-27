/**
 * Aritmética de calendário só para desenhar a vista em barras (posição e largura).
 * Datas e durações de negócio vêm calculadas do backend; aqui só se converte em píxeis.
 */

const DIA = 86_400_000

export function paraMs(d: string): number {
  return Date.parse(`${d}T00:00:00Z`)
}

export function paraTexto(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function diasEntre(a: string, b: string): number {
  return Math.round((paraMs(b) - paraMs(a)) / DIA)
}

export function somarDias(d: string, n: number): string {
  return paraTexto(paraMs(d) + n * DIA)
}

/** Segunda-feira da semana de `d`. */
export function segundaDaSemana(d: string): string {
  const dia = new Date(paraMs(d)).getUTCDay() // 0 = domingo
  const recuo = dia === 0 ? 6 : dia - 1
  return somarDias(d, -recuo)
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function rotuloSemana(d: string): string {
  const [, m, dia] = d.split('-')
  return `${dia}/${m}`
}

export function rotuloMes(d: string): string {
  const [a, m] = d.split('-')
  return `${MESES[Number(m) - 1]} ${a}`
}

/** A semana que começa em `segunda` contém o dia 1 de um mês? Devolve esse dia, se sim. */
export function inicioDeMesNaSemana(segunda: string): string | null {
  for (let i = 0; i < 7; i++) {
    const d = somarDias(segunda, i)
    if (d.endsWith('-01')) return d
  }
  return null
}
