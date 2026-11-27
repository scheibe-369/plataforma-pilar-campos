import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { FileXIcon } from '@phosphor-icons/react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/shared/lib/cn'
import { desenharPaginaPdf } from '@/shared/lib/pilar-utils'
import { descarregarFicheiro } from '../api'

/**
 * Desenha uma página de PDF (pdf.js no browser). Só carrega quando entra no ecrã,
 * para uma planta de 30 folhas não pedir 30 ficheiros de uma vez.
 */
export function MiniaturaPdf({
  caminho,
  largura,
  pagina = 1,
  className,
  imediato = false,
  rotulo,
}: {
  caminho: string
  largura: number
  pagina?: number
  className?: string
  imediato?: boolean
  rotulo?: string
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [visivel, setVisivel] = useState(imediato)
  const [estado, setEstado] = useState<'a_carregar' | 'pronto' | 'erro'>('a_carregar')

  useEffect(() => {
    if (visivel || !caixa.current) return
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setVisivel(true)
          obs.disconnect()
        }
      },
      { rootMargin: '200px' },
    )
    obs.observe(caixa.current)
    return () => obs.disconnect()
  }, [visivel])

  useEffect(() => {
    if (!visivel || !canvas.current) return
    let vivo = true
    setEstado('a_carregar')
    descarregarFicheiro(caminho)
      .then((blob) => (vivo && canvas.current ? desenharPaginaPdf(blob, canvas.current, largura, pagina) : 0))
      .then(() => vivo && setEstado('pronto'))
      .catch(() => vivo && setEstado('erro'))
    return () => {
      vivo = false
    }
  }, [visivel, caminho, largura, pagina])

  const altura = Math.round(largura * 0.707)
  return (
    <div ref={caixa} className={cn('relative overflow-hidden rounded-md bg-white', className)} style={{ width: largura, minHeight: estado === 'pronto' ? undefined : altura }}>
      {estado === 'a_carregar' && <Skeleton className="absolute inset-0 rounded-md" />}
      {estado === 'erro' && (
        <div className="absolute inset-0 grid place-items-center bg-muted text-muted-foreground" role="img" aria-label="Não foi possível mostrar a folha">
          <FileXIcon className="size-6" />
        </div>
      )}
      <motion.canvas
        ref={canvas}
        aria-label={rotulo}
        role="img"
        initial={{ opacity: 0 }}
        animate={{ opacity: estado === 'pronto' ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        className="block"
      />
    </div>
  )
}
