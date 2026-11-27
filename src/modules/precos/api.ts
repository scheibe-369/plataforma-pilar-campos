import { useMutation, useQuery } from '@tanstack/react-query'
import {
  backend,
  type Artigo,
  type Consulta,
  type FontePreco,
  type Preco,
  type TipoArtigo,
  type Uuid,
} from '@/shared/api'

export const TAMANHO_PAGINA = 25

export interface FiltrosArtigos {
  pesquisa: string
  tipo: TipoArtigo | 'todos'
  capitulo: string
  fonte: FontePreco | 'todas'
  soAntigos: boolean
  soSemPreco: boolean
  soPorConfirmar: boolean
  semOdoo: boolean
  mostrarInativos: boolean
  ordem: { coluna: string; asc: boolean }
}

function filtrosDaConsulta(f: FiltrosArtigos): Consulta['filtros'] {
  const r: NonNullable<Consulta['filtros']> = []
  if (!f.mostrarInativos) r.push(['ativo', 'eq', true])
  if (f.tipo !== 'todos') r.push(['tipo', 'eq', f.tipo])
  if (f.capitulo !== 'todos') r.push(['capitulo_id', 'eq', f.capitulo])
  if (f.fonte !== 'todas') r.push(['fonte', 'eq', f.fonte])
  if (f.soAntigos) r.push(['preco_antigo', 'eq', true])
  if (f.soSemPreco) r.push(['sem_preco', 'eq', true])
  if (f.soPorConfirmar) r.push(['sem_preco', 'eq', false], ['preco_confirmado', 'eq', false])
  if (f.semOdoo) r.push(['odoo_product_id', 'is', null])
  return r
}

/** T11: lista de artigos com o preço atual, paginada no servidor (são milhares de linhas). */
export function useArtigos(f: FiltrosArtigos, pagina: number) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'lista', f, pagina],
    queryFn: () =>
      backend.selecionar('artigos_preco_atual', {
        filtros: filtrosDaConsulta(f),
        pesquisa: { termo: f.pesquisa, colunas: ['codigo', 'descricao'] },
        ordem: [f.ordem, { coluna: 'codigo' }],
        intervalo: [pagina * TAMANHO_PAGINA, (pagina + 1) * TAMANHO_PAGINA - 1],
      }),
    placeholderData: (anterior) => anterior,
  })
}

/** Contagens para a faixa do topo (artigos ativos). */
export function useContagemArtigos(sinal: 'todos' | 'sem_preco' | 'por_confirmar' | 'antigos') {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'contagem', sinal],
    queryFn: async () => {
      const filtros: NonNullable<Consulta['filtros']> = [['ativo', 'eq', true]]
      if (sinal === 'sem_preco') filtros.push(['sem_preco', 'eq', true])
      if (sinal === 'por_confirmar') filtros.push(['sem_preco', 'eq', false], ['preco_confirmado', 'eq', false])
      if (sinal === 'antigos') filtros.push(['preco_antigo', 'eq', true])
      return (await backend.selecionar('artigos_preco_atual', { filtros, intervalo: [0, 0] })).total
    },
  })
}

export function useArtigo(id: Uuid | undefined) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'id', id],
    queryFn: () => backend.obter('artigos_preco_atual', id!),
    enabled: !!id,
  })
}

/** Histórico de preços do mais recente para o mais antigo. */
export function useHistoricoPrecos(artigoId: Uuid) {
  return useQuery({
    queryKey: ['precos', 'artigo', artigoId],
    queryFn: async () =>
      (
        await backend.selecionar('precos', {
          filtros: [['artigo_id', 'eq', artigoId]],
          ordem: [
            { coluna: 'data_preco', asc: false },
            { coluna: 'criado_em', asc: false },
          ],
        })
      ).linhas,
  })
}

export function useStockDoArtigo(artigoId: Uuid) {
  return useQuery({
    queryKey: ['stock', 'artigo', artigoId],
    queryFn: async () => (await backend.selecionar('stock', { filtros: [['artigo_id', 'eq', artigoId]], ordem: [{ coluna: 'armazem' }] })).linhas,
  })
}

/** Composições que contêm o artigo (consulta a `composicao_linhas` com a composição associada). */
export function useOndeUsado(artigoId: Uuid) {
  return useQuery({
    queryKey: ['composicao_linhas', 'artigo', artigoId],
    queryFn: async () => {
      const linhas = (await backend.selecionar('composicao_linhas', { filtros: [['artigo_id', 'eq', artigoId]] })).linhas
      if (!linhas.length) return []
      const ids = [...new Set(linhas.map((l) => l.composicao_id))]
      const comps = (await backend.selecionar('composicoes_resumo', { filtros: [['id', 'in', ids]], ordem: [{ coluna: 'codigo' }] })).linhas
      return comps.map((c) => ({ composicao: c, rendimento: linhas.find((l) => l.composicao_id === c.id)?.rendimento ?? 0 }))
    },
  })
}

/** Pesquisa de artigos de origem Odoo ativos (para "Ligar a artigo do Odoo"). */
export function useArtigosOdoo(termo: string, ativo: boolean) {
  return useQuery({
    queryKey: ['artigos_preco_atual', 'odoo', termo],
    queryFn: async () =>
      (
        await backend.selecionar('artigos_preco_atual', {
          filtros: [
            ['origem', 'eq', 'odoo'],
            ['ativo', 'eq', true],
          ],
          pesquisa: { termo, colunas: ['codigo', 'descricao', 'odoo_nome'] },
          ordem: [{ coluna: 'descricao' }],
          intervalo: [0, 39],
        })
      ).linhas,
    enabled: ativo,
    placeholderData: (anterior) => anterior,
  })
}

export function useCriarArtigo() {
  return useMutation({
    mutationFn: (v: Pick<Artigo, 'codigo' | 'descricao' | 'unidade' | 'tipo' | 'capitulo_id' | 'unidade_compra' | 'fator_compra'>) => backend.inserir('artigos', v),
  })
}

export function useAtualizarArtigo(id: Uuid) {
  return useMutation({
    mutationFn: (alt: Partial<Pick<Artigo, 'descricao' | 'unidade' | 'tipo' | 'capitulo_id' | 'unidade_compra' | 'fator_compra'>>) =>
      backend.atualizar('artigos', id, alt),
  })
}

export function useAdicionarPreco() {
  return useMutation({
    mutationFn: (v: Pick<Preco, 'artigo_id' | 'valor' | 'fornecedor_id' | 'data_preco' | 'referencia'>) => backend.inserir('precos', v),
  })
}

export function useConfirmarPreco() {
  return useMutation({ mutationFn: (preco_id: Uuid) => backend.rpc('confirmar_preco', { preco_id }) })
}

export function useLigarOdoo() {
  return useMutation({
    mutationFn: (v: { artigo_id: Uuid; artigo_odoo_id: Uuid }) => backend.rpc('ligar_artigos_manual', v),
  })
}
