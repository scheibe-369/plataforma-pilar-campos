import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type CronogramaAtividade, type Uuid } from '@/shared/api'

/** T9 · Cronograma: leitura de `cronograma_atividades` e escritas permitidas pelo contrato (PRD 7.1). */

export function useAtividades(projetoId: Uuid) {
  return useQuery({
    queryKey: ['cronograma_atividades', projetoId],
    queryFn: async () =>
      (await backend.selecionar('cronograma_atividades', { filtros: [['projeto_id', 'eq', projetoId]], ordem: [{ coluna: 'ordem' }] })).linhas,
  })
}

/** Datas e durações são calculadas pelo backend: depois de cada alteração, recalcula-se. */
export function recalcular(projetoId: Uuid) {
  return backend.rpc('recalcular_cronograma', { projeto_id: projetoId })
}

type CamposEditaveis = Partial<Pick<CronogramaAtividade, 'nome' | 'ordem' | 'equipa' | 'duracao_dias' | 'duracao_forcada' | 'predecessoras'>>

/** Altera uma atividade e, se a alteração mexe em datas, pede o recálculo. */
export function useAtualizarAtividade(projetoId: Uuid) {
  return useMutation({
    mutationFn: async ({ id, alt, recalcula = true }: { id: Uuid; alt: CamposEditaveis; recalcula?: boolean }) => {
      const r = await backend.atualizar('cronograma_atividades', id, alt)
      if (recalcula) await recalcular(projetoId)
      return r
    },
  })
}

/** Grava a nova ordem depois de arrastar (só as que mudaram). */
export function useReordenarAtividades() {
  return useMutation({
    mutationFn: async (mudancas: { id: Uuid; ordem: number }[]) => {
      await Promise.all(mudancas.map((m) => backend.atualizar('cronograma_atividades', m.id, { ordem: m.ordem })))
    },
  })
}

/** Atividade adicionada à mão: não tem horas do orçamento, a duração é introduzida (`duracao_forcada`). */
export function useInserirAtividade(projetoId: Uuid) {
  return useMutation({
    mutationFn: async (v: { nome: string; duracao_dias: number; equipa: number; predecessoras: Uuid[] }) => {
      const a = await backend.inserir('cronograma_atividades', {
        projeto_id: projetoId,
        nome: v.nome,
        duracao_dias: v.duracao_dias,
        duracao_forcada: true,
        equipa: v.equipa,
        horas_mo: 0,
        predecessoras: v.predecessoras,
      })
      await recalcular(projetoId)
      return a
    },
  })
}

export function useEliminarAtividade(projetoId: Uuid) {
  return useMutation({
    mutationFn: async (id: Uuid) => {
      await backend.eliminar('cronograma_atividades', id)
      await recalcular(projetoId)
    },
  })
}

/** Data de início e horas por dia ficam no projeto (PRD T9); a seguir recalcula-se. */
export function useAtualizarParametrosProjeto(projetoId: Uuid) {
  return useMutation({
    mutationFn: async (alt: { data_inicio?: string | null; horas_dia?: number | null }) => {
      const p = await backend.atualizar('projetos', projetoId, alt)
      await recalcular(projetoId)
      return p
    },
  })
}
