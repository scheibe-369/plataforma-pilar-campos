import { AnimatePresence, motion } from 'motion/react'
import { CheckCircleIcon, CircleNotchIcon, WarningCircleIcon, WarningIcon } from '@phosphor-icons/react'
import type { Tarefa } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { BarraProgresso } from '@/shared/ui/BarraProgresso'
import { EASE_OUT } from '@/shared/ui/motion'
import { TIPO_TAREFA } from '@/modules/referencias'
import { eTerminal } from '../api'

export function IconeTarefa({ estado, className }: { estado: Tarefa['estado']; className?: string }) {
  if (estado === 'concluida') return <CheckCircleIcon weight="fill" className={cn('size-5 text-ok', className)} />
  if (estado === 'concluida_com_erros') return <WarningIcon weight="fill" className={cn('size-5 text-warn', className)} />
  if (estado === 'erro') return <WarningCircleIcon weight="fill" className={cn('size-5 text-danger', className)} />
  return <CircleNotchIcon className={cn('size-5 animate-spin text-sage-700', className)} />
}

/**
 * Progresso de uma tarefa: mensagem ("A ler a folha 7 de 30") e barra
 * (`progresso_atual` de `progresso_total`), como pede o PRD 2.7.
 */
export function ProgressoTarefa({ tarefa, compacto = false, className, titulo }: { tarefa: Tarefa; compacto?: boolean; className?: string; titulo?: string }) {
  const terminal = eTerminal(tarefa.estado)
  const tom = tarefa.estado === 'erro' ? 'danger' : tarefa.estado === 'concluida_com_erros' ? 'warn' : tarefa.estado === 'concluida' ? 'ok' : 'sage'
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className={cn(
        'flex items-start gap-3 rounded-xl border bg-card',
        compacto ? 'px-3 py-2' : 'px-4 py-3 shadow-soft',
        tarefa.estado === 'erro' && 'border-danger-border bg-danger-bg/40',
        tarefa.estado === 'concluida_com_erros' && 'border-warn-border bg-warn-bg/40',
        className,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={tarefa.estado} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-0.5 shrink-0">
          <IconeTarefa estado={tarefa.estado} className={compacto ? 'size-4' : undefined} />
        </motion.span>
      </AnimatePresence>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={cn('truncate font-medium text-foreground', compacto ? 'text-[13px]' : 'text-sm')}>{titulo ?? TIPO_TAREFA[tarefa.tipo]}</p>
          {tarefa.progresso_total > 0 && !terminal && (
            <span className="shrink-0 text-xs text-muted-foreground tabular">
              {tarefa.progresso_atual} de {tarefa.progresso_total}
            </span>
          )}
        </div>
        <p className={cn('truncate text-muted-foreground', compacto ? 'text-xs' : 'text-[13px]', tarefa.estado === 'erro' && 'text-danger')}>
          {tarefa.erro ?? tarefa.mensagem}
        </p>
        {!terminal && <BarraProgresso atual={tarefa.progresso_atual} total={tarefa.progresso_total} tom={tom} className="mt-2" rotulo={TIPO_TAREFA[tarefa.tipo]} />}
      </div>
    </motion.div>
  )
}
