import { AnimatePresence, motion } from 'motion/react'
import { CheckIcon, TrashIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { mola } from '@/shared/ui/motion'

/** Barra flutuante das ações em massa (aparece quando há linhas selecionadas). */
export function BarraSelecao({
  n,
  aoConfirmar,
  aoEliminar,
  aoLimpar,
  aConfirmar,
}: {
  n: number
  aoConfirmar: () => void
  aoEliminar: () => void
  aoLimpar: () => void
  aConfirmar: boolean
}) {
  return (
    <AnimatePresence>
      {n > 0 && (
        <motion.div
          role="toolbar"
          aria-label="Ações nas linhas selecionadas"
          initial={{ opacity: 0, y: 24, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: 24, x: '-50%' }}
          transition={mola}
          className="no-print fixed bottom-6 left-1/2 z-40 flex items-center gap-2 rounded-xl border border-white/10 bg-graphite py-2 pr-2 pl-4 text-white shadow-pop ml-[36px] xl:ml-[122px]"
        >
          <motion.span key={n} initial={{ scale: 0.85 }} animate={{ scale: 1 }} className="mr-2 text-sm font-medium tabular">
            {n === 1 ? '1 selecionada' : `${n} selecionadas`}
          </motion.span>
          <Button size="sm" onClick={aoConfirmar} loading={aConfirmar}>
            {!aConfirmar && <CheckIcon weight="bold" />}
            Confirmar selecionadas
          </Button>
          <Button size="sm" variant="ghost" onClick={aoEliminar} className="text-white/85 hover:bg-white/10 hover:text-white">
            <TrashIcon /> Eliminar selecionadas
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Limpar seleção" onClick={aoLimpar} className="text-white/70 hover:bg-white/10 hover:text-white">
            <XIcon />
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
