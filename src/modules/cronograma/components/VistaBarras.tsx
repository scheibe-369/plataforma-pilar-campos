import { useEffect, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type { CronogramaAtividade } from '@/shared/api'
import { cn } from '@/shared/lib/cn'
import { formatData, hojeLuanda, plural } from '@/shared/lib/format'
import { EASE_OUT } from '@/shared/ui/motion'
import { diasEntre, inicioDeMesNaSemana, rotuloMes, rotuloSemana, segundaDaSemana, somarDias } from '../utils/escala'

const LARGURA_ROTULO = 232
const ALTURA_LINHA = 36

/**
 * Vista em barras (Gantt simples, só leitura, PRD T9): uma barra por atividade na escala de semanas.
 * As barras crescem da esquerda em cascata para mostrar a sequência do trabalho.
 */
export function VistaBarras({ atividades, provisorio }: { atividades: CronogramaAtividade[]; provisorio: boolean }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(900)

  useEffect(() => {
    const el = caixa.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setLargura(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const comDatas = atividades.filter((a) => a.data_inicio && a.data_fim)
  if (!comDatas.length) {
    return <p className="px-5 py-8 text-sm text-muted-foreground">As barras aparecem quando as atividades tiverem datas.</p>
  }

  const inicioMin = comDatas.reduce((m, a) => (a.data_inicio! < m ? a.data_inicio! : m), comDatas[0].data_inicio!)
  const fimMax = comDatas.reduce((m, a) => (a.data_fim! > m ? a.data_fim! : m), comDatas[0].data_fim!)
  const origem = segundaDaSemana(inicioMin)
  const semanas = Math.max(4, Math.ceil((diasEntre(origem, fimMax) + 1) / 7) + 1)
  const larguraUtil = Math.max(0, largura - LARGURA_ROTULO)
  const larguraDia = Math.min(30, Math.max(9, larguraUtil / (semanas * 7)))
  const larguraSemana = larguraDia * 7
  const larguraTotal = semanas * larguraSemana

  const hoje = hojeLuanda()
  const posHoje = diasEntre(origem, hoje)
  const mostrarHoje = posHoje >= 0 && posHoje <= semanas * 7

  // Fim de semana sombreado: a origem é sempre uma segunda-feira.
  const fundoSemanas = {
    backgroundImage: `repeating-linear-gradient(to right, transparent 0, transparent ${larguraDia * 5}px, rgba(110,143,115,0.07) ${larguraDia * 5}px, rgba(110,143,115,0.07) ${larguraSemana}px), repeating-linear-gradient(to right, rgba(44,48,45,0.07) 0, rgba(44,48,45,0.07) 1px, transparent 1px, transparent ${larguraSemana}px)`,
    width: larguraTotal,
  }

  return (
    <div ref={caixa} className="scrollbar-thin overflow-x-auto">
      <div className="relative" style={{ width: LARGURA_ROTULO + larguraTotal }}>
        {/* Escala */}
        <div className="sticky top-0 z-10 flex border-b bg-muted/40">
          <div className="sticky left-0 z-10 shrink-0 border-r bg-[#f6f8f5] px-4 py-2 text-xs font-medium text-muted-foreground" style={{ width: LARGURA_ROTULO }}>
            Atividade
          </div>
          <div className="relative h-12 shrink-0" style={{ width: larguraTotal }}>
            {Array.from({ length: semanas }).map((_, i) => {
              const segunda = somarDias(origem, i * 7)
              const mes = inicioDeMesNaSemana(segunda)
              return (
                <div key={i} className="absolute top-0 bottom-0 border-l border-border/70 pl-1.5" style={{ left: i * larguraSemana, width: larguraSemana }}>
                  <span className="block h-5 pt-1 text-[10.5px] font-semibold tracking-wide text-bronze-700 uppercase">{mes ? rotuloMes(mes) : ''}</span>
                  <span className="block text-[11px] text-muted-foreground tabular">{larguraSemana >= 44 ? rotuloSemana(segunda) : ''}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Linhas */}
        <div className="relative">
          {comDatas.map((a, i) => {
            const esquerda = diasEntre(origem, a.data_inicio!) * larguraDia
            const larguraBarra = Math.max(larguraDia, (diasEntre(a.data_inicio!, a.data_fim!) + 1) * larguraDia)
            return (
              <div key={a.id} className="flex border-b border-border/50 last:border-b-0" style={{ height: ALTURA_LINHA }}>
                <div className="sticky left-0 z-[5] flex shrink-0 items-center gap-2 border-r bg-card px-4 text-[13px]" style={{ width: LARGURA_ROTULO }}>
                  <span className="w-5 shrink-0 text-xs text-muted-foreground tabular">{a.ordem}</span>
                  <span className="truncate" title={a.nome}>
                    {a.nome}
                  </span>
                </div>
                <div className="relative shrink-0" style={fundoSemanas}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <motion.div
                        role="img"
                        aria-label={`${a.nome}: de ${formatData(a.data_inicio)} a ${formatData(a.data_fim)}`}
                        initial={{ scaleX: 0, opacity: 0 }}
                        animate={{ scaleX: 1, opacity: 1 }}
                        transition={{ delay: 0.08 + i * 0.045, duration: 0.55, ease: EASE_OUT }}
                        className={cn(
                          'absolute top-[9px] h-[18px] origin-left cursor-default rounded-[5px] shadow-soft',
                          provisorio
                            ? 'border border-dashed border-neutral bg-[repeating-linear-gradient(135deg,#e7e9e5_0,#e7e9e5_6px,#f2f3f0_6px,#f2f3f0_12px)]'
                            : a.duracao_forcada
                              ? 'bg-gradient-to-r from-sage-700 to-sage-500 ring-1 ring-bronze-300/70'
                              : 'bg-gradient-to-r from-sage-700 to-sage-500',
                        )}
                        style={{ left: esquerda, width: larguraBarra }}
                      >
                        {larguraBarra > 64 && (
                          <span className={cn('absolute inset-y-0 left-2 flex items-center text-[10.5px] font-medium tabular', provisorio ? 'text-neutral' : 'text-white/90')}>
                            {plural(a.duracao_dias, 'dia', 'dias')}
                          </span>
                        )}
                      </motion.div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="text-xs">
                      <p className="font-medium">{a.nome}</p>
                      <p>
                        {formatData(a.data_inicio)} a {formatData(a.data_fim)} · {plural(a.duracao_dias, 'dia útil', 'dias úteis')} · {plural(a.equipa, 'pessoa', 'pessoas')}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            )
          })}

          {mostrarHoje && (
            <div aria-hidden className="pointer-events-none absolute top-0 bottom-0 z-[4]" style={{ left: LARGURA_ROTULO + posHoje * larguraDia + larguraDia / 2 }}>
              <div className="h-full w-px bg-bronze-500" />
              <span className="absolute -top-0.5 left-1.5 rounded bg-bronze-500 px-1 text-[10px] leading-4 font-semibold text-white">Hoje</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
