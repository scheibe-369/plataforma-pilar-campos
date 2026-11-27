import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/cn'

/** Tons das etiquetas. Os de estado (ok, warn, est, danger, neutral) seguem a tabela do PRD 2.9. */
export type Tom = 'ok' | 'warn' | 'est' | 'danger' | 'neutral' | 'sage' | 'bronze' | 'outline'

const TONS: Record<Tom, string> = {
  ok: 'bg-ok-bg text-ok border-ok-border',
  warn: 'bg-warn-bg text-warn border-warn-border',
  est: 'bg-est-bg text-est border-est-border',
  danger: 'bg-danger-bg text-danger border-danger-border',
  neutral: 'bg-neutral-bg text-neutral border-neutral-border',
  sage: 'bg-sage-100 text-sage-700 border-sage-200',
  bronze: 'bg-bronze-50 text-bronze-700 border-bronze-100',
  outline: 'bg-card text-muted-foreground border-border',
}

interface TagProps {
  tom?: Tom
  icone?: ReactNode
  children: ReactNode
  className?: string
  title?: string
  tamanho?: 'sm' | 'md'
}

export function Tag({ tom = 'neutral', icone, children, className, title, tamanho = 'sm' }: TagProps) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex max-w-full items-center gap-1 rounded-full border font-medium whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0',
        tamanho === 'sm' ? 'h-[22px] px-2 text-[11.5px]' : 'h-7 px-2.5 text-xs',
        TONS[tom],
        className,
      )}
    >
      {icone}
      <span className="truncate">{children}</span>
    </span>
  )
}
