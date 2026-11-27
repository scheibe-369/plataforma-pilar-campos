import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Consulta, type EstadoProjeto, type NomeRelacao, type Projeto, type TipoProjeto, type Uuid } from '@/shared/api'

export interface FiltrosProjetos {
  pesquisa: string
  tipo: TipoProjeto | 'todos'
  estado: EstadoProjeto | 'todos'
  ordem: { coluna: string; asc: boolean }
}

/** T2: lista de projetos (`projetos_resumo`). */
export function useProjetos(f: FiltrosProjetos) {
  return useQuery({
    queryKey: ['projetos_resumo', f],
    queryFn: async () => {
      const filtros: Consulta['filtros'] = []
      if (f.tipo !== 'todos') filtros.push(['tipo', 'eq', f.tipo])
      if (f.estado !== 'todos') filtros.push(['estado', 'eq', f.estado])
      return (
        await backend.selecionar('projetos_resumo', {
          filtros,
          pesquisa: { termo: f.pesquisa, colunas: ['nome', 'cliente_nome', 'codigo'] },
          ordem: [f.ordem],
        })
      ).linhas
    },
    placeholderData: (anterior) => anterior,
  })
}

/** Todos os projetos (para os números do topo da lista). */
export function useResumoCarteira() {
  return useQuery({
    queryKey: ['projetos_resumo', 'carteira'],
    queryFn: async () => (await backend.selecionar('projetos_resumo')).linhas,
  })
}

export function useProjeto(id: Uuid | undefined) {
  return useQuery({
    queryKey: ['projetos', id],
    queryFn: () => backend.obter('projetos', id!),
    enabled: !!id,
  })
}

export function useCriarProjeto() {
  return useMutation({
    mutationFn: (v: Pick<Projeto, 'nome' | 'cliente_nome' | 'cliente_contacto' | 'tipo' | 'data_inicio' | 'notas'>) => backend.inserir('projetos', v),
  })
}

export function useAtualizarProjeto(id: Uuid) {
  return useMutation({
    mutationFn: (alt: Partial<Pick<Projeto, 'nome' | 'cliente_nome' | 'cliente_contacto' | 'data_inicio' | 'notas'>>) => backend.atualizar('projetos', id, alt),
  })
}

export function useDefinirEstadoProjeto() {
  return useMutation({ mutationFn: (v: { projeto_id: Uuid; fechado: boolean }) => backend.rpc('definir_estado_projeto', v) })
}

export function useEliminarProjeto() {
  return useMutation({ mutationFn: (projeto_id: Uuid) => backend.rpc('eliminar_projeto', { projeto_id }) })
}

export function usePendencias(projetoId: Uuid) {
  return useQuery({
    queryKey: ['projeto_pendencias', projetoId],
    queryFn: async () => (await backend.selecionar('projeto_pendencias', { filtros: [['projeto_id', 'eq', projetoId]] })).linhas[0] ?? null,
  })
}

export function useOrcamentosDoProjeto(projetoId: Uuid) {
  return useQuery({
    queryKey: ['orcamentos', 'projeto', projetoId],
    queryFn: async () => (await backend.selecionar('orcamentos', { filtros: [['projeto_id', 'eq', projetoId]], ordem: [{ coluna: 'versao', asc: false }] })).linhas,
  })
}

/** Contagem e primeira linha de uma relação filtrada por projeto (para os passos do Resumo). */
export function useContagem<R extends NomeRelacao>(relacao: R, filtros: Consulta['filtros']) {
  return useQuery({
    queryKey: [relacao, 'contagem', filtros],
    queryFn: async () => {
      const r = await backend.selecionar(relacao, { filtros, intervalo: [0, 0] })
      return { total: r.total, primeira: r.linhas[0] ?? null }
    },
  })
}
