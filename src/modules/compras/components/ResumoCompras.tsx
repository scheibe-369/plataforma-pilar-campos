import { motion } from 'motion/react'
import { CalendarCheckIcon, CalendarXIcon, PackageIcon, StorefrontIcon } from '@phosphor-icons/react'
import { cn } from '@/shared/lib/cn'
import { diasAte, formatData, formatNumero } from '@/shared/lib/format'
import { CartaoTotal } from '@/shared/ui/CartaoTotal'
import { EASE_OUT } from '@/shared/ui/motion'
import type { LinhaVista } from '../utils/grupos'

/** Resumo no topo (PRD T10): artigos, fornecedores, valor total a comprar e próxima data limite. */
export function ResumoCompras({ itens, temCronograma }: { itens: LinhaVista[]; temCronograma: boolean }) {
  const aComprar = itens.filter((i) => i.linha.quantidade_comprar > 0)
  const fornecedores = new Set(aComprar.map((i) => i.linha.fornecedor_id).filter(Boolean)).size
  const semFornecedor = aComprar.filter((i) => !i.linha.fornecedor_id).length
  const total = itens.reduce((s, i) => s + i.linha.total, 0)
  const proxima = aComprar.reduce<string | null>((m, i) => (i.linha.data_limite && (!m || i.linha.data_limite < m) ? i.linha.data_limite : m), null)
  const dias = diasAte(proxima)
  const urgente = dias !== null && dias < 7
  const inteiro = (n: number) => formatNumero(n, 0)

  return (
    <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-2">
      <CartaoTotal
        rotulo="Artigos"
        icone={<PackageIcon className="size-3.5" />}
        valor={itens.length}
        formatar={inteiro}
        detalhe={itens.length - aComprar.length > 0 ? `${itens.length - aComprar.length} cobertos pelo stock` : 'Todos a comprar'}
      />
      <CartaoTotal
        rotulo="Fornecedores"
        icone={<StorefrontIcon className="size-3.5" />}
        valor={fornecedores}
        formatar={inteiro}
        detalhe={semFornecedor ? `${semFornecedor} ${semFornecedor === 1 ? 'artigo' : 'artigos'} por definir` : 'Todos os artigos com fornecedor'}
      />
      <CartaoTotal rotulo="Valor total a comprar" valor={total} destaque detalhe="Preços atuais por unidade de compra" />
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className={cn(
          'flex min-w-0 flex-col gap-1 rounded-xl border px-4 py-3.5 shadow-soft',
          urgente ? 'border-danger-border bg-danger-bg' : 'bg-card',
        )}
      >
        <span className={cn('flex items-center gap-1.5 text-xs font-medium', urgente ? 'text-danger' : 'text-muted-foreground')}>
          {urgente ? <CalendarXIcon className="size-3.5" /> : <CalendarCheckIcon className="size-3.5" />}
          Próxima data limite
        </span>
        <span className={cn('font-display text-lg font-semibold tracking-tight tabular', urgente ? 'text-danger' : 'text-foreground')}>
          {proxima ? formatData(proxima) : 'Sem data'}
        </span>
        <span className={cn('text-xs', urgente ? 'text-danger' : 'text-muted-foreground')}>
          {!temCronograma
            ? 'Gere o cronograma para ter datas'
            : dias === null
              ? 'Nenhum artigo com data'
              : dias < 0
                ? `Já passou há ${-dias === 1 ? '1 dia' : `${-dias} dias`}`
                : dias === 0
                  ? 'É hoje'
                  : `Faltam ${dias === 1 ? '1 dia' : `${dias} dias`}`}
        </span>
      </motion.div>
    </div>
  )
}
