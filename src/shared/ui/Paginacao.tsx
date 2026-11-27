import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { formatNumero } from '@/shared/lib/format'

/** Paginação no servidor (PRD T11: milhares de linhas). */
export function Paginacao({
  pagina,
  tamanho,
  total,
  aoMudar,
  rotuloItens = 'resultados',
}: {
  pagina: number
  tamanho: number
  total: number
  aoMudar: (p: number) => void
  rotuloItens?: string
}) {
  const paginas = Math.max(1, Math.ceil(total / tamanho))
  const de = total === 0 ? 0 : pagina * tamanho + 1
  const ate = Math.min(total, (pagina + 1) * tamanho)
  return (
    <div className="flex items-center justify-between gap-4 border-t px-4 py-3 text-sm text-muted-foreground">
      <span className="tabular">
        {formatNumero(de, 0)} a {formatNumero(ate, 0)} de {formatNumero(total, 0)} {rotuloItens}
      </span>
      <div className="flex items-center gap-2">
        <span className="tabular">
          Página {pagina + 1} de {paginas}
        </span>
        <Button variant="outline" size="icon-sm" disabled={pagina === 0} onClick={() => aoMudar(pagina - 1)} aria-label="Página anterior">
          <CaretLeftIcon />
        </Button>
        <Button variant="outline" size="icon-sm" disabled={pagina >= paginas - 1} onClick={() => aoMudar(pagina + 1)} aria-label="Página seguinte">
          <CaretRightIcon />
        </Button>
      </div>
    </div>
  )
}
