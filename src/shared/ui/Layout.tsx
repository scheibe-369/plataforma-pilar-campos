import type { ReactNode } from 'react'
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/shared/lib/cn'

/** Cabeçalho de página: título, descrição curta e ações à direita. */
export function CabecalhoPagina({
  titulo,
  descricao,
  acoes,
  antes,
  className,
}: {
  titulo: ReactNode
  descricao?: ReactNode
  acoes?: ReactNode
  antes?: ReactNode
  className?: string
}) {
  return (
    <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div className="min-w-0">
        {antes}
        <h1 className="font-display text-[26px] leading-tight font-semibold text-foreground">{titulo}</h1>
        {descricao && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {acoes && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </header>
  )
}

/** Superfície elevada (tabelas, formulários). */
export function Cartao({ children, className, ...resto }: React.ComponentProps<'section'>) {
  return (
    <section className={cn('rounded-xl border bg-card shadow-card', className)} {...resto}>
      {children}
    </section>
  )
}

export function CartaoCabecalho({ titulo, descricao, acoes, className }: { titulo: ReactNode; descricao?: ReactNode; acoes?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4', className)}>
      <div className="min-w-0">
        <h2 className="font-display text-[15px] font-semibold text-foreground">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-[13px] text-muted-foreground">{descricao}</p>}
      </div>
      {acoes && <div className="flex items-center gap-2">{acoes}</div>}
    </div>
  )
}

/** Campo de formulário: rótulo em cima, ajuda opcional, erro em baixo. */
export function Campo({
  rotulo,
  htmlFor,
  ajuda,
  erro,
  obrigatorio,
  children,
  className,
}: {
  rotulo: ReactNode
  htmlFor?: string
  ajuda?: ReactNode
  erro?: string | null
  obrigatorio?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={htmlFor} className="text-[13px] font-medium text-foreground">
        {rotulo}
        {obrigatorio && <span className="text-danger" aria-hidden> *</span>}
      </Label>
      {children}
      {ajuda && !erro && <p className="text-xs text-muted-foreground">{ajuda}</p>}
      {erro && (
        <p role="alert" className="text-xs font-medium text-danger">
          {erro}
        </p>
      )}
    </div>
  )
}

/** Caixa de pesquisa com ícone e botão de limpar. */
export function Pesquisa({
  valor,
  aoMudar,
  placeholder = 'Pesquisar',
  className,
  rotulo,
}: {
  valor: string
  aoMudar: (v: string) => void
  placeholder?: string
  className?: string
  rotulo?: string
}) {
  return (
    <div className={cn('relative w-full max-w-xs', className)}>
      <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        aria-label={rotulo ?? placeholder}
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        className="pr-8 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <button
          type="button"
          aria-label="Limpar pesquisa"
          onClick={() => aoMudar('')}
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </div>
  )
}

/** Faixa de aviso fixa no topo de uma tela (estimativas, provisório, desatualizado). */
export function Aviso({
  tom = 'warn',
  icone,
  titulo,
  children,
  acoes,
  className,
}: {
  tom?: 'warn' | 'est' | 'danger' | 'neutral' | 'sage'
  icone?: ReactNode
  titulo?: ReactNode
  children?: ReactNode
  acoes?: ReactNode
  className?: string
}) {
  const tons = {
    warn: 'border-warn-border bg-warn-bg text-[#5c4500]',
    est: 'border-est-border bg-est-bg text-[#7a370a]',
    danger: 'border-danger-border bg-danger-bg text-[#7f1d17]',
    neutral: 'border-neutral-border bg-neutral-bg text-foreground',
    sage: 'border-sage-200 bg-sage-50 text-sage-700',
  }
  return (
    <div role="status" className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', tons[tom], className)}>
      {icone && <span className="mt-0.5 shrink-0 [&_svg]:size-[18px]">{icone}</span>}
      <div className="min-w-0 flex-1 leading-relaxed">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children}
      </div>
      {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
    </div>
  )
}
