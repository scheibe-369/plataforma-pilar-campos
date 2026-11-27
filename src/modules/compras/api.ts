import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Uuid } from '@/shared/api'

/** T10 · Compras: `compras_linhas` é só de leitura; altera-se por `atualizar_compra_linha` (PRD 7.1). */

export function useLinhasCompras(projetoId: Uuid) {
  return useQuery({
    queryKey: ['compras_linhas', projetoId],
    queryFn: async () => (await backend.selecionar('compras_linhas', { filtros: [['projeto_id', 'eq', projetoId]] })).linhas,
  })
}

/** Código e descrição dos artigos da lista. */
export function useArtigosDaLista(ids: Uuid[]) {
  const chave = [...ids].sort().join(',')
  return useQuery({
    queryKey: ['artigos', 'compras', chave],
    queryFn: async () => {
      const r = await backend.selecionar('artigos', { filtros: [['id', 'in', ids]] })
      return new Map(r.linhas.map((a) => [a.id, a]))
    },
    enabled: ids.length > 0,
    staleTime: 60_000,
  })
}

/** Há cronograma? A data limite só existe se houver (PRD T10). */
export function useTemCronograma(projetoId: Uuid) {
  return useQuery({
    queryKey: ['cronograma_atividades', 'contagem-compras', projetoId],
    queryFn: async () => (await backend.selecionar('cronograma_atividades', { filtros: [['projeto_id', 'eq', projetoId]], intervalo: [0, 0] })).total > 0,
  })
}

export function useAtualizarCompraLinha() {
  return useMutation({
    mutationFn: (v: { linha_id: Uuid; fornecedor_id?: Uuid | null; quantidade_comprar?: number; abater_stock?: boolean }) =>
      backend.rpc('atualizar_compra_linha', v),
  })
}
