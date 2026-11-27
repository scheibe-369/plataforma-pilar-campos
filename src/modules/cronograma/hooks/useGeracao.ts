import { useState } from 'react'
import { eTerminal, useCriarTarefa, useTarefa, useTarefasRecentes } from '@/modules/tarefas'
import type { TipoTarefa, Uuid } from '@/shared/api'

/**
 * Geração por tarefa (PRD 2.7): cria a tarefa e acompanha a mais recente deste tipo,
 * mesmo que o utilizador tenha saído e voltado ao separador.
 */
export function useGeracao(projetoId: Uuid, tipo: TipoTarefa) {
  const recentes = useTarefasRecentes(projetoId, [tipo], 1)
  const ultima = recentes.data?.[0] ?? null
  const { data: viva } = useTarefa(ultima?.id)
  const criar = useCriarTarefa()
  const [erroVisto, setErroVisto] = useState<string | null>(null)

  const tarefa = viva ?? ultima
  const emCurso = !!tarefa && !eTerminal(tarefa.estado)
  const erro = tarefa?.estado === 'erro' && tarefa.id !== erroVisto ? tarefa : null

  return {
    tarefa,
    emCurso,
    erro,
    dispensarErro: () => setErroVisto(tarefa?.id ?? null),
    aCriar: criar.isPending,
    gerar: () => criar.mutateAsync({ tipo, projeto_id: projetoId }),
  }
}
