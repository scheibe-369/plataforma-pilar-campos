import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'
import { formatKz } from '@/shared/lib/format'
import { NumeroAnimado } from './Numero'

/** Cartão de total (KPI). O valor conta até ao novo quando muda. */
export function CartaoTotal({
  rotulo,
  valor,
  detalhe,
  destaque = false,
  formatar = formatKz,
  className,
  icone,
}: {
  rotulo: string
  valor: number | null | undefined
  detalhe?: ReactNode
  destaque?: boolean
  formatar?: (n: number) => string
  className?: string
  icone?: ReactNode
}) {
  return (
    <div
      className={cn(
        'relative flex min-w-0 flex-col gap-1 overflow-hidden rounded-xl border px-4 py-3.5',
        destaque ? 'border-graphite bg-graphite text-white shadow-card' : 'bg-card shadow-soft',
        className,
      )}
    >
      {destaque && (
        <div aria-hidden className="pointer-events-none absolute -top-10 -right-8 size-32 rounded-full bg-bronze-500/25 blur-2xl" />
      )}
      <span className={cn('flex items-center gap-1.5 text-xs font-medium', destaque ? 'text-white/70' : 'text-muted-foreground')}>
        {icone}
        {rotulo}
      </span>
      <span className={cn('font-display font-semibold tracking-tight', destaque ? 'text-[22px] text-white' : 'text-lg text-foreground')}>
        {valor === null || valor === undefined ? <span className="text-muted-foreground">Sem valor</span> : <NumeroAnimado valor={valor} formatar={formatar} />}
      </span>
      {detalhe && <span className={cn('text-xs', destaque ? 'text-white/65' : 'text-muted-foreground')}>{detalhe}</span>}
    </div>
  )
}
