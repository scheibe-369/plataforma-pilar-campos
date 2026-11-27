/** Valida um prazo de entrega: inteiro de 0 a 365 dias, ou vazio (sem prazo). */
export function validarPrazo(v: number | null): number | null {
  if (v === null) return null
  if (!Number.isInteger(v)) throw new Error('Use um número inteiro de dias.')
  if (v < 0 || v > 365) throw new Error('O prazo tem de estar entre 0 e 365 dias.')
  return v
}

export function textoPrazo(v: number | null | undefined): string {
  if (v === null || v === undefined) return ''
  return v === 1 ? '1 dia' : `${v} dias`
}
