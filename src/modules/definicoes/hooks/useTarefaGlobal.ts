import { useState } from 'react'
import { eTerminal, useCriarTarefa, useTarefa, useTarefasRecentes } from '@/modules/tarefas'
import type { TipoTarefa } from '@/shared/api'

/**
 * Tarefa global (sem projeto) de um tipo: a mais recente, acompanhada por Realtime,
 * e a ação para lançar uma nova. Usada pelo Odoo, BC3 e ligações.
 */
export function useTarefaGlobal(tipo: TipoTarefa) {
  const recentes = useTarefasRecentes(null, [tipo], 1)
  const [criadaId, setCriadaId] = useState<string | null>(null)
  const id = criadaId ?? recentes.data?.[0]?.id ?? null
  const viva = useTarefa(id)
  const tarefa = viva.data ?? recentes.data?.[0] ?? null
  const criar = useCriarTarefa()

  return {
    tarefa,
    emCurso: !!tarefa && !eTerminal(tarefa.estado),
    /** Verdadeiro se a tarefa mostrada foi lançada nesta visita à página. */
    lancadaAgora: !!criadaId && criadaId === tarefa?.id,
    aIniciar: criar.isPending,
    async iniciar(parametros?: Record<string, unknown>) {
      const novo = await criar.mutateAsync({ tipo, projeto_id: null, parametros: parametros ?? null })
      setCriadaId(novo)
      return novo
    },
  }
}
