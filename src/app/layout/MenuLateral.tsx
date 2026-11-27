import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useQuery } from '@tanstack/react-query'
import { CaretLeftIcon, FolderOpenIcon, GearSixIcon, SignOutIcon, StackIcon, TagIcon, TruckIcon } from '@phosphor-icons/react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import logoBranco from '@/assets/brand/logo-branco.webp'
import simboloBranco from '@/assets/brand/simbolo-branco.webp'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useSessao } from '@/modules/auth'
import { backend } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { useIndicador } from '@/shared/ui/useIndicador'
import { LARGURA_MENU, useMenuLateral } from './estadoMenu'

const ITENS = [
  { rota: '/projetos', rotulo: 'Projetos', Icone: FolderOpenIcon },
  { rota: '/precos', rotulo: 'Base de preços', Icone: TagIcon },
  { rota: '/composicoes', rotulo: 'Composições', Icone: StackIcon, contador: 'composicoes' as const },
  { rota: '/fornecedores', rotulo: 'Fornecedores', Icone: TruckIcon },
  { rota: '/definicoes', rotulo: 'Definições', Icone: GearSixIcon },
]

/** Transição comum a tudo o que muda quando o menu recolhe (largura, rótulos, logótipo). */
const TRANSICAO = 'duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none'

/** Contagem de composições por confirmar: distintivo no menu (PRD T12). */
function useComposicoesPorConfirmar() {
  return useQuery({
    queryKey: ['composicoes_resumo', 'contagem-por-confirmar'],
    queryFn: async () => (await backend.selecionar('composicoes_resumo', { filtros: [['estado', 'eq', 'por_confirmar']], intervalo: [0, 0] })).total,
  })
}

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/)
  return `${p[0]?.[0] ?? ''}${p.length > 1 ? p[p.length - 1][0] : ''}`.toUpperCase()
}

/** Dica ao lado do item, só quando o menu está recolhido (os nomes não estão à vista). */
function DicaRecolhido({ texto, ativa, children }: { texto: string; ativa: boolean; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {ativa && <TooltipContent side="right">{texto}</TooltipContent>}
    </Tooltip>
  )
}

/** Atalho de teclado: Ctrl+B (ou Cmd+B) recolhe e expande o menu. */
function useAtalhoMenu(alternar: () => void, fecharSobreposto: () => void) {
  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        alternar()
      } else if (e.key === 'Escape') {
        fecharSobreposto()
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [alternar, fecharSobreposto])
}

/**
 * Menu lateral fixo (PRD 3), recolhível. Em ecrã largo empurra a área de trabalho e a escolha
 * fica guardada; abaixo de 1280 px fica em trilho de ícones e, ao expandir, abre por cima.
 * Os ícones não mudam de sítio entre os dois estados: só os nomes aparecem e desaparecem.
 */
