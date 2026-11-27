import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Consulta, type Uuid } from '@/shared/api'

export interface FiltrosFornecedores {
  pesquisa: string
  semPrazo: boolean
}

/** T13: lista de fornecedores (`fornecedores_resumo`). */
export function useFornecedoresResumo(f: FiltrosFornecedores) {
  return useQuery({
    queryKey: ['fornecedores_resumo', f],
    queryFn: async () => {
      const filtros: Consulta['filtros'] = f.semPrazo ? [['prazo_entrega_dias', 'is', null]] : []
      return (
        await backend.selecionar('fornecedores_resumo', {
          filtros,
          pesquisa: { termo: f.pesquisa, colunas: ['nome'] },
          ordem: [{ coluna: 'nome' }],
        })
      ).linhas
    },
    placeholderData: (anterior) => anterior,
  })
}

/** Contagem de fornecedores sem prazo (para o filtro). */
export function useContagemSemPrazo() {
  return useQuery({
    queryKey: ['fornecedores_resumo', 'sem-prazo'],
    queryFn: async () => (await backend.selecionar('fornecedores_resumo', { filtros: [['prazo_entrega_dias', 'is', null]], intervalo: [0, 0] })).total,
  })
}

/** Só o prazo de entrega é editável; o resto vem do Odoo (escrita direta, PRD T13). */
export function useDefinirPrazo() {
  return useMutation({
    mutationFn: (v: { id: Uuid; prazo: number | null }) => backend.atualizar('fornecedores', v.id, { prazo_entrega_dias: v.prazo }),
  })
}

export function useFornecedor(id: Uuid | null) {
  return useQuery({
    queryKey: ['fornecedores_resumo', 'um', id],
    queryFn: async () => (await backend.selecionar('fornecedores_resumo', { filtros: [['id', 'eq', id]] })).linhas[0] ?? null,
    enabled: !!id,
  })
}

const LIMITE_ARTIGOS = 200

/** Artigos cujo último preço é deste fornecedor (`artigos_preco_atual` filtrada por `fornecedor_id`). */
export function useArtigosDoFornecedor(id: Uuid | null) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'fornecedor', id],
    queryFn: async () =>
      backend.selecionar('artigos_preco_atual', {
        filtros: [
          ['fornecedor_id', 'eq', id],
          ['ativo', 'eq', true],
        ],
        ordem: [{ coluna: 'descricao' }],
        intervalo: [0, LIMITE_ARTIGOS - 1],
      }),
    enabled: !!id,
  })
}
