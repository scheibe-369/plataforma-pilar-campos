import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { backend, type Sessao } from '@/shared/api'

interface EstadoSessao {
  aCarregar: boolean
  sessao: Sessao | null
  sair: () => Promise<void>
}

const Contexto = createContext<EstadoSessao | null>(null)

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [aCarregar, setACarregar] = useState(true)
  const [sessao, setSessao] = useState<Sessao | null>(null)
  const qc = useQueryClient()

  useEffect(() => {
    let vivo = true
    void backend.auth.sessao().then((s) => {
      if (!vivo) return
      setSessao(s)
      setACarregar(false)
    })
    const cancelar = backend.auth.aoMudar((s) => {
      setSessao(s)
      if (!s) qc.clear()
    })
    return () => {
      vivo = false
      cancelar()
    }
  }, [qc])

  return <Contexto.Provider value={{ aCarregar, sessao, sair: () => backend.auth.sair() }}>{children}</Contexto.Provider>
}

export function useSessao(): EstadoSessao {
  const c = useContext(Contexto)
  if (!c) throw new Error('useSessao fora do SessaoProvider')
  return c
}
