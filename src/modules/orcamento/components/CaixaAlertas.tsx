import { motion } from 'motion/react'
import { CheckCircleIcon, ClockCounterClockwiseIcon, RulerIcon, WarningIcon } from '@phosphor-icons/react'
import { cn } from '@/shared/lib/cn'
import { Cartao } from '@/shared/ui/Layout'
import { EASE_OUT } from '@/shared/ui/motion'
import { BLOQUEANTES, SO_AVISAM, TEXTO_FILTRO, type FiltroAlerta } from '../utils/alertas'

interface PropsChip {
  f: FiltroAlerta
  tom: 'danger' | 'warn'
  n: number
  ativo: boolean
  aoFiltrar: (f: FiltroAlerta | null) => void
}

/** Contagem clicável. Fora do componente principal para manter o foco ao filtrar. */
function Chip({ f, tom, n, ativo, aoFiltrar }: PropsChip) {
  return (
    <motion.button
      type="button"
      layout
      whileTap={{ scale: 0.97 }}
      onClick={() => aoFiltrar(ativo ? null : f)}
      aria-pressed={ativo}
      className={cn(
        'inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-[13px] font-medium transition-[background-color,border-color,box-shadow] duration-200 outline-none focus-visible:ring-2',
        tom === 'danger'
          ? 'border-danger-border bg-danger-bg text-danger hover:border-danger/40 focus-visible:ring-danger/30'
          : 'border-warn-border bg-warn-bg text-warn hover:border-warn/40 focus-visible:ring-warn/30',
        ativo && (tom === 'danger' ? 'ring-2 ring-danger/35' : 'ring-2 ring-warn/35'),
      )}
    >
      {f === 'preco_antigo' ? <ClockCounterClockwiseIcon className="size-4" /> : f === 'estimativa' ? <RulerIcon className="size-4" /> : <WarningIcon weight="fill" className="size-4" />}
      <span className="tabular font-semibold">{n}</span>
      <span>{TEXTO_FILTRO[f][n === 1 ? 0 : 1]}</span>
    </motion.button>
  )
}

/**
 * Caixa de alertas (PRD T7): contagens clicáveis que filtram a tabela, em dois grupos.
 * Vermelho impede a emissão; amarelo só avisa.
 */
export function CaixaAlertas({
  contagem,
  filtro,
  aoFiltrar,
}: {
  contagem: Record<FiltroAlerta, number>
  filtro: FiltroAlerta | null
  aoFiltrar: (f: FiltroAlerta | null) => void
}) {
  const bloqueantes = BLOQUEANTES.filter((a) => contagem[a] > 0)
  const avisos = SO_AVISAM.filter((a) => contagem[a] > 0)

  if (!bloqueantes.length && !avisos.length) {
    return (
      <Cartao className="flex items-center gap-3 px-5 py-3.5 text-sm text-sage-700">
        <CheckCircleIcon weight="fill" className="size-5" />
        Sem alertas. Todas as linhas têm composição e preços confirmados.
      </Cartao>
    )
  }

  return (
    <Cartao className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] divide-x max-lg:grid-cols-1 max-lg:divide-x-0 max-lg:divide-y">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, ease: EASE_OUT }} className="px-5 py-4">
        <p className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-danger">
          Impedem a emissão
          {!bloqueantes.length && <span className="font-normal text-sage-700">nenhum</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {bloqueantes.map((a) => (
            <Chip key={a} f={a} tom="danger" n={contagem[a]} ativo={filtro === a} aoFiltrar={aoFiltrar} />
          ))}
        </div>
      </motion.div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.05, ease: EASE_OUT }} className="px-5 py-4">
        <p className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-warn">
          Só avisam
          {!avisos.length && <span className="font-normal text-sage-700">nenhum</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          {avisos.map((a) => (
            <Chip key={a} f={a} tom="warn" n={contagem[a]} ativo={filtro === a} aoFiltrar={aoFiltrar} />
          ))}
        </div>
      </motion.div>
    </Cartao>
  )
}
