import { useQuery } from '@tanstack/react-query'
import { backend, type Capitulo, type GrupoCapitulo, type TipoProjeto } from '@/shared/api'

/** Dados de referência usados por várias telas. Mudam pouco: cache longo. */

export function useCapitulos() {
  return useQuery({
    queryKey: ['capitulos'],
    queryFn: async () => (await backend.selecionar('capitulos', { ordem: [{ coluna: 'ordem' }] })).linhas,
    staleTime: 5 * 60_000,
  })
}

/** Capítulos de unidades de obra aplicáveis a um tipo de projeto (mapa, orçamento, composições). */
export function capitulosDeObra(caps: Capitulo[] | undefined, tipo?: TipoProjeto): Capitulo[] {
  return (caps ?? []).filter((c) => c.grupo === 'unidade_obra' && (!tipo || c.ambito === tipo || c.ambito === 'ambos'))
}

export function capitulosDoGrupo(caps: Capitulo[] | undefined, grupos: GrupoCapitulo[]): Capitulo[] {
  return (caps ?? []).filter((c) => grupos.includes(c.grupo))
}

export function useUtilizadores() {
  return useQuery({
    queryKey: ['utilizadores'],
    queryFn: async () => (await backend.selecionar('utilizadores', { ordem: [{ coluna: 'nome' }] })).linhas,
    staleTime: 60_000,
  })
}

/** Nome de um utilizador pelo id (para "enviado por", "criado por"). */
export function useNomeUtilizador() {
  const { data } = useUtilizadores()
  return (id: string | null | undefined) => (id ? (data?.find((u) => u.id === id)?.nome ?? '') : '')
}

export function useFornecedores() {
  return useQuery({
    queryKey: ['fornecedores'],
    queryFn: async () => (await backend.selecionar('fornecedores', { ordem: [{ coluna: 'nome' }] })).linhas,
    staleTime: 60_000,
  })
}

export function useDefinicoes() {
  return useQuery({
    queryKey: ['definicoes'],
    queryFn: async () => (await backend.selecionar('definicoes')).linhas[0] ?? null,
    staleTime: 60_000,
  })
}
