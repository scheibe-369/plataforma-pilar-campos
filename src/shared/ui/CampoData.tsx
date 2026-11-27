import { useEffect, useRef, useState } from 'react'
import { CalendarBlankIcon, XIcon } from '@phosphor-icons/react'
import { Input } from '@/components/ui/input'
import { cn } from '@/shared/lib/cn'
import { formatData } from '@/shared/lib/format'

/** Converte `dd/mm/aaaa` em `aaaa-mm-dd`; devolve null se incompleta ou inválida. */
export function paraIso(texto: string): string | null {
  const m = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!m) return null
  const [, d, mes, a] = m
  const iso = `${a}-${mes}-${d}`
  const data = new Date(`${iso}T00:00:00Z`)
  return data.getUTCDate() === Number(d) && data.getUTCMonth() + 1 === Number(mes) ? iso : null
}

function mascarar(v: string) {
  const n = v.replace(/\D/g, '').slice(0, 8)
  if (n.length <= 2) return n
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`
}

/**
 * Campo de data sempre em `dd/mm/aaaa` (PRD 2.4), com calendário do sistema no ícone.
 * `aoMudar` recebe `aaaa-mm-dd` ou null.
 */
export function CampoData({
  id,
  valor,
  aoMudar,
  aoSair,
  className,
  invalido,
  desativado,
  rotulo,
}: {
  id?: string
  valor: string | null
  aoMudar: (iso: string | null) => void
  aoSair?: (iso: string | null) => void
  className?: string
  invalido?: boolean
  desativado?: boolean
  rotulo?: string
}) {
  const [texto, setTexto] = useState(formatData(valor))
  const nativo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setTexto(formatData(valor))
  }, [valor])

  const malFormada = texto.length > 0 && texto.length === 10 && !paraIso(texto)

  return (
    <div className={cn('relative', className)}>
      <Input
        id={id}
        aria-label={rotulo}
        inputMode="numeric"
        placeholder="dd/mm/aaaa"
        value={texto}
        disabled={desativado}
        aria-invalid={invalido || malFormada || undefined}
        onChange={(e) => {
          const t = mascarar(e.target.value)
          setTexto(t)
          if (t === '') aoMudar(null)
          else {
            const iso = paraIso(t)
            if (iso) aoMudar(iso)
          }
        }}
        onBlur={() => aoSair?.(texto === '' ? null : paraIso(texto))}
        className="pr-16 tabular"
      />
      <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center">
        {texto && !desativado && (
          <button
            type="button"
            aria-label="Limpar data"
            onClick={() => {
              setTexto('')
              aoMudar(null)
              aoSair?.(null)
            }}
            className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <XIcon className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          aria-label="Abrir calendário"
          disabled={desativado}
          onClick={() => nativo.current?.showPicker?.()}
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <CalendarBlankIcon className="size-4" />
        </button>
        <input
          ref={nativo}
          type="date"
          tabIndex={-1}
          aria-hidden
          className="pointer-events-none absolute right-0 bottom-0 size-0 opacity-0"
          value={valor ?? ''}
          onChange={(e) => {
            const iso = e.target.value || null
            setTexto(formatData(iso))
            aoMudar(iso)
            aoSair?.(iso)
          }}
        />
      </div>
    </div>
  )
}
