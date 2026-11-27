import { motion } from 'motion/react'
import { cn } from '@/shared/lib/cn'
import { molaSuave } from './motion'

/**
 * Barra de progresso de tarefa. Anima com mola até ao valor e mostra um brilho
 * a correr enquanto a tarefa está ativa (feedback de que o trabalho continua).
 */
export function BarraProgresso({
  atual,
  total,
  ativo = true,
  tom = 'sage',
  className,
  rotulo = 'Progresso',
}: {
  atual: number
  total: number
  ativo?: boolean
  tom?: 'sage' | 'warn' | 'danger' | 'ok'
  className?: string
  rotulo?: string
}) {
  const indeterminado = total <= 0
  const fracao = indeterminado ? 0.3 : Math.min(1, Math.max(0, atual / total))
  const cor = { sage: 'bg-sage-500', warn: 'bg-[#c99a1a]', danger: 'bg-danger', ok: 'bg-ok' }[tom]
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={indeterminado ? undefined : total}
      aria-valuenow={indeterminado ? undefined : atual}
      className={cn('relative h-1.5 w-full overflow-hidden rounded-full bg-sage-100', className)}
    >
      <motion.div
        className={cn('absolute inset-y-0 left-0 w-full origin-left rounded-full', cor)}
        initial={false}
        animate={indeterminado ? { scaleX: 0.3, x: ['-100%', '330%'] } : { scaleX: fracao, x: '0%' }}
        transition={indeterminado ? { x: { repeat: Infinity, duration: 1.4, ease: 'easeInOut' } } : molaSuave}
      />
      {ativo && !indeterminado && (
        <div className="absolute inset-0 overflow-hidden rounded-full" style={{ clipPath: `inset(0 ${100 - fracao * 100}% 0 0)` }}>
          <div className="absolute inset-0 animate-shimmer bg-gradient-to-r from-transparent via-white/55 to-transparent" />
        </div>
      )}
    </div>
  )
}
