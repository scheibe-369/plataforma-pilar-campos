import { FileCsvIcon, FileIcon, FilePdfIcon, FileXlsIcon, ImageIcon } from '@phosphor-icons/react'
import { cn } from '@/shared/lib/cn'
import { extensao } from '../api'

/** Ícone pelo formato do ficheiro, num quadrado com a cor do formato. */
export function IconeFicheiro({ nome, className }: { nome: string; className?: string }) {
  const ext = extensao(nome)
  const [Icone, cor] =
    ext === 'pdf'
      ? [FilePdfIcon, 'bg-danger-bg text-danger']
      : ext === 'xlsx' || ext === 'xls'
        ? [FileXlsIcon, 'bg-ok-bg text-ok']
        : ext === 'csv' || ext === 'txt'
          ? [FileCsvIcon, 'bg-sage-100 text-sage-700']
          : ['png', 'jpg', 'jpeg'].includes(ext)
            ? [ImageIcon, 'bg-bronze-50 text-bronze-700']
            : [FileIcon, 'bg-muted text-muted-foreground']
  return (
    <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', cor, className)}>
      <Icone className="size-5" />
    </span>
  )
}
