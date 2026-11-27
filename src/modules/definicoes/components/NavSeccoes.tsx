import type { ComponentType } from 'react'
import { motion } from 'motion/react'
import { NavLink } from 'react-router'
import { cn } from '@/shared/lib/cn'
import { useIndicador } from '@/shared/ui/useIndicador'

export interface SeccaoNav {
  id: string
  rotulo: string
  descricao: string
  Icone: ComponentType<{ className?: string; weight?: 'regular' | 'fill' }>
}

/**
 * Sub-navegação das Definições: uma secção por ecrã, cada uma com endereço próprio
 * (`/definicoes/bc3`), para ligar diretamente de outros ecrãs. Fica fixa ao rolar.
 */
export function NavSeccoes({ seccoes, ativa }: { seccoes: SeccaoNav[]; ativa: string }) {
  const indicador = useIndicador(
    seccoes.findIndex((s) => s.id === ativa),
    'y',
  )

  return (
    <nav aria-label="Secções das definições" className="sticky top-7 flex flex-col gap-0.5 self-start">
      <motion.span aria-hidden style={indicador.estilo} className="absolute inset-x-0 top-0 rounded-lg border bg-card shadow-soft">
        <span className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full bg-bronze-500" />
      </motion.span>
      {seccoes.map(({ id, rotulo, descricao, Icone }, i) => {
        const atual = ativa === id
        return (
          <NavLink
            key={id}
            ref={indicador.registar(i)}
            to={`/definicoes/${id}`}
            className={cn(
              'group relative flex items-start gap-2.5 rounded-lg px-3 py-2.5 transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40',
              atual ? 'text-foreground' : 'text-muted-foreground hover:bg-sage-50/70 hover:text-foreground',
            )}
          >
            <Icone weight={atual ? 'fill' : 'regular'} className={cn('relative mt-0.5 size-4 shrink-0', atual && 'text-sage-700')} />
            <span className="relative min-w-0">
              <span className="block truncate text-[13.5px] font-medium">{rotulo}</span>
              <span className="block truncate text-[12px] text-muted-foreground">{descricao}</span>
            </span>
          </NavLink>
        )
      })}
    </nav>
  )
}
