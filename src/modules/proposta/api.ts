import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Uuid } from '@/shared/api'

/** T8 · Proposta: versão do cliente (`proposta_cliente`), sem custo nem margem. */

export function usePropostaCliente(orcamentoId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['proposta_cliente', orcamentoId],
    queryFn: async () =>
      (
        await backend.selecionar('proposta_cliente', {
          filtros: [['orcamento_id', 'eq', orcamentoId]],
          ordem: [{ coluna: 'capitulo_ordem' }, { coluna: 'ordem' }],
        })
      ).linhas,
    enabled: !!orcamentoId,
  })
}

/** Subtotais por capítulo vindos do backend (`orcamento_capitulos.subtotal_venda`). */
export function useSubtotaisCapitulos(orcamentoId: Uuid | null | undefined) {
  return useQuery({
    queryKey: ['orcamento_capitulos', orcamentoId],
    queryFn: async () => (await backend.selecionar('orcamento_capitulos', { filtros: [['orcamento_id', 'eq', orcamentoId]] })).linhas,
    enabled: !!orcamentoId,
  })
}

/** URL assinado do logótipo da empresa (balde `sistema`). */
export function useLogotipo(caminho: string | null | undefined) {
  return useQuery({
    queryKey: ['definicoes', 'logotipo', caminho],
    queryFn: () => backend.storage.urlAssinado('sistema', caminho!),
    enabled: !!caminho,
    staleTime: 10 * 60_000,
  })
}

/** Histórico dos Excel gerados para as versões deste projeto. */
export function useHistoricoPropostas(orcamentoIds: Uuid[]) {
  return useQuery({
    queryKey: ['propostas', orcamentoIds],
    queryFn: async () =>
      (
        await backend.selecionar('propostas', {
          filtros: [['orcamento_id', 'in', orcamentoIds]],
          ordem: [{ coluna: 'criado_em', asc: false }],
        })
      ).linhas,
    enabled: orcamentoIds.length > 0,
  })
}

/** Guarda o Excel no balde `propostas` e regista a linha em `propostas` (PRD T8). */
export function useGuardarPropostaExcel() {
  return useMutation({
    mutationFn: async (v: { projetoId: Uuid; orcamentoId: Uuid; ficheiro: Blob; soTotais: boolean }) => {
      const carimbo = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      const caminho = `${v.projetoId}/${v.orcamentoId}/${carimbo}.xlsx`
      await backend.storage.enviar('propostas', caminho, v.ficheiro)
      return backend.inserir('propostas', { orcamento_id: v.orcamentoId, formato: 'xlsx', caminho, so_totais: v.soTotais })
    },
  })
}
