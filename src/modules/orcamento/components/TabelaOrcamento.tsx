import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CaretRightIcon, ClockCounterClockwiseIcon, EyeSlashIcon, RulerIcon, WarningIcon } from '@phosphor-icons/react'
import { Switch } from '@/components/ui/switch'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ALERTA, unidade, useCapitulos } from '@/modules/referencias'
import type { AlertaLinha, Orcamento, OrcamentoCapitulo, OrcamentoLinha } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { toastErro } from '@/shared/lib/erros'
import { formatKz, formatPct, formatQtd } from '@/shared/lib/format'
import { EASE_OUT } from '@/shared/ui/motion'
import { Tag } from '@/shared/ui/Tag'
import { useDefinirMargemCapitulo } from '../api'
import { linhaPassaFiltro, type FiltroAlerta } from '../utils/alertas'
import { CampoPercentagem } from './CamposGuardar'

function IconeAlerta({ alerta }: { alerta: AlertaLinha }) {
  const a = ALERTA[alerta]
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          aria-label={a.texto}
          className={cn(
            'grid size-6 place-items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sage-500/40',
            a.bloqueia ? 'bg-danger-bg text-danger' : 'bg-neutral-bg text-neutral',
          )}
        >
          {alerta === 'preco_antigo' ? <ClockCounterClockwiseIcon className="size-3.5" /> : <WarningIcon weight="fill" className="size-3.5" />}
        </span>
      </TooltipTrigger>
      <TooltipContent>{a.texto}</TooltipContent>
    </Tooltip>
  )
}

const COLUNAS = (
  <colgroup>
    <col />
    <col className="w-[56px]" />
    <col className="w-[84px]" />
    <col className="w-[124px]" />
    <col className="w-[76px]" />
    <col className="w-[124px]" />
    <col className="w-[140px]" />
    <col className="w-[96px]" />
  </colgroup>
)

