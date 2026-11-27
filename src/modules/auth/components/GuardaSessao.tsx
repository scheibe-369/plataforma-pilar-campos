import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useSessao } from '../hooks/useSessao'

/** Sem sessão iniciada, qualquer rota redireciona para /entrar (PRD 3). */
export function GuardaSessao({ children }: { children: ReactNode }) {
  const { aCarregar, sessao } = useSessao()
  const local = useLocation()
  if (aCarregar) return null
  if (!sessao) {
    const seguinte = `${local.pathname}${local.search}`
    return <Navigate to={seguinte && seguinte !== '/' ? `/entrar?seguinte=${encodeURIComponent(seguinte)}` : '/entrar'} replace />
  }
  return <>{children}</>
}
