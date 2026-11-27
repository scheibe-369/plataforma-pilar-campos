import { useMutation, useQuery } from '@tanstack/react-query'
import { backend, type Definicoes, type Uuid } from '@/shared/api'

/* ───────── Empresa e valores por omissão (`definicoes`, uma linha) ───────── */

export function useGuardarDefinicoes() {
  return useMutation({
    mutationFn: (v: { id: Uuid; alteracoes: Partial<Definicoes> }) => backend.atualizar('definicoes', v.id, v.alteracoes),
  })
}

/** Pré-visualização do logótipo (balde privado: URL assinado). */
export function useLogotipo(caminho: string | null | undefined) {
  return useQuery({
    queryKey: ['definicoes', 'logotipo', caminho],
    queryFn: () => backend.storage.urlAssinado('sistema', caminho!),
    enabled: !!caminho,
    staleTime: 5 * 60_000,
  })
}

/** Armazéns que existem no stock (para escolher os que contam). */
export function useArmazens() {
  return useQuery({
    queryKey: ['stock', 'armazens'],
    queryFn: async () => {
      const { linhas } = await backend.selecionar('stock')
      return [...new Set(linhas.map((s) => s.armazem))].sort((a, b) => a.localeCompare(b, 'pt'))
    },
  })
}

/* ───────── Utilizadores ───────── */

export function useAtivarUtilizador() {
  return useMutation({
    mutationFn: (v: { id: Uuid; ativo: boolean }) => backend.atualizar('utilizadores', v.id, { ativo: v.ativo }),
  })
}

export function useConvidarUtilizador() {
  return useMutation({
    mutationFn: (v: { nome: string; email: string }) => backend.invocar('convidar-utilizador', v),
  })
}

/* ───────── Odoo ───────── */

export function useSincronizacoes() {
  return useQuery({
    queryKey: ['sincronizacoes'],
    queryFn: async () => (await backend.selecionar('sincronizacoes', { ordem: [{ coluna: 'inicio', asc: false }], intervalo: [0, 19] })).linhas,
  })
}

/* ───────── Ligações BC3 e Odoo ───────── */

export function useLigacoesPropostas() {
  return useQuery({
    queryKey: ['ligacoes_propostas', 'proposta'],
    queryFn: async () =>
      (await backend.selecionar('ligacoes_propostas', { filtros: [['estado', 'eq', 'proposta']], ordem: [{ coluna: 'confianca', asc: false }] })).linhas,
  })
}

/** Os dois lados de cada par, lidos de `artigos_preco_atual`. */
export function useArtigosPorIds(ids: Uuid[]) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'ids', ids],
    queryFn: async () => {
      const { linhas } = await backend.selecionar('artigos_preco_atual', { filtros: [['id', 'in', ids]] })
      return new Map(linhas.map((a) => [a.id, a]))
    },
    enabled: ids.length > 0,
    placeholderData: (anterior) => anterior,
  })
}

/** Pesquisa de artigos de origem Odoo ainda ativos (para "Escolher outro"). */
export function useArtigosOdoo(termo: string) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'odoo', termo],
    queryFn: async () =>
      (
        await backend.selecionar('artigos_preco_atual', {
          filtros: [
            ['origem', 'eq', 'odoo'],
            ['ativo', 'eq', true],
          ],
          pesquisa: { termo, colunas: ['descricao', 'codigo', 'odoo_nome'] },
          ordem: [{ coluna: 'descricao' }],
          intervalo: [0, 49],
        })
      ).linhas,
    placeholderData: (anterior) => anterior,
  })
}

export function useConfirmarLigacao() {
  return useMutation({ mutationFn: (ligacao_id: Uuid) => backend.rpc('confirmar_ligacao', { ligacao_id }) })
}

export function useRejeitarLigacao() {
  return useMutation({ mutationFn: (ligacao_id: Uuid) => backend.rpc('rejeitar_ligacao', { ligacao_id }) })
}

export function useLigarManual() {
  return useMutation({
    mutationFn: (v: { artigo_id: Uuid; artigo_odoo_id: Uuid }) => backend.rpc('ligar_artigos_manual', v),
  })
}
