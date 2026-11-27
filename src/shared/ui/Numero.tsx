import { useEffect, useRef } from 'react'
import { animate, useReducedMotion } from 'motion/react'
import { cn } from '@/shared/lib/cn'
import { formatKz } from '@/shared/lib/format'

/** Valor em Kwanza, alinhado em algarismos tabulares. */
export function Kz({ valor, className, vazio = '' }: { valor: number | null | undefined; className?: string; vazio?: string }) {
  return <span className={cn('tabular whitespace-nowrap', className)}>{valor === null || valor === undefined ? vazio : formatKz(valor)}</span>
}

/**
 * Número que conta até ao valor novo quando muda (feedback de recálculo).
 * Atualiza o texto direto no DOM, sem re-render a cada frame.
 */
export function NumeroAnimado({
  valor,
  formatar = formatKz,
  className,
}: {
  valor: number
  formatar?: (n: number) => string
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const anterior = useRef(valor)
  const reduzir = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const de = anterior.current
    anterior.current = valor
    if (reduzir || de === valor) {
      el.textContent = formatar(valor)
      return
    }
    const controlo = animate(de, valor, {
      duration: 0.7,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        el.textContent = formatar(v)
      },
    })
    return () => controlo.stop()
  }, [valor, formatar, reduzir])

  return (
    <span ref={ref} className={cn('tabular whitespace-nowrap', className)}>
      {formatar(valor)}
    </span>
  )
}
