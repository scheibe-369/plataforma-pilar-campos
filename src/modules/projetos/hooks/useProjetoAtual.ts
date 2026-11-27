import { useOutletContext } from 'react-router'
import type { Projeto } from '@/shared/api'

export interface ContextoProjeto {
  projeto: Projeto
}

/** Projeto aberto, disponível em todos os separadores de `/projetos/:id`. */
export function useProjetoAtual(): Projeto {
  return useOutletContext<ContextoProjeto>().projeto
}