/** Tabela por capítulo (PRD T7), com margem do capítulo e "Ocultar na versão do cliente". */
export function TabelaOrcamento({
  orcamento,
  linhas,
  capitulosOrc,
  filtro,
  editavel,
  aoAbrir,
}: {
  orcamento: Orcamento
  linhas: OrcamentoLinha[]
  capitulosOrc: OrcamentoCapitulo[]
  filtro: FiltroAlerta | null
  editavel: boolean
  aoAbrir: (l: OrcamentoLinha) => void
}) {
  const { data: caps } = useCapitulos()
  const margemCap = useDefinirMargemCapitulo()
  const [fechados, setFechados] = useState<Set<string>>(new Set())
  const [aMudarOculto, setAMudarOculto] = useState<string | null>(null)

  const grupos = useMemo(() => {
    const porCap = new Map<string, OrcamentoLinha[]>()
    for (const l of linhas) {
      if (!linhaPassaFiltro(l, filtro)) continue
      const g = porCap.get(l.capitulo_id) ?? []
      g.push(l)
      porCap.set(l.capitulo_id, g)
    }
    return capitulosOrc
      .map((oc) => ({ oc, cap: caps?.find((c) => c.id === oc.capitulo_id), linhas: porCap.get(oc.capitulo_id) ?? [] }))
      .filter((g) => g.linhas.length > 0)
      .sort((a, b) => (a.cap?.ordem ?? 999) - (b.cap?.ordem ?? 999))
  }, [linhas, capitulosOrc, caps, filtro])

  const alternar = (id: string) =>
    setFechados((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })

  if (!grupos.length) {
    return <p className="px-5 py-10 text-center text-sm text-muted-foreground">Nenhuma linha corresponde ao filtro.</p>
  }

  return (
    <div className="divide-y">
      <table className="w-full table-fixed text-sm">
        {COLUNAS}
        <thead className="bg-muted/40">
          <tr className="h-10 text-xs font-medium text-muted-foreground">
            <th className="px-5 text-left font-medium">Descrição</th>
            <th className="px-2 text-left font-medium">Un.</th>
            <th className="px-3 text-right font-medium">Qtd.</th>
            <th className="px-3 text-right font-medium">Custo unit.</th>
            <th className="px-3 text-right font-medium">Margem</th>
            <th className="px-3 text-right font-medium">Preço unit.</th>
            <th className="px-3 text-right font-medium">Total</th>
            <th className="px-3 text-left font-medium">Alertas</th>
          </tr>
        </thead>
      </table>
      {grupos.map(({ oc, cap, linhas: ls }, gi) => {
        const aberto = !fechados.has(oc.capitulo_id)
        return (
          <section key={oc.id} aria-label={cap?.nome}>
            <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2.5', oc.oculto_cliente ? 'bg-neutral-bg/70' : 'bg-sage-50/60')}>
              <button
                type="button"
                onClick={() => alternar(oc.capitulo_id)}
                aria-expanded={aberto}
                className="flex min-w-0 flex-1 items-center gap-2 text-left outline-none focus-visible:underline"
              >
                <motion.span animate={{ rotate: aberto ? 90 : 0 }} transition={{ duration: 0.2 }} className="text-muted-foreground">
                  <CaretRightIcon className="size-3.5" />
                </motion.span>
                <span className="text-xs font-medium text-muted-foreground tabular">{cap?.codigo}</span>
                <span className="truncate font-display text-[14px] font-semibold text-foreground">{cap?.nome ?? 'Capítulo'}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{ls.length === 1 ? '1 linha' : `${ls.length} linhas`}</span>
                {oc.oculto_cliente && (
                  <Tag tom="neutral" icone={<EyeSlashIcon />}>
                    Oculto ao cliente
                  </Tag>
                )}
              </button>
              <div className="flex items-center gap-4 text-[13px] text-muted-foreground">
                <span>
                  Custo <span className="font-medium text-foreground tabular">{formatKz(oc.subtotal_custo)}</span>
                </span>
                <span>
                  Venda <span className="font-medium text-foreground tabular">{formatKz(oc.subtotal_venda)}</span>
                </span>
              </div>
              <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                {editavel ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="cursor-help underline decoration-dotted underline-offset-4">Margem</span>
                    </TooltipTrigger>
                    <TooltipContent>Vazia, usa a margem geral ({formatPct(orcamento.margem_pct)})</TooltipContent>
                  </Tooltip>
                ) : (
                  <span>Margem</span>
                )}
                {editavel ? (
                  <CampoPercentagem
                    compacto
                    permitirVazio
                    rotulo={`Margem do capítulo ${cap?.nome ?? ''}`}
                    valor={oc.margem_pct}
                    placeholder={formatPct(orcamento.margem_pct).replace('%', '')}
                    aoGuardar={(v) => margemCap.mutateAsync({ orcamento_id: orcamento.id, capitulo_id: oc.capitulo_id, margem_pct: v })}
                  />
                ) : (
                  <span className="font-medium text-foreground tabular">{oc.margem_pct === null ? `${formatPct(orcamento.margem_pct)} (geral)` : formatPct(oc.margem_pct)}</span>
                )}
              </div>
              {editavel && (
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
                  <Switch
                    size="sm"
                    checked={oc.oculto_cliente}
                    disabled={aMudarOculto === oc.id}
                    aria-label={`Ocultar ${cap?.nome ?? 'capítulo'} na versão do cliente`}
                    onCheckedChange={async (v) => {
                      setAMudarOculto(oc.id)
                      try {
                        await margemCap.mutateAsync({ orcamento_id: orcamento.id, capitulo_id: oc.capitulo_id, oculto_cliente: v })
                      } catch (e) {
                        toastErro(e)
                      } finally {
                        setAMudarOculto(null)
                      }
                    }}
                  />
                  Ocultar na versão do cliente
                </label>
              )}
            </div>
            <AnimatePresence initial={false}>
              {aberto && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE_OUT }}
                  className="overflow-hidden"
                >
                  <table className="w-full table-fixed text-sm">
                    {COLUNAS}
                    <tbody>
                      {ls.map((l, i) => (
                        <motion.tr
                          key={l.id}
                          initial={gi < 3 && i < 12 ? { opacity: 0, y: 4 } : false}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: Math.min(i, 12) * 0.018, duration: 0.25, ease: EASE_OUT }}
                          onClick={() => aoAbrir(l)}
                          className="group cursor-pointer border-t border-border/60 transition-colors hover:bg-sage-50/70"
                        >
                          <td className="px-5 py-2.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                aoAbrir(l)
                              }}
                              className="flex w-full min-w-0 items-center gap-2 text-left outline-none focus-visible:underline"
                            >
                              <span className="truncate text-foreground group-hover:text-primary" title={l.descricao}>
                                {l.descricao}
                              </span>
                              {l.e_estimativa && (
                                <Tag tom="est" icone={<RulerIcon />}>
                                  Estimativa
                                </Tag>
                              )}
                            </button>
                          </td>
                          <td className="px-2 py-2.5 text-muted-foreground">{unidade(l.unidade)}</td>
                          <td className="px-3 py-2.5 text-right tabular">{formatQtd(l.quantidade)}</td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap text-muted-foreground tabular">{formatKz(l.custo_unit)}</td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground tabular">{formatPct(l.margem_pct)}</td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap tabular">{formatKz(l.preco_venda_unit)}</td>
                          <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap tabular">{formatKz(l.total_venda)}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              {l.alertas.map((a) => (
                                <IconeAlerta key={a} alerta={a} />
                              ))}
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )
      })}
    </div>
  )
}
