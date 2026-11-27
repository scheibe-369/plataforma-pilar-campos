import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react'
import { useBlocker } from 'react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/shared/lib/cn'
import { Confirmacao } from '@/shared/ui/Confirmacao'

/** Campo numérico pt-AO (vírgula decimal) com sufixo de unidade. */
export function CampoNumero({
  id,
  valor,
  aoMudar,
  sufixo,
  invalido,
  className,
}: {
  id: string
  valor: string
  aoMudar: (v: string) => void
  sufixo?: string
  invalido?: boolean
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Input
        id={id}
        inputMode="decimal"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        aria-invalid={invalido || undefined}
        className={cn('tabular', sufixo && 'pr-14')}
      />
      {sufixo && <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{sufixo}</span>}
    </div>
  )
}

/** Rodapé de formulário com indicação de alterações por guardar, repor e guardar. */
export function RodapeFormulario({
  sujo,
  aGuardar,
  aoRepor,
  rotuloGuardar = 'Guardar',
  extra,
}: {
  sujo: boolean
  aGuardar: boolean
  aoRepor: () => void
  rotuloGuardar?: string
  extra?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5">
      <div className="min-h-5 text-[13px]">
        <AnimatePresence mode="wait" initial={false}>
          {sujo ? (
            <motion.span key="s" initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2 font-medium text-warn">
              <span className="size-1.5 rounded-full bg-[#c99a1a]" aria-hidden />
              Alterações por guardar
            </motion.span>
          ) : (
            <motion.span key="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-muted-foreground">
              {extra ?? 'Sem alterações por guardar'}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-2">
        <AnimatePresence>
          {sujo && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}>
              <Button type="button" variant="ghost" size="sm" onClick={aoRepor} disabled={aGuardar}>
                <ArrowCounterClockwiseIcon />
                Repor
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <Button type="submit" size="sm" loading={aGuardar} disabled={!sujo}>
          {rotuloGuardar}
        </Button>
      </div>
    </div>
  )
}

/** Número com rótulo, para contagens (Odoo, BC3). */
export function Contagem({ rotulo, valor, className }: { rotulo: string; valor: ReactNode; className?: string }) {
  return (
    <div className={cn('px-4 py-3', className)}>
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className="mt-0.5 font-display text-lg font-semibold tracking-tight tabular">{valor}</p>
    </div>
  )
}

/** Data e hora de Luanda no formato do caminho do BC3: `aaaa-mm-dd-hhmm`. */
export function carimboCaminho(d = new Date()): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Luanda',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  )
  return `${p.year}-${p.month}-${p.day}-${p.hour === '24' ? '00' : p.hour}${p.minute}`
}

/**
 * Pergunta antes de sair de um formulário com alterações por guardar (outra secção, outro ecrã).
 * Perder o que se escreveu não se desfaz, por isso confirma (PRD 2.12).
 */
export function AvisoSairSemGuardar({ sujo }: { sujo: boolean }) {
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => sujo && currentLocation.pathname !== nextLocation.pathname)
  return (
    <Confirmacao
      aberto={bloqueio.state === 'blocked'}
      aoMudar={(v) => {
        if (!v && bloqueio.state === 'blocked') bloqueio.reset()
      }}
      titulo="Sair sem guardar?"
      descricao="Tem alterações por guardar nesta secção. Se sair agora, perdem-se."
      rotuloConfirmar="Sair sem guardar"
      perigo
      aoConfirmar={() => bloqueio.proceed?.()}
    />
  )
}
