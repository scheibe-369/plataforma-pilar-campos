import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { backend, type Tarefa, type TipoTarefa, type Uuid } from '@/shared/api'

/** Tudo o que demora é uma tarefa (PRD 2.7): cria-se, recebe-se o id e acompanha-se por Realtime. */

export function eTerminal(e: Tarefa['estado']) {
  return e === 'concluida' || e === 'concluida_com_erros' || e === 'erro'
}

export function criarTarefa(tipo: TipoTarefa, projeto_id: Uuid | null, parametros?: Record<string, unknown> | null) {
  return backend.rpc('criar_tarefa', { tipo, projeto_id, parametros: parametros ?? null })
}

export function useCriarTarefa() {
  return useMutation({
    mutationFn: (v: { tipo: TipoTarefa; projeto_id: Uuid | null; parametros?: Record<string, unknown> | null }) =>
      criarTarefa(v.tipo, v.projeto_id, v.parametros),
  })
}

/** Uma tarefa, com atualização imediata por Realtime (sem esperar pelo refetch). */
export function useTarefa(id: Uuid | null | undefined) {
  const qc = useQueryClient()
  const chave = ['tarefas', 'id', id]
  useEffect(() => {
    if (!id) return
    return backend.subscrever('tarefas', { coluna: 'id', valor: id }, (e) => {
      qc.setQueryData(['tarefas', 'id', id], e.linha)
    })
  }, [id, qc])
  return useQuery({
    queryKey: chave,
    queryFn: () => backend.obter('tarefas', id!),
    enabled: !!id,
  })
}

/** Tarefas recentes de um projeto (ou globais com projetoId null), da mais nova para a mais antiga. */
export function useTarefasRecentes(projetoId: Uuid | null, tipos?: TipoTarefa[], limite = 8) {
  return useQuery({
    queryKey: ['tarefas', 'recentes', projetoId, tipos?.join(','), limite],
    queryFn: async () =>
      (
        await backend.selecionar('tarefas', {
          filtros: [['projeto_id', projetoId ? 'eq' : 'is', projetoId], ...(tipos ? [['tipo', 'in', tipos] as ['tipo', 'in', TipoTarefa[]]] : [])],
          ordem: [{ coluna: 'criado_em', asc: false }],
          intervalo: [0, limite - 1],
        })
      ).linhas,
  })
}

/** A tarefa ativa mais recente de um projeto (pendente ou em curso), para o cabeçalho. */
export function useTarefaAtiva(projetoId: Uuid | null) {
  return useQuery({
    queryKey: ['tarefas', 'ativa', projetoId],
    queryFn: async () =>
      (
        await backend.selecionar('tarefas', {
          filtros: [
            ['projeto_id', projetoId ? 'eq' : 'is', projetoId],
            ['estado', 'in', ['pendente', 'em_curso']],
          ],
          ordem: [{ coluna: 'criado_em', asc: false }],
          intervalo: [0, 0],
        })
      ).linhas[0] ?? null,
  })
}

export function usePassos(tarefaId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['tarefa_passos', tarefaId],
    queryFn: async () =>
      (await backend.selecionar('tarefa_passos', { filtros: [['tarefa_id', 'eq', tarefaId]], ordem: [{ coluna: 'ordem' }] })).linhas,
    enabled: !!tarefaId,
  })
}

export function useRepetirPasso() {
  return useMutation({ mutationFn: (passo_id: Uuid) => backend.rpc('repetir_passo', { passo_id }) })
}
