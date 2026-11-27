import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Uuid } from '@/shared/api'

/** T7 · Orçamento. Leituras das tabelas do contrato; escritas só pelas funções (PRD 7.3). */

export function useLinhasOrcamento(orcamentoId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['orcamento_linhas', orcamentoId],
    queryFn: async () =>
      (await backend.selecionar('orcamento_linhas', { filtros: [['orcamento_id', 'eq', orcamentoId]], ordem: [{ coluna: 'ordem' }] })).linhas,
    enabled: !!orcamentoId,
  })
}

export function useCapitulosOrcamento(orcamentoId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['orcamento_capitulos', orcamentoId],
    queryFn: async () => (await backend.selecionar('orcamento_capitulos', { filtros: [['orcamento_id', 'eq', orcamentoId]] })).linhas,
    enabled: !!orcamentoId,
  })
}

export function useComponentesLinha(linhaId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['orcamento_linha_componentes', linhaId],
    queryFn: async () =>
      (await backend.selecionar('orcamento_linha_componentes', { filtros: [['orcamento_linha_id', 'eq', linhaId]], ordem: [{ coluna: 'tipo' }] })).linhas,
    enabled: !!linhaId,
  })
}

export function useComposicaoResumo(id: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['composicoes_resumo', 'id', id],
    queryFn: () => backend.obter('composicoes_resumo', id!),
    enabled: !!id,
  })
}

/** Pesquisa de composições no servidor (para "Trocar composição"). */
export function usePesquisaComposicoes(termo: string, ativo: boolean) {
  return useQuery({
    queryKey: ['composicoes_resumo', 'pesquisa', termo],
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

/** Estado do mapa do projeto (para o estado vazio: confirmado ou não). */
export function useEstadoMapa(projetoId: Uuid) {
  return useQuery({
    queryKey: ['mapa_linhas', 'estado-para-orcamento', projetoId],
    queryFn: async () => {
      const [todas, confirmadas] = await Promise.all([
        backend.selecionar('mapa_linhas', { filtros: [['projeto_id', 'eq', projetoId]], intervalo: [0, 0] }),
        backend.selecionar('mapa_linhas', { filtros: [['projeto_id', 'eq', projetoId], ['estado', 'eq', 'confirmada']], intervalo: [0, 0] }),
      ])
      return { total: todas.total, confirmadas: confirmadas.total, porConfirmar: todas.total - confirmadas.total }
    },
  })
}

export function useAtualizarOrcamento() {
  return useMutation({
    mutationFn: (v: { orcamento_id: Uuid; margem_pct?: number; iva_pct?: number; condicoes?: string }) => backend.rpc('atualizar_orcamento', v),
  })
}

export function useDefinirMargemCapitulo() {
  return useMutation({
    mutationFn: (v: { orcamento_id: Uuid; capitulo_id: Uuid; margem_pct?: number | null; oculto_cliente?: boolean }) =>
      backend.rpc('definir_margem_capitulo', v),
  })
}

export function useTrocarComposicao() {
  return useMutation({
    mutationFn: (v: { orcamento_linha_id: Uuid; composicao_id: Uuid }) => backend.rpc('trocar_composicao', v),
  })
}

export function useEmitirOrcamento() {
  return useMutation({ mutationFn: (orcamento_id: Uuid) => backend.rpc('emitir_orcamento', { orcamento_id }) })
}

export function useNovaVersao() {
  return useMutation({ mutationFn: (orcamento_id: Uuid) => backend.rpc('nova_versao_orcamento', { orcamento_id }) })
}
