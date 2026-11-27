import { useEffect, useRef, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import { CheckIcon, InfoIcon, WarehouseIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import type { Definicoes } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatNumero, parseNumero } from '@/shared/lib/format'
import { Aviso, Campo, Cartao, CartaoCabecalho } from '@/shared/ui/Layout'
import { useArmazens, useGuardarDefinicoes } from '../api'
import { AvisoSairSemGuardar, CampoNumero, RodapeFormulario } from './comum'

interface FormValores {
  margem: string
  iva: string
  dias: string
  horas: string
  armazens: string[]
}

function doRegisto(d: Definicoes): FormValores {
  return {
    margem: formatNumero(d.margem_padrao_pct, 2, 0),
    iva: formatNumero(d.iva_padrao_pct, 2, 0),
    dias: formatNumero(d.dias_preco_antigo, 0),
    horas: formatNumero(d.horas_dia, 2, 0),
    armazens: [...(d.armazens_stock ?? [])].sort(),
  }
}

function iguais(a: FormValores, b: FormValores) {
  return (
    parseNumero(a.margem) === parseNumero(b.margem) &&
    parseNumero(a.iva) === parseNumero(b.iva) &&
    parseNumero(a.dias) === parseNumero(b.dias) &&
    parseNumero(a.horas) === parseNumero(b.horas) &&
    a.armazens.length === b.armazens.length &&
    a.armazens.every((x, i) => x === b.armazens[i])
  )
}

/** Validação local antes de enviar (o backend valida de novo). */
function validar(f: FormValores) {
  const e: Partial<Record<keyof FormValores, string>> = {}
  const margem = parseNumero(f.margem)
  const iva = parseNumero(f.iva)
  const dias = parseNumero(f.dias)
  const horas = parseNumero(f.horas)
  if (margem === null || margem < 0 || margem > 300) e.margem = 'Indique uma margem entre 0% e 300%.'
  if (iva === null || iva < 0 || iva > 100) e.iva = 'Indique um IVA entre 0% e 100%.'
  if (dias === null || !Number.isInteger(dias) || dias < 1) e.dias = 'Indique um número inteiro de dias, a partir de 1.'
  if (horas === null || horas <= 0 || horas > 24) e.horas = 'Indique entre 1 e 24 horas.'
  if (!f.armazens.length) e.armazens = 'Escolha pelo menos um armazém.'
  return { erros: e, valores: { margem, iva, dias, horas } }
}

/** Secção 2 · Valores por omissão. */
export function SeccaoValores({ definicoes, aCarregar }: { definicoes: Definicoes | null; aCarregar: boolean }) {
  const guardar = useGuardarDefinicoes()
  const armazens = useArmazens()
  const [form, setForm] = useState<FormValores | null>(null)
  const [tentou, setTentou] = useState(false)
  const original = definicoes ? doRegisto(definicoes) : null
  const sujo = !!form && !!original && !iguais(form, original)
  const sujoRef = useRef(sujo)
  sujoRef.current = sujo

  useEffect(() => {
    if (definicoes && !sujoRef.current) setForm(doRegisto(definicoes))
  }, [definicoes])

  const v = form ? validar(form) : null
  const erros = tentou && v ? v.erros : {}

  async function submeter(e: FormEvent) {
    e.preventDefault()
    setTentou(true)
    if (!definicoes || !form || !v || Object.keys(v.erros).length) return
    try {
      await guardar.mutateAsync({
        id: definicoes.id,
        alteracoes: {
          margem_padrao_pct: v.valores.margem!,
          iva_padrao_pct: v.valores.iva!,
          dias_preco_antigo: v.valores.dias!,
          horas_dia: v.valores.horas!,
          armazens_stock: form.armazens,
        },
      })
      sujoRef.current = false
      setTentou(false)
      toast.success('Valores por omissão guardados')
    } catch (err) {
      toastErro(err)
    }
  }

  const disponiveis = [...new Set([...(armazens.data ?? []), ...(form?.armazens ?? [])])].sort((a, b) => a.localeCompare(b, 'pt'))

  function alternarArmazem(a: string) {
    setForm((f) => {
      if (!f) return f
      const tem = f.armazens.includes(a)
      return { ...f, armazens: (tem ? f.armazens.filter((x) => x !== a) : [...f.armazens, a]).sort() }
    })
  }

  return (
    <Cartao id="valores" className="scroll-mt-6">
      <CartaoCabecalho titulo="Valores por omissão" descricao="Valores iniciais de cada orçamento, projeto e cálculo de stock." />
      {aCarregar || !form ? (
        <div className="grid grid-cols-4 gap-4 p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : (
        <form onSubmit={submeter} noValidate>
          <div className="flex flex-col gap-5 p-5">
            <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-2">
              <Campo rotulo="Margem" htmlFor="val-margem" erro={erros.margem}>
                <CampoNumero id="val-margem" valor={form.margem} aoMudar={(x) => setForm({ ...form, margem: x })} sufixo="%" invalido={!!erros.margem} />
              </Campo>
              <Campo rotulo="IVA" htmlFor="val-iva" erro={erros.iva}>
                <CampoNumero id="val-iva" valor={form.iva} aoMudar={(x) => setForm({ ...form, iva: x })} sufixo="%" invalido={!!erros.iva} />
              </Campo>
              <Campo rotulo="Preço antigo depois de" htmlFor="val-dias" erro={erros.dias}>
                <CampoNumero id="val-dias" valor={form.dias} aoMudar={(x) => setForm({ ...form, dias: x })} sufixo="dias" invalido={!!erros.dias} />
              </Campo>
              <Campo rotulo="Horas de trabalho por dia" htmlFor="val-horas" erro={erros.horas}>
                <CampoNumero id="val-horas" valor={form.horas} aoMudar={(x) => setForm({ ...form, horas: x })} sufixo="h" invalido={!!erros.horas} />
              </Campo>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-foreground">Armazéns a considerar no stock</span>
              <p className="-mt-1 text-xs text-muted-foreground">Só o stock destes armazéns é abatido na lista de compras.</p>
              {armazens.isPending ? (
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-44" />
                  <Skeleton className="h-9 w-44" />
                </div>
              ) : (
                <div role="group" aria-label="Armazéns a considerar" className="flex flex-wrap gap-2">
                  {disponiveis.map((a) => {
                    const ativo = form.armazens.includes(a)
                    return (
                      <motion.button
                        key={a}
                        type="button"
                        role="checkbox"
                        aria-checked={ativo}
                        onClick={() => alternarArmazem(a)}
                        whileTap={{ scale: 0.96 }}
                        className={cn(
                          'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm transition-[background-color,border-color,color] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40',
                          ativo ? 'border-sage-500 bg-sage-50 text-sage-700' : 'bg-card text-muted-foreground hover:border-sage-500/40 hover:text-foreground',
                        )}
                      >
                        <span
                          className={cn(
                            'grid size-4 place-items-center rounded-[4px] border transition-colors',
                            ativo ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
                          )}
                        >
                          {ativo && <CheckIcon weight="bold" className="size-3" />}
                        </span>
                        <WarehouseIcon className="size-4" />
                        {a}
                      </motion.button>
                    )
                  })}
                  {!disponiveis.length && <p className="text-sm text-muted-foreground">Ainda não há stock sincronizado do Odoo.</p>}
                </div>
              )}
              {erros.armazens && <p className="text-xs font-medium text-danger">{erros.armazens}</p>}
            </div>

            <Aviso tom="neutral" icone={<InfoIcon />}>
              A margem e o IVA aplicam-se aos orçamentos novos e as horas por dia aos projetos novos: os já criados não mudam. O prazo de preço antigo e os armazéns contam logo a partir de agora.
            </Aviso>
          </div>
          <RodapeFormulario sujo={sujo} aGuardar={guardar.isPending} aoRepor={() => definicoes && setForm(doRegisto(definicoes))} />
          <AvisoSairSemGuardar sujo={sujo} />
        </form>
      )}
    </Cartao>
  )
}