export function MenuLateral() {
  const { sessao, sair } = useSessao()
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const { data: porConfirmar } = useComposicoesPorConfirmar()
  const { expandido, sobreposto, alternar, fecharSobreposto } = useMenuLateral()
  const ativo = ITENS.findIndex((i) => pathname === i.rota || pathname.startsWith(`${i.rota}/`))
  const indicador = useIndicador(ativo, 'y')

  useAtalhoMenu(alternar, fecharSobreposto)
  // Ao navegar, o menu aberto por cima do conteúdo fecha-se sozinho.
  useEffect(() => fecharSobreposto(), [pathname, fecharSobreposto])

  const rotuloAlternar = expandido ? 'Recolher menu' : 'Expandir menu'

  return (
    <>
      <AnimatePresence>
        {sobreposto && (
          <motion.div
            key="veu"
            aria-hidden
            onClick={fecharSobreposto}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="no-print fixed inset-0 z-30 bg-[#2c302d]/30"
          />
        )}
      </AnimatePresence>

      <aside
        style={{ width: expandido ? LARGURA_MENU.expandido : LARGURA_MENU.recolhido }}
        className={cn(
          'no-print fixed inset-y-0 left-0 z-40 bg-sidebar text-sidebar-foreground transition-[width,box-shadow]',
          TRANSICAO,
          sobreposto && 'shadow-[10px_0_40px_rgba(20,24,21,0.32)]',
        )}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={alternar}
              aria-label={rotuloAlternar}
              aria-expanded={expandido}
              className="absolute top-[42px] -right-3 z-10 grid size-6 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-soft transition-[color,transform,box-shadow] duration-200 outline-none hover:scale-110 hover:text-foreground hover:shadow-pop focus-visible:ring-2 focus-visible:ring-sage-500/50 active:scale-95"
            >
              <CaretLeftIcon weight="bold" className={cn('size-3 transition-transform', TRANSICAO, !expandido && 'rotate-180')} />
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {rotuloAlternar} <kbd className="ml-1 rounded border border-white/20 px-1 font-sans text-[10.5px] opacity-80">Ctrl+B</kbd>
          </TooltipContent>
        </Tooltip>

        <div className="relative flex h-full flex-col overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(90%_70%_at_0%_0%,rgba(148,123,78,0.16),transparent_70%)]" />

          <div className="relative h-[124px] shrink-0">
            <NavLink
              to="/projetos"
              aria-label="Pilar Campos, ir para projetos"
              className="absolute inset-x-3 top-4 bottom-4 block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            >
              <img
                src={logoBranco}
                alt=""
                width={558}
                height={297}
                fetchPriority="high"
                className={cn(
                  'absolute top-2 left-3 w-[148px] max-w-none transition-[opacity,transform]',
                  TRANSICAO,
                  expandido ? 'opacity-100' : '-translate-x-2 opacity-0',
                )}
              />
              <img
                src={simboloBranco}
                alt=""
                className={cn(
                  'absolute top-1/2 left-6 h-14 w-auto max-w-none -translate-x-1/2 -translate-y-1/2 transition-[opacity,transform]',
                  TRANSICAO,
                  expandido ? 'scale-90 opacity-0' : 'opacity-100',
                )}
              />
            </NavLink>
          </div>

          <nav aria-label="Menu principal" className="relative flex flex-col gap-0.5 px-3">
            <motion.span aria-hidden style={indicador.estilo} className="absolute inset-x-3 top-0 rounded-lg bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
              <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-bronze-300" />
            </motion.span>
            {ITENS.map(({ rota, rotulo, Icone, contador }, i) => {
              const contagem = contador ? porConfirmar : undefined
              return (
                <DicaRecolhido key={rota} ativa={!expandido} texto={contagem ? `${rotulo} · ${contagem} por confirmar` : rotulo}>
                  <NavLink
                    ref={indicador.registar(i)}
                    to={rota}
                    aria-label={contagem ? `${rotulo}, ${contagem} por confirmar` : rotulo}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex h-10 items-center gap-3 rounded-lg pr-3 pl-[15px] text-[14px] font-medium whitespace-nowrap transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-white/30',
                        isActive ? 'text-white' : 'text-sidebar-muted hover:bg-white/[0.04] hover:text-white',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icone weight={isActive ? 'fill' : 'regular'} className="relative size-[18px] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                        <span className={cn('relative flex-1 truncate transition-opacity', TRANSICAO, !expandido && 'opacity-0')}>{rotulo}</span>
                        {!!contagem && (
                          <motion.span
                            key={contagem}
                            initial={{ scale: 0.6 }}
                            animate={{ scale: 1 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                            aria-hidden
                            className={cn(
                              'absolute min-w-[18px] rounded-full bg-warn-bg px-1 text-center text-[10.5px] leading-[18px] font-semibold text-warn tabular transition-[top,left]',
                              TRANSICAO,
                              expandido ? 'top-[11px] left-[190px]' : 'top-0.5 left-[30px]',
                            )}
                          >
                            {contagem}
                          </motion.span>
                        )}
                      </>
                    )}
                  </NavLink>
                </DicaRecolhido>
              )
            })}
          </nav>

          <div className="relative mt-auto border-t border-sidebar-border px-3 pt-3 pb-4">
            {backend.demonstracao && (
              <div className={cn('grid transition-[grid-template-rows,opacity]', TRANSICAO, expandido ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                <div className="overflow-hidden">
                  <p className="mx-3 mb-3 w-[196px] rounded-md bg-white/[0.05] px-2.5 py-1.5 text-[11px] leading-snug text-sidebar-muted">Modo de demonstração, dados fictícios</p>
                </div>
              </div>
            )}
            <DicaRecolhido ativa={!expandido} texto={`${sessao?.nome ?? ''} · ${sessao?.email ?? ''}`}>
              <div className="flex items-center gap-3 rounded-lg py-2 pr-3 pl-1.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sage-500/35 font-display text-[13px] font-semibold text-white ring-1 ring-white/10">
                  {iniciais(sessao?.nome ?? '')}
                </span>
                <div className={cn('min-w-0 flex-1 transition-opacity', TRANSICAO, !expandido && 'opacity-0')}>
                  <p className="truncate text-[13.5px] font-medium whitespace-nowrap text-white">{sessao?.nome}</p>
                  <p className="truncate text-[11.5px] whitespace-nowrap text-sidebar-muted">{sessao?.email}</p>
                </div>
              </div>
            </DicaRecolhido>
            <DicaRecolhido ativa={!expandido} texto="Terminar sessão">
              <button
                type="button"
                aria-label="Terminar sessão"
                onClick={async () => {
                  await sair()
                  navegar('/entrar', { replace: true })
                }}
                className="mt-1 flex h-9 w-full items-center gap-3 rounded-lg pr-3 pl-[15px] text-[13.5px] whitespace-nowrap text-sidebar-muted transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:ring-2 focus-visible:ring-white/30 focus-visible:outline-none active:scale-[0.98]"
              >
                <SignOutIcon className="size-[18px] shrink-0" />
                <span className={cn('transition-opacity', TRANSICAO, !expandido && 'opacity-0')}>Terminar sessão</span>
              </button>
            </DicaRecolhido>
          </div>
        </div>
      </aside>
    </>
  )
}
