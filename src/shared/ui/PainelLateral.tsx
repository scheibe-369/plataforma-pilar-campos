import type { ReactNode } from 'react'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/shared/lib/cn'

/** Painel lateral (detalhe de uma linha, origem de uma medida, etc.). */
export function PainelLateral({
  aberto,
  aoMudar,
  titulo,
  descricao,
  rodape,
  largura = 'md',
  children,
  topo,
}: {
  aberto: boolean
  aoMudar: (v: boolean) => void
  titulo: ReactNode
  descricao?: ReactNode
  rodape?: ReactNode
  largura?: 'md' | 'lg' | 'xl'
  topo?: ReactNode
  children: ReactNode
}) {
  return (
    <Sheet open={aberto} onOpenChange={aoMudar}>
      <SheetContent
        className={cn(largura === 'md' && 'w-[min(520px,94vw)]', largura === 'lg' && 'w-[min(680px,94vw)]', largura === 'xl' && 'w-[min(880px,96vw)]')}
      >
        <SheetHeader>
          {topo}
          <SheetTitle>{titulo}</SheetTitle>
          {descricao ? (
            <SheetDescription asChild>
              <div className="text-sm text-muted-foreground">{descricao}</div>
            </SheetDescription>
          ) : (
            <SheetDescription className="sr-only">Detalhe</SheetDescription>
          )}
        </SheetHeader>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {rodape && <SheetFooter>{rodape}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}
