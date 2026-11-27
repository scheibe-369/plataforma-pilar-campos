import { useMutation, useQuery } from '@tanstack/react-query'
import {
  backend,
  type ComposicaoParaGuardar,
  type Consulta,
  type EstadoComposicao,
  type OrigemComposicao,
  type Uuid,
} from '@/shared/api'

export const TAMANHO_PAGINA = 30

export interface FiltrosComposicoes {
  pesquisa: string
  estado: EstadoComposicao | 'todas'
  origem: OrigemComposicao | 'todas'
  capitulo: string
}

function filtros(f: Omit<FiltrosComposicoes, 'pesquisa'>): Consulta['filtros'] {
  const r: NonNullable<Consulta['filtros']> = []
  if (f.estado !== 'todas') r.push(['estado', 'eq', f.estado])
  if (f.origem !== 'todas') r.push(['origem', 'eq', f.origem])
  if (f.capitulo !== 'todos') r.push(['capitulo_id', 'eq', f.capitulo])
  return r
}

/** T12: lista `composicoes_resumo`, paginada no servidor (o BC3 traz centenas). */
export function useComposicoes(f: FiltrosComposicoes, pagina: number) {
  return useQuery({
    queryKey: ['composicoes_resumo', 'lista', f, pagina],
    queryFn: () =>
      backend.selecionar('composicoes_resumo', {
        filtros: filtros(f),
        pesquisa: { termo: f.pesquisa, colunas: ['codigo', 'descricao'] },
        // Por confirmar primeiro: é o que mais se revê.
        ordem: [{ coluna: 'estado', asc: false }, { coluna: 'codigo' }],
        intervalo: [pagina * TAMANHO_PAGINA, (pagina + 1) * TAMANHO_PAGINA - 1],
      }),
    placeholderData: (anterior) => anterior,
  })
}

/** Contagem por estado com os outros filtros aplicados (para o filtro segmentado). */
export function useContagemComposicoes(f: Omit<FiltrosComposicoes, 'estado'>, estado: EstadoComposicao | 'todas') {
  return useQuery({
    queryKey: ['composicoes_resumo', 'contagem', f, estado],
    queryFn: async () =>
      (
        await backend.selecionar('composicoes_resumo', {
          filtros: filtros({ ...f, estado }),
          pesquisa: { termo: f.pesquisa, colunas: ['codigo', 'descricao'] },
          intervalo: [0, 0],
        })
      ).total,
  })
}

export function useComposicao(id: Uuid | undefined) {
  return useQuery({
    queryKey: ['composicoes_resumo', 'id', id],
    queryFn: () => backend.obter('composicoes_resumo', id!),
    enabled: !!id,
  })
}

export function useLinhasComposicao(id: Uuid | undefined) {
  return useQuery({
    queryKey: ['composicao_linhas', 'composicao', id],
    queryFn: async () => (await backend.selecionar('composicao_linhas', { filtros: [['composicao_id', 'eq', id]], ordem: [{ coluna: 'ordem' }] })).linhas,
    enabled: !!id,
  })
}

/** Detalhes dos artigos usados nas linhas (descrição, tipo, unidade, preço atual). */
export function useArtigosPorIds(ids: Uuid[]) {
  const chave = [...ids].sort()
  return useQuery({
    queryKey: ['artigos_preco_atual', 'ids', chave],
    queryFn: async () => (await backend.selecionar('artigos_preco_atual', { filtros: [['id', 'in', chave]] })).linhas,
    enabled: chave.length > 0,
    placeholderData: (anterior) => anterior,
  })
}

/** Detalhes das subcomposições usadas nas linhas. */
export function useComposicoesPorIds(ids: Uuid[]) {
  const chave = [...ids].sort()
  return useQuery({
    queryKey: ['composicoes_resumo', 'ids', chave],
    queryFn: async () => (await backend.selecionar('composicoes_resumo', { filtros: [['id', 'in', chave]] })).linhas,
    enabled: chave.length > 0,
    placeholderData: (anterior) => anterior,
  })
}

/** Pesquisa de artigos ativos para adicionar como componente. */
export function usePesquisaArtigos(termo: string, ativo: boolean) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'pesquisa-componente', termo],
    queryFn: async () =>
      (
        await backend.selecionar('artigos_preco_atual', {
          filtros: [['ativo', 'eq', true]],
          pesquisa: { termo, colunas: ['codigo', 'descricao'] },
          ordem: [{ coluna: 'codigo' }],
          intervalo: [0, 39],
        })
      ).linhas,
    enabled: ativo,
    placeholderData: (anterior) => anterior,
  })
}

/** Pesquisa de composições para usar como subcomposição. */
export function usePesquisaComposicoes(termo: string, ativo: boolean) {
  return useQuery({
    queryKey: ['composicoes_resumo', 'pesquisa-componente', termo],
    queryFn: async () =>
      (
        await backend.selecionar('composicoes_resumo', {
          pesquisa: { termo, colunas: ['codigo', 'descricao'] },
          ordem: [{ coluna: 'codigo' }],
          intervalo: [0, 39],
        })
      ).linhas,
    enabled: ativo,
    placeholderData: (anterior) => anterior,
  })
}

export function useGuardarComposicao() {
  return useMutation({ mutationFn: (composicao: ComposicaoParaGuardar) => backend.rpc('guardar_composicao', { composicao }) })
}

export function useConfirmarComposicao() {
  return useMutation({ mutationFn: (composicao_id: Uuid) => backend.rpc('confirmar_composicao', { composicao_id }) })
}

export function useEliminarComposicao() {
  return useMutation({ mutationFn: (composicao_id: Uuid) => backend.rpc('eliminar_composicao', { composicao_id }) })
}
