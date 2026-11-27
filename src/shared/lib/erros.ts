import { toast } from 'sonner'
import { ErroBackend } from '@/shared/api/contract'

/** Mensagem legível de um erro (as funções do backend já trazem `mensagem` em pt-AO). */
export function mensagemDeErro(e: unknown, padrao = 'Não foi possível concluir a operação. Tente de novo.'): string {
  if (e instanceof ErroBackend) return e.message
  if (e instanceof Error && e.message && !/fetch|network|undefined|null/i.test(e.message)) return e.message
  return padrao
}

export function toastErro(e: unknown, padrao?: string) {
  toast.error(mensagemDeErro(e, padrao))
}

export function codigoDeErro(e: unknown): string | null {
  return e instanceof ErroBackend ? e.codigo : null
}
