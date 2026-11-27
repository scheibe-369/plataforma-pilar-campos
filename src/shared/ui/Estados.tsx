import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowClockwiseIcon, WarningOctagonIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { EASE_OUT } from './motion'

/** Estado vazio: diz o que falta e oferece o passo seguinte (PRD 2.8). */
export function Vazio({
  icone,
  titulo,
  descricao,
  acoes,
  className,
  compacto = false,
}: {
  icone?: ReactNode
  titulo: string
  descricao?: ReactNode
  acoes?: ReactNode
  className?: string
  compacto?: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
      className={cn('flex flex-col items-center justify-center text-center', compacto ? 'gap-2 px-6 py-10' : 'gap-3 px-6 py-16', className)}
    >
      {icone && (
        <div className="mb-1 grid size-12 place-items-center rounded-xl border border-sage-200 bg-sage-50 text-sage-700 [&_svg]:size-6">
          {icone}
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-foreground">{titulo}</h3>
      {descricao && <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{descricao}</p>}
      {acoes && <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{acoes}</div>}
    </motion.div>
  )
}

/** Estado de erro: mensagem e "Tentar de novo" (PRD 2.8). */
export function Erro({ erro, aoTentar, className }: { erro: unknown; aoTentar?: () => void; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-14 text-center', className)} role="alert">
      <div className="grid size-11 place-items-center rounded-xl border border-danger-border bg-danger-bg text-danger">
        <WarningOctagonIcon className="size-5" />
      </div>
      <p className="max-w-md text-sm text-foreground">{mensagemDeErro(erro, 'Não foi possível carregar os dados.')}</p>
      {aoTentar && (
        <Button variant="outline" size="sm" onClick={aoTentar}>
          <ArrowClockwiseIcon />
          Tentar de novo
        </Button>
      )}
    </div>
  )
}

/** Esqueleto de tabela com a forma final (colunas e linhas). */
export function TabelaEsqueleto({ linhas = 8, colunas = 6, className }: { linhas?: number; colunas?: number; className?: string }) {
  return (
    <div className={cn('divide-y divide-border/70', className)} aria-busy="true" aria-label="A carregar">
      <div className="flex gap-4 bg-muted/40 px-4 py-3">
        {Array.from({ length: colunas }).map((_, i) => (
          <Skeleton key={i} className="h-3" style={{ width: `${i === 1 ? 26 : 100 / colunas - 3}%` }} />
        ))}
      </div>
      {Array.from({ length: linhas }).map((_, l) => (
        <div key={l} className="flex items-center gap-4 px-4 py-3.5">
          {Array.from({ length: colunas }).map((_, i) => (
            <Skeleton key={i} className="h-3.5" style={{ width: `${i === 1 ? 26 + ((l * 7) % 12) : 100 / colunas - 4}%`, opacity: 1 - l * 0.07 }} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Bloco genérico com carregar / erro / vazio / conteúdo. */
export function EstadoDados<T>({
  consulta,
  vazio,
  esqueleto,
  eVazio,
  children,
}: {
  consulta: { data: T | undefined; isPending: boolean; isError: boolean; error: unknown; refetch: () => unknown }
  vazio?: ReactNode
  esqueleto?: ReactNode
  eVazio?: (d: T) => boolean
  children: (d: T) => ReactNode
}) {
  if (consulta.isPending) return <>{esqueleto ?? <TabelaEsqueleto />}</>
  if (consulta.isError) return <Erro erro={consulta.error} aoTentar={() => void consulta.refetch()} />
  const d = consulta.data as T
  if (vazio && eVazio?.(d)) return <>{vazio}</>
  return <>{children(d)}</>
}
