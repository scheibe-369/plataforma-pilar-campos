import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { mola } from './motion'

/**
 * Indicador deslizante (item ativo de um menu, separador ou filtro).
 * Mede o item ativo em relação ao próprio grupo e anima só ao longo de um eixo, por isso não
 * salta na diagonal quando o conteúdo acima muda de altura (o que acontecia com `layoutId`,
 * que anima em coordenadas da página). O grupo tem de ter `position: relative`.
 */
export function useIndicador(indice: number, eixo: 'x' | 'y' = 'x') {
  const itens = useRef<(HTMLElement | null)[]>([])
  const refs = useRef(new Map<number, (el: HTMLElement | null) => void>())
  const atual = useRef<{ el: HTMLElement | null; ro?: ResizeObserver }>({ el: null })
  const posicao = useMotionValue(0)
  const tamanho = useMotionValue(0)
  const opacidade = useMotionValue(0)
  const reduzir = useReducedMotion()

  // Corre a cada render mas só mede quando o item ativo muda (outro índice ou o item montou agora).
  useLayoutEffect(() => {
    const el = indice >= 0 ? (itens.current[indice] ?? null) : null
    if (el === atual.current.el) return
    atual.current.ro?.disconnect()
    atual.current.ro = undefined
    atual.current.el = el
    if (!el) {
      opacidade.set(0)
      return
    }
    const medir = () => {
      const p = eixo === 'x' ? el.offsetLeft : el.offsetTop
      const t = eixo === 'x' ? el.offsetWidth : el.offsetHeight
      // Primeira medição (ou movimento reduzido): coloca sem animar.
      if (opacidade.get() === 0 || reduzir) {
        posicao.set(p)
        tamanho.set(t)
        opacidade.set(1)
        return
      }
      animate(posicao, p, mola)
      animate(tamanho, t, mola)
    }
    medir()
    // O item pode mudar de tamanho depois (contagens que chegam, menu que recolhe).
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    atual.current.ro = ro
  })

  useEffect(() => {
    const a = atual.current
    return () => a.ro?.disconnect()
  }, [])

  /** Ref estável por índice (não volta a ligar a cada render). */
  const registar = useCallback((i: number) => {
    let cb = refs.current.get(i)
    if (!cb) {
      cb = (el) => {
        itens.current[i] = el
      }
      refs.current.set(i, cb)
    }
    return cb
  }, [])

  const estilo = eixo === 'x' ? { x: posicao, width: tamanho, opacity: opacidade } : { y: posicao, height: tamanho, opacity: opacidade }
  return { registar, estilo }
}
