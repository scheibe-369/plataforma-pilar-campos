import { AnimatePresence, motion } from 'motion/react'
import { ArrowClockwiseIcon, EyeIcon, WarningIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { ProgressoTarefa, usePassos, useRepetirPasso, useTarefa } from '@/modules/tarefas'
import type { FicheiroFolha, Tarefa, Uuid } from '@/shared/api'
import { toastErro } from '@/shared/lib/erros'
import { EASE_OUT } from '@/shared/ui/motion'

/**
 * Tarefa de quantificação: barra de progresso com a mensagem ("A ler a folha 7 de 30") e,
 * se terminar com erros, as folhas que falharam com "Repetir" em cada uma (PRD T6).
 */
export function TarefaQuantificacao({
  tarefaId,
  mostrarConcluida,
  aoFechar,
  folhas,
  aoVerFolha,
}: {
  tarefaId: Uuid | null
  /** Mostra também o fim com sucesso (tarefa iniciada nesta visita). */
  mostrarConcluida: boolean
  aoFechar: () => void
  folhas: FicheirosFolhas
  aoVerFolha: (folha: FicheiroFolha) => void
}) {
  const { data: t } = useTarefa(tarefaId)
  const comErros = t?.estado === 'concluida_com_erros'
  const visivel = !!t && (t.estado === 'pendente' || t.estado === 'em_curso' || comErros || t.estado === 'erro' || (mostrarConcluida && t.estado === 'concluida'))

  return (
    <AnimatePresence initial={false}>
      {visivel && t && (
        <motion.div
          key={t.id}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="overflow-hidden"
        >
          {comErros ? (
            <FolhasFalhadas tarefa={t} folhas={folhas} aoVerFolha={aoVerFolha} aoFechar={aoFechar} />
          ) : (
            <div className="relative">
              <ProgressoTarefa tarefa={t} />
              {(t.estado === 'concluida' || t.estado === 'erro') && (
                <Button variant="ghost" size="icon-xs" className="absolute top-2.5 right-2.5" aria-label="Fechar" onClick={aoFechar}>
                  <XIcon />
                </Button>
              )}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export type FicheirosFolhas = Map<Uuid, FicheiroFolha>

function FolhasFalhadas({
  tarefa,
  folhas,
  aoVerFolha,
  aoFechar,
}: {
  tarefa: Tarefa
  folhas: FicheirosFolhas
  aoVerFolha: (f: FicheiroFolha) => void
  aoFechar: () => void
}) {
  const { data: passos } = usePassos(tarefa.id)
  const repetir = useRepetirPasso()
  const falhados = (passos ?? []).filter((p) => p.estado === 'erro' || p.estado === 'em_curso')

  return (
    <div className="rounded-xl border border-warn-border bg-warn-bg/50 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <WarningIcon weight="fill" className="mt-0.5 size-5 shrink-0 text-warn" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">Quantificação concluída com erros</p>
          <p className="text-[13px] text-[#5c4500]">{tarefa.mensagem}</p>
        </div>
        <Button variant="ghost" size="icon-xs" aria-label="Fechar" onClick={aoFechar}>
          <XIcon />
        </Button>
      </div>
      {falhados.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2 pl-8">
          <AnimatePresence initial={false}>
            {falhados.map((p) => {
              const folha = p.folha_id ? folhas.get(p.folha_id) : undefined
              const aRepetir = p.estado === 'em_curso' || (repetir.isPending && repetir.variables === p.id)
              return (
                <motion.li
                  key={p.id}
                  layout
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="flex items-center gap-3 rounded-lg border border-warn-border/70 bg-card px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-foreground">
                      {p.descricao}
                      {folha?.tipo_folha && <span className="font-normal text-muted-foreground"> · {folha.tipo_folha}</span>}
                    </p>
                    <p className="truncate text-xs text-danger">{aRepetir ? 'A ler de novo' : p.erro}</p>
                  </div>
                  {folha && (
                    <Button variant="ghost" size="sm" onClick={() => aoVerFolha(folha)}>
                      <EyeIcon /> Ver folha
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    loading={aRepetir}
                    onClick={() =>
                      repetir.mutate(p.id, {
                        onError: (e) => toastErro(e),
                      })
                    }
                  >
                    {!aRepetir && <ArrowClockwiseIcon />}
                    Repetir
                  </Button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}
