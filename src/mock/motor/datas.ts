import { hojeLuanda } from '@/shared/lib/format'

/** Aritmética de datas simples (`aaaa-mm-dd`) em dias úteis (segunda a sexta). */

function paraData(d: string): Date {
  return new Date(`${d}T00:00:00Z`)
}

function paraTexto(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function somarDias(d: string, n: number): string {
  const x = paraData(d)
  x.setUTCDate(x.getUTCDate() + n)
  return paraTexto(x)
}

function eUtil(d: Date): boolean {
  const dia = d.getUTCDay()
  return dia !== 0 && dia !== 6
}

export function proximoDiaUtil(d: string): string {
  const x = paraData(d)
  while (!eUtil(x)) x.setUTCDate(x.getUTCDate() + 1)
  return paraTexto(x)
}

/** Soma `n` dias úteis a partir de `d` (d já deve ser útil). n=0 devolve d. */
export function somarDiasUteis(d: string, n: number): string {
  const x = paraData(proximoDiaUtil(d))
  let resto = n
  while (resto > 0) {
    x.setUTCDate(x.getUTCDate() + 1)
    if (eUtil(x)) resto--
  }
  return paraTexto(x)
}

export function hoje(): string {
  return hojeLuanda()
}

export function diasAtras(n: number): string {
  return somarDias(hojeLuanda(), -n)
}
