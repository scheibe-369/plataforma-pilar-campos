import { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/shared/lib/cn'
import { mensagemDeErro } from '@/shared/lib/erros'
import { formatNumero, parseNumero } from '@/shared/lib/format'
import { IndicadorGravacao } from '@/shared/ui/EdicaoEmLinha'

type Estado = 'parado' | 'a_guardar' | 'guardado' | 'erro'

function useGravacao() {
  const [estado, setEstado] = useState<Estado>('parado')
  const [erro, setErro] = useState<string | null>(null)
  async function correr(fn: () => Promise<unknown>) {
    setEstado('a_guardar')
    setErro(null)
    try {
      await fn()
      setEstado('guardado')
      setTimeout(() => setEstado((e) => (e === 'guardado' ? 'parado' : e)), 1600)
      return true
    } catch (e) {
      setEstado('erro')
      setErro(mensagemDeErro(e, 'Não foi possível guardar.'))
      return false
    }
  }
  return { estado, erro, correr }
}

/**
 * Percentagem editável com aspeto de campo (margem, IVA). Grava ao sair do campo.
 * `permitirVazio`: o vazio grava null (ex.: margem do capítulo vazia usa a geral).
 */
export function CampoPercentagem({
  valor,
  aoGuardar,
  rotulo,
  desativado,
  placeholder,
  permitirVazio = false,
  compacto = false,
  id,
}: {
  valor: number | null
  aoGuardar: (v: number | null) => Promise<unknown>
  rotulo: string
  desativado?: boolean
  placeholder?: string
  permitirVazio?: boolean
  compacto?: boolean
  id?: string
}) {
  const texto0 = valor === null ? '' : formatNumero(valor, 2, 0)
  const [texto, setTexto] = useState(texto0)
  const [foco, setFoco] = useState(false)
  const g = useGravacao()

  useEffect(() => {
    if (!foco) setTexto(texto0)
  }, [texto0, foco])

  async function sair() {
    setFoco(false)
    const novo = texto.trim() === '' ? null : parseNumero(texto)
    if (texto.trim() !== '' && novo === null) {
      setTexto(texto0)
      return
    }
    if (novo === valor) return
    if (novo === null && !permitirVazio) {
      setTexto(texto0)
      return
    }
    const ok = await g.correr(() => aoGuardar(novo))
    if (!ok) setTexto(texto0)
  }

  return (
    <div className="flex items-center gap-1.5">
      <div className="relative">
        <Input
          id={id}
          aria-label={rotulo}
          inputMode="decimal"
          value={texto}
          placeholder={placeholder}
          disabled={desativado}
          onFocus={(e) => {
            setFoco(true)
            requestAnimationFrame(() => e.target.select())
          }}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={sair}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setTexto(texto0)
              e.currentTarget.blur()
            }
          }}
          className={cn('pr-7 text-right tabular', compacto ? 'h-7 w-[76px] text-[13px]' : 'w-[110px]', g.estado === 'erro' && 'border-danger-border')}
        />
        <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[13px] text-muted-foreground">%</span>
      </div>
      <IndicadorGravacao estado={g.estado} erro={g.erro} />
    </div>
  )
}

/** Texto longo editável (condições da proposta). Grava ao sair do campo. */
export function CampoTextoGuardar({
  valor,
  aoGuardar,
  rotulo,
  desativado,
  id,
  linhas = 5,
}: {
  valor: string
  aoGuardar: (v: string) => Promise<unknown>
  rotulo: string
  desativado?: boolean
  id?: string
  linhas?: number
}) {
  const [texto, setTexto] = useState(valor)
  const [foco, setFoco] = useState(false)
  const g = useGravacao()

  useEffect(() => {
    if (!foco) setTexto(valor)
  }, [valor, foco])

  return (
    <div className="relative">
      <Textarea
        id={id}
        aria-label={rotulo}
        value={texto}
        disabled={desativado}
        rows={linhas}
        onFocus={() => setFoco(true)}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={async () => {
          setFoco(false)
          if (texto === valor) return
          const ok = await g.correr(() => aoGuardar(texto))
          if (!ok) setTexto(valor)
        }}
        className="field-sizing-fixed resize-y pr-8"
      />
      <IndicadorGravacao estado={g.estado} erro={g.erro} className="absolute top-2.5 right-2.5" />
    </div>
  )
}
