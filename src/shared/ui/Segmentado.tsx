import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/shared/lib/cn'
import { useIndicador } from './useIndicador'

export interface OpcaoSegmentada<V extends string> {
  valor: V
  rotulo: ReactNode
  contagem?: number
  tom?: 'normal' | 'aviso' | 'perigo'
}

/** Filtro segmentado com indicador deslizante (mostra a mudança de seleção). */
export function Segmentado<V extends string>({
  opcoes,
  valor,
  aoMudar,
  className,
  rotulo,
}: {
  opcoes: OpcaoSegmentada<V>[]
  valor: V
  aoMudar: (v: V) => void
  className?: string
  rotulo: string
}) {
  const { registar, estilo } = useIndicador(opcoes.findIndex((o) => o.valor === valor))
  return (
    <div role="radiogroup" aria-label={rotulo} className={cn('relative inline-flex items-center gap-0.5 rounded-lg border bg-muted/60 p-0.5', className)}>
      <motion.span aria-hidden style={estilo} className="absolute top-0.5 bottom-0.5 left-0 rounded-md border border-border/80 bg-card shadow-soft" />
      {opcoes.map((o, i) => {
        const ativo = o.valor === valor
        return (
          <button
            key={o.valor}
            ref={registar(i)}
            role="radio"
            aria-checked={ativo}
            type="button"
            onClick={() => aoMudar(o.valor)}
            className={cn(
              'relative inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40',
              ativo ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span className="relative">{o.rotulo}</span>
            {o.contagem !== undefined && (
              <span
                className={cn(
                  'relative min-w-5 rounded-full px-1.5 text-center text-[11px] leading-[18px] tabular',
                  o.tom === 'perigo' && o.contagem > 0
                    ? 'bg-danger-bg text-danger'
                    : o.tom === 'aviso' && o.contagem > 0
                      ? 'bg-warn-bg text-warn'
                      : 'bg-muted text-muted-foreground',
                )}
              >
                {o.contagem}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
