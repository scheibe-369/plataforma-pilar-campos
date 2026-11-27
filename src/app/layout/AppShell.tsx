import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Outlet, useLocation, useNavigation } from 'react-router'
import { GuardaSessao } from '@/modules/auth'
import { ObservadorTarefas } from '@/modules/tarefas'
import { EASE_OUT } from '@/shared/ui/motion'
import { precarregarPaginas } from '../paginas'
import { useMenuLateral } from './estadoMenu'
import { MenuLateral } from './MenuLateral'

/**
 * Chave de transição da área de trabalho. Dentro de um projeto e nas Definições, a troca de
 * separador ou secção anima dentro do próprio ecrã (o cabeçalho e a navegação ficam parados).
 */
function chaveDaRota(caminho: string) {
  const projeto = caminho.match(/^\/projetos\/(?!novo)([^/]+)/)
  if (projeto) return `/projetos/${projeto[1]}`
  if (caminho.startsWith('/definicoes')) return '/definicoes'
  return caminho
}

/** Barra fina no topo enquanto o ecrã seguinte carrega (feedback de navegação). */
function ProgressoNavegacao() {
  const a = useNavigation().state === 'loading'
  return (
    <AnimatePresence>
      {a && (
        <motion.div
          className="no-print fixed inset-x-0 top-0 z-50 h-[2.5px] origin-left bg-bronze-500"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 0.85, transition: { duration: 2.4, ease: [0.16, 1, 0.3, 1] } }}
          exit={{ scaleX: 1, opacity: 0, transition: { duration: 0.25 } }}
        />
      )}
    </AnimatePresence>
  )
}

export function AppShell() {
  const local = useLocation()
  const chave = chaveDaRota(local.pathname)
  const { reserva } = useMenuLateral()

  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo({ top: 0 })
  }, [chave])

  // Depois de entrar, o código dos outros ecrãs desce em segundo plano: a navegação fica imediata.
  useEffect(() => precarregarPaginas(), [])

  return (
    <GuardaSessao>
      <ProgressoNavegacao />
      <MenuLateral />
      <ObservadorTarefas />
      <main
        style={{ paddingLeft: reserva }}
        className="min-h-[100dvh] transition-[padding-left] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none print:!pl-0"
      >
        <motion.div
          key={chave}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="mx-auto w-full max-w-[1480px] px-6 pt-7 pb-16 xl:px-8 print:max-w-none print:p-0"
        >
          <Outlet />
        </motion.div>
      </main>
    </GuardaSessao>
  )
}
