import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CheckIcon, CircleNotchIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatNumero, parseNumero } from '@/shared/lib/format'

type EstadoGravacao = 'parado' | 'a_guardar' | 'guardado' | 'erro'

/** Indicador discreto de gravação (PRD 2.11). */
export function IndicadorGravacao({ estado, erro, className }: { estado: EstadoGravacao; erro?: string | null; className?: string }) {
  return (
    <span className={cn('pointer-events-none inline-grid size-4 place-items-center', className)} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        {estado === 'a_guardar' && (
          <motion.span key="a" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} title="A guardar">
            <CircleNotchIcon className="size-3.5 animate-spin text-muted-foreground" />
            <span className="sr-only">A guardar</span>
          </motion.span>
        )}
        {estado === 'guardado' && (
          <motion.span key="g" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }} title="Guardado">
            <CheckIcon weight="bold" className="size-3.5 text-ok" />
            <span className="sr-only">Guardado</span>
          </motion.span>
        )}
        {estado === 'erro' && (
          <motion.span key="e" initial={{ opacity: 0, x: -2 }} animate={{ opacity: 1, x: [0, -2, 2, 0] }} exit={{ opacity: 0 }} title={erro ?? 'Não guardado'}>
            <WarningCircleIcon weight="fill" className="pointer-events-auto size-4 text-danger" />
            <span className="sr-only">{erro ?? 'Não guardado'}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}

interface EdicaoProps<T extends string | number | null> {
  valor: T
  /** Grava ao sair do campo. Deve lançar erro se não gravar. */
  aoGuardar: (novo: T) => Promise<unknown>
  tipo?: 'texto' | 'numero'
  casas?: number
  placeholder?: string
  desativado?: boolean
  className?: string
  classeTexto?: string
  rotulo: string
  /** Mostra uma marca de atenção quando vazio (ex.: quantidade em falta). */
  realcarVazio?: boolean
  formatar?: (v: T) => string
}

/**
 * Célula editável: parece texto, vira campo no foco, grava ao sair (Enter grava, Esc cancela).
 * Mostra "A guardar", depois um visto, ou um aviso com a mensagem de erro.
 */
export function EdicaoEmLinha<T extends string | number | null>({
  valor,
  aoGuardar,
  tipo = 'texto',
  casas = 3,
  placeholder,
  desativado,
  className,
  classeTexto,
  rotulo,
  realcarVazio,
  formatar,
}: EdicaoProps<T>) {
  const paraTexto = (v: T) => (v === null || v === undefined ? '' : tipo === 'numero' ? formatNumero(v as number, casas, 0) : String(v))
  const [texto, setTexto] = useState(paraTexto(valor))
  const [estado, setEstado] = useState<EstadoGravacao>('parado')
  const [erro, setErro] = useState<string | null>(null)
  const [foco, setFoco] = useState(false)
  const cancelar = useRef(false)
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    if (!foco && estado !== 'a_guardar') setTexto(paraTexto(valor))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor])

  useEffect(() => () => clearTimeout(temporizador.current), [])

  async function guardar() {
    setFoco(false)
    if (cancelar.current) {
      cancelar.current = false
      setTexto(paraTexto(valor))
      return
    }
    const novo = (tipo === 'numero' ? parseNumero(texto) : texto.trim()) as T
    const atual = tipo === 'numero' ? valor : ((valor ?? '') as string).toString().trim()
    if (novo === atual || (tipo === 'texto' && novo === '' && (valor === null || valor === ''))) {
      setTexto(paraTexto(valor))
      return
    }
    if (tipo === 'numero' && texto.trim() !== '' && novo === null) {
      setEstado('erro')
      setErro('Número inválido. Use vírgula para as casas decimais.')
      return
    }
    setEstado('a_guardar')
    setErro(null)
    try {
      await aoGuardar(novo)
      setEstado('guardado')
      clearTimeout(temporizador.current)
      temporizador.current = setTimeout(() => setEstado('parado'), 1600)
    } catch (e) {
      setEstado('erro')
      setErro(mensagemDeErro(e, 'Não foi possível guardar.'))
      setTexto(paraTexto(valor))
    }
  }

  function teclas(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') e.currentTarget.blur()
    if (e.key === 'Escape') {
      cancelar.current = true
      e.currentTarget.blur()
    }
  }

  const vazio = texto === ''
  return (
    <div className={cn('group/edicao relative flex items-center gap-1', className)}>
      <input
        aria-label={rotulo}
        value={foco || !formatar ? texto : formatar(valor)}
        placeholder={placeholder}
        disabled={desativado}
        inputMode={tipo === 'numero' ? 'decimal' : undefined}
        onFocus={(e) => {
          setFoco(true)
          setTexto(paraTexto(valor))
          requestAnimationFrame(() => e.target.select())
        }}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardar}
        onKeyDown={teclas}
        className={cn(
          'h-8 w-full min-w-0 rounded-md border border-transparent bg-transparent px-2 text-sm outline-none transition-[background-color,border-color,box-shadow] duration-150',
          'hover:border-border hover:bg-card focus:border-sage-500 focus:bg-card focus:shadow-[0_0_0_3px] focus:shadow-sage-500/15',
          'disabled:cursor-default disabled:hover:border-transparent disabled:hover:bg-transparent',
          tipo === 'numero' && 'text-right tabular',
          realcarVazio && vazio && !foco && 'border-dashed border-warn-border bg-warn-bg/60 placeholder:text-warn',
          estado === 'erro' && 'border-danger-border',
          classeTexto,
        )}
      />
      <IndicadorGravacao estado={estado} erro={erro} className={cn('shrink-0', tipo === 'numero' ? 'order-first' : '')} />
    </div>
  )
}
