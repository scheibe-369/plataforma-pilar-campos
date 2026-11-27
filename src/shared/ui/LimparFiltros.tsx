import { AnimatePresence, motion } from 'motion/react'
import { FunnelSimpleXIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Botão de limpar filtros da barra de filtros. O lugar dele está sempre reservado (vazio quando
 * não há filtros): assim a barra quebra de linha sempre da mesma maneira e a tabela não salta
 * ao filtrar. Só com ícone e dica, para ocupar pouco.
 */
export function LimparFiltros({ visivel, aoLimpar }: { visivel: boolean; aoLimpar: () => void }) {
  return (
    <span className="inline-flex size-8 shrink-0">
      <AnimatePresence initial={false}>
        {visivel && (
          <motion.span
            key="limpar"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.16 }}
            className="inline-flex"
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={aoLimpar} aria-label="Limpar filtros" className="text-muted-foreground hover:text-foreground">
                  <FunnelSimpleXIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Limpar filtros</TooltipContent>
            </Tooltip>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
