import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { backend, type LinhaImportada, type MapaLinha, type TipoTarefa, type Uuid } from '@/shared/api'

/** T6 · Quantificação: o mapa de quantidades (`mapa_linhas`) e as funções que o confirmam. */

export const TAREFAS_QUANTIFICACAO: TipoTarefa[] = ['quantificar_plantas', 'quantificar_promob', 'quantificar_imagem']

export function useMapa(projetoId: Uuid) {
  return useQuery({
    queryKey: ['mapa_linhas', projetoId],
    queryFn: async () =>
      (await backend.selecionar('mapa_linhas', { filtros: [['projeto_id', 'eq', projetoId]], ordem: [{ coluna: 'ordem' }] })).linhas,
  })
}

/** Grava logo no cache a linha devolvida (o estado pode mudar: confirmada volta a por confirmar). */
function useSubstituirNoCache(projetoId: Uuid) {
  const qc = useQueryClient()
  return (linha: MapaLinha) =>
    qc.setQueryData<MapaLinha[]>(['mapa_linhas', projetoId], (l) => l?.map((x) => (x.id === linha.id ? linha : x)))
}

export function useAtualizarLinha(projetoId: Uuid) {
  const substituir = useSubstituirNoCache(projetoId)
  return useMutation({
    mutationFn: (v: { id: Uuid; alt: Partial<MapaLinha> }) => backend.atualizar('mapa_linhas', v.id, v.alt),
    onSuccess: substituir,
  })
}

export type NovaLinha = Pick<MapaLinha, 'projeto_id' | 'capitulo_id' | 'descricao' | 'unidade'> & Partial<Pick<MapaLinha, 'codigo' | 'quantidade'>>

export function useInserirLinha(projetoId: Uuid) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: NovaLinha) => backend.inserir('mapa_linhas', { origem_tipo: 'manual', ...v }),
    onSuccess: (linha) => qc.setQueryData<MapaLinha[]>(['mapa_linhas', projetoId], (l) => (l ? [...l, linha] : l)),
  })
}

export function useEliminarLinhas(projetoId: Uuid) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: Uuid[]) => {
      for (const id of ids) await backend.eliminar('mapa_linhas', id)
      return ids
    },
    onSuccess: (ids) => qc.setQueryData<MapaLinha[]>(['mapa_linhas', projetoId], (l) => l?.filter((x) => !ids.includes(x.id))),
  })
}

export function useConfirmarLinhas() {
  return useMutation({ mutationFn: (linha_ids: Uuid[]) => backend.rpc('confirmar_linhas', { linha_ids }) })
}

export function useConfirmarMapa() {
  return useMutation({ mutationFn: (projeto_id: Uuid) => backend.rpc('confirmar_mapa', { projeto_id }) })
}

export function useImportarLinhas() {
  return useMutation({
    mutationFn: (v: { projeto_id: Uuid; ficheiro_id: Uuid | null; linhas: LinhaImportada[] }) => backend.rpc('importar_mapa_linhas', v),
  })
}

/** Grava a nova ordem e capítulo das linhas que mudaram (arrastar). */
export async function gravarOrdem(alteracoes: { id: Uuid; capitulo_id: Uuid; ordem: number }[]) {
  await Promise.all(alteracoes.map((a) => backend.atualizar('mapa_linhas', a.id, { capitulo_id: a.capitulo_id, ordem: a.ordem })))
}
